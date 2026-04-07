import asyncio
import json
import time
from pathlib import Path
from typing import Any, Optional

import redis.asyncio as aioredis

from app.config.setting import settings
from app.schemas.response import Message
from app.services.task_manager import task_manager
from app.utils.log_util import logger


class InMemoryPubSub:
    def __init__(self, manager: "RedisManager"):
        self.manager = manager
        self.channels: set[str] = set()
        self.queue: asyncio.Queue[str] = asyncio.Queue()

    async def subscribe(self, channel: str):
        self.channels.add(channel)
        self.manager._register_subscriber(channel, self.queue)

    async def unsubscribe(self, channel: str):
        if channel in self.channels:
            self.manager._unregister_subscriber(channel, self.queue)
            self.channels.remove(channel)

    async def get_message(self, ignore_subscribe_messages: bool = True):
        del ignore_subscribe_messages
        try:
            data = self.queue.get_nowait()
        except asyncio.QueueEmpty:
            return None
        return {"data": data}


class InMemoryRedisClient:
    def __init__(self, manager: "RedisManager"):
        self.manager = manager

    async def ping(self):
        return True

    async def set(self, key: str, value: str):
        self.manager._memory_store[key] = {"value": value, "expires_at": None}

    async def expire(self, key: str, seconds: int):
        if key in self.manager._memory_store:
            self.manager._memory_store[key]["expires_at"] = time.time() + seconds

    async def exists(self, key: str):
        self.manager._prune_memory_key(key)
        return 1 if key in self.manager._memory_store else 0

    async def publish(self, channel: str, message: str):
        await self.manager._memory_publish(channel, message)
        return len(self.manager._memory_subscribers.get(channel, set()))

    async def delete(self, *keys: str):
        deleted = 0
        for key in keys:
            if key in self.manager._memory_store:
                self.manager._memory_store.pop(key, None)
                deleted += 1
        return deleted

    def pubsub(self):
        return InMemoryPubSub(self.manager)

    async def close(self):
        return None


class RedisManager:
    def __init__(self):
        self.redis_url = settings.REDIS_URL
        self._client: Optional[Any] = None
        self._fallback_notice_shown = False
        self._memory_store: dict[str, dict[str, Any]] = {}
        self._memory_subscribers: dict[str, set[asyncio.Queue[str]]] = {}
        self.messages_dir = Path("logs/messages")
        self.messages_dir.mkdir(parents=True, exist_ok=True)

    def _register_subscriber(self, channel: str, queue: asyncio.Queue[str]):
        self._memory_subscribers.setdefault(channel, set()).add(queue)

    def _unregister_subscriber(self, channel: str, queue: asyncio.Queue[str]):
        subscribers = self._memory_subscribers.get(channel)
        if not subscribers:
            return
        subscribers.discard(queue)
        if not subscribers:
            self._memory_subscribers.pop(channel, None)

    def _prune_memory_key(self, key: str):
        item = self._memory_store.get(key)
        if not item:
            return
        expires_at = item.get("expires_at")
        if expires_at and expires_at < time.time():
            self._memory_store.pop(key, None)

    async def _memory_publish(self, channel: str, message: str):
        for queue in list(self._memory_subscribers.get(channel, set())):
            await queue.put(message)

    def _switch_to_memory_backend(self, reason: str):
        self._client = InMemoryRedisClient(self)
        if not self._fallback_notice_shown:
            logger.warning(f"Redis 不可用，已切换为内存通道: {reason}")
            self._fallback_notice_shown = True

    async def get_client(self):
        if isinstance(self._client, InMemoryRedisClient):
            return self._client

        if self._client is None:
            self._client = aioredis.Redis.from_url(
                self.redis_url,
                decode_responses=True,
                max_connections=settings.REDIS_MAX_CONNECTIONS,
            )

        try:
            await self._client.ping()
            return self._client
        except Exception as e:
            logger.error(f"无法连接到Redis: {str(e)}")
            self._switch_to_memory_backend(str(e))
            return self._client

    async def health_status(self):
        client = await self.get_client()
        if isinstance(client, InMemoryRedisClient):
            return {
                "status": "running",
                "message": "Redis 未连接，当前使用内存消息通道",
            }
        return {"status": "running", "message": "Redis 连接正常"}

    async def set(self, key: str, value: str):
        client = await self.get_client()
        await client.set(key, value)
        await client.expire(key, 36000)

    async def _save_message_to_file(self, task_id: str, message: Message):
        try:
            self.messages_dir.mkdir(exist_ok=True)
            file_path = self.messages_dir / f"{task_id}.json"
            messages = []
            if file_path.exists():
                with open(file_path, "r", encoding="utf-8") as f:
                    messages = json.load(f)

            messages.append(message.model_dump())

            with open(file_path, "w", encoding="utf-8") as f:
                json.dump(messages, f, ensure_ascii=False, indent=2)

            logger.debug(f"消息已追加到文件: {file_path}")
        except Exception as e:
            logger.error(f"保存消息到文件失败: {str(e)}")

    async def load_messages(self, task_id: str) -> list[dict[str, Any]]:
        file_path = self.messages_dir / f"{task_id}.json"
        if not file_path.exists():
            return []
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, list) else []
        except Exception as e:
            logger.error(f"读取消息历史失败: {str(e)}")
            return []

    async def publish_message(self, task_id: str, message: Message):
        client = await self.get_client()
        channel = f"task:{task_id}:messages"
        try:
            snapshot = task_manager.get_snapshot(task_id)
            started_at = snapshot.get("started_at")
            if started_at:
                message.elapsed_seconds = max(0, int(message.created_at - float(started_at)))

            message_json = message.model_dump_json()
            await client.publish(channel, message_json)
            logger.debug(
                f"消息已发布到频道 {channel}:mes_type:{message.msg_type}:msg_content:{message.content}"
            )
            await self._save_message_to_file(task_id, message)
        except Exception as e:
            logger.error(f"发布消息失败: {str(e)}")
            raise

    async def subscribe_to_task(self, task_id: str):
        client = await self.get_client()
        pubsub = client.pubsub()
        await pubsub.subscribe(f"task:{task_id}:messages")
        return pubsub

    async def delete_task_state(self, task_id: str):
        client = await self.get_client()
        try:
            await client.delete(f"task_id:{task_id}")
        except Exception as e:
            logger.error(f"删除任务状态失败: {str(e)}")

        self._memory_subscribers.pop(f"task:{task_id}:messages", None)

    async def close(self):
        if self._client:
            await self._client.close()
            self._client = None


redis_manager = RedisManager()

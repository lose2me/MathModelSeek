from __future__ import annotations

import asyncio
import json
import time
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Literal

from app.utils.log_util import logger

TaskStatus = Literal["queued", "running", "completed", "failed", "cancelled", "unknown"]


@dataclass
class TaskRecord:
    task_id: str
    started_at: float
    status: TaskStatus = "queued"
    finished_at: float | None = None
    error: str | None = None
    task: asyncio.Task | None = None


class TaskManager:
    def __init__(self):
        self._tasks: dict[str, TaskRecord] = {}
        self.messages_dir = Path("logs/messages")

    def _parse_task_started_at(self, task_id: str) -> float:
        try:
            timestamp = "-".join(task_id.split("-")[:2])
            return datetime.strptime(timestamp, "%Y%m%d-%H%M%S").timestamp()
        except Exception:
            return time.time()

    def register(self, task_id: str) -> TaskRecord:
        record = self._tasks.get(task_id)
        if record is None:
            record = TaskRecord(
                task_id=task_id,
                started_at=self._parse_task_started_at(task_id),
            )
            self._tasks[task_id] = record
        return record

    def start(self, task_id: str, task: asyncio.Task) -> TaskRecord:
        record = self.register(task_id)
        record.task = task
        record.status = "running"
        record.finished_at = None
        record.error = None
        task.add_done_callback(lambda done_task, current_task_id=task_id: self._on_task_done(current_task_id, done_task))
        return record

    def _on_task_done(self, task_id: str, task: asyncio.Task):
        record = self._tasks.get(task_id)
        if record is None:
            return

        record.task = None
        if task.cancelled():
            record.status = "cancelled"
            record.finished_at = record.finished_at or time.time()
            return

        try:
            error = task.exception()
        except asyncio.CancelledError:
            record.status = "cancelled"
            record.finished_at = record.finished_at or time.time()
            return

        if error is not None:
            record.status = "failed"
            record.error = str(error)
            record.finished_at = record.finished_at or time.time()
            logger.error(f"任务执行异常 {task_id}: {error}")

    def mark_completed(self, task_id: str):
        record = self.register(task_id)
        record.status = "completed"
        record.finished_at = time.time()
        record.task = None

    def mark_failed(self, task_id: str, error: str):
        record = self.register(task_id)
        record.status = "failed"
        record.error = error
        record.finished_at = time.time()
        record.task = None

    def mark_cancelled(self, task_id: str):
        record = self.register(task_id)
        record.status = "cancelled"
        record.finished_at = time.time()
        record.task = None

    def is_active(self, task_id: str) -> bool:
        record = self._tasks.get(task_id)
        return bool(record and record.task and not record.task.done() and record.status in {"queued", "running"})

    def terminate(self, task_id: str) -> tuple[bool, str]:
        record = self._tasks.get(task_id)
        if record is None or record.task is None:
            return False, "任务当前不在运行中"

        if record.task.done():
            return False, "任务已经结束"

        if record.status not in {"queued", "running"}:
            return False, "任务当前不可终止"

        record.status = "cancelled"
        record.finished_at = time.time()
        record.task.cancel()
        return True, "已发送终止请求"

    def delete(self, task_id: str):
        self._tasks.pop(task_id, None)

    def _infer_status_from_message_file(self, task_id: str) -> dict:
        started_at = self._parse_task_started_at(task_id)
        file_path = self.messages_dir / f"{task_id}.json"

        snapshot = {
            "task_id": task_id,
            "started_at": started_at,
            "finished_at": None,
            "status": "unknown",
            "can_terminate": False,
            "error": None,
        }

        if not file_path.exists():
            return snapshot

        snapshot["finished_at"] = file_path.stat().st_mtime
        try:
            with open(file_path, "r", encoding="utf-8") as f:
                messages = json.load(f)
        except Exception:
            return snapshot

        latest_message = messages[-1] if isinstance(messages, list) and messages else {}
        content = str(latest_message.get("content", ""))
        latest_type = latest_message.get("type")

        if "终止" in content:
            snapshot["status"] = "cancelled"
        elif latest_type == "error" or "失败" in content:
            snapshot["status"] = "failed"
            snapshot["error"] = content or None
        elif latest_type == "success" or "完成" in content:
            snapshot["status"] = "completed"

        return snapshot

    def get_snapshot(self, task_id: str) -> dict:
        record = self._tasks.get(task_id)
        if record is None:
            return self._infer_status_from_message_file(task_id)

        return {
            "task_id": record.task_id,
            "started_at": record.started_at,
            "finished_at": record.finished_at,
            "status": record.status,
            "can_terminate": bool(record.task and not record.task.done() and record.status in {"queued", "running"}),
            "error": record.error,
        }


task_manager = TaskManager()

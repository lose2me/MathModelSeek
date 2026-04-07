import asyncio
import json

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.redis_manager import redis_manager
from app.services.ws_manager import ws_manager

router = APIRouter()


@router.websocket("/task/{task_id}")
async def websocket_endpoint(websocket: WebSocket, task_id: str):
    print(f"WebSocket 尝试连接 task_id: {task_id}")

    redis_async_client = await redis_manager.get_client()
    if not await redis_async_client.exists(f"task_id:{task_id}"):
        print(f"Task not found: {task_id}")
        await websocket.close(code=1008, reason="Task not found")
        return

    await ws_manager.connect(websocket)
    websocket.timeout = 500
    pubsub = await redis_manager.subscribe_to_task(task_id)
    history_messages = await redis_manager.load_messages(task_id)

    for history_message in history_messages:
        await ws_manager.send_personal_message_json(history_message, websocket)

    try:
        while True:
            try:
                msg = await pubsub.get_message(ignore_subscribe_messages=True)
                if msg:
                    try:
                        msg_dict = json.loads(msg["data"])
                        await ws_manager.send_personal_message_json(msg_dict, websocket)
                    except Exception as e:
                        print(f"Error parsing message: {e}")
                        await ws_manager.send_personal_message_json({"error": str(e)}, websocket)
                await asyncio.sleep(0.1)
            except WebSocketDisconnect:
                print("WebSocket disconnected")
                break
            except Exception as e:
                print(f"Error in websocket loop: {e}")
                await asyncio.sleep(1)
                continue
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        await pubsub.unsubscribe(f"task:{task_id}:messages")
        ws_manager.disconnect(websocket)
        print(f"WebSocket connection closed for task: {task_id}")

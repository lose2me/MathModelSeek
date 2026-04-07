import json
import shutil
from pathlib import Path

from fastapi import APIRouter, HTTPException

from app.config.setting import settings
from app.schemas.enums import CompTemplate
from app.services.redis_manager import redis_manager
from app.services.task_manager import task_manager
from app.utils.common_utils import get_config_template

router = APIRouter()


@router.get("/")
async def root():
    return {"message": "MathModelSeek API"}


@router.get("/config")
async def config():
    return {
        "environment": settings.ENV,
        "max_chat_turns": settings.MAX_CHAT_TURNS,
        "max_retries": settings.MAX_RETRIES,
        "CORS_ALLOW_ORIGINS": settings.CORS_ALLOW_ORIGINS,
    }


@router.get("/writer_seque")
async def get_writer_seque():
    config_template: dict = get_config_template(CompTemplate.CHINA)
    return list(config_template.keys())


@router.get("/track")
async def track(task_id: str):
    del task_id
    return {"message": "Not implemented"}


@router.get("/status")
async def get_service_status():
    status = {
        "backend": {"status": "running", "message": "后端服务运行中"},
        "redis": await redis_manager.health_status(),
    }
    return status


@router.get("/sessions")
async def get_sessions():
    messages_dir = Path("logs/messages")
    sessions = []

    if not messages_dir.exists():
        return {"sessions": sessions}

    for message_file in sorted(
        messages_dir.glob("*.json"),
        key=lambda item: item.stat().st_mtime,
        reverse=True,
    ):
        try:
            with open(message_file, "r", encoding="utf-8") as f:
                messages = json.load(f)
        except Exception:
            continue

        if not isinstance(messages, list):
            continue

        preview = ""
        for message in messages:
            content = str(message.get("content", "")).strip()
            if message.get("msg_type") == "user" and content:
                preview = content
                break
            if not preview and content:
                preview = content

        latest_message = messages[-1] if messages else {}
        sessions.append(
            {
                "task_id": message_file.stem,
                "preview": preview or "暂无预览",
                "message_count": len(messages),
                "updated_at": message_file.stat().st_mtime,
                "latest_type": latest_message.get("msg_type", "system"),
                "latest_content": latest_message.get("content", ""),
            }
        )

    return {"sessions": sessions}


@router.delete("/sessions/{task_id}")
async def delete_session(task_id: str):
    messages_dir = Path("logs/messages").resolve()
    work_root = Path("project/work_dir").resolve()
    message_file = (messages_dir / f"{task_id}.json").resolve()
    work_dir = (work_root / task_id).resolve()

    if message_file.parent != messages_dir:
        raise HTTPException(status_code=400, detail="非法任务路径")

    if work_dir.parent != work_root:
        raise HTTPException(status_code=400, detail="非法工作目录路径")

    if task_manager.is_active(task_id):
        raise HTTPException(status_code=409, detail="任务仍在运行中，请先立即终止")

    deleted_any = False

    if message_file.exists():
        message_file.unlink()
        deleted_any = True

    if work_dir.exists():
        shutil.rmtree(work_dir)
        deleted_any = True

    await redis_manager.delete_task_state(task_id)
    task_manager.delete(task_id)

    if not deleted_any:
        raise HTTPException(status_code=404, detail="任务不存在或已删除")

    return {"success": True, "message": "任务删除成功"}

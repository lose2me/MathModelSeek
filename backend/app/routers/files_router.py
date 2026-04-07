import os
import subprocess
from urllib.parse import quote

from fastapi import APIRouter, HTTPException

from app.utils.common_utils import get_current_files, get_work_dir

router = APIRouter()


@router.get("/download_url")
async def get_download_url(task_id: str, filename: str):
    return {"download_url": f"/static/{quote(task_id)}/{quote(filename)}"}


@router.get("/download_all_url")
async def get_download_all_url(task_id: str):
    return {"download_url": f"/static/{quote(task_id)}/all.zip"}


@router.get("/files")
async def get_files(task_id: str):
    work_dir = get_work_dir(task_id)
    files = get_current_files(work_dir, "all")
    file_all = []

    for item in files:
        file_type = item.split(".")[-1]
        file_all.append({"filename": item, "file_type": file_type})

    return {"files": file_all}


@router.get("/open_folder")
async def open_folder(task_id: str):
    work_dir = get_work_dir(task_id)

    if os.name == "nt":
        subprocess.run(["explorer", work_dir])
    elif os.name == "posix":
        subprocess.run(["open", work_dir])
    else:
        raise HTTPException(status_code=500, detail=f"不支持的操作系统: {os.name}")

    return {"message": "打开工作目录成功", "work_dir": work_dir}

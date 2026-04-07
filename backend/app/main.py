import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.routers import common_router, files_router, modeling_router, ws_router
from app.utils.cli import get_ascii_banner
from app.utils.log_util import logger


@asynccontextmanager
async def lifespan(app: FastAPI):
    del app
    print(get_ascii_banner())
    logger.info("Starting MathModelSeek")

    project_folder = "./project"
    os.makedirs(project_folder, exist_ok=True)

    yield
    logger.info("Stopping MathModelSeek")


app = FastAPI(
    title="MathModelSeek",
    description="MathModelSeek service",
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(modeling_router.router)
app.include_router(ws_router.router)
app.include_router(common_router.router)
app.include_router(files_router.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.mount(
    "/static",
    StaticFiles(directory="project/work_dir"),
    name="static",
)

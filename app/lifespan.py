import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.model_manager import model_manager
from app.repositories.content_repository import content_repository
from app.database import init_db

logger = logging.getLogger("ai_wildlife.lifespan")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing WILDEX services...")
    # Initialize SQLite database
    init_db()
    # Load content repository
    content_repository.load_data()
    # Initialize YOLO model once at startup
    model_loaded = model_manager.initialize()
    if model_loaded:
        logger.info("Model initialization succeeded on device: %s", model_manager.device)
    else:
        logger.warning("Model initialization failed: %s", model_manager.load_error)

    yield

    logger.info("Shutting down WILDEX services...")

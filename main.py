import logging
from pathlib import Path
import uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.lifespan import lifespan
from app.middleware import setup_middleware
from app.api.health import router as health_router
from app.api.detection import router as detection_router
from app.api.classes import router as classes_router
from app.api.education import router as education_router
from app.api.quests import router as quests_router
from app.api.sessions import router as sessions_router
from app.api.analytics import router as analytics_router
from app.api.quest_adventure import router as quest_adventure_router
from app.api.leaderboard import router as leaderboard_router
from app.api.players import router as players_router
from app.api.narration import router as narration_router
from app.api.nesamate import router as nesamate_router

logging.basicConfig(
    level=getattr(logging, settings.log_level.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("ai_wildlife.main")

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Production-grade AI computer vision platform for wildlife discovery and gamified quests.",
    lifespan=lifespan
)

# Setup middleware
setup_middleware(app)

# Register API Routers
app.include_router(health_router, prefix="/api")
app.include_router(detection_router, prefix="/api")
app.include_router(classes_router, prefix="/api")
app.include_router(education_router, prefix="/api")
app.include_router(quests_router, prefix="/api")
app.include_router(sessions_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(quest_adventure_router, prefix="/api")
app.include_router(leaderboard_router, prefix="/api")
app.include_router(players_router, prefix="/api")
app.include_router(narration_router, prefix="/api")
app.include_router(nesamate_router, prefix="/api")

# Mount Frontend static files
frontend_dir = settings.frontend_dir
if frontend_dir.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dir), html=True), name="frontend")
    logger.info("Mounted frontend static files from: %s", frontend_dir)
else:
    logger.warning("Frontend directory %s does not exist yet.", frontend_dir)


if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=(settings.app_env == "development")
    )

import os
from pathlib import Path
from typing import List, Dict
from dotenv import load_dotenv
from pydantic import BaseModel, Field

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "app" / "data"
FRONTEND_DIR = BASE_DIR / "frontend"

# Load .env without overriding explicitly exported environment variables
load_dotenv(BASE_DIR / ".env", override=False)


class Settings(BaseModel):
    app_name: str = "WILDEX"
    app_version: str = "1.0.0"
    app_env: str = Field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    host: str = Field(default_factory=lambda: os.getenv("HOST", "0.0.0.0"))
    port: int = Field(default_factory=lambda: int(os.getenv("PORT", "8000")))

    # Model settings
    model_path: str = Field(default_factory=lambda: os.getenv("MODEL_PATH", str(BASE_DIR / "yolo11n.pt")))
    world_model_path: str = Field(default_factory=lambda: os.getenv("WORLD_MODEL_PATH", str(BASE_DIR / "yolov8s-worldv2.pt")))
    wildlife_model_path: str = Field(default_factory=lambda: os.getenv("WILDLIFE_MODEL_PATH", str(BASE_DIR / "weights" / "wildlife_quest_best.pt")))
    confidence_threshold: float = Field(default_factory=lambda: float(os.getenv("CONFIDENCE_THRESHOLD", "0.35")))
    quest_confidence_threshold: float = Field(default_factory=lambda: float(os.getenv("QUEST_CONFIDENCE_THRESHOLD", "0.45")))
    quest_class_min_confidence: Dict[str, float] = Field(default_factory=lambda: {
        "iguana": 0.50,
        "deer": 0.45,
        "pigeon": 0.40,
        "goose": 0.40,
        "duck": 0.22,
        "peacock": 0.26,
        "muntjac": 0.40,
        "spotted_deer": 0.42,
        "chicken": 0.26,
    })
    inference_img_size: int = Field(default_factory=lambda: int(os.getenv("INFERENCE_IMG_SIZE", "640")))
    quest_inference_img_size: int = Field(default_factory=lambda: int(os.getenv("QUEST_INFERENCE_IMG_SIZE", "416")))
    max_upload_size_mb: int = Field(default_factory=lambda: int(os.getenv("MAX_UPLOAD_SIZE_MB", "15")))
    device: str = Field(default_factory=lambda: os.getenv("DEVICE", "auto"))

    # Security & Logging
    cors_origins: List[str] = ["*"]
    log_level: str = Field(default_factory=lambda: os.getenv("LOG_LEVEL", "info"))

    # Database (PostgreSQL / Supabase URI; leave empty for local SQLite)
    database_url: str = Field(default_factory=lambda: os.getenv("DATABASE_URL", "").strip())

    # NesaMate Portal Integration (Pos 3)
    nesamate_base_url: str = Field(default_factory=lambda: os.getenv("NESAMATE_BASE_URL", "").strip().rstrip("/"))
    nesamate_pos_key: str = Field(default_factory=lambda: os.getenv("NESAMATE_POS_KEY", "").strip())
    nesamate_post_id: int = Field(default_factory=lambda: int(os.getenv("NESAMATE_POST_ID", "3")))

    # Paths
    base_dir: Path = BASE_DIR
    data_dir: Path = DATA_DIR
    frontend_dir: Path = FRONTEND_DIR


settings = Settings()

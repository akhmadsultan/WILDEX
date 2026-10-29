import os
from pathlib import Path
from typing import List
from pydantic import BaseModel, Field

# Base directories
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "app" / "data"
FRONTEND_DIR = BASE_DIR / "frontend"


class Settings(BaseModel):
    app_name: str = "AI Wildlife Explorer"
    app_version: str = "1.0.0"
    app_env: str = Field(default_factory=lambda: os.getenv("APP_ENV", "development"))
    host: str = Field(default_factory=lambda: os.getenv("HOST", "0.0.0.0"))
    port: int = Field(default_factory=lambda: int(os.getenv("PORT", "8000")))

    # Model settings
    model_path: str = Field(default_factory=lambda: os.getenv("MODEL_PATH", str(BASE_DIR / "yolo11n.pt")))
    confidence_threshold: float = Field(default_factory=lambda: float(os.getenv("CONFIDENCE_THRESHOLD", "0.35")))
    inference_img_size: int = Field(default_factory=lambda: int(os.getenv("INFERENCE_IMG_SIZE", "640")))
    max_upload_size_mb: int = Field(default_factory=lambda: int(os.getenv("MAX_UPLOAD_SIZE_MB", "15")))
    device: str = Field(default_factory=lambda: os.getenv("DEVICE", "auto"))

    # Security & Logging
    cors_origins: List[str] = ["*"]
    log_level: str = Field(default_factory=lambda: os.getenv("LOG_LEVEL", "info"))

    # Paths
    base_dir: Path = BASE_DIR
    data_dir: Path = DATA_DIR
    frontend_dir: Path = FRONTEND_DIR


settings = Settings()

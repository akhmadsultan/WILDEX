import asyncio
import logging
from pathlib import Path
from typing import Optional, Dict, Any
import torch
from ultralytics import YOLO

from app.config import settings

logger = logging.getLogger("ai_wildlife.model_manager")


class ModelManager:
    _instance: Optional["ModelManager"] = None

    def __init__(self):
        self.model: Optional[YOLO] = None
        self.model_name: str = Path(settings.model_path).name
        self.is_loaded: bool = False
        self.device: str = "cpu"
        self.cuda_available: bool = False
        self.class_names: Dict[int, str] = {}
        self.load_error: Optional[str] = None

    @classmethod
    def get_instance(cls) -> "ModelManager":
        if cls._instance is None:
            cls._instance = ModelManager()
        return cls._instance

    def initialize(self) -> bool:
        """Load the YOLO model weights and configure inference device."""
        if self.is_loaded and self.model is not None:
            return True

        try:
            logger.info("Initializing YOLO model from: %s", settings.model_path)
            
            # Detect CUDA / CPU
            self.cuda_available = torch.cuda.is_available()
            if settings.device == "cuda" and self.cuda_available:
                self.device = "cuda"
            elif settings.device == "cpu":
                self.device = "cpu"
            else:
                # auto
                self.device = "cuda" if self.cuda_available else "cpu"

            logger.info("Selected inference device: %s (CUDA Available: %s)", self.device, self.cuda_available)

            # Load model
            self.model = YOLO(settings.model_path)
            
            # Extract class names
            if hasattr(self.model, "names") and self.model.names:
                self.class_names = dict(self.model.names)
            
            self.is_loaded = True
            self.load_error = None
            logger.info("YOLO model loaded successfully with %d classes.", len(self.class_names))

            # Run single lightweight dummy inference warmup on blank array
            try:
                import numpy as np
                dummy = np.zeros((320, 320, 3), dtype=np.uint8)
                self.model.predict(source=dummy, device=self.device, verbose=False, imgsz=320)
                logger.info("Model warmup completed on device: %s", self.device)
            except Exception as warm_err:
                logger.warning("Warmup run non-fatal warning: %s", warm_err)

            return True
        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)
            logger.error("Failed to load YOLO model: %s", e)
            return False

    async def predict_async(self, image_np, conf: float = 0.35, imgsz: int = 640):
        """Run YOLO predict in a thread to keep FastAPI event loop non-blocking."""
        if not self.is_loaded or self.model is None:
            raise RuntimeError(f"YOLO model not loaded: {self.load_error or 'Unknown reason'}")

        def _run_inference():
            return self.model.predict(
                source=image_np,
                conf=conf,
                imgsz=imgsz,
                device=self.device,
                verbose=False,
            )

        return await asyncio.to_thread(_run_inference)


model_manager = ModelManager.get_instance()

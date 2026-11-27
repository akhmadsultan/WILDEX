import asyncio
import logging
from pathlib import Path
from typing import Optional, Dict, Any, List
import torch
from ultralytics import YOLO

from app.config import settings

logger = logging.getLogger("ai_wildlife.model_manager")

# Full 80 COCO classes — used ONLY by yolo11n (Explore mode)
COCO_CLASSES = [
    "person", "bicycle", "car", "motorcycle", "airplane", "bus", "train", "truck", "boat", "traffic light",
    "fire hydrant", "stop sign", "parking meter", "bench", "bird", "cat", "dog", "horse", "sheep", "cow",
    "elephant", "bear", "zebra", "giraffe", "backpack", "umbrella", "handbag", "tie", "suitcase", "frisbee",
    "skis", "snowboard", "sports ball", "kite", "baseball bat", "baseball glove", "skateboard", "surfboard",
    "tennis racket", "bottle", "wine glass", "cup", "fork", "knife", "spoon", "bowl", "banana", "apple",
    "sandwich", "orange", "broccoli", "carrot", "hot dog", "pizza", "donut", "cake", "chair", "couch",
    "potted plant", "bed", "dining table", "toilet", "tv", "laptop", "mouse", "remote", "keyboard", "cell phone",
    "microwave", "oven", "toaster", "sink", "refrigerator", "book", "clock", "vase", "scissors", "teddy bear",
    "hair drier", "toothbrush"
]

# Quest species prompts — derived from quest_animals.json detection_classes (8 animals)
# These are set as open-vocabulary prompts for yolov8s-worldv2 in Quest mode.
QUEST_SPECIES_CLASSES = [
    # Order 1 — Rusa (Deer)
    "deer", "rusa",
    # Order 2 — Rusa Tutul (Spotted Deer)
    "spotted deer", "chital", "axis deer",
    # Order 3 — Merak (Peacock)
    "green peacock", "white peacock", "peacock", "merak",
    # Order 4 — Iguana (prompt ganda agar YOLO-World stabil di foto real)
    "iguana", "green iguana", "common iguana", "lizard", "green lizard",
    "reptile", "iguana lizard",
    # Order 5 — Angsa (Goose / Swan)
    "goose", "swan", "angsa", "angsa putih",
    # Order 6 — Bebek (Duck)
    "duck", "mallard", "bebek",
    # Order 7 — Merpati (Pigeon)
    "pigeon", "dove", "merpati",
    # Order 8 — Ayam (Chicken)
    "chicken", "rooster", "hen", "ayam",
    # Shared bridge classes (bird/mammal overlap used in detection_classes)
    "bird", "sheep", "horse", "cow", "cat",
]
# Deduplicate while preserving order
_seen = set()
QUEST_SPECIES_CLASSES = [c for c in QUEST_SPECIES_CLASSES if not (c in _seen or _seen.add(c))]


class ModelManager:
    _instance: Optional["ModelManager"] = None

    def __init__(self):
        # ── Explore model: yolo11n (COCO 80 classes) ───────────────────────────
        self.explore_model: Optional[YOLO] = None
        self.explore_model_name: str = Path(settings.model_path).name
        self.explore_class_names: Dict[int, str] = {}
        self.is_explore_loaded: bool = False

        # ── Quest model: prefers fine-tuned wildlife detector, falls back to YOLO-World ──
        self.quest_model: Optional[YOLO] = None
        self.quest_model_name: str = ""
        self.quest_class_names: Dict[int, str] = {}
        self.is_quest_loaded: bool = False
        self.quest_model_type: str = "none"  # "wildlife" | "world" | "none"

        # Legacy unified flag (kept for health/system-info endpoints)
        self.is_loaded: bool = False
        self.load_error: Optional[str] = None
        self.device: str = "cpu"
        self.cuda_available: bool = False

        # Track which quest target's prompts are currently set on quest_model,
        # so set_classes() (expensive CLIP text re-encoding) only runs on change.
        self._active_quest_target: Optional[str] = None
        self._active_quest_classes: Optional[tuple] = None

        # Legacy aliases expected by detection_service / health API
        self.model: Optional[YOLO] = None          # points to explore_model
        self.model_name: str = self.explore_model_name
        self.class_names: Dict[int, str] = {}

        # World model aliases (kept for health API)
        self.world_model: Optional[YOLO] = None    # points to quest model (wildlife or world)
        self.world_model_name: str = ""
        self.world_class_names: Dict[int, str] = {}
        self.is_world_loaded: bool = False

    @classmethod
    def get_instance(cls) -> "ModelManager":
        if cls._instance is None:
            cls._instance = ModelManager()
        return cls._instance

    def initialize(self) -> bool:
        """Load explore model (yolo11n) and quest model (wildlife fine-tuned or YOLO-World)."""
        if self.is_loaded:
            return True

        try:
            # ── Device detection ────────────────────────────────────────────────
            self.cuda_available = torch.cuda.is_available()
            if settings.device == "cuda" and self.cuda_available:
                self.device = "cuda"
            elif settings.device == "cpu":
                self.device = "cpu"
            else:
                self.device = "cuda" if self.cuda_available else "cpu"

            logger.info("Selected inference device: %s (CUDA: %s)", self.device, self.cuda_available)

            # ── Load Explore model: yolo11n (COCO 80) ──────────────────────────
            explore_path = Path(settings.model_path)
            if explore_path.exists():
                logger.info("Loading Explore model (COCO-80) from: %s", explore_path)
                self.explore_model = YOLO(str(explore_path))
                if hasattr(self.explore_model, "names") and self.explore_model.names:
                    self.explore_class_names = dict(self.explore_model.names)
                self.explore_model_name = explore_path.name
                self.is_explore_loaded = True
                logger.info("Explore model ready — %d COCO classes.", len(self.explore_class_names))
            else:
                logger.error("Explore model not found at %s", explore_path)

            # ── Load Quest model: prefer fine-tuned wildlife, fallback YOLO-World ──
            wildlife_path = Path(settings.wildlife_model_path)
            world_path = Path(settings.world_model_path)
            if wildlife_path.exists():
                logger.info("Loading Quest model (fine-tuned wildlife 7-class) from: %s", wildlife_path)
                self.quest_model = YOLO(str(wildlife_path))
                if hasattr(self.quest_model, "names") and self.quest_model.names:
                    self.quest_class_names = dict(self.quest_model.names)
                self.quest_model_name = wildlife_path.name
                self.quest_model_type = "wildlife"
                self.is_quest_loaded = True
                self.is_world_loaded = True
                self.world_model = self.quest_model
                self.world_model_name = wildlife_path.name
                self.world_class_names = self.quest_class_names
                logger.info("Quest model ready (wildlife) — %d classes: %s", len(self.quest_class_names), list(self.quest_class_names.values()))
            elif world_path.exists():
                logger.info("Loading Quest model (YOLO-World fallback) from: %s", world_path)
                self.quest_model = YOLO(str(world_path))
                self.quest_model.set_classes(QUEST_SPECIES_CLASSES)
                self.quest_class_names = dict(self.quest_model.names)
                self.quest_model_name = world_path.name
                self.quest_model_type = "world"
                self.is_quest_loaded = True
                self.is_world_loaded = True
                self.world_model = self.quest_model
                self.world_model_name = world_path.name
                self.world_class_names = self.quest_class_names
                logger.info("Quest model ready (YOLO-World) — %d prompt classes.", len(QUEST_SPECIES_CLASSES))
            else:
                logger.warning(
                    "No Quest model found (wildlife: %s, world: %s). "
                    "Quest mode will use Explore model as fallback.",
                    wildlife_path, world_path
                )

            # ── Legacy aliases ──────────────────────────────────────────────────
            # Keep self.model pointing to explore model for health/detection endpoints
            # that haven't been updated yet.
            self.model = self.explore_model
            self.model_name = self.explore_model_name
            self.class_names = self.explore_class_names

            # Mark loaded if at least explore model is available
            if self.is_explore_loaded:
                self.is_loaded = True
                self.load_error = None
            else:
                self.load_error = "Explore model (yolo11n) failed to load."
                return False

            # ── Warmup ──────────────────────────────────────────────────────────
            try:
                import numpy as np
                dummy = np.zeros((320, 320, 3), dtype=np.uint8)
                if self.explore_model:
                    self.explore_model.predict(source=dummy, device=self.device, verbose=False, imgsz=320)
                    logger.info("Explore model warmup done.")
                if self.quest_model:
                    self.quest_model.predict(source=dummy, device=self.device, verbose=False, imgsz=320)
                    logger.info("Quest model warmup done.")
            except Exception as warm_err:
                logger.warning("Model warmup non-fatal: %s", warm_err)

            return True

        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)
            logger.error("Failed to load YOLO models: %s", e)
            return False

            # ── Warmup ───────────────────────────────────────────────────────
            try:
                import numpy as np
                dummy = np.zeros((320, 320, 3), dtype=np.uint8)
                if self.explore_model:
                    self.explore_model.predict(source=dummy, device=self.device, verbose=False, imgsz=320)
                    logger.info("Explore model warmup done.")
                if self.quest_model:
                    self.quest_model.predict(source=dummy, device=self.device, verbose=False, imgsz=320)
                    logger.info("Quest model warmup done.")
            except Exception as warm_err:
                logger.warning("Model warmup non-fatal: %s", warm_err)

            return True

        except Exception as e:
            self.is_loaded = False
            self.load_error = str(e)
            logger.error("Failed to load YOLO models: %s", e)
            return False

    async def predict_async(
        self,
        image_np,
        conf: float = 0.35,
        imgsz: int = 640,
        prefer_world: bool = False,
        target: Optional[str] = None,
        target_classes: Optional[List[str]] = None,
    ):
        """
        Run inference on the appropriate model based on mode:
          - prefer_world=True  -> Quest model (fine-tuned 7-class wildlife or YOLO-World)
          - prefer_world=False -> Explore model (yolo11n COCO-80)

        Returns: (results, class_names_dict, [])
        """
        if not self.is_loaded:
            raise RuntimeError(f"Models not loaded: {self.load_error or 'Unknown reason'}")

        if prefer_world and self.is_quest_loaded and self.quest_model is not None:
            active_model = self.quest_model
            active_names = self.quest_class_names
            logger.debug("Inference: Quest model (%s) target=%s", self.quest_model_type, target)
        elif self.is_explore_loaded and self.explore_model is not None:
            active_model = self.explore_model
            active_names = self.explore_class_names
            logger.debug("Inference: Explore model (yolo11n)")
        else:
            raise RuntimeError("No suitable model available for inference.")

        # YOLO-World supports dynamic open-vocab prompts via set_classes();
        # the fine-tuned wildlife detector has fixed 7-class head.
        is_world_quest = prefer_world and self.quest_model_type == "world"

        import threading
        if not hasattr(self, "_quest_lock"):
            self._quest_lock = threading.Lock()
        lock = self._quest_lock if is_world_quest else None

        def _run_inference():
            if lock is not None:
                lock.acquire()
            try:
                names_for_call = active_names
                if is_world_quest and target_classes:
                    # Cache: only re-encode prompt text when the target changes.
                    classes_key = tuple(target_classes)
                    if classes_key != self._active_quest_classes:
                        try:
                            active_model.set_classes(list(target_classes))
                            names_for_call = dict(active_model.names)
                            self._active_quest_classes = classes_key
                            self._active_quest_target = target
                        except Exception as e:
                            logger.warning("set_classes(per-target) failed, using global prompts: %s", e)
                    else:
                        names_for_call = dict(active_model.names)
                results = active_model.predict(
                    source=image_np,
                    conf=conf,
                    imgsz=imgsz,
                    device=self.device,
                    verbose=False,
                )
                return results, names_for_call, []
            finally:
                if lock is not None:
                    lock.release()

        return await asyncio.to_thread(_run_inference)


model_manager = ModelManager.get_instance()

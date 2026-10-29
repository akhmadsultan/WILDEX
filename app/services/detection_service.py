import time
import cv2
import numpy as np
import logging
from typing import Optional, List

from app.config import settings
from app.exceptions import InvalidImageException, ImageTooLargeException, ModelNotLoadedException
from app.model_manager import model_manager
from app.repositories.content_repository import content_repository
from app.schemas import DetectionResponse, DetectionItem, BoundingBox

logger = logging.getLogger("ai_wildlife.detection_service")


class DetectionService:
    def __init__(self):
        self.max_bytes = settings.max_upload_size_mb * 1024 * 1024

    async def detect_from_bytes(
        self,
        image_bytes: bytes,
        confidence_threshold: Optional[float] = None
    ) -> DetectionResponse:
        # Validate payload size
        if not image_bytes or len(image_bytes) == 0:
            raise InvalidImageException("Empty image data provided.")

        if len(image_bytes) > self.max_bytes:
            raise ImageTooLargeException(f"Image size exceeds limit of {settings.max_upload_size_mb}MB.")

        # Decode image safely with OpenCV
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None or img.size == 0:
            raise InvalidImageException("Failed to decode image. Ensure format is valid JPEG, PNG, or WebP.")

        h, w = img.shape[:2]
        if h <= 0 or w <= 0:
            raise InvalidImageException(f"Invalid image dimensions: {w}x{h}")

        # Check model loaded
        if not model_manager.is_loaded:
            raise ModelNotLoadedException("YOLO model is not ready.")

        conf = confidence_threshold if confidence_threshold is not None else settings.confidence_threshold
        conf = max(0.05, min(0.95, float(conf)))

        start_time = time.perf_counter()

        # Run asynchronous inference
        results = await model_manager.predict_async(
            image_np=img,
            conf=conf,
            imgsz=settings.inference_img_size
        )

        inference_time_ms = round((time.perf_counter() - start_time) * 1000.0, 2)

        detections: List[DetectionItem] = []
        animal_count = 0
        object_count = 0

        if results and len(results) > 0:
            result = results[0]
            boxes = result.boxes

            if boxes is not None and len(boxes) > 0:
                for box in boxes:
                    cls_id = int(box.cls[0].item())
                    cls_name = model_manager.class_names.get(cls_id, f"class_{cls_id}")
                    score = float(box.conf[0].item())

                    xyxy = box.xyxy[0].tolist()
                    # Clip coordinates to image boundary
                    x1 = max(0.0, min(float(w), xyxy[0]))
                    y1 = max(0.0, min(float(h), xyxy[1]))
                    x2 = max(0.0, min(float(w), xyxy[2]))
                    y2 = max(0.0, min(float(h), xyxy[3]))

                    category = content_repository.get_category_for_class(cls_name)
                    display_name = content_repository.get_display_name_for_class(cls_name)

                    if category == "animal":
                        animal_count += 1
                    else:
                        object_count += 1

                    detections.append(
                        DetectionItem(
                            class_id=cls_id,
                            class_name=cls_name,
                            display_name=display_name,
                            category=category,
                            confidence=round(score, 3),
                            bbox=BoundingBox(
                                x1=round(x1, 1),
                                y1=round(y1, 1),
                                x2=round(x2, 1),
                                y2=round(y2, 1),
                            )
                        )
                    )

        # Sort detections by confidence descending
        detections.sort(key=lambda d: d.confidence, reverse=True)

        return DetectionResponse(
            success=True,
            detections=detections,
            count=len(detections),
            animal_count=animal_count,
            object_count=object_count,
            image_width=w,
            image_height=h,
            inference_time_ms=inference_time_ms,
            timestamp=time.time()
        )


detection_service = DetectionService()

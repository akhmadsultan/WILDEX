from fastapi import APIRouter, UploadFile, File, Query, HTTPException
from typing import Optional

from app.schemas import DetectionResponse
from app.services.detection_service import detection_service
from app.exceptions import InvalidImageException

router = APIRouter(tags=["Detection"])


@router.post("/detect", response_model=DetectionResponse, summary="Run real-time object detection on uploaded frame/image")
async def detect_objects(
    file: UploadFile = File(..., description="JPEG, PNG, or WebP image frame from camera or file"),
    conf: Optional[float] = Query(None, description="Optional override for confidence threshold (0.05 - 0.95)"),
    mode: Optional[str] = Query("explore", description="Gameplay mode: 'explore' or 'quest'"),
    target: Optional[str] = Query(None, description="Quest target animal_id (to narrow YOLO-World prompts & relabel)")
):
    # Validate content type if supplied
    if file.content_type and not (
        file.content_type.startswith("image/") or file.content_type == "application/octet-stream"
    ):
        raise InvalidImageException(f"Unsupported content type '{file.content_type}'. Must be an image.")

    image_bytes = await file.read()
    if not image_bytes:
        raise InvalidImageException("Uploaded file is empty.")

    prefer_world = (mode == "quest" or mode == "world")
    return await detection_service.detect_from_bytes(
        image_bytes,
        confidence_threshold=conf,
        prefer_world=prefer_world,
        target=target if prefer_world else None
    )

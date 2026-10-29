from fastapi import APIRouter
from app.config import settings
from app.model_manager import model_manager
from app.schemas import HealthResponse, SystemInfoResponse

router = APIRouter(tags=["System"])


@router.get("/health", response_model=HealthResponse, summary="Get server and model health status")
def get_health():
    status = "healthy" if model_manager.is_loaded else "degraded"
    return HealthResponse(
        status=status,
        model_loaded=model_manager.is_loaded,
        model_name=model_manager.model_name,
        version=settings.app_version
    )


@router.get("/system/info", response_model=SystemInfoResponse, summary="Get system diagnostics and environment info")
def get_system_info():
    return SystemInfoResponse(
        app_name=settings.app_name,
        app_version=settings.app_version,
        model_name=model_manager.model_name,
        model_device=model_manager.device,
        cuda_available=model_manager.cuda_available,
        num_classes=len(model_manager.class_names),
        confidence_threshold=settings.confidence_threshold,
        inference_img_size=settings.inference_img_size,
        max_upload_size_mb=settings.max_upload_size_mb
    )

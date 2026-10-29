from fastapi import Request
from fastapi.responses import JSONResponse


class AppBaseException(Exception):
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


class ModelNotLoadedException(AppBaseException):
    def __init__(self, message: str = "YOLO model is not initialized or failed to load."):
        super().__init__(message, status_code=503)


class InvalidImageException(AppBaseException):
    def __init__(self, message: str = "Invalid or corrupted image data."):
        super().__init__(message, status_code=400)


class ImageTooLargeException(AppBaseException):
    def __init__(self, message: str = "Uploaded image exceeds maximum allowed file size."):
        super().__init__(message, status_code=413)


class QuestNotFoundException(AppBaseException):
    def __init__(self, message: str = "Quest identifier not found."):
        super().__init__(message, status_code=404)


class ResourceNotFoundException(AppBaseException):
    def __init__(self, message: str = "Requested educational or class item not found."):
        super().__init__(message, status_code=404)


async def app_exception_handler(request: Request, exc: AppBaseException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.__class__.__name__, "message": exc.message},
    )


async def general_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": "InternalServerError", "message": "An unexpected server error occurred."},
    )

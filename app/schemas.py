from typing import List, Dict, Optional
from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float


class DetectionItem(BaseModel):
    class_id: int
    class_name: str
    display_name: str
    category: str
    confidence: float
    bbox: BoundingBox


class DetectionResponse(BaseModel):
    success: bool = True
    detections: List[DetectionItem]
    count: int
    animal_count: int
    object_count: int
    image_width: int
    image_height: int
    inference_time_ms: float
    timestamp: float


class HealthResponse(BaseModel):
    status: str
    model_loaded: bool
    model_name: str
    version: str


class SystemInfoResponse(BaseModel):
    app_name: str
    app_version: str
    model_name: str
    model_device: str
    cuda_available: bool
    num_classes: int
    confidence_threshold: float
    inference_img_size: int
    max_upload_size_mb: int


class AnimalDetail(BaseModel):
    class_name: str
    class_id: int
    display_name: str
    scientific_name: str
    category: str = "animal"
    short_description: str
    habitat: str
    diet: str
    iucn_status: str
    educational_facts: List[str]
    behavior: str
    references: str
    icon_emoji: str = "🐾"


class ObjectDetail(BaseModel):
    class_name: str
    class_id: int
    display_name: str
    category: str
    description: str


class QuestItem(BaseModel):
    id: str
    title: str
    description: str
    difficulty: str
    category: str
    target_classes: List[str]
    clue: str
    instructions: str
    reward_points: int
    min_confidence: float = 0.35
    icon: str = "🎯"


class QuestCheckRequest(BaseModel):
    quest_id: str
    detected_classes: List[str]
    confidences: Optional[Dict[str, float]] = None


class QuestCheckResponse(BaseModel):
    quest_id: str
    matched: bool
    completed: bool
    matched_targets: List[str]
    remaining_targets: List[str]
    reward_points: int
    message: str


class QuestCompleteRequest(BaseModel):
    quest_id: str
    completion_token: str


class QuestCompleteResponse(BaseModel):
    success: bool
    quest_id: str
    points_awarded: int
    already_completed: bool
    message: str


class SessionCreateRequest(BaseModel):
    mode: str = "explore"


class SessionCreateResponse(BaseModel):
    session_id: str
    start_time: float


class SessionSummaryRequest(BaseModel):
    session_id: str
    duration_seconds: float
    total_frames: int
    total_detections: int
    unique_classes: List[str]
    animal_classes: List[str]
    object_classes: List[str]
    avg_latency_ms: Optional[float] = 0.0


class SessionSummaryResponse(BaseModel):
    success: bool
    session_id: str
    saved: bool


class AnalyticsSummaryResponse(BaseModel):
    total_sessions: int
    total_detections: int
    unique_classes_count: int
    animal_classes_count: int
    total_points: int
    completed_quests_count: int


class AchievementItem(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    points: int
    condition_type: str
    threshold: int

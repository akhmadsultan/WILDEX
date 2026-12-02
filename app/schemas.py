from typing import List, Dict, Optional, Any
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


# --- Quest Adventure & Leaderboard Schemas ---

class QuestAnimalItem(BaseModel):
    order: int
    animal_id: str
    common_name: str
    scientific_name: str
    english_name: str
    detection_classes: List[str]
    silhouette_id: str
    illustration_id: str
    clue: str
    habitat: str
    diet: str
    characteristics: str
    interesting_fact: str


class QuestAdventureStartRequest(BaseModel):
    player_id: Optional[str] = None
    username: Optional[str] = "Petualang Rimba"
    avatar: Optional[str] = "explorer_owl"


class QuestAdventureStartResponse(BaseModel):
    success: bool = True
    session_id: str
    player_id: str
    started_at: float
    current_animal_index: int
    total_animals: int = 7
    target_animal: QuestAnimalItem
    completed_count: int = 0


class QuestValidateTargetRequest(BaseModel):
    session_id: str
    player_id: str
    animal_id: str
    detected_classes: List[str]
    confidences: Optional[Dict[str, float]] = None


class QuestValidateTargetResponse(BaseModel):
    validated: bool
    matched_target: Optional[str] = None
    current_animal_index: int
    next_animal_index: int
    is_quest_complete: bool
    xp_awarded: int
    feedback_message: str
    discovery_card: Optional[Dict[str, Any]] = None
    next_target_animal: Optional[QuestAnimalItem] = None
    completed_count: int = 0


class QuestAdventureCompleteRequest(BaseModel):
    session_id: str
    player_id: str


class QuestAdventureCompleteResponse(BaseModel):
    success: bool
    session_id: str
    player_id: str
    completion_time_seconds: float
    formatted_time: str
    total_xp: int
    bonus_xp: int
    status: str
    message: str


class QuestChangeTargetRequest(BaseModel):
    session_id: str
    player_id: str


class QuestChangeTargetResponse(BaseModel):
    success: bool = True
    session_id: str
    target_animal: QuestAnimalItem
    message: str = ""


class PlayerProfileRequest(BaseModel):
    username: str
    avatar: Optional[str] = "explorer_owl"


class PlayerProfileResponse(BaseModel):
    player_id: str
    username: str
    avatar: str
    total_xp: int
    created_at: float


class LeaderboardFastestItem(BaseModel):
    rank: int
    result_id: str
    player_id: str
    username: str
    avatar: str
    completed_count: int = 8
    total_animals: int = 8
    completion_time_seconds: float
    formatted_time: str
    total_xp: int
    completed_at: float


class LeaderboardXPItem(BaseModel):
    rank: int
    player_id: str
    username: str
    avatar: str
    total_xp: int
    total_discoveries: int
    created_at: float


class ExploreDiscoveryRequest(BaseModel):
    player_id: str
    animal_id: str
    confidence: float = 0.5


class ExploreDiscoveryResponse(BaseModel):
    success: bool
    animal_id: str
    xp_gained: int
    total_xp: int
    is_first_discovery: bool
    discovery_card: Optional[Dict[str, Any]] = None


# --- NesaMate Portal Integration Schemas ---

class NesaMateVerifyRequest(BaseModel):
    token: str = Field(..., min_length=1)


class NesaMateVerifyResponse(BaseModel):
    valid: bool
    visitor_id: Optional[int] = None
    post_id: Optional[int] = None
    display_name: Optional[str] = None
    email: Optional[str] = None
    message: Optional[str] = None


class NesaMateEventRequest(BaseModel):
    visitor_id: int
    event_type: str = Field(..., min_length=1)
    event_id: Optional[str] = None
    score: Optional[int] = None
    duration_s: Optional[int] = None
    payload: Optional[Dict[str, Any]] = None


class NesaMateEventResponse(BaseModel):
    sent: bool
    event_id: str
    status_code: Optional[int] = None
    detail: Optional[str] = None


"""API endpoints for NesaMate portal integration (server-side proxy)."""

from fastapi import APIRouter

from app.schemas import (
    NesaMateEventRequest,
    NesaMateEventResponse,
    NesaMateVerifyRequest,
    NesaMateVerifyResponse,
)
from app.services.nesamate_service import send_pos_event, verify_visitor_token

router = APIRouter(prefix="/nesamate", tags=["NesaMate Integration"])


@router.post("/verify", response_model=NesaMateVerifyResponse, summary="Verify NesaMate visitor token via backend")
def verify_nesamate_token(payload: NesaMateVerifyRequest):
    result = verify_visitor_token(payload.token)
    return NesaMateVerifyResponse(**result)


@router.post("/event", response_model=NesaMateEventResponse, summary="Forward visitor progress event to NesaMate")
def post_nesamate_event(payload: NesaMateEventRequest):
    result = send_pos_event(
        visitor_id=payload.visitor_id,
        event_type=payload.event_type,
        event_id=payload.event_id,
        score=payload.score,
        duration_s=payload.duration_s,
        payload=payload.payload,
    )
    return NesaMateEventResponse(**result)

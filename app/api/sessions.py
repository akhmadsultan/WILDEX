from fastapi import APIRouter

from app.schemas import (
    SessionCreateRequest,
    SessionCreateResponse,
    SessionSummaryRequest,
    SessionSummaryResponse
)
from app.services.session_service import session_service

router = APIRouter(tags=["Sessions"])


@router.post("/sessions", response_model=SessionCreateResponse, summary="Start a new exploration or quest session")
def start_session(payload: SessionCreateRequest):
    return session_service.create_session(mode=payload.mode)


@router.post("/sessions/{session_id}/summary", response_model=SessionSummaryResponse, summary="Submit exploration session summary")
def submit_session_summary(session_id: str, payload: SessionSummaryRequest):
    payload.session_id = session_id
    return session_service.save_summary(payload)

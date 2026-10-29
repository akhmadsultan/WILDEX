import time
import uuid
import logging
from typing import Dict, Any, List, Optional

from app.schemas import SessionCreateResponse, SessionSummaryRequest, SessionSummaryResponse

logger = logging.getLogger("ai_wildlife.session_service")


class SessionService:
    def __init__(self):
        self.active_sessions: Dict[str, Dict[str, Any]] = {}
        self.completed_sessions: List[Dict[str, Any]] = []

    def create_session(self, mode: str = "explore") -> SessionCreateResponse:
        session_id = f"sess_{uuid.uuid4().hex[:12]}"
        now = time.time()
        self.active_sessions[session_id] = {
            "session_id": session_id,
            "mode": mode,
            "start_time": now,
        }
        return SessionCreateResponse(session_id=session_id, start_time=now)

    def save_summary(self, summary: SessionSummaryRequest) -> SessionSummaryResponse:
        record = summary.model_dump()
        record["saved_at"] = time.time()
        self.completed_sessions.append(record)
        if summary.session_id in self.active_sessions:
            del self.active_sessions[summary.session_id]

        logger.info("Saved exploration session summary for: %s", summary.session_id)
        return SessionSummaryResponse(
            success=True,
            session_id=summary.session_id,
            saved=True
        )

    def get_completed_sessions(self) -> List[Dict[str, Any]]:
        return self.completed_sessions


session_service = SessionService()

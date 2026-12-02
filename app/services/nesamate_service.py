"""Server-side client for NesaMate portal integration (Pos 3 — WILDEX)."""

import logging
import uuid
from typing import Any, Dict, Optional

import httpx

from app.config import settings

logger = logging.getLogger("ai_wildlife.nesamate")


def is_configured() -> bool:
    """Return True when NesaMate base URL and POS key are configured."""
    return bool(settings.nesamate_base_url and settings.nesamate_pos_key)


def _headers() -> Dict[str, str]:
    return {
        "Content-Type": "application/json",
        "x-pos-key": settings.nesamate_pos_key,
    }


def verify_visitor_token(token: str) -> Dict[str, Any]:
    """Verify a visitor token with NesaMate POST /api/pos/verify."""
    clean_token = (token or "").strip()
    if not clean_token:
        return {"valid": False, "message": "Token kosong."}

    if not is_configured():
        logger.debug("NesaMate verify skipped: integration not configured.")
        return {"valid": False, "message": "Integrasi NesaMate belum dikonfigurasi."}

    url = f"{settings.nesamate_base_url}/api/pos/verify"
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(url, headers=_headers(), json={"token": clean_token})
        data = resp.json() if resp.content else {}
        if resp.status_code == 200 and data.get("valid"):
            return {
                "valid": True,
                "visitor_id": data.get("visitor_id"),
                "post_id": data.get("post_id"),
                "display_name": data.get("display_name"),
                "email": data.get("email"),
                "message": "Token terverifikasi.",
            }
        logger.warning("NesaMate verify failed (%s): %s", resp.status_code, data)
        return {
            "valid": False,
            "message": data.get("error") or data.get("message") or f"Verifikasi gagal ({resp.status_code}).",
        }
    except Exception as exc:
        logger.warning("NesaMate verify error: %s", exc)
        return {"valid": False, "message": "Gagal menghubungi server NesaMate."}


def send_pos_event(
    visitor_id: int,
    event_type: str,
    event_id: Optional[str] = None,
    score: Optional[int] = None,
    duration_s: Optional[int] = None,
    payload: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Send a visitor progress event to NesaMate POST /api/pos/event."""
    resolved_event_id = (event_id or "").strip() or f"wildex-{visitor_id}-{event_type}-{uuid.uuid4().hex[:8]}"

    if not is_configured():
        logger.debug("NesaMate event '%s' skipped: integration not configured.", event_type)
        return {
            "sent": False,
            "event_id": resolved_event_id,
            "status_code": None,
            "detail": "Integrasi NesaMate belum dikonfigurasi.",
        }

    body: Dict[str, Any] = {
        "visitor_id": int(visitor_id),
        "event_id": resolved_event_id,
        "event_type": event_type,
    }
    if score is not None:
        body["score"] = int(score)
    if duration_s is not None:
        body["duration_s"] = int(duration_s)
    if payload is not None:
        body["payload"] = payload

    url = f"{settings.nesamate_base_url}/api/pos/event"
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(url, headers=_headers(), json=body)
        if 200 <= resp.status_code < 300:
            logger.info("NesaMate event sent: type=%s visitor_id=%s event_id=%s", event_type, visitor_id, resolved_event_id)
            return {
                "sent": True,
                "event_id": resolved_event_id,
                "status_code": resp.status_code,
                "detail": "Event terkirim ke NesaMate.",
            }
        logger.warning("NesaMate event rejected (%s): %s", resp.status_code, resp.text[:300])
        return {
            "sent": False,
            "event_id": resolved_event_id,
            "status_code": resp.status_code,
            "detail": resp.text[:200] or f"HTTP {resp.status_code}",
        }
    except Exception as exc:
        logger.warning("NesaMate event error: %s", exc)
        return {
            "sent": False,
            "event_id": resolved_event_id,
            "status_code": None,
            "detail": str(exc),
        }

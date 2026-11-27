"""Narration API Endpoint - Streams pre-generated MP3 voice audio or generates on-demand via Gemini 3.8 Flash TTS.
Voice: id-id-storyteller-1 (Natural, warm, cheerful Indonesian female storyteller for kids).
"""
import asyncio
import base64
import logging
import os
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from google import genai

from app.config import settings
from app.repositories.content_repository import content_repository

logger = logging.getLogger("ai_wildlife.narration")
router = APIRouter(prefix="/narration", tags=["Audio Narration (TTS)"])

AUDIO_CACHE_DIR = settings.frontend_dir / "assets" / "audio" / "narration"
AUDIO_CACHE_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_TTS_MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
DEFAULT_VOICE = os.getenv("GEMINI_TTS_VOICE", "id-id-storyteller-1")
DEFAULT_STYLE = os.getenv(
    "GEMINI_TTS_STYLE",
    "warm, cheerful, friendly young Indonesian female guide speaking enthusiastically to children in clear standard Indonesian",
)


def _synthesize_gemini_tts_mp3(script: str) -> bytes:
    """Synthesize natural Indonesian female narration to MP3 bytes via Gemini 3.8 TTS."""
    client = genai.Client(http_options={"api_version": "v1beta"})
    interaction = client.interactions.create(
        model=DEFAULT_TTS_MODEL,
        input=[{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": script,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": DEFAULT_STYLE,
                }],
            }],
        }],
        response_format={"type": "audio", "mime_type": "audio/mp3"},
        generation_config={
            "speech_config": [
                {"voice": DEFAULT_VOICE},
            ]
        },
        store=False,
    )
    if not interaction.output_audio or not interaction.output_audio.data:
        raise RuntimeError("Gemini TTS did not return audio data.")
    return base64.b64decode(interaction.output_audio.data)


@router.get("/{animal_id}", summary="Get natural voice narration MP3 for a specific animal")
async def get_animal_narration(animal_id: str):
    clean_id = animal_id.lower().strip().replace(" ", "_")
    cached_file = AUDIO_CACHE_DIR / f"{clean_id}.mp3"

    # Return cached audio directly (zero latency)
    if cached_file.exists() and cached_file.stat().st_size > 1000:
        return FileResponse(
            path=cached_file,
            media_type="audio/mpeg",
            filename=f"{clean_id}.mp3",
            headers={"Cache-Control": "public, max-age=604800"}
        )

    # If not cached, check if animal exists in quest_animals or animals.json
    quest_animal = content_repository.get_quest_animal(clean_id)
    general_animal = content_repository.get_animal(clean_id) or content_repository.get_animal(clean_id.replace("_", " "))

    if not quest_animal and not general_animal:
        raise HTTPException(status_code=404, detail=f"Data satwa '{animal_id}' tidak ditemukan.")

    # Formulate kid-friendly narration text
    common_name = (quest_animal or general_animal).get("common_name") or (general_animal or {}).get("display_name") or clean_id.title()

    if quest_animal:
        fact = quest_animal.get("interesting_fact") or quest_animal.get("characteristics") or ""
        script = f"Wah, keren sekali! Kamu berhasil menemukan {common_name}! {fact}"
    else:
        desc = general_animal.get("short_description") or ""
        facts = general_animal.get("educational_facts") or []
        first_fact = facts[0] if facts else ""
        script = f"Wah, kamu menemukan {common_name}! {desc} {first_fact}"

    # Generate on-demand via Gemini 3.8 Flash TTS
    try:
        audio_bytes = await asyncio.to_thread(_synthesize_gemini_tts_mp3, script)
        cached_file.write_bytes(audio_bytes)
        return FileResponse(
            path=cached_file,
            media_type="audio/mpeg",
            filename=f"{clean_id}.mp3",
            headers={"Cache-Control": "public, max-age=604800"}
        )
    except Exception as e:
        logger.error("Failed to generate Gemini TTS narration for %s: %s", clean_id, e)
        raise HTTPException(status_code=500, detail="Gagal menghasilkan audio narasi.")

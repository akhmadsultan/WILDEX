import sqlite3
import json
import time
import uuid
import logging
import random
from pathlib import Path
from typing import List, Dict, Any, Optional

from app.config import settings
from app.repositories.content_repository import content_repository

logger = logging.getLogger("ai_wildlife.database")

DB_PATH = settings.data_dir / "wildlife_explorer.db"


def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initialize database tables for players, quest sessions, discoveries, and leaderboards."""
    conn = get_db_connection()
    cursor = conn.cursor()

    # Players table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS players (
        player_id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        avatar TEXT NOT NULL DEFAULT 'explorer_owl',
        total_xp INTEGER NOT NULL DEFAULT 0,
        created_at REAL NOT NULL
    )
    """)

    # Quest Sessions table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS quest_sessions (
        session_id TEXT PRIMARY KEY,
        player_id TEXT NOT NULL,
        started_at REAL NOT NULL,
        completed_at REAL,
        completion_time_seconds REAL,
        current_animal_index INTEGER NOT NULL DEFAULT 0,
        completed_animals_json TEXT NOT NULL DEFAULT '[]',
        total_xp INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'in_progress',
        current_target_animal_id TEXT,
        FOREIGN KEY (player_id) REFERENCES players (player_id)
    )
    """)

    # Migration for existing DBs: add active target column
    cursor.execute("PRAGMA table_info(quest_sessions)")
    cols = [row[1] for row in cursor.fetchall()]
    if "current_target_animal_id" not in cols:
        cursor.execute("ALTER TABLE quest_sessions ADD COLUMN current_target_animal_id TEXT")
        logger.info("Migrated quest_sessions: added current_target_animal_id")

    # Animal Discoveries table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS animal_discoveries (
        discovery_id TEXT PRIMARY KEY,
        player_id TEXT NOT NULL,
        animal_id TEXT NOT NULL,
        mode TEXT NOT NULL,
        discovered_at REAL NOT NULL,
        session_id TEXT,
        FOREIGN KEY (player_id) REFERENCES players (player_id)
    )
    """)

    # Leaderboard Results table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS leaderboard_results (
        result_id TEXT PRIMARY KEY,
        player_id TEXT NOT NULL,
        session_id TEXT UNIQUE NOT NULL,
        completion_time_seconds REAL NOT NULL,
        total_xp INTEGER NOT NULL,
        completed_at REAL NOT NULL,
        FOREIGN KEY (player_id) REFERENCES players (player_id),
        FOREIGN KEY (session_id) REFERENCES quest_sessions (session_id)
    )
    """)

    # Backfill active target for legacy/incomplete sessions
    try:
        cursor.execute(
            "SELECT session_id, current_animal_index, completed_animals_json, status, current_target_animal_id FROM quest_sessions"
        )
        rows = cursor.fetchall()
        for row in rows:
            if row["status"] == "completed":
                continue
            if row["current_target_animal_id"]:
                continue
            completed = json.loads(row["completed_animals_json"] or "[]")
            target = _pick_next_target(completed, exclude_id=None)
            if target:
                cursor.execute(
                    "UPDATE quest_sessions SET current_target_animal_id = ? WHERE session_id = ?",
                    (target, row["session_id"]),
                )
    except Exception as e:
        logger.warning("Quest session backfill skipped: %s", e)

    conn.commit()
    conn.close()
    logger.info("Database schema initialized at %s", DB_PATH)


# --- Player Operations ---

def get_or_create_player(username: str, avatar: str = "explorer_owl") -> Dict[str, Any]:
    username = username.strip() or "Petualang Rimba"
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM players WHERE username = ?", (username,))
    row = cursor.fetchone()

    if row:
        player = dict(row)
        conn.close()
        return player

    player_id = f"usr_{uuid.uuid4().hex[:10]}"
    now = time.time()
    cursor.execute(
        "INSERT INTO players (player_id, username, avatar, total_xp, created_at) VALUES (?, ?, ?, ?, ?)",
        (player_id, username, avatar, 0, now)
    )
    conn.commit()
    conn.close()
    return {
        "player_id": player_id,
        "username": username,
        "avatar": avatar,
        "total_xp": 0,
        "created_at": now
    }


def add_player_xp(player_id: str, xp_amount: int) -> int:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?", (xp_amount, player_id))
    cursor.execute("SELECT total_xp FROM players WHERE player_id = ?", (player_id,))
    row = cursor.fetchone()
    conn.commit()
    conn.close()
    return row["total_xp"] if row else 0


# --- Quest Session Operations ---

def _pick_next_target(completed_animals, exclude_id=None):
    """Pick next active quest target from animals not yet completed (random among candidates)."""
    all_animals = content_repository.get_quest_animals()
    completed_set = {str(a).lower().strip() for a in (completed_animals or [])}
    exclude_norm = str(exclude_id or "").lower().strip()
    candidates = [
        a["animal_id"]
        for a in all_animals
        if a.get("animal_id")
        and str(a["animal_id"]).lower().strip() not in completed_set
        and str(a["animal_id"]).lower().strip() != exclude_norm
    ]
    if not candidates:
        # if only excluded one remains (all others completed) allow returning None? try without exclude
        candidates = [
            a["animal_id"]
            for a in all_animals
            if a.get("animal_id") and str(a["animal_id"]).lower().strip() not in completed_set
        ]
    if not candidates:
        return None
    return random.choice(candidates)


def create_quest_session(player_id: str):
    session_id = f"qs_{uuid.uuid4().hex[:12]}"
    now = time.time()
    first = content_repository.get_quest_animal_by_order(1)
    initial_target = first["animal_id"] if first else _pick_next_target([], exclude_id=None)
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO quest_sessions (session_id, player_id, started_at, current_animal_index, completed_animals_json, total_xp, status, current_target_animal_id)
        VALUES (?, ?, ?, 0, '[]', 0, 'in_progress', ?)
    """, (session_id, player_id, now, initial_target))
    conn.commit()
    conn.close()
    return {
        "session_id": session_id,
        "player_id": player_id,
        "started_at": now,
        "current_animal_index": 0,
        "completed_animals": [],
        "total_xp": 0,
        "status": "in_progress",
        "current_target_animal_id": initial_target,
    }


def get_quest_session(session_id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["completed_animals"] = json.loads(d.get("completed_animals_json") or "[]")
    if d.get("status") != "completed":
        current = d.get("current_target_animal_id")
        completed_set = {str(a).lower().strip() for a in d.get("completed_animals", [])}
        if (not current) or (str(current).lower().strip() in completed_set):
            d["current_target_animal_id"] = _pick_next_target(d.get("completed_animals", []), exclude_id=current)
    return d


def update_quest_progress(session_id: str, animal_id: str, animal_index: int, xp_gained: int):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise ValueError(f"Session {session_id} not found.")

    completed = json.loads(row["completed_animals_json"] or "[]")

    # Idempotency: only award XP and advance progress if this animal hasn't been counted yet
    already_completed = animal_id in completed
    if not already_completed:
        completed.append(animal_id)
        new_xp = (row["total_xp"] or 0) + xp_gained
        next_index = len(completed)
        next_target = _pick_next_target(completed, exclude_id=animal_id)

        cursor.execute("""
            UPDATE quest_sessions
            SET current_animal_index = ?, completed_animals_json = ?, total_xp = ?, current_target_animal_id = ?
            WHERE session_id = ?
        """, (next_index, json.dumps(completed), new_xp, next_target, session_id))

        cursor.execute("UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?", (xp_gained, row["player_id"]))
    else:
        new_xp = row["total_xp"] or 0
        next_index = len(completed)
        next_target = row["current_target_animal_id"]

    conn.commit()
    conn.close()

    return {
        "session_id": session_id,
        "current_animal_index": next_index,
        "completed_animals": completed,
        "total_xp": new_xp,
        "current_target_animal_id": next_target,
    }


def set_quest_target(session_id: str, new_target_id):
    """Set active quest target (used for temporary skip/change). No XP/discovery side effects."""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE quest_sessions SET current_target_animal_id = ? WHERE session_id = ?",
        (new_target_id, session_id),
    )
    conn.commit()
    conn.close()
    return {"session_id": session_id, "current_target_animal_id": new_target_id}

QUEST_TIME_LIMIT_SECONDS = 900  # 15 minutes


def complete_quest_session(session_id: str, bonus_xp: int = 300) -> Dict[str, Any]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise ValueError(f"Session {session_id} not found.")

    if row["status"] == "completed":
        conn.close()
        # Return existing completed record without duplicate reward
        return dict(row)

    now = time.time()
    duration = max(1.0, round(now - row["started_at"], 2))
    final_xp = row["total_xp"] + bonus_xp

    # Cap duration to QUEST_TIME_LIMIT_SECONDS for fair leaderboard comparisons
    capped_duration = min(duration, QUEST_TIME_LIMIT_SECONDS)

    cursor.execute("""
        UPDATE quest_sessions
        SET completed_at = ?, completion_time_seconds = ?, total_xp = ?, status = 'completed'
        WHERE session_id = ?
    """, (now, capped_duration, final_xp, session_id))

    # Add bonus XP to player
    cursor.execute("UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?", (bonus_xp, row["player_id"]))

    # Insert into leaderboard (only sessions within the time limit)
    if capped_duration <= QUEST_TIME_LIMIT_SECONDS:
        result_id = f"lb_{uuid.uuid4().hex[:10]}"
        cursor.execute("""
            INSERT OR IGNORE INTO leaderboard_results (result_id, player_id, session_id, completion_time_seconds, total_xp, completed_at)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (result_id, row["player_id"], session_id, capped_duration, final_xp, now))

    conn.commit()
    conn.close()

    return {
        "session_id": session_id,
        "player_id": row["player_id"],
        "completion_time_seconds": capped_duration,
        "total_xp": final_xp,
        "completed_at": now,
        "status": "completed"
    }


# --- Discovery Records ---

def record_discovery(player_id: str, animal_id: str, mode: str, session_id: Optional[str] = None) -> bool:
    conn = get_db_connection()
    cursor = conn.cursor()
    discovery_id = f"disc_{uuid.uuid4().hex[:10]}"
    cursor.execute("""
        INSERT INTO animal_discoveries (discovery_id, player_id, animal_id, mode, discovered_at, session_id)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (discovery_id, player_id, animal_id, mode, time.time(), session_id))
    conn.commit()
    conn.close()
    return True


def get_player_discoveries(player_id: str) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT animal_id, MIN(discovered_at) as first_discovered, COUNT(*) as count, mode
        FROM animal_discoveries
        WHERE player_id = ?
        GROUP BY animal_id
    """, (player_id,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


# --- Leaderboard Queries ---

def get_fastest_quest_leaderboard(limit: int = 50) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT 
            lb.result_id,
            p.player_id,
            p.username,
            p.avatar,
            lb.completion_time_seconds,
            lb.total_xp,
            lb.completed_at
        FROM leaderboard_results lb
        JOIN players p ON lb.player_id = p.player_id
        ORDER BY lb.completion_time_seconds ASC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_total_xp_leaderboard(limit: int = 50) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT 
            p.player_id,
            p.username,
            p.avatar,
            p.total_xp,
            COUNT(DISTINCT d.animal_id) as total_discoveries,
            p.created_at
        FROM players p
        LEFT JOIN animal_discoveries d ON p.player_id = d.player_id
        GROUP BY p.player_id
        ORDER BY p.total_xp DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]

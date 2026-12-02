import json
import logging
import os
import random
import sqlite3
import time
import uuid
from typing import Any, Dict, List, Optional

import psycopg
from psycopg.rows import dict_row

from app.config import settings
from app.repositories.content_repository import content_repository

logger = logging.getLogger("ai_wildlife.database")

DB_PATH = settings.data_dir / "wildlife_explorer.db"
QUEST_TIME_LIMIT_SECONDS = 600  # 10 minutes


def _get_database_url() -> str:
    """Return configured PostgreSQL/Supabase URL if set, else empty string for SQLite."""
    env_val = os.getenv("DATABASE_URL")
    if env_val is not None:
        return env_val.strip()
    return (settings.database_url or "").strip()


def is_postgres() -> bool:
    url = _get_database_url().lower()
    return url.startswith("postgres://") or url.startswith("postgresql://")


class _DBConnectionWrapper:
    """Uniform context-free connection wrapper for SQLite and PostgreSQL (Supabase)."""

    def __init__(self, conn: Any, pg: bool):
        self._conn = conn
        self.pg = pg

    def execute(self, sql: str, params: tuple = ()):
        if self.pg:
            pg_sql = sql.replace("?", "%s")
            cur = self._conn.cursor()
            cur.execute(pg_sql, params)
            return cur
        return self._conn.execute(sql, params)

    def fetchone(self, sql: str, params: tuple = ()) -> Optional[Dict[str, Any]]:
        cur = self.execute(sql, params)
        row = cur.fetchone()
        return dict(row) if row is not None else None

    def fetchall(self, sql: str, params: tuple = ()) -> List[Dict[str, Any]]:
        cur = self.execute(sql, params)
        return [dict(r) for r in cur.fetchall()]

    def commit(self):
        self._conn.commit()

    def close(self):
        self._conn.close()


def get_db_connection() -> _DBConnectionWrapper:
    if is_postgres():
        url = _get_database_url()
        if "sslmode=" not in url.lower():
            sep = "&" if "?" in url else "?"
            url = f"{url}{sep}sslmode=require"
        conn = psycopg.connect(url, row_factory=dict_row, connect_timeout=10)
        return _DBConnectionWrapper(conn, pg=True)

    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return _DBConnectionWrapper(conn, pg=False)


def init_db():
    """Initialize database tables for players, quest sessions, discoveries, and leaderboards."""
    conn = get_db_connection()
    float_type = "DOUBLE PRECISION" if conn.pg else "REAL"

    try:
        conn.execute(f"""
        CREATE TABLE IF NOT EXISTS players (
            player_id TEXT PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            avatar TEXT NOT NULL DEFAULT 'explorer_owl',
            total_xp INTEGER NOT NULL DEFAULT 0,
            created_at {float_type} NOT NULL
        )
        """)

        conn.execute(f"""
        CREATE TABLE IF NOT EXISTS quest_sessions (
            session_id TEXT PRIMARY KEY,
            player_id TEXT NOT NULL,
            started_at {float_type} NOT NULL,
            completed_at {float_type},
            completion_time_seconds {float_type},
            current_animal_index INTEGER NOT NULL DEFAULT 0,
            completed_animals_json TEXT NOT NULL DEFAULT '[]',
            total_xp INTEGER NOT NULL DEFAULT 0,
            status TEXT NOT NULL DEFAULT 'in_progress',
            current_target_animal_id TEXT,
            FOREIGN KEY (player_id) REFERENCES players (player_id)
        )
        """)

        if not conn.pg:
            cols = [r["name"] for r in conn.fetchall("PRAGMA table_info(quest_sessions)")]
            if "current_target_animal_id" not in cols:
                conn.execute("ALTER TABLE quest_sessions ADD COLUMN current_target_animal_id TEXT")
                logger.info("Migrated quest_sessions: added current_target_animal_id")

        conn.execute(f"""
        CREATE TABLE IF NOT EXISTS animal_discoveries (
            discovery_id TEXT PRIMARY KEY,
            player_id TEXT NOT NULL,
            animal_id TEXT NOT NULL,
            mode TEXT NOT NULL,
            discovered_at {float_type} NOT NULL,
            session_id TEXT,
            FOREIGN KEY (player_id) REFERENCES players (player_id)
        )
        """)

        conn.execute(f"""
        CREATE TABLE IF NOT EXISTS leaderboard_results (
            result_id TEXT PRIMARY KEY,
            player_id TEXT NOT NULL,
            session_id TEXT UNIQUE NOT NULL,
            completion_time_seconds {float_type} NOT NULL,
            total_xp INTEGER NOT NULL,
            completed_at {float_type} NOT NULL,
            FOREIGN KEY (player_id) REFERENCES players (player_id),
            FOREIGN KEY (session_id) REFERENCES quest_sessions (session_id)
        )
        """)

        # Backfill active target for legacy/incomplete sessions
        try:
            rows = conn.fetchall(
                "SELECT session_id, current_animal_index, completed_animals_json, status, current_target_animal_id FROM quest_sessions"
            )
            for row in rows:
                if row["status"] == "completed" or row["current_target_animal_id"]:
                    continue
                completed = json.loads(row["completed_animals_json"] or "[]")
                target = _pick_next_target(completed, exclude_id=None)
                if target:
                    conn.execute(
                        "UPDATE quest_sessions SET current_target_animal_id = ? WHERE session_id = ?",
                        (target, row["session_id"]),
                    )
        except Exception as e:
            logger.warning("Quest session backfill skipped: %s", e)

        conn.commit()
    finally:
        conn.close()

    backend = "PostgreSQL (Supabase)" if is_postgres() else f"SQLite ({DB_PATH})"
    logger.info("Database schema initialized using %s", backend)


# --- Player Operations ---

def get_or_create_player(username: str, avatar: str = "explorer_owl") -> Dict[str, Any]:
    username = username.strip() or "Petualang Rimba"
    conn = get_db_connection()
    try:
        row = conn.fetchone("SELECT * FROM players WHERE username = ?", (username,))
        if row:
            return row

        player_id = f"usr_{uuid.uuid4().hex[:10]}"
        now = time.time()
        if conn.pg:
            conn.execute(
                "INSERT INTO players (player_id, username, avatar, total_xp, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (username) DO NOTHING",
                (player_id, username, avatar, 0, now),
            )
            conn.commit()
            created = conn.fetchone("SELECT * FROM players WHERE username = ?", (username,))
            if created:
                return created
        else:
            conn.execute(
                "INSERT INTO players (player_id, username, avatar, total_xp, created_at) VALUES (?, ?, ?, ?, ?)",
                (player_id, username, avatar, 0, now),
            )
            conn.commit()

        return {
            "player_id": player_id,
            "username": username,
            "avatar": avatar,
            "total_xp": 0,
            "created_at": now,
        }
    finally:
        conn.close()


def get_player_by_id(player_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        return conn.fetchone("SELECT * FROM players WHERE player_id = ?", (player_id,))
    finally:
        conn.close()


def add_player_xp(player_id: str, xp_amount: int) -> int:
    conn = get_db_connection()
    try:
        conn.execute("UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?", (xp_amount, player_id))
        row = conn.fetchone("SELECT total_xp FROM players WHERE player_id = ?", (player_id,))
        conn.commit()
        return row["total_xp"] if row else 0
    finally:
        conn.close()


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
    try:
        conn.execute(
            """
            INSERT INTO quest_sessions (session_id, player_id, started_at, current_animal_index, completed_animals_json, total_xp, status, current_target_animal_id)
            VALUES (?, ?, ?, 0, '[]', 0, 'in_progress', ?)
            """,
            (session_id, player_id, now, initial_target),
        )
        conn.commit()
    finally:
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
    try:
        d = conn.fetchone("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
    finally:
        conn.close()

    if not d:
        return None
    d["completed_animals"] = json.loads(d.get("completed_animals_json") or "[]")
    if d.get("status") != "completed":
        current = d.get("current_target_animal_id")
        completed_set = {str(a).lower().strip() for a in d.get("completed_animals", [])}
        if (not current) or (str(current).lower().strip() in completed_set):
            d["current_target_animal_id"] = _pick_next_target(d.get("completed_animals", []), exclude_id=current)
    return d


def update_quest_progress(session_id: str, animal_id: str, animal_index: int, xp_gained: int):
    conn = get_db_connection()
    try:
        row = conn.fetchone("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
        if not row:
            raise ValueError(f"Session {session_id} not found.")

        completed = json.loads(row["completed_animals_json"] or "[]")
        already_completed = animal_id in completed
        if not already_completed:
            completed.append(animal_id)
            new_xp = (row["total_xp"] or 0) + xp_gained
            next_index = len(completed)
            next_target = _pick_next_target(completed, exclude_id=animal_id)
            elapsed_now = min(
                max(1.0, round(time.time() - (row.get("started_at") or time.time()), 2)),
                QUEST_TIME_LIMIT_SECONDS,
            )

            conn.execute(
                """
                UPDATE quest_sessions
                SET current_animal_index = ?, completed_animals_json = ?, total_xp = ?, current_target_animal_id = ?, completion_time_seconds = ?
                WHERE session_id = ?
                """,
                (next_index, json.dumps(completed), new_xp, next_target, elapsed_now, session_id),
            )
            conn.execute(
                "UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?",
                (xp_gained, row["player_id"]),
            )
        else:
            new_xp = row["total_xp"] or 0
            next_index = len(completed)
            next_target = row["current_target_animal_id"]

        conn.commit()
    finally:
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
    try:
        conn.execute(
            "UPDATE quest_sessions SET current_target_animal_id = ? WHERE session_id = ?",
            (new_target_id, session_id),
        )
        conn.commit()
    finally:
        conn.close()
    return {"session_id": session_id, "current_target_animal_id": new_target_id}


def complete_quest_session(session_id: str, bonus_xp: int = 300) -> Dict[str, Any]:
    conn = get_db_connection()
    try:
        row = conn.fetchone("SELECT * FROM quest_sessions WHERE session_id = ?", (session_id,))
        if not row:
            raise ValueError(f"Session {session_id} not found.")

        if row["status"] == "completed":
            return row

        now = time.time()
        duration = max(1.0, round(now - row["started_at"], 2))
        final_xp = row["total_xp"] + bonus_xp
        capped_duration = min(duration, QUEST_TIME_LIMIT_SECONDS)

        conn.execute(
            """
            UPDATE quest_sessions
            SET completed_at = ?, completion_time_seconds = ?, total_xp = ?, status = 'completed'
            WHERE session_id = ?
            """,
            (now, capped_duration, final_xp, session_id),
        )
        conn.execute(
            "UPDATE players SET total_xp = total_xp + ? WHERE player_id = ?",
            (bonus_xp, row["player_id"]),
        )

        if capped_duration <= QUEST_TIME_LIMIT_SECONDS:
            result_id = f"lb_{uuid.uuid4().hex[:10]}"
            if conn.pg:
                conn.execute(
                    """
                    INSERT INTO leaderboard_results (result_id, player_id, session_id, completion_time_seconds, total_xp, completed_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    ON CONFLICT (session_id) DO NOTHING
                    """,
                    (result_id, row["player_id"], session_id, capped_duration, final_xp, now),
                )
            else:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO leaderboard_results (result_id, player_id, session_id, completion_time_seconds, total_xp, completed_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (result_id, row["player_id"], session_id, capped_duration, final_xp, now),
                )

        conn.commit()
    finally:
        conn.close()

    return {
        "session_id": session_id,
        "player_id": row["player_id"],
        "completion_time_seconds": capped_duration,
        "total_xp": final_xp,
        "completed_at": now,
        "status": "completed",
    }


# --- Discovery Records ---

def record_discovery(player_id: str, animal_id: str, mode: str, session_id: Optional[str] = None) -> bool:
    conn = get_db_connection()
    try:
        discovery_id = f"disc_{uuid.uuid4().hex[:10]}"
        conn.execute(
            """
            INSERT INTO animal_discoveries (discovery_id, player_id, animal_id, mode, discovered_at, session_id)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (discovery_id, player_id, animal_id, mode, time.time(), session_id),
        )
        conn.commit()
        return True
    finally:
        conn.close()


def get_player_discoveries(player_id: str) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        return conn.fetchall(
            """
            SELECT animal_id, MIN(discovered_at) as first_discovered, COUNT(*) as count, MAX(mode) as mode
            FROM animal_discoveries
            WHERE player_id = ?
            GROUP BY animal_id
            """,
            (player_id,),
        )
    finally:
        conn.close()


# --- Leaderboard Queries ---

def get_fastest_quest_leaderboard(limit: int = 50, offset: int = 0) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        return conn.fetchall(
            """
            SELECT
                qs.session_id as result_id,
                p.player_id,
                p.username,
                p.avatar,
                qs.current_animal_index as completed_count,
                COALESCE(qs.completion_time_seconds, 600.0) as completion_time_seconds,
                qs.total_xp,
                COALESCE(qs.completed_at, qs.started_at) as completed_at
            FROM quest_sessions qs
            JOIN players p ON qs.player_id = p.player_id
            WHERE qs.current_animal_index > 0
            ORDER BY qs.current_animal_index DESC, COALESCE(qs.completion_time_seconds, 600.0) ASC, qs.started_at ASC
            LIMIT ? OFFSET ?
            """,
            (limit, offset),
        )
    finally:
        conn.close()


def get_total_xp_leaderboard(limit: int = 50, offset: int = 0) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        return conn.fetchall(
            """
            SELECT
                p.player_id,
                p.username,
                p.avatar,
                p.total_xp,
                COUNT(DISTINCT d.animal_id) as total_discoveries,
                p.created_at
            FROM players p
            LEFT JOIN animal_discoveries d ON p.player_id = d.player_id
            GROUP BY p.player_id, p.username, p.avatar, p.total_xp, p.created_at
            ORDER BY p.total_xp DESC
            LIMIT ? OFFSET ?
            """,
            (limit, offset),
        )
    finally:
        conn.close()

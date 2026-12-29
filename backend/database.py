"""SQLite database layer aligned with baymax_database.sql."""

from __future__ import annotations

from contextlib import contextmanager
from datetime import datetime, timezone
import json
import sqlite3
import time
from typing import Any

from .care_data import DEFAULT_PREDEFINED_RULES, EMOTIONS, WELLNESS_POOLS
from .config import DB_PATH


def _get_connection(db_path: str | None = None) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path or DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session(db_path: str | None = None):
    conn = _get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: str | None = None) -> None:
    """Create tables matching baymax_database.sql and seed initial rows if empty."""
    with db_session(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS emotion_categories (
                emotion_id VARCHAR(50) PRIMARY KEY,
                emotion_name VARCHAR(100) NOT NULL,
                emoji VARCHAR(10) NOT NULL,
                color_hex VARCHAR(20) NOT NULL,
                description TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                user_id VARCHAR(100) PRIMARY KEY,
                username VARCHAR(100) NOT NULL DEFAULT 'Patient',
                tts_enabled INTEGER NOT NULL DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS predefined_rules (
                rule_id VARCHAR(100) PRIMARY KEY,
                keyword_trigger VARCHAR(150) NOT NULL,
                baymax_response TEXT NOT NULL,
                emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS mood_scans (
                scan_id VARCHAR(100) PRIMARY KEY,
                user_id VARCHAR(100) REFERENCES users(user_id),
                user_input TEXT NOT NULL,
                emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
                confidence_pct INT NOT NULL CHECK (confidence_pct BETWEEN 0 AND 100),
                distress_rating INT NOT NULL CHECK (distress_rating BETWEEN 1 AND 10),
                is_voice_scan INTEGER NOT NULL DEFAULT 0,
                acoustic_volume NUMERIC(4,2),
                speech_wpm INT,
                acoustic_notes TEXT,
                suggestions_json TEXT,
                scan_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                message_id VARCHAR(100) PRIMARY KEY,
                user_id VARCHAR(100) REFERENCES users(user_id),
                sender VARCHAR(20) NOT NULL CHECK (sender IN ('user', 'baymax')),
                message_text TEXT NOT NULL,
                emotion_id VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS wellness_suggestions (
                suggestion_id INTEGER PRIMARY KEY AUTOINCREMENT,
                emotion_id VARCHAR(50) REFERENCES emotion_categories(emotion_id),
                tip_category VARCHAR(20) NOT NULL CHECK (tip_category IN ('physical', 'mental', 'affirmation')),
                tip_content TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_predefined_rules_keyword ON predefined_rules(keyword_trigger);
            CREATE INDEX IF NOT EXISTS idx_mood_scans_user ON mood_scans(user_id);
            CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id);
            """
        )

        # Seed emotion categories
        for emotion in EMOTIONS.values():
            conn.execute(
                """
                INSERT OR IGNORE INTO emotion_categories (emotion_id, emotion_name, emoji, color_hex, description)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    emotion["id"],
                    emotion["name"],
                    emotion["emoji"],
                    emotion["colorHex"],
                    emotion["description"],
                ),
            )

        # Seed default user
        conn.execute(
            """
            INSERT OR IGNORE INTO users (user_id, username, tts_enabled)
            VALUES ('usr_default_01', 'Default Patient', 1)
            """
        )

        # Seed predefined rules only if table is empty (preserve user deletions)
        rule_count = conn.execute("SELECT COUNT(*) FROM predefined_rules").fetchone()[0]
        if rule_count == 0:
            for rule_id, keyword, response, emotion_id in DEFAULT_PREDEFINED_RULES:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO predefined_rules (rule_id, keyword_trigger, baymax_response, emotion_id)
                    VALUES (?, ?, ?, ?)
                    """,
                    (rule_id, keyword, response, emotion_id),
                )

        # Seed wellness suggestions if table is empty
        suggestion_count = conn.execute("SELECT COUNT(*) FROM wellness_suggestions").fetchone()[0]
        if suggestion_count == 0:
            for emotion_id, pool in WELLNESS_POOLS.items():
                for tip in pool["physical"]:
                    conn.execute(
                        "INSERT INTO wellness_suggestions (emotion_id, tip_category, tip_content) VALUES (?, 'physical', ?)",
                        (emotion_id, tip),
                    )
                for tip in pool["mental"]:
                    conn.execute(
                        "INSERT INTO wellness_suggestions (emotion_id, tip_category, tip_content) VALUES (?, 'mental', ?)",
                        (emotion_id, tip),
                    )
                for tip in pool["affirmations"]:
                    conn.execute(
                        "INSERT INTO wellness_suggestions (emotion_id, tip_category, tip_content) VALUES (?, 'affirmation', ?)",
                        (emotion_id, tip),
                    )


def get_predefined_rules(db_path: str | None = None) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            """
            SELECT rule_id, keyword_trigger, baymax_response, emotion_id, created_at
            FROM predefined_rules
            ORDER BY created_at DESC, rule_id DESC
            """
        ).fetchall()
        return [
            {
                "id": row["rule_id"],
                "keyword": row["keyword_trigger"],
                "response": row["baymax_response"],
                "emotionId": row["emotion_id"] or "neutral",
                "createdAt": row["created_at"],
            }
            for row in rows
        ]


def add_predefined_rule(
    keyword: str,
    response: str,
    emotion_id: str = "neutral",
    db_path: str | None = None,
) -> dict[str, Any]:
    clean_emotion = emotion_id.lower().strip()
    if clean_emotion not in EMOTIONS:
        clean_emotion = "neutral"

    rule_id = f"rule-{int(time.time() * 1000)}"
    clean_keyword = keyword.strip().lower()
    clean_response = response.strip()

    with db_session(db_path) as conn:
        conn.execute(
            """
            INSERT INTO predefined_rules (rule_id, keyword_trigger, baymax_response, emotion_id)
            VALUES (?, ?, ?, ?)
            """,
            (rule_id, clean_keyword, clean_response, clean_emotion),
        )

    return {
        "id": rule_id,
        "keyword": clean_keyword,
        "response": clean_response,
        "emotionId": clean_emotion,
    }


def delete_predefined_rule(rule_id: str, db_path: str | None = None) -> bool:
    with db_session(db_path) as conn:
        cur = conn.execute("DELETE FROM predefined_rules WHERE rule_id = ?", (rule_id,))
        return cur.rowcount > 0


def match_predefined_rule(user_input: str, db_path: str | None = None) -> dict[str, Any] | None:
    if not user_input:
        return None
    lower_input = user_input.lower()
    rules = get_predefined_rules(db_path)
    # Prefer longer keyword matches first so "head pain" matches before "pain"
    rules_sorted = sorted(rules, key=lambda r: len(r["keyword"]), reverse=True)
    for rule in rules_sorted:
        kw = (rule.get("keyword") or "").lower().strip()
        if kw and kw in lower_input:
            return rule
    return None


def export_rules_sql(db_path: str | None = None) -> str:
    rules = get_predefined_rules(db_path)
    lines = [
        "-- BAYMAX PREDEFINED INPUT MAPPINGS DATABASE EXPORT",
        f"-- Generated: {datetime.now(timezone.utc).isoformat()}",
        "",
        "CREATE TABLE IF NOT EXISTS predefined_rules (",
        "    rule_id VARCHAR(100) PRIMARY KEY,",
        "    keyword_trigger VARCHAR(150) NOT NULL,",
        "    baymax_response TEXT NOT NULL,",
        "    emotion_id VARCHAR(50)",
        ");",
        "",
    ]
    for rule in rules:
        escaped_key = rule["keyword"].replace("'", "''")
        escaped_resp = rule["response"].replace("'", "''")
        emotion = rule.get("emotionId") or "neutral"
        lines.append(
            "INSERT INTO predefined_rules (rule_id, keyword_trigger, baymax_response, emotion_id) "
            f"VALUES ('{rule['id']}', '{escaped_key}', '{escaped_resp}', '{emotion}');"
        )
    return "\n".join(lines) + "\n"


def save_mood_scan(
    scan_result: dict[str, Any],
    user_input: str,
    user_id: str = "usr_default_01",
    audio_metrics: dict[str, Any] | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    emotion = scan_result.get("emotion") or EMOTIONS["neutral"]
    emotion_id = emotion.get("id", "neutral")
    if emotion_id not in EMOTIONS:
        emotion_id = "neutral"

    scan_id = scan_result.get("id") or f"scan-{int(time.time() * 1000)}"
    confidence = max(0, min(100, int(scan_result.get("confidence", 85))))
    distress = max(1, min(10, int(scan_result.get("distressRating", 2))))
    is_voice = 1 if scan_result.get("isVoiceAnalyzed") else 0
    avg_vol = audio_metrics.get("averageVolume") if audio_metrics else None
    speech_wpm = audio_metrics.get("speechRateWpm") if audio_metrics else None
    acoustic_notes = scan_result.get("acousticNotes")
    suggestions_json = json.dumps(scan_result.get("suggestions") or {})
    timestamp = scan_result.get("timestamp") or datetime.now(timezone.utc).isoformat()

    with db_session(db_path) as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO mood_scans (
                scan_id, user_id, user_input, emotion_id, confidence_pct,
                distress_rating, is_voice_scan, acoustic_volume, speech_wpm,
                acoustic_notes, suggestions_json, scan_timestamp
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                scan_id,
                user_id,
                user_input,
                emotion_id,
                confidence,
                distress,
                is_voice,
                avg_vol,
                speech_wpm,
                acoustic_notes,
                suggestions_json,
                timestamp,
            ),
        )
    return scan_result


def get_mood_history(
    user_id: str = "usr_default_01",
    limit: int = 50,
    db_path: str | None = None,
) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            """
            SELECT scan_id, user_input, emotion_id, confidence_pct, distress_rating,
                   is_voice_scan, acoustic_volume, speech_wpm, acoustic_notes,
                   suggestions_json, scan_timestamp
            FROM mood_scans
            WHERE user_id = ?
            ORDER BY scan_timestamp DESC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()

        history: list[dict[str, Any]] = []
        for row in rows:
            emotion_obj = EMOTIONS.get(row["emotion_id"] or "neutral", EMOTIONS["neutral"])
            suggestions = None
            if row["suggestions_json"]:
                try:
                    suggestions = json.loads(row["suggestions_json"])
                except json.JSONDecodeError:
                    suggestions = None

            history.append(
                {
                    "id": row["scan_id"],
                    "userInput": row["user_input"],
                    "emotion": emotion_obj,
                    "confidence": row["confidence_pct"],
                    "distressRating": row["distress_rating"],
                    "isVoiceAnalyzed": bool(row["is_voice_scan"]),
                    "acousticVolume": row["acoustic_volume"],
                    "speechWpm": row["speech_wpm"],
                    "acousticNotes": row["acoustic_notes"],
                    "suggestions": suggestions,
                    "timestamp": row["scan_timestamp"],
                }
            )
        return history


def clear_mood_history(user_id: str = "usr_default_01", db_path: str | None = None) -> None:
    with db_session(db_path) as conn:
        conn.execute("DELETE FROM mood_scans WHERE user_id = ?", (user_id,))


def save_chat_message(
    sender: str,
    message_text: str,
    user_id: str = "usr_default_01",
    emotion_id: str | None = None,
    message_id: str | None = None,
    created_at: str | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    msg_id = message_id or f"msg-{int(time.time() * 1000)}"
    ts = created_at or datetime.now(timezone.utc).isoformat()
    with db_session(db_path) as conn:
        conn.execute(
            """
            INSERT INTO chat_messages (message_id, user_id, sender, message_text, emotion_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (msg_id, user_id, sender, message_text, emotion_id, ts),
        )
    return {
        "id": msg_id,
        "sender": sender,
        "text": message_text,
        "emotionId": emotion_id,
        "timestamp": ts,
    }


def get_chat_messages(
    user_id: str = "usr_default_01",
    limit: int = 100,
    db_path: str | None = None,
) -> list[dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            """
            SELECT message_id, sender, message_text, emotion_id, created_at
            FROM chat_messages
            WHERE user_id = ?
            ORDER BY created_at ASC
            LIMIT ?
            """,
            (user_id, limit),
        ).fetchall()
        return [
            {
                "id": row["message_id"],
                "sender": row["sender"],
                "text": row["message_text"],
                "emotionId": row["emotion_id"],
                "timestamp": row["created_at"],
            }
            for row in rows
        ]


def clear_chat_messages(user_id: str = "usr_default_01", db_path: str | None = None) -> None:
    with db_session(db_path) as conn:
        conn.execute("DELETE FROM chat_messages WHERE user_id = ?", (user_id,))


def get_wellness_tips_from_db(emotion_id: str, db_path: str | None = None) -> dict[str, list[str]]:
    clean_id = (emotion_id or "neutral").lower()
    if clean_id not in EMOTIONS:
        clean_id = "neutral"
    with db_session(db_path) as conn:
        rows = conn.execute(
            """
            SELECT tip_category, tip_content
            FROM wellness_suggestions
            WHERE emotion_id = ?
            """,
            (clean_id,),
        ).fetchall()

    grouped: dict[str, list[str]] = {"physical": [], "mental": [], "affirmation": []}
    for row in rows:
        cat = row["tip_category"]
        if cat in grouped:
            grouped[cat].append(row["tip_content"])
    return grouped


def get_user_settings(user_id: str = "usr_default_01", db_path: str | None = None) -> dict[str, Any]:
    with db_session(db_path) as conn:
        row = conn.execute(
            "SELECT user_id, username, tts_enabled, created_at FROM users WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if not row:
            return {"userId": user_id, "username": "Default Patient", "ttsEnabled": True}
        return {
            "userId": row["user_id"],
            "username": row["username"],
            "ttsEnabled": bool(row["tts_enabled"]),
            "createdAt": row["created_at"],
        }


def update_user_settings(
    user_id: str = "usr_default_01",
    username: str | None = None,
    tts_enabled: bool | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    current = get_user_settings(user_id, db_path)
    new_username = username.strip() if username is not None and username.strip() else current["username"]
    new_tts = current["ttsEnabled"] if tts_enabled is None else bool(tts_enabled)

    with db_session(db_path) as conn:
        conn.execute(
            """
            INSERT INTO users (user_id, username, tts_enabled)
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                username = excluded.username,
                tts_enabled = excluded.tts_enabled
            """,
            (user_id, new_username, 1 if new_tts else 0),
        )
    return get_user_settings(user_id, db_path)

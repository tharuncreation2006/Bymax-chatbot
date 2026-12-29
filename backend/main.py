"""FastAPI entry point for the Baymax Emotion & Healthcare Companion backend."""

from __future__ import annotations

from contextlib import asynccontextmanager
import time
from typing import Any

from fastapi import FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .care_data import BAYMAX_PERSONALITY, EMOTIONS
from .config import DB_PATH, get_cors_origins, resolve_api_key
from .database import (
    add_predefined_rule,
    clear_chat_messages,
    clear_mood_history,
    delete_predefined_rule,
    export_rules_sql,
    get_chat_messages,
    get_mood_history,
    get_predefined_rules,
    get_user_settings,
    init_db,
    save_chat_message,
    save_mood_scan,
    update_user_settings,
)
from .emotion_engine import (
    analyze_text_emotion,
    analyze_voice_emotion,
    extract_audio_metrics_from_bytes,
    generate_baymax_response,
    get_stochastic_suggestions,
    verify_gemini_api_key,
)
from .ml.predictor import ai_engine
from .schemas import (
    ApiKeyVerifyRequest,
    ChatRequest,
    PredefinedRuleCreate,
    SuggestionRequest,
    TextAnalyzeRequest,
    UserSettingsUpdate,
    VoiceAnalyzeRequest,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(DB_PATH)
    ai_engine.ensure_loaded()
    yield


app = FastAPI(
    title="Baymax Emotion & Healthcare Companion API",
    version="1.0.0",
    description="Voice and text emotion analysis, SQLite rule engine, and personalized wellness suggestion API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _pick_api_key(body_key: str | None, header_key: str | None) -> str:
    return resolve_api_key(body_key or header_key)


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    """Return service status, database readiness, AI model status, and whether an AI API key is configured."""
    init_db(DB_PATH)
    ai_engine.ensure_loaded()
    return {
        "status": "ok",
        "service": "baymax-emotion-backend",
        "databaseReady": True,
        "aiModelsLoaded": True,
        "aiKeyConfigured": bool(resolve_api_key()),
        "emotionsSupported": list(EMOTIONS.keys()),
    }


@app.get("/api/ai/status")
def ai_model_status() -> dict[str, Any]:
    """Return trained scikit-learn model metrics, dataset sizes, and algorithms."""
    ai_engine.ensure_loaded()
    return {
        "loaded": True,
        "metrics": ai_engine.metrics,
    }


@app.post("/api/ai/retrain")
def retrain_ai_models() -> dict[str, Any]:
    """Retrain scikit-learn text, voice acoustic, and distress models from datasets."""
    metrics = ai_engine.reload_after_retrain()
    return {
        "retrained": True,
        "metrics": metrics,
    }


@app.post("/api/analyze/text")
def analyze_text_endpoint(
    payload: TextAnalyzeRequest,
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Analyze text emotion, generate suggestions, and optionally save to mood scan history."""
    api_key = _pick_api_key(payload.apiKey, x_api_key)
    scan_result = analyze_text_emotion(payload.text, api_key=api_key, db_path=DB_PATH)
    reply = generate_baymax_response(payload.text, scan_result, db_path=DB_PATH)
    scan_result.pop("aiDraftResponse", None)

    if payload.saveToHistory:
        save_mood_scan(scan_result, user_input=payload.text, user_id=payload.userId, db_path=DB_PATH)

    return {
        "scanResult": scan_result,
        "reply": reply,
    }


@app.post("/api/analyze/voice")
def analyze_voice_endpoint(
    payload: VoiceAnalyzeRequest,
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Analyze speech transcript + Web Audio acoustic metrics and return emotion + suggestions."""
    transcript = payload.transcript.strip() or "I am checking in with a voice scan."
    api_key = _pick_api_key(payload.apiKey, x_api_key)
    metrics_dict = payload.audioMetrics.model_dump()

    scan_result = analyze_voice_emotion(
        transcript=transcript,
        audio_metrics=metrics_dict,
        api_key=api_key,
        db_path=DB_PATH,
    )
    reply = generate_baymax_response(transcript, scan_result, db_path=DB_PATH)
    scan_result.pop("aiDraftResponse", None)

    if payload.saveToHistory:
        save_mood_scan(
            scan_result,
            user_input=f"[Voice Scan] {transcript}",
            user_id=payload.userId,
            audio_metrics=metrics_dict,
            db_path=DB_PATH,
        )

    return {
        "scanResult": scan_result,
        "reply": reply,
        "transcript": transcript,
    }


@app.post("/api/analyze/voice-audio")
async def analyze_voice_audio_endpoint(
    audio: UploadFile = File(...),
    transcript: str = Form(default=""),
    userId: str = Form(default="usr_default_01"),
    saveToHistory: bool = Form(default=True),
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Extract real acoustic features from an uploaded audio file and analyze emotion."""
    raw_bytes = await audio.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")

    try:
        extracted_metrics = extract_audio_metrics_from_bytes(raw_bytes, transcript=transcript)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    effective_transcript = transcript.strip() or "Voice acoustic scan submitted."
    api_key = resolve_api_key(x_api_key)

    scan_result = analyze_voice_emotion(
        transcript=effective_transcript,
        audio_metrics=extracted_metrics,
        api_key=api_key,
        db_path=DB_PATH,
    )
    reply = generate_baymax_response(effective_transcript, scan_result, db_path=DB_PATH)
    scan_result.pop("aiDraftResponse", None)

    if saveToHistory:
        save_mood_scan(
            scan_result,
            user_input=f"[Voice Audio] {effective_transcript}",
            user_id=userId,
            audio_metrics=extracted_metrics,
            db_path=DB_PATH,
        )

    return {
        "scanResult": scan_result,
        "reply": reply,
        "transcript": effective_transcript,
        "audioMetrics": extracted_metrics,
    }


@app.post("/api/chat")
def chat_endpoint(
    payload: ChatRequest,
    x_api_key: str | None = Header(default=None),
) -> dict[str, Any]:
    """Process a user text or voice chat turn, persist messages and scan, and return Baymax's reply."""
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message text cannot be empty.")

    api_key = _pick_api_key(payload.apiKey, x_api_key)
    metrics_dict = payload.audioMetrics.model_dump() if payload.audioMetrics else None

    if payload.isVoice:
        scan_result = analyze_voice_emotion(
            transcript=text,
            audio_metrics=metrics_dict,
            api_key=api_key,
            db_path=DB_PATH,
        )
        display_user_text = f'🎤 [Voice Scan]: "{text}"'
    else:
        scan_result = analyze_text_emotion(text, api_key=api_key, db_path=DB_PATH)
        display_user_text = text

    reply = generate_baymax_response(text, scan_result, db_path=DB_PATH)
    scan_result.pop("aiDraftResponse", None)

    emotion_id = (scan_result.get("emotion") or {}).get("id", "neutral")
    now_ms = int(time.time() * 1000)

    user_msg = save_chat_message(
        sender="user",
        message_text=display_user_text,
        user_id=payload.userId,
        emotion_id=emotion_id,
        message_id=f"msg-{now_ms}",
        db_path=DB_PATH,
    )
    baymax_msg = save_chat_message(
        sender="baymax",
        message_text=reply,
        user_id=payload.userId,
        emotion_id=emotion_id,
        message_id=f"msg-{now_ms + 1}",
        db_path=DB_PATH,
    )

    save_mood_scan(
        scan_result,
        user_input=display_user_text,
        user_id=payload.userId,
        audio_metrics=metrics_dict,
        db_path=DB_PATH,
    )

    return {
        "scanResult": scan_result,
        "reply": reply,
        "userMessage": user_msg,
        "baymaxMessage": baymax_msg,
    }


@app.post("/api/suggestions")
def generate_suggestions_endpoint(payload: SuggestionRequest) -> dict[str, Any]:
    """Generate fresh context-ranked & stochastically sampled suggestions."""
    suggestions = get_stochastic_suggestions(
        emotion_id=payload.emotionId,
        distress_rating=payload.distressRating,
        db_path=DB_PATH,
        user_text=payload.userText,
        stochastic_jitter=True,
    )
    return {"suggestions": suggestions}


@app.get("/api/suggestions/{emotion_id}")
def get_suggestions_by_emotion(
    emotion_id: str,
    distress: int = Query(default=3, ge=1, le=10),
) -> dict[str, Any]:
    """GET variant to fetch or re-roll suggestions for an emotion."""
    suggestions = get_stochastic_suggestions(
        emotion_id=emotion_id,
        distress_rating=distress,
        db_path=DB_PATH,
    )
    return {"suggestions": suggestions}


@app.get("/api/history")
def list_mood_history(
    userId: str = Query(default="usr_default_01"),
    limit: int = Query(default=50, ge=1, le=200),
) -> dict[str, Any]:
    """Fetch stored mood diagnostic scans."""
    return {"history": get_mood_history(user_id=userId, limit=limit, db_path=DB_PATH)}


@app.delete("/api/history")
def delete_mood_history(userId: str = Query(default="usr_default_01")) -> dict[str, Any]:
    """Clear stored mood diagnostic scans for a user."""
    clear_mood_history(user_id=userId, db_path=DB_PATH)
    return {"history": [], "cleared": True}


@app.get("/api/chat/history")
def list_chat_history(
    userId: str = Query(default="usr_default_01"),
    limit: int = Query(default=100, ge=1, le=500),
) -> dict[str, Any]:
    """Return persisted chat messages or initial Baymax greeting if none exist yet."""
    messages = get_chat_messages(user_id=userId, limit=limit, db_path=DB_PATH)
    if not messages:
        return {
            "messages": [
                {
                    "id": "initial-msg",
                    "sender": "baymax",
                    "text": BAYMAX_PERSONALITY["greeting"],
                    "emotionId": "neutral",
                    "timestamp": None,
                }
            ]
        }
    return {"messages": messages}


@app.delete("/api/chat/history")
def delete_chat_history(userId: str = Query(default="usr_default_01")) -> dict[str, Any]:
    """Clear chat message history for a user."""
    clear_chat_messages(user_id=userId, db_path=DB_PATH)
    return {"cleared": True}


@app.get("/api/rules")
def list_rules() -> dict[str, Any]:
    """List predefined keyword-to-response SQL rules."""
    return {"rules": get_predefined_rules(DB_PATH)}


@app.post("/api/rules", status_code=201)
def create_rule(payload: PredefinedRuleCreate) -> dict[str, Any]:
    """Add a new predefined keyword trigger rule."""
    created = add_predefined_rule(
        keyword=payload.keyword,
        response=payload.response,
        emotion_id=payload.emotionId,
        db_path=DB_PATH,
    )
    return {"rule": created, "rules": get_predefined_rules(DB_PATH)}


@app.delete("/api/rules/{rule_id}")
def remove_rule(rule_id: str) -> dict[str, Any]:
    """Delete a predefined rule by ID."""
    deleted = delete_predefined_rule(rule_id, db_path=DB_PATH)
    if not deleted:
        raise HTTPException(status_code=404, detail="Predefined rule not found.")
    return {"deleted": True, "rules": get_predefined_rules(DB_PATH)}


@app.get("/api/rules/export-sql", response_class=PlainTextResponse)
def download_rules_sql() -> PlainTextResponse:
    """Export all active predefined rules as executable SQL statements."""
    sql_content = export_rules_sql(DB_PATH)
    return PlainTextResponse(
        content=sql_content,
        media_type="text/plain; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="baymax_database_export.sql"'},
    )


@app.get("/api/settings")
def read_settings(userId: str = Query(default="usr_default_01")) -> dict[str, Any]:
    """Get persisted user profile & TTS settings."""
    return {"settings": get_user_settings(user_id=userId, db_path=DB_PATH)}


@app.put("/api/settings")
def write_settings(
    payload: UserSettingsUpdate,
    userId: str = Query(default="usr_default_01"),
) -> dict[str, Any]:
    """Update user profile & TTS settings."""
    updated = update_user_settings(
        user_id=userId,
        username=payload.username,
        tts_enabled=payload.ttsEnabled,
        db_path=DB_PATH,
    )
    return {"settings": updated}


@app.post("/api/verify-key")
def verify_key_endpoint(payload: ApiKeyVerifyRequest) -> dict[str, Any]:
    """Verify whether a Gemini / Emotional Healthcare API key is valid."""
    return verify_gemini_api_key(payload.apiKey)

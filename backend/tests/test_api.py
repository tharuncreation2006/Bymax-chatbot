"""End-to-end API tests for the Baymax Emotion & Healthcare Companion backend."""

from __future__ import annotations

import io
import math
import struct
import wave

from fastapi.testclient import TestClient
import pytest

import backend.config as config_mod
import backend.database as db_mod
import backend.main as main_mod


@pytest.fixture()
def client(tmp_path, monkeypatch):
    """Provide a FastAPI TestClient backed by an isolated temporary SQLite database."""
    test_db = str(tmp_path / "test_baymax.db")
    monkeypatch.setattr(config_mod, "DB_PATH", test_db)
    monkeypatch.setattr(db_mod, "DB_PATH", test_db)
    monkeypatch.setattr(main_mod, "DB_PATH", test_db)
    # Force local deterministic engine by clearing API keys during unit tests
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("EMOTIONAL_HEALTH_API_KEY", raising=False)
    monkeypatch.delenv("VITE_GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("VITE_EMOTIONAL_HEALTH_API_KEY", raising=False)

    with TestClient(main_mod.app) as test_client:
        yield test_client


def _make_wav_bytes(duration_sec: float = 1.2, freq_hz: float = 180.0, amplitude: float = 0.25) -> bytes:
    """Generate a synthetic mono PCM WAV audio buffer with a brief pause."""
    sample_rate = 16000
    total_samples = int(sample_rate * duration_sec)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for i in range(total_samples):
            # Insert a 0.25s pause in the middle
            if int(sample_rate * 0.45) <= i <= int(sample_rate * 0.70):
                val = 0
            else:
                sample = amplitude * math.sin(2.0 * math.pi * freq_hz * (i / sample_rate))
                val = int(max(-1.0, min(1.0, sample)) * 32767)
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


def test_health_endpoint(client: TestClient):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["databaseReady"] is True
    assert set(body["emotionsSupported"]) == {
        "joy",
        "sadness",
        "anxiety",
        "anger",
        "stress",
        "fatigue",
        "neutral",
    }


def test_text_emotion_analysis_and_suggestions(client: TestClient):
    resp = client.post(
        "/api/analyze/text",
        json={"text": "I feel very anxious and nervous about tomorrow"},
    )
    assert resp.status_code == 200
    data = resp.json()
    scan = data["scanResult"]
    assert scan["emotion"]["id"] == "anxiety"
    assert 60 <= scan["confidence"] <= 99
    assert 5 <= scan["distressRating"] <= 10
    assert len(scan["suggestions"]["physical"]) == 3
    assert len(scan["suggestions"]["mental"]) == 3
    assert scan["suggestions"]["affirmation"]
    assert "[Emotional State:" in data["reply"]


def test_text_negation_handling(client: TestClient):
    resp = client.post(
        "/api/analyze/text",
        json={"text": "I am not happy today"},
    )
    assert resp.status_code == 200
    assert resp.json()["scanResult"]["emotion"]["id"] == "sadness"


def test_voice_metrics_analysis(client: TestClient):
    resp = client.post(
        "/api/analyze/voice",
        json={
            "transcript": "Everything is piling up and I am overwhelmed",
            "audioMetrics": {
                "averageVolume": 0.55,
                "volumeVariance": 0.20,
                "speechRateWpm": 160,
                "pauseCount": 2,
            },
        },
    )
    assert resp.status_code == 200
    scan = resp.json()["scanResult"]
    assert scan["isVoiceAnalyzed"] is True
    assert scan["emotion"]["id"] in {"stress", "anxiety"}
    assert "Rapid speech cadence" in scan["acousticNotes"]

    anx_resp = client.post(
        "/api/analyze/voice",
        json={
            "transcript": "I feel so nervous and shaky right now",
            "audioMetrics": {
                "averageVolume": 0.50,
                "volumeVariance": 0.20,
                "speechRateWpm": 182,
                "pauseCount": 3,
                "pitchHz": 228.0,
                "pitchVariance": 46.0,
            },
        },
    )
    assert anx_resp.status_code == 200
    assert anx_resp.json()["scanResult"]["emotion"]["id"] == "anxiety"


def test_voice_audio_upload_analysis(client: TestClient):
    wav_bytes = _make_wav_bytes(duration_sec=1.2, freq_hz=190.0, amplitude=0.18)
    resp = client.post(
        "/api/analyze/voice-audio",
        files={"audio": ("sample.wav", wav_bytes, "audio/wav")},
        data={"transcript": "I am feeling a bit tired after work"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["scanResult"]["isVoiceAnalyzed"] is True
    assert body["scanResult"]["emotion"]["id"] == "fatigue"
    assert body["audioMetrics"]["durationSeconds"] >= 1.0
    assert body["audioMetrics"]["pauseCount"] >= 1
    assert body["audioMetrics"]["pitchHz"] is not None


def test_chat_predefined_rule_and_history_persistence(client: TestClient):
    chat_resp = client.post(
        "/api/chat",
        json={"text": "I have a bad headache right now"},
    )
    assert chat_resp.status_code == 200
    chat_body = chat_resp.json()
    assert '[Database Rule Matched: "headache"]' in chat_body["reply"]

    history_resp = client.get("/api/history")
    assert history_resp.status_code == 200
    assert len(history_resp.json()["history"]) == 1

    chat_hist_resp = client.get("/api/chat/history")
    assert chat_hist_resp.status_code == 200
    messages = chat_hist_resp.json()["messages"]
    assert len(messages) == 2
    assert messages[0]["sender"] == "user"
    assert messages[1]["sender"] == "baymax"

    clear_resp = client.delete("/api/history")
    assert clear_resp.status_code == 200
    assert client.get("/api/history").json()["history"] == []


def test_suggestions_reroll_and_rules_crud_and_sql_export(client: TestClient):
    reroll = client.post(
        "/api/suggestions",
        json={"emotionId": "stress", "distressRating": 8},
    )
    assert reroll.status_code == 200
    suggestions = reroll.json()["suggestions"]
    assert len(suggestions["physical"]) == 3
    assert len(suggestions["mental"]) == 3

    create_rule = client.post(
        "/api/rules",
        json={
            "keyword": "migraine",
            "response": "Please rest in a quiet, dark room and stay hydrated.",
            "emotionId": "fatigue",
        },
    )
    assert create_rule.status_code == 201
    new_rule_id = create_rule.json()["rule"]["id"]

    sql_resp = client.get("/api/rules/export-sql")
    assert sql_resp.status_code == 200
    assert "INSERT INTO predefined_rules" in sql_resp.text
    assert "migraine" in sql_resp.text

    del_resp = client.delete(f"/api/rules/{new_rule_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["deleted"] is True


def test_user_settings_roundtrip(client: TestClient):
    put_resp = client.put(
        "/api/settings",
        json={"username": "Hiro", "ttsEnabled": False},
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["settings"]["username"] == "Hiro"
    assert put_resp.json()["settings"]["ttsEnabled"] is False

    get_resp = client.get("/api/settings")
    assert get_resp.status_code == 200
    assert get_resp.json()["settings"]["username"] == "Hiro"


def test_ai_status_and_multimodal_fusion(client: TestClient):
    status_resp = client.get("/api/ai/status")
    assert status_resp.status_code == 200
    metrics = status_resp.json()["metrics"]
    assert metrics["textModel"]["datasetSamples"] >= 700
    assert metrics["textModel"]["cvAccuracy"] >= 0.85
    assert metrics["voiceModel"]["datasetSamples"] >= 700
    assert metrics["voiceModel"]["cvAccuracy"] >= 0.85

    # Test multimodal fusion when text says calm words but voice acoustics indicate anger/arousal
    voice_resp = client.post(
        "/api/analyze/voice",
        json={
            "transcript": "I am fine today.",
            "audioMetrics": {
                "averageVolume": 0.88,
                "volumeVariance": 0.38,
                "speechRateWpm": 170,
                "pauseCount": 1,
                "pitchHz": 240.0,
                "pitchVariance": 50.0,
                "spectralCentroidNorm": 0.78,
                "zcrNorm": 0.70,
            },
        },
    )
    assert voice_resp.status_code == 200
    scan = voice_resp.json()["scanResult"]
    assert scan["multimodal"]["voicePrediction"]["emotionId"] == "anger"
    assert scan["multimodal"]["modalityIncongruence"] is True
    assert abs(sum(scan["emotionProbabilities"].values()) - 1.0) < 0.05

    # Test acoustic-only WAV upload without specific emotional words
    loud_wav = _make_wav_bytes(duration_sec=1.2, freq_hz=235.0, amplitude=0.35)
    audio_resp = client.post(
        "/api/analyze/voice-audio",
        files={"audio": ("angry_sample.wav", loud_wav, "audio/wav")},
        data={"transcript": ""},
    )
    assert audio_resp.status_code == 200
    audio_body = audio_resp.json()
    assert audio_body["audioMetrics"]["spectralCentroidNorm"] is not None
    assert audio_body["audioMetrics"]["zcrNorm"] is not None
    assert audio_body["scanResult"]["analysisSource"].startswith("sklearn")

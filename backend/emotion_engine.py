"""Multimodal (voice + text) emotion engine powered by scikit-learn ensembles and optional Gemini AI."""

from __future__ import annotations

from datetime import datetime, timezone
import io
import json
import random
import time
from typing import Any
import wave

import numpy as np
import requests

from .care_data import DYNAMIC_BAYMAX_RESPONSES, EMOTIONS
from .config import GEMINI_MODEL, resolve_api_key
from .database import get_wellness_tips_from_db, match_predefined_rule
from .ml.predictor import ai_engine


def get_stochastic_suggestions(
    emotion_id: str,
    distress_rating: int = 3,
    db_path: str | None = None,
    user_text: str = "",
    stochastic_jitter: bool = True,
) -> dict[str, Any]:
    """Build context-ranked + distress-aware suggestions using TF-IDF & knowledge base."""
    key = (emotion_id or "neutral").lower().strip()
    if key not in EMOTIONS:
        key = "neutral"

    db_tips = get_wellness_tips_from_db(key, db_path)
    return ai_engine.rank_suggestions(
        emotion_id=key,
        user_text=user_text,
        distress_rating=distress_rating,
        extra_db_tips=db_tips,
        stochastic_jitter=stochastic_jitter,
    )


def _build_scan_result(
    emotion_id: str,
    confidence: int,
    distress_rating: int,
    suggestions: dict[str, Any],
    is_voice_analyzed: bool = False,
    acoustic_notes: str | None = None,
    matched_rule: dict[str, Any] | None = None,
    source: str = "sklearn-ai",
    probabilities: dict[str, float] | None = None,
    multimodal_details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    emotion_obj = EMOTIONS.get(emotion_id, EMOTIONS["neutral"])
    result: dict[str, Any] = {
        "id": f"scan-{int(time.time() * 1000)}",
        "emotion": emotion_obj,
        "confidence": max(55, min(99, int(confidence))),
        "distressRating": max(1, min(10, int(distress_rating))),
        "suggestions": suggestions,
        "isVoiceAnalyzed": is_voice_analyzed,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "analysisSource": source,
    }
    if probabilities:
        result["emotionProbabilities"] = probabilities
    if multimodal_details:
        result["multimodal"] = multimodal_details
    if acoustic_notes:
        result["acousticNotes"] = acoustic_notes
    if matched_rule:
        result["matchedRule"] = {
            "id": matched_rule["id"],
            "keyword": matched_rule["keyword"],
        }
    return result


def _call_gemini_analysis(
    user_prompt: str,
    acoustic_metrics: dict[str, Any] | None,
    api_key: str,
    ml_context: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    if not api_key:
        return None

    acoustic_line = ""
    if acoustic_metrics:
        acoustic_line = (
            f"\nAcoustic voice metrics: Speed={acoustic_metrics.get('speechRateWpm', 120)} WPM, "
            f"AverageVolume={acoustic_metrics.get('averageVolume', 0.5)}, "
            f"VolumeVariance={acoustic_metrics.get('volumeVariance', 0.1)}, "
            f"PitchHz={acoustic_metrics.get('pitchHz', 'unknown')}, "
            f"Pauses={acoustic_metrics.get('pauseCount', 0)}."
        )

    ml_line = ""
    if ml_context:
        ml_line = (
            f"\nLocal scikit-learn multimodal estimate: emotion={ml_context.get('emotionId')}, "
            f"confidence={ml_context.get('confidence')}%, distress={ml_context.get('distressRating')}/10."
        )

    prompt_text = (
        "You are Baymax, the personal healthcare companion from Big Hero 6.\n"
        f'Analyze the user\'s emotional state from their message: "{user_prompt}".'
        f"{acoustic_line}{ml_line}\n\n"
        "Respond strictly in valid JSON format:\n"
        "{\n"
        '  "emotionId": "joy" | "sadness" | "anxiety" | "anger" | "stress" | "fatigue" | "neutral",\n'
        '  "confidence": <integer between 65 and 99>,\n'
        '  "distressRating": <integer between 1 and 10>,\n'
        '  "baymaxResponse": "<A warm, empathetic Baymax response under 110 words with 2 actionable suggestions>"\n'
        "}"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    try:
        resp = requests.post(
            url,
            params={"key": api_key},
            json={
                "contents": [{"role": "user", "parts": [{"text": prompt_text}]}],
                "generationConfig": {"responseMimeType": "application/json"},
            },
            timeout=12,
        )
        if not resp.ok:
            return None
        data = resp.json()
        raw_text = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text")
        if not raw_text:
            return None
        parsed = json.loads(raw_text)
        emotion_id = str(parsed.get("emotionId", "neutral")).lower().strip()
        if emotion_id not in EMOTIONS:
            emotion_id = "neutral"
        return {
            "emotionId": emotion_id,
            "confidence": int(parsed.get("confidence", 88)),
            "distressRating": int(parsed.get("distressRating", 3)),
            "baymaxResponse": str(parsed.get("baymaxResponse", "")).strip(),
        }
    except Exception:
        return None


def verify_gemini_api_key(api_key: str) -> dict[str, Any]:
    """Validate an API key against Google Gemini endpoint."""
    cleaned = (api_key or "").strip()
    if not cleaned:
        return {"valid": False, "message": "API key is empty."}

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    try:
        resp = requests.post(
            url,
            params={"key": cleaned},
            json={"contents": [{"role": "user", "parts": [{"text": "Respond with OK"}]}]},
            timeout=10,
        )
        if resp.ok:
            return {"valid": True, "message": "Emotional Healthcare AI Key successfully verified!"}
        err_data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
        msg = err_data.get("error", {}).get("message") or f"API Key returned HTTP status {resp.status_code}."
        return {"valid": False, "message": msg}
    except Exception:
        return {"valid": False, "message": "Network error while connecting to Healthcare API endpoint."}


def analyze_text_emotion(
    text: str,
    api_key: str | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Analyze text input with trained sklearn text ensemble + distress regressor (and optional Gemini)."""
    matched_rule = match_predefined_rule(text, db_path)
    resolved_key = resolve_api_key(api_key)

    ml_pred = ai_engine.predict_text(text)
    emotion_id = ml_pred["emotionId"]
    confidence = ml_pred["confidence"]
    probs = ml_pred["probabilities"]
    distress = ai_engine.predict_distress(probs, None)
    source = "sklearn-text-ensemble"

    if matched_rule and emotion_id == "neutral":
        rule_emotion = (matched_rule.get("emotionId") or "neutral").lower()
        if rule_emotion in EMOTIONS:
            emotion_id = rule_emotion
            confidence = max(confidence, 92)
            distress = max(distress, 5 if rule_emotion in ("stress", "fatigue", "sadness", "anxiety") else 2)

    gemini_result = (
        _call_gemini_analysis(
            text,
            None,
            resolved_key,
            ml_context={"emotionId": emotion_id, "confidence": confidence, "distressRating": distress},
        )
        if resolved_key and text.strip()
        else None
    )

    ai_draft = None
    if gemini_result:
        emotion_id = gemini_result["emotionId"]
        confidence = max(confidence, gemini_result["confidence"])
        distress = gemini_result["distressRating"]
        ai_draft = gemini_result.get("baymaxResponse")
        source = "sklearn+gemini-hybrid"

    suggestions = get_stochastic_suggestions(
        emotion_id=emotion_id,
        distress_rating=distress,
        db_path=db_path,
        user_text=text,
        stochastic_jitter=False,
    )
    scan = _build_scan_result(
        emotion_id=emotion_id,
        confidence=confidence,
        distress_rating=distress,
        suggestions=suggestions,
        matched_rule=matched_rule,
        source=source,
        probabilities=probs,
    )
    if ai_draft:
        scan["aiDraftResponse"] = ai_draft
    return scan


def _estimate_pitch_numpy(
    samples: np.ndarray,
    sample_rate: int,
    fmin: float = 70.0,
    fmax: float = 400.0,
) -> tuple[float | None, float | None]:
    """Estimate median vocal pitch (Hz) and std dev using pure NumPy FFT autocorrelation."""
    frame_size = min(2048, samples.size)
    hop_size = max(256, frame_size // 4)
    min_lag = max(1, int(sample_rate / fmax))
    max_lag = min(frame_size - 1, int(sample_rate / fmin))
    if max_lag <= min_lag or samples.size < frame_size:
        return None, None

    pitches: list[float] = []
    window = np.hanning(frame_size)

    for start in range(0, samples.size - frame_size + 1, hop_size):
        frame = samples[start : start + frame_size]
        rms = float(np.sqrt(np.mean(frame**2)))
        if rms < 0.01:
            continue
        centered = (frame - np.mean(frame)) * window
        spec = np.fft.rfft(centered, n=frame_size * 2)
        acf = np.fft.irfft(spec * np.conj(spec))[:frame_size]
        if acf[0] <= 1e-9:
            continue
        norm_acf = acf / acf[0]
        segment = norm_acf[min_lag : max_lag + 1]
        best_idx = int(np.argmax(segment))
        if segment[best_idx] >= 0.45:
            lag = min_lag + best_idx
            pitches.append(float(sample_rate) / float(lag))

    if not pitches:
        return None, None
    arr = np.array(pitches, dtype=np.float32)
    return round(float(np.median(arr)), 1), round(float(np.std(arr)), 1)


def extract_audio_metrics_from_bytes(
    audio_bytes: bytes,
    transcript: str = "",
) -> dict[str, Any]:
    """Extract 8 acoustic/prosodic features (RMS, variance, WPM, pauses, pitch, centroid, ZCR) from audio."""
    samples: np.ndarray | None = None
    sample_rate = 16000

    try:
        import soundfile as sf

        data, sr = sf.read(io.BytesIO(audio_bytes), dtype="float32", always_2d=False)
        sample_rate = int(sr)
        samples = np.mean(data, axis=1) if data.ndim > 1 else data
    except Exception:
        try:
            with wave.open(io.BytesIO(audio_bytes), "rb") as wf:
                sample_rate = wf.getframerate()
                n_channels = wf.getnchannels()
                sampwidth = wf.getsampwidth()
                raw_frames = wf.readframes(wf.getnframes())
                if sampwidth == 2:
                    arr = np.frombuffer(raw_frames, dtype=np.int16).astype(np.float32) / 32768.0
                elif sampwidth == 1:
                    arr = (np.frombuffer(raw_frames, dtype=np.uint8).astype(np.float32) - 128.0) / 128.0
                else:
                    arr = np.frombuffer(raw_frames, dtype=np.int32).astype(np.float32) / 2147483648.0
                if n_channels > 1:
                    arr = arr.reshape(-1, n_channels).mean(axis=1)
                samples = arr
        except Exception as exc:
            raise ValueError("Unsupported or unreadable audio format. Please upload WAV/FLAC/OGG audio.") from exc

    if samples is None or samples.size == 0:
        raise ValueError("Audio stream is empty.")

    duration_sec = max(0.25, float(samples.size) / float(sample_rate))

    # Frame-based RMS energy (50ms frames)
    frame_len = max(1, int(sample_rate * 0.05))
    num_frames = max(1, samples.size // frame_len)
    trimmed = samples[: num_frames * frame_len].reshape(num_frames, frame_len)
    frame_rms = np.sqrt(np.mean(trimmed**2, axis=1))

    avg_rms = float(np.mean(frame_rms))
    norm_vol = round(min(1.0, max(0.0, avg_rms * 3.2)), 3)
    vol_var = round(min(1.0, float(np.var(frame_rms * 3.2))), 3)

    # Pause detection: transitions into >=200ms silence
    silence_thresh = max(0.015, avg_rms * 0.35)
    is_silent = frame_rms < silence_thresh
    pause_count = 0
    in_pause = False
    silent_run = 0
    for silent in is_silent:
        if silent:
            silent_run += 1
            if silent_run >= 4 and not in_pause:
                pause_count += 1
                in_pause = True
        else:
            silent_run = 0
            in_pause = False

    # Spectral centroid (normalized to Nyquist) and Zero-Crossing Rate (normalized)
    mag_spec = np.abs(np.fft.rfft(samples))
    freqs = np.fft.rfftfreq(samples.size, d=1.0 / sample_rate)
    spec_sum = float(np.sum(mag_spec))
    nyquist = max(1.0, sample_rate / 2.0)
    centroid_hz = float(np.sum(freqs * mag_spec) / spec_sum) if spec_sum > 1e-9 else 0.0
    spectral_centroid_norm = round(min(1.0, max(0.0, centroid_hz / (nyquist * 0.35))), 3)

    sign_changes = np.sum(np.abs(np.diff(np.signbit(samples))))
    zcr_rate = float(sign_changes) / max(1, samples.size - 1)
    zcr_norm = round(min(1.0, max(0.0, zcr_rate * 8.0)), 3)

    # Pitch estimation via pure NumPy FFT autocorrelation
    pitch_hz, pitch_var = _estimate_pitch_numpy(samples, sample_rate)

    # Speech rate (WPM) from transcript if provided, else RMS syllable peaks
    words = [w for w in (transcript or "").strip().split() if w]
    if words:
        wpm = round((len(words) / duration_sec) * 60)
    else:
        peak_thresh = max(0.02, avg_rms * 0.75)
        syllable_peaks = 0
        last_peak_idx = -4
        for idx in range(1, len(frame_rms) - 1):
            if (
                idx - last_peak_idx >= 3
                and frame_rms[idx] >= peak_thresh
                and frame_rms[idx] >= frame_rms[idx - 1]
                and frame_rms[idx] >= frame_rms[idx + 1]
            ):
                syllable_peaks += 1
                last_peak_idx = idx
        syllables_per_sec = syllable_peaks / duration_sec
        wpm = round((syllables_per_sec / 1.5) * 60) if syllable_peaks > 0 else 120

    wpm = max(60, min(240, int(wpm or 120)))

    return {
        "averageVolume": norm_vol,
        "volumeVariance": vol_var,
        "speechRateWpm": wpm,
        "pauseCount": pause_count,
        "durationSeconds": round(duration_sec, 2),
        "pitchHz": pitch_hz,
        "pitchVariance": pitch_var,
        "spectralCentroidNorm": spectral_centroid_norm,
        "zcrNorm": zcr_norm,
    }


def analyze_voice_emotion(
    transcript: str,
    audio_metrics: dict[str, Any] | None = None,
    api_key: str | None = None,
    db_path: str | None = None,
) -> dict[str, Any]:
    """Run multimodal AI fusion combining sklearn text NLP + sklearn voice acoustic classifier."""
    metrics = audio_metrics or {}
    avg_vol = float(metrics.get("averageVolume", 0.46))
    vol_var = float(metrics.get("volumeVariance", 0.09))
    wpm = int(metrics.get("speechRateWpm", 122))
    pause_count = int(metrics.get("pauseCount", 1))
    pitch_hz = metrics.get("pitchHz")
    pitch_var = metrics.get("pitchVariance")

    matched_rule = match_predefined_rule(transcript, db_path)
    resolved_key = resolve_api_key(api_key)

    fused = ai_engine.fuse_multimodal(transcript=transcript, audio_metrics=metrics)
    emotion_id = fused["emotionId"]
    confidence = fused["confidence"]
    distress = fused["distressRating"]
    source = "sklearn-multimodal-fusion"

    gemini_result = (
        _call_gemini_analysis(
            transcript,
            metrics,
            resolved_key,
            ml_context={"emotionId": emotion_id, "confidence": confidence, "distressRating": distress},
        )
        if resolved_key and transcript.strip()
        else None
    )

    ai_draft = None
    if gemini_result:
        if not fused.get("modalityIncongruence"):
            emotion_id = gemini_result["emotionId"]
        confidence = max(confidence, gemini_result["confidence"])
        distress = max(distress, gemini_result["distressRating"])
        ai_draft = gemini_result.get("baymaxResponse")
        source = "sklearn-multimodal+gemini"

    acoustic_notes: list[str] = []
    if avg_vol > 0.7 and vol_var > 0.25:
        acoustic_notes.append("Elevated vocal intensity and dynamic volume spikes detected.")
    elif wpm > 155:
        acoustic_notes.append(f"Rapid speech cadence detected ({wpm} WPM).")
    elif avg_vol < 0.30 and wpm < 105:
        acoustic_notes.append("Subdued vocal energy and slower speaking cadence observed.")

    if pause_count >= 3:
        acoustic_notes.append(f"Frequent hesitations/pauses detected ({pause_count} pauses).")

    if pitch_hz is not None:
        pitch_str = f"Median vocal pitch ~{pitch_hz} Hz"
        if pitch_var is not None and pitch_var > 30:
            pitch_str += f" with elevated pitch variability (±{pitch_var} Hz)"
        acoustic_notes.append(pitch_str + ".")

    if fused.get("modalityIncongruence"):
        text_emo = fused["textPrediction"]["emotionId"]
        voice_emo = fused["voicePrediction"]["emotionId"]
        acoustic_notes.append(
            f"Vocal prosody ({voice_emo}) differed from spoken words ({text_emo}); multimodal AI weighted both cues."
        )

    if not acoustic_notes:
        acoustic_notes.append(f"Voice acoustic baseline is steady ({wpm} WPM, volume {avg_vol:.2f}).")

    suggestions = get_stochastic_suggestions(
        emotion_id=emotion_id,
        distress_rating=distress,
        db_path=db_path,
        user_text=transcript,
        stochastic_jitter=False,
    )
    scan = _build_scan_result(
        emotion_id=emotion_id,
        confidence=confidence,
        distress_rating=distress,
        suggestions=suggestions,
        is_voice_analyzed=True,
        acoustic_notes=" ".join(acoustic_notes),
        matched_rule=matched_rule,
        source=source,
        probabilities=fused["probabilities"],
        multimodal_details={
            "fusionWeights": fused["fusionWeights"],
            "textPrediction": fused["textPrediction"],
            "voicePrediction": fused["voicePrediction"],
            "modalityIncongruence": fused["modalityIncongruence"],
        },
    )
    scan["audioMetrics"] = {
        "averageVolume": avg_vol,
        "volumeVariance": vol_var,
        "speechRateWpm": wpm,
        "pauseCount": pause_count,
        "pitchHz": pitch_hz,
        "pitchVariance": pitch_var,
        "spectralCentroidNorm": metrics.get("spectralCentroidNorm"),
        "zcrNorm": metrics.get("zcrNorm"),
    }
    if ai_draft:
        scan["aiDraftResponse"] = ai_draft
    return scan


def generate_baymax_response(
    user_prompt: str,
    scan_result: dict[str, Any],
    db_path: str | None = None,
) -> str:
    """Build the formatted Baymax response with emotional badge, rule match or empathetic advice."""
    emotion = scan_result.get("emotion") or EMOTIONS["neutral"]
    emotion_id = emotion.get("id", "neutral")
    emotion_name = emotion.get("name", "Calm & Centered")
    emoji = emotion.get("emoji", "🌱")
    confidence = scan_result.get("confidence", 85)
    distress = scan_result.get("distressRating", 2)

    header_badge = (
        f"[Emotional State: {emoji} {emotion_name} ({confidence}% Confidence) "
        f"| Distress: {distress}/10]"
    )

    matched_rule = match_predefined_rule(user_prompt, db_path)
    if matched_rule:
        return (
            f"{header_badge}\n"
            f'[Database Rule Matched: "{matched_rule["keyword"]}"]\n\n'
            f'{matched_rule["response"]}'
        )

    if scan_result.get("aiDraftResponse"):
        return f"{header_badge}\n\n{scan_result['aiDraftResponse']}"

    templates = DYNAMIC_BAYMAX_RESPONSES.get(emotion_id, DYNAMIC_BAYMAX_RESPONSES["neutral"])
    main_msg = random.choice(templates)

    suggestions = scan_result.get("suggestions") or get_stochastic_suggestions(
        emotion_id, distress, db_path, user_text=user_prompt
    )
    physical_tip = (suggestions.get("physical") or ["Drink a glass of water."])[0]
    mental_tip = (suggestions.get("mental") or ["Take a deep breath."])[0]
    affirmation = suggestions.get("affirmation") or "You are strong and capable."

    voice_line = ""
    if scan_result.get("isVoiceAnalyzed") and scan_result.get("acousticNotes"):
        voice_line = f"\n\n*Voice + Text AI Insight:* {scan_result['acousticNotes']}"

    return (
        f"{header_badge}\n\n"
        f"{main_msg}{voice_line}\n\n"
        f"**Baymax Recommendations:**\n"
        f"• Physical: {physical_tip}\n"
        f"• Mental: {mental_tip}\n\n"
        f'*"{affirmation}"*'
    )

"""Scikit-learn inference, multimodal voice+text fusion, and TF-IDF suggestion ranking."""

from __future__ import annotations

from datetime import datetime
import json
import math
import os
from pathlib import Path
import random
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .build_datasets import DATA_DIR
from .train_models import EMOTION_CLASSES, MODELS_DIR, VOICE_FEATURE_COLS, train_all_models

GENERIC_VOICE_PLACEHOLDERS = {
    "i am checking in with a voice scan.",
    "voice acoustic scan submitted.",
    "i am feeling uncertain and tired.",
}


class BaymaxAIEngine:
    """Loads and serves trained sklearn text, voice acoustic, distress, and suggestion models."""

    def __init__(self) -> None:
        self.text_model = None
        self.voice_model = None
        self.distress_model = None
        self.metrics: dict[str, Any] = {}
        self.knowledge_base: dict[str, Any] = {}
        self._loaded = False

    def ensure_loaded(self, force_reload: bool = False) -> None:
        if self._loaded and not force_reload:
            return

        runtime_models_dir = Path("/tmp/baymax_models") if os.getenv("VERCEL") else MODELS_DIR
        text_path = MODELS_DIR / "text_emotion_model.joblib"
        voice_path = MODELS_DIR / "voice_emotion_model.joblib"
        distress_path = MODELS_DIR / "distress_regressor.joblib"
        metrics_path = MODELS_DIR / "model_metrics.json"
        kb_path = DATA_DIR / "suggestion_knowledge_base.json"

        loaded_from_disk = False
        if not force_reload and text_path.is_file() and voice_path.is_file() and distress_path.is_file():
            try:
                self.text_model = joblib.load(text_path)
                self.voice_model = joblib.load(voice_path)
                self.distress_model = joblib.load(distress_path)
                loaded_from_disk = True
            except Exception:
                # Fallback if pickle/numpy versions differ across OS/Python builds (e.g. Vercel Linux)
                loaded_from_disk = False

        if not loaded_from_disk:
            train_all_models(models_dir=runtime_models_dir, run_cv=False)
            self.text_model = joblib.load(runtime_models_dir / "text_emotion_model.joblib")
            self.voice_model = joblib.load(runtime_models_dir / "voice_emotion_model.joblib")
            self.distress_model = joblib.load(runtime_models_dir / "distress_regressor.joblib")

        if metrics_path.is_file():
            self.metrics = json.loads(metrics_path.read_text(encoding="utf-8"))
        elif (runtime_models_dir / "model_metrics.json").is_file():
            self.metrics = json.loads((runtime_models_dir / "model_metrics.json").read_text(encoding="utf-8"))
        if kb_path.is_file():
            self.knowledge_base = json.loads(kb_path.read_text(encoding="utf-8"))

        self._loaded = True

    def reload_after_retrain(self) -> dict[str, Any]:
        target_dir = Path("/tmp/baymax_models") if os.getenv("VERCEL") else MODELS_DIR
        metrics = train_all_models(models_dir=target_dir, run_cv=not bool(os.getenv("VERCEL")))
        self.text_model = joblib.load(target_dir / "text_emotion_model.joblib")
        self.voice_model = joblib.load(target_dir / "voice_emotion_model.joblib")
        self.distress_model = joblib.load(target_dir / "distress_regressor.joblib")
        self.metrics = metrics
        self._loaded = True
        return metrics

    @staticmethod
    def _entropy_confidence(probs: np.ndarray) -> float:
        """Convert probability vector into a 0..1 certainty score via normalized Shannon entropy."""
        eps = 1e-9
        clipped = np.clip(probs, eps, 1.0)
        entropy = -float(np.sum(clipped * np.log(clipped)))
        max_entropy = math.log(len(probs))
        return max(0.0, min(1.0, 1.0 - (entropy / max_entropy)))

    @staticmethod
    def _probs_to_dict(classes: list[str], probs: np.ndarray) -> dict[str, float]:
        return {cls: round(float(p), 4) for cls, p in zip(classes, probs)}

    def predict_text(self, text: str) -> dict[str, Any]:
        self.ensure_loaded()
        clean = (text or "").strip()
        if not clean:
            uniform = {cls: round(1.0 / len(EMOTION_CLASSES), 4) for cls in EMOTION_CLASSES}
            uniform["neutral"] = 0.70
            return {
                "emotionId": "neutral",
                "confidence": 85,
                "probabilities": uniform,
                "certainty": 0.5,
            }

        probs = self.text_model.predict_proba([clean])[0]
        classes = list(self.text_model.classes_)
        best_idx = int(np.argmax(probs))
        emotion_id = classes[best_idx]
        top_prob = float(probs[best_idx])
        certainty = self._entropy_confidence(probs)

        # Calibrated confidence percentage 62..99
        confidence = int(round(max(62.0, min(99.0, 56.0 + top_prob * 43.0))))
        return {
            "emotionId": emotion_id,
            "confidence": confidence,
            "probabilities": self._probs_to_dict(classes, probs),
            "certainty": round(certainty, 4),
        }

    def predict_voice(self, audio_metrics: dict[str, Any] | None) -> dict[str, Any]:
        self.ensure_loaded()
        m = audio_metrics or {}
        avg_vol = float(m.get("averageVolume", 0.46))
        vol_var = float(m.get("volumeVariance", 0.09))
        wpm = float(m.get("speechRateWpm", 122))
        pauses = float(m.get("pauseCount", 1))
        pitch_hz = float(m["pitchHz"]) if m.get("pitchHz") is not None else 155.0
        pitch_var = float(m["pitchVariance"]) if m.get("pitchVariance") is not None else 16.0

        # Estimate spectral centroid & ZCR smoothly if only browser Web Audio metrics were provided
        centroid = (
            float(m["spectralCentroidNorm"])
            if m.get("spectralCentroidNorm") is not None
            else max(0.1, min(0.95, 0.25 + 0.45 * avg_vol + 0.15 * (wpm / 220.0)))
        )
        zcr = (
            float(m["zcrNorm"])
            if m.get("zcrNorm") is not None
            else max(0.1, min(0.95, 0.20 + 0.40 * avg_vol + 0.15 * vol_var))
        )

        row_df = pd.DataFrame(
            [
                {
                    "averageVolume": avg_vol,
                    "volumeVariance": vol_var,
                    "speechRateWpm": wpm,
                    "pauseCount": pauses,
                    "pitchHz": pitch_hz,
                    "pitchVariance": pitch_var,
                    "spectralCentroidNorm": centroid,
                    "zcrNorm": zcr,
                }
            ],
            columns=VOICE_FEATURE_COLS,
        )

        probs = self.voice_model.predict_proba(row_df)[0]
        classes = list(self.voice_model.classes_)
        best_idx = int(np.argmax(probs))
        emotion_id = classes[best_idx]
        top_prob = float(probs[best_idx])
        certainty = self._entropy_confidence(probs)
        confidence = int(round(max(60.0, min(99.0, 55.0 + top_prob * 44.0))))

        return {
            "emotionId": emotion_id,
            "confidence": confidence,
            "probabilities": self._probs_to_dict(classes, probs),
            "certainty": round(certainty, 4),
        }

    def predict_distress(
        self,
        fused_probs: dict[str, float],
        audio_metrics: dict[str, Any] | None = None,
    ) -> int:
        self.ensure_loaded()
        m = audio_metrics or {}
        avg_vol = float(m.get("averageVolume", 0.48))
        vol_var = float(m.get("volumeVariance", 0.10))
        wpm_norm = float(m.get("speechRateWpm", 120)) / 240.0
        pauses_norm = min(1.0, float(m.get("pauseCount", 1)) / 10.0)
        pitch_var_norm = min(1.0, float(m.get("pitchVariance") or 16.0) / 80.0)

        prob_vec = [float(fused_probs.get(cls, 0.0)) for cls in EMOTION_CLASSES]
        X = np.array([prob_vec + [avg_vol, vol_var, wpm_norm, pauses_norm, pitch_var_norm]], dtype=np.float32)
        pred = float(self.distress_model.predict(X)[0])
        return max(1, min(10, int(round(pred))))

    def fuse_multimodal(
        self,
        transcript: str,
        audio_metrics: dict[str, Any] | None,
    ) -> dict[str, Any]:
        """Adaptive confidence-weighted fusion of text NLP + voice acoustic sklearn ensembles."""
        self.ensure_loaded()
        clean_text = (transcript or "").strip()
        is_generic = clean_text.lower() in GENERIC_VOICE_PLACEHOLDERS or len(clean_text.split()) < 2

        text_pred = self.predict_text(clean_text)
        voice_pred = self.predict_voice(audio_metrics)

        if is_generic:
            w_text, w_voice = 0.18, 0.82
        else:
            # Adaptive certainty weighting with balanced prior (0.58 text / 0.42 voice)
            raw_t = 0.58 * (0.5 + 0.5 * text_pred["certainty"])
            raw_v = 0.42 * (0.5 + 0.5 * voice_pred["certainty"])
            total = raw_t + raw_v
            w_text = raw_t / total
            w_voice = raw_v / total

        fused_probs: dict[str, float] = {}
        for cls in EMOTION_CLASSES:
            fused_probs[cls] = round(
                w_text * text_pred["probabilities"].get(cls, 0.0)
                + w_voice * voice_pred["probabilities"].get(cls, 0.0),
                4,
            )

        best_emotion = max(fused_probs, key=fused_probs.get)
        fused_vec = np.array([fused_probs[cls] for cls in EMOTION_CLASSES], dtype=np.float32)
        top_prob = float(fused_probs[best_emotion])
        confidence = int(round(max(62.0, min(99.0, 58.0 + top_prob * 41.0))))
        distress = self.predict_distress(fused_probs, audio_metrics)

        # Detect potential emotional masking / modality disagreement
        incongruent = (
            not is_generic
            and text_pred["emotionId"] != voice_pred["emotionId"]
            and voice_pred["confidence"] >= 72
        )

        return {
            "emotionId": best_emotion,
            "confidence": confidence,
            "distressRating": distress,
            "probabilities": fused_probs,
            "fusionWeights": {"text": round(w_text, 2), "voice": round(w_voice, 2)},
            "textPrediction": {
                "emotionId": text_pred["emotionId"],
                "confidence": text_pred["confidence"],
            },
            "voicePrediction": {
                "emotionId": voice_pred["emotionId"],
                "confidence": voice_pred["confidence"],
            },
            "modalityIncongruence": incongruent,
            "certainty": round(self._entropy_confidence(fused_vec), 4),
        }

    def rank_suggestions(
        self,
        emotion_id: str,
        user_text: str = "",
        distress_rating: int = 3,
        extra_db_tips: dict[str, list[str]] | None = None,
        stochastic_jitter: bool = False,
    ) -> dict[str, Any]:
        """Rank and select personalized suggestions using TF-IDF context similarity + distress weighting."""
        self.ensure_loaded()
        key = (emotion_id or "neutral").lower().strip()
        if key not in self.knowledge_base:
            key = "neutral"

        kb_entry = self.knowledge_base[key]
        hour = datetime.now().hour
        is_night = hour >= 21 or hour <= 6

        def _select_category(cat_key: str, count: int) -> list[str]:
            items = list(kb_entry.get(cat_key, []))
            seen_tips = {item["tip"] for item in items}
            if extra_db_tips:
                for db_tip in extra_db_tips.get(cat_key, []):
                    if db_tip not in seen_tips:
                        items.append({"tip": db_tip, "tags": db_tip.lower()})
                        seen_tips.add(db_tip)

            if not items:
                return []
            if len(items) <= count:
                return [item["tip"] for item in items]

            docs = [f"{item['tip']} {item.get('tags', '')}" for item in items]
            sim_scores = np.zeros(len(items), dtype=np.float32)

            if user_text and user_text.strip():
                try:
                    vec = TfidfVectorizer(ngram_range=(1, 2), stop_words="english")
                    mat = vec.fit_transform(docs + [user_text.strip()])
                    sims = cosine_similarity(mat[-1], mat[:-1])[0]
                    sim_scores = sims
                except Exception:
                    pass

            scored: list[tuple[float, str]] = []
            for idx, item in enumerate(items):
                tip_text = item["tip"]
                lower = tip_text.lower()
                score = 1.0 + float(sim_scores[idx]) * 3.5

                if is_night and any(w in lower for w in ("sleep", "dark", "rest", "tea", "night", "dim")):
                    score += 0.9
                if distress_rating >= 7 and any(
                    w in lower for w in ("breath", "4-7-8", "vagus", "grounding", "cool water", "sigh")
                ):
                    score += 1.2
                if stochastic_jitter:
                    score += random.uniform(0.0, 1.35)
                else:
                    score += random.uniform(0.0, 0.25)

                scored.append((score, tip_text))

            scored.sort(key=lambda pair: pair[0], reverse=True)
            return [tip for _, tip in scored[:count]]

        affirmations = list(kb_entry.get("affirmations", []))
        if extra_db_tips and extra_db_tips.get("affirmation"):
            for aff in extra_db_tips["affirmation"]:
                if aff not in affirmations:
                    affirmations.append(aff)

        chosen_affirmation = (
            random.choice(affirmations)
            if affirmations
            else "I am gentle with myself and take one calm step at a time."
        )

        return {
            "summary": kb_entry.get("summary", "Personal wellness plan calibrated for your current state."),
            "baymaxNote": kb_entry.get("baymaxNote", "I am here to support your well-being."),
            "physical": _select_category("physical", 3),
            "mental": _select_category("mental", 3),
            "affirmation": chosen_affirmation,
            "isStochasticallySampled": True,
            "contextRanked": bool(user_text and user_text.strip()),
        }


ai_engine = BaymaxAIEngine()

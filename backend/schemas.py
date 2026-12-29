"""Pydantic request and response schemas for the Baymax Emotion Bot API."""

from __future__ import annotations

from typing import Any
from pydantic import BaseModel, Field


class AudioMetricsInput(BaseModel):
    averageVolume: float = Field(default=0.5, ge=0.0, le=1.0)
    volumeVariance: float = Field(default=0.1, ge=0.0, le=1.0)
    speechRateWpm: int = Field(default=120, ge=30, le=350)
    pauseCount: int = Field(default=0, ge=0, le=200)
    pitchHz: float | None = Field(default=None, ge=40.0, le=600.0)
    pitchVariance: float | None = Field(default=None, ge=0.0, le=300.0)
    spectralCentroidNorm: float | None = Field(default=None, ge=0.0, le=1.0)
    zcrNorm: float | None = Field(default=None, ge=0.0, le=1.0)


class TextAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    userId: str = Field(default="usr_default_01")
    apiKey: str | None = Field(default=None)
    saveToHistory: bool = Field(default=True)


class VoiceAnalyzeRequest(BaseModel):
    transcript: str = Field(default="", max_length=5000)
    audioMetrics: AudioMetricsInput = Field(default_factory=AudioMetricsInput)
    userId: str = Field(default="usr_default_01")
    apiKey: str | None = Field(default=None)
    saveToHistory: bool = Field(default=True)


class ChatRequest(BaseModel):
    text: str = Field(default="", max_length=5000)
    isVoice: bool = Field(default=False)
    audioMetrics: AudioMetricsInput | None = Field(default=None)
    userId: str = Field(default="usr_default_01")
    apiKey: str | None = Field(default=None)


class SuggestionRequest(BaseModel):
    emotionId: str = Field(default="neutral")
    distressRating: int = Field(default=3, ge=1, le=10)
    userText: str = Field(default="", max_length=5000)


class PredefinedRuleCreate(BaseModel):
    keyword: str = Field(..., min_length=1, max_length=150)
    response: str = Field(..., min_length=1, max_length=2000)
    emotionId: str = Field(default="neutral")


class UserSettingsUpdate(BaseModel):
    username: str | None = Field(default=None, max_length=100)
    ttsEnabled: bool | None = Field(default=None)


class ApiKeyVerifyRequest(BaseModel):
    apiKey: str = Field(..., min_length=1)


class ChatResponsePayload(BaseModel):
    scanResult: dict[str, Any]
    reply: str
    userMessage: dict[str, Any]
    baymaxMessage: dict[str, Any]

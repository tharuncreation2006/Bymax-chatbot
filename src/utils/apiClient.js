/**
 * Backend API client for the Baymax Emotion & Healthcare Companion FastAPI server.
 * All calls go through `/api/*` (proxied to http://localhost:8000 in Vite dev).
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.detail || `Backend request failed (${response.status})`);
  }

  return response.json();
}

export async function checkBackendHealth() {
  return requestJson("/api/health", { method: "GET" });
}

export async function sendChatTurn({ text, isVoice = false, audioMetrics = null, apiKey = "" }) {
  return requestJson("/api/chat", {
    method: "POST",
    headers: apiKey ? { "x-api-key": apiKey } : {},
    body: JSON.stringify({
      text,
      isVoice,
      audioMetrics,
      apiKey: apiKey || null,
    }),
  });
}

export async function analyzeTextViaBackend(text, apiKey = "") {
  return requestJson("/api/analyze/text", {
    method: "POST",
    headers: apiKey ? { "x-api-key": apiKey } : {},
    body: JSON.stringify({ text, apiKey: apiKey || null }),
  });
}

export async function analyzeVoiceViaBackend(transcript, audioMetrics, apiKey = "") {
  return requestJson("/api/analyze/voice", {
    method: "POST",
    headers: apiKey ? { "x-api-key": apiKey } : {},
    body: JSON.stringify({
      transcript,
      audioMetrics,
      apiKey: apiKey || null,
    }),
  });
}

export async function analyzeVoiceAudioViaBackend(audioBlob, transcript = "", apiKey = "") {
  const formData = new FormData();
  formData.append("audio", audioBlob, "voice-scan.wav");
  formData.append("transcript", transcript);

  const response = await fetch(`${API_BASE}/api/analyze/voice-audio`, {
    method: "POST",
    headers: apiKey ? { "x-api-key": apiKey } : {},
    body: formData,
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody.detail || `Audio analysis failed (${response.status})`);
  }

  return response.json();
}

export async function fetchSuggestionsFromBackend(emotionId, distressRating = 3, userText = "") {
  return requestJson("/api/suggestions", {
    method: "POST",
    body: JSON.stringify({ emotionId, distressRating, userText }),
  });
}

export async function fetchAiStatusFromBackend() {
  return requestJson("/api/ai/status", { method: "GET" });
}

export async function fetchMoodHistoryFromBackend() {
  return requestJson("/api/history", { method: "GET" });
}

export async function clearMoodHistoryOnBackend() {
  return requestJson("/api/history", { method: "DELETE" });
}

export async function fetchRulesFromBackend() {
  return requestJson("/api/rules", { method: "GET" });
}

export async function addRuleOnBackend(keyword, response, emotionId = "neutral") {
  return requestJson("/api/rules", {
    method: "POST",
    body: JSON.stringify({ keyword, response, emotionId }),
  });
}

export async function deleteRuleOnBackend(ruleId) {
  return requestJson(`/api/rules/${encodeURIComponent(ruleId)}`, {
    method: "DELETE",
  });
}

export async function fetchRulesSqlExportFromBackend() {
  const response = await fetch(`${API_BASE}/api/rules/export-sql`);
  if (!response.ok) {
    throw new Error(`SQL export failed (${response.status})`);
  }
  return response.text();
}

export async function verifyApiKeyViaBackend(apiKey) {
  return requestJson("/api/verify-key", {
    method: "POST",
    body: JSON.stringify({ apiKey }),
  });
}

export async function updateTtsSettingOnBackend(ttsEnabled) {
  return requestJson("/api/settings", {
    method: "PUT",
    body: JSON.stringify({ ttsEnabled }),
  });
}

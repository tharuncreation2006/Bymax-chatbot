const STORAGE_KEYS = {
  MOOD_HISTORY: "baymax_mood_history",
  API_KEY: "baymax_api_key",
  THEME: "baymax_theme",
  TTS_ENABLED: "baymax_tts_enabled",
};

export function getMoodHistory() {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.MOOD_HISTORY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load mood history", e);
    return [];
  }
}

export function saveMoodEntry(entry) {
  try {
    const history = getMoodHistory();
    const updated = [entry, ...history].slice(0, 50); // Keep last 50 scans
    localStorage.setItem(STORAGE_KEYS.MOOD_HISTORY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error("Failed to save mood entry", e);
    return [];
  }
}

export function clearMoodHistory() {
  try {
    localStorage.removeItem(STORAGE_KEYS.MOOD_HISTORY);
    return [];
  } catch (e) {
    console.error("Failed to clear mood history", e);
    return [];
  }
}

export function getApiKey() {
  try {
    return localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
  } catch (e) {
    return "";
  }
}

export function saveApiKey(key) {
  try {
    localStorage.setItem(STORAGE_KEYS.API_KEY, key.trim());
  } catch (e) {
    console.error("Failed to save API key", e);
  }
}

export function getTTSSetting() {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.TTS_ENABLED);
    return val !== null ? JSON.parse(val) : true;
  } catch (e) {
    return true;
  }
}

export function saveTTSSetting(enabled) {
  try {
    localStorage.setItem(STORAGE_KEYS.TTS_ENABLED, JSON.stringify(enabled));
  } catch (e) {
    console.error("Failed to save TTS setting", e);
  }
}

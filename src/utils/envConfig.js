import { getApiKey } from "./storage";
import { verifyApiKeyViaBackend } from "./apiClient";

/**
 * Loads API key from environment variables (VITE_GEMINI_API_KEY, VITE_EMOTIONAL_HEALTH_API_KEY)
 * or falls back to LocalStorage UI configuration.
 */
export function getActiveEmotionalApiKey() {
  // 1. Check Vite Environment Variables
  const envKey = import.meta.env.VITE_GEMINI_API_KEY || 
                 import.meta.env.VITE_EMOTIONAL_HEALTH_API_KEY ||
                 import.meta.env.VITE_API_KEY;

  if (envKey && envKey.trim() !== "") {
    return envKey.trim();
  }

  // 2. Check LocalStorage configuration key
  return getApiKey();
}

/**
 * Validates whether an API Key is working via the backend (falling back to direct check if offline).
 */
export async function testEmotionalApiKey(apiKey) {
  if (!apiKey || apiKey.trim() === "") {
    return { valid: false, message: "API key is empty." };
  }

  try {
    return await verifyApiKeyViaBackend(apiKey.trim());
  } catch {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "Respond with OK" }] }]
        }),
      });

      if (response.ok) {
        return { valid: true, message: "Emotional Healthcare AI Key successfully verified! 🟢" };
      } else {
        const errorData = await response.json().catch(() => ({}));
        return { 
          valid: false, 
          message: errorData.error?.message || `API Key returned HTTP status ${response.status}. Please check your key.` 
        };
      }
    } catch {
      return { valid: false, message: "Network error while connecting to Healthcare API endpoint." };
    }
  }
}

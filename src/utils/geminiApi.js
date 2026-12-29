import { DYNAMIC_BAYMAX_RESPONSES, WELLNESS_SUGGESTIONS } from "../data/careDatabase";
import { matchPredefinedInput } from "./customDatabase";

/**
 * Uses Gemini API to perform structured JSON emotion analysis if API Key is available
 */
export async function analyzeAndRespondWithGemini(userPrompt, acousticMetrics = null, apiKey = "") {
  if (!apiKey || apiKey.trim() === "") return null;

  const promptText = `
You are Baymax, the personal healthcare companion from Big Hero 6.
Analyze the user's emotional state from their message: "${userPrompt}".
${acousticMetrics ? `Acoustic voice metrics: Speed=${acousticMetrics.speechRateWpm} WPM.` : ""}

Respond strictly in valid JSON format:
{
  "emotionId": "joy" | "sadness" | "anxiety" | "anger" | "stress" | "fatigue" | "neutral",
  "confidence": number between 65 and 99,
  "distressRating": number between 1 and 10,
  "baymaxResponse": "A warm, gentle Baymax response under 100 words."
}
`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: promptText }] }],
        generationConfig: { responseMimeType: "application/json" }
      }),
    });

    if (!response.ok) return null;

    const data = await response.json();
    const jsonString = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jsonString) return null;

    const parsed = JSON.parse(jsonString);
    const emotionKey = (parsed.emotionId || "neutral").toLowerCase();
    const baseSuggestions = WELLNESS_SUGGESTIONS[emotionKey] || WELLNESS_SUGGESTIONS.neutral;

    return {
      emotion: { id: emotionKey, name: emotionKey.toUpperCase() },
      confidence: Math.min(99, Math.max(60, parsed.confidence || 85)),
      distressRating: Math.min(10, Math.max(1, parsed.distressRating || 3)),
      baymaxResponse: parsed.baymaxResponse,
      suggestions: baseSuggestions,
      timestamp: new Date().toISOString(),
      id: "scan-gemini-" + Date.now()
    };
  } catch (e) {
    return null;
  }
}

/**
 * Generates an explicit Baymax response that includes:
 * 1. Detected Emotional State & Distress Rating Header
 * 2. Empathetic Baymax response
 * 3. Specific physical & mental care suggestions
 */
export async function generateBaymaxResponse(userPrompt, emotionData, apiKey = "") {
  const emotionObj = emotionData.emotion || {};
  const emotionName = emotionObj.name || "Calm & Centered";
  const emoji = emotionObj.emoji || "🌱";
  const confidence = emotionData.confidence || 85;
  const distressRating = emotionData.distressRating || 2;

  const headerBadge = `[Emotional State: ${emoji} ${emotionName} (${confidence}% Confidence) | Distress: ${distressRating}/10]`;

  // 1. Check Predefined Custom Database FIRST!
  const dbMatch = matchPredefinedInput(userPrompt);
  if (dbMatch) {
    return `${headerBadge}\n[Database Rule Matched: "${dbMatch.keyword}"]\n\n${dbMatch.response}`;
  }

  // 2. If Gemini API Key available, use Gemini API
  if (apiKey && apiKey.trim() !== "") {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`;
      const systemInstruction = `
You are Baymax, the personal healthcare companion from Big Hero 6.
Patient Message: "${userPrompt}"
Detected Emotion: ${emotionName}
Distress Level: ${distressRating}/10

Respond directly as Baymax:
1. Acknowledge their emotional state of ${emotionName} empathetically.
2. Provide 2 actionable healthcare/emotional care tips.
3. End with a comforting question or hug offer.
Keep under 120 words.
`;

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: systemInstruction }] }]
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return `${headerBadge}\n\n${text.trim()}`;
        }
      }
    } catch (e) {
      console.warn("Gemini API error, using dynamic Baymax generator.");
    }
  }

  // 3. Dynamic Rule Engine Fallback
  const emotionId = emotionObj.id || "neutral";
  const templates = DYNAMIC_BAYMAX_RESPONSES[emotionId] || DYNAMIC_BAYMAX_RESPONSES.neutral;
  const mainMsg = templates[Math.floor(Math.random() * templates.length)]("");
  const suggestions = emotionData.suggestions || WELLNESS_SUGGESTIONS.neutral;

  const physicalTip = suggestions.physical ? suggestions.physical[0] : "Drink a glass of water.";
  const mentalTip = suggestions.mental ? suggestions.mental[0] : "Take a deep breath.";

  return `${headerBadge}\n\n${mainMsg}\n\n**Baymax Recommendations:**\n• Physical: ${physicalTip}\n• Mental: ${mentalTip}\n\n*"${suggestions.affirmation || 'You are strong and capable.'}"*`;
}

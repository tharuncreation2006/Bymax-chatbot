import { EMOTIONS, WELLNESS_POOLS } from "../data/careDatabase";
import { analyzeAndRespondWithGemini } from "./geminiApi";
import { stochasticWeightedSample, calculateStochasticWeights } from "./stochasticSampler";

const EMOTION_KEYWORDS = {
  joy: ["happy", "joy", "excited", "wonderful", "great", "awesome", "fantastic", "love", "glad", "delighted", "blessed", "cheerful", "good", "amazing", "optimistic"],
  sadness: ["sad", "crying", "depressed", "heartbroken", "down", "unhappy", "lonely", "miserable", "hurt", "grief", "hopeless", "tear", "tears", "loss", "mourning", "pain"],
  anxiety: ["anxious", "worried", "scared", "fear", "nervous", "panic", "terrified", "uneasy", "dread", "frightened", "paralyzed", "apprehensive", "overthinking", "shaky"],
  anger: ["angry", "mad", "furious", "annoyed", "frustrated", "hate", "irritated", "outraged", "enraged", "upset", "resentful", "hostile", "bitter", "fuming"],
  stress: ["stressed", "overwhelmed", "pressure", "burnout", "exhausting", "deadline", "swamped", "busy", "burden", "too much", "hectic", "chaos", "strained"],
  fatigue: ["tired", "exhausted", "sleepy", "drained", "fatigued", "weary", "no energy", "sleepless", "insomnia", "numb", "burnout", "worn out", "sluggish"]
};

/**
 * Builds stochastically sampled suggestions for an emotion state
 */
export function getStochasticSuggestions(emotionId, distressRating = 3) {
  const key = (emotionId || "neutral").toLowerCase();
  const pool = WELLNESS_POOLS[key] || WELLNESS_POOLS.neutral;

  // Calculate stochastic weights for physical and mental pools
  const physicalWeights = calculateStochasticWeights(pool.physical, distressRating);
  const mentalWeights = calculateStochasticWeights(pool.mental, distressRating);

  // Sample 3 physical tips and 3 mental tips stochastically!
  const sampledPhysical = stochasticWeightedSample(pool.physical, physicalWeights, 3);
  const sampledMental = stochasticWeightedSample(pool.mental, mentalWeights, 3);
  const sampledAffirmation = stochasticWeightedSample(pool.affirmations, null, 1)[0] || pool.affirmations[0];

  return {
    summary: pool.summary,
    baymaxNote: pool.baymaxNote,
    physical: sampledPhysical,
    mental: sampledMental,
    affirmation: sampledAffirmation,
    isStochasticallySampled: true
  };
}

export async function analyzeTextEmotion(text, apiKey = "") {
  if (!text || text.trim() === "") {
    return createAnalysisResult(EMOTIONS.NEUTRAL, 85, 1, getStochasticSuggestions("neutral", 1));
  }

  if (apiKey && apiKey.trim() !== "") {
    const geminiAnalysis = await analyzeAndRespondWithGemini(text, null, apiKey);
    if (geminiAnalysis) {
      return geminiAnalysis;
    }
  }

  const lowerText = text.toLowerCase();
  const scores = { joy: 0, sadness: 0, anxiety: 0, anger: 0, stress: 0, fatigue: 0 };

  Object.keys(EMOTION_KEYWORDS).forEach((emotionKey) => {
    EMOTION_KEYWORDS[emotionKey].forEach((keyword) => {
      if (lowerText.includes(keyword)) {
        scores[emotionKey] += 2;
      }
    });
  });

  const intensifiers = ["very", "so", "extremely", "really", "terribly", "too", "super", "deeply"];
  let multiplier = 1;
  intensifiers.forEach((word) => {
    if (lowerText.includes(word)) multiplier += 0.3;
  });

  let maxEmotion = "neutral";
  let maxScore = 0;

  Object.entries(scores).forEach(([emotion, score]) => {
    const finalScore = score * multiplier;
    if (finalScore > maxScore) {
      maxScore = finalScore;
      maxEmotion = emotion;
    }
  });

  if (maxScore < 1) maxEmotion = "neutral";

  const confidence = maxEmotion === "neutral" ? 90 : Math.min(98, Math.max(65, Math.round(65 + maxScore * 10)));
  
  let distressRating = 1;
  switch (maxEmotion) {
    case "joy": distressRating = 1; break;
    case "neutral": distressRating = 2; break;
    case "fatigue": distressRating = Math.min(6, Math.max(3, Math.round(3 + maxScore * 0.8))); break;
    case "stress": distressRating = Math.min(8, Math.max(4, Math.round(4 + maxScore * 1.1))); break;
    case "anxiety": distressRating = Math.min(9, Math.max(5, Math.round(5 + maxScore * 1.2))); break;
    case "anger": distressRating = Math.min(9, Math.max(5, Math.round(5 + maxScore * 1.3))); break;
    case "sadness": distressRating = Math.min(10, Math.max(5, Math.round(5 + maxScore * 1.4))); break;
  }

  const emotionObj = EMOTIONS[maxEmotion.toUpperCase()] || EMOTIONS.NEUTRAL;
  const suggestionObj = getStochasticSuggestions(maxEmotion, distressRating);

  return createAnalysisResult(emotionObj, confidence, distressRating, suggestionObj);
}

export async function analyzeVoiceEmotion(text, audioMetrics = {}, apiKey = "") {
  if (apiKey && apiKey.trim() !== "") {
    const geminiAnalysis = await analyzeAndRespondWithGemini(text, audioMetrics, apiKey);
    if (geminiAnalysis) {
      return {
        ...geminiAnalysis,
        isVoiceAnalyzed: true,
        acousticNotes: `Analyzed speech pace (${audioMetrics.speechRateWpm} WPM) and volume variance.`
      };
    }
  }

  const textAnalysis = await analyzeTextEmotion(text, "");
  
  const { averageVolume = 0.5, volumeVariance = 0.1, speechRateWpm = 130 } = audioMetrics;
  let vocalEmotion = textAnalysis.emotion.id;
  let acousticNotes = [];

  if (averageVolume > 0.7 && volumeVariance > 0.3) {
    if (textAnalysis.emotion.id !== "joy") vocalEmotion = "anger";
    acousticNotes.push("Elevated decibel levels detected.");
  } else if (speechRateWpm > 160) {
    vocalEmotion = "anxiety";
    acousticNotes.push("Rapid speech pace detected.");
  } else if (averageVolume < 0.3 && speechRateWpm < 100) {
    vocalEmotion = textAnalysis.emotion.id === "fatigue" ? "fatigue" : "sadness";
    acousticNotes.push("Subdued vocal volume and slow cadence observed.");
  }

  const finalEmotionObj = EMOTIONS[vocalEmotion.toUpperCase()] || textAnalysis.emotion;
  const suggestionObj = getStochasticSuggestions(vocalEmotion, textAnalysis.distressRating);

  return {
    ...textAnalysis,
    emotion: finalEmotionObj,
    confidence: Math.min(99, textAnalysis.confidence + 5),
    suggestions: suggestionObj,
    isVoiceAnalyzed: true,
    acousticNotes: acousticNotes.length > 0 ? acousticNotes.join(" ") : "Voice acoustic baseline is steady."
  };
}

function createAnalysisResult(emotionObj, confidence, distressRating, suggestionObj) {
  return {
    emotion: emotionObj,
    confidence: confidence,
    distressRating: distressRating,
    suggestions: suggestionObj,
    timestamp: new Date().toISOString(),
    id: "scan-" + Date.now()
  };
}

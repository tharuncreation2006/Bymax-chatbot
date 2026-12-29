import React, { useState } from "react";
import {
  HeartHandshake,
  Brain,
  HeartPulse,
  Sparkles,
  Wind,
  Dices,
} from "lucide-react";
import { getStochasticSuggestions } from "../utils/emotionAnalyzer";
import { fetchSuggestionsFromBackend } from "../utils/apiClient";

export default function SuggestionPanel({
  suggestions: initialSuggestions,
  onStartBreathing,
  emotionId = "neutral",
  distressRating = 3,
  userText = "",
}) {
  const [rerolled, setRerolled] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const suggestions =
    rerolled && rerolled.sourceRef === initialSuggestions
      ? rerolled.data
      : initialSuggestions;

  if (!suggestions) return null;

  const handleStochasticRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await fetchSuggestionsFromBackend(emotionId, distressRating, userText);
      if (data?.suggestions) {
        setRerolled({ sourceRef: initialSuggestions, data: data.suggestions });
        setIsRefreshing(false);
        return;
      }
    } catch {
      // Fallback to local stochastic sampler
    }
    setTimeout(() => {
      const freshSuggestions = getStochasticSuggestions(emotionId, distressRating);
      setRerolled({ sourceRef: initialSuggestions, data: freshSuggestions });
      setIsRefreshing(false);
    }, 200);
  };

  const { summary, physical, mental, affirmation } = suggestions;

  return (
    <div className="baymax-vinyl-card rounded-3xl p-5 sm:p-6 border-2 border-slate-200/90 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">
              Baymax Healthcare Protocol & Suggestions
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-slate-500">
              Personalized physical & mental care recommendations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleStochasticRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-black border border-slate-200 flex items-center gap-1.5 transition-transform active:scale-95"
            title="Refresh Suggestions"
          >
            <Dices className={`w-4 h-4 text-red-600 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Re-roll</span>
          </button>

          <button
            onClick={onStartBreathing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-black shadow-md shadow-red-500/20 flex items-center gap-1.5 transition-transform active:scale-95"
          >
            <Wind className="w-4 h-4" />
            <span>4-7-8 Breathing</span>
          </button>
        </div>
      </div>

      {/* Baymax Diagnostic Note */}
      <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 text-sm font-semibold text-slate-800 flex items-start gap-2.5">
        <Sparkles className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="font-black text-red-700">Baymax Care Note: </strong>
          {summary}
        </div>
      </div>

      {/* Physical + Mental Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white border-2 border-rose-100 space-y-2.5 shadow-xs">
          <div className="flex items-center space-x-2">
            <HeartPulse className="w-5 h-5 text-red-600" />
            <h4 className="text-xs font-black text-red-700 uppercase tracking-wider">
              Physical Somatic Care
            </h4>
          </div>
          <ul className="space-y-2">
            {physical.map((item, idx) => (
              <li key={idx} className="text-xs sm:text-sm font-semibold text-slate-800 flex items-start gap-2 leading-snug">
                <span className="w-2 h-2 rounded-full bg-red-500 mt-1.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-2xl bg-white border-2 border-sky-100 space-y-2.5 shadow-xs">
          <div className="flex items-center space-x-2">
            <Brain className="w-5 h-5 text-sky-600" />
            <h4 className="text-xs font-black text-sky-700 uppercase tracking-wider">
              Mental & Emotional Grounding
            </h4>
          </div>
          <ul className="space-y-2">
            {mental.map((item, idx) => (
              <li key={idx} className="text-xs sm:text-sm font-semibold text-slate-800 flex items-start gap-2 leading-snug">
                <span className="w-2 h-2 rounded-full bg-sky-500 mt-1.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Affirmation */}
      {affirmation && (
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center">
          <p className="text-[11px] font-black text-amber-700 uppercase tracking-wider mb-1">
            Baymax Healing Affirmation
          </p>
          <blockquote className="text-base font-black italic text-slate-900">
            "{affirmation}"
          </blockquote>
        </div>
      )}
    </div>
  );
}

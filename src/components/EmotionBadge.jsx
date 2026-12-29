import React from "react";
import { Activity, ShieldCheck, Info } from "lucide-react";

const PAIN_FACES = ["😄", "🙂", "🙂", "😐", "😐", "😟", "😟", "😣", "😢", "😭"];

export default function EmotionBadge({ scanResult }) {
  if (!scanResult) return null;

  const {
    emotion,
    confidence,
    distressRating,
    acousticNotes,
    isVoiceAnalyzed,
    multimodal,
    emotionProbabilities,
    analysisSource,
  } = scanResult;

  const topProbs = emotionProbabilities
    ? Object.entries(emotionProbabilities)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
    : [];

  const getDistressColor = (rating) => {
    if (rating <= 2) return "bg-emerald-600 text-white";
    if (rating <= 4) return "bg-teal-600 text-white";
    if (rating <= 6) return "bg-amber-500 text-white";
    if (rating <= 8) return "bg-orange-600 text-white";
    return "bg-red-600 text-white";
  };

  return (
    <div className="baymax-vinyl-card rounded-3xl p-5 sm:p-6 border-2 border-slate-200/90 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        {/* Emotion Name & Emoji */}
        <div className="flex items-center space-x-3.5">
          <div className="w-13 h-13 rounded-2xl bg-rose-50 border-2 border-rose-200 flex items-center justify-center text-3xl shadow-xs">
            {emotion.emoji}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-black text-slate-900">
                {emotion.name}
              </h3>
              {isVoiceAnalyzed && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-red-50 text-red-700 border border-red-200">
                  Voice + Text AI Fusion
                </span>
              )}
              {analysisSource && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase tracking-wider">
                  {analysisSource}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-slate-600 mt-0.5">
              {emotion.description}
            </p>
          </div>
        </div>

        {/* Confidence Gauge */}
        <div className="flex flex-col items-start sm:items-end">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Scan Confidence:</span>
            <span className="text-red-600 font-black text-base">{confidence}%</span>
          </div>
          <div className="w-full sm:w-40 h-2.5 rounded-full bg-slate-200 overflow-hidden mt-1.5">
            <div
              className={`h-full rounded-full ${emotion.color}`}
              style={{ width: `${confidence}%` }}
            />
          </div>
        </div>
      </div>

      {/* Big Hero 6 1-10 Pain / Distress Scale */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span className="text-sm font-black text-slate-900">
            On a scale of 1 to 10, distress level:
          </span>
          <span className={`px-3 py-1 rounded-lg text-sm font-black ${getDistressColor(distressRating)}`}>
            {distressRating} / 10
          </span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 w-full md:w-auto">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
            const active = num <= distressRating;
            const current = num === distressRating;
            return (
              <div
                key={num}
                className={`flex flex-col items-center px-1.5 py-1 rounded-lg border text-[10px] font-black transition-all ${
                  current
                    ? "bg-red-600 text-white border-red-700 scale-110 shadow-sm"
                    : active
                      ? "bg-rose-100 text-red-800 border-rose-200"
                      : "bg-slate-100 text-slate-400 border-slate-200"
                }`}
                title={`Level ${num}`}
              >
                <span className="text-xs leading-none">{PAIN_FACES[num - 1]}</span>
                <span className="mt-0.5">{num}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Acoustic Vocal Notes */}
      {acousticNotes && (
        <div className="text-xs font-bold text-slate-700 bg-slate-100 p-3 rounded-xl border border-slate-200 flex items-start gap-2">
          <Info className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>
            <strong className="text-slate-900">Acoustic Telemetry:</strong> {acousticNotes}
          </span>
        </div>
      )}

      {/* Multimodal Voice + Text Breakdown */}
      {(multimodal || topProbs.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {multimodal && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-black text-red-700 uppercase tracking-wider text-[11px]">
                Multimodal AI Fusion Weights
              </div>
              <div className="flex items-center justify-between text-slate-700 font-semibold">
                <span>Text NLP ({Math.round((multimodal.fusionWeights?.text || 0.5) * 100)}%)</span>
                <span className="text-slate-900 uppercase font-black">
                  {multimodal.textPrediction?.emotionId} ({multimodal.textPrediction?.confidence}%)
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700 font-semibold">
                <span>Voice Acoustics ({Math.round((multimodal.fusionWeights?.voice || 0.5) * 100)}%)</span>
                <span className="text-emerald-700 uppercase font-black">
                  {multimodal.voicePrediction?.emotionId} ({multimodal.voicePrediction?.confidence}%)
                </span>
              </div>
            </div>
          )}

          {topProbs.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="font-black text-slate-700 uppercase tracking-wider text-[11px]">
                Top Emotion Probabilities
              </div>
              <div className="space-y-1.5">
                {topProbs.map(([label, prob]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="w-16 uppercase font-bold text-slate-700 text-[10px]">{label}</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-red-600 rounded-full"
                        style={{ width: `${Math.round(prob * 100)}%` }}
                      />
                    </div>
                    <span className="w-9 text-right font-black text-slate-800 text-[10px]">
                      {Math.round(prob * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

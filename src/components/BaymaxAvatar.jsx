import React from "react";
import { EMOTIONS } from "../data/careDatabase";
import { Sparkles, CloudRain } from "lucide-react";

export default function BaymaxAvatar({
  emotionState = "NEUTRAL",
  isScanning = false,
  isSpeaking = false,
  onSelectEmotionReaction,
}) {
  const emotionObj = EMOTIONS[emotionState] || EMOTIONS.NEUTRAL;
  const currentEmotionId = (emotionObj.id || "neutral").toLowerCase();

  // Tadashi's green healthcare chip normally; red armor alert when angry/high stress/scanning
  const chipColor =
    isScanning || currentEmotionId === "anger" || currentEmotionId === "stress"
      ? "#dc2626"
      : "#10b981";

  const renderEyesAndExpression = () => {
    switch (currentEmotionId) {
      case "joy":
        return (
          <>
            {/* Happy curved Baymax eyes + rosy cheeks */}
            <ellipse cx="48" cy="78" rx="9" ry="5" fill="#fda4af" opacity="0.65" />
            <ellipse cx="152" cy="78" rx="9" ry="5" fill="#fda4af" opacity="0.65" />
            <path d="M 52 66 Q 64 54 76 66" fill="none" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M 124 66 Q 136 54 148 66" fill="none" stroke="#0f172a" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="74" y1="65" x2="126" y2="65" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
          </>
        );

      case "sadness":
        return (
          <>
            <g className="animate-baymaxBlink">
              <circle cx="64" cy="66" r="9.5" fill="#0f172a" />
              <circle cx="136" cy="66" r="9.5" fill="#0f172a" />
              <line x1="64" y1="66" x2="136" y2="66" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="61" cy="63" r="2.8" fill="#ffffff" />
              <circle cx="133" cy="63" r="2.8" fill="#ffffff" />
            </g>
            {/* Gentle empathetic upward-inner brows */}
            <path d="M 48 56 Q 60 51 74 49" fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
            <path d="M 152 56 Q 140 51 126 49" fill="none" stroke="#64748b" strokeWidth="3" strokeLinecap="round" />
            <path d="M 142 78 Q 146 87 142 93 Q 138 87 142 78" fill="#38bdf8" className="animate-bounce" />
          </>
        );

      case "anxiety":
        return (
          <>
            <circle cx="64" cy="64" r="11" fill="#0f172a" />
            <circle cx="136" cy="64" r="11" fill="#0f172a" />
            <line x1="64" y1="64" x2="136" y2="64" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="60" cy="60" r="3.5" fill="#ffffff" />
            <circle cx="132" cy="60" r="3.5" fill="#ffffff" />
            <path d="M 148 44 Q 152 51 148 56 Q 144 51 148 44" fill="#38bdf8" className="animate-pulse" />
          </>
        );

      case "anger":
        return (
          <>
            {/* Red armor visor tint when frustrated */}
            <path d="M 46 53 L 76 62" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M 154 53 L 124 62" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="64" cy="66" r="9.5" fill="#0f172a" />
            <circle cx="136" cy="66" r="9.5" fill="#0f172a" />
            <line x1="64" y1="66" x2="136" y2="66" stroke="#0f172a" strokeWidth="4.5" strokeLinecap="round" />
          </>
        );

      case "fatigue":
        return (
          <>
            <path d="M 50 65 Q 64 73 78 65" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <path d="M 122 65 Q 136 73 150 65" fill="none" stroke="#0f172a" strokeWidth="5" strokeLinecap="round" />
            <line x1="64" y1="67" x2="136" y2="67" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );

      default:
        // Classic Baymax (●───●)
        return (
          <g className="animate-baymaxBlink">
            <circle cx="64" cy="65" r="10" fill="#0f172a" />
            <circle cx="136" cy="65" r="10" fill="#0f172a" />
            <line x1="64" y1="65" x2="136" y2="65" stroke="#0f172a" strokeWidth="4.8" strokeLinecap="round" />
            <circle cx="61" cy="62" r="2.8" fill="#ffffff" />
            <circle cx="133" cy="62" r="2.8" fill="#ffffff" />
          </g>
        );
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-1 space-y-3 w-full">
      {/* Floating Baymax Head & Armor Shoulders */}
      <div className="relative group cursor-pointer animate-float">
        {currentEmotionId === "joy" && (
          <div className="absolute -top-2 -right-2 text-amber-500 animate-bounce z-20">
            <Sparkles className="w-7 h-7 fill-amber-400" />
          </div>
        )}
        {currentEmotionId === "fatigue" && (
          <div className="absolute -top-3 right-2 text-indigo-600 font-black text-lg animate-pulse z-20">
            Z<sub>z</sub><sub>z</sub>
          </div>
        )}
        {currentEmotionId === "sadness" && (
          <div className="absolute -top-2 -left-2 text-sky-500 animate-bounce z-20">
            <CloudRain className="w-7 h-7" />
          </div>
        )}

        {/* Voice Pulse Aura */}
        {isSpeaking && (
          <div className="absolute -inset-4 rounded-full bg-red-500/15 animate-ping border-2 border-red-400/40 z-0" />
        )}

        {/* Inflatable White Frame + Crimson Armor Ring */}
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-gradient-to-b from-white via-slate-50 to-slate-200 border-4 border-red-500/80 shadow-xl flex flex-col items-center justify-center p-2 pt-4 transition-transform duration-300 group-hover:scale-105 z-10 overflow-hidden">
          {/* Holographic Laser Scan Line */}
          {isScanning && (
            <div className="absolute inset-x-3 h-1.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-lg shadow-red-500/80 animate-laserScan z-30" />
          )}

          {/* Healthcare Chip Status Pill */}
          <div className="absolute top-3 flex items-center space-x-1.5 bg-slate-900/90 px-3 py-0.5 rounded-full border border-slate-700 z-20">
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: chipColor }}
            />
            <span className="text-[10px] font-black text-white tracking-wider uppercase">
              {isScanning ? "Scanning..." : isSpeaking ? "Speaking" : "Baymax Online"}
            </span>
          </div>

          {/* Baymax Head + Chest Access Port SVG */}
          <svg viewBox="0 0 200 170" className="w-full h-full mt-3 drop-shadow-sm">
            <defs>
              <radialGradient id="baymaxVinyl" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="72%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </radialGradient>
            </defs>

            {/* Red Big Hero 6 Shoulder Armor Accent */}
            <path
              d="M 24 166 C 28 122 58 106 100 106 C 142 106 172 122 176 166 Z"
              fill="#dc2626"
            />
            <path
              d="M 38 166 C 42 128 66 114 100 114 C 134 114 158 128 162 166 Z"
              fill="url(#baymaxVinyl)"
              stroke="#cbd5e1"
              strokeWidth="2"
            />

            {/* Baymax Chest Access Port (Circle on right chest) */}
            <circle cx="132" cy="140" r="11" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="2" />
            <circle cx="132" cy="140" r="5" fill={chipColor} opacity="0.85" />

            {/* Inflatable Marshmallow Head */}
            <ellipse
              cx="100"
              cy="66"
              rx="74"
              ry="46"
              fill="url(#baymaxVinyl)"
              stroke="#cbd5e1"
              strokeWidth="2.5"
            />
            {renderEyesAndExpression()}
          </svg>
        </div>
      </div>

      {/* Status Tag */}
      <div className="flex items-center space-x-2 bg-slate-100 px-4 py-1.5 rounded-full border border-slate-300 shadow-xs">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            isScanning ? "bg-red-500 animate-ping" : isSpeaking ? "bg-emerald-500 animate-bounce" : emotionObj.color
          }`}
        />
        <span className="text-xs font-black uppercase tracking-wider text-slate-800">
          {isScanning
            ? "Scanning Patient..."
            : isSpeaking
              ? "Baymax Speaking..."
              : `State: ${emotionObj.name}`}
        </span>
      </div>

      {/* Interactive Emotion Reaction Tester */}
      <div className="w-full pt-1">
        <p className="text-[11px] font-extrabold text-slate-500 mb-2 text-center uppercase tracking-wider">
          Test Baymax Care Mode:
        </p>
        <div className="flex flex-wrap justify-center gap-1.5">
          {Object.values(EMOTIONS).map((emo) => (
            <button
              key={emo.id}
              onClick={() => onSelectEmotionReaction && onSelectEmotionReaction(emo.id)}
              className={`px-2.5 py-1 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1 active:scale-95 ${
                currentEmotionId === emo.id.toLowerCase()
                  ? "bg-red-600 text-white border-red-600 shadow-sm scale-105"
                  : "bg-white text-slate-700 border-slate-200 hover:border-red-300 hover:bg-red-50"
              }`}
            >
              <span>{emo.emoji}</span>
              <span>{emo.name.split(" ")[0]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

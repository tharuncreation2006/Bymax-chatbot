import React from "react";
import {
  Volume2,
  VolumeX,
  Key,
  History,
  CheckCircle2,
  Database,
  HeartPulse,
  Cpu,
} from "lucide-react";

export default function Navbar({
  ttsEnabled,
  onToggleTTS,
  onOpenApiKeyModal,
  onOpenHistory,
  onOpenDatabaseModal,
  onSatisfiedCare,
  hasScan,
  aiStatus,
}) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b-2 border-rose-200/80 text-slate-900 shadow-sm">
      {/* Big Hero 6 Crimson Armor & Healthcare Chip Accent Strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-red-600 via-rose-500 to-red-600 animate-backgroundWave" />

      <div className="max-w-5xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Left: Baymax Brand & Face Emblem */}
        <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0 group">
          <div className="relative flex-shrink-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-red-600 to-rose-600 flex items-center justify-center shadow-md shadow-red-500/25 border-2 border-red-200 group-hover:scale-105 transition-transform">
              {/* Iconic Baymax Face (●───●) */}
              <svg viewBox="0 0 64 42" className="w-7 h-5 sm:w-8 sm:h-6">
                <ellipse cx="32" cy="21" rx="28" ry="18" fill="#ffffff" />
                <circle cx="20" cy="21" r="3.6" fill="#0f172a" />
                <circle cx="44" cy="21" r="3.6" fill="#0f172a" />
                <line x1="20" y1="21" x2="44" y2="21" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </div>
            <span
              className={`absolute -top-1 -right-1 w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border-2 border-white ${aiStatus ? "bg-emerald-500" : "bg-amber-400"
                }`}
              title={aiStatus ? "Multimodal AI Backend Connected" : "Local Mode"}
            />
          </div>

          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900">
                BAYMAX<span className="text-red-600"> 2.0</span>
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-50 text-red-700 border border-red-200 uppercase tracking-wider">
                <HeartPulse className="w-3 h-3 text-red-600" /> Personal Healthcare
              </span>
              {aiStatus && (
                <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <Cpu className="w-3 h-3 text-emerald-600" />
                  {Math.round((aiStatus.textModel?.cvAccuracy || 0.91) * 100)}% Text •{" "}
                  {Math.round((aiStatus.voiceModel?.cvAccuracy || 0.89) * 100)}% Voice AI
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 font-bold truncate">
              Voice & Text Emotion Care
            </p>
          </div>
        </div>

        {/* Right: Action Controls */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
          <button
            onClick={onOpenDatabaseModal}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95"
            title="Predefined SQL Rules Database"
          >
            <Database className="w-4 h-4 text-red-600" />
            <span className="hidden md:inline">Rules DB</span>
          </button>

          <button
            onClick={onToggleTTS}
            className={`p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95 ${ttsEnabled
              ? "bg-red-50 text-red-700 border-red-200"
              : "bg-slate-100 text-slate-500 border-slate-200"
              }`}
            title="Toggle Baymax Voice"
          >
            {ttsEnabled ? (
              <Volume2 className="w-4 h-4 text-red-600" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span className="hidden lg:inline">{ttsEnabled ? "Voice ON" : "Muted"}</span>
          </button>

          <button
            onClick={onOpenHistory}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95"
            title="Diagnostic Mood Log"
          >
            <History className="w-4 h-4 text-sky-600" />
            <span className="hidden md:inline">Log</span>
          </button>

          <button
            onClick={onOpenApiKeyModal}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 transition-all active:scale-95"
            title="API Key Configuration"
          >
            <Key className="w-4 h-4 text-amber-600" />
            <span className="hidden lg:inline">API Key</span>
          </button>

          {hasScan && (
            <button
              onClick={onSatisfiedCare}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all active:scale-95"
              title="I am satisfied with my care"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span className="hidden sm:inline">"Satisfied"</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

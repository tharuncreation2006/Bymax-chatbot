import React from "react";
import { History, Trash2, Calendar, Activity, X } from "lucide-react";
import { EMOTIONS } from "../data/careDatabase";

export default function MoodTracker({ history = [], onClearHistory, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-2xl max-h-[85vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-200">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                Baymax Mood Diagnostic Log
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Historical record of voice & text emotion scans
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <button
                onClick={onClearHistory}
                className="p-2 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors text-xs font-bold flex items-center gap-1"
                title="Clear Mood History"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">Clear Log</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* History List Container */}
        <div className="flex-1 overflow-y-auto py-4 space-y-3">
          {history.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <Activity className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-bold text-slate-600">No mood scans recorded yet.</p>
              <p className="text-xs">Start a chat or voice scan to record your first diagnostic log.</p>
            </div>
          ) : (
            history.map((entry) => {
              const emotionObj = entry.emotion || EMOTIONS.NEUTRAL;
              return (
                <div
                  key={entry.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{emotionObj.emoji}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">
                          {emotionObj.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-black">
                          Distress: {entry.distressRating}/10
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 font-semibold mt-0.5">
                        Confidence: {entry.confidence}% • {entry.isVoiceAnalyzed ? "Voice + Text AI" : "Text Scan"}
                      </p>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(entry.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}

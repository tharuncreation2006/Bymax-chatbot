import React, { useState } from "react";
import { Key, X, Save, Sparkles, CheckCircle2, AlertCircle, RefreshCw, ShieldCheck, Terminal } from "lucide-react";
import { testEmotionalApiKey } from "../utils/envConfig";

export default function ApiKeyModal({ apiKey, onSave, onClose }) {
  const [inputKey, setInputKey] = useState(apiKey || "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [status, setStatus] = useState(null); // { valid: boolean, message: string }

  const handleTestKey = async () => {
    if (!inputKey.trim()) {
      setStatus({ valid: false, message: "Please enter an API key first." });
      return;
    }

    setIsVerifying(true);
    setStatus(null);

    const result = await testEmotionalApiKey(inputKey.trim());
    setStatus(result);
    setIsVerifying(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(inputKey.trim());
    setStatus({ valid: true, message: "API key saved successfully!" });
    setTimeout(() => {
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-2xl space-y-4">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center space-x-2.5">
          <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200">
            <Key className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">
              Emotional Healthcare AI Key Mappings
            </h3>
            <p className="text-xs text-slate-500 font-semibold">
              Optional: connect Google Gemini to complement Baymax's local scikit-learn AI
            </p>
          </div>
        </div>

        {/* Info Callout */}
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="leading-relaxed font-medium">
            <strong>Free API Access:</strong> You can get a free Google Gemini API Key from{" "}
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noreferrer" 
              className="font-bold underline text-red-700"
            >
              Google AI Studio (aistudio.google.com)
            </a>.
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              API Key (Google Gemini / Emotional Healthcare AI)
            </label>
            <div className="relative">
              <input
                type="password"
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIzaSy..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-300 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Key Status Alert */}
          {status && (
            <div className={`p-3 rounded-2xl border text-xs flex items-center gap-2 ${
              status.valid 
                ? "bg-emerald-50 text-emerald-900 border-emerald-300" 
                : "bg-rose-50 text-rose-900 border-rose-300"
            }`}>
              {status.valid ? <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
              <span className="font-semibold">{status.message}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={handleTestKey}
              disabled={isVerifying || !inputKey.trim()}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5 disabled:opacity-50"
            >
              {isVerifying ? <RefreshCw className="w-4 h-4 animate-spin text-amber-500" /> : <CheckCircle2 className="w-4 h-4 text-amber-500" />}
              <span>Test & Verify Key</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md shadow-red-500/20 transition-colors flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" /> Save API Key
              </button>
            </div>
          </div>
        </form>

        {/* .env Protocol Note */}
        <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
          <div className="flex items-center gap-1 font-bold text-slate-700">
            <Terminal className="w-3.5 h-3.5 text-red-600" /> Alternative: Environment File (.env)
          </div>
          <p>
            You can also add <code className="bg-slate-100 px-1 py-0.5 rounded text-red-700">VITE_GEMINI_API_KEY=AIzaSy...</code> in your project's <code className="bg-slate-100 px-1 py-0.5 rounded">.env</code> file.
          </p>
        </div>

      </div>
    </div>
  );
}

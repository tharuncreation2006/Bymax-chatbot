import React, { useState, useRef, useEffect } from "react";
import { Send, User, Volume2, Mic, RefreshCw, Database, HeartPulse, Sparkles } from "lucide-react";
import BaymaxAvatar from "./BaymaxAvatar";
import AiBoxBackground from "./AiBoxBackground";

export default function ChatInterface({
  messages,
  onSendMessage,
  isAnalyzing,
  onSpeakMessage,
  onOpenVoiceModal,
  onOpenDatabaseModal,
  currentScan,
  isSpeaking,
  onSelectEmotionReaction,
  onRequestHug,
  onRequestFistBump,
}) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAnalyzing]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim() || isAnalyzing) return;
    onSendMessage(inputText.trim());
    setInputText("");
  };

  const samplePrompts = [
    "I have a headache and feel tired.",
    "I'm feeling very lonely and down.",
    "I'm so anxious about my exam tomorrow!",
    "I am having a fantastic day!",
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. FIRST ON BOTH MOBILE & LAPTOP: Interactive Baymax Companion Card */}
      <section className="relative baymax-vinyl-card rounded-3xl border-2 border-slate-200/90 overflow-hidden p-4 sm:p-6">
        <AiBoxBackground />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          {/* Baymax Avatar + Reaction Tester */}
          <div className="flex-1 flex flex-col items-center text-center">
            <BaymaxAvatar
              emotionState={currentScan?.emotion?.id?.toUpperCase() || "NEUTRAL"}
              isScanning={isAnalyzing}
              isSpeaking={isSpeaking}
              onSelectEmotionReaction={onSelectEmotionReaction}
            />
          </div>

          {/* Companion Actions Panel */}
          <div className="w-full md:w-80 lg:w-96 bg-white/90 rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between text-center md:text-left shadow-xs space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[10px] font-black uppercase tracking-wider mb-2">
                <HeartPulse className="w-3.5 h-3.5 text-red-600" /> Personal Healthcare Companion
              </span>
              <h2 className="text-xl font-black text-slate-900">
                Baymax Companion
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-1 leading-relaxed">
                "Hello. I am Baymax, your personal healthcare companion. Speak or type below to begin your scan."
              </p>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <button
                onClick={onOpenVoiceModal}
                className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-xs sm:text-sm shadow-md shadow-red-500/20 flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <Mic className="w-4 h-4" />
                <span>Voice + Text Scan</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={onRequestHug}
                  className="min-h-[42px] py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-black text-xs flex items-center justify-center gap-1 transition-transform active:scale-95"
                >
                  <span>🤗 Baymax Hug</span>
                </button>
                <button
                  onClick={onRequestFistBump}
                  className="min-h-[42px] py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-black text-xs flex items-center justify-center gap-1 transition-transform active:scale-95"
                >
                  <span>👊 Ba-la-la-la</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DIRECTLY BELOW BAYMAX ON BOTH MOBILE & LAPTOP: Chat & Text Input Box */}
      <section className="relative baymax-vinyl-card rounded-3xl border-2 border-slate-200/90 overflow-hidden p-3.5 sm:p-6">
        <AiBoxBackground />

        {/* Header Bar */}
        <div className="relative z-10 pb-3.5 mb-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2 min-w-0">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
            <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 truncate">
              <HeartPulse className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0" />
              <span className="truncate">Baymax Chat & Text Scan</span>
            </h3>
          </div>

          <button
            onClick={onOpenDatabaseModal}
            className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-xs font-black flex items-center gap-1.5 transition-transform active:scale-95 flex-shrink-0"
          >
            <Database className="w-3.5 h-3.5 text-red-600" />
            <span>Care Rules DB</span>
          </button>
        </div>

        {/* Conversation Stream + Text Input Box */}
        <div className="relative z-10 flex flex-col h-[420px] sm:h-[470px] lg:h-[500px] bg-slate-50/95 rounded-2xl border-2 border-slate-200 overflow-hidden shadow-inner">
          {/* Messages Area */}
          <div className="flex-1 p-3.5 sm:p-5 overflow-y-auto space-y-3.5">
            {messages.map((msg) => {
              const hasEmotionHeader = msg.sender === "baymax" && msg.text.startsWith("[Emotional State:");
              let emotionHeader = "";
              let messageBody = msg.text;

              if (hasEmotionHeader) {
                const splitIdx = msg.text.indexOf("]");
                if (splitIdx !== -1) {
                  emotionHeader = msg.text.substring(1, splitIdx);
                  messageBody = msg.text.substring(splitIdx + 1).trim();
                }
              }

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 sm:gap-3 animate-slideUp ${
                    msg.sender === "user" ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-sm border ${
                      msg.sender === "user"
                        ? "bg-gradient-to-br from-red-600 to-rose-600 text-white border-red-300"
                        : "bg-white text-slate-900 border-slate-300"
                    }`}
                  >
                    {msg.sender === "user" ? (
                      <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <svg viewBox="0 0 40 26" className="w-6 h-4 sm:w-7 sm:h-5">
                        <circle cx="11" cy="13" r="3" fill="#0f172a" />
                        <circle cx="29" cy="13" r="3" fill="#0f172a" />
                        <line x1="11" y1="13" x2="29" y2="13" stroke="#0f172a" strokeWidth="2.2" />
                      </svg>
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-3.5 sm:px-4 py-3 text-sm sm:text-base leading-relaxed break-words ${
                      msg.sender === "user"
                        ? "bg-gradient-to-br from-red-600 to-rose-600 text-white font-semibold shadow-md"
                        : "bg-white text-slate-900 border-2 border-slate-200 font-medium shadow-sm"
                    }`}
                  >
                    {emotionHeader && (
                      <div className="mb-2 px-2.5 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-[11px] sm:text-xs font-black flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
                        <span>{emotionHeader}</span>
                      </div>
                    )}

                    <div className="whitespace-pre-wrap">{messageBody}</div>

                    <div
                      className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[11px] font-bold ${
                        msg.sender === "user"
                          ? "border-white/20 text-rose-100"
                          : "border-slate-100 text-slate-400"
                      }`}
                    >
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {msg.sender === "baymax" && (
                        <button
                          onClick={() => onSpeakMessage(msg.text)}
                          className="px-2 py-0.5 hover:bg-rose-50 rounded-lg text-red-600 font-black flex items-center gap-1 transition-colors"
                          title="Read Aloud"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Speak</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isAnalyzing && (
              <div className="flex gap-2.5 flex-row items-center animate-slideUp">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow">
                  <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                </div>
                <div className="bg-white px-3.5 py-2.5 rounded-2xl border-2 border-red-200 text-xs sm:text-sm font-extrabold text-slate-800 flex items-center gap-2 shadow-sm">
                  <span>Scanning emotional health & vocal metrics...</span>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick Triggers */}
          <div className="px-3 sm:px-4 py-2 bg-white border-t border-slate-200 overflow-x-auto flex items-center gap-2 min-w-0">
            <span className="text-[10px] sm:text-[11px] font-black text-slate-400 shrink-0 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-red-500" /> Try:
            </span>
            {samplePrompts.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => onSendMessage(prompt)}
                className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 text-slate-700 hover:text-red-700 text-xs font-bold transition-all whitespace-nowrap active:scale-95 shrink-0"
              >
                "{prompt}"
              </button>
            ))}
          </div>

          {/* Input Text Box */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 sm:p-3 bg-white border-t-2 border-slate-200 flex items-center gap-2 min-w-0"
          >
            <button
              type="button"
              onClick={onOpenVoiceModal}
              className="p-2.5 sm:p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 hover:bg-red-100 transition-transform active:scale-95 flex-shrink-0"
              title="Voice + Text Scan"
            >
              <Mic className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Tell Baymax how you feel..."
              disabled={isAnalyzing}
              className="min-w-0 flex-1 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl bg-slate-100 border border-slate-200 text-sm sm:text-base text-slate-900 font-semibold placeholder-slate-400 focus:outline-none focus:border-red-400 focus:bg-white transition-colors"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isAnalyzing}
              className="px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 disabled:opacity-50 text-white font-black text-xs sm:text-sm shadow-md shadow-red-500/20 transition-all active:scale-95 flex items-center justify-center gap-1.5 flex-shrink-0"
            >
              <span className="hidden xs:inline sm:inline">Send</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

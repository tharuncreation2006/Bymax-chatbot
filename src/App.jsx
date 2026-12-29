import React, { useState, useEffect } from "react";
import confetti from "canvas-confetti";
import Navbar from "./components/Navbar";
import ChatInterface from "./components/ChatInterface";
import VoiceAnalyzer from "./components/VoiceAnalyzer";
import EmotionBadge from "./components/EmotionBadge";
import SuggestionPanel from "./components/SuggestionPanel";
import BreathingExercise from "./components/BreathingExercise";
import MoodTracker from "./components/MoodTracker";
import ApiKeyModal from "./components/ApiKeyModal";
import DatabaseEditorModal from "./components/DatabaseEditorModal";

import { BAYMAX_PERSONALITY, EMOTIONS } from "./data/careDatabase";
import { analyzeTextEmotion, analyzeVoiceEmotion, getStochasticSuggestions } from "./utils/emotionAnalyzer";
import { generateBaymaxResponse } from "./utils/geminiApi";
import { baymaxTTS } from "./utils/speechSynthesizer";
import { getActiveEmotionalApiKey } from "./utils/envConfig";
import {
  sendChatTurn,
  analyzeVoiceAudioViaBackend,
  fetchMoodHistoryFromBackend,
  clearMoodHistoryOnBackend,
  updateTtsSettingOnBackend,
  fetchAiStatusFromBackend,
} from "./utils/apiClient";
import {
  getMoodHistory,
  saveMoodEntry,
  clearMoodHistory,
  saveApiKey,
  getTTSSetting,
  saveTTSSetting,
} from "./utils/storage";

export default function App() {
  const [messages, setMessages] = useState([
    {
      id: "initial-msg",
      sender: "baymax",
      text: BAYMAX_PERSONALITY.greeting,
      timestamp: new Date().toISOString(),
    },
  ]);

  const [currentScan, setCurrentScan] = useState(null);
  const [lastUserInput, setLastUserInput] = useState("");
  const [moodHistory, setMoodHistory] = useState(() => getMoodHistory());
  const [aiStatus, setAiStatus] = useState(null);
  const [apiKey, setApiKey] = useState(() => getActiveEmotionalApiKey());
  const [ttsEnabled, setTtsEnabled] = useState(() => getTTSSetting());
  const [isDeactivated, setIsDeactivated] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showBreathingModal, setShowBreathingModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showDatabaseModal, setShowDatabaseModal] = useState(false);

  useEffect(() => {
    fetchMoodHistoryFromBackend()
      .then((data) => {
        if (Array.isArray(data?.history) && data.history.length > 0) {
          setMoodHistory(data.history);
        }
      })
      .catch(() => {});

    fetchAiStatusFromBackend()
      .then((data) => {
        if (data?.metrics) {
          setAiStatus(data.metrics);
        }
      })
      .catch(() => {});

    const tts = getTTSSetting();
    if (!tts) baymaxTTS.toggleMute();
    if (tts) {
      baymaxTTS.speak(BAYMAX_PERSONALITY.greeting, "neutral");
    }
  }, []);

  const syncHistoryAfterScan = (scanResult) => {
    const updatedHistory = saveMoodEntry(scanResult);
    setMoodHistory(updatedHistory);
    fetchMoodHistoryFromBackend()
      .then((data) => {
        if (Array.isArray(data?.history) && data.history.length > 0) {
          setMoodHistory(data.history);
        }
      })
      .catch(() => {});
  };

  const handleSendMessage = async (text) => {
    const userMsg = {
      id: "msg-" + Date.now(),
      sender: "user",
      text,
      timestamp: new Date().toISOString(),
    };

    setLastUserInput(text);
    setMessages((prev) => [...prev, userMsg]);
    setIsAnalyzing(true);

    const activeKey = getActiveEmotionalApiKey();
    let scanResult;
    let responseText;

    try {
      const chatRes = await sendChatTurn({ text, isVoice: false, apiKey: activeKey });
      scanResult = chatRes.scanResult;
      responseText = chatRes.reply;
    } catch {
      scanResult = await analyzeTextEmotion(text, activeKey);
      responseText = await generateBaymaxResponse(text, scanResult, activeKey);
    }

    setCurrentScan(scanResult);
    syncHistoryAfterScan(scanResult);

    const baymaxMsg = {
      id: "msg-" + (Date.now() + 1),
      sender: "baymax",
      text: responseText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, baymaxMsg]);
    setIsAnalyzing(false);

    if (ttsEnabled) {
      setIsSpeaking(true);
      const emotionId = scanResult.emotion?.id || "neutral";
      baymaxTTS.speak(responseText, emotionId, () => setIsSpeaking(false));
    }
  };

  const handleVoiceComplete = async (transcriptText, audioMetrics, audioBlob = null) => {
    setShowVoiceModal(false);
    setLastUserInput(transcriptText);

    const userMsg = {
      id: "msg-" + Date.now(),
      sender: "user",
      text: `🎤 [Voice Scan]: "${transcriptText}"`,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsAnalyzing(true);

    const activeKey = getActiveEmotionalApiKey();
    let scanResult;
    let responseText;

    try {
      if (audioBlob) {
        const audioRes = await analyzeVoiceAudioViaBackend(audioBlob, transcriptText, activeKey);
        scanResult = audioRes.scanResult;
        responseText = audioRes.reply;
      } else {
        const chatRes = await sendChatTurn({
          text: transcriptText,
          isVoice: true,
          audioMetrics,
          apiKey: activeKey,
        });
        scanResult = chatRes.scanResult;
        responseText = chatRes.reply;
      }
    } catch {
      scanResult = await analyzeVoiceEmotion(transcriptText, audioMetrics, activeKey);
      responseText = await generateBaymaxResponse(transcriptText, scanResult, activeKey);
    }

    setCurrentScan(scanResult);
    syncHistoryAfterScan(scanResult);

    const baymaxMsg = {
      id: "msg-" + (Date.now() + 1),
      sender: "baymax",
      text: responseText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, baymaxMsg]);
    setIsAnalyzing(false);

    if (ttsEnabled) {
      setIsSpeaking(true);
      const emotionId = scanResult.emotion?.id || "neutral";
      baymaxTTS.speak(responseText, emotionId, () => setIsSpeaking(false));
    }
  };

  const handleSelectEmotionReaction = (emotionId) => {
    const emotionKey = emotionId.toLowerCase();
    const emotionObj = EMOTIONS[emotionId.toUpperCase()] || EMOTIONS.NEUTRAL;
    const distressRating =
      emotionKey === "sadness"
        ? 7
        : emotionKey === "anxiety"
          ? 8
          : emotionKey === "anger"
            ? 7
            : emotionKey === "stress"
              ? 6
              : emotionKey === "fatigue"
                ? 5
                : 2;

    const suggestionsObj = getStochasticSuggestions(emotionKey, distressRating);

    const mockScan = {
      emotion: emotionObj,
      confidence: 95,
      distressRating,
      suggestions: suggestionsObj,
      timestamp: new Date().toISOString(),
      id: "scan-reaction-" + Date.now(),
    };

    setCurrentScan(mockScan);

    const reactionResponse = `I am adjusting my healthcare protocol for **${emotionObj.name}**. ${suggestionsObj.baymaxNote}\n\nImmediate recommendations:\n• Physical: ${suggestionsObj.physical[0]}\n• Mental: ${suggestionsObj.mental[0]}`;

    setMessages((prev) => [
      ...prev,
      {
        id: "msg-" + Date.now(),
        sender: "baymax",
        text: reactionResponse,
        timestamp: new Date().toISOString(),
      },
    ]);

    if (ttsEnabled) {
      setIsSpeaking(true);
      baymaxTTS.speak(reactionResponse, emotionKey, () => setIsSpeaking(false));
    }
  };

  const handleRequestHug = () => {
    confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 } });
    const hugText = BAYMAX_PERSONALITY.hugsMessage;
    if (ttsEnabled) {
      setIsSpeaking(true);
      baymaxTTS.speak(hugText, "sadness", () => setIsSpeaking(false));
    }
    setMessages((prev) => [
      ...prev,
      {
        id: "msg-" + Date.now(),
        sender: "baymax",
        text: hugText,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleRequestFistBump = () => {
    confetti({ particleCount: 65, spread: 60, origin: { y: 0.75 } });
    const fistBumpText = "Fist bump! Ba-la-la-la-la! 👊 I am always here whenever you need a healthcare check-in.";
    if (ttsEnabled) {
      setIsSpeaking(true);
      baymaxTTS.speak(fistBumpText, "joy", () => setIsSpeaking(false));
    }
    setMessages((prev) => [
      ...prev,
      {
        id: "msg-" + Date.now(),
        sender: "baymax",
        text: fistBumpText,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleToggleTTS = () => {
    const isMutedNow = baymaxTTS.toggleMute();
    const newTTSState = !isMutedNow;
    setTtsEnabled(newTTSState);
    saveTTSSetting(newTTSState);
    updateTtsSettingOnBackend(newTTSState).catch(() => {});
  };

  const handleSpeakMessage = (text) => {
    setIsSpeaking(true);
    const emotionId = currentScan?.emotion?.id || "neutral";
    baymaxTTS.speak(text, emotionId, () => setIsSpeaking(false));
  };

  const handleSatisfiedCare = () => {
    confetti({ particleCount: 160, spread: 85, origin: { y: 0.5 } });
    const resetMsg = "I am satisfied with my care. Baymax deactivating now. Have a wonderful and healthy day!";

    if (ttsEnabled) {
      baymaxTTS.speak(resetMsg, "joy");
    }

    setIsDeactivated(true);
  };

  const handleSaveApiKey = (key) => {
    setApiKey(key);
    saveApiKey(key);
  };

  const handleClearHistory = () => {
    const empty = clearMoodHistory();
    setMoodHistory(empty);
    clearMoodHistoryOnBackend().catch(() => {});
  };

  if (isDeactivated) {
    return (
      <div className="min-h-screen baymax-lab-grid bg-gradient-to-br from-slate-100 via-rose-50/40 to-slate-200 text-slate-900 flex flex-col items-center justify-center p-6 text-center animate-fadeIn">
        <div className="w-36 h-36 rounded-full bg-white border-4 border-red-500 shadow-2xl flex items-center justify-center mb-6">
          <svg viewBox="0 0 120 72" className="w-28 h-16">
            <ellipse cx="60" cy="36" rx="52" ry="32" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
            {/* Sleeping Baymax eyes */}
            <path d="M 24 36 Q 34 42 44 36" fill="none" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M 76 36 Q 86 42 96 36" fill="none" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="44" y1="36" x2="76" y2="36" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>

        <h1 className="text-3xl font-black text-slate-900 mb-2">
          "I am satisfied with my care."
        </h1>
        <p className="text-base font-bold text-red-600 max-w-md mb-6">
          Baymax has powered down into charging case mode. Take care and stay healthy!
        </p>

        <button
          onClick={() => setIsDeactivated(false)}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-sm shadow-lg shadow-red-500/20 transition-transform active:scale-95"
        >
          Re-activate Baymax
        </button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen baymax-lab-grid bg-gradient-to-br from-slate-100 via-rose-50/40 to-slate-200 text-slate-900 font-sans pb-12 overflow-x-hidden">
      {/* Subtle Ambient Big Hero 6 Crimson & Sky Orbs */}
      <div className="fixed top-12 left-10 w-80 h-80 rounded-full bg-red-400/10 blur-3xl pointer-events-none animate-floatSlow" />
      <div
        className="fixed bottom-12 right-10 w-96 h-96 rounded-full bg-sky-400/10 blur-3xl pointer-events-none animate-floatSlow"
        style={{ animationDelay: "2.2s" }}
      />

      <Navbar
        ttsEnabled={ttsEnabled}
        onToggleTTS={handleToggleTTS}
        onOpenApiKeyModal={() => setShowApiKeyModal(true)}
        onOpenHistory={() => setShowHistoryModal(true)}
        onOpenDatabaseModal={() => setShowDatabaseModal(true)}
        onSatisfiedCare={handleSatisfiedCare}
        hasScan={!!currentScan}
        aiStatus={aiStatus}
      />

      <main className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-7 space-y-5 sm:space-y-6">
        {/* Baymax Companion & Chat Box appear FIRST on both Mobile and Laptop */}
        <div className="w-full">
          <ChatInterface
            messages={messages}
            onSendMessage={handleSendMessage}
            isAnalyzing={isAnalyzing}
            onSpeakMessage={handleSpeakMessage}
            onOpenVoiceModal={() => setShowVoiceModal(true)}
            onOpenDatabaseModal={() => setShowDatabaseModal(true)}
            currentScan={currentScan}
            isSpeaking={isSpeaking}
            onSelectEmotionReaction={handleSelectEmotionReaction}
            onRequestHug={handleRequestHug}
            onRequestFistBump={handleRequestFistBump}
          />
        </div>

        {/* Diagnostic Scan & Care Plan appear below Chat */}
        {currentScan && (
          <div className="space-y-5 sm:space-y-6 animate-slideUp">
            <EmotionBadge scanResult={currentScan} />
            <SuggestionPanel
              suggestions={currentScan.suggestions}
              onStartBreathing={() => setShowBreathingModal(true)}
              emotionId={currentScan.emotion?.id || "neutral"}
              distressRating={currentScan.distressRating || 3}
              userText={lastUserInput}
            />
          </div>
        )}
      </main>

      {showVoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-lg">
            <VoiceAnalyzer onVoiceComplete={handleVoiceComplete} isAnalyzing={isAnalyzing} />
            <button
              onClick={() => setShowVoiceModal(false)}
              className="mt-3 w-full py-2.5 rounded-xl bg-white text-slate-800 font-black text-xs hover:bg-slate-100 border border-slate-300 shadow"
            >
              Cancel Voice Scan
            </button>
          </div>
        </div>
      )}

      {showBreathingModal && <BreathingExercise onClose={() => setShowBreathingModal(false)} />}

      {showHistoryModal && (
        <MoodTracker
          history={moodHistory}
          onClearHistory={handleClearHistory}
          onClose={() => setShowHistoryModal(false)}
        />
      )}

      {showApiKeyModal && (
        <ApiKeyModal
          apiKey={apiKey}
          onSave={handleSaveApiKey}
          onClose={() => setShowApiKeyModal(false)}
        />
      )}

      {showDatabaseModal && (
        <DatabaseEditorModal
          onClose={() => setShowDatabaseModal(false)}
          onRulesUpdated={() => {}}
        />
      )}
    </div>
  );
}

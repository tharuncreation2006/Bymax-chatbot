import React, { useState, useEffect } from "react";
import { Wind, X, Play, Pause, RotateCcw, CheckCircle2 } from "lucide-react";

export default function BreathingExercise({ onClose }) {
  const [phase, setPhase] = useState("Inhale"); // "Inhale", "Hold", "Exhale"
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [cycleCount, setCycleCount] = useState(0);
  const [isActive, setIsActive] = useState(true);

  // 4-7-8 Breathing Pattern Durations
  const PHASES = {
    Inhale: { duration: 4, next: "Hold", label: "Breathe In Slowly...", color: "from-blue-400 to-indigo-500", scale: "scale-125" },
    Hold: { duration: 7, next: "Exhale", label: "Hold Your Breath...", color: "from-purple-400 to-pink-500", scale: "scale-125 animate-pulse" },
    Exhale: { duration: 8, next: "Inhale", label: "Breathe Out Gently...", color: "from-teal-400 to-emerald-500", scale: "scale-90" }
  };

  useEffect(() => {
    let timer = null;

    if (isActive) {
      timer = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            const currentPhase = PHASES[phase];
            const nextPhaseName = currentPhase.next;
            
            if (nextPhaseName === "Inhale") {
              setCycleCount((c) => c + 1);
            }
            
            setPhase(nextPhaseName);
            return PHASES[nextPhaseName].duration;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => clearInterval(timer);
  }, [isActive, phase]);

  const currentConfig = PHASES[phase];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-2xl text-center">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center justify-center gap-2 mb-2">
          <Wind className="w-5 h-5 text-red-600" />
          <h3 className="text-lg font-extrabold text-slate-900">
            Baymax 4-7-8 Breathing Circle
          </h3>
        </div>
        <p className="text-xs text-slate-500 mb-8 font-semibold">
          Calms the nervous system & reduces stress hormones
        </p>

        {/* Breathing Circle Animation */}
        <div className="relative w-56 h-56 mx-auto flex items-center justify-center mb-8">
          {/* Pulsing Aura */}
          <div 
            className={`absolute inset-0 rounded-full bg-gradient-to-tr ${currentConfig.color} opacity-20 transition-transform duration-1000 ease-in-out ${currentConfig.scale}`}
          />
          
          {/* Main Breathing Circle */}
          <div 
            className={`w-44 h-44 rounded-full bg-gradient-to-tr ${currentConfig.color} shadow-xl flex flex-col items-center justify-center text-white transition-transform duration-1000 ease-in-out ${currentConfig.scale}`}
          >
            <span className="text-4xl font-extrabold tracking-tight">
              {secondsLeft}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider mt-1 opacity-90">
              {phase}
            </span>
          </div>
        </div>

        {/* Action Label */}
        <div className="text-base font-bold text-slate-800 dark:text-slate-100 mb-6">
          {currentConfig.label}
        </div>

        {/* Completed Cycles Counter & Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Completed Cycles: {cycleCount}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsActive(!isActive)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title={isActive ? "Pause Exercise" : "Resume Exercise"}
            >
              {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                setPhase("Inhale");
                setSecondsLeft(4);
                setCycleCount(0);
              }}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
              title="Reset Exercise"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

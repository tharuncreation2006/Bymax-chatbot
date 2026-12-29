import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, AlertCircle, Upload } from "lucide-react";

export default function VoiceAnalyzer({ onVoiceComplete, isAnalyzing }) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [speechSupported] = useState(
    () => typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const [errorMsg, setErrorMsg] = useState(() =>
    typeof window !== "undefined" && !(window.SpeechRecognition || window.webkitSpeechRecognition)
      ? "Browser speech-to-text is unavailable here, but you can still record audio or upload a .wav file with optional text."
      : ""
  );

  const recognitionRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const microphoneRef = useRef(null);
  const processorRef = useRef(null);
  const pcmChunksRef = useRef([]);
  const sampleRateRef = useRef(16000);
  const animFrameRef = useRef(null);
  const canvasRef = useRef(null);

  const startTimeRef = useRef(0);
  const volumeHistoryRef = useRef([]);

  const stopAudioAnalysis = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (microphoneRef.current && microphoneRef.current.mediaStream) {
      microphoneRef.current.mediaStream.getTracks().forEach((t) => t.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    audioContextRef.current = null;
    analyserRef.current = null;
  };

  useEffect(() => {
    if (!speechSupported) return undefined;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let currentTranscript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }
      setTranscript(currentTranscript);
    };

    recognition.onerror = (event) => {
      if (event.error !== "no-speech") {
        setErrorMsg(`Voice input warning: ${event.error}. Try speaking clearly.`);
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      stopAudioAnalysis();
    };
  }, [speechSupported]);

  const encodeWavBlob = (chunks, sampleRate) => {
    if (!chunks || chunks.length === 0) return null;
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
    if (totalLength === 0) return null;

    const buffer = new ArrayBuffer(44 + totalLength * 2);
    const view = new DataView(buffer);
    const writeString = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeString(0, "RIFF");
    view.setUint32(4, 36 + totalLength * 2, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeString(36, "data");
    view.setUint32(40, totalLength * 2, true);

    let offset = 44;
    for (const chunk of chunks) {
      for (let i = 0; i < chunk.length; i++) {
        const s = Math.max(-1, Math.min(1, chunk[i]));
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        offset += 2;
      }
    }

    return new Blob([buffer], { type: "audio/wav" });
  };

  const drawWaveform = () => {
    if (!analyserRef.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const renderFrame = () => {
      if (!analyserRef.current) return;
      analyserRef.current.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const avgVol = sum / (bufferLength * 255);
      volumeHistoryRef.current.push(avgVol);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = (canvas.width / bufferLength) * 2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        ctx.fillStyle = `rgba(220, 38, 38, ${0.4 + (dataArray[i] / 255) * 0.6})`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth - 1, barHeight);
        x += barWidth;
      }

      animFrameRef.current = requestAnimationFrame(renderFrame);
    };

    renderFrame();
  };

  const startRecording = async () => {
    setErrorMsg("");
    setTranscript("");
    volumeHistoryRef.current = [];
    pcmChunksRef.current = [];
    startTimeRef.current = Date.now();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      sampleRateRef.current = audioCtx.sampleRate || 16000;
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      const microphone = audioCtx.createMediaStreamSource(stream);
      microphone.connect(analyser);

      if (typeof audioCtx.createScriptProcessor === "function") {
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        const zeroGain = audioCtx.createGain();
        zeroGain.gain.value = 0;
        processor.onaudioprocess = (event) => {
          const input = event.inputBuffer.getChannelData(0);
          pcmChunksRef.current.push(new Float32Array(input));
        };
        microphone.connect(processor);
        processor.connect(zeroGain);
        zeroGain.connect(audioCtx.destination);
        processorRef.current = processor;
      }

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      microphoneRef.current = microphone;

      setIsRecording(true);
      if (recognitionRef.current) {
        recognitionRef.current.start();
      }

      drawWaveform();
    } catch {
      setErrorMsg("Unable to access microphone. Please enable mic permissions or upload a .wav audio file.");
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    const wavBlob = encodeWavBlob(pcmChunksRef.current, sampleRateRef.current);
    stopAudioAnalysis();

    const durationSec = Math.max(1, (Date.now() - startTimeRef.current) / 1000);
    const volumes = volumeHistoryRef.current;
    const avgVol = volumes.length ? volumes.reduce((a, b) => a + b, 0) / volumes.length : 0.5;
    const variance = volumes.length
      ? volumes.reduce((a, b) => a + Math.pow(b - avgVol, 2), 0) / volumes.length
      : 0.1;
    const words = transcript.trim().split(/\s+/).filter(Boolean);
    const wpm = Math.round((words.length / durationSec) * 60);

    const metrics = {
      averageVolume: Math.round(avgVol * 100) / 100,
      volumeVariance: Math.round(variance * 100) / 100,
      speechRateWpm: Math.max(60, Math.min(240, wpm || 120)),
      pauseCount: Math.max(0, Math.round(durationSec - words.length * 0.4)),
    };

    if (onVoiceComplete) {
      onVoiceComplete(transcript || "Voice acoustic scan submitted.", metrics, wavBlob);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-2xl transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2.5 rounded-xl bg-red-50 text-red-600 border border-red-200">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              Baymax Voice + Text Diagnostic
            </h3>
            <p className="text-xs text-slate-500 font-semibold">
              Speak or upload audio to analyze acoustic pitch, energy & words together
            </p>
          </div>
        </div>

        {isRecording && (
          <span className="flex items-center gap-1.5 text-xs font-black text-red-600 animate-pulse bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
            <span className="w-2 h-2 rounded-full bg-red-600" /> Recording
          </span>
        )}
      </div>

      {errorMsg && (
        <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
        <div className="w-full h-16 mb-4 flex items-center justify-center relative">
          <canvas ref={canvasRef} width={320} height={60} className="w-full h-full rounded-lg" />
          {!isRecording && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-xs font-bold">
              Press Start Voice Scan or upload a .wav file below
            </div>
          )}
        </div>

        <div className="w-full mb-4 space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-600">
            Spoken Transcript (auto-captured or optional note for voice + text fusion)
          </label>
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Speak into microphone or type what you said..."
            disabled={isAnalyzing}
            className="w-full px-3.5 py-2.5 bg-white rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isRecording ? (
            <button
              onClick={startRecording}
              disabled={isAnalyzing}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-black text-xs shadow-lg shadow-red-500/20 flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50"
            >
              <Mic className="w-4 h-4" />
              <span>Start Voice Scan</span>
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="px-5 py-3 rounded-2xl bg-slate-900 text-white font-black text-xs shadow-lg flex items-center gap-2 transition-transform active:scale-95 animate-pulse"
            >
              <MicOff className="w-4 h-4 text-red-400" />
              <span>Stop & Analyze Voice</span>
            </button>
          )}

          {!isRecording && (
            <label className="cursor-pointer px-4 py-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-black text-xs flex items-center gap-1.5 border border-slate-300 transition-colors shadow-xs">
              <Upload className="w-4 h-4 text-red-600" />
              <span>Upload Audio (.wav)</span>
              <input
                type="file"
                accept=".wav,.flac,.ogg,audio/*"
                disabled={isAnalyzing}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onVoiceComplete) {
                    onVoiceComplete(
                      transcript.trim() || "Voice acoustic scan submitted.",
                      { averageVolume: 0.5, volumeVariance: 0.1, speechRateWpm: 120, pauseCount: 1 },
                      file
                    );
                  }
                }}
              />
            </label>
          )}
        </div>
      </div>
    </div>
  );
}

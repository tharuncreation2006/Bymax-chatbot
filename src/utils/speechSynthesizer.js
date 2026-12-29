class BaymaxSpeechSynthesizer {
  constructor() {
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.isMuted = false;
    this.voice = null;
    this.initVoice();
  }

  initVoice() {
    if (!this.synth) return;

    const updateVoices = () => {
      const voices = this.synth.getVoices();
      const preferred = voices.find(v => 
        (v.name.includes("Google") && v.lang.startsWith("en")) ||
        (v.name.includes("Natural") && v.lang.startsWith("en")) ||
        (v.name.includes("Samantha") && v.lang.startsWith("en")) ||
        v.lang === "en-US"
      );
      this.voice = preferred || voices[0] || null;
    };

    updateVoices();
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = updateVoices;
    }
  }

  speak(text, emotionId = "neutral", onEnd = null) {
    if (!this.synth || this.isMuted || !text) {
      if (onEnd) onEnd();
      return;
    }

    this.stop();

    const cleanText = text
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .replace(/[*_~`#]/g, '')
      .trim();

    if (!cleanText) {
      if (onEnd) onEnd();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Emotion-specific voice pitch & speed reactions!
    switch (emotionId.toLowerCase()) {
      case "joy":
        utterance.rate = 0.95;
        utterance.pitch = 1.15; // Cheerful uplifting pitch
        break;
      case "sadness":
        utterance.rate = 0.80; // Soft slow empathetic pace
        utterance.pitch = 0.85;
        break;
      case "anxiety":
        utterance.rate = 0.85;
        utterance.pitch = 1.05;
        break;
      case "anger":
        utterance.rate = 0.88;
        utterance.pitch = 0.90; // Steady calming pitch
        break;
      case "fatigue":
        utterance.rate = 0.78;
        utterance.pitch = 0.80; // Soothing lullaby pitch
        break;
      default:
        utterance.rate = 0.88;
        utterance.pitch = 0.95;
        break;
    }

    utterance.volume = 1.0;

    if (this.voice) {
      utterance.voice = this.voice;
    }

    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }

    this.synth.speak(utterance);
  }

  stop() {
    if (this.synth && this.synth.speaking) {
      this.synth.cancel();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stop();
    }
    return this.isMuted;
  }
}

export const baymaxTTS = new BaymaxSpeechSynthesizer();

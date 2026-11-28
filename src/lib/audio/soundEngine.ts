import { Howl } from 'howler';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private voiceEnabled = true;
  private bgLoopTimer: number | null = null;
  private howlCache = new Map<string, Howl>();

  setPreferences(prefs: { soundEnabled?: boolean; musicEnabled?: boolean; voiceEnabled?: boolean }) {
    if (typeof prefs.soundEnabled === 'boolean') this.soundEnabled = prefs.soundEnabled;
    if (typeof prefs.voiceEnabled === 'boolean') this.voiceEnabled = prefs.voiceEnabled;
    if (typeof prefs.musicEnabled === 'boolean') {
      this.musicEnabled = prefs.musicEnabled;
      if (!this.musicEnabled) {
        this.stopMusic();
      }
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, duration = 0.16, type: OscillatorType = 'sine', volume = 0.18) {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPop() {
    this.playTone(540, 0.09, 'sine', 0.14);
    setTimeout(() => this.playTone(720, 0.08, 'sine', 0.1), 40);
  }

  playEncourage() {
    this.playTone(392, 0.14, 'triangle', 0.12);
    setTimeout(() => this.playTone(440, 0.16, 'triangle', 0.1), 110);
  }

  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.22, 'triangle', 0.16), idx * 90);
    });
  }

  playNote(freq: number) {
    this.playTone(freq, 0.42, 'triangle', 0.22);
  }

  playDrum() {
    if (!this.soundEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playAudioUrl(url: string) {
    if (!this.soundEnabled || !url) return;
    let howl = this.howlCache.get(url);
    if (!howl) {
      howl = new Howl({ src: [url], volume: 0.7 });
      this.howlCache.set(url, howl);
    }
    howl.play();
  }

  startGentleMusic() {
    if (!this.musicEnabled || this.bgLoopTimer !== null) return;
    const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33];
    let step = 0;
    this.bgLoopTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.soundEnabled) return;
      const freq = melody[step % melody.length];
      this.playTone(freq, 0.35, 'sine', 0.035);
      step += 1;
    }, 950);
  }

  stopMusic() {
    if (this.bgLoopTimer !== null) {
      window.clearInterval(this.bgLoopTimer);
      this.bgLoopTimer = null;
    }
  }

  speak(text: string) {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'id-ID';
      utterance.rate = 0.94;
      utterance.pitch = 1.12;
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) utterance.voice = idVoice;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Gracefully ignore speech errors in headless environments
    }
  }

  speakCeriGreeting() {
    this.speak('Halo teman-teman! Yuk, kita belajar sambil bermain!');
  }
}

export const soundEngine = new SoundEngine();

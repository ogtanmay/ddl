import { GameSettings, Weather } from '../types';

type AmbientProfile = 'village' | 'home' | 'farm' | 'market' | 'river' | 'forest' | 'palace' | 'temple';

// Raga scale frequencies (Hz) around Sa = C4 (261.63 Hz)
const RAGA_BHUPALI = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]; // Morning/Peaceful
const RAGA_YAMAN = [261.63, 293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 523.25]; // Sunset/Palace
const RAGA_DESH = [261.63, 293.66, 349.23, 392.0, 493.88, 523.25]; // Monsoon/River

class AudioEngineImpl {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private melodyTimer: number | null = null;
  private ambienceTimer: number | null = null;

  private settings: GameSettings = {
    musicVolume: 0.45,
    sfxVolume: 0.65,
    muted: false,
    mobileControlsMode: 'auto',
    textSpeed: 'normal',
  };
  private currentProfile: AmbientProfile = 'village';
  private currentWeather: Weather = 'Sunny';
  private isNight = false;
  private initialized = false;
  private lastFootstepAt = 0;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
      this.startTanpuraAndAmbience();
      this.initialized = true;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  setEnvironment(profile: AmbientProfile, weather: Weather, isNight: boolean): void {
    this.currentProfile = profile;
    this.currentWeather = weather;
    this.isNight = isNight;
    this.updateAmbienceFilter();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const mVol = this.settings.muted ? 0 : this.settings.musicVolume * 0.25;
    const sVol = this.settings.muted ? 0 : this.settings.sfxVolume * 0.45;
    this.musicGain.gain.setTargetAtTime(mVol, now, 0.1);
    this.sfxGain.gain.setTargetAtTime(sVol, now, 0.05);
  }

  private startTanpuraAndAmbience(): void {
    if (!this.ctx || !this.musicGain || !this.sfxGain || this.initialized) return;

    // Gentle Tanpura Drone (Sa 130.8Hz + Pa 196Hz)
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 340;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.16;
    droneFilter.connect(droneGain);
    droneGain.connect(this.musicGain);

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'triangle';
    this.droneOsc1.frequency.value = 130.81;
    this.droneOsc1.connect(droneFilter);
    this.droneOsc1.start();

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'sine';
    this.droneOsc2.frequency.value = 196.0;
    this.droneOsc2.connect(droneFilter);
    this.droneOsc2.start();

    // Filtered Noise Layer for Wind / River / Rain
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;

    this.noiseFilter = this.ctx.createBiquadFilter();
    this.noiseFilter.type = 'bandpass';
    this.noiseFilter.frequency.value = 500;
    this.noiseFilter.Q.value = 0.7;

    this.noiseGain = this.ctx.createGain();
    this.noiseGain.gain.value = 0.03;

    this.noiseSource.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.musicGain);
    this.noiseSource.start();
    this.updateAmbienceFilter();

    // Gentle Bansuri Flute Phrase Loop
    this.melodyTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted) return;
      if (Math.random() < 0.72) {
        this.playBansuriNote();
      }
      if (Math.random() < 0.35 && this.currentProfile === 'market') {
        this.playTablaTap();
      }
    }, 1800);

    // Ambient Birds / Temple Bell / Market Murmur Loop
    this.ambienceTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted) return;
      if (this.currentWeather !== 'Rain' && !this.isNight && (this.currentProfile === 'village' || this.currentProfile === 'forest' || this.currentProfile === 'farm')) {
        if (Math.random() < 0.55) this.playBirdChirp();
      } else if (this.currentProfile === 'temple' && Math.random() < 0.35) {
        this.playTempleBell(0.08);
      }
    }, 3200);
  }

  private updateAmbienceFilter(): void {
    if (!this.ctx || !this.noiseFilter || !this.noiseGain) return;
    const now = this.ctx.currentTime;
    if (this.currentWeather === 'Rain') {
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.setTargetAtTime(1100, now, 0.4);
      this.noiseGain.gain.setTargetAtTime(this.currentProfile === 'home' ? 0.04 : 0.14, now, 0.4);
    } else if (this.currentProfile === 'river') {
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.setTargetAtTime(620, now, 0.4);
      this.noiseGain.gain.setTargetAtTime(0.11, now, 0.4);
    } else if (this.currentProfile === 'forest' || this.currentProfile === 'palace') {
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.setTargetAtTime(420, now, 0.4);
      this.noiseGain.gain.setTargetAtTime(0.05, now, 0.4);
    } else {
      this.noiseFilter.type = 'lowpass';
      this.noiseFilter.frequency.setTargetAtTime(320, now, 0.4);
      this.noiseGain.gain.setTargetAtTime(0.02, now, 0.4);
    }
  }

  private playBansuriNote(): void {
    if (!this.ctx || !this.musicGain) return;
    const scale =
      this.currentWeather === 'Rain' || this.currentProfile === 'river'
        ? RAGA_DESH
        : this.isNight || this.currentProfile === 'palace'
          ? RAGA_YAMAN
          : RAGA_BHUPALI;

    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.55);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 1.6);
  }

  private playTablaTap(): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playBirdChirp(): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 1800 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playTempleBell(volume = 0.14): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [523.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(volume / (idx + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 1.9);
    });
  }

  playFootstep(running = false): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const nowMs = performance.now();
    const interval = running ? 230 : 350;
    if (nowMs - this.lastFootstepAt < interval) return;
    this.lastFootstepAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(running ? 115 : 95, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.05);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playClick(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.05);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playSizzle(): void {
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.25, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.14;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  playChime(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.5);
    });
  }

  destroy(): void {
    if (this.melodyTimer) clearInterval(this.melodyTimer);
    if (this.ambienceTimer) clearInterval(this.ambienceTimer);
  }
}

export const AudioEngine = new AudioEngineImpl();

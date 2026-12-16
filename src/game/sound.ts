// Procedural Web Audio API sound effects, dynamic stage background music, crowd reactions & haptics
import type { StageId } from './fighters';

export type MusicTrack = 'none' | 'menu' | 'combat' | 'victory';

interface StageMusicProfile {
  stepMs: number;
  bassRoots: [number, number, number, number];
  motif: number[];
  leadWave: OscillatorType;
  bassCutoff: number;
}

const STAGE_MUSIC_PROFILES: Record<StageId, StageMusicProfile> = {
  temple: {
    stepMs: 122,
    bassRoots: [73.42, 73.42, 65.41, 82.41],
    motif: [293.66, 0, 329.63, 440, 493.88, 0, 587.33, 493.88, 440, 0, 392, 329.63, 293.66, 0, 261.63, 329.63],
    leadWave: 'triangle',
    bassCutoff: 520,
  },
  rooftop: {
    stepMs: 112,
    bassRoots: [82.41, 82.41, 73.42, 98.0],
    motif: [329.63, 0, 392, 440, 493.88, 0, 659.25, 493.88, 440, 0, 392, 369.99, 329.63, 0, 392, 440],
    leadWave: 'square',
    bassCutoff: 680,
  },
  arena: {
    stepMs: 110,
    bassRoots: [98.0, 98.0, 87.31, 110.0],
    motif: [392, 392, 0, 466.16, 523.25, 0, 587.33, 698.46, 587.33, 0, 523.25, 466.16, 392, 0, 440, 466.16],
    leadWave: 'sawtooth',
    bassCutoff: 740,
  },
  desert: {
    stepMs: 120,
    bassRoots: [73.42, 77.78, 73.42, 65.41],
    motif: [293.66, 311.13, 0, 392, 440, 466.16, 0, 440, 392, 0, 349.23, 311.13, 293.66, 0, 277.18, 293.66],
    leadWave: 'sawtooth',
    bassCutoff: 580,
  },
  forest: {
    stepMs: 116,
    bassRoots: [65.41, 73.42, 82.41, 73.42],
    motif: [261.63, 0, 329.63, 392, 523.25, 0, 493.88, 392, 329.63, 0, 293.66, 329.63, 392, 0, 440, 392],
    leadWave: 'triangle',
    bassCutoff: 490,
  },
  industrial: {
    stepMs: 108,
    bassRoots: [61.74, 61.74, 65.41, 55.0],
    motif: [246.94, 0, 246.94, 293.66, 329.63, 0, 369.99, 329.63, 293.66, 0, 277.18, 246.94, 220, 0, 246.94, 277.18],
    leadWave: 'sawtooth',
    bassCutoff: 820,
  },
  neoncity: {
    stepMs: 106,
    bassRoots: [87.31, 87.31, 77.78, 103.83],
    motif: [349.23, 523.25, 698.46, 0, 622.25, 523.25, 466.16, 0, 349.23, 466.16, 523.25, 0, 622.25, 523.25, 466.16, 392],
    leadWave: 'square',
    bassCutoff: 760,
  },
  dojo: {
    stepMs: 118,
    bassRoots: [73.42, 82.41, 98.0, 82.41],
    motif: [293.66, 0, 349.23, 440, 523.25, 0, 440, 392, 349.23, 0, 329.63, 293.66, 220, 0, 293.66, 349.23],
    leadWave: 'triangle',
    bassCutoff: 540,
  },
  cricketground: {
    stepMs: 108,
    bassRoots: [87.31, 98.0, 110.0, 98.0],
    motif: [349.23, 440, 0, 523.25, 587.33, 0, 698.46, 587.33, 523.25, 0, 440, 392, 349.23, 0, 440, 523.25],
    leadWave: 'sawtooth',
    bassCutoff: 700,
  },
  stadium: {
    stepMs: 104,
    bassRoots: [98.0, 110.0, 130.81, 110.0],
    motif: [392, 493.88, 587.33, 0, 783.99, 659.25, 587.33, 0, 493.88, 587.33, 659.25, 0, 783.99, 659.25, 587.33, 493.88],
    leadWave: 'square',
    bassCutoff: 780,
  },
  mountain: {
    stepMs: 118,
    bassRoots: [65.41, 73.42, 65.41, 82.41],
    motif: [261.63, 329.63, 392, 0, 523.25, 493.88, 392, 0, 329.63, 293.66, 261.63, 0, 329.63, 392, 440, 392],
    leadWave: 'triangle',
    bassCutoff: 560,
  },
  snow: {
    stepMs: 114,
    bassRoots: [77.78, 87.31, 98.0, 87.31],
    motif: [311.13, 0, 466.16, 587.33, 698.46, 0, 622.25, 466.16, 392, 0, 466.16, 523.25, 392, 0, 311.13, 392],
    leadWave: 'triangle',
    bassCutoff: 620,
  },
  underground: {
    stepMs: 106,
    bassRoots: [55.0, 55.0, 61.74, 49.0],
    motif: [220, 0, 261.63, 220, 293.66, 0, 329.63, 293.66, 261.63, 0, 220, 196, 220, 0, 246.94, 261.63],
    leadWave: 'sawtooth',
    bassCutoff: 840,
  },
  futuristic: {
    stepMs: 102,
    bassRoots: [92.5, 92.5, 110.0, 82.41],
    motif: [369.99, 554.37, 739.99, 0, 659.25, 554.37, 493.88, 0, 369.99, 493.88, 554.37, 0, 739.99, 659.25, 554.37, 440],
    leadWave: 'square',
    bassCutoff: 880,
  },
};

class ArcadeSoundEngine {
  private ctx: AudioContext | null = null;
  private masterComp: DynamicsCompressorNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private sfxVolume = 0.85;
  private musicVolume = 0.52;
  private vibrationEnabled = true;

  private activeTrack: MusicTrack = 'none';
  private activeStageId: StageId = 'temple';
  private combatIntense = false;
  private musicTimerId: number | null = null;
  private musicStep = 0;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (!this.muted) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (!this.ctx) return null;

    if (!this.masterComp) {
      this.masterComp = this.ctx.createDynamicsCompressor();
      this.masterComp.threshold.value = -10;
      this.masterComp.knee.value = 18;
      this.masterComp.ratio.value = 6;
      this.masterComp.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterComp);

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.masterComp);
      this.syncGains();
    }

    if (this.ctx.state === 'suspended' && !this.muted && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }

    if (!this.noiseBuffer) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 0.5);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
  }

  private syncGains() {
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.muted ? 0 : this.musicVolume * 0.42, now, 0.05);
  }

  public unlock() {
    const ctx = this.ensureContext();
    if (ctx && this.activeTrack !== 'none' && this.musicTimerId === null) {
      this.startMusicSequencer();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncGains();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.syncGains();
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.syncGains();
  }

  public setVibrationEnabled(enabled: boolean) {
    this.vibrationEnabled = enabled;
  }

  public triggerHaptic(pattern: number | number[]) {
    if (!this.vibrationEnabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }

  public setCombatIntensity(intense: boolean) {
    this.combatIntense = intense;
  }

  public setMusicTrack(track: MusicTrack, stageId?: StageId) {
    const stageChanged = stageId !== undefined && stageId !== this.activeStageId;
    if (stageId) {
      this.activeStageId = stageId;
    }
    if (track !== 'combat') {
      this.combatIntense = false;
    }
    if (this.activeTrack === track && !stageChanged) return;
    this.activeTrack = track;
    this.musicStep = 0;
    this.stopMusicSequencer();
    if (track !== 'none' && this.ctx) {
      this.startMusicSequencer();
    }
  }

  private stopMusicSequencer() {
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private startMusicSequencer() {
    this.stopMusicSequencer();
    if (typeof window === 'undefined' || this.activeTrack === 'none') return;

    const stageProf = STAGE_MUSIC_PROFILES[this.activeStageId] || STAGE_MUSIC_PROFILES.temple;
    const stepMs =
      this.activeTrack === 'combat'
        ? stageProf.stepMs
        : this.activeTrack === 'menu'
          ? 165
          : 220;

    this.musicTimerId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      if (this.musicVolume <= 0.01) return;

      const step = this.musicStep++;
      if (this.activeTrack === 'combat') {
        this.tickCombatMusic(step, stageProf);
      } else if (this.activeTrack === 'menu') {
        this.tickMenuMusic(step);
      } else if (this.activeTrack === 'victory') {
        this.tickVictoryMusic(step);
      }
    }, stepMs);
  }

  private tickMenuMusic(step: number) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const s = step % 16;

    if (s === 0 || s === 6 || s === 10) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.24);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    if (s === 0 || s === 8) {
      const root = s === 0 ? 110 : 98;
      [root, root * 1.189, root * 1.498].forEach((freq) => {
        const osc = this.ctx!.createOscillator();
        const filter = this.ctx!.createBiquadFilter();
        const gain = this.ctx!.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain!);
        osc.start(now);
        osc.stop(now + 1.28);
      });
    }

    const scale = [220, 261.63, 293.66, 329.63, 392, 440];
    if (s % 2 === 0) {
      const note = scale[(step * 3) % scale.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }
  }

  private tickCombatMusic(step: number, prof: StageMusicProfile) {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;

    if (s % 4 === 0 || s === 14) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(140, now);
      kick.frequency.exponentialRampToValueAtTime(40, now + 0.1);
      kGain.gain.setValueAtTime(0.42, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      kick.connect(kGain);
      kGain.connect(this.musicGain);
      kick.start(now);
      kick.stop(now + 0.13);
    }

    if (s === 4 || s === 12 || s % 2 === 1) {
      const isSnare = s === 4 || s === 12;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = isSnare ? 'bandpass' : 'highpass';
      filter.frequency.setValueAtTime(isSnare ? 1900 : 6500, now);
      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(isSnare ? 0.17 : 0.055, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + (isSnare ? 0.11 : 0.04));
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.musicGain);
      noise.start(now);
      noise.stop(now + 0.12);
    }

    const root = prof.bassRoots[bar];
    const bassFreq = s % 4 === 2 ? root * 2 : root;
    const bass = this.ctx.createOscillator();
    const bFilter = this.ctx.createBiquadFilter();
    const bGain = this.ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(bassFreq, now);
    bFilter.type = 'lowpass';
    bFilter.frequency.setValueAtTime(prof.bassCutoff, now);
    bFilter.frequency.exponentialRampToValueAtTime(180, now + 0.09);
    bGain.gain.setValueAtTime(0.18, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    bass.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(this.musicGain);
    bass.start(now);
    bass.stop(now + 0.11);

    const leadFreq = prof.motif[s];
    if (leadFreq > 0) {
      const lead = this.ctx.createOscillator();
      const lGain = this.ctx.createGain();
      lead.type = prof.leadWave;
      lead.frequency.setValueAtTime(leadFreq, now);
      lGain.gain.setValueAtTime(prof.leadWave === 'triangle' ? 0.08 : 0.055, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      lead.connect(lGain);
      lGain.connect(this.musicGain);
      lead.start(now);
      lead.stop(now + 0.11);
    }

    // Dynamic climax intensity layer when Rage is ready or fighter HP is critical
    if (this.combatIntense) {
      if (s % 2 === 0) {
        const shimmerFreq = (leadFreq > 0 ? leadFreq : root * 4) * (s % 4 === 0 ? 1.5 : 2.0);
        const shim = this.ctx.createOscillator();
        const sGain = this.ctx.createGain();
        shim.type = 'triangle';
        shim.frequency.setValueAtTime(Math.min(1400, shimmerFreq), now);
        sGain.gain.setValueAtTime(0.045, now);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
        shim.connect(sGain);
        sGain.connect(this.musicGain);
        shim.start(now);
        shim.stop(now + 0.095);
      }
      if (s % 2 === 1) {
        const hat = this.ctx.createBufferSource();
        hat.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(8200, now);
        const hGain = this.ctx.createGain();
        hGain.gain.setValueAtTime(0.045, now);
        hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        hat.connect(hp);
        hp.connect(hGain);
        hGain.connect(this.musicGain);
        hat.start(now);
        hat.stop(now + 0.04);
      }
    }
  }

  private tickVictoryMusic(step: number) {
    if (!this.ctx || !this.musicGain) return;
    if (step % 8 !== 0) return;
    const now = this.ctx.currentTime;
    const chord = step % 16 === 0 ? [261.63, 329.63, 392] : [293.66, 369.99, 440];
    chord.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain);
      gain.connect(this.musicGain!);
      osc.start(now);
      osc.stop(now + 1.45);
    });
  }

  public playMenuMove() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMenuConfirm() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 2 ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.04;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playWhoosh(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(heavy ? 540 : 1050, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 160 : 340, now + (heavy ? 0.2 : 0.11));
    filter.Q.value = 1.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.18 : 0.11, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.21 : 0.12));

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.24);
  }

  public playHit(weight: 'light' | 'heavy' | 'launcher' | 'electric', isCounter = false) {
    this.triggerHaptic(
      weight === 'electric' ? [28, 18, 42] : weight === 'launcher' ? 32 : weight === 'heavy' ? 20 : 10,
    );

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = weight === 'electric' ? 'sawtooth' : 'sine';
    const startFreq =
      weight === 'light' ? 200 : weight === 'heavy' ? 155 : weight === 'launcher' ? 235 : 310;
    const endFreq = weight === 'light' ? 48 : 30;
    const dur = weight === 'light' ? 0.13 : weight === 'heavy' ? 0.26 : 0.34;

    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);

    oscGain.gain.setValueAtTime(weight === 'light' ? 0.3 : 0.46, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(
      weight === 'electric' ? 4400 : weight === 'heavy' ? 2700 : 1950,
      now,
    );
    filter.frequency.exponentialRampToValueAtTime(190, now + 0.13);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(weight === 'light' ? 0.24 : 0.4, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (weight === 'light' ? 0.1 : 0.18));

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now);
    noise.stop(now + 0.22);

    if (weight === 'electric' || weight === 'launcher' || isCounter) {
      const zing = ctx.createOscillator();
      const zGain = ctx.createGain();
      zing.type = weight === 'electric' ? 'square' : 'triangle';
      zing.frequency.setValueAtTime(
        weight === 'electric' ? 980 : isCounter ? 760 : 620,
        now,
      );
      zing.frequency.exponentialRampToValueAtTime(135, now + 0.24);
      zGain.gain.setValueAtTime(0.12, now);
      zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      zing.connect(zGain);
      zGain.connect(this.sfxGain);
      zing.start(now);
      zing.stop(now + 0.26);
    }

    // Deep martial arts body thump layered beneath the primary impact
    const bodyThump = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyThump.type = 'sine';
    bodyThump.frequency.setValueAtTime(weight === 'light' ? 98 : 88, now);
    bodyThump.frequency.exponentialRampToValueAtTime(32, now + (weight === 'light' ? 0.09 : 0.16));
    bodyGain.gain.setValueAtTime(weight === 'light' ? 0.22 : 0.36, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + (weight === 'light' ? 0.1 : 0.17));
    bodyThump.connect(bodyGain);
    bodyGain.connect(this.sfxGain);
    bodyThump.start(now);
    bodyThump.stop(now + 0.19);

    // Crisp transient snap for tactile leather/glove impact
    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(weight === 'light' ? 980 : 1380, now);
    snap.frequency.exponentialRampToValueAtTime(210, now + 0.034);
    snapGain.gain.setValueAtTime(weight === 'light' ? 0.14 : 0.22, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    snap.connect(snapGain);
    snapGain.connect(this.sfxGain);
    snap.start(now);
    snap.stop(now + 0.042);
  }

  public playThrowSlam() {
    this.triggerHaptic([30, 20, 50]);
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.38);
    sGain.gain.setValueAtTime(0.55, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.44);

    const thud = ctx.createBufferSource();
    thud.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    const tGain = ctx.createGain();
    tGain.gain.setValueAtTime(0.36, now);
    tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    thud.connect(filter);
    filter.connect(tGain);
    tGain.connect(this.sfxGain);
    thud.start(now);
    thud.stop(now + 0.27);
  }

  public playCrowdCheer(intensity: 'medium' | 'roar' = 'medium') {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const dur = intensity === 'roar' ? 0.56 : 0.38;

    [intensity === 'roar' ? 760 : 950, intensity === 'roar' ? 1480 : 1620].forEach((centerFreq, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(centerFreq, now);
      bp.Q.value = idx === 0 ? 1.0 : 1.6;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(
        (intensity === 'roar' ? 0.2 : 0.12) * (idx === 0 ? 1 : 0.65),
        now + 0.14,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.sfxGain!);
      src.start(now);
      src.stop(now + dur + 0.02);
    });
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [659.25, 987.77, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playPurchase() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBlock() {
    this.triggerHaptic(8);
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(410, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.085);
    osc2.frequency.setValueAtTime(820, now);
    osc2.frequency.exponentialRampToValueAtTime(280, now + 0.06);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.1);
    osc2.stop(now + 0.1);
  }

  public playCounterParry() {
    this.triggerHaptic([16, 12, 30]);
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    [880, 1318.5, 1760].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.025;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.18);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playFinisherHit() {
    this.triggerHaptic([35, 20, 65]);
    this.playCrowdCheer('roar');
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(220, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.58);
    sGain.gain.setValueAtTime(0.48, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    sub.connect(sGain);
    sGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 0.62);

    const chestBoom = ctx.createOscillator();
    const chestGain = ctx.createGain();
    chestBoom.type = 'sine';
    chestBoom.frequency.setValueAtTime(115, now);
    chestBoom.frequency.exponentialRampToValueAtTime(24, now + 0.44);
    chestGain.gain.setValueAtTime(0.55, now);
    chestGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    chestBoom.connect(chestGain);
    chestGain.connect(this.sfxGain);
    chestBoom.start(now);
    chestBoom.stop(now + 0.48);

    const crack = ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2750, now);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.48, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    crack.connect(filter);
    filter.connect(cGain);
    cGain.connect(this.sfxGain);
    crack.start(now);
    crack.stop(now + 0.36);

    [440, 659.25, 880].forEach((freq, idx) => {
      const ring = ctx.createOscillator();
      const rGain = ctx.createGain();
      ring.type = 'triangle';
      const t = now + idx * 0.018;
      ring.frequency.setValueAtTime(freq, t);
      ring.frequency.exponentialRampToValueAtTime(freq * 0.62, t + 0.32);
      rGain.gain.setValueAtTime(0.11, t);
      rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      ring.connect(rGain);
      rGain.connect(this.sfxGain!);
      ring.start(t);
      ring.stop(t + 0.36);
    });
  }

  public playSidestep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.075);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  public playLand() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playRoundStart() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sawtooth';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playKO() {
    this.triggerHaptic([45, 30, 80]);
    this.playCrowdCheer('roar');
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.85);
    gain.gain.setValueAtTime(0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.95);

    const crash = ctx.createBufferSource();
    crash.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(160, now + 0.45);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.32, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    crash.connect(filter);
    filter.connect(cGain);
    cGain.connect(this.sfxGain);
    crash.start(now);
    crash.stop(now + 0.5);

    [220, 277.18, 329.63, 440].forEach((freq) => {
      const brass = ctx.createOscillator();
      const bGain = ctx.createGain();
      brass.type = 'sawtooth';
      brass.frequency.setValueAtTime(freq, now + 0.05);
      bGain.gain.setValueAtTime(0.06, now + 0.05);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      brass.connect(bGain);
      bGain.connect(this.sfxGain!);
      brass.start(now + 0.05);
      brass.stop(now + 0.76);
    });
  }

  public playVictory() {
    this.playCrowdCheer('roar');
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    const now = ctx.currentTime;
    const melody = [392.0, 493.88, 587.33, 783.99, 987.77];
    melody.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === melody.length - 1 ? 'sawtooth' : 'triangle';
      const t = now + i * 0.1;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }
}

export const soundEngine = new ArcadeSoundEngine();

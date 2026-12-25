import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { BoleroMusicEngine } from './boleroMusic';
import type { TrackId } from './types';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_circuit.mp3',
  hop: 'assets/audio/sfx_hop.wav',
  drift_spark: 'assets/audio/sfx_drift_spark.wav',
  boost: 'assets/audio/sfx_boost.wav',
  item_pickup: 'assets/audio/sfx_item_pickup.wav',
  acorn_toss: 'assets/audio/sfx_acorn_toss.wav',
  hit: 'assets/audio/sfx_hit.wav',
  shield: 'assets/audio/sfx_shield.wav',
  mud: 'assets/audio/sfx_mud.wav',
  beep: 'assets/audio/sfx_beep.wav',
  go: 'assets/audio/sfx_go.wav',
  lap: 'assets/audio/sfx_lap.wav',
  finish: 'assets/audio/sfx_finish.wav',
  click: 'assets/audio/sfx_click.wav',
  lightning: 'assets/audio/sfx_lightning.wav',
};

export class RaceAudio {
  public readonly manager: AudioManager;
  private readonly bolero = new BoleroMusicEngine();
  private readonly isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
  private loaded = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private driftOsc: OscillatorNode | null = null;
  private driftGain: GainNode | null = null;
  private bgmStarted = false;
  private activeBoleroTrackId: TrackId | null = null;
  private fileBgmEl: HTMLAudioElement | null = null;
  private fileSfxLastPlay = new Map<string, number>();

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'turbo_circuito_animal_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    if (this.isFileProtocol) {
      // Avoid fetch() CORS errors on file://; HTMLAudioElement handles local playback
      return;
    }
    try {
      await this.manager.load(AUDIO_TRACKS);
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  public unlockAndStartBgm(): void {
    try {
      this.manager.unlock();
      this.ensureEngineSynth();
      if (this.activeBoleroTrackId) {
        const ctx = this.manager.context;
        const bgmBus = this.manager.bgmGain;
        if (ctx && bgmBus && !this.bolero.isPlaying()) {
          this.bolero.start(this.activeBoleroTrackId, ctx, bgmBus);
        }
        return;
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        if (this.isFileProtocol) {
          this.startFileBgm();
        } else {
          this.manager.playBgm('bgm', { loop: true, volume: 0.9, fadeMs: 350 });
        }
      }
    } catch {
      // Ignore audio errors when autoplay is restricted
    }
  }

  public playTrackBolero(trackId: TrackId): void {
    this.activeBoleroTrackId = trackId;
    try {
      this.manager.unlock();
      this.ensureEngineSynth();
      // Pause menu BGM so the track's unique original bolero takes center stage
      this.bgmStarted = false;
      this.manager.stopBgm();
      if (this.fileBgmEl) {
        this.fileBgmEl.pause();
      }
      const ctx = this.manager.context;
      const bgmBus = this.manager.bgmGain;
      if (ctx && bgmBus) {
        this.bolero.start(trackId, ctx, bgmBus);
      }
    } catch {
      // Ignore WebAudio errors in headless environments
    }
  }

  public stopTrackBolero(resumeMenuBgm = true): void {
    this.activeBoleroTrackId = null;
    this.bolero.stop();
    if (resumeMenuBgm) {
      this.unlockAndStartBgm();
    }
  }

  public getActiveBoleroTrackId(): TrackId | null {
    return this.activeBoleroTrackId;
  }

  private startFileBgm(): void {
    try {
      if (!this.fileBgmEl) {
        const el = new Audio(AUDIO_TRACKS.bgm);
        el.loop = true;
        el.volume = 0.31;
        el.muted = this.manager.isMuted();
        this.fileBgmEl = el;
      }
      this.fileBgmEl.muted = this.manager.isMuted();
      void this.fileBgmEl.play().catch(() => {});
    } catch {
      // Ignore
    }
  }

  private ensureEngineSynth(): void {
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus || this.engineOsc) return;

    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.value = 0.0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxBus);
      osc.start();
      this.engineOsc = osc;
      this.engineGain = gain;

      const dOsc = ctx.createOscillator();
      const dFilter = ctx.createBiquadFilter();
      const dGain = ctx.createGain();
      dOsc.type = 'triangle';
      dOsc.frequency.value = 540;
      dFilter.type = 'bandpass';
      dFilter.frequency.value = 900;
      dGain.gain.value = 0.0;
      dOsc.connect(dFilter);
      dFilter.connect(dGain);
      dGain.connect(sfxBus);
      dOsc.start();
      this.driftOsc = dOsc;
      this.driftGain = dGain;
    } catch {
      // Ignore WebAudio node creation errors
    }
  }

  public updateEngine(speedNorm: number, drifting: boolean, active: boolean, shrunk = false): void {
    const ctx = this.manager.context;
    if (!ctx || !this.engineOsc || !this.engineGain || !this.driftOsc || !this.driftGain) return;

    const now = ctx.currentTime;
    if (!active || this.manager.isMuted()) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.driftGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }

    const clamped = Math.max(0, Math.min(1.4, speedNorm));
    const pitchMult = shrunk ? 1.54 : 1.0;
    const targetFreq = (64 + clamped * 118) * pitchMult;
    const targetVol = 0.035 + clamped * 0.04;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);

    if (drifting && clamped > 0.35) {
      this.driftOsc.frequency.setTargetAtTime((520 + clamped * 240) * (shrunk ? 1.3 : 1.0), now, 0.05);
      this.driftGain.gain.setTargetAtTime(0.032, now, 0.04);
    } else {
      this.driftGain.gain.setTargetAtTime(0, now, 0.04);
    }
  }

  public updateCountdownRev(revving: boolean, active: boolean): void {
    const ctx = this.manager.context;
    if (!ctx || !this.engineOsc || !this.engineGain || !this.driftGain) return;
    const now = ctx.currentTime;
    if (!active || this.manager.isMuted()) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.05);
      this.driftGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }
    const targetFreq = revving ? 148 : 76;
    const targetVol = revving ? 0.072 : 0.036;
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.07);
    this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
    this.driftGain.gain.setTargetAtTime(0, now, 0.04);
  }

  public playRaceStartFanfare(): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;

      // 1. Racing grid engine revving swell (dual detuned sawtooth through warm lowpass)
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = 'lowpass';
      revFilter.frequency.setValueAtTime(240, now);
      revFilter.frequency.exponentialRampToValueAtTime(980, now + 0.34);
      revFilter.frequency.exponentialRampToValueAtTime(360, now + 0.78);

      const revGain = ctx.createGain();
      revGain.gain.setValueAtTime(0.001, now);
      revGain.gain.linearRampToValueAtTime(0.16, now + 0.14);
      revGain.gain.linearRampToValueAtTime(0.11, now + 0.45);
      revGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      revFilter.connect(revGain);
      revGain.connect(sfxBus);

      for (const detune of [-10, 10]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.detune.value = detune;
        osc.frequency.setValueAtTime(58, now);
        osc.frequency.exponentialRampToValueAtTime(142, now + 0.32);
        osc.frequency.exponentialRampToValueAtTime(84, now + 0.78);
        osc.connect(revFilter);
        osc.start(now);
        osc.stop(now + 0.88);
      }

      // 2. Quick retro-arcade start-grid fanfare flourish (C4 -> E4 -> G4)
      const notes = [261.63, 329.63, 392.0];
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.21);
      });
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playCountdownBeep(step: 3 | 2 | 1): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    const pitchMap: Record<3 | 2 | 1, number> = { 3: 440, 2: 466.16, 1: 493.88 };
    const rateMap: Record<3 | 2 | 1, number> = { 3: 0.94, 2: 1.0, 1: 1.06 };
    this.playSfx('beep', { volume: 0.42, rate: rateMap[step] });

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      const baseFreq = pitchMap[step];

      // Primary arcade square-wave countdown tone
      const osc1 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain1 = ctx.createGain();
      osc1.type = 'square';
      osc1.frequency.setValueAtTime(baseFreq * 1.03, now);
      osc1.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.035);
      filter.type = 'lowpass';
      filter.frequency.value = 2200;
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.15, now + 0.012);
      gain1.gain.setValueAtTime(0.13, now + 0.16);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc1.connect(filter);
      filter.connect(gain1);
      gain1.connect(sfxBus);
      osc1.start(now);
      osc1.stop(now + 0.36);

      // Warm sub-harmonic punch
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(baseFreq * 0.5, now);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.14, now + 0.012);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc2.connect(gain2);
      gain2.connect(sfxBus);
      osc2.start(now);
      osc2.stop(now + 0.34);
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playRaceGoHorn(): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    this.playSfx('go', { volume: 0.52 });

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;

      // Bright celebratory arcade GO! major chord chime (C5 + E5 + G5 + C6)
      const chord = [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = idx === 0 || idx === 3 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(freq * 0.985, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3400, now);
        filter.frequency.exponentialRampToValueAtTime(1400, now + 0.65);

        const peak = idx === 3 ? 0.09 : 0.11;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.018);
        gain.gain.setValueAtTime(peak * 0.85, now + 0.24);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        osc.start(now);
        osc.stop(now + 0.7);
      });

      // Punchy engine launch burst
      const launchOsc = ctx.createOscillator();
      const launchFilter = ctx.createBiquadFilter();
      const launchGain = ctx.createGain();
      launchOsc.type = 'sawtooth';
      launchOsc.frequency.setValueAtTime(95, now);
      launchOsc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      launchFilter.type = 'lowpass';
      launchFilter.frequency.value = 720;
      launchGain.gain.setValueAtTime(0.001, now);
      launchGain.gain.linearRampToValueAtTime(0.13, now + 0.04);
      launchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      launchOsc.connect(launchFilter);
      launchFilter.connect(launchGain);
      launchGain.connect(sfxBus);
      launchOsc.start(now);
      launchOsc.stop(now + 0.38);
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playLightningStrike(): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    this.playSfx('lightning', { volume: 0.85 });

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      // Electric zap descending sweep
      const zapOsc = ctx.createOscillator();
      const zapGain = ctx.createGain();
      zapOsc.type = 'sawtooth';
      zapOsc.frequency.setValueAtTime(1180, now);
      zapOsc.frequency.exponentialRampToValueAtTime(190, now + 0.38);
      zapGain.gain.setValueAtTime(0.001, now);
      zapGain.gain.linearRampToValueAtTime(0.14, now + 0.015);
      zapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      zapOsc.connect(zapGain);
      zapGain.connect(sfxBus);
      zapOsc.start(now);
      zapOsc.stop(now + 0.44);

      // Sub-bass thunder punch
      const thOsc = ctx.createOscillator();
      const thGain = ctx.createGain();
      thOsc.type = 'triangle';
      thOsc.frequency.setValueAtTime(110, now);
      thOsc.frequency.exponentialRampToValueAtTime(38, now + 0.55);
      thGain.gain.setValueAtTime(0.001, now);
      thGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
      thGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      thOsc.connect(thGain);
      thGain.connect(sfxBus);
      thOsc.start(now);
      thOsc.stop(now + 0.6);
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playGrowBack(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playBoostPad(mega = false): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    this.playSfx('boost', { volume: mega ? 0.85 : 0.72, rate: mega ? 1.24 : 1.12 });

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(mega ? 320 : 260, now);
      osc.frequency.exponentialRampToValueAtTime(mega ? 1280 : 940, now + 0.22);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(mega ? 0.15 : 0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playJumpLaunch(mega = false): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    this.playSfx('hop', { volume: mega ? 0.8 : 0.65, rate: mega ? 1.28 : 1.14 });

    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(mega ? 240 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(mega ? 1120 : 780, now + 0.32);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(mega ? 0.18 : 0.13, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(sfxBus);
      osc.start(now);
      osc.stop(now + 0.38);

      // Shimmering cosmic fifth harmonic for mega jumps
      if (mega) {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(360, now);
        osc2.frequency.exponentialRampToValueAtTime(1680, now + 0.34);
        gain2.gain.setValueAtTime(0.001, now);
        gain2.gain.linearRampToValueAtTime(0.09, now + 0.04);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        osc2.connect(gain2);
        gain2.connect(sfxBus);
        osc2.start(now);
        osc2.stop(now + 0.38);
      }
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playJumpLand(): void {
    if (this.manager.isMuted()) return;
    this.playSfx('hop', { volume: 0.48, rate: 0.72 });
  }

  public playPugBark(): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      // Double snorty SNES-style pug bark ("¡ARF! ¡ARF!")
      for (let b = 0; b < 2; b++) {
        const t = now + b * 0.13;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(b === 0 ? 310 : 350, t);
        osc.frequency.exponentialRampToValueAtTime(145, t + 0.095);
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(720, t);
        filter.Q.value = 2.4;
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playChainSnap(): void {
    if (this.manager.isMuted()) return;
    this.unlockAndStartBgm();
    this.playSfx('hit', { volume: 0.55, rate: 1.45 });
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      // Metallic link snap clink
      const freqs = [1480, 2120, 890];
      freqs.forEach((f, idx) => {
        const t = now + idx * 0.025;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.09);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.11);
      });
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playCoinDrop(): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxBus = this.manager.sfxGain;
    if (!ctx || !sfxBus) return;

    try {
      const now = ctx.currentTime;
      const notes = [987.77, 1318.5, 1174.66];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } catch {
      // Ignore WebAudio synth errors
    }
  }

  public playSfx(key: keyof typeof AUDIO_TRACKS, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    try {
      if (this.isFileProtocol) {
        if (this.manager.isMuted()) return;
        const now = performance.now();
        const prev = this.fileSfxLastPlay.get(key) ?? 0;
        if (now - prev < 45) return;
        this.fileSfxLastPlay.set(key, now);
        const url = AUDIO_TRACKS[key];
        if (!url) return;
        const el = new Audio(url);
        el.volume = Math.max(0, Math.min(1, (opts?.volume ?? 0.65) * 0.65));
        if (opts?.rate && Number.isFinite(opts.rate)) {
          el.playbackRate = Math.max(0.5, Math.min(2, opts.rate));
        }
        void el.play().catch(() => {});
        return;
      }
      this.manager.playSfx(key, opts);
    } catch {
      // Ignore
    }
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (this.fileBgmEl) {
      this.fileBgmEl.muted = muted;
    }
    if (muted) {
      this.updateEngine(0, false, false);
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}

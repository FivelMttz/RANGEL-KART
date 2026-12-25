import type { TrackId } from './types';

interface BoleroChord {
  /** Bass root MIDI note (e.g. 38 = D2) */
  bass: number;
  /** Bass fifth/passing MIDI note for syncopated beat 2.5 & 4 */
  bassAlt: number;
  /** 3-4 chord tones in middle register (MIDI) for nylon rhythm guitar */
  voicing: number[];
}

interface BoleroComposition {
  id: TrackId;
  title: string;
  bpm: number;
  /** Shimmering harmonic character (0 = warm nylon, 1 = cosmic starry harp-guitar) */
  shimmer: number;
  /** Clave/percussion prominence (0.6..1.15) */
  percEnergy: number;
  /** 8-bar chord progression (1 chord per bar, 8 eighth-note steps per bar = 64 steps loop) */
  chords: BoleroChord[];
  /**
   * 64 eighth-note melody steps (8 bars x 8 eighth notes).
   * null = rest / sustain previous; number = MIDI note for requinto lead.
   */
  melody: Array<number | null>;
  /** Optional harmony voice (thirds/sixths below requinto) on expressive phrases */
  harmony: Array<number | null>;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * 6 unique, original Mexican/Latin trio bolero compositions — one per track.
 * Every track has its own key, tempo, chord progression, and lyrical requinto melody.
 */
export const BOLERO_TRACKS: Record<TrackId, BoleroComposition> = {
  // 1. Parque Tangamanga — "Bolero del Parque" (D minor, 94 BPM, warm nostalgic trio)
  pradera: {
    id: 'pradera',
    title: 'Bolero del Parque',
    bpm: 94,
    shimmer: 0.15,
    percEnergy: 0.85,
    chords: [
      { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] }, // Dm7
      { bass: 43, bassAlt: 50, voicing: [55, 58, 62, 65] }, // Gm7
      { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] }, // A7
      { bass: 38, bassAlt: 45, voicing: [53, 57, 62, 65] }, // Dm
      { bass: 46, bassAlt: 41, voicing: [53, 57, 58, 62] }, // Bbmaj7
      { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 65] }, // Gm7
      { bass: 40, bassAlt: 46, voicing: [52, 55, 58, 62] }, // Em7b5
      { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] }, // A7
    ],
    melody: [
      // Bar 1 (Dm7)
      null, 69, 70, 69, 65, null, 62, null,
      // Bar 2 (Gm7)
      null, 67, 69, 70, 74, null, 70, null,
      // Bar 3 (A7)
      null, 73, 74, 73, 69, null, 67, 64,
      // Bar 4 (Dm)
      65, null, 62, null, 65, 67, 69, null,
      // Bar 5 (Bbmaj7)
      70, null, 74, 72, 70, null, 69, 65,
      // Bar 6 (Gm7)
      67, null, 70, 69, 67, null, 65, 62,
      // Bar 7 (Em7b5)
      64, null, 67, 70, 69, null, 67, 65,
      // Bar 8 (A7)
      64, null, 61, null, 64, 67, 69, null,
    ],
    harmony: [
      null, 65, 67, 65, 62, null, 57, null,
      null, 62, 65, 67, 70, null, 67, null,
      null, 69, 70, 69, 64, null, 61, null,
      62, null, 57, null, null, null, 65, null,
      65, null, 70, 69, 65, null, 65, null,
      62, null, 67, 65, 62, null, null, null,
      58, null, 64, 67, 65, null, 64, null,
      61, null, 57, null, 61, 64, 67, null,
    ],
  },

  // 2. Circuito García Diego — "Serenata en García Diego" (A minor, 98 BPM, nocturnal Potosino serenata)
  slp_angeles: {
    id: 'slp_angeles',
    title: 'Serenata en García Diego',
    bpm: 98,
    shimmer: 0.1,
    percEnergy: 0.92,
    chords: [
      { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] }, // Am
      { bass: 40, bassAlt: 47, voicing: [56, 59, 62, 64] }, // E7
      { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 67] }, // Am7
      { bass: 45, bassAlt: 43, voicing: [55, 57, 61, 64] }, // A7
      { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] }, // Dm7
      { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] }, // Am
      { bass: 47, bassAlt: 42, voicing: [57, 59, 63, 66] }, // B7
      { bass: 40, bassAlt: 47, voicing: [56, 59, 62, 64] }, // E7
    ],
    melody: [
      // Bar 1 (Am)
      76, null, 72, 71, 69, null, 72, 76,
      // Bar 2 (E7)
      74, null, 71, 68, 71, null, null, 68,
      // Bar 3 (Am7)
      69, null, 72, 74, 76, null, 79, 76,
      // Bar 4 (A7)
      73, null, 76, 74, 73, null, 69, null,
      // Bar 5 (Dm7)
      74, null, 77, 76, 74, null, 72, 69,
      // Bar 6 (Am)
      72, null, 76, 74, 72, null, 69, null,
      // Bar 7 (B7)
      71, null, 75, 78, 75, null, 71, 72,
      // Bar 8 (E7)
      74, 72, 71, null, 68, 71, 74, null,
    ],
    harmony: [
      72, null, 69, 67, 64, null, 69, 72,
      71, null, 68, 64, 68, null, null, null,
      64, null, 69, 71, 72, null, 76, 72,
      69, null, 73, 71, 69, null, 64, null,
      69, null, 74, 72, 69, null, 69, null,
      69, null, 72, 71, 69, null, 64, null,
      66, null, 71, 75, 71, null, 66, null,
      71, 68, 68, null, 64, 68, 71, null,
    ],
  },

  // 3. Autopista Arcoíris — "Bolero Estelar" (E minor / G major, 100 BPM, shimmering cosmic bolero)
  arcoiris: {
    id: 'arcoiris',
    title: 'Bolero Estelar',
    bpm: 100,
    shimmer: 0.85,
    percEnergy: 0.78,
    chords: [
      { bass: 40, bassAlt: 47, voicing: [55, 59, 62, 66] }, // Em9
      { bass: 45, bassAlt: 40, voicing: [55, 60, 64, 67] }, // Am7
      { bass: 38, bassAlt: 45, voicing: [54, 57, 60, 64] }, // D9
      { bass: 43, bassAlt: 38, voicing: [55, 59, 62, 66] }, // Gmaj7
      { bass: 36, bassAlt: 43, voicing: [55, 59, 60, 64] }, // Cmaj7
      { bass: 42, bassAlt: 48, voicing: [54, 57, 60, 64] }, // F#m7b5
      { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] }, // B7
      { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 66] }, // Em(add9)
    ],
    melody: [
      // Bar 1 (Em9)
      null, 76, 78, 79, 83, null, 79, 78,
      // Bar 2 (Am7)
      76, null, 72, 74, 76, null, 79, null,
      // Bar 3 (D9)
      78, null, 74, 76, 78, null, 81, 78,
      // Bar 4 (Gmaj7)
      79, null, 74, null, 71, 74, 79, null,
      // Bar 5 (Cmaj7)
      76, null, 79, 83, 81, null, 79, 76,
      // Bar 6 (F#m7b5)
      78, null, 76, 74, 72, null, 76, null,
      // Bar 7 (B7)
      75, null, 78, 81, 79, null, 78, 75,
      // Bar 8 (Em)
      76, null, 71, null, 74, 76, 79, null,
    ],
    harmony: [
      null, 71, 74, 76, 79, null, 76, 74,
      72, null, 69, 71, 72, null, 76, null,
      74, null, 69, 72, 74, null, 78, 74,
      74, null, 71, null, 67, 71, 74, null,
      71, null, 76, 79, 76, null, 76, 72,
      72, null, 72, 69, 69, null, 72, null,
      71, null, 75, 78, 75, null, 75, 71,
      71, null, 67, null, 71, 71, 76, null,
    ],
  },

  // 4. Fábrica Constanzo — "Cacao y Terciopelo" (G minor, 92 BPM, velvety rich romantic bolero)
  constanzo: {
    id: 'constanzo',
    title: 'Cacao y Terciopelo',
    bpm: 92,
    shimmer: 0.2,
    percEnergy: 0.84,
    chords: [
      { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 65] }, // Gm7
      { bass: 36, bassAlt: 43, voicing: [55, 58, 60, 63] }, // Cm7
      { bass: 41, bassAlt: 36, voicing: [53, 57, 60, 63] }, // F7
      { bass: 46, bassAlt: 41, voicing: [53, 57, 58, 62] }, // Bbmaj7
      { bass: 39, bassAlt: 46, voicing: [55, 58, 62, 63] }, // Ebmaj7
      { bass: 45, bassAlt: 39, voicing: [55, 57, 60, 63] }, // Am7b5
      { bass: 38, bassAlt: 45, voicing: [54, 57, 60, 62] }, // D7
      { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 67] }, // Gm
    ],
    melody: [
      // Bar 1 (Gm7)
      null, 67, 70, 74, 72, null, 70, 67,
      // Bar 2 (Cm7)
      72, null, 75, 74, 72, null, 70, null,
      // Bar 3 (F7)
      69, null, 72, 75, 74, null, 72, 69,
      // Bar 4 (Bbmaj7)
      70, null, 65, null, 69, 70, 74, null,
      // Bar 5 (Ebmaj7)
      75, null, 74, 70, 67, null, 70, 75,
      // Bar 6 (Am7b5)
      74, null, 72, 69, 72, null, 75, null,
      // Bar 7 (D7)
      74, null, 72, 70, 69, null, 66, 69,
      // Bar 8 (Gm)
      67, null, 62, null, 67, 69, 70, null,
    ],
    harmony: [
      null, 62, 67, 70, 67, null, 67, 62,
      67, null, 72, 70, 67, null, 67, null,
      65, null, 69, 72, 69, null, 69, 65,
      65, null, 62, null, 65, 65, 70, null,
      70, null, 70, 67, 63, null, 67, 70,
      69, null, 67, 63, 67, null, 72, null,
      69, null, 66, 66, 66, null, 62, 66,
      62, null, 58, null, 62, 66, 67, null,
    ],
  },

  // 5. Tienda Constanzo — "Dulce Bolero" (C major, 102 BPM, bright charming vintage candy-shop bolero)
  tienda_constanzo: {
    id: 'tienda_constanzo',
    title: 'Dulce Bolero',
    bpm: 102,
    shimmer: 0.35,
    percEnergy: 0.95,
    chords: [
      { bass: 36, bassAlt: 43, voicing: [55, 59, 60, 64] }, // Cmaj7
      { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] }, // A7
      { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] }, // Dm7
      { bass: 43, bassAlt: 38, voicing: [53, 55, 59, 62] }, // G7
      { bass: 40, bassAlt: 47, voicing: [55, 59, 62, 64] }, // Em7
      { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] }, // A7
      { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 65] }, // Dm7
      { bass: 43, bassAlt: 38, voicing: [53, 55, 59, 64] }, // G13
    ],
    melody: [
      // Bar 1 (Cmaj7)
      72, null, 76, 79, 76, null, 74, 72,
      // Bar 2 (A7)
      73, null, 76, 79, 76, null, 73, null,
      // Bar 3 (Dm7)
      74, null, 77, 81, 79, null, 77, 74,
      // Bar 4 (G7)
      76, null, 74, 71, 74, null, 79, null,
      // Bar 5 (Em7)
      79, null, 76, 74, 71, null, 74, 76,
      // Bar 6 (A7)
      79, null, 76, 73, 76, null, 73, 71,
      // Bar 7 (Dm7)
      72, 74, 77, null, 81, 79, 77, 74,
      // Bar 8 (G13)
      76, null, 74, null, 71, 74, 76, null,
    ],
    harmony: [
      67, null, 72, 76, 72, null, 71, 67,
      69, null, 73, 76, 73, null, 69, null,
      69, null, 74, 77, 74, null, 74, 69,
      71, null, 71, 67, 71, null, 74, null,
      76, null, 71, 71, 67, null, 71, 71,
      76, null, 73, 69, 73, null, 69, null,
      69, 69, 74, null, 77, 74, 74, 69,
      71, null, 71, null, 67, 71, 71, null,
    ],
  },

  // 6. Los Fierreros — "Bolero del Tianguis" (E minor, 104 BPM, lively Potosino street bolero-son)
  fierreros: {
    id: 'fierreros',
    title: 'Bolero del Tianguis',
    bpm: 104,
    shimmer: 0.12,
    percEnergy: 1.12,
    chords: [
      { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] }, // Em
      { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] }, // B7
      { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] }, // Em
      { bass: 40, bassAlt: 44, voicing: [56, 59, 62, 64] }, // E7
      { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] }, // Am
      { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] }, // Em
      { bass: 42, bassAlt: 49, voicing: [54, 58, 61, 64] }, // F#7
      { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] }, // B7
    ],
    melody: [
      // Bar 1 (Em)
      71, 74, 76, null, 79, 78, 76, 71,
      // Bar 2 (B7)
      75, null, 78, 76, 75, null, 71, null,
      // Bar 3 (Em)
      71, 74, 76, 79, 83, null, 79, 76,
      // Bar 4 (E7)
      80, null, 76, 74, 71, null, 76, null,
      // Bar 5 (Am)
      81, null, 79, 76, 72, null, 76, 81,
      // Bar 6 (Em)
      79, null, 76, 74, 71, null, 76, null,
      // Bar 7 (F#7)
      78, null, 76, 73, 70, null, 73, 76,
      // Bar 8 (B7)
      75, 76, 78, null, 75, 71, 75, null,
    ],
    harmony: [
      67, 71, 71, null, 76, 74, 71, 67,
      71, null, 75, 71, 71, null, 66, null,
      67, 71, 71, 76, 79, null, 76, 71,
      76, null, 71, 68, 68, null, 71, null,
      76, null, 76, 72, 69, null, 72, 76,
      76, null, 71, 71, 67, null, 71, null,
      73, null, 70, 70, 66, null, 70, 73,
      71, 71, 75, null, 71, 66, 71, null,
    ],
  },
};

/**
 * Procedural Web Audio Bolero Synthesizer.
 * Connects directly to the shared AudioManager `bgmGain` bus so mute, volume,
 * and first-gesture unlock work seamlessly with zero extra AudioContexts.
 */
export class BoleroMusicEngine {
  private currentTrackId: TrackId | null = null;
  private schedulerId: number | null = null;
  private stepIndex = 0;
  private nextStepTime = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private ctxRef: AudioContext | null = null;
  private busRef: GainNode | null = null;
  private masterGain: GainNode | null = null;

  public getCurrentTrackId(): TrackId | null {
    return this.currentTrackId;
  }

  public isPlaying(): boolean {
    return this.schedulerId !== null && this.currentTrackId !== null;
  }

  public start(trackId: TrackId, ctx: AudioContext, bgmBus: GainNode): void {
    if (this.currentTrackId === trackId && this.schedulerId !== null) {
      return;
    }
    this.stop();

    this.ctxRef = ctx;
    this.busRef = bgmBus;
    this.currentTrackId = trackId;
    this.stepIndex = 0;

    try {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 0.35);
      gain.connect(bgmBus);
      this.masterGain = gain;

      if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
        const len = Math.floor(ctx.sampleRate * 0.14);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        this.noiseBuffer = buf;
      }

      this.nextStepTime = ctx.currentTime + 0.06;
      this.schedulerId = window.setInterval(() => this.tick(), 55);
      this.tick();
    } catch {
      this.stop();
    }
  }

  public stop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.masterGain && this.ctxRef) {
      try {
        const now = this.ctxRef.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.05);
        const oldGain = this.masterGain;
        window.setTimeout(() => {
          try {
            oldGain.disconnect();
          } catch {
            // Ignore
          }
        }, 250);
      } catch {
        // Ignore
      }
    }
    this.masterGain = null;
    this.currentTrackId = null;
  }

  private tick(): void {
    if (!this.ctxRef || !this.masterGain || !this.currentTrackId) return;
    if (this.ctxRef.state === 'suspended') return;

    const comp = BOLERO_TRACKS[this.currentTrackId];
    const eighthDur = 60 / comp.bpm / 2;
    const lookahead = 0.2;

    // Catch up gracefully if tab was backgrounded
    if (this.nextStepTime < this.ctxRef.currentTime - 0.35) {
      this.nextStepTime = this.ctxRef.currentTime + 0.05;
    }

    while (this.nextStepTime < this.ctxRef.currentTime + lookahead) {
      this.scheduleStep(comp, this.stepIndex, this.nextStepTime, eighthDur);
      this.nextStepTime += eighthDur;
      this.stepIndex = (this.stepIndex + 1) % 64;
    }
  }

  private scheduleStep(
    comp: BoleroComposition,
    step: number,
    time: number,
    eighthDur: number
  ): void {
    const ctx = this.ctxRef;
    const out = this.masterGain;
    if (!ctx || !out) return;

    const bar = Math.floor(step / 8);
    const sub = step % 8; // 0..7 eighth notes in 4/4 bar
    const chord = comp.chords[bar % comp.chords.length];

    // 1. Contrabajo / Tololoche — classic bolero syncopated bass (beats 1, 2&, 4)
    if (sub === 0) {
      this.playAcousticBass(ctx, out, midiToHz(chord.bass), time, eighthDur * 2.6, 0.36);
    } else if (sub === 3) {
      this.playAcousticBass(ctx, out, midiToHz(chord.bassAlt), time, eighthDur * 2.2, 0.28);
    } else if (sub === 6) {
      this.playAcousticBass(ctx, out, midiToHz(chord.bassAlt), time, eighthDur * 1.6, 0.26);
    }

    // 2. Nylon Rhythm Guitar — warm arpeggio & bolero chord strums
    if (sub === 0) {
      this.playGuitarChord(ctx, out, chord.voicing, time, eighthDur * 2.2, 0.085, comp.shimmer);
    } else if (sub === 2 || sub === 3 || sub === 5 || sub === 7) {
      const voiceIdx = (sub + bar) % chord.voicing.length;
      const note = chord.voicing[voiceIdx];
      this.playNylonPluck(
        ctx,
        out,
        midiToHz(note),
        time,
        eighthDur * 1.7,
        sub === 3 ? 0.095 : 0.072,
        comp.shimmer
      );
    } else if (sub === 4) {
      this.playGuitarChord(ctx, out, chord.voicing, time, eighthDur * 1.6, 0.07, comp.shimmer);
    }

    // 3. Requinto Lead Guitar + Expressive Harmony Voice
    const melNote = comp.melody[step];
    if (melNote !== null) {
      // Measure sustain length until next melody note
      let durSteps = 1;
      for (let k = 1; k < 4; k++) {
        if (comp.melody[(step + k) % 64] === null) durSteps++;
        else break;
      }
      this.playRequintoLead(
        ctx,
        out,
        midiToHz(melNote),
        time,
        eighthDur * (durSteps + 0.35),
        0.18,
        comp.shimmer
      );
    }
    const harmNote = comp.harmony[step];
    if (harmNote !== null) {
      this.playRequintoLead(
        ctx,
        out,
        midiToHz(harmNote),
        time + 0.008,
        eighthDur * 1.65,
        0.09,
        comp.shimmer
      );
    }

    // 4. Bolero Percussion: soft maracas + warm bongó + wooden clave
    const pe = comp.percEnergy;
    // Steady gentle maraca on every eighth note (accented on offbeats)
    this.playMaraca(ctx, out, time, (sub % 2 === 1 ? 0.055 : 0.032) * pe);

    // Classic bolero bongó pattern
    if (sub === 0) {
      this.playBongo(ctx, out, 148, time, 0.14 * pe); // Low hembra
    } else if (sub === 2 || sub === 5) {
      this.playBongo(ctx, out, 232, time, 0.09 * pe); // High macho
    } else if (sub === 3) {
      this.playBongo(ctx, out, 162, time, 0.11 * pe); // Syncopated low
    } else if (sub === 6) {
      this.playBongo(ctx, out, 224, time, 0.08 * pe);
    }

    // Subtle wooden clave on classic bolero accents (bar-even: 0, 3, 6; bar-odd: 2, 4)
    if (bar % 2 === 0 && (sub === 0 || sub === 3 || sub === 6)) {
      this.playClave(ctx, out, time, 0.048 * pe);
    } else if (bar % 2 === 1 && (sub === 2 || sub === 4)) {
      this.playClave(ctx, out, time, 0.044 * pe);
    }
  }

  private playAcousticBass(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    time: number,
    dur: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(time);
    subOsc.start(time);
    osc.stop(time + dur + 0.02);
    subOsc.stop(time + dur + 0.02);
  }

  private playNylonPluck(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    shimmer: number
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = shimmer > 0.5 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400 + shimmer * 1200, time);
    filter.frequency.exponentialRampToValueAtTime(480 + shimmer * 400, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playGuitarChord(
    ctx: AudioContext,
    out: GainNode,
    voicing: number[],
    time: number,
    dur: number,
    peak: number,
    shimmer: number
  ): void {
    // Gentle fingerpicked strum roll (12ms between strings)
    voicing.forEach((midi, idx) => {
      this.playNylonPluck(
        ctx,
        out,
        midiToHz(midi),
        time + idx * 0.013,
        dur,
        peak * (idx === 0 ? 0.95 : 0.8),
        shimmer
      );
    });
  }

  private playRequintoLead(
    ctx: AudioContext,
    out: GainNode,
    freq: number,
    time: number,
    dur: number,
    peak: number,
    shimmer: number
  ): void {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.type = shimmer > 0.5 ? 'sine' : 'sawtooth';
    osc2.frequency.setValueAtTime(freq * (shimmer > 0.5 ? 2 : 1), time);
    osc2.detune.setValueAtTime(shimmer > 0.5 ? 4 : 5, time);

    // Subtle romantic requinto vibrato on longer notes
    if (dur > 0.35) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.4;
      lfoGain.gain.value = 4.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.detune);
      lfo.start(time + 0.12);
      lfo.stop(time + dur + 0.03);
    }

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = shimmer > 0.5 ? 0.24 : 0.16;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400 + shimmer * 1200, time);
    filter.frequency.exponentialRampToValueAtTime(820 + shimmer * 500, time + dur);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(peak * 0.45, time + Math.min(dur * 0.45, 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  private playMaraca(ctx: AudioContext, out: GainNode, time: number, peak: number): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 6400;
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    src.start(time);
    src.stop(time + 0.075);
  }

  private playBongo(
    ctx: AudioContext,
    out: GainNode,
    baseHz: number,
    time: number,
    peak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz * 1.42, time);
    osc.frequency.exponentialRampToValueAtTime(baseHz, time + 0.045);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  private playClave(ctx: AudioContext, out: GainNode, time: number, peak: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1860, time);
    filter.type = 'bandpass';
    filter.frequency.value = 1860;
    filter.Q.value = 6;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  public dispose(): void {
    this.stop();
    this.noiseBuffer = null;
    this.ctxRef = null;
    this.busRef = null;
  }
}

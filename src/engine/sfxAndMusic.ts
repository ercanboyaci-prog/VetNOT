import type { PhraseCue } from './types';

export interface SoundMixSettings {
  narrationVolume: number; // 0..1 (default 1.0)
  musicEnabled: boolean;
  musicVolume: number; // 0..1 (mapped so 1.0 ≈ -18 dB under speech)
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  muted: boolean;
}

export const DEFAULT_SOUND_MIX: SoundMixSettings = {
  narrationVolume: 1.0,
  musicEnabled: true,
  musicVolume: 0.75,
  sfxEnabled: true,
  sfxVolume: 0.85,
  muted: false,
};

/**
 * Schedules gentle, reassuring, non-panicky ambient marimba/pad background music
 * kept ~18-20 dB below narration RMS on a BaseAudioContext (live or offline).
 */
export function scheduleBackgroundMusic(
  ctx: BaseAudioContext,
  dest: AudioNode,
  startOffsetSec: number,
  durationSec: number,
  volumeScalar: number
): Array<AudioNode> {
  const nodes: AudioNode[] = [];
  if (volumeScalar <= 0.001 || durationSec <= startOffsetSec) return nodes;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  // Keep background bed ~18 dB below narration (~0.11 linear gain at full music slider)
  masterGain.gain.value = 0.11 * volumeScalar;
  masterGain.connect(dest);
  nodes.push(masterGain);

  // Calm F-major / C-major reassuring chords (no horror/panic tension)
  const chordRoots = [174.61, 220.0, 196.0, 261.63]; // F3, A3, G3, C4
  const stepSec = 0.75;
  const startStep = Math.floor(startOffsetSec / stepSec);
  const endStep = Math.ceil(durationSec / stepSec);

  for (let s = startStep; s < endStep; s++) {
    const tAbs = s * stepSec;
    if (tAbs < startOffsetSec - 0.05) continue;
    const when = now + Math.max(0, tAbs - startOffsetSec);
    const chordIdx = Math.floor(s / 4) % chordRoots.length;
    const root = chordRoots[chordIdx];
    const intervals = [1, 1.25, 1.5, 1.25];
    const freq = root * intervals[s % intervals.length] * (s % 8 === 0 ? 1 : 2);

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(0.28, when + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.68);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(when);
    osc.stop(when + 0.7);
    nodes.push(osc, env);
  }

  return nodes;
}

function createNoiseBurst(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  dur: number,
  filterFreq: number,
  q: number,
  gainPeak: number
): AudioNode[] {
  const sampleCount = Math.max(64, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Deterministic pseudo-random noise so exports match live playback
  let seed = 1337 + Math.floor(when * 100);
  for (let i = 0; i < sampleCount; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    data[i] = (seed / 0xffffffff) * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, when);
  filter.Q.setValueAtTime(q, when);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(gainPeak, when + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  src.connect(filter);
  filter.connect(env);
  env.connect(dest);
  src.start(when);
  src.stop(when + dur + 0.02);
  return [src, filter, env];
}

function createTonePing(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  freqStart: number,
  freqEnd: number,
  dur: number,
  type: OscillatorType,
  gainPeak: number
): AudioNode[] {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, when);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), when + dur);
  }
  env.gain.setValueAtTime(0.0001, when);
  env.gain.linearRampToValueAtTime(gainPeak, when + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

  osc.connect(env);
  env.connect(dest);
  osc.start(when);
  osc.stop(when + dur + 0.02);
  return [osc, env];
}

function createCrackSfx(ctx: BaseAudioContext, dest: AudioNode, when: number, gainPeak = 0.22): AudioNode[] {
  return [
    ...createNoiseBurst(ctx, dest, when, 0.075, 1950, 1.4, gainPeak),
    ...createTonePing(ctx, dest, when, 920, 380, 0.085, 'triangle', gainPeak * 0.9),
  ];
}

function createWhooshPopSfx(ctx: BaseAudioContext, dest: AudioNode, when: number, gainPeak = 0.11): AudioNode[] {
  return [
    ...createNoiseBurst(ctx, dest, when, 0.16, 1550, 1.1, gainPeak * 0.85),
    ...createTonePing(ctx, dest, when + 0.02, 340, 560, 0.09, 'sine', gainPeak),
  ];
}

function createScissorSnipSfx(ctx: BaseAudioContext, dest: AudioNode, when: number, gainPeak = 0.13): AudioNode[] {
  return [
    ...createNoiseBurst(ctx, dest, when, 0.055, 3200, 1.8, gainPeak * 0.7),
    ...createTonePing(ctx, dest, when, 2350, 1520, 0.07, 'sine', gainPeak),
  ];
}

/**
 * Synthesizes an organic, deterministic cat purr ("mırlama") buffer with:
 * - ~25–27 Hz laryngeal pulse train + warm low-mid chest harmonics (50–160 Hz for speaker clarity)
 * - 26 Hz amplitude-modulated chest resonance texture (unmistakable purr flutter without masking speech)
 * - Natural ~2.2s inhale/exhale breathing cycle swell
 */
function createCatPurr(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  totalDur: number,
  gainPeak: number,
  trimOffset = 0,
  playDur?: number
): AudioNode[] {
  const dur = Math.max(0.25, totalDur);
  const actualPlayDur = Math.max(0.08, Math.min(dur - trimOffset, playDur ?? dur));
  const sr = ctx.sampleRate;
  const sampleCount = Math.max(256, Math.floor(sr * dur));
  const buf = ctx.createBuffer(1, sampleCount, sr);
  const data = buf.getChannelData(0);

  let seed = 4242 + Math.floor((when + trimOffset) * 97);
  let lp = 0;
  let hpPrevIn = 0;
  let hpPrevOut = 0;
  const lpCoeff = Math.exp((-2 * Math.PI * 360) / sr);
  const hpCoeff = Math.exp((-2 * Math.PI * 85) / sr);

  let phase = 0;
  const fadeIn = Math.min(0.18, dur * 0.22);
  const fadeOut = Math.min(0.24, dur * 0.25);

  for (let i = 0; i < sampleCount; i++) {
    const t = i / sr;

    // Deterministic white noise -> 85..360 Hz warm chest resonance
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    lp = lp * lpCoeff + white * (1 - lpCoeff);
    const hpOut = hpCoeff * (hpPrevOut + lp - hpPrevIn);
    hpPrevIn = lp;
    hpPrevOut = hpOut;

    // Breathing cycle (~0.45 Hz full inhale+exhale; ~0.90 Hz half-stroke swell)
    const breathMod = Math.sin(2 * Math.PI * 0.45 * t);
    const inhaleTilt = 0.5 + 0.5 * breathMod;
    const halfStroke = (t * 0.9) % 1;
    const breathSwell = 0.42 + 0.58 * Math.pow(Math.sin(Math.PI * halfStroke), 0.65);

    // Continuous glottal frequency (~24.5..27 Hz)
    const f0 = 25.6 + 1.3 * breathMod;
    phase += (2 * Math.PI * f0) / sr;

    const h1 = Math.sin(phase);
    const h2 = Math.sin(2 * phase);
    const h3 = Math.sin(3 * phase);
    const h4 = Math.sin(4 * phase);
    const h5 = Math.sin(5 * phase);
    const h6 = Math.sin(6 * phase);

    const harmonicBody =
      0.22 * h1 +
      0.34 * h2 +
      0.40 * h3 +
      0.36 * h4 +
      (0.20 + 0.10 * inhaleTilt) * h5 +
      (0.10 + 0.08 * inhaleTilt) * h6;

    // 26 Hz glottal pulse modulates filtered chest noise -> unmistakable cat purr rattle
    const flutterGate = Math.pow(0.5 + 0.5 * h1, 1.5);
    const throatTexture = hpOut * (0.22 + 0.78 * flutterGate) * 4.2;

    // Smooth boundary fade
    let env = 1.0;
    if (t < fadeIn) env *= t / Math.max(0.001, fadeIn);
    if (t > dur - fadeOut) env *= Math.max(0, (dur - t) / Math.max(0.001, fadeOut));

    const sample = (harmonicBody * 0.44 + throatTexture) * breathSwell * env;
    data[i] = Math.max(-0.98, Math.min(0.98, sample));
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(440, when);
  filter.Q.setValueAtTime(0.7, when);

  const envGain = ctx.createGain();
  if (trimOffset > 0.02) {
    envGain.gain.setValueAtTime(0.0001, when);
    envGain.gain.linearRampToValueAtTime(gainPeak, when + 0.04);
  } else {
    envGain.gain.setValueAtTime(gainPeak, when);
  }

  src.connect(filter);
  filter.connect(envGain);
  envGain.connect(dest);
  src.start(when, trimOffset, actualPlayDur);
  src.stop(when + actualPlayDur + 0.02);
  return [src, filter, envGain];
}

/**
 * Schedules scene-synchronized Foley & editorial SFX cues onto a BaseAudioContext.
 */
export function scheduleSceneSfx(
  ctx: BaseAudioContext,
  dest: AudioNode,
  cues: PhraseCue[],
  startOffsetSec: number,
  volumeScalar: number
): Array<AudioNode> {
  const nodes: AudioNode[] = [];
  if (volumeScalar <= 0.001) return nodes;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.36 * volumeScalar;
  masterGain.connect(dest);
  nodes.push(masterGain);

  const scheduleAt = (absTime: number, fn: (when: number) => AudioNode[]) => {
    if (absTime < startOffsetSec - 0.02) return;
    const when = now + (absTime - startOffsetSec);
    nodes.push(...fn(when));
  };

  const scheduleSpan = (
    absStart: number,
    absEnd: number,
    fn: (when: number, trimOffset: number, playDur: number) => AudioNode[]
  ) => {
    if (absEnd <= startOffsetSec + 0.05) return;
    const effStart = Math.max(absStart, startOffsetSec);
    const trimOffset = effStart - absStart;
    const playDur = absEnd - effStart;
    if (playDur < 0.08) return;
    const when = now + (effStart - startOffsetSec);
    nodes.push(...fn(when, trimOffset, playDur));
  };

  for (const cue of cues) {
    const dur = Math.max(0.5, cue.end - cue.start);
    const t0 = cue.start;

    switch (cue.sceneId) {
      // Video #18: Cat Nail Trim (20s cat-only Shorts)
      case 'CNT1_HOOK':
        scheduleAt(t0 + 0.12, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.1));
        scheduleAt(t0 + 0.30, (w) => createCrackSfx(ctx, masterGain, w, 0.2));
        break;
      case 'CNT2_PAW_CLIPPER':
        scheduleAt(t0 + 0.02, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 2.52, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.09));
        break;
      case 'CNT3_QUICK_ANATOMY':
        scheduleAt(t0 + 0.02, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 3.25, (w) => createScissorSnipSfx(ctx, masterGain, w, 0.12));
        break;
      case 'CNT4_INTERACTIVE_CTA':
        scheduleAt(t0 + 0.02, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        break;
      case 'CNT5_CLINICAL_SAFETY':
        scheduleAt(t0 + 0.02, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.1));
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        break;

      // Video #19: Cat Fall Survival & Righting Reflex
      case 'CFS1_HOOK':
        scheduleAt(t0 + 0.12, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.28, (w) => createTonePing(ctx, masterGain, w, 587.33, 783.99, 0.2, 'sine', 0.13));
        break;
      case 'CFS2_RIGHTING_REFLEX':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.45, (w) => createTonePing(ctx, masterGain, w, 659.25, 880, 0.16, 'sine', 0.12));
        break;
      case 'CFS3_PARACHUTE_DRAG':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.12));
        scheduleAt(t0 + 0.3, (w) => createNoiseBurst(ctx, masterGain, w, 0.55, 1150, 0.9, 0.09));
        break;
      case 'CFS4_PAW_ABSORPTION':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 165, 92, 0.14, 'sine', 0.16));
        scheduleAt(t0 + 2.2, (w) => createTonePing(ctx, masterGain, w, 240, 170, 0.09, 'sine', 0.12));
        break;
      case 'CFS5_SAFETY_NET_CLINIC':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.1));
        if (cue.index === 7) {
          scheduleAt(t0 + 0.26, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        } else {
          scheduleAt(t0 + 0.26, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.2, 'sine', 0.12));
        }
        break;
      case 'CFS6_INTERACTIVE_CTA':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 1.25, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.15, 'sine', 0.12));
        break;

      // Video #20: Cat Eye Watering & Drop Safety
      case 'CEW1_HOOK':
        scheduleAt(t0 + 0.1, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 540, 420, 0.2, 'triangle', 0.13));
        break;
      case 'CEW2_DROP_RISK':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 480, 390, 0.2, 'triangle', 0.12));
        break;
      case 'CEW3_CAUSES':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.32, (w) => createTonePing(ctx, masterGain, w, 587.33, 740, 0.16, 'sine', 0.12));
        break;
      case 'CEW4_SAFE_CLEAN':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 6) {
          scheduleAt(t0 + 0.28, (w) => createTonePing(ctx, masterGain, w, 783.99, 1046.5, 0.16, 'sine', 0.12));
        } else {
          scheduleAt(t0 + 0.15, (w) => createTonePing(ctx, masterGain, w, 460, 360, 0.18, 'triangle', 0.13));
        }
        break;
      case 'CEW5_CLINICAL_WARNING':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.1));
        scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        break;
      case 'CEW6_INTERACTIVE_CTA':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 1.25, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.15, 'sine', 0.12));
        break;

      // Video #21: Cat Onion & Garlic Toxicity (v3.6.4)
      case 'COG1_HOOK':
        scheduleAt(t0 + 0.08, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 540, 410, 0.18, 'triangle', 0.13));
        break;
      case 'COG2_TOXIC_MECHANISM':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 3) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 520, 420, 0.18, 'sine', 0.12));
        } else {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 587.33, 740, 0.15, 'sine', 0.12));
        }
        break;
      case 'COG3_CLINICAL_EMERGENCY':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 5) {
          scheduleAt(t0 + 0.22, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        }
        break;
      case 'COG4_SAFE_PREVENTION':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 7) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 659.25, 880, 0.16, 'sine', 0.12));
        }
        break;
      case 'COG5_COMMENT_CTA':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.9, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.15, 'sine', 0.12));
        break;
      case 'COG6_SERIES_BRIDGE':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 587.33, 880, 0.18, 'sine', 0.12));
        break;

      // Video #22: Cat Daily Tuna Feeding Risks (v3.6.4)
      case 'CTN1_HOOK':
        scheduleAt(t0 + 0.08, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 540, 410, 0.18, 'triangle', 0.13));
        break;
      case 'CTN2_NUTRITION_RISK':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 3) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 520, 420, 0.18, 'sine', 0.12));
        } else {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 587.33, 740, 0.15, 'sine', 0.12));
        }
        break;
      case 'CTN3_CLINICAL_WARNING':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.22, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        break;
      case 'CTN4_SAFE_PORTION':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 6) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 659.25, 880, 0.16, 'sine', 0.12));
        }
        break;
      case 'CTN5_COMMENT_CTA':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.9, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.15, 'sine', 0.12));
        break;
      case 'CTN6_SERIES_BRIDGE':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 587.33, 880, 0.18, 'sine', 0.12));
        break;

      // Video #23: Cat Lily Toxicity (v3.6.4)
      case 'ZMB1_HOOK':
        scheduleAt(t0 + 0.08, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 540, 410, 0.18, 'triangle', 0.13));
        break;
      case 'ZMB2_MECHANISM':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 3) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 520, 420, 0.18, 'sine', 0.12));
        } else {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 587.33, 740, 0.15, 'sine', 0.12));
        }
        break;
      case 'ZMB3_CLINICAL_WARNING':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.22, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.22, 'triangle', 0.13));
        break;
      case 'ZMB4_SAFE_ACTION':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        if (cue.index === 6) {
          scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 659.25, 880, 0.16, 'sine', 0.12));
        }
        break;
      case 'ZMB5_COMMENT_CTA':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.9, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.15, 'sine', 0.12));
        break;
      case 'ZMB6_SERIES_BRIDGE':
        scheduleAt(t0 + 0.04, (w) => createWhooshPopSfx(ctx, masterGain, w, 0.11));
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 587.33, 880, 0.18, 'sine', 0.12));
        break;

      // Video #15: Cat Feeding Best Practices
      case 'CF1_HOOK':
        scheduleAt(t0 + 0.14, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 2400, 1.8, 0.13));
        scheduleAt(t0 + 0.32, (w) => createTonePing(ctx, masterGain, w, 660, 784, 0.18, 'sine', 0.14));
        break;
      case 'CF2_PORTION_AGE':
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 1.2, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 2.3, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.16, 'sine', 0.14));
        break;
      case 'CF3_BOWL_LOCATION':
        scheduleAt(t0 + 0.24, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.18, 'sine', 0.14));
        scheduleAt(t0 + 3.05, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.2, 'sine', 0.14));
        break;
      case 'CF4_WATER_HYGIENE':
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 880, 1320, 0.12, 'sine', 0.14));
        scheduleAt(t0 + 1.8, (w) => createTonePing(ctx, masterGain, w, 980, 1480, 0.1, 'sine', 0.15));
        break;
      case 'CF5_GRADUAL_CHANGE':
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 523.25, 587.33, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 1.5, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 2.8, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        break;
      case 'CF6_NO_HUMAN_FOOD':
        scheduleAt(t0 + 0.22, (w) => createTonePing(ctx, masterGain, w, 460, 340, 0.18, 'triangle', 0.15));
        scheduleAt(t0 + 1.6, (w) => createTonePing(ctx, masterGain, w, 460, 340, 0.18, 'triangle', 0.15));
        break;
      case 'CF7_CLINICAL_WARNING':
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.24, 'triangle', 0.18));
        scheduleAt(t0 + dur * 0.55, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.4, 'sine', 0.14));
        break;
      case 'CF8_INTERACTIVE_CTA':
        scheduleAt(t0 + 0.72, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        scheduleAt(t0 + 2.2, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.18, 'sine', 0.15));
        break;

      // Video #14: Cat Adoption Checklist
      case 'CA1_HOOK':
        scheduleAt(t0 + 0.14, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.24, 'sine', 0.14));
        scheduleAt(t0 + 2.52, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.22, 'sine', 0.13));
        break;
      case 'CA2_HOME_PREP':
        scheduleAt(t0 + 1.25, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 2.25, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 3.45, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.16, 'sine', 0.14));
        break;
      case 'CA3_HOME_HAZARDS':
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 460, 340, 0.2, 'triangle', 0.16));
        scheduleAt(t0 + 1.95, (w) => createTonePing(ctx, masterGain, w, 460, 340, 0.2, 'triangle', 0.16));
        break;
      case 'CA4_FIRST_VET':
        scheduleAt(t0 + 0.16, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.28, 'sine', 0.15));
        scheduleAt(t0 + 1.75, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 2.95, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        break;
      case 'CA5_GRADUAL_INTRO':
        scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 440, 310, 0.09, 'triangle', 0.14));
        scheduleAt(t0 + 0.35, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 1450, 1.3, 0.12));
        break;
      case 'CA6_BUDGET_CARE':
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 523.25, 587.33, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 1.55, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 2.75, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        break;
      case 'CA7_ADOPT_NOT_SHOP':
        scheduleAt(t0 + 0.22, (w) => createTonePing(ctx, masterGain, w, 440, 523.25, 0.36, 'sine', 0.15));
        scheduleAt(t0 + dur * 0.52, (w) => createTonePing(ctx, masterGain, w, 587.33, 783.99, 0.32, 'sine', 0.14));
        break;
      case 'CA8_INTERACTIVE_CTA':
        scheduleAt(t0 + 0.6, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        scheduleAt(t0 + 2.25, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.18, 'sine', 0.15));
        break;

      // Video #13: Cat Post-Meal Vomiting / Regurgitation
      case 'CV1_HOOK':
        // Soft dry kibble bowl clink + warm curiosity chime
        scheduleAt(t0 + 0.14, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 2400, 1.8, 0.14));
        scheduleAt(t0 + 0.32, (w) => createTonePing(ctx, masterGain, w, 660, 784, 0.18, 'sine', 0.14));
        break;

      case 'CV2_FAST_EATING':
        // Rapid kibble crunching bursts
        scheduleAt(t0 + 0.18, (w) => createNoiseBurst(ctx, masterGain, w, 0.09, 2800, 2.0, 0.16));
        scheduleAt(t0 + 0.55, (w) => createNoiseBurst(ctx, masterGain, w, 0.09, 3100, 2.0, 0.16));
        scheduleAt(t0 + 0.95, (w) => createNoiseBurst(ctx, masterGain, w, 0.09, 2900, 2.0, 0.15));
        scheduleAt(t0 + 1.35, (w) => createNoiseBurst(ctx, masterGain, w, 0.09, 3200, 2.0, 0.14));
        break;

      case 'CV3_REGURG_VS_VOMIT':
        // Scientific diagram accent + gentle upward bounce ping
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.18, 'sine', 0.14));
        scheduleAt(t0 + dur * 0.52, (w) => createTonePing(ctx, masterGain, w, 392, 587.33, 0.24, 'sine', 0.14));
        break;

      case 'CV4_OTHER_CAUSES':
        // Three light pings matching the 3 cause cards
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 1.55, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.14, 'sine', 0.13));
        scheduleAt(t0 + 3.0, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.16, 'sine', 0.14));
        break;

      case 'CV5_SLOW_FEEDER':
        // Gentle spaced kibble taps + solution approval chime
        scheduleAt(t0 + 0.22, (w) => createNoiseBurst(ctx, masterGain, w, 0.08, 2200, 1.6, 0.12));
        scheduleAt(t0 + dur * 0.48, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.26, 'sine', 0.15));
        break;

      case 'CV6_GRADUAL_CALM':
        // Calm warm confirmation chord
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 440, 523.25, 0.36, 'sine', 0.14));
        scheduleAt(t0 + dur * 0.55, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.36, 'sine', 0.13));
        break;

      case 'CV7_CLINICAL_WARNING':
        // Restrained clinical attention tone
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.24, 'triangle', 0.18));
        scheduleAt(t0 + dur * 0.55, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.42, 'sine', 0.14));
        break;

      case 'CV8_INTERACTIVE_CTA':
        // Interactive two-choice chimes
        scheduleAt(t0 + 0.72, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        scheduleAt(t0 + 2.02, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.18, 'sine', 0.15));
        break;

      // Video #12: Cat Leg Rubbing (Kediniz Neden Ayaklarınıza Sürtünüyor?)
      case 'CLR1_HOOK':
        // Soft paw step + warm affectionate purring while cat rubs against owner's leg
        scheduleAt(t0 + 0.08, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 1500, 1.3, 0.14));
        scheduleSpan(t0 + 0.12, cue.end - 0.1, (w, trim, playDur) =>
          createCatPurr(ctx, masterGain, w, dur - 0.22, 0.42, trim, playDur)
        );
        break;

      case 'CLR2_MYTH_BREAK':
        // Gentle editorial card pop + warm curiosity chime
        scheduleAt(t0 + 0.12, (w) => createNoiseBurst(ctx, masterGain, w, 0.12, 1850, 1.2, 0.14));
        scheduleAt(t0 + dur * 0.45, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.22, 'sine', 0.16));
        break;

      case 'CLR3_SCENT_GLANDS':
        // Three subtle scientific pings synced to cheek, chin, and tail-base scent gland highlights
        scheduleAt(t0 + 0.65, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.16, 'sine', 0.14));
        scheduleAt(t0 + dur * 0.38, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        scheduleAt(t0 + dur * 0.62, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.18, 'sine', 0.15));
        break;

      case 'CLR4_SAFE_MARKING':
        // Continuous warm cat purring during leg-rubbing close-up + safe confirmation chime on second half
        scheduleSpan(t0 + 0.06, cue.end - 0.06, (w, trim, playDur) =>
          createCatPurr(ctx, masterGain, w, dur - 0.12, 0.44, trim, playDur)
        );
        if (cue.index === 5 || cue.keyword.includes('GÜVENLİ')) {
          scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.28, 'sine', 0.15));
        }
        break;

      case 'CLR5_DOOR_RETURN':
        // Doorway handle/step + greeting cat purring as it weaves around owner's ankles
        scheduleAt(t0 + 0.12, (w) => createTonePing(ctx, masterGain, w, 440, 290, 0.09, 'triangle', 0.16));
        scheduleAt(t0 + 0.28, (w) => createNoiseBurst(ctx, masterGain, w, 0.15, 1450, 1.3, 0.14));
        scheduleSpan(t0 + 0.42, cue.end - 0.1, (w, trim, playDur) =>
          createCatPurr(ctx, masterGain, w, dur - 0.52, 0.42, trim, playDur)
        );
        break;

      case 'CLR6_FAMILY_BOND':
        // Gentle purring while being petted + warm bond chord
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 392, 523.25, 0.45, 'sine', 0.14));
        scheduleSpan(t0 + 0.25, cue.end - 0.18, (w, trim, playDur) =>
          createCatPurr(ctx, masterGain, w, dur - 0.43, 0.30, trim, playDur)
        );
        break;

      case 'CLR7_CLINICAL_NOTE':
        // Calm clinical alert tone (no purr during discomfort warning)
        if (cue.index === 8 || cue.keyword.includes('KAÇINMA')) {
          scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 520, 410, 0.24, 'triangle', 0.18));
        } else {
          scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.42, 'sine', 0.15));
        }
        break;

      case 'CLR8_INTERACTIVE_CTA':
        if (cue.keyword.includes('EVE DÖNÜNCE')) {
          // Short greeting purr when the door-rubbing card highlights
          scheduleSpan(t0 + 0.06, cue.end - 0.06, (w, trim, playDur) =>
            createCatPurr(ctx, masterGain, w, dur - 0.12, 0.38, trim, playDur)
          );
          scheduleAt(t0 + 0.12, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.14));
        } else if (cue.keyword.includes('MAMA')) {
          scheduleAt(t0 + 0.12, (w) => createTonePing(ctx, masterGain, w, 783.99, 880, 0.18, 'sine', 0.15));
        } else {
          scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 523.25, 659.25, 0.26, 'sine', 0.14));
        }
        break;

      case 'S1_LITTER_STRAIN':
        // Litter sand rustle + scoop click
        scheduleAt(t0 + 0.35, (w) => createNoiseBurst(ctx, masterGain, w, 0.32, 2600, 1.5, 0.25));
        scheduleAt(t0 + dur * 0.55, (w) => createNoiseBurst(ctx, masterGain, w, 0.28, 3200, 1.8, 0.22));
        break;

      case 'S2_CONSTIPATION_MYTH':
        // Paper card pop + soft alert tone
        scheduleAt(t0 + 0.15, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 1800, 1.2, 0.2));
        scheduleAt(t0 + dur * 0.42, (w) => createTonePing(ctx, masterGain, w, 520, 390, 0.22, 'triangle', 0.22));
        break;

      case 'S3_EMERGENCY_CLINIC':
        // Calm clinic bell + door chime
        scheduleAt(t0 + 0.12, (w) => createTonePing(ctx, masterGain, w, 880, 880, 0.45, 'sine', 0.28));
        scheduleAt(t0 + dur * 0.44, (w) => createTonePing(ctx, masterGain, w, 660, 880, 0.32, 'sine', 0.22));
        break;

      case 'S4_URETHRA_BLOCKAGE':
        // Diagram paper flip + tiny fluid plug click
        scheduleAt(t0 + 0.1, (w) => createNoiseBurst(ctx, masterGain, w, 0.16, 2100, 1.4, 0.18));
        scheduleAt(t0 + dur * 0.62, (w) => createTonePing(ctx, masterGain, w, 340, 140, 0.18, 'triangle', 0.26));
        break;

      case 'S5_BLADDER_DISTENSION':
        // Gentle low swelling tone
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 140, 210, 0.65, 'sine', 0.22));
        break;

      case 'S6_TIMELINE_TOXINS':
        // Soft clock ticks for 24-48h window
        scheduleAt(t0 + dur * 0.45, (w) => createTonePing(ctx, masterGain, w, 1200, 900, 0.06, 'sine', 0.18));
        scheduleAt(t0 + dur * 0.62, (w) => createTonePing(ctx, masterGain, w, 1200, 900, 0.06, 'sine', 0.18));
        scheduleAt(t0 + dur * 0.79, (w) => createTonePing(ctx, masterGain, w, 1320, 950, 0.07, 'sine', 0.2));
        break;

      case 'S7_SIGNS_LITTER_VOCAL':
        // Litter sift + subtle distressed feline mew synthesis
        scheduleAt(t0 + 0.3, (w) => createNoiseBurst(ctx, masterGain, w, 0.26, 2800, 1.5, 0.2));
        scheduleAt(t0 + dur * 0.6, (w) => createTonePing(ctx, masterGain, w, 690, 510, 0.42, 'triangle', 0.22));
        break;

      case 'S8_SIGNS_LICK_HIDE':
        // Soft paws / fabric rustle
        scheduleAt(t0 + dur * 0.52, (w) => createNoiseBurst(ctx, masterGain, w, 0.22, 1400, 1.1, 0.18));
        break;

      case 'S9_NO_MEDS_NO_PRESSURE':
        // Two clear prohibition thuds
        scheduleAt(t0 + 0.3, (w) => createTonePing(ctx, masterGain, w, 240, 120, 0.18, 'triangle', 0.28));
        scheduleAt(t0 + dur * 0.52, (w) => createTonePing(ctx, masterGain, w, 240, 120, 0.18, 'triangle', 0.28));
        break;

      case 'S10_CARRIER_VET_END':
        // Carrier latch click + warm reassuring final chord
        scheduleAt(t0 + dur * 0.32, (w) => createTonePing(ctx, masterGain, w, 1100, 740, 0.08, 'triangle', 0.22));
        scheduleAt(t0 + dur * 0.65, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.75, 'sine', 0.22));
        break;

      // Video #2: Bathroom following Foley cues
      case 'T1_DOOR_PEEK':
        scheduleAt(t0 + 0.2, (w) => createTonePing(ctx, masterGain, w, 460, 290, 0.09, 'triangle', 0.2));
        scheduleAt(t0 + dur * 0.52, (w) => createNoiseBurst(ctx, masterGain, w, 0.14, 1500, 1.4, 0.16));
        break;
      case 'T2_THREE_INSTINCTS':
        scheduleAt(t0 + 0.12, (w) => createTonePing(ctx, masterGain, w, 523.25, 587.33, 0.14, 'sine', 0.16));
        scheduleAt(t0 + dur * 0.36, (w) => createTonePing(ctx, masterGain, w, 587.33, 659.25, 0.14, 'sine', 0.16));
        scheduleAt(t0 + dur * 0.6, (w) => createTonePing(ctx, masterGain, w, 659.25, 783.99, 0.16, 'sine', 0.16));
        break;
      case 'T3_TERRITORY_HOME':
        scheduleAt(t0 + 0.15, (w) => createNoiseBurst(ctx, masterGain, w, 0.15, 1900, 1.3, 0.16));
        scheduleAt(t0 + dur * 0.55, (w) => createTonePing(ctx, masterGain, w, 440, 520, 0.12, 'sine', 0.15));
        break;
      case 'T4_CLOSED_DOOR':
        scheduleAt(t0 + 0.35, (w) => createTonePing(ctx, masterGain, w, 210, 150, 0.08, 'triangle', 0.22));
        scheduleAt(t0 + 0.75, (w) => createTonePing(ctx, masterGain, w, 210, 150, 0.08, 'triangle', 0.2));
        break;
      case 'T5_SOCIAL_BOND':
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 392, 440, 0.55, 'sine', 0.16));
        scheduleAt(t0 + dur * 0.55, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.45, 'sine', 0.14));
        break;
      case 'T6_BATHROOM_APPEAL':
        // Gentle cool tile sparkle chime
        scheduleAt(t0 + dur * 0.32, (w) => createTonePing(ctx, masterGain, w, 784, 1046.5, 0.14, 'sine', 0.14));
        break;
      case 'T6B_FAUCET_WATER':
        // Gentle running faucet & water droplet pings
        scheduleAt(t0 + 0.12, (w) => createNoiseBurst(ctx, masterGain, w, 0.42, 2400, 1.1, 0.12));
        scheduleAt(t0 + dur * 0.25, (w) => createTonePing(ctx, masterGain, w, 980, 1480, 0.09, 'sine', 0.18));
        scheduleAt(t0 + dur * 0.52, (w) => createTonePing(ctx, masterGain, w, 1020, 1540, 0.09, 'sine', 0.17));
        scheduleAt(t0 + dur * 0.78, (w) => createTonePing(ctx, masterGain, w, 960, 1440, 0.09, 'sine', 0.15));
        break;
      case 'T7_TRUST_SUMMARY':
        scheduleAt(t0 + 0.18, (w) => createTonePing(ctx, masterGain, w, 587.33, 880, 0.36, 'sine', 0.18));
        break;
      case 'T8_WATCH_CHANGES':
        scheduleAt(t0 + 0.16, (w) => createTonePing(ctx, masterGain, w, 520, 390, 0.22, 'triangle', 0.2));
        scheduleAt(t0 + dur * 0.62, (w) => createTonePing(ctx, masterGain, w, 680, 520, 0.34, 'triangle', 0.18));
        break;
      case 'T9_VET_CLOSING':
        scheduleAt(t0 + 0.25, (w) => createTonePing(ctx, masterGain, w, 523.25, 523.25, 0.7, 'sine', 0.2));
        break;
    }
  }

  return nodes;
}

/**
 * Renders full sample-accurate stereo mixdown (narration + music + SFX)
 * using OfflineAudioContext for MP4 AAC encoding.
 */
export async function renderMixdownBuffer(
  narrationBuffer: AudioBuffer,
  cues: PhraseCue[],
  durationSec: number,
  mix: SoundMixSettings
): Promise<AudioBuffer> {
  const sampleRate = 48000;
  const totalSamples = Math.ceil(durationSec * sampleRate);
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const masterComp = offline.createDynamicsCompressor();
  masterComp.threshold.value = -3;
  masterComp.knee.value = 6;
  masterComp.ratio.value = 4;
  masterComp.connect(offline.destination);

  if (!mix.muted) {
    // Original voiceover untouched in speed/timing
    const voiceSrc = offline.createBufferSource();
    voiceSrc.buffer = narrationBuffer;
    const voiceGain = offline.createGain();
    voiceGain.gain.value = mix.narrationVolume;
    voiceSrc.connect(voiceGain);
    voiceGain.connect(masterComp);
    voiceSrc.start(0);

    if (mix.musicEnabled && mix.musicVolume > 0) {
      scheduleBackgroundMusic(offline, masterComp, 0, durationSec, mix.musicVolume);
    }
    if (mix.sfxEnabled && mix.sfxVolume > 0) {
      scheduleSceneSfx(offline, masterComp, cues, 0, mix.sfxVolume);
    }
  }

  return offline.startRendering();
}

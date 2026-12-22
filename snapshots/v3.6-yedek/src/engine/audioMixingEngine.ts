import type { SpeechInterval } from './alignmentEngine';
import type { FoleyTimelineEvent } from './masterTimelineEngine';
import type { FoleyCategory, MusicAtmosphere } from './types';

/**
 * Vet Not v3.5 — Deterministic Audio Event (Foley), Smart Background Music & 5-Channel Mixing Engine
 *
 * - 100% deterministic procedural 48 kHz stereo PCM synthesis (zero external copyright-uncertain audio).
 * - 5 independent mix channels: narration, backgroundMusic, foley, environment, transitions.
 * - Real speech-envelope ducking keeping background music ~18 dB below active speech.
 * - Preserves untouched 1.0x original ElevenLabs narration file; produces separate final mix.
 */

export const ALL_FOLEY_CATEGORIES: readonly FoleyCategory[] = [
  'doorOpen',
  'doorClose',
  'doorHandle',
  'pawTap',
  'walkStep',
  'runStep',
  'jump',
  'land',
  'waterDrop',
  'runningWater',
  'foodBowl',
  'litterContact',
  'clinicAmbience',
  'softTransition',
  'scientificAccent',
  'nailCrack',
  'whooshPop',
  'scissorSnip',
] as const;

export const ALL_MUSIC_ATMOSPHERES: readonly MusicAtmosphere[] = [
  'curious',
  'warm',
  'playful',
  'scientific',
  'calm',
  'emotional',
  'clinical',
  'urgent',
] as const;

export type AudioChannelId =
  | 'narration'
  | 'backgroundMusic'
  | 'foley'
  | 'environment'
  | 'transitions';

export interface AudioChannelConfig {
  id: AudioChannelId;
  gainLinear: number;
  fadeInSec: number;
  fadeOutSec: number;
  duckingDb: number;
  muted: boolean;
}

export interface AudioMixTargets {
  sampleRate: number;
  targetIntegratedLufsRange: readonly [number, number];
  maxTruePeakDbtp: number;
  musicOffsetBelowSpeechDb: number;
  preserveNarrationSpeed: true;
  narrationPlaybackRate: 1.0;
}

export const DEFAULT_MIX_TARGETS: AudioMixTargets = {
  sampleRate: 48000,
  targetIntegratedLufsRange: [-16, -14] as const,
  maxTruePeakDbtp: -1.0,
  musicOffsetBelowSpeechDb: -18,
  preserveNarrationSpeed: true,
  narrationPlaybackRate: 1.0,
};

export const DEFAULT_CHANNEL_CONFIGS: Record<AudioChannelId, AudioChannelConfig> = {
  narration: { id: 'narration', gainLinear: 1.0, fadeInSec: 0.0, fadeOutSec: 0.0, duckingDb: 0, muted: false },
  backgroundMusic: { id: 'backgroundMusic', gainLinear: 0.095, fadeInSec: 0.45, fadeOutSec: 0.85, duckingDb: -5.5, muted: false },
  foley: { id: 'foley', gainLinear: 0.34, fadeInSec: 0.0, fadeOutSec: 0.15, duckingDb: -1.5, muted: false },
  environment: { id: 'environment', gainLinear: 0.24, fadeInSec: 0.12, fadeOutSec: 0.25, duckingDb: -3.0, muted: false },
  transitions: { id: 'transitions', gainLinear: 0.22, fadeInSec: 0.0, fadeOutSec: 0.1, duckingDb: -2.0, muted: false },
};

const ATMOSPHERE_CHORDS: Record<MusicAtmosphere, number[]> = {
  curious: [174.61, 220.0, 196.0, 261.63], // F3, A3, G3, C4
  warm: [261.63, 220.0, 174.61, 196.0],    // C4, A3, F3, G3
  playful: [261.63, 293.66, 329.63, 392.0],
  scientific: [220.0, 246.94, 261.63, 329.63],
  calm: [174.61, 196.0, 220.0, 261.63],
  emotional: [220.0, 174.61, 261.63, 196.0],
  clinical: [196.0, 220.0, 196.0, 174.61],
  urgent: [164.81, 174.61, 164.81, 146.83],
};

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

export function linearToDb(linear: number): number {
  return linear <= 1e-7 ? -120 : Number((20 * Math.log10(linear)).toFixed(2));
}

function deterministicNoise(seed: number): number {
  const s = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (s / 0xffffffff) * 2 - 1;
}

/**
 * Computes smooth ducking envelope [duckLinear .. 1.0] sampled per block against measured speech intervals.
 */
function sampleDuckingGain(
  t: number,
  speechIntervals: SpeechInterval[],
  duckingDb: number
): number {
  if (duckingDb >= 0 || speechIntervals.length === 0) return 1.0;
  const duckLin = dbToLinear(duckingDb);
  const attack = 0.08;
  const release = 0.22;
  let speakingFactor = 0;
  for (const seg of speechIntervals) {
    if (t >= seg.start && t <= seg.end) {
      speakingFactor = 1;
      break;
    }
    if (t >= seg.start - attack && t < seg.start) {
      speakingFactor = Math.max(speakingFactor, (t - (seg.start - attack)) / attack);
    } else if (t > seg.end && t <= seg.end + release) {
      speakingFactor = Math.max(speakingFactor, 1 - (t - seg.end) / release);
    }
  }
  return 1 - speakingFactor * (1 - duckLin);
}

function addFoleyEventToStereo(
  left: Float32Array,
  right: Float32Array,
  sr: number,
  ev: FoleyTimelineEvent,
  channelGain: number
): void {
  const startIdx = Math.max(0, Math.floor(ev.timeSec * sr));
  const len = Math.max(64, Math.floor(ev.durationSec * sr));
  const endIdx = Math.min(left.length, startIdx + len);
  const g = ev.gain * channelGain;
  if (g <= 1e-5 || startIdx >= endIdx) return;

  let lp = 0;
  let lp2 = 0;

  for (let i = startIdx; i < endIdx; i++) {
    const localIdx = i - startIdx;
    const lt = localIdx / sr;
    const u = localIdx / len;
    let sample = 0;
    let pan = 0; // -1..1

    switch (ev.category) {
      case 'doorHandle': {
        const env = Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) * Math.exp(-lt * 26);
        const click1 = Math.sin(2 * Math.PI * (520 - u * 180) * lt) * env;
        const click2 = lt > 0.045 ? Math.sin(2 * Math.PI * 760 * (lt - 0.045)) * Math.exp(-(lt - 0.045) * 42) * 0.6 : 0;
        sample = (click1 + click2) * 0.85;
        pan = 0.18;
        break;
      }
      case 'doorClose': {
        const thud = Math.sin(2 * Math.PI * (125 - u * 55) * lt) * Math.exp(-lt * 16);
        const latch = lt > 0.03 ? Math.sin(2 * Math.PI * 410 * (lt - 0.03)) * Math.exp(-(lt - 0.03) * 38) * 0.35 : 0;
        sample = thud * 0.95 + latch;
        pan = 0.15;
        break;
      }
      case 'doorOpen': {
        const env = Math.sin(u * Math.PI);
        const creak = Math.sin(2 * Math.PI * (240 + u * 120) * lt) * env * 0.3;
        sample = creak;
        pan = 0.12;
        break;
      }
      case 'pawTap': {
        const env = Math.exp(-lt * 34);
        const body = Math.sin(2 * Math.PI * (260 - u * 90) * lt) * env;
        const softNoise = deterministicNoise(i * 13 + 7) * Math.exp(-lt * 50) * 0.25;
        lp = lp * 0.72 + softNoise * 0.28;
        sample = body * 0.72 + lp;
        pan = -0.08;
        break;
      }
      case 'walkStep':
      case 'runStep': {
        const decay = ev.category === 'runStep' ? 42 : 30;
        const baseF = ev.category === 'runStep' ? 210 : 175;
        const env = Math.exp(-lt * decay);
        sample = Math.sin(2 * Math.PI * baseF * lt) * env * 0.65;
        pan = (localIdx % 2 === 0 ? -0.1 : 0.1);
        break;
      }
      case 'jump':
      case 'land': {
        const f = ev.category === 'jump' ? 180 + u * 160 : 150 - u * 70;
        sample = Math.sin(2 * Math.PI * f * lt) * Math.exp(-lt * 20) * 0.7;
        break;
      }
      case 'waterDrop': {
        // Classic upward bubble-chirp resonance
        const env = Math.exp(-lt * 32);
        const freq = 920 + u * 620;
        sample = Math.sin(2 * Math.PI * freq * lt) * env * 0.78;
        pan = -0.14;
        break;
      }
      case 'runningWater': {
        // Band-shaped deterministic soft stream shimmer with smooth fade in/out
        const fade = Math.min(1, lt / 0.18) * Math.min(1, (ev.durationSec - lt) / 0.25);
        const n = deterministicNoise(i * 31 + 19);
        lp = lp * 0.80 + n * 0.20;
        lp2 = lp2 * 0.94 + lp * 0.06;
        const band = (lp - lp2) * 2.4;
        const ripple = 0.82 + 0.18 * Math.sin(2 * Math.PI * 5.2 * lt);
        sample = band * fade * ripple * 0.42;
        pan = -0.16;
        break;
      }
      case 'foodBowl': {
        sample = Math.sin(2 * Math.PI * 1120 * lt) * Math.exp(-lt * 24) * 0.55;
        break;
      }
      case 'litterContact': {
        const n = deterministicNoise(i * 17 + 3);
        lp = lp * 0.65 + n * 0.35;
        sample = lp * Math.sin(u * Math.PI) * 0.45;
        break;
      }
      case 'clinicAmbience': {
        const fade = Math.min(1, lt / 0.35) * Math.min(1, (ev.durationSec - lt) / 0.45);
        const pad =
          Math.sin(2 * Math.PI * 261.63 * lt) * 0.35 +
          Math.sin(2 * Math.PI * 329.63 * lt) * 0.25 +
          Math.sin(2 * Math.PI * 392.0 * lt) * 0.18;
        sample = pad * fade * 0.32;
        break;
      }
      case 'softTransition': {
        const env = Math.sin(u * Math.PI);
        const n = deterministicNoise(i * 23 + 11);
        lp = lp * 0.88 + n * 0.12;
        sample = lp * env * 0.48;
        pan = (u - 0.5) * 0.35;
        break;
      }
      case 'scientificAccent': {
        const env = Math.sin(Math.min(1, u * 10) * Math.PI * 0.5) * Math.exp(-lt * 7.5);
        const tone =
          Math.sin(2 * Math.PI * 523.25 * lt) * 0.65 +
          Math.sin(2 * Math.PI * 783.99 * lt) * 0.35;
        sample = tone * env * 0.52;
        pan = 0.06;
        break;
      }
      case 'nailCrack': {
        // Short crisp "çat" crack at 0.3s: transient snap + woody mid-pop
        const snap = deterministicNoise(i * 41 + 9) * Math.exp(-lt * 88) * 0.85;
        const crackTone =
          (Math.sin(2 * Math.PI * (940 - u * 480) * lt) * 0.65 +
            Math.sin(2 * Math.PI * (1820 - u * 920) * lt) * 0.35) *
          Math.exp(-lt * 46);
        sample = (snap + crackTone) * 0.72;
        pan = -0.1;
        break;
      }
      case 'whooshPop': {
        // Very light card transition whoosh + gentle pop
        const env = Math.sin(u * Math.PI);
        const n = deterministicNoise(i * 29 + 5);
        lp = lp * 0.86 + n * 0.14;
        const whoosh = lp * env * 0.34;
        const pop =
          Math.sin(2 * Math.PI * (340 + Math.min(1, u * 2.2) * 260) * lt) *
          Math.exp(-lt * 32) *
          0.32;
        sample = whoosh + pop;
        pan = (u - 0.5) * 0.25;
        break;
      }
      case 'scissorSnip': {
        // Crisp light metallic snip sound for nail clipper cue
        const blade = Math.sin(2 * Math.PI * (2450 - u * 850) * lt) * Math.exp(-lt * 52);
        const click = deterministicNoise(i * 37 + 13) * Math.exp(-lt * 75) * 0.38;
        sample = (blade * 0.55 + click) * 0.55;
        pan = 0.08;
        break;
      }
    }

    const lg = Math.sqrt(0.5 * (1 - pan));
    const rg = Math.sqrt(0.5 * (1 + pan));
    left[i] += sample * g * lg;
    right[i] += sample * g * rg;
  }
}

export interface RenderedStemStats {
  channel: AudioChannelId;
  peakLinear: number;
  peakDbfs: number;
  rmsDbfs: number;
  muted: boolean;
}

export interface AccompanimentRenderResult {
  sampleRate: number;
  durationSec: number;
  left: Float32Array;
  right: Float32Array;
  channelStats: RenderedStemStats[];
  foleyEventsRendered: number;
}

function measureChannelStats(
  channel: AudioChannelId,
  left: Float32Array,
  right: Float32Array,
  muted: boolean
): RenderedStemStats {
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < left.length; i++) {
    const al = Math.abs(left[i]);
    const ar = Math.abs(right[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
    sumSq += left[i] * left[i] + right[i] * right[i];
  }
  const rms = Math.sqrt(sumSq / Math.max(1, left.length * 2));
  return {
    channel,
    peakLinear: Number(peak.toFixed(5)),
    peakDbfs: linearToDb(peak),
    rmsDbfs: linearToDb(rms),
    muted,
  };
}

/**
 * Renders the complete deterministic stereo accompaniment mixdown:
 *   backgroundMusic (with real speech-interval ducking) + foley + environment + transitions
 * Returns per-channel peak/RMS stats so audio-audit JSON reflects REAL measured signal energy.
 */
export function renderDeterministicAccompanimentStereo(params: {
  durationSec: number;
  sampleRate?: number;
  musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }>;
  foleyEvents: FoleyTimelineEvent[];
  speechIntervals: SpeechInterval[];
  channels?: Record<AudioChannelId, AudioChannelConfig>;
}): AccompanimentRenderResult {
  const sr = params.sampleRate ?? DEFAULT_MIX_TARGETS.sampleRate;
  const totalSamples = Math.ceil(params.durationSec * sr);
  const cfg = params.channels ?? DEFAULT_CHANNEL_CONFIGS;

  const musicL = new Float32Array(totalSamples);
  const musicR = new Float32Array(totalSamples);
  const foleyL = new Float32Array(totalSamples);
  const foleyR = new Float32Array(totalSamples);
  const envL = new Float32Array(totalSamples);
  const envR = new Float32Array(totalSamples);
  const trL = new Float32Array(totalSamples);
  const trR = new Float32Array(totalSamples);

  // 1. Smart Background Music (gentle marimba/sine arpeggio + soft warm pad, ducked to speech)
  if (!cfg.backgroundMusic.muted && cfg.backgroundMusic.gainLinear > 0) {
    const stepSec = 0.75;
    const totalSteps = Math.ceil(params.durationSec / stepSec);
    for (let s = 0; s < totalSteps; s++) {
      const noteStart = s * stepSec;
      const seg =
        params.musicSegments.find((m) => noteStart >= m.startTime && noteStart < m.endTime) ??
        params.musicSegments[0];
      const atmo: MusicAtmosphere = seg?.atmosphere ?? 'curious';
      const roots = ATMOSPHERE_CHORDS[atmo];
      const root = roots[Math.floor(s / 4) % roots.length];
      const intervals = [1, 1.25, 1.5, 1.25];
      const freq = root * intervals[s % intervals.length] * (s % 8 === 0 ? 1 : 2);
      const startIdx = Math.floor(noteStart * sr);
      const noteLen = Math.floor(0.68 * sr);
      const endIdx = Math.min(totalSamples, startIdx + noteLen);
      const pan = (s % 2 === 0 ? -0.14 : 0.14);
      const lg = Math.sqrt(0.5 * (1 - pan));
      const rg = Math.sqrt(0.5 * (1 + pan));

      for (let i = startIdx; i < endIdx; i++) {
        const lt = (i - startIdx) / sr;
        const env = Math.min(1, lt / 0.04) * Math.exp(-lt * 4.4);
        const val =
          (Math.sin(2 * Math.PI * freq * lt) * 0.28 +
            Math.sin(2 * Math.PI * root * lt) * 0.14) *
          env;
        musicL[i] += val * lg;
        musicR[i] += val * rg;
      }
    }

    // Apply master channel gain, smooth fade-in/out, and speech-envelope ducking
    const duckBlock = 128;
    for (let i = 0; i < totalSamples; i += duckBlock) {
      const t = i / sr;
      const fadeIn =
        cfg.backgroundMusic.fadeInSec > 0 ? Math.min(1, t / cfg.backgroundMusic.fadeInSec) : 1;
      const fadeOut =
        cfg.backgroundMusic.fadeOutSec > 0
          ? Math.min(1, Math.max(0, (params.durationSec - t) / cfg.backgroundMusic.fadeOutSec))
          : 1;
      const duck = sampleDuckingGain(t, params.speechIntervals, cfg.backgroundMusic.duckingDb);
      const gain = cfg.backgroundMusic.gainLinear * fadeIn * fadeOut * duck;
      const lim = Math.min(totalSamples, i + duckBlock);
      for (let j = i; j < lim; j++) {
        musicL[j] *= gain;
        musicR[j] *= gain;
      }
    }
  }

  // 2. Route Foley events to foley / environment / transitions channels
  let renderedCount = 0;
  for (const ev of params.foleyEvents) {
    if (ev.category === 'softTransition' || ev.category === 'whooshPop') {
      if (!cfg.transitions.muted) {
        addFoleyEventToStereo(trL, trR, sr, ev, cfg.transitions.gainLinear);
        renderedCount++;
      }
    } else if (ev.category === 'runningWater' || ev.category === 'clinicAmbience') {
      if (!cfg.environment.muted) {
        addFoleyEventToStereo(envL, envR, sr, ev, cfg.environment.gainLinear);
        renderedCount++;
      }
    } else {
      if (!cfg.foley.muted) {
        addFoleyEventToStereo(foleyL, foleyR, sr, ev, cfg.foley.gainLinear);
        renderedCount++;
      }
    }
  }

  // Sum stems into final stereo accompaniment bus
  const outL = new Float32Array(totalSamples);
  const outR = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    outL[i] = Math.max(-0.98, Math.min(0.98, musicL[i] + foleyL[i] + envL[i] + trL[i]));
    outR[i] = Math.max(-0.98, Math.min(0.98, musicR[i] + foleyR[i] + envR[i] + trR[i]));
  }

  return {
    sampleRate: sr,
    durationSec: params.durationSec,
    left: outL,
    right: outR,
    channelStats: [
      measureChannelStats('backgroundMusic', musicL, musicR, cfg.backgroundMusic.muted),
      measureChannelStats('foley', foleyL, foleyR, cfg.foley.muted),
      measureChannelStats('environment', envL, envR, cfg.environment.muted),
      measureChannelStats('transitions', trL, trR, cfg.transitions.muted),
    ],
    foleyEventsRendered: renderedCount,
  };
}

/**
 * Encodes stereo Float32Array buffers into a standard 16-bit PCM WAV byte buffer.
 */
export function encodeStereoWavPcm16(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Uint8Array {
  const numFrames = Math.min(left.length, right.length);
  const bytesPerSample = 2;
  const numChannels = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let off = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(off, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    off += 2;
    view.setInt16(off, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    off += 2;
  }

  return new Uint8Array(buffer);
}

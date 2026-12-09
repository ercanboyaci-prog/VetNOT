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

  for (const cue of cues) {
    const dur = Math.max(0.5, cue.end - cue.start);
    const t0 = cue.start;

    switch (cue.sceneId) {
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

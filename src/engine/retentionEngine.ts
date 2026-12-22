import type { PhraseCue } from './types';

/**
 * Vet Not — Retention Engine v3.0
 * Flexible deterministic pacing guidelines balanced with natural Turkish narration.
 */

export const RETENTION_PACING_TARGETS = {
  microAnimationSec: [0.5, 1.5] as const,
  visualEventSec: [1.5, 3.0] as const,
  cameraChangeSec: [3.0, 5.0] as const,
  sceneChangeSec: [4.0, 7.0] as const,
  patternInterruptSec: [5.0, 8.0] as const,
  defaultVideoDurationSec: [35, 42] as const,
  maxVideoDurationSec: 48,
} as const;

export const CHANNEL_DATA_V364_PACING_TARGETS = {
  defaultVideoDurationSec: [22, 30] as const,
  maxVideoDurationSec: 36,
  recommendedSceneDurationSec: [3, 6] as const,
  hardMinSceneDurationSec: 1.5,
  hookMaxSec: 3.0,
  criticalClinicalMaxSec: 18.0,
  criticalClinicalMaxRatio: 0.6,
  commentCtaMaxSec: 22.0,
  closingSeriesBridgeSec: [2, 3] as const,
  maxCardWords: 6,
  defaultSubtitleY: 1300,
  subtitleYRange: [1150, 1400] as const,
} as const;

export interface RetentionPulse {
  /** 0..1 gentle rhythmic pulse every ~1.0s for micro-animations */
  microPulse: number;
  /** Integer index incrementing every ~2.2s for secondary visual events */
  eventStep: number;
  /** 0..1 ease within the current ~2.2s event beat */
  eventProgress: number;
  /** 0..1 soft highlight flare every ~6.5s for pattern interrupt accents */
  patternInterrupt: number;
}

export function evaluateRetentionPulse(absTime: number): RetentionPulse {
  const t = Math.max(0, absTime);
  const microPulse = 0.5 + 0.5 * Math.sin((t / 1.05) * Math.PI * 2);
  const eventInterval = 2.2;
  const eventStep = Math.floor(t / eventInterval);
  const eventProgress = (t % eventInterval) / eventInterval;

  const piInterval = 6.5;
  const piPhase = (t % piInterval) / piInterval;
  const patternInterrupt = piPhase < 0.14 ? Math.sin((piPhase / 0.14) * Math.PI) : 0;

  return {
    microPulse,
    eventStep,
    eventProgress,
    patternInterrupt,
  };
}

export interface PacingAnalysis {
  avgSceneDurationSec: number;
  minSceneDurationSec: number;
  maxSceneDurationSec: number;
  longScenesCount: number;
  tooFastScenesCount: number;
}

export function analyzeCuePacing(cues: PhraseCue[]): PacingAnalysis {
  if (cues.length === 0) {
    return {
      avgSceneDurationSec: 0,
      minSceneDurationSec: 0,
      maxSceneDurationSec: 0,
      longScenesCount: 0,
      tooFastScenesCount: 0,
    };
  }
  const durs = cues.map((c) => Math.max(0, c.end - c.start));
  const sum = durs.reduce((a, b) => a + b, 0);
  return {
    avgSceneDurationSec: Number((sum / durs.length).toFixed(2)),
    minSceneDurationSec: Number(Math.min(...durs).toFixed(2)),
    maxSceneDurationSec: Number(Math.max(...durs).toFixed(2)),
    // Scenes > 9.5s without sub-events risk losing attention on mobile
    longScenesCount: durs.filter((d) => d > 9.5).length,
    tooFastScenesCount: durs.filter((d) => d < 1.8).length,
  };
}

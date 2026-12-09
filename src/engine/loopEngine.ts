import { inferContentType } from './hookEngine';
import type { VideoProjectSpec } from './types';

/**
 * Vet Not — Loop Engine v3.0
 * Analyzes opening and closing scenes to seamlessly bridge loop-friendly videos
 * back to frame 0 without black screens, long outros, or removing clinical safety notes.
 */

export interface LoopAnalysis {
  loopable: boolean;
  reasonTr: string;
  bridgeWindowSec: number;
  audioFadeOutSec: number;
  preservesClinicalWarning: boolean;
}

export const DEFAULT_LOOP_BRIDGE_SEC = 0.85;

export function analyzeVideoLoop(spec: VideoProjectSpec): LoopAnalysis {
  const contentType = inferContentType(spec);
  if (contentType === 'emergency') {
    return {
      loopable: false,
      reasonTr: 'Acil klinik uyarı videolarında mesajın net kalması için döngü geçişi kapalıdır.',
      bridgeWindowSec: 0,
      audioFadeOutSec: 0.25,
      preservesClinicalWarning: true,
    };
  }

  const loopable = spec.loopable ?? contentType === 'normalBehavior';
  return {
    loopable,
    reasonTr: loopable
      ? 'Son sahne son 0,85 saniyede aralık banyo kapısı ve meraklı kedi kadrajına yumuşakça bağlanır; klinik uyarı korunur.'
      : 'Bu video için açık kapanış seçilmiştir; klinik uyarı korunur.',
    bridgeWindowSec: loopable ? DEFAULT_LOOP_BRIDGE_SEC : 0,
    audioFadeOutSec: loopable ? 0.18 : 0.25,
    preservesClinicalWarning: true,
  };
}

/**
 * Returns 0..1 visual blend weight during the final `bridgeWindowSec` of the last scene.
 * Zero before the bridge starts so the clinical message stays crisp and readable.
 */
export function getLoopTransitionWeight(
  absTime: number,
  totalDuration: number,
  loopable: boolean,
  bridgeWindowSec = DEFAULT_LOOP_BRIDGE_SEC
): number {
  if (!loopable || bridgeWindowSec <= 0 || totalDuration <= bridgeWindowSec) return 0;
  const start = totalDuration - bridgeWindowSec;
  if (absTime <= start) return 0;
  const raw = Math.min(1, Math.max(0, (absTime - start) / bridgeWindowSec));
  // Smooth S-curve so exit into frame 0 feels continuous, never flashing black
  return raw * raw * (3 - 2 * raw);
}

import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawWallClockAsset,
  drawWindowAsset,
} from './environmentAssets';
import { formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import {
  evaluateNormalizedPhase,
  resolveScenePhaseProgress,
  type ScenePhaseSchedule,
  type SceneTimingContext,
} from './masterTimelineEngine';
import type { CanonicalCharacterDirection } from '../characters/direction/characterDirectionContract';
import type {
  CatFlehmenResponseSceneId,
  CharacterDirectionMode,
  SceneId,
  TextStyleSettings,
} from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

/**
 * M1 V3.7 per-scene configurable normalized phase schedules for `catFlehmenResponse`.
 * Physical motion cycles (blink/breathing/sway/aroma wisps) remain driven by globalTime `t`.
 */
export const CAT_FLEHMEN_SCENE_DIRECTIONS: Record<
  CatFlehmenResponseSceneId,
  CanonicalCharacterDirection
> = {
  CFR1_HOOK: 'leftSide',
  CFR2_NOT_DISGUST: 'leftSide',
  CFR3_CURIOSITY: 'frontThreeQuarterLeft',
  CFR4_SCENT_ORGAN: 'frontThreeQuarterLeft',
  CFR5_FLEHMEN_NAME: 'leftSide',
  CFR6_VET_WARNING: 'frontThreeQuarterRight',
  CFR7_COMMENT_CTA: 'frontThreeQuarterLeft',
  CFR8_FOLLOW_SHARE: 'frontThreeQuarterRight',
};

export const CAT_FLEHMEN_PHASE_SCHEDULES: Record<CatFlehmenResponseSceneId, ScenePhaseSchedule> = {
  CFR1_HOOK: {
    entrance: { start: 0.0, end: 0.2 },
    mainAction: { start: 0.0, end: 1.0 },
  },
  CFR2_NOT_DISGUST: {
    entrance: { start: 0.0, end: 0.095 },
    mainAction: { start: 0.095, end: 1.0 },
  },
  CFR3_CURIOSITY: {
    entrance: { start: 0.0, end: 0.088 },
    mainAction: { start: 0.088, end: 1.0 },
  },
  CFR4_SCENT_ORGAN: {
    entrance: { start: 0.0, end: 0.038 },
    explanation: { start: 0.038, end: 1.0 },
  },
  CFR5_FLEHMEN_NAME: {
    entrance: { start: 0.0, end: 0.052 },
    mainAction: { start: 0.236, end: 0.794 },
  },
  CFR6_VET_WARNING: {
    entrance: { start: 0.0, end: 0.028 },
    explanation: { start: 0.023, end: 0.489 },
    hold: { start: 0.727, end: 1.0 },
  },
  CFR7_COMMENT_CTA: {
    entrance: { start: 0.0, end: 0.046 },
    mainAction: { start: 0.719, end: 1.0 },
  },
  CFR8_FOLLOW_SHARE: {
    entrance: { start: 0.0, end: 0.032 },
    hold: { start: 0.032, end: 1.0 },
  },
};

export const CFR_WARNING_ROW_THRESHOLDS = [0.023, 0.334, 0.489] as const;

export function getCatFlehmenSceneTimingState(
  sceneId: CatFlehmenResponseSceneId,
  timingCtx: SceneTimingContext
) {
  const schedule = CAT_FLEHMEN_PHASE_SCHEDULES[sceneId];
  const p = timingCtx.normalizedProgress;
  const entrance = schedule.entrance
    ? evaluateNormalizedPhase(p, schedule.entrance, 'entrance')
    : { phase: 'entrance' as const, active: false, started: true, completed: true, progress: 1 };
  const entryFade = evaluateNormalizedPhase(p, { start: 0, end: 0.04 }, 'entrance');
  const mainAction = schedule.mainAction
    ? resolveScenePhaseProgress(timingCtx, schedule, 'mainAction')
    : null;
  const hold = schedule.hold
    ? resolveScenePhaseProgress(timingCtx, schedule, 'hold')
    : null;
  return {
    sceneId,
    sceneDuration: timingCtx.sceneDuration,
    localTime: timingCtx.localTime,
    normalizedProgress: p,
    entranceProgress: entrance.progress,
    entryFadeProgress: entryFade.progress,
    entryFadeActive: p < 0.04,
    timerBarFraction: sceneId === 'CFR5_FLEHMEN_NAME' ? (mainAction?.progress ?? 0) : 0,
    warningRowsActive:
      sceneId === 'CFR6_VET_WARNING'
        ? CFR_WARNING_ROW_THRESHOLDS.map((thr) => p >= thr)
        : [],
    urgentPulseActive: sceneId === 'CFR6_VET_WARNING' ? Boolean(hold?.started) : false,
    ctaPulseActive: sceneId === 'CFR7_COMMENT_CTA' ? Boolean(mainAction?.started) : false,
  };
}

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards and rugs have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_FLEHMEN_SCENE_SET = new Set<string>([
  'CFR1_HOOK',
  'CFR2_NOT_DISGUST',
  'CFR3_CURIOSITY',
  'CFR4_SCENT_ORGAN',
  'CFR5_FLEHMEN_NAME',
  'CFR6_VET_WARNING',
  'CFR7_COMMENT_CTA',
  'CFR8_FOLLOW_SHARE',
]);

export function isCatFlehmenResponseScene(sceneId: SceneId): sceneId is CatFlehmenResponseSceneId {
  return CAT_FLEHMEN_SCENE_SET.has(sceneId);
}

export const CAT_FLEHMEN_RESPONSE_BOTTOM_CALLOUTS: Partial<
  Record<
    CatFlehmenResponseSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CFR1_HOOK: {
    line1: 'Kediniz koklayınca',
    highlight: 'neden ağzını açık tutuyor?',
    variant: 'info',
  },
  CFR2_NOT_DISGUST: {
    line1: 'Kokudan iğrendiği için',
    highlight: 'yaptığını sanmayın.',
    variant: 'safe',
  },
  CFR3_CURIOSITY: {
    line1: 'Bunun arkasında',
    highlight: 'çok ilginç bir neden var.',
    variant: 'info',
  },
  CFR4_SCENT_ORGAN: {
    line1: 'Özel koku organıyla',
    highlight: 'kokuyu yakından inceler.',
    variant: 'safe',
  },
  CFR5_FLEHMEN_NAME: {
    line1: 'Bu Flehmen tepkisidir,',
    highlight: 'birkaç saniye sürer.',
    variant: 'safe',
  },
  CFR6_VET_WARNING: {
    line1: 'Sürekli açık ağız veya salya',
    highlight: 'varsa veterinere başvurun.',
    variant: 'warning',
  },
  CFR7_COMMENT_CTA: {
    line1: 'Sizin kediniz de',
    highlight: 'bu yüzü yapıyor mu?',
    variant: 'info',
  },
  CFR8_FOLLOW_SHARE: {
    line1: 'Vet Not’u takip edin,',
    highlight: 'kedi sevenlere gönderin!',
    variant: 'safe',
  },
};

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function backOut(t: number): number {
  const x = clamp(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function fittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: TextStyleSettings,
  weight: number,
  basePx: number,
  minPx = 22
): void {
  let px = basePx;
  ctx.font = fontStr(style, weight, px);
  const w = ctx.measureText(text).width;
  if (w > maxWidth && maxWidth > 0) {
    px = Math.max(minPx, Math.floor(px * (maxWidth / w)));
    ctx.font = fontStr(style, weight, px);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawInkCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string = P.ink,
  lineWidth = 4.5,
  shadowOffset = 7
): void {
  if (shadowOffset > 0) {
    ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
    roundedRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  if (lineWidth > 0) {
    ctx.lineWidth = lineWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function drawHomeBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  drawRugAsset(ctx, SAFE_CX, floorY + 95, 360, 74);
  drawWindowAsset(ctx, 120, 580, 200, 240, { arched: true, castBeam: false });
  drawCabinetAsset(ctx, 845, floorY, 0.86);
  drawPlantAsset(ctx, 882, floorY, 0.82);
  renderSoftDirectionalLight(ctx, 260, 340, 760);
}

function drawClinicBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'clinic', { floorY, wainscoting: true });
  drawRugAsset(ctx, SAFE_CX, floorY + 95, 340, 70);
  drawWallClockAsset(ctx, 185, 650, 56);
}

/** Cozy orange/teal scented yarn/cushion prop on the floor beside the cat. */
function drawScentedToy(ctx: CanvasRenderingContext2D, cx: number, groundY: number, t: number): void {
  withSafeContext(ctx, (c) => {
    // Contact shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.18)';
    c.beginPath();
    c.ellipse(cx + 3, groundY + 4, 42, 11, 0, 0, Math.PI * 2);
    c.fill();

    // Soft teal felt shoe/ball toy
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    c.beginPath();
    c.arc(cx, groundY - 26, 28, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Inner stripes
    c.strokeStyle = '#99F6E4';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx - 5, groundY - 24, 18, -0.8, 1.4);
    c.stroke();
    c.beginPath();
    c.arc(cx + 8, groundY - 29, 14, 1.2, 3.3);
    c.stroke();

    // Cute tiny felt ear/tag
    c.fillStyle = '#FBBF24';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(cx + 22, groundY - 48, 12, 7, -0.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Animated rising teal aroma wisps
    c.strokeStyle = '#059669';
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (t * 1.6 + i * 0.33) % 1;
      const baseX = cx - 22 + i * 22;
      const y0 = groundY - 62 - phase * 110;
      const wave = Math.sin(phase * Math.PI * 2 + i) * 10;
      c.globalAlpha = (1 - phase) * 0.85;
      c.beginPath();
      c.moveTo(baseX, y0 + 26);
      c.quadraticCurveTo(baseX + wave, y0 + 12, baseX - wave * 0.5, y0);
      c.stroke();
    }
    c.globalAlpha = 1;
  });
}

function drawRedCrossMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string = '#DC2626'): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineWidth = 12;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - size, cy - size);
    c.lineTo(cx + size, cy + size);
    c.moveTo(cx + size, cy - size);
    c.lineTo(cx - size, cy + size);
    c.stroke();
  });
}

function drawAlertTriangle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: string = '#F59E0B'): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx, cy - size);
    c.lineTo(cx + size * 0.95, cy + size * 0.78);
    c.lineTo(cx - size * 0.95, cy + size * 0.78);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = P.ink;
    roundedRectPath(c, cx - 3, cy - size * 0.34, 6, size * 0.56, 3);
    c.fill();
    c.beginPath();
    c.arc(cx, cy + size * 0.45, 3.8, 0, Math.PI * 2);
    c.fill();
  });
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string = '#F59E0B'): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(cx, cy - r);
    c.quadraticCurveTo(cx + r * 0.2, cy - r * 0.2, cx + r, cy);
    c.quadraticCurveTo(cx + r * 0.2, cy + r * 0.2, cx, cy + r);
    c.quadraticCurveTo(cx - r * 0.2, cy + r * 0.2, cx - r, cy);
    c.quadraticCurveTo(cx - r * 0.2, cy - r * 0.2, cx, cy - r);
    c.closePath();
    c.fill();
  });
}

/** Cute clean vector close-up badge illustrating the open-mouth Flehmen gape. */
function drawFlehmenFaceBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, t: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.beginPath();
    c.arc(cx + 4, cy + 5, r, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#ECFDF5';
    c.strokeStyle = '#0F766E';
    c.lineWidth = 4.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Mini cat ears
    const earCol = '#F59E0B';
    c.fillStyle = earCol;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - r * 0.45, cy - r * 0.12);
    c.lineTo(cx - r * 0.56, cy - r * 0.66);
    c.lineTo(cx - r * 0.12, cy - r * 0.42);
    c.closePath();
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(cx + r * 0.45, cy - r * 0.12);
    c.lineTo(cx + r * 0.56, cy - r * 0.66);
    c.lineTo(cx + r * 0.12, cy - r * 0.42);
    c.closePath();
    c.fill();
    c.stroke();

    // Round cat head
    c.fillStyle = earCol;
    c.beginPath();
    c.arc(cx, cy + r * 0.04, r * 0.54, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // White muzzle patch
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(cx, cy + r * 0.24, r * 0.28, r * 0.22, 0, 0, Math.PI * 2);
    c.fill();

    // Focused wide eyes
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(cx - r * 0.22, cy - r * 0.05, r * 0.075, 0, Math.PI * 2);
    c.arc(cx + r * 0.22, cy - r * 0.05, r * 0.075, 0, Math.PI * 2);
    c.fill();

    // Pink nose
    c.fillStyle = '#FB7185';
    c.beginPath();
    c.moveTo(cx - r * 0.08, cy + r * 0.09);
    c.lineTo(cx + r * 0.08, cy + r * 0.09);
    c.lineTo(cx, cy + r * 0.17);
    c.closePath();
    c.fill();

    // Distinct cute open mouth ("o" / slightly curled upper lip gap)
    const pulse = 1 + Math.sin(t * 5) * 0.08;
    c.fillStyle = '#7F1D1D';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(cx, cy + r * 0.30, r * 0.13 * pulse, r * 0.115 * pulse, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Tiny pink tongue tip
    c.fillStyle = '#FDA4AF';
    c.beginPath();
    c.ellipse(cx, cy + r * 0.36, r * 0.075, r * 0.04, 0, 0, Math.PI * 2);
    c.fill();
  });
}

/**
 * Clean schematic side-profile cat head showing scent flowing into mouth
 * and reaching the highlighted special scent organ on the roof of the mouth.
 */
function drawPalateOrganDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    // Inner light background frame
    drawInkCard(c, cx - 392, cy - 88, 784, 178, 22, '#F0FDFA', '#0F766E', 3.2, 0);

    // Subtle schematic head profile centered slightly right (cx - 40)
    const hx = cx - 95;
    const hy = cy + 6;

    // Ear
    c.fillStyle = '#FCD34D';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(hx - 46, hy - 22);
    c.lineTo(hx - 24, hy - 74);
    c.lineTo(hx + 8, hy - 42);
    c.closePath();
    c.fill();
    c.stroke();

    // Head silhouette facing LEFT (muzzle pointing left toward scent dots)
    c.fillStyle = '#FDE68A';
    c.beginPath();
    c.ellipse(hx + 18, hy, 78, 56, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Snout / open mouth wedge on left
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.moveTo(hx - 44, hy - 14);
    c.lineTo(hx - 90, hy - 4);
    c.lineTo(hx - 82, hy + 18);
    c.lineTo(hx - 30, hy + 12);
    c.closePath();
    c.fill();
    c.stroke();

    // Open mouth interior (roof of mouth)
    c.fillStyle = '#FECDD3';
    c.beginPath();
    c.moveTo(hx - 80, hy + 18);
    c.lineTo(hx - 14, hy + 14);
    c.lineTo(hx - 74, hy + 38);
    c.closePath();
    c.fill();
    c.stroke();

    // Eye
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(hx - 12, hy - 20, 7.5, 0, Math.PI * 2);
    c.fill();

    // Nose tip
    c.fillStyle = '#FB7185';
    c.beginPath();
    c.arc(hx - 89, hy - 3, 7, 0, Math.PI * 2);
    c.fill();

    // Highlighted special scent organ on the roof of the mouth!
    const glow = 0.55 + Math.sin(t * 5) * 0.25;
    c.fillStyle = `rgba(15, 118, 110, ${glow * 0.45})`;
    c.beginPath();
    c.arc(hx - 10, hy + 6, 26, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#0F766E';
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(hx - 10, hy + 6, 17, 10, -0.15, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Animated dashed scent trail going into mouth & UP to the palate organ
    c.strokeStyle = '#059669';
    c.lineWidth = 3.5;
    c.setLineDash([7, 6]);
    c.lineDashOffset = -t * 28;
    c.beginPath();
    c.moveTo(hx - 155, hy + 34);
    c.quadraticCurveTo(hx - 110, hy + 30, hx - 70, hy + 26);
    c.quadraticCurveTo(hx - 40, hy + 22, hx - 14, hy + 8);
    c.stroke();
    c.setLineDash([]);

    // Floating teal aroma dots moving left-to-right into mouth
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.7 + i * 0.25) % 1;
      const dx = hx - 175 + p * 120;
      const dy = hy + 32 - Math.sin(p * Math.PI) * 10 - (p > 0.7 ? (p - 0.7) * 55 : 0);
      c.fillStyle = i % 2 === 0 ? '#059669' : '#0EA5E9';
      c.globalAlpha = 1 - p * 0.35;
      c.beginPath();
      c.arc(dx, dy, 5.5, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Leader line pointing cleanly to right-side explanation callout
    c.strokeStyle = '#0F766E';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(hx + 8, hy + 4);
    c.lineTo(cx + 26, hy - 14);
    c.lineTo(cx + 66, hy - 14);
    c.stroke();
    c.fillStyle = '#0F766E';
    c.beginPath();
    c.arc(hx + 8, hy + 4, 5, 0, Math.PI * 2);
    c.fill();

    // Right-side clean explanatory pill
    drawInkCard(c, cx + 68, cy - 58, 296, 116, 18, '#FFFFFF', '#0F766E', 3.2, 3);
    c.fillStyle = '#065F46';
    fittedText(c, 'ÖZEL KOKU NOKTASI', cx + 216, cy - 26, 268, style, 900, 27, 20);
    c.fillStyle = P.ink;
    fittedText(c, 'Ağız üst kısmında', cx + 216, cy + 10, 268, style, 800, 25, 19);
    c.fillStyle = '#0F766E';
    fittedText(c, 'detaylı koku analizi', cx + 216, cy + 38, 268, style, 800, 23, 18);
  });
}

// ============================================================================
// SCENE 1 — CFR1_HOOK (0.00 – 3.52s)
// "Kediniz bir şeyi kokladıktan sonra ağzını açık mı tutuyor?"
// ============================================================================
function renderCFR1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(t / 3.52);
  const pop = timingCtx
    ? backOut(resolveScenePhaseProgress(timingCtx, CAT_FLEHMEN_PHASE_SCHEDULES.CFR1_HOOK, 'entrance').progress)
    : backOut(clamp(progress / 0.2));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    // Scented toy placed cleanly left of the cat
    drawScentedToy(c, 265, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'surprise',
      gazeX: -0.7,
      gazeY: 0.1,
    });
    drawAnimatedVetNotCat(
      c,
      485,
      floorY + 14,
      2.02,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR1_HOOK, pose: 'sit', renderTime: t }
        : undefined
    );

    // Owner on right curiously watching
    const ownerPose = evaluateHumanMotion('surprised', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 815, floorY + 8, 1.82, -1, ownerPose);

    // Floating cute Flehmen open-mouth close-up bubble cleanly below window sill (820) and above toy wisps
    drawFlehmenFaceBadge(c, 255, 912 + Math.sin(t * 3.5) * 5, 66, t);

    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FFFBEB', P.teal, 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, P.teal, P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'AĞZINI AÇIK MI TUTUYOR?', 0, -66, 740, style, 900, 42, 28);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Kokladıktan Sonraki O Şaşkın Yüz', 0, 14, 760, style, 900, 42, 28);
      hc.fillStyle = '#0F766E';
      fittedText(hc, 'Sebebi sandığınızdan çok ilginç!', 0, 74, 760, style, 800, 32, 24);
    });
  });
}

// ============================================================================
// SCENE 2 — CFR2_NOT_DISGUST (3.52 – 5.89s)
// "Sakın kokudan iğrendiğini sanmayın."
// ============================================================================
function renderCFR2NotDisgust(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 3.52;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 2.37);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR2_NOT_DISGUST', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawScentedToy(c, 265, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'curiosity',
      gazeX: -0.6,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      485,
      floorY + 14,
      2.0,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR2_NOT_DISGUST, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 815, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 344);
      cc.scale(pop, pop);
      drawInkCard(cc, -424, -124, 848, 248, 28, '#FEF2F2', '#DC2626', 5.5, 10);
      drawRedCrossMark(cc, 0, -56, 34, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'İĞRENME DEĞİL!', 0, 22, 760, style, 900, 48, 32);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Sakın kötü koku yüzünden sanmayın', 0, 78, 760, style, 800, 32, 24);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 3 — CFR3_CURIOSITY (5.89 – 8.44s)
// "Çünkü bunun çok ilginç bir nedeni var."
// ============================================================================
function renderCFR3Curiosity(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 5.89;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 2.55);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR3_CURIOSITY', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawScentedToy(c, 265, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'happiness',
      gazeX: -0.3,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(
      c,
      485,
      floorY + 14,
      2.0,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR3_CURIOSITY, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 815, floorY + 8, 1.82, -1, ownerPose);

    // Subtle floating sparkles around the curious cat
    drawSparkle(c, 355, floorY - 335 + Math.sin(t * 5) * 6, 20, '#F59E0B');
    drawSparkle(c, 600, floorY - 305 + Math.cos(t * 4.5) * 7, 16, '#0F766E');

    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 344);
      cc.scale(pop, pop);
      drawInkCard(cc, -424, -124, 848, 248, 28, '#ECFDF5', '#059669', 5.5, 10);
      drawInkCard(cc, -396, -102, 792, 68, 16, P.navy, P.ink, 3.5, 0);
      cc.fillStyle = P.gold;
      fittedText(cc, 'ÇOK İLGİNÇ BİR NEDEN!', 0, -68, 740, style, 900, 40, 28);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Ağzının İçinde Gizli Bir Yardımcı', 0, 14, 760, style, 900, 40, 28);
      cc.fillStyle = '#065F46';
      fittedText(cc, 'Kokusunu çok daha net analiz eder', 0, 74, 760, style, 800, 32, 24);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'softMask', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 4 — CFR4_SCENT_ORGAN (8.44 – 15.11s)
// "Kediniz ağzının üst kısmında bulunan özel bir koku algılama organıyla kokuları daha ayrıntılı inceliyor."
// ============================================================================
function renderCFR4ScentOrgan(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 8.44;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 6.67);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR4_SCENT_ORGAN', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.24));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawScentedToy(c, 285, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX: -0.65,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      535,
      floorY + 14,
      2.04,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR4_SCENT_ORGAN, pose: 'sit', renderTime: t }
        : undefined
    );

    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 356);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -166, 864, 332, 28, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(sc, -402, -146, 804, 58, 15, P.teal, P.ink, 3.5, 0);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'ÖZEL KOKU ALGILAMA ORGANI', 0, -117, 760, style, 900, 35, 24);

      drawPalateOrganDiagram(sc, 0, 12, t, style);

      sc.fillStyle = '#065F46';
      fittedText(sc, 'Kokuları çok daha ayrıntılı inceler', 0, 134, 760, style, 800, 29, 22);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 5 — CFR5_FLEHMEN_NAME (15.11 – 19.77s)
// "Bu davranışa flehmen tepkisi deniyor ve genellikle birkaç saniye sürüyor."
// ============================================================================
function renderCFR5FlehmenName(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 15.11;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 4.66);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR5_FLEHMEN_NAME', timingCtx) : null;
  const enterP = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.24));
  const timerFrac = state ? state.timerBarFraction : clamp((localT - 1.1) / 2.6);
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawScentedToy(c, 265, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: -0.35,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      485,
      floorY + 14,
      2.0,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR5_FLEHMEN_NAME, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 815, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (fc) => {
      fc.translate(SAFE_CX, 348);
      fc.scale(enterP, enterP);
      drawInkCard(fc, -424, -148, 848, 296, 28, '#FFFFFF', '#059669', 5.5, 10);
      drawInkCard(fc, -396, -128, 792, 58, 15, P.navy, P.ink, 3.2, 0);
      fc.fillStyle = P.gold;
      fittedText(fc, 'BİLİMSEL ADI', 0, -99, 740, style, 900, 34, 24);

      fc.fillStyle = '#065F46';
      fittedText(fc, 'FLEHMEN TEPKİSİ', 0, -24, 760, style, 900, 50, 34);
      fc.fillStyle = P.ink;
      fittedText(fc, 'Genellikle birkaç saniye sürer', 0, 28, 760, style, 800, 30, 22);

      // Clean sleek progress bar with label placed underneath so text never crosses the fill edge
      drawInkCard(fc, -330, 62, 660, 26, 13, '#ECFDF5', '#059669', 2.8, 0);
      if (timerFrac > 0.01) {
        fc.fillStyle = '#059669';
        roundedRectPath(fc, -326, 66, Math.max(20, 652 * timerFrac), 18, 9);
        fc.fill();
      }
      fc.fillStyle = '#065F46';
      fittedText(fc, '1–3 sn · Normal refleks ✓', 0, 114, 620, style, 900, 25, 19);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'softMask', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 6 — CFR6_VET_WARNING (19.77 – 28.46s)
// "Ancak kedinizin ağzı sürekli açık kalıyorsa, salyası akıyorsa veya nefes almakta zorlanıyorsa vakit kaybetmeden veterinere başvurun."
// ============================================================================
function renderCFR6VetWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 19.77;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 8.69);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR6_VET_WARNING', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const urgentActive = state ? state.urgentPulseActive : localT >= 6.32;
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    // Compact vet scale (1.76) so top of hair clears warning card generously
    drawAnimatedVetNotVet(c, 740, floorY + 8, 1.76, t);
    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'worry',
      gazeX: 0.7,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(
      c,
      375,
      floorY + 14,
      1.98,
      1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR6_VET_WARNING, pose: 'sit', renderTime: t }
        : undefined
    );

    const urgentPulse = urgentActive ? 1 + Math.sin((timingCtx ? t : localT) * 8) * 0.018 : 1;
    withSafeContext(c, (wc) => {
      wc.translate(SAFE_CX, 342);
      wc.scale(pop * urgentPulse, pop * urgentPulse);
      // y = 342 ± 152 => 190..494, clean breathing room above vet hair!
      drawInkCard(wc, -432, -152, 864, 304, 26, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(wc, -402, -134, 804, 52, 13, '#DC2626', P.ink, 3.2, 0);
      wc.fillStyle = '#FFFFFF';
      fittedText(wc, 'HEMEN VETERİNERE BAŞVURUN!', 0, -108, 740, style, 900, 34, 24);

      const rows = [
        { y: -44, active: state ? state.warningRowsActive[0] : localT >= 0.2, label: 'Ağzı sürekli açık kalıyorsa' },
        { y: 18, active: state ? state.warningRowsActive[1] : localT >= 2.9, label: 'Salyası akıyorsa' },
        { y: 80, active: state ? state.warningRowsActive[2] : localT >= 4.25, label: 'Nefes almakta zorlanıyorsa' },
      ];
      for (const r of rows) {
        wc.save();
        wc.globalAlpha = r.active ? 1 : 0.42;
        drawInkCard(wc, -392, r.y - 26, 784, 52, 12, '#FFFFFF', '#DC2626', 2.8, 0);
        drawAlertTriangle(wc, -346, r.y, 17, '#F59E0B');
        wc.fillStyle = P.ink;
        fittedText(wc, r.label, 18, r.y + 1, 660, style, 800, 32, 22);
        wc.restore();
      }
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 7 — CFR7_COMMENT_CTA (28.46 – 33.33s)
// "Peki sizin kediniz de bu komik yüz ifadesini yapıyor mu? Yorumlara yazın."
// ============================================================================
function renderCFR7CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 28.46;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 4.87);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR7_COMMENT_CTA', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const pulseActive = state ? state.ctaPulseActive : localT >= 3.5;
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawScentedToy(c, 265, floorY + 18, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'happiness',
      gazeX: -0.35,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      485,
      floorY + 14,
      2.02,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR7_COMMENT_CTA, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 815, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 358);
      qc.scale(pop, pop);
      drawInkCard(qc, -424, -148, 848, 296, 30, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(qc, -396, -124, 792, 74, 18, P.teal, P.ink, 3.5, 0);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'SİZİN KEDİNİZ DE YAPIYOR MU?', 0, -87, 740, style, 900, 38, 28);

      drawInkCard(qc, -388, -30, 376, 86, 18, '#ECFDF5', '#059669', 3.5, 3);
      qc.fillStyle = '#065F46';
      fittedText(qc, 'A) Evet, yapıyor', -200, 13, 340, style, 800, 30, 22);

      drawInkCard(qc, 12, -30, 376, 86, 18, '#FEF3C7', '#D97706', 3.5, 3);
      qc.fillStyle = P.ink;
      fittedText(qc, 'B) Hayır, görmedim', 200, 13, 340, style, 800, 29, 21);

      const pulse = pulseActive ? 1 + Math.sin((timingCtx ? t : localT) * 10) * 0.035 : 1;
      qc.save();
      qc.translate(0, 102);
      qc.scale(pulse, pulse);
      drawInkCard(qc, -250, -34, 500, 68, 20, P.navy, P.ink, 3.5, 4);
      qc.fillStyle = P.gold;
      fittedText(qc, 'YORUMLARA YAZIN!', 0, 1, 460, style, 900, 32, 24);
      qc.restore();
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.2);
  }
}

// ============================================================================
// SCENE 8 — CFR8_FOLLOW_SHARE (33.33 – 40.52s)
// "Kedilerin şaşırtıcı dünyasını keşfetmek için Vet Not'u takip edin ve bu videoyu kedi seven arkadaşlarınıza gönderin."
// ============================================================================
function renderCFR8FollowShare(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 33.33;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 7.19);
  const state = timingCtx ? getCatFlehmenSceneTimingState('CFR8_FOLLOW_SHARE', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'pullOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'happiness',
      gazeX: 0,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(
      c,
      455,
      floorY + 14,
      1.98,
      1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_FLEHMEN_SCENE_DIRECTIONS.CFR8_FOLLOW_SHARE, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 775, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 348);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -172, 864, 344, 30, '#FFFFFF', P.teal, 5.5, 10);

      drawInkCard(sc, -402, -150, 804, 68, 16, P.navy, P.ink, 3.5, 0);
      sc.fillStyle = P.gold;
      fittedText(sc, 'VET NOT · KEDİ DAVRANIŞLARI', 0, -116, 760, style, 900, 38, 28);

      drawInkCard(sc, -402, -64, 804, 120, 20, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, "Vet Not'u takip edin!", 0, -22, 740, style, 900, 42, 30);
      sc.fillStyle = '#0F766E';
      fittedText(sc, 'Kedi seven arkadaşlarınıza gönderin', 0, 28, 740, style, 800, 32, 24);

      // Physical CTA breathing frequency uses globalTime `t` in V3.7 mode
      const subPulse = 1 + Math.sin((timingCtx ? t : localT) * 6) * 0.025;
      sc.save();
      sc.translate(0, 114);
      sc.scale(subPulse, subPulse);
      drawInkCard(sc, -224, -36, 448, 72, 20, '#DC2626', P.ink, 4, 5);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'TAKİP ET', 0, 1, 410, style, 900, 38, 30);
      sc.restore();
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'softMask', fadeP, P.cream, 0.24);
  }
}

export function renderCatFlehmenResponseScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatFlehmenResponseSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  switch (sceneId) {
    case 'CFR1_HOOK':
      renderCFR1Hook(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR2_NOT_DISGUST':
      renderCFR2NotDisgust(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR3_CURIOSITY':
      renderCFR3Curiosity(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR4_SCENT_ORGAN':
      renderCFR4ScentOrgan(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR5_FLEHMEN_NAME':
      renderCFR5FlehmenName(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR6_VET_WARNING':
      renderCFR6VetWarning(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR7_COMMENT_CTA':
      renderCFR7CommentCta(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CFR8_FOLLOW_SHARE':
      renderCFR8FollowShare(ctx, progress, t, style, timingCtx, directionMode);
      break;
  }
}

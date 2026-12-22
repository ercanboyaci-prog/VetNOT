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
  CatTurnsBackSceneId,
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
 * M1 V3.7 per-scene configurable normalized phase schedules for `catTurnsBack`.
 * Physical motion cycles (blink/breathing/sway) remain driven by globalTime `t`.
 */
export const CAT_TURNS_BACK_SCENE_DIRECTIONS: Record<
  CatTurnsBackSceneId,
  CanonicalCharacterDirection
> = {
  CTB1_HOOK: 'back',
  CTB2_NOT_ANGRY: 'rearThreeQuarterRight',
  CTB3_SAFE_SPACE: 'frontThreeQuarterLeft',
  CTB4_TRUST_SIGN: 'rearThreeQuarterLeft',
  CTB5_BLIND_SPOT: 'back',
  CTB6_VET_WARNING: 'frontThreeQuarterRight',
  CTB7_COMMENT_CTA: 'frontThreeQuarterLeft',
  CTB8_FOLLOW_SHARE: 'frontThreeQuarterRight',
};

export const CAT_TURNS_BACK_PHASE_SCHEDULES: Record<CatTurnsBackSceneId, ScenePhaseSchedule> = {
  CTB1_HOOK: {
    entrance: { start: 0.0, end: 0.22 },
    mainAction: { start: 0.0, end: 1.0 },
  },
  CTB2_NOT_ANGRY: {
    entrance: { start: 0.0, end: 0.045 },
    explanation: { start: 0.045, end: 0.658 },
    mainAction: { start: 0.658, end: 1.0 },
  },
  CTB3_SAFE_SPACE: {
    entrance: { start: 0.0, end: 0.055 },
    mainAction: { start: 0.055, end: 1.0 },
  },
  CTB4_TRUST_SIGN: {
    entrance: { start: 0.0, end: 0.045 },
    mainAction: { start: 0.045, end: 1.0 },
  },
  CTB5_BLIND_SPOT: {
    entrance: { start: 0.0, end: 0.06 },
    mainAction: { start: 0.06, end: 1.0 },
  },
  CTB6_VET_WARNING: {
    entrance: { start: 0.0, end: 0.032 },
    explanation: { start: 0.03, end: 0.77 },
    hold: { start: 0.77, end: 1.0 },
  },
  CTB7_COMMENT_CTA: {
    entrance: { start: 0.0, end: 0.048 },
    mainAction: { start: 0.708, end: 1.0 },
  },
  CTB8_FOLLOW_SHARE: {
    entrance: { start: 0.0, end: 0.032 },
    hold: { start: 0.032, end: 1.0 },
  },
};

export const CTB_WARNING_ROW_THRESHOLDS = [0.027, 0.335, 0.774] as const;

export function getCatTurnsBackSceneTimingState(
  sceneId: CatTurnsBackSceneId,
  timingCtx: SceneTimingContext
) {
  const schedule = CAT_TURNS_BACK_PHASE_SCHEDULES[sceneId];
  const p = timingCtx.normalizedProgress;
  const entrance = schedule.entrance
    ? evaluateNormalizedPhase(p, schedule.entrance, 'entrance')
    : { phase: 'entrance' as const, active: false, started: true, completed: true, progress: 1 };
  const entryFade = evaluateNormalizedPhase(p, { start: 0, end: 0.04 }, 'entrance');
  const mainAction = schedule.mainAction
    ? resolveScenePhaseProgress(timingCtx, schedule, 'mainAction')
    : null;
  return {
    sceneId,
    sceneDuration: timingCtx.sceneDuration,
    localTime: timingCtx.localTime,
    normalizedProgress: p,
    entranceProgress: entrance.progress,
    entryFadeProgress: entryFade.progress,
    entryFadeActive: p < 0.04,
    revealOpposite: sceneId === 'CTB2_NOT_ANGRY' ? Boolean(mainAction?.started) : false,
    warningRowsActive:
      sceneId === 'CTB6_VET_WARNING'
        ? CTB_WARNING_ROW_THRESHOLDS.map((thr) => p >= thr)
        : [],
    ctaPulseActive: sceneId === 'CTB7_COMMENT_CTA' ? Boolean(mainAction?.started) : false,
  };
}

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards and rugs have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_TURNS_BACK_SCENE_SET = new Set<string>([
  'CTB1_HOOK',
  'CTB2_NOT_ANGRY',
  'CTB3_SAFE_SPACE',
  'CTB4_TRUST_SIGN',
  'CTB5_BLIND_SPOT',
  'CTB6_VET_WARNING',
  'CTB7_COMMENT_CTA',
  'CTB8_FOLLOW_SHARE',
]);

export function isCatTurnsBackScene(sceneId: SceneId): sceneId is CatTurnsBackSceneId {
  return CAT_TURNS_BACK_SCENE_SET.has(sceneId);
}

export const CAT_TURNS_BACK_BOTTOM_CALLOUTS: Partial<
  Record<
    CatTurnsBackSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CTB1_HOOK: {
    line1: 'Kediniz neden size',
    highlight: 'arkasını dönüp oturuyor?',
    variant: 'info',
  },
  CTB2_NOT_ANGRY: {
    line1: 'Küstüğü için değil,',
    highlight: 'anlamı tam tersi olabilir.',
    variant: 'safe',
  },
  CTB3_SAFE_SPACE: {
    line1: 'Güvende hissettiği yerde',
    highlight: 'daha rahat davranır.',
    variant: 'safe',
  },
  CTB4_TRUST_SIGN: {
    line1: 'Sakin sırt dönme',
    highlight: 'güven işareti olabilir.',
    variant: 'safe',
  },
  CTB5_BLIND_SPOT: {
    line1: 'Arkasını göremese bile',
    highlight: 'yanınızda rahat eder.',
    variant: 'info',
  },
  CTB6_VET_WARNING: {
    line1: 'Aniden saklanma varsa',
    highlight: 'veteriner hekime danışın.',
    variant: 'warning',
  },
  CTB7_COMMENT_CTA: {
    line1: 'Sizin kediniz de',
    highlight: 'arkasını dönüyor mu?',
    variant: 'info',
  },
  CTB8_FOLLOW_SHARE: {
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

function drawPlushCushion(ctx: CanvasRenderingContext2D, cx: number, groundY: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.beginPath();
    c.ellipse(cx + 4, groundY + 4, 178, 34, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#ECFDF5';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.ellipse(cx, groundY - 8, 172, 36, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#0F766E';
    c.beginPath();
    c.ellipse(cx, groundY - 12, 134, 21, 0, 0, Math.PI * 2);
    c.fill();
  });
}

function drawRedCrossMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color = '#DC2626'): void {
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

function drawGreenCheckMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color = '#059669'): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineWidth = 11.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - size * 0.85, cy + size * 0.05);
    c.lineTo(cx - size * 0.2, cy + size * 0.72);
    c.lineTo(cx + size * 0.9, cy - size * 0.65);
    c.stroke();
  });
}

function drawHeartBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, bg = '#ECFDF5', fg = '#059669'): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = bg;
    c.strokeStyle = fg;
    c.lineWidth = 4.2;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = fg;
    c.beginPath();
    c.moveTo(cx, cy + r * 0.44);
    c.bezierCurveTo(cx - r * 0.65, cy + r * 0.02, cx - r * 0.62, cy - r * 0.48, cx, cy - r * 0.14);
    c.bezierCurveTo(cx + r * 0.62, cy - r * 0.48, cx + r * 0.65, cy + r * 0.02, cx, cy + r * 0.44);
    c.closePath();
    c.fill();
  });
}

function drawAlertTriangle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill = '#F59E0B'): void {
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

function drawVisionCone(ctx: CanvasRenderingContext2D, eyeX: number, eyeY: number, t: number): void {
  withSafeContext(ctx, (c) => {
    const pulse = 0.24 + Math.sin(t * 3.5) * 0.05;
    const endX = eyeX - 250;
    const topY = eyeY - 82;
    const botY = eyeY + 98;
    const grad = c.createLinearGradient(eyeX, eyeY, endX, eyeY);
    grad.addColorStop(0, `rgba(5, 150, 105, ${pulse + 0.14})`);
    grad.addColorStop(1, 'rgba(5, 150, 105, 0.03)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(eyeX, eyeY);
    c.lineTo(endX, topY);
    c.lineTo(endX, botY);
    c.closePath();
    c.fill();

    c.strokeStyle = '#059669';
    c.lineWidth = 3.2;
    c.setLineDash([8, 8]);
    c.beginPath();
    c.moveTo(eyeX, eyeY);
    c.lineTo(endX, topY);
    c.moveTo(eyeX, eyeY);
    c.lineTo(endX, botY);
    c.stroke();
    c.setLineDash([]);
  });
}

// ============================================================================
// SCENE 1 — CTB1_HOOK (0.00 – 2.83s)
// "Kediniz neden size arkasını dönerek oturuyor?"
// ============================================================================
function renderCTB1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(t / 2.83);
  const pop = timingCtx
    ? backOut(resolveScenePhaseProgress(timingCtx, CAT_TURNS_BACK_PHASE_SCHEDULES.CTB1_HOOK, 'entrance').progress)
    : backOut(clamp(progress / 0.22));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    // Cat facing LEFT (back turned toward the owner on the right!)
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'relaxed',
      gazeX: -0.6,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      405,
      floorY + 14,
      2.02,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB1_HOOK, pose: 'sit', renderTime: t }
        : undefined
    );

    // Owner on right mildly surprised / curious
    const ownerPose = evaluateHumanMotion('surprised', t, ['lookAtCat'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 795, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FFFBEB', P.teal, 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, P.teal, P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'ARKASINI DÖNÜP OTURUYOR?', 0, -66, 740, style, 900, 42, 28);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Küsmek mi, Başka Bir Şey mi?', 0, 14, 760, style, 900, 44, 30);
      hc.fillStyle = '#0F766E';
      fittedText(hc, 'Bunun çok sıcak bir anlamı var', 0, 74, 760, style, 800, 32, 24);
    });
  });
}

// ============================================================================
// SCENE 2 — CTB2_NOT_ANGRY (2.83 – 8.67s)
// "Bunu size küstüğü için yaptığını düşünüyorsanız yanılıyorsunuz. Aslında tam tersi olabilir."
// ============================================================================
function renderCTB2NotAngry(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 2.83;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 5.84);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB2_NOT_ANGRY', timingCtx) : null;
  const revealOpposite = state ? state.revealOpposite : localT >= 3.84;
  const enterP = state
    ? backOut(state.entranceProgress)
    : backOut(clamp(localT / 0.24));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: revealOpposite ? 'happiness' : 'relaxed',
      gazeX: -0.4,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      400,
      floorY + 14,
      1.98,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB2_NOT_ANGRY, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, revealOpposite ? 'happiness' : 'curiosity');
    drawAnimatedVetNotHuman(c, 795, floorY + 8, 1.82, -1, ownerPose);

    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 356);
      cc.scale(enterP, enterP);

      cc.save();
      cc.globalAlpha = revealOpposite ? 0.55 : 1;
      drawInkCard(cc, -432, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawRedCrossMark(cc, -226, -62, 30, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'KÜSMEK DEĞİL', -226, 24, 372, style, 900, 32, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Yanlış düşünmeyin', -226, 76, 372, style, 700, 26, 20);
      cc.restore();

      cc.save();
      cc.globalAlpha = revealOpposite ? 1 : 0.45;
      drawInkCard(cc, 20, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, 226, -62, 32, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'TAM TERSİ!', 226, 24, 372, style, 900, 32, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Olumlu bir işaret olabilir', 226, 76, 372, style, 700, 26, 20);
      cc.restore();
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 3 — CTB3_SAFE_SPACE (8.67 – 13.17s)
// "Kediler kendilerini güvende hissettikleri ortamlarda daha rahat davranırlar."
// ============================================================================
function renderCTB3SafeSpace(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 8.67;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 4.5);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB3_SAFE_SPACE', timingCtx) : null;
  const enterP = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.24));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawPlushCushion(c, SAFE_CX, floorY + 28);

    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      SAFE_CX,
      floorY + 12,
      2.06,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB3_SAFE_SPACE, pose: 'sit', renderTime: t }
        : undefined
    );

    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 344);
      sc.scale(enterP, enterP);
      drawInkCard(sc, -424, -124, 848, 248, 28, '#FFFFFF', '#059669', 5.5, 10);
      drawHeartBadge(sc, 0, -56, 40);
      sc.fillStyle = '#065F46';
      fittedText(sc, 'GÜVENLİ ORTAM = RAHATLIK', 0, 22, 760, style, 900, 44, 30);
      sc.fillStyle = P.ink;
      fittedText(sc, 'Kediler güvende olunca gevşer', 0, 78, 760, style, 800, 34, 24);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'softMask', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 4 — CTB4_TRUST_SIGN (13.17 – 18.94s)
// "Kedinizin yanınızda sakince sırtını dönerek oturması size güvendiğinin bir işareti olabilir."
// ============================================================================
function renderCTB4TrustSign(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 13.17;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 5.77);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB4_TRUST_SIGN', timingCtx) : null;
  const enterP = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.24));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'happiness',
      gazeX: -0.45,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(
      c,
      400,
      floorY + 14,
      2.0,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB4_TRUST_SIGN, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 795, floorY + 8, 1.82, -1, ownerPose);

    // Floating trust heart clearly above cat-owner space
    drawHeartBadge(c, 595, floorY - 262 + Math.sin(t * 4) * 8, 34, '#FEF3C7', '#D97706');

    withSafeContext(c, (tc) => {
      tc.translate(SAFE_CX, 344);
      tc.scale(enterP, enterP);
      drawInkCard(tc, -424, -124, 848, 248, 28, '#ECFDF5', '#059669', 5.5, 10);
      drawGreenCheckMark(tc, 0, -56, 36, '#059669');
      tc.fillStyle = '#065F46';
      fittedText(tc, 'GÜVEN İŞARETİ!', 0, 22, 760, style, 900, 50, 34);
      tc.fillStyle = P.ink;
      fittedText(tc, 'Sırtını dönmek huzur göstergesi olabilir', 0, 78, 760, style, 800, 33, 24);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'cleanCut', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 5 — CTB5_BLIND_SPOT (18.94 – 23.05s)
// "Çünkü arkasını göremese bile yanınızda kendini rahat hissediyordur."
// ============================================================================
function renderCTB5BlindSpot(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 18.94;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 4.11);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB5_BLIND_SPOT', timingCtx) : null;
  const enterP = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.24));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    // Forward vision cone to the LEFT from cat (below arched window sill y=820)
    drawVisionCone(c, 372, 980, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'relaxed',
      gazeX: -0.7,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      425,
      floorY + 14,
      1.98,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB5_BLIND_SPOT, pose: 'sit', renderTime: t }
        : undefined
    );

    // Owner calmly watching cat's back
    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 795, floorY + 8, 1.82, -1, ownerPose);

    // Label pill cleanly on open wall BELOW window sill (820) and ABOVE vision cone top ray (898)
    drawInkCard(c, 118, 840, 218, 46, 14, '#ECFDF5', '#059669', 3.2, 2);
    c.fillStyle = '#065F46';
    fittedText(c, 'GÖRÜŞ ALANI', 227, 864, 196, style, 900, 23, 18);

    withSafeContext(c, (bc) => {
      bc.translate(SAFE_CX, 344);
      bc.scale(enterP, enterP);
      drawInkCard(bc, -424, -134, 848, 268, 28, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(bc, -394, -112, 788, 64, 15, P.navy, P.ink, 3.5, 0);
      bc.fillStyle = P.gold;
      fittedText(bc, 'ARKASINI GÖREMEZ AMA...', 0, -80, 740, style, 900, 38, 26);
      bc.fillStyle = P.ink;
      fittedText(bc, 'Size güvendiği için arkasını döner', 0, 14, 760, style, 900, 38, 26);
      bc.fillStyle = '#0F766E';
      fittedText(bc, 'Korunmasız tarafını güvenle bırakır', 0, 76, 760, style, 800, 30, 22);
    });
  });

  if (showFade) {
    renderEntryTransition(ctx, 'softMask', fadeP, P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 6 — CTB6_VET_WARNING (23.05 – 30.39s)
// "Ancak kediniz aniden saklanmaya, sizden uzaklaşmaya veya durgunlaşmaya başlarsa bir veteriner hekime danışın."
// ============================================================================
function renderCTB6VetWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 23.05;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 7.34);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB6_VET_WARNING', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    // Compact vet scale (1.76) so top of hair clears the warning card generously
    drawAnimatedVetNotVet(c, 735, floorY + 8, 1.76, t);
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
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB6_VET_WARNING, pose: 'sit', renderTime: t }
        : undefined
    );

    withSafeContext(c, (wc) => {
      wc.translate(SAFE_CX, 342);
      wc.scale(pop, pop);
      // y = 342 ± 152 => 190..494, clean breathing room above vet hair!
      drawInkCard(wc, -432, -152, 864, 304, 26, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(wc, -402, -134, 804, 52, 13, '#DC2626', P.ink, 3.2, 0);
      wc.fillStyle = '#FFFFFF';
      fittedText(wc, 'NE ZAMAN VETERİNER?', 0, -108, 740, style, 900, 35, 24);

      const rows = [
        { y: -44, active: state ? state.warningRowsActive[0] : localT >= 0.2, label: 'Aniden saklanmaya başlarsa' },
        { y: 18, active: state ? state.warningRowsActive[1] : localT >= 2.46, label: 'Sizden uzaklaşırsa' },
        { y: 80, active: state ? state.warningRowsActive[2] : localT >= 5.68, label: 'Durgunlaşırsa hekime danışın' },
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
// SCENE 7 — CTB7_COMMENT_CTA (30.39 – 35.05s)
// "Peki sizin kediniz de size arkasını dönerek oturuyor mu? Yorumlara yazın."
// ============================================================================
function renderCTB7CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 30.39;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 4.66);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB7_COMMENT_CTA', timingCtx) : null;
  const pop = state ? backOut(state.entranceProgress) : backOut(clamp(localT / 0.22));
  const showFade = state ? state.entryFadeActive : localT < 0.2;
  const fadeP = state ? state.entryFadeProgress : clamp(localT / 0.2);
  const pulseActive = state ? state.ctaPulseActive : localT >= 3.3;
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'relaxed',
      gazeX: -0.35,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(
      c,
      405,
      floorY + 14,
      2.02,
      -1,
      catPose,
      directionMode === 'v37_directional'
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB7_COMMENT_CTA, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 795, floorY + 8, 1.82, -1, ownerPose);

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
      fittedText(qc, 'B) Hayır', 200, 13, 340, style, 800, 30, 22);

      const pulse = pulseActive ? 1 + Math.sin(t * 10) * 0.035 : 1;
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
// SCENE 8 — CTB8_FOLLOW_SHARE (35.05 – 42.11s)
// "Kedilerin gizemli davranışlarını keşfetmek için Vet Not'u takip edin ve bu videoyu kedi seven arkadaşlarınıza gönderin."
// ============================================================================
function renderCTB8FollowShare(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  const localT = timingCtx ? timingCtx.localTime : t - 35.05;
  const sceneP = timingCtx ? timingCtx.normalizedProgress : clamp(localT / 7.06);
  const state = timingCtx ? getCatTurnsBackSceneTimingState('CTB8_FOLLOW_SHARE', timingCtx) : null;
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
        ? { bodyDirection: CAT_TURNS_BACK_SCENE_DIRECTIONS.CTB8_FOLLOW_SHARE, pose: 'sit', renderTime: t }
        : undefined
    );

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 765, floorY + 8, 1.82, -1, ownerPose);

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

export function renderCatTurnsBackScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatTurnsBackSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings,
  timingCtx?: SceneTimingContext,
  directionMode?: CharacterDirectionMode
): void {
  switch (sceneId) {
    case 'CTB1_HOOK':
      renderCTB1Hook(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB2_NOT_ANGRY':
      renderCTB2NotAngry(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB3_SAFE_SPACE':
      renderCTB3SafeSpace(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB4_TRUST_SIGN':
      renderCTB4TrustSign(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB5_BLIND_SPOT':
      renderCTB5BlindSpot(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB6_VET_WARNING':
      renderCTB6VetWarning(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB7_COMMENT_CTA':
      renderCTB7CommentCta(ctx, progress, t, style, timingCtx, directionMode);
      break;
    case 'CTB8_FOLLOW_SHARE':
      renderCTB8FollowShare(ctx, progress, t, style, timingCtx, directionMode);
      break;
  }
}

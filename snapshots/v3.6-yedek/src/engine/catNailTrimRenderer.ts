import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
} from './environmentAssets';
import { applyTurkishTextCase, formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  evaluateCatMotion,
} from './motionEngine';
import type { CatNailTrimSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_NAIL_TRIM_SCENE_SET = new Set<string>([
  'CNT1_HOOK',
  'CNT2_PAW_CLIPPER',
  'CNT3_QUICK_ANATOMY',
  'CNT4_INTERACTIVE_CTA',
  'CNT5_CLINICAL_SAFETY',
  'CNT6_LOOP',
]);

export function isCatNailTrimScene(sceneId: SceneId): sceneId is CatNailTrimSceneId {
  return CAT_NAIL_TRIM_SCENE_SET.has(sceneId);
}

export const CAT_NAIL_TRIM_BOTTOM_CALLOUTS: Partial<
  Record<CatNailTrimSceneId, { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }>
> = {
  CNT1_HOOK: {
    line1: 'Kedinizin tırnağını normal makasla',
    highlight: 'asla kesmeyin!',
    variant: 'warning',
  },
  CNT2_PAW_CLIPPER: {
    line1: 'Özel kedi tırnak makası alın ve',
    highlight: 'pati yastığına hafifçe basın',
    variant: 'safe',
  },
  CNT3_QUICK_ANATOMY: {
    line1: 'İçerideki pembe damara dikkat edin,',
    highlight: 'sadece uçtaki beyaz kısmı kesin',
    variant: 'safe',
  },
  CNT4_INTERACTIVE_CTA: {
    line1: 'Siz nasıl kesiyorsunuz?',
    highlight: 'Yorumlarda yazın!',
    variant: 'info',
  },
  CNT5_CLINICAL_SAFETY: {
    line1: 'Damarı keserseniz canı yanar ve kanar;',
    highlight: 'kanama durmazsa veterinere gidin',
    variant: 'warning',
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

function smoothstep(t: number): number {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
}

function fittedMcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: TextStyleSettings,
  weight: number,
  basePx: number,
  minPx = 36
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
    ctx.fillStyle = 'rgba(11, 47, 58, 0.18)';
    roundedRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/**
 * Top pill badge sitting strictly BELOW the top 8% (y = 154px) safe margin
 * so YouTube Shorts top chrome never obscures it.
 */
function drawTopSceneTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  bg: string,
  fg: string,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    const text = applyTurkishTextCase(label, style.textCase);
    c.font = fontStr(style, 800, 25);
    const tw = c.measureText(text).width;
    const pw = Math.max(300, tw + 64);
    const ph = 48;
    const x = (W - pw) / 2;
    const y = 158;
    const r = style.labelStyle === 'card' ? 14 : 24;
    const cardBg = style.labelStyle === 'outline' ? 'rgba(255, 248, 230, 0.94)' : bg;
    const cardFg = style.labelStyle === 'outline' ? P.ink : fg;
    drawInkCard(
      c,
      x,
      y,
      pw,
      ph,
      r,
      cardBg,
      P.ink,
      style.labelStyle === 'soft' ? 0 : 3.5,
      style.labelStyle === 'card' ? 4 : 0
    );
    c.fillStyle = cardFg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, W / 2, y + ph / 2 + 1);
  });
}

function drawCheckBadgeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill = '#10B981'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = Math.max(5, radius * 0.24);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-radius * 0.42, 0);
    c.lineTo(-radius * 0.12, radius * 0.32);
    c.lineTo(radius * 0.44, -radius * 0.3);
    c.stroke();
  });
}

function drawWarningBadgeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill = '#DC2626'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFFFFF';
    roundedRectPath(c, -radius * 0.12, -radius * 0.48, radius * 0.24, radius * 0.56, 4);
    c.fill();
    c.beginPath();
    c.arc(0, radius * 0.36, radius * 0.13, 0, Math.PI * 2);
    c.fill();
  });
}

/** Standard human flat nail clipper with bold red X prohibition cross */
function drawHumanClipperWithCross(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  crossPulse = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    c.save();
    c.rotate(-0.32);
    c.fillStyle = '#CBD5E1';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    roundedRectPath(c, -56, -13, 94, 26, 8);
    c.fill();
    c.stroke();

    // Top lever arm
    c.fillStyle = '#94A3B8';
    c.beginPath();
    c.moveTo(-44, -13);
    c.lineTo(36, -36);
    c.lineTo(44, -22);
    c.lineTo(-28, -4);
    c.closePath();
    c.fill();
    c.stroke();

    // Flat pinching jaw
    c.fillStyle = '#64748B';
    roundedRectPath(c, 34, -17, 19, 34, 4);
    c.fill();
    c.stroke();
    c.restore();

    // Bold red X cross + outer prohibition ring
    c.save();
    c.scale(crossPulse, crossPulse);
    c.strokeStyle = '#DC2626';
    c.lineCap = 'round';
    c.lineWidth = 8.5;
    c.beginPath();
    c.arc(0, 0, 58, 0, Math.PI * 2);
    c.stroke();

    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(-38, -38);
    c.lineTo(38, 38);
    c.moveTo(38, -38);
    c.lineTo(-38, 38);
    c.stroke();
    c.restore();
  });
}

/** Proper scissor-style cat nail clipper with curved notch blade */
function drawCatClipperIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  snipPhase = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    const jawAngle = (1 - snipPhase) * 0.22;

    // Lower handle + curved jaw
    c.save();
    c.rotate(jawAngle);
    c.fillStyle = '#E2E8F0';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-6, -6);
    c.quadraticCurveTo(38, -20, 52, -2);
    c.quadraticCurveTo(34, 14, -4, 10);
    c.closePath();
    c.fill();
    c.stroke();

    // Teal grip loop
    c.fillStyle = P.teal;
    roundedRectPath(c, -68, 4, 62, 24, 12);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(-44, 16, 14, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Upper handle + curved notch blade
    c.save();
    c.rotate(-jawAngle);
    c.fillStyle = '#F8FAFC';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-6, 4);
    c.quadraticCurveTo(38, 18, 52, -2);
    c.quadraticCurveTo(36, -18, -4, -10);
    c.closePath();
    c.fill();
    c.stroke();

    // Teal upper grip loop
    c.fillStyle = P.teal;
    roundedRectPath(c, -68, -28, 62, 24, 12);
    c.fill();
    c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(-44, -16, 14, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();

    // Pivot screw
    c.fillStyle = P.gold;
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(2, 0, 7, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

/** Close-up cat paw pad diagram showing gentle pressure extending the curved claw (cat anatomy only) */
function drawPawPressDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  extendRatio: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Extending claw emerging from fur toe
    const clawShift = extendRatio * 38;
    c.save();
    c.translate(38 + clawShift, -12);
    // Pink quick inside base
    c.fillStyle = '#FDA4AF';
    c.beginPath();
    c.moveTo(-26, -10);
    c.quadraticCurveTo(8, -12, 24, -3);
    c.quadraticCurveTo(6, 5, -26, 6);
    c.closePath();
    c.fill();

    // Clear curved claw outer sheath
    c.fillStyle = 'rgba(255, 251, 235, 0.96)';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    c.beginPath();
    c.moveTo(-24, -13);
    c.quadraticCurveTo(30, -19, 62, 13);
    c.quadraticCurveTo(25, 2, -24, 10);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();

    // Ginger cat toe silhouette
    const squeezeY = extendRatio * 4;
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    roundedRectPath(c, -86, -42 + squeezeY * 0.4, 146, 76 - squeezeY * 0.6, 38);
    c.fill();
    c.stroke();

    // Soft tabby stripe accent on toe
    c.strokeStyle = P.amberDeep;
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-58, -32);
    c.lineTo(-48, -16);
    c.moveTo(-34, -34);
    c.lineTo(-26, -18);
    c.stroke();

    // Pink paw pad compressed subtly during press
    c.fillStyle = '#FB7185';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(-12, 13 - squeezeY * 0.5, 29, 18 - squeezeY * 0.4, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Upward gentle press indicator arrow cleanly below paw pad
    c.save();
    c.translate(-12, 58 - extendRatio * 10);
    c.fillStyle = P.teal;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(0, -15);
    c.lineTo(14, 3);
    c.lineTo(6, 3);
    c.lineTo(6, 22);
    c.lineTo(-6, 22);
    c.lineTo(-6, 3);
    c.lineTo(-14, 3);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  });
}

/** Clean windowless living room backdrop with ZERO clutter behind upper cards (y < 820) */
function drawCleanLivingRoomBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  // Only low floor-level plants strictly in outer corners below any card (top y ~ 1060)
  drawPlantAsset(ctx, 98, floorY, 0.86);
  drawPlantAsset(ctx, 982, floorY, 0.82);
  drawRugAsset(ctx, W / 2, floorY + 26, 490, 52);
}

// ============================================================================
// SCENE 1 — CNT1_HOOK (0.00 – 3.00s)
// "Kedinizin tırnağını normal makasla asla kesmeyin!"
// ============================================================================
function renderCNT1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  overrideAlpha = 1,
  hideCat = false,
  showPopCards = true
): void {
  const sceneP = clamp(t / 3.0);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  // Short shake around t = 0.30s ("çat" SFX hit)
  const shakeAge = Math.max(0, t - 0.3);
  const shakeAngle =
    t >= 0.3 && t < 1.3 ? Math.sin(shakeAge * 36) * Math.exp(-shakeAge * 5.0) * 0.095 : 0;
  const crossPulse =
    t >= 0.3 && t < 0.85 ? 1 + Math.sin(clamp((t - 0.3) / 0.55) * Math.PI) * 0.14 : 1;

  withSafeContext(ctx, (c) => {
    c.globalAlpha = overrideAlpha;
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanLivingRoomBackdrop(c, floorY);

    if (!hideCat) {
      // Surprised orange cat sitting solidly on the rug, looking left toward the prohibition sign
      const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch'], {
        expression: 'surprise',
        gazeX: -0.65,
        gazeY: -0.22,
      });
      drawAnimatedVetNotCat(c, 730, floorY + 12, 2.36, -1, catPose);
    }

    if (showPopCards && t >= 0.14) {
      // "ASLA KULLANMA" sign with shaking normal clipper + bold red X cross
      const signPop = backOut(clamp((t - 0.14) / 0.24));
      withSafeContext(c, (nc) => {
        nc.translate(292, 768);
        nc.scale(signPop, signPop);
        nc.rotate(shakeAngle);
        drawInkCard(nc, -215, -195, 430, 390, 30, '#FEF2F2', '#DC2626', 5.5, 8);
        drawHumanClipperWithCross(nc, 0, -56, 1.52, crossPulse);
        nc.fillStyle = '#B91C1C';
        fittedMcText(nc, 'ASLA', 0, 78, 370, style, 900, 46, 40);
        fittedMcText(nc, 'KULLANMA', 0, 134, 370, style, 900, 46, 40);
      });
    }
  });

  // Top Hook Box pops in at 0.2s (width 960px = 88.9% > 85%)
  if (showPopCards && t >= 0.16) {
    const pop = backOut(clamp((t - 0.16) / 0.22));
    withSafeContext(ctx, (c) => {
      c.globalAlpha = overrideAlpha;
      c.translate(W / 2, 356);
      c.scale(pop, pop);
      drawInkCard(c, -480, -120, 960, 240, 32, P.navy, '#DC2626', 5.5, 10);
      c.fillStyle = P.gold;
      fittedMcText(c, 'KEDİ TIRNAĞINI BÖYLE KESME!', 0, -42, 912, style, 900, 56, 44);
      c.fillStyle = '#FFFFFF';
      fittedMcText(c, 'Normal makas tırnağı çatlatabilir!', 0, 44, 912, style, 900, 46, 40);
    });
  }

  withSafeContext(ctx, (c) => {
    c.globalAlpha = overrideAlpha;
    drawTopSceneTag(c, 'DOĞRU YÖNTEM · 20 SANİYE', '#DC2626', '#FFFFFF', style);
  });
}

// ============================================================================
// SCENE 2 — CNT2_PAW_CLIPPER (3.00 – 8.00s)
// "Özel kedi tırnak makası alın ve pati yastığına hafifçe bastırıp tırnağı çıkarın."
// ============================================================================
function renderCNT2PawClipper(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 3.0;
  const sceneP = clamp(localT / 5.0);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const inCloseUp = localT >= 2.5; // 5.5s–8.0s (2.5s paw close-up)
  const closeUpPop = inCloseUp ? backOut(clamp((localT - 2.5) / 0.26)) : 0;
  const pawPress = inCloseUp
    ? clamp((localT - 2.7) / 1.35) * (0.9 + 0.1 * Math.sin((localT - 2.7) * 5))
    : 0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanLivingRoomBackdrop(c, floorY);

    // Enlarged attentive/curious cat sitting snugly under the card
    const catPose = evaluateCatMotion('sit', t, ['headTilt', 'earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX: 0,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.38, -1, catPose);

    // Card enters with crisp 0.26s pop/slide transition (y = 242..842 -> ~40px gap to cat ears)
    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 542 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedMcText(mc, '1. ADIM · ÖZEL MAKAS', 0, -222, 850, style, 900, 56, 44);

      if (!inCloseUp) {
        // Phase A (3.0–5.5s): Strictly 2 large icons + max 3-word labels >= 44px
        drawInkCard(mc, -448, -144, 434, 416, 24, '#ECFDF5', '#0F766E', 4.5, 5);
        drawCatClipperIcon(mc, -231, -8, 1.78, 0.15 + Math.sin(t * 4) * 0.15);
        mc.fillStyle = '#0F766E';
        fittedMcText(mc, 'Özel makas', -231, 184, 390, style, 900, 46, 42);

        drawInkCard(mc, 14, -144, 434, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
        drawPawPressDiagram(mc, 224, -18, 0.35 + Math.sin(t * 3.2) * 0.25, 1.18);
        mc.fillStyle = '#B45309';
        fittedMcText(mc, 'Pati yastığına', 231, 152, 396, style, 900, 44, 40);
        fittedMcText(mc, 'bas', 231, 208, 396, style, 900, 44, 40);
      } else {
        // Phase B (5.5–8.0s, 2.5s): Animated Paw Close-Up extending the claw!
        mc.save();
        mc.scale(0.92 + 0.08 * closeUpPop, 0.92 + 0.08 * closeUpPop);
        drawInkCard(mc, -448, -144, 896, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
        drawPawPressDiagram(mc, -42, 4, pawPress, 2.02);
        mc.fillStyle = '#B45309';
        fittedMcText(mc, 'Pati yastığına bas', 0, 212, 820, style, 900, 46, 42);
        mc.restore();
      }
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, '1. ADIM · DOĞRU YÖNTEM', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CNT3_QUICK_ANATOMY (8.00 – 13.00s)
// "İçerideki pembe damara dikkat edin, sadece uçtaki beyaz kısmı kesin."
// ============================================================================
function renderCNT3QuickAnatomy(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 8.0;
  const sceneP = clamp(localT / 5.0);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const lineReveal = clamp((localT - 1.2) / 0.7);
  const clipperGlide = clamp((localT - 2.0) / 2.2);
  const snipPulse = localT >= 2.8 ? Math.sin(clamp((localT - 2.8) / 0.9) * Math.PI) : 0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanLivingRoomBackdrop(c, floorY);

    // Enlarged happy approving cat pose
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0,
      gazeY: -0.25,
    });
    catPose.headTiltRad = Math.sin(t * 2.8) * 0.08;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.38, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 542 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedMcText(mc, '2. ADIM · PEMBE DAMAR', 0, -222, 850, style, 900, 56, 44);

      // Diagram stage inside card (y = -144..272)
      drawInkCard(mc, -448, -144, 896, 416, 24, '#F8FAFC', P.ink, 3.5, 0);

      mc.save();
      mc.translate(-28, 118);

      // Fur toe cuff
      mc.fillStyle = '#F59E0B';
      mc.strokeStyle = P.ink;
      mc.lineWidth = 4.5;
      roundedRectPath(mc, -360, -64, 152, 128, 48);
      mc.fill();
      mc.stroke();

      // Translucent keratin claw body
      mc.fillStyle = 'rgba(255, 251, 235, 0.98)';
      mc.beginPath();
      mc.moveTo(-232, -56);
      mc.quadraticCurveTo(90, -76, 300, 58);
      mc.quadraticCurveTo(95, 8, -232, 54);
      mc.closePath();
      mc.fill();
      mc.stroke();

      // Pink quick (blood vessel) inside base half
      mc.fillStyle = '#FB7185';
      mc.strokeStyle = '#BE123C';
      mc.lineWidth = 3.5;
      mc.beginPath();
      mc.moveTo(-224, -36);
      mc.quadraticCurveTo(-20, -40, 42, 0);
      mc.quadraticCurveTo(-20, 28, -224, 30);
      mc.closePath();
      mc.fill();
      mc.stroke();

      // Animated cut line at white tip (revealed cleanly, clipper moves along it below labels)
      if (lineReveal > 0.02) {
        const x1 = 132;
        const y1 = -68;
        const x2 = 166;
        const y2 = 82;
        const cxEnd = x1 + (x2 - x1) * lineReveal;
        const cyEnd = y1 + (y2 - y1) * lineReveal;
        mc.strokeStyle = '#10B981';
        mc.lineWidth = 6.5;
        mc.setLineDash([12, 9]);
        mc.beginPath();
        mc.moveTo(x1, y1);
        mc.lineTo(cxEnd, cyEnd);
        mc.stroke();
        mc.setLineDash([]);

        // Clipper icon glides strictly along cut line below the BURAYI KES box (zero overlap)
        const gx = x1 + (x2 - x1) * clipperGlide + 68;
        const gy = y1 + (y2 - y1) * clipperGlide;
        drawCatClipperIcon(mc, gx, gy, 1.15, snipPulse);
      }

      mc.restore();

      // Top-left RED frame: "KESME" (>= 44px, zero overlap with claw or other badge)
      drawInkCard(mc, -424, -124, 286, 84, 18, '#FEF2F2', '#DC2626', 4.5, 4);
      mc.fillStyle = '#B91C1C';
      fittedMcText(mc, 'KESME', -281, -82, 250, style, 900, 46, 42);
      // Clean pointer line from bottom of KESME box toward pink quick
      mc.strokeStyle = '#DC2626';
      mc.lineWidth = 5;
      mc.lineCap = 'round';
      mc.beginPath();
      mc.moveTo(-190, -40);
      mc.lineTo(-140, 68);
      mc.stroke();

      // Top-right GREEN frame: "BURAYI KES" (>= 44px)
      drawInkCard(mc, 38, -124, 386, 84, 18, '#ECFDF5', '#10B981', 4.5, 4);
      mc.fillStyle = '#0F766E';
      fittedMcText(mc, 'BURAYI KES', 231, -82, 350, style, 900, 46, 42);
      // Clean pointer line from left side of BURAYI KES box to white tip, well clear of gliding clipper
      mc.strokeStyle = '#10B981';
      mc.lineWidth = 5;
      mc.beginPath();
      mc.moveTo(92, -40);
      mc.lineTo(104, 48);
      mc.stroke();
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, '2. ADIM · PEMBE DAMAR', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CNT4_INTERACTIVE_CTA (13.00 – 14.80s)
// "Siz nasıl kesiyorsunuz? Yorumlarda yazın!"
// ============================================================================
function renderCNT4InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 13.0;
  const sceneP = clamp(localT / 1.8);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);

  // Smooth gaze pan left (card 1) -> right (card 2)
  const lookPhase = smoothstep(clamp((localT - 0.55) / 0.65));
  const gazeX = -0.95 + lookPhase * 1.9;
  const leftHighlight = localT < 0.9;
  const rightHighlight = localT >= 0.9;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanLivingRoomBackdrop(c, floorY);

    // Enlarged cat looks from left option card to right option card!
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch'], {
      expression: 'curiosity',
      gazeX,
      gazeY: -0.45,
    });
    catPose.headTiltRad = -0.15 + lookPhase * 0.30;
    catPose.headOffsetX = -8 + lookPhase * 16;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.36, -1, catPose);

    const enterT = clamp(localT / 0.22);
    const pop = backOut(enterT);

    // Top Question Card (width 960 = 88.9%)
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -480, -106, 960, 212, 30, P.navy, P.gold, 5.5, 9);
      qc.fillStyle = P.gold;
      fittedMcText(qc, 'SİZ NASIL KESİYORSUNUZ?', 0, -34, 900, style, 900, 56, 44);
      qc.fillStyle = '#FFFFFF';
      fittedMcText(qc, 'YORUMLARDA YAZIN!', 0, 44, 900, style, 900, 46, 40);
    });

    // Two clean option cards below Question Card (y = 468..844, snug above cat)
    const lScale = (leftHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(c, (lc) => {
      lc.translate(292, 656);
      lc.scale(lScale, lScale);
      drawInkCard(
        lc,
        -232,
        -188,
        464,
        376,
        28,
        '#FFFFFF',
        leftHighlight ? '#D97706' : P.ink,
        leftHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -206, -162, 412, 86, 18, P.gold, P.ink, 3.5, 0);
      lc.fillStyle = P.ink;
      fittedMcText(lc, '1. Evde kesiyorum', 0, -119, 384, style, 900, 44, 38);
      drawCatClipperIcon(lc, 0, 48, 1.65, 0.2);
    });

    const rScale = (rightHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(c, (rc) => {
      rc.translate(788, 656);
      rc.scale(rScale, rScale);
      drawInkCard(
        rc,
        -232,
        -188,
        464,
        376,
        28,
        '#FFFFFF',
        rightHighlight ? '#0F766E' : P.ink,
        rightHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -206, -162, 412, 86, 18, '#0F766E', P.ink, 3.5, 0);
      rc.fillStyle = '#FFFFFF';
      fittedMcText(rc, '2. Veterinerde', 0, -119, 384, style, 900, 44, 38);
      drawCheckBadgeIcon(rc, 0, 48, 60, '#10B981');
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'SİZİN YÖNTEMİNİZ?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CNT5_CLINICAL_SAFETY (14.80 – 19.00s)
// "Damarı keserseniz canı yanar ve kanar. Kanama durmazsa veterinere gidin."
// ============================================================================
function renderCNT5ClinicalSafety(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings,
  overrideAlpha = 1,
  hideCat = false
): void {
  const localT = t - 14.8;
  const sceneP = clamp(localT / 4.2);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.035, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    c.globalAlpha = overrideAlpha;
    applyCameraTransform(c, cam);
    const floorY = 1285;
    // Light soft green clinic backdrop (NO windows, NO overlapping objects behind card)
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawRugAsset(c, W * 0.5, floorY + 26, 460, 50);

    if (!hideCat) {
      // Shy / cautious enlarged cat pose (distinct pose #4)
      const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
        expression: 'worry',
        gazeX: 0,
        gazeY: -0.18,
      });
      catPose.torsoOffsetY += 8;
      drawAnimatedVetNotCat(c, 540, floorY + 12, 2.35, -1, catPose);
    }

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (cc) => {
      cc.translate(W / 2, 538 + slideY);
      cc.scale(pop, pop);
      drawInkCard(cc, -480, -290, 960, 580, 34, P.white, '#DC2626', 5.5, 10);

      // Red header strip >= 56px
      drawInkCard(cc, -448, -262, 896, 104, 20, '#DC2626', P.ink, 3.5, 0);
      drawWarningBadgeIcon(cc, -384, -210, 32, '#FFFFFF');
      cc.fillStyle = '#DC2626';
      roundedRectPath(cc, -388, -226, 8, 18, 3);
      cc.fill();
      cc.beginPath();
      cc.arc(-384, -197, 4.5, 0, Math.PI * 2);
      cc.fill();

      cc.fillStyle = '#FFFFFF';
      fittedMcText(cc, 'GÜVENLİK UYARISI', 34, -210, 740, style, 900, 56, 44);

      // Clean >= 44px body text (concise, zero clutter)
      cc.fillStyle = P.ink;
      fittedMcText(cc, 'Pembe damar kesilirse', 0, -76, 880, style, 800, 46, 40);
      fittedMcText(cc, 'ağrı ve kanama olur', 0, -16, 880, style, 800, 46, 40);

      drawInkCard(cc, -430, 62, 860, 178, 24, '#FEF2F2', '#DC2626', 3.5, 0);
      cc.fillStyle = '#B91C1C';
      fittedMcText(cc, 'Kanama durmazsa', 0, 120, 820, style, 900, 46, 40);
      fittedMcText(cc, 'veterinere gidin', 0, 182, 820, style, 900, 46, 40);
    });

    // Small footer note strictly ABOVE bottom 20% safe margin (y = 1446..1504 < 1536)
    drawInkCard(c, 220, 1446, 640, 58, 18, 'rgba(255, 248, 230, 0.96)', P.ink, 3, 0);
    c.fillStyle = P.ink;
    fittedMcText(c, 'Genel bilgilendirme amaçlıdır', W * 0.5, 1475, 590, style, 800, 28, 22);

    renderSoftDirectionalLight(
      c,
      260,
      420,
      520,
      'rgba(255, 248, 230, 0.08)',
      'rgba(167, 243, 208, 0.03)'
    );
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  withSafeContext(ctx, (c) => {
    c.globalAlpha = overrideAlpha;
    drawTopSceneTag(c, 'GÜVENLİK UYARISI', '#DC2626', '#FFFFFF', style);
  });
}

// ============================================================================
// SCENE 6 — CNT6_LOOP (19.00 – 20.00s)
// Smooth single-cat morph back to Frame 0 (surprised cat at x=730, living room)
// ============================================================================
function renderCNT6Loop(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const u = smoothstep(clamp((t - 19.0) / 1.0));

  // 1. Cross-fade rooms/cards WITHOUT duplicating the cat (zero ghosting!)
  renderCNT5ClinicalSafety(ctx, 1, 19.0, style, 1 - u, true);
  renderCNT1Hook(ctx, 0, 0.0, style, u, true, false);

  // 2. Render ONE solid cat moving smoothly from clinic (x=540) to Frame 0 (x=730)
  withSafeContext(ctx, (c) => {
    const catX = 540 + (730 - 540) * u;
    const floorY = 1285 + 10 * u;
    const catScale = 2.35 + 0.01 * u;
    const catPose = evaluateCatMotion('sit', 19.0 + u * 0.1, ['tailSway', 'earTwitch'], {
      expression: u < 0.45 ? 'worry' : 'surprise',
      gazeX: -0.65 * u,
      gazeY: -0.18 - 0.04 * u,
    });
    catPose.torsoOffsetY += (1 - u) * 8;
    drawAnimatedVetNotCat(c, catX, floorY + 12, catScale, -1, catPose);
  });
}

export function renderCatNailTrimScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatNailTrimSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CNT1_HOOK':
      renderCNT1Hook(ctx, progress, t, style);
      break;
    case 'CNT2_PAW_CLIPPER':
      renderCNT2PawClipper(ctx, progress, t, style);
      break;
    case 'CNT3_QUICK_ANATOMY':
      renderCNT3QuickAnatomy(ctx, progress, t, style);
      break;
    case 'CNT4_INTERACTIVE_CTA':
      renderCNT4InteractiveCta(ctx, progress, t, style);
      break;
    case 'CNT5_CLINICAL_SAFETY':
      renderCNT5ClinicalSafety(ctx, progress, t, style);
      break;
    case 'CNT6_LOOP':
      renderCNT6Loop(ctx, progress, t, style);
      break;
  }
}

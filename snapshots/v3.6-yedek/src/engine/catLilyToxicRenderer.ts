import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawPetBowlAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
} from './environmentAssets';
import { applyTurkishTextCase, formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
} from './motionEngine';
import type { CatLilyToxicSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Keeps right YouTube Shorts action bar (x > 950) 100% unobstructed per v3.6.4 */
const SAFE_CX = 504;

const CAT_LILY_TOXIC_SCENE_SET = new Set<string>([
  'ZMB1_HOOK',
  'ZMB2_MECHANISM',
  'ZMB3_CLINICAL_WARNING',
  'ZMB4_SAFE_ACTION',
  'ZMB5_COMMENT_CTA',
  'ZMB6_SERIES_BRIDGE',
]);

export function isCatLilyToxicScene(sceneId: SceneId): sceneId is CatLilyToxicSceneId {
  return CAT_LILY_TOXIC_SCENE_SET.has(sceneId);
}

export const CAT_LILY_TOXIC_BOTTOM_CALLOUTS: Partial<
  Record<
    CatLilyToxicSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  ZMB1_HOOK: {
    line1: 'Zambak kediler için',
    highlight: 'çok tehlikelidir!',
    variant: 'warning',
  },
  ZMB2_MECHANISM: {
    line1: 'Yaprağı, poleni ve vazo suyu bile',
    highlight: 'böbreklere zarar verebilir.',
    variant: 'warning',
  },
  ZMB3_CLINICAL_WARNING: {
    line1: 'Kusma, halsizlik veya iştahsızlıkta',
    highlight: 'hemen acil veterinere gidin!',
    variant: 'warning',
  },
  ZMB4_SAFE_ACTION: {
    line1: 'Evde zambak bulundurmayın;',
    highlight: 'kedi dostu bitkileri seçin.',
    variant: 'safe',
  },
  ZMB5_COMMENT_CTA: {
    line1: 'Evinizde çiçek yetiştiriyor musunuz?',
    highlight: 'Yorumlara yazın!',
    variant: 'info',
  },
  ZMB6_SERIES_BRIDGE: {
    line1: 'Zambaksız güvenli ev ortamı.',
    highlight: 'Yeni bölüm yarın!',
    variant: 'info',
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

function fittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: TextStyleSettings,
  weight: number,
  basePx: number,
  minPx = 28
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

function drawTopSceneTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  bg: string,
  fg: string,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    const text = applyTurkishTextCase(label, style.textCase);
    c.font = fontStr(style, 800, 24);
    const tw = c.measureText(text).width;
    const pw = Math.min(820, Math.max(300, tw + 60));
    const ph = 46;
    const x = SAFE_CX - pw / 2;
    const y = 168; // Cleanly below top disclaimer badge
    const r = style.labelStyle === 'card' ? 14 : 23;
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
    c.fillText(text, SAFE_CX, y + ph / 2 + 1);
  });
}

function drawCleanHomeBackdrop(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  withSidePlants = true
): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  if (withSidePlants) {
    drawPlantAsset(ctx, 96, floorY, 0.84);
    drawPlantAsset(ctx, 916, floorY, 0.78);
  }
  drawRugAsset(ctx, SAFE_CX, floorY + 24, 520, 52);
}

/**
 * Signature 6-petal trumpet Zambak (Lily) flower head with golden-orange pollen anthers.
 */
function drawLilyFlowerHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  tiltRad = 0,
  showPollenDust = true,
  dustPhase = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(tiltRad);
    c.scale(scale, scale);

    // Back 3 petals (soft pink-blush ivory)
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 3 + Math.PI / 3;
      c.save();
      c.rotate(ang);
      c.fillStyle = '#FCE7F3';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-18, -18, -16, -46, 0, -56);
      c.bezierCurveTo(16, -46, 18, -18, 0, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    // Front 3 petals (warm white-cream with signature lily rose mid-rib)
    for (let i = 0; i < 3; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      c.save();
      c.rotate(ang);
      c.fillStyle = '#FFFDF7';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-20, -20, -17, -50, 0, -60);
      c.bezierCurveTo(17, -50, 20, -20, 0, 0);
      c.closePath();
      c.fill();
      c.stroke();

      // Pink-magenta mid-rib & dots characteristic of stargazer/Asiatic lilies
      c.strokeStyle = '#EC4899';
      c.lineWidth = 2.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(0, -40);
      c.stroke();
      c.fillStyle = '#DB2777';
      for (const [dx, dy] of [
        [-5, -22],
        [5, -24],
        [-4, -31],
        [4, -33],
      ]) {
        c.beginPath();
        c.arc(dx, dy, 1.9, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Green floral star center
    c.fillStyle = '#4ADE80';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.2;
    c.beginPath();
    c.arc(0, 0, 10, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // 6 prominent golden-orange pollen stamens/anthers
    const stamenAngles = [-2.4, -1.65, -0.95, -0.25, 0.55, 1.45];
    for (let i = 0; i < stamenAngles.length; i++) {
      const a = stamenAngles[i];
      const len = 28 + (i % 2) * 5;
      const ax = Math.cos(a) * len;
      const ay = Math.sin(a) * len;

      c.strokeStyle = '#65A30D';
      c.lineWidth = 2.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(ax * 0.55, ay * 0.45 - 4, ax, ay);
      c.stroke();

      // Bright orange-amber pollen anther capsule
      c.save();
      c.translate(ax, ay);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = '#F97316';
      c.strokeStyle = P.ink;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(0, 0, 6.8, 3.6, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }

    // Subtle floating golden pollen grains
    if (showPollenDust) {
      c.fillStyle = '#F59E0B';
      for (let p = 0; p < 6; p++) {
        const px = -32 + p * 13 + Math.sin(dustPhase * 3 + p) * 3;
        const py = 26 + ((p * 11 + dustPhase * 18) % 24);
        c.beginPath();
        c.arc(px, py, 2.8, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}

/**
 * Translucent glass vase containing green stems, lance leaves, water meniscus & blooming Zambak flowers.
 */
function drawLilyVaseVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  t = 0,
  showPollen = true
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Stems extending into vase
    c.strokeStyle = '#15803D';
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (const [sx1, sy1, sx2, sy2] of [
      [-10, 42, -26, -68],
      [2, 46, 20, -80],
      [10, 44, -2, -32],
    ]) {
      c.beginPath();
      c.moveTo(sx1, sy1);
      c.quadraticCurveTo((sx1 + sx2) * 0.45, (sy1 + sy2) * 0.5, sx2, sy2);
      c.stroke();
    }

    // Long slender green lily lance leaves
    const drawLeaf = (lx: number, ly: number, angle: number, len: number) => {
      c.save();
      c.translate(lx, ly);
      c.rotate(angle);
      c.fillStyle = '#22C55E';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-13, -len * 0.35, -11, -len * 0.78, 0, -len);
      c.bezierCurveTo(11, -len * 0.78, 13, -len * 0.35, 0, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    };
    drawLeaf(-12, -8, -0.72, 58);
    drawLeaf(12, -12, 0.78, 56);
    drawLeaf(-4, -22, -0.35, 48);

    // Glass vase body (with visible water inside!)
    c.fillStyle = 'rgba(224, 242, 254, 0.85)';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    c.beginPath();
    c.moveTo(-24, -6);
    c.lineTo(-34, 46);
    c.quadraticCurveTo(0, 60, 34, 46);
    c.lineTo(24, -6);
    c.closePath();
    c.fill();
    c.stroke();

    // Water fill inside lower half of vase
    c.fillStyle = 'rgba(56, 189, 248, 0.48)';
    c.beginPath();
    c.moveTo(-28, 16);
    c.quadraticCurveTo(0, 22, 28, 16);
    c.lineTo(34, 46);
    c.quadraticCurveTo(0, 60, -34, 46);
    c.closePath();
    c.fill();

    // Water meniscus wave line
    c.strokeStyle = '#0284C7';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-27, 16);
    c.quadraticCurveTo(0, 22, 27, 16);
    c.stroke();

    // Vase top rim ellipse
    c.fillStyle = '#E0F2FE';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;
    c.beginPath();
    c.ellipse(0, -6, 24, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Two blooming Zambak heads + one closed lily bud
    const sway = Math.sin(t * 2.1) * 0.04;
    drawLilyFlowerHead(c, -28, -72, 0.72, -0.22 + sway, showPollen, t);
    drawLilyFlowerHead(c, 22, -84, 0.84, 0.18 - sway, showPollen, t + 0.5);

    // Closed pink-cream lily bud
    c.save();
    c.translate(-2, -36);
    c.rotate(-0.08 + sway);
    c.fillStyle = '#FBCFE8';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(0, 8);
    c.bezierCurveTo(-11, -4, -8, -22, 0, -28);
    c.bezierCurveTo(8, -22, 11, -4, 0, 8);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  });
}

/** Single close-up green lily lance leaf vector */
function drawLilyLeafVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.rotate(0.28);

    c.fillStyle = '#22C55E';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, 48);
    c.bezierCurveTo(-28, 12, -24, -36, 0, -56);
    c.bezierCurveTo(24, -36, 28, 12, 0, 48);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = '#15803D';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 42);
    c.lineTo(0, -44);
    c.stroke();
  });
}

/** Cute safe potted cat-grass / houseplant vector (kedi dostu bitki) */
function drawCatSafePlantVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Grassy non-toxic cat grass blades
    const blades: Array<[number, number, number]> = [
      [-28, -14, -0.55],
      [-14, -18, -0.26],
      [0, -20, 0.0],
      [14, -18, 0.25],
      [28, -14, 0.52],
    ];
    for (const [bx, by, rot] of blades) {
      c.save();
      c.translate(bx, by);
      c.rotate(rot);
      c.fillStyle = '#10B981';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(-7, 22);
      c.quadraticCurveTo(-5, -24, 0, -48);
      c.quadraticCurveTo(6, -24, 7, 22);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }

    // Terracotta / teal ceramic pot
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-36, -6);
    c.lineTo(-26, 46);
    c.quadraticCurveTo(0, 54, 26, 46);
    c.lineTo(36, -6);
    c.closePath();
    c.fill();
    c.stroke();

    drawInkCard(c, -42, -16, 84, 18, 8, '#14B8A6', P.ink, 3.6, 0);
  });
}

/** Red prohibition circle + X strike */
function drawProhibitionStrike(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  animProgress: number
): void {
  const p = clamp(animProgress);
  if (p <= 0) return;
  const s = backOut(p);
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(s, s);
    c.strokeStyle = '#DC2626';
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.stroke();

    const rCross = radius * 0.66;
    c.beginPath();
    c.moveTo(-rCross, -rCross);
    c.lineTo(rCross, rCross);
    c.moveTo(rCross, -rCross);
    c.lineTo(-rCross, rCross);
    c.stroke();
  });
}

/** Bean-shaped kidney warning icon */
function drawKidneyAlertVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    c.fillStyle = '#FB7185';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-4, -34);
    c.bezierCurveTo(-38, -38, -44, 34, -4, 34);
    c.bezierCurveTo(18, 34, 16, 12, 8, 2);
    c.bezierCurveTo(16, -12, 18, -34, -4, -34);
    c.closePath();
    c.fill();
    c.stroke();

    // Amber exclamation badge
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(24, 22, 18, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.ink;
    c.font = 'bold 22px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('!', 24, 23);
  });
}

// ============================================================================
// SCENE 1 — ZMB1_HOOK (0.00 – 2.24s)
// "Zambak kediler için çok tehlikelidir."
// Visual event inside first 3s: Lily bouquet in glass vase + cat approaching + warning X
// ============================================================================
function renderZMB1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.24);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY, false);
    drawPlantAsset(c, 92, floorY, 0.8);

    // Side cabinet holding real glass vase resting cleanly on tabletop (cabinet top = floorY - 172)
    drawCabinetAsset(c, 770, floorY, 176, 172);
    drawLilyVaseVector(c, 770, floorY - 238, 1.28, t, true);

    const catPose = evaluateCatMotion('pawReach', t, ['earTwitch', 'tailSway'], {
      expression: 'worry',
      gazeX: 0.75,
      gazeY: -0.45,
    });
    catPose.headTiltRad = 0.14;
    drawAnimatedVetNotCat(c, 392, floorY + 10, 2.08, 1, catPose);

    const enterT = clamp(t / 0.22);
    const pop = backOut(enterT);
    const strikeP = clamp((t - 0.16) / 0.34);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 498);
      card.scale(pop, pop);
      drawInkCard(card, -432, -258, 864, 516, 32, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(card, -402, -232, 804, 96, 18, '#DC2626', P.ink, 3.5, 0);
      card.fillStyle = '#FFFFFF';
      fittedText(card, 'ZAMBAK KEDİLERE ZEHİRLİ!', 0, -184, 760, style, 900, 46, 34);

      // Left tile: blooming Zambak in vase
      drawInkCard(card, -402, -116, 388, 348, 22, '#FEF2F2', '#DC2626', 4, 5);
      drawLilyVaseVector(card, -208, 42, 1.48, t, true);
      card.fillStyle = '#B91C1C';
      fittedText(card, 'Zambak Çiçeği', -208, 178, 340, style, 900, 40, 30);

      // Right tile: Danger strike
      drawInkCard(card, 14, -116, 388, 348, 22, '#FFFBEB', '#D97706', 4, 5);
      drawLilyFlowerHead(card, 208, 22, 1.18, 0.1, true, t);
      drawProhibitionStrike(card, 208, 22, 74, strikeP);
      card.fillStyle = '#B91C1C';
      fittedText(card, '✗ Çok Tehlikeli', 208, 178, 340, style, 900, 40, 30);
    });
  });

  drawTopSceneTag(ctx, 'ZAMBAK UYARISI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — ZMB2_MECHANISM (2.24 – 9.26s)
// 2.24–6.45s: "Yaprağı, poleni ya da vazodaki suyu bile böbreklere zarar verebilir."
// 6.45–9.26s: "Tüyüne bulaşan poleni yalaması bile yeterlidir."
// ============================================================================
function renderZMB2Mechanism(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.24;
  const sceneP = clamp(localT / 7.02);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const inPollenPhase = t >= 6.45;
  const phasePop = inPollenPhase ? backOut(clamp((t - 6.45) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY, false);
    drawPlantAsset(c, 92, floorY, 0.78);

    // Real lily vase resting cleanly on cabinet top in room
    drawCabinetAsset(c, 772, floorY, 172, 168);
    drawLilyVaseVector(c, 772, floorY - 232, 1.24, t, true);

    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'tailSway'], {
      expression: 'worry',
      gazeX: 0.45,
      gazeY: -0.45,
    });
    catPose.headTiltRad = inPollenPhase ? -0.14 : 0.12;
    drawAnimatedVetNotCat(c, 418, floorY + 10, 2.08, 1, catPose);

    // Visible falling golden pollen specks & pollen spots on cat cheek/coat when in pollen-lick phase
    if (inPollenPhase) {
      c.fillStyle = '#EA580C';
      c.strokeStyle = P.ink;
      c.lineWidth = 1.6;
      for (const [fx, fy] of [
        [436, floorY - 148],
        [454, floorY - 134],
        [442, floorY - 116],
        [466, floorY - 154],
      ]) {
        c.beginPath();
        c.arc(fx, fy, 4.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.fillStyle = '#F59E0B';
      for (let i = 0; i < 8; i++) {
        const px = 490 + ((i * 29) % 180);
        const py = floorY - 200 + ((i * 37 + Math.round(t * 45)) % 140);
        c.beginPath();
        c.arc(px, py, 4.5, 0, Math.PI * 2);
        c.fill();
      }
    }

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 498);
      card.scale(pop, pop);
      drawInkCard(card, -432, -258, 864, 516, 32, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(
        card,
        -402,
        -232,
        804,
        96,
        18,
        inPollenPhase ? '#B91C1C' : P.navy,
        P.ink,
        3.5,
        0
      );
      card.fillStyle = inPollenPhase ? '#FFFFFF' : P.gold;
      fittedText(
        card,
        inPollenPhase ? 'TÜYDEKİ POLEN BİLE YETERLİ!' : 'HER PARÇASI BÖBREKLERE ZARARLI',
        0,
        -184,
        760,
        style,
        900,
        42,
        30
      );

      if (!inPollenPhase) {
        // 3 equal vector tiles: Yaprak | Polen (Zambak Çiçeği) | Vazo Suyu + Kidney Alert
        const parts: Array<{ x: number; title: string; kind: 'leaf' | 'pollen' | 'vase' }> = [
          { x: -402, title: 'Yaprağı', kind: 'leaf' },
          { x: -124, title: 'Poleni', kind: 'pollen' },
          { x: 154, title: 'Vazo Suyu', kind: 'vase' },
        ];
        for (const p of parts) {
          drawInkCard(card, p.x, -116, 248, 250, 20, '#FEF2F2', '#DC2626', 4, 5);
          const cx = p.x + 124;
          if (p.kind === 'leaf') {
            drawLilyLeafVector(card, cx, -10, 0.98);
          } else if (p.kind === 'pollen') {
            drawLilyFlowerHead(card, cx, -10, 0.95, 0.08, true, t);
          } else {
            drawLilyVaseVector(card, cx, 4, 1.02, t, false);
          }
          card.fillStyle = '#B91C1C';
          fittedText(card, p.title, cx, 96, 224, style, 900, 34, 26);
        }

        // Bottom kidney warning bar
        drawInkCard(card, -402, 152, 804, 80, 18, '#FFFBEB', '#D97706', 3.8, 4);
        drawKidneyAlertVector(card, -328, 192, 0.62);
        card.fillStyle = P.ink;
        fittedText(card, 'Böbreklere Ciddi Zarar Verebilir!', 38, 193, 660, style, 900, 36, 28);
      } else {
        card.save();
        card.scale(0.94 + 0.06 * phasePop, 0.94 + 0.06 * phasePop);

        // Left: Lily flower shedding bright orange pollen onto cat fur patch
        drawInkCard(card, -402, -116, 388, 348, 22, '#FFFBEB', '#D97706', 4, 5);
        drawLilyFlowerHead(card, -250, -24, 0.88, 0.35, true, t);
        // Cat fur wave patch with orange pollen grains
        drawInkCard(card, -244, 54, 168, 72, 20, '#FDE68A', P.ink, 3.2, 0);
        card.fillStyle = '#F97316';
        for (const [gx, gy] of [
          [-210, 82],
          [-182, 96],
          [-156, 78],
          [-132, 94],
          [-104, 84],
        ]) {
          card.beginPath();
          card.arc(gx, gy, 6.5, 0, Math.PI * 2);
          card.fill();
        }
        card.fillStyle = '#B45309';
        fittedText(card, 'Tüyüne Bulaşan Polen', -208, 178, 352, style, 900, 36, 28);

        // Right: Licking hazard alert
        drawInkCard(card, 14, -116, 388, 348, 22, '#FEF2F2', '#DC2626', 4, 5);
        drawKidneyAlertVector(card, 208, 16, 1.38);
        card.fillStyle = '#B91C1C';
        fittedText(card, 'Yalaması Bile Riskli!', 208, 178, 352, style, 900, 36, 28);

        card.restore();
      }
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'NEDEN ÇOK TEHLİKELİ?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — ZMB3_CLINICAL_WARNING (9.26 – 14.15s)
// v3.6.4: Critical clinical guidance in FIRST HALF (9.26s <= min(18, 23.64*0.6)=14.18s)!
// "Kusma, halsizlik ya da iştahsızlık varsa hemen acil veterinere gidin."
// ============================================================================
function renderZMB3ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 9.26;
  const sceneP = clamp(localT / 4.89);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.035, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1165;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawRugAsset(c, SAFE_CX, floorY + 24, 520, 48);

    drawAnimatedVetNotVet(c, 336, floorY + 6, 1.24, t);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'discomfort',
      gazeX: -0.65,
      gazeY: -0.25,
    });
    catPose.torsoOffsetY += 6;
    drawAnimatedVetNotCat(c, 646, floorY + 8, 2.02, -1, catPose);

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 446);
      cc.scale(pop, pop);
      drawInkCard(cc, -432, -214, 864, 428, 30, '#FFFFFF', '#DC2626', 5.5, 10);

      // Red header bar + white circle with red medical cross
      drawInkCard(cc, -402, -188, 804, 96, 18, '#DC2626', P.ink, 3.5, 0);
      cc.fillStyle = '#FFFFFF';
      cc.strokeStyle = P.ink;
      cc.lineWidth = 3.8;
      cc.beginPath();
      cc.arc(-342, -140, 31, 0, Math.PI * 2);
      cc.fill();
      cc.stroke();
      cc.fillStyle = '#DC2626';
      roundedRectPath(cc, -348, -158, 12, 36, 3);
      cc.fill();
      roundedRectPath(cc, -360, -146, 36, 12, 3);
      cc.fill();

      cc.fillStyle = '#FFFFFF';
      fittedText(cc, 'NE ZAMAN VETERİNER?', 2, -140, 560, style, 900, 44, 34);

      // Small lily warning icon on header right reminding cause
      cc.fillStyle = '#FEF2F2';
      cc.strokeStyle = P.ink;
      cc.lineWidth = 3;
      cc.beginPath();
      cc.arc(348, -140, 32, 0, Math.PI * 2);
      cc.fill();
      cc.stroke();
      drawLilyFlowerHead(cc, 348, -140, 0.42, 0, false, t);

      const signs: Array<{ x: number; label1: string; label2: string; kind: 'vomit' | 'lethargy' | 'appetite' }> = [
        { x: -402, label1: 'Kusma', label2: 'Belirtisi', kind: 'vomit' },
        { x: -124, label1: 'Halsizlik', label2: 'Durgunluk', kind: 'lethargy' },
        { x: 154, label1: 'İştahsızlık', label2: 'Yememe', kind: 'appetite' },
      ];
      for (const s of signs) {
        drawInkCard(cc, s.x, -72, 248, 258, 20, '#FEF2F2', '#DC2626', 4, 4);
        const icx = s.x + 124;
        const icy = 10;

        if (s.kind === 'lethargy') {
          drawInkCard(cc, icx - 42, icy - 24, 78, 48, 10, '#FFFFFF', P.ink, 3.5, 0);
          cc.fillStyle = P.ink;
          roundedRectPath(cc, icx + 36, icy - 10, 10, 20, 4);
          cc.fill();
          cc.fillStyle = '#DC2626';
          roundedRectPath(cc, icx - 34, icy - 16, 18, 32, 4);
          cc.fill();
        } else if (s.kind === 'vomit') {
          cc.strokeStyle = '#DC2626';
          cc.lineWidth = 6;
          cc.lineCap = 'round';
          cc.beginPath();
          cc.arc(icx, icy, 28, 0.2, Math.PI * 1.7);
          cc.stroke();
          cc.fillStyle = '#DC2626';
          cc.beginPath();
          cc.arc(icx, icy, 9, 0, Math.PI * 2);
          cc.fill();
        } else {
          drawPetBowlAsset(cc, icx, icy + 22, 'foodBowl', 1.12);
          drawProhibitionStrike(cc, icx, icy - 6, 38, 1);
        }

        cc.fillStyle = '#B91C1C';
        fittedText(cc, s.label1, icx, 114, 224, style, 900, 34, 28);
        fittedText(cc, s.label2, icx, 152, 224, style, 800, 32, 26);
      }
    });

    renderSoftDirectionalLight(
      c,
      260,
      400,
      480,
      'rgba(255, 248, 230, 0.08)',
      'rgba(167, 243, 208, 0.03)'
    );
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'ACİL VETERİNER BELİRTİLERİ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — ZMB4_SAFE_ACTION (14.15 – 17.81s)
// 14.15–15.85s: "Evde zambak bulundurmayın."
// 15.85–17.81s: "Kedi dostu bitkileri tercih edin."
// ============================================================================
function renderZMB4SafeAction(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 14.15;
  const sceneP = clamp(localT / 3.66);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.035 }, sceneP, t);
  const inSafePlantPhase = t >= 15.85;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY, true);

    // Safe cat grass pot seated firmly on floor beside happy cat
    drawCatSafePlantVector(c, 336, floorY - 48, 1.48);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.5,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(c, 608, floorY + 12, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.22);
    const pop = backOut(enterT);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 502);
      card.scale(pop, pop);
      drawInkCard(card, -432, -254, 864, 508, 32, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(card, -402, -228, 804, 92, 18, '#0F766E', P.ink, 3.5, 0);
      card.fillStyle = P.gold;
      fittedText(card, 'EVDE GÜVENLİ BİTKİ SEÇİMİ', 0, -182, 760, style, 900, 44, 34);

      // Left half: Zambak vase with red X
      drawInkCard(
        card,
        -402,
        -116,
        388,
        344,
        22,
        '#FEF2F2',
        inSafePlantPhase ? P.ink : '#DC2626',
        inSafePlantPhase ? 3.5 : 5.5,
        5
      );
      drawLilyVaseVector(card, -208, 34, 1.32, t, false);
      drawProhibitionStrike(card, -208, 8, 72, 1);
      card.fillStyle = '#B91C1C';
      fittedText(card, '✗ Zambak Yok', -208, 174, 348, style, 900, 40, 30);

      // Right half: Cat-friendly plant with green checkmark
      drawInkCard(
        card,
        14,
        -116,
        388,
        344,
        22,
        '#ECFDF5',
        inSafePlantPhase ? '#0F766E' : P.ink,
        inSafePlantPhase ? 5.5 : 4,
        5
      );
      drawCatSafePlantVector(card, 208, 36, 1.75);
      card.fillStyle = '#10B981';
      card.strokeStyle = P.ink;
      card.lineWidth = 3.8;
      card.beginPath();
      card.arc(286, -42, 28, 0, Math.PI * 2);
      card.fill();
      card.stroke();
      card.strokeStyle = '#FFFFFF';
      card.lineWidth = 5;
      card.lineCap = 'round';
      card.lineJoin = 'round';
      card.beginPath();
      card.moveTo(274, -42);
      card.lineTo(283, -33);
      card.lineTo(300, -52);
      card.stroke();

      card.fillStyle = '#0F766E';
      fittedText(card, '✓ Kedi Dostu Bitki', 208, 174, 348, style, 900, 40, 30);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'GÜVENLİ EV ORTAMI', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — ZMB5_COMMENT_CTA (17.81 – 22.41s)
// "Evinizde çiçek yetiştiriyor musunuz, yoksa uzak mı duruyorsunuz? Yorumlara yazın."
// ============================================================================
function renderZMB5CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 17.81;
  const sceneP = clamp(localT / 4.6);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  const lookPhase = smoothstep(clamp((localT - 1.1) / 0.9));
  const gazeX = -0.8 + lookPhase * 1.6;
  const leftHighlight = localT < 2.1;
  const rightHighlight = localT >= 2.1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY, true);
    drawCatSafePlantVector(c, 224, floorY - 46, 1.24);

    const catPose = evaluateCatMotion('pawReach', t, ['tailSway', 'earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX,
      gazeY: -0.45,
    });
    catPose.headTiltRad = -0.12 + lookPhase * 0.24;
    drawAnimatedVetNotCat(c, 534, floorY + 10, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.22);
    const pop = backOut(enterT);

    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 326);
      qc.scale(pop, pop);
      drawInkCard(qc, -432, -88, 864, 176, 28, P.navy, P.gold, 5, 8);
      qc.fillStyle = P.gold;
      fittedText(qc, 'EVİNİZDE ÇİÇEK VAR MI?', 0, -28, 800, style, 900, 44, 34);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'YORUMLARA YAZIN!', 0, 38, 800, style, 900, 40, 32);
    });

    const lScale = (leftHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(c, (lc) => {
      lc.translate(278, 594);
      lc.scale(lScale, lScale);
      drawInkCard(
        lc,
        -206,
        -136,
        412,
        272,
        26,
        '#FFFFFF',
        leftHighlight ? '#0F766E' : P.ink,
        leftHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(lc, -182, -112, 364, 76, 16, '#0F766E', P.ink, 3.2, 0);
      lc.fillStyle = '#FFFFFF';
      fittedText(lc, '1. Çiçek Var', 0, -74, 336, style, 900, 36, 28);
      drawCatSafePlantVector(lc, 0, 56, 1.32);
    });

    const rScale = (rightHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(c, (rc) => {
      rc.translate(730, 594);
      rc.scale(rScale, rScale);
      drawInkCard(
        rc,
        -206,
        -136,
        412,
        272,
        26,
        '#FFFFFF',
        rightHighlight ? '#0284C7' : P.ink,
        rightHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(rc, -182, -112, 364, 76, 16, '#0284C7', P.ink, 3.2, 0);
      rc.fillStyle = '#FFFFFF';
      fittedText(rc, '2. Uzak Duruyorum', 0, -74, 336, style, 900, 36, 28);
      drawLilyFlowerHead(rc, 0, 48, 0.88, 0, false, t);
      drawProhibitionStrike(rc, 0, 48, 52, 1);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.26);
  }
  drawTopSceneTag(ctx, 'SİZİN EVDE DURUM NE?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — ZMB6_SERIES_BRIDGE (22.41 – 23.64s)
// "Yeni bölüm yarın."
// ============================================================================
function renderZMB6SeriesBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 22.41;
  const sceneP = clamp(localT / 1.23);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY, true);
    drawCatSafePlantVector(c, 316, floorY - 42, 1.32);

    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 588, floorY + 12, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.2);
    const pop = backOut(enterT);

    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 486);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -220, 864, 440, 32, '#FFFFFF', P.teal, 5.5, 10);

      drawInkCard(sc, -402, -194, 804, 92, 18, P.navy, P.ink, 3.5, 0);
      sc.fillStyle = P.gold;
      fittedText(sc, 'VET NOT · SERİ DEVAMI', 0, -148, 760, style, 900, 44, 34);

      drawInkCard(sc, -402, -80, 804, 146, 22, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, 'Yeni Bölüm Yarın Yayında!', 0, -28, 740, style, 900, 44, 34);
      sc.fillStyle = '#0F766E';
      fittedText(sc, '✓ Zambaksız Kedi Dostu Ev', 0, 30, 740, style, 800, 34, 26);

      const subPulse = 1 + Math.sin(localT * 6) * 0.025;
      sc.save();
      sc.translate(0, 142);
      sc.scale(subPulse, subPulse);
      drawInkCard(sc, -230, -44, 460, 88, 22, '#DC2626', P.ink, 4, 5);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'ABONE OLUN', 0, 2, 420, style, 900, 42, 34);
      sc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
  drawTopSceneTag(ctx, 'DEVAMI YARIN · ABONE OL', P.navy, P.gold, style);
}

export function renderCatLilyToxicScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatLilyToxicSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'ZMB1_HOOK':
      renderZMB1Hook(ctx, progress, t, style);
      break;
    case 'ZMB2_MECHANISM':
      renderZMB2Mechanism(ctx, progress, t, style);
      break;
    case 'ZMB3_CLINICAL_WARNING':
      renderZMB3ClinicalWarning(ctx, progress, t, style);
      break;
    case 'ZMB4_SAFE_ACTION':
      renderZMB4SafeAction(ctx, progress, t, style);
      break;
    case 'ZMB5_COMMENT_CTA':
      renderZMB5CommentCta(ctx, progress, t, style);
      break;
    case 'ZMB6_SERIES_BRIDGE':
      renderZMB6SeriesBridge(ctx, progress, t, style);
      break;
  }
}

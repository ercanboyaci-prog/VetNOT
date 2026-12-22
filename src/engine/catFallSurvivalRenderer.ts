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
import type { CatFallSurvivalSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_FALL_SURVIVAL_SCENE_SET = new Set<string>([
  'CFS1_HOOK',
  'CFS2_RIGHTING_REFLEX',
  'CFS3_PARACHUTE_DRAG',
  'CFS4_PAW_ABSORPTION',
  'CFS5_SAFETY_NET_CLINIC',
  'CFS6_INTERACTIVE_CTA',
]);

export function isCatFallSurvivalScene(sceneId: SceneId): sceneId is CatFallSurvivalSceneId {
  return CAT_FALL_SURVIVAL_SCENE_SET.has(sceneId);
}

export const CAT_FALL_SURVIVAL_BOTTOM_CALLOUTS: Partial<
  Record<
    CatFallSurvivalSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CFS1_HOOK: {
    line1: 'Kediler yüksekten düştüğünde',
    highlight: 'neden daha az yaralanır?',
    variant: 'info',
  },
  CFS2_RIGHTING_REFLEX: {
    line1: 'İç kulak dengeyi algılar,',
    highlight: 'esnek omurgayla 4 ayak iner!',
    variant: 'safe',
  },
  CFS3_PARACHUTE_DRAG: {
    line1: 'Bacakları açıp gevşeyerek',
    highlight: 'paraşüt etkisi oluştururlar',
    variant: 'safe',
  },
  CFS4_PAW_ABSORPTION: {
    line1: 'Güçlü bacaklar ve pati yastığı',
    highlight: 'darbe enerjisini emer',
    variant: 'safe',
  },
  CFS5_SAFETY_NET_CLINIC: {
    line1: 'Mutlaka pencere filesi takın,',
    highlight: 'düşerse hemen veterinere gidin',
    variant: 'warning',
  },
  CFS6_INTERACTIVE_CTA: {
    line1: 'Pencerelerinizde kedi filesi var mı?',
    highlight: 'Yorumlarda yazın!',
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
    const pw = Math.max(320, tw + 68);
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

function drawCleanRoomBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  // Only low corner floor plants strictly below cards (top y ~ 1060)
  drawPlantAsset(ctx, 96, floorY, 0.85);
  drawPlantAsset(ctx, 984, floorY, 0.8);
  drawRugAsset(ctx, W / 2, floorY + 26, 510, 54);
}

/** Stylized mid-air orange cat silhouette used inside physics & anatomy diagrams (cat-only visual) */
function drawDiagramCatSilhouette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angleRad: number,
  spineArch = 0,
  legSpread = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(angleRad);
    c.scale(scale, scale);

    // Curved agile tail
    c.strokeStyle = P.ink;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-42, -2);
    c.quadraticCurveTo(-78, -28 - spineArch * 16, -68, -54);
    c.stroke();
    c.strokeStyle = '#F59E0B';
    c.lineWidth = 5.5;
    c.stroke();

    // Extended front & back legs (controlled by legSpread 0..1)
    const spreadX = 16 + legSpread * 28;
    const dropY = 34 - legSpread * 16;
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;

    // Back leg
    c.save();
    c.translate(-26, 6);
    c.rotate(0.28 + legSpread * 0.62);
    roundedRectPath(c, -8, 0, 16, dropY, 8);
    c.fill();
    c.stroke();
    c.restore();

    // Front leg
    c.save();
    c.translate(22, 6);
    c.rotate(-0.28 - legSpread * 0.62);
    roundedRectPath(c, -8, 0, 16, dropY, 8);
    c.fill();
    c.stroke();
    c.restore();

    // Flexible arched torso
    c.fillStyle = '#F59E0B';
    c.beginPath();
    c.moveTo(-44, 4);
    c.quadraticCurveTo(0, -34 - spineArch * 20, 38, -2);
    c.quadraticCurveTo(0, 22 - spineArch * 8, -44, 4);
    c.closePath();
    c.fill();
    c.stroke();

    // Head with triangular cat ears
    c.save();
    c.translate(38 + spreadX * 0.08, -10);
    // Left & right ears
    c.beginPath();
    c.moveTo(-14, -10);
    c.lineTo(-18, -32);
    c.lineTo(-2, -18);
    c.closePath();
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(4, -16);
    c.lineTo(16, -34);
    c.lineTo(18, -10);
    c.closePath();
    c.fill();
    c.stroke();

    // Round cat head
    c.beginPath();
    c.arc(0, 0, 20, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Expressive eyes
    c.fillStyle = '#0F766E';
    c.beginPath();
    c.arc(-6, -2, 3.2, 0, Math.PI * 2);
    c.arc(7, -2, 3.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  });
}

/** Inner-ear semicircular canal balance icon */
function drawVestibularEarIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  pulse: number
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Pulsing golden balance ripples
    for (let i = 0; i < 2; i++) {
      const rp = (pulse + i * 0.5) % 1;
      c.strokeStyle = `rgba(217, 119, 6, ${(1 - rp) * 0.55})`;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, 56 + rp * 34, 0, Math.PI * 2);
      c.stroke();
    }

    // Cat outer ear frame
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(-48, 36);
    c.quadraticCurveTo(-56, -42, -6, -64);
    c.quadraticCurveTo(50, -40, 44, 34);
    c.quadraticCurveTo(0, 60, -48, 36);
    c.closePath();
    c.fill();
    c.stroke();

    // Inner pink ear + vestibular spiral loop
    c.fillStyle = '#FFE4E6';
    c.beginPath();
    c.moveTo(-30, 22);
    c.quadraticCurveTo(-34, -24, -4, -40);
    c.quadraticCurveTo(28, -24, 24, 22);
    c.closePath();
    c.fill();

    // Semicircular balance loop
    c.strokeStyle = '#0F766E';
    c.lineWidth = 5.5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(-6, -2, 18, Math.PI * 0.25, Math.PI * 1.9);
    c.stroke();
    c.beginPath();
    c.arc(8, 8, 12, Math.PI * 0.9, Math.PI * 2.45);
    c.stroke();

    // Balance center dot
    c.fillStyle = P.gold;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 4, 6.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

/** Safety window mesh net diagram icon */
function drawSafetyNetIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  badgeFill = '#10B981',
  badgeKind: 'check' | 'question' = 'check'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Frame
    drawInkCard(c, -66, -66, 132, 132, 16, '#EFF6FF', P.ink, 4.5, 0);

    // Cross-hatched protective mesh net
    c.save();
    roundedRectPath(c, -56, -56, 112, 112, 10);
    c.clip();
    c.strokeStyle = badgeKind === 'check' ? '#0F766E' : '#94A3B8';
    c.lineWidth = 2.8;
    if (badgeKind === 'question') c.setLineDash([7, 6]);
    for (let k = -80; k <= 80; k += 20) {
      c.beginPath();
      c.moveTo(k, -60);
      c.lineTo(k, 60);
      c.moveTo(-60, k);
      c.lineTo(60, k);
      c.stroke();
    }
    c.setLineDash([]);
    c.restore();

    // Bold inner border
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    roundedRectPath(c, -56, -56, 112, 112, 10);
    c.stroke();

    // Shield badge at bottom-right
    c.fillStyle = badgeFill;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(46, 46, 26, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    if (badgeKind === 'check') {
      c.strokeStyle = '#FFFFFF';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(35, 46);
      c.lineTo(43, 55);
      c.lineTo(58, 38);
      c.stroke();
    } else {
      c.fillStyle = '#0B2F3A';
      c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('?', 46, 48);
    }
  });
}

function drawClinicCrossBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  bg = '#DC2626'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = bg;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#FFFFFF';
    const barW = radius * 0.34;
    const barL = radius * 1.12;
    roundedRectPath(c, -barW / 2, -barL / 2, barW, barL, 5);
    c.fill();
    roundedRectPath(c, -barL / 2, -barW / 2, barL, barW, 5);
    c.fill();
  });
}

// ============================================================================
// SCENE 1 — CFS1_HOOK (0.00 – 4.53s)
// "Kediler yüksekten düştüğünde neden daha az yaralanır, hiç merak etmediniz mi?"
// ============================================================================
function renderCFS1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.53);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    // Tall wooden cat-tree perch on the right so cat peeks downward cleanly from height
    const perchY = 1098;
    drawInkCard(c, 742, perchY + 24, 34, floorY - perchY - 12, 10, '#D97706', P.ink, 4, 0);
    drawInkCard(c, 616, perchY - 6, 286, 42, 16, '#FDE68A', P.ink, 4.5, 6);

    // Surprised / curious orange cat sitting on top of the perch looking down
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch', 'blink'], {
      expression: t < 2.2 ? 'curiosity' : 'surprise',
      gazeX: -0.58,
      gazeY: 0.42,
    });
    drawAnimatedVetNotCat(c, 760, perchY + 6, 2.08, -1, catPose);

    // Left vertical height-physics indicator card (strictly clear of right perch cat!)
    if (t >= 0.25) {
      const subPop = backOut(clamp((t - 0.25) / 0.26));
      withSafeContext(c, (lc) => {
        lc.translate(292, 692);
        lc.scale(subPop, subPop);
        drawInkCard(lc, -232, -162, 464, 324, 28, '#FFFFFF', P.teal, 5, 8);
        // Downward dashed trajectory behind falling mini cat
        lc.strokeStyle = '#0F766E';
        lc.lineWidth = 4;
        lc.setLineDash([8, 8]);
        lc.beginPath();
        lc.moveTo(-92, -122);
        lc.lineTo(-92, 68);
        lc.stroke();
        lc.setLineDash([]);

        // Animated mini cat falling down safely inside card
        const dropLoop = (t * 0.62) % 1;
        const miniY = -92 + dropLoop * 116;
        drawDiagramCatSilhouette(lc, -92, miniY, 1.05, Math.PI * (1 - smoothstep(clamp(dropLoop * 1.35))), 0.4, 0.45);

        lc.fillStyle = P.navy;
        fittedText(lc, '3 DOĞAL', 96, -34, 230, style, 900, 44, 38);
        fittedText(lc, 'KORUMA', 96, 22, 230, style, 900, 44, 38);
        lc.fillStyle = '#0F766E';
        fittedText(lc, 'REFLEKSİ', 96, 78, 230, style, 900, 42, 36);
      });
    }
  });

  // Top Hook Card pops in cleanly at 0.14s (960px = 88.9% width, y = 232..486)
  if (t >= 0.12) {
    const pop = backOut(clamp((t - 0.12) / 0.24));
    withSafeContext(ctx, (c) => {
      c.translate(W / 2, 358);
      c.scale(pop, pop);
      drawInkCard(c, -480, -126, 960, 252, 32, P.navy, P.gold, 5.5, 10);
      c.fillStyle = P.gold;
      fittedText(c, 'YÜKSEKTEN DÜŞÜNCE', 0, -48, 900, style, 900, 56, 44);
      c.fillStyle = '#FFFFFF';
      fittedText(c, 'NEDEN DAHA AZ YARALANIR?', 0, 38, 900, style, 900, 50, 42);
    });
  }

  drawTopSceneTag(ctx, 'KEDİ FİZİĞİ · 3 BİLİMSEL SIR', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — CFS2_RIGHTING_REFLEX (4.53 – 14.06s)
// Cue 2 (4.53–9.83s): İç kulak denge sistemi yukarı-aşağı algılar
// Cue 3 (9.83–14.06s): Esnek omurgayla hızla dönerek dört ayak üzerine iner
// ============================================================================
function renderCFS2RightingReflex(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 4.53;
  const sceneP = clamp(localT / 9.53);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const inSpinePhase = t >= 9.83;
  const phasePop = inSpinePhase ? backOut(clamp((t - 9.83) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    // Attentive orange cat sitting below card, tilting head in balance phase or stretching in spine phase
    const catPose = evaluateCatMotion(
      inSpinePhase ? 'stretch' : 'sit',
      t,
      inSpinePhase ? ['tailSway', 'blink'] : ['headTilt', 'earTwitch', 'blink'],
      {
        expression: inSpinePhase ? 'happiness' : 'curiosity',
        gazeX: 0,
        gazeY: -0.25,
      }
    );
    if (!inSpinePhase) {
      catPose.headTiltRad = Math.sin(t * 2.4) * 0.16;
    }
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedText(
        mc,
        inSpinePhase ? '1. SIR · ESNEK OMURGA' : '1. SIR · DENGE SİSTEMİ',
        0,
        -222,
        850,
        style,
        900,
        54,
        44
      );

      if (!inSpinePhase) {
        // Phase A: Vestibular Ear Balance + Up/Down Gravity Orientation
        drawInkCard(mc, -448, -144, 434, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
        drawVestibularEarIcon(mc, -231, -8, 1.48, (t * 0.65) % 1);
        mc.fillStyle = '#B45309';
        fittedText(mc, 'İç Kulak', -231, 146, 390, style, 900, 44, 40);
        fittedText(mc, 'Dengesi', -231, 204, 390, style, 900, 44, 40);

        drawInkCard(mc, 14, -144, 434, 416, 24, '#ECFDF5', '#0F766E', 4.5, 5);
        // Up & Down Orientation Arrows
        const pulseArrow = Math.sin(t * 4.5) * 6;
        mc.fillStyle = '#0F766E';
        mc.strokeStyle = P.ink;
        mc.lineWidth = 3.5;
        // Up arrow
        mc.beginPath();
        mc.moveTo(231, -112 - pulseArrow);
        mc.lineTo(264, -68 - pulseArrow);
        mc.lineTo(245, -68 - pulseArrow);
        mc.lineTo(245, -24 - pulseArrow);
        mc.lineTo(217, -24 - pulseArrow);
        mc.lineTo(217, -68 - pulseArrow);
        mc.lineTo(198, -68 - pulseArrow);
        mc.closePath();
        mc.fill();
        mc.stroke();

        // Horizon dot
        mc.fillStyle = P.gold;
        mc.beginPath();
        mc.arc(231, -2, 11, 0, Math.PI * 2);
        mc.fill();
        mc.stroke();

        // Down arrow
        mc.fillStyle = '#D97706';
        mc.beginPath();
        mc.moveTo(231, 108 + pulseArrow);
        mc.lineTo(264, 64 + pulseArrow);
        mc.lineTo(245, 64 + pulseArrow);
        mc.lineTo(245, 20 + pulseArrow);
        mc.lineTo(217, 20 + pulseArrow);
        mc.lineTo(217, 64 + pulseArrow);
        mc.lineTo(198, 64 + pulseArrow);
        mc.closePath();
        mc.fill();
        mc.stroke();

        mc.fillStyle = '#0F766E';
        fittedText(mc, 'Yukarı & Aşağı', 231, 152, 396, style, 900, 44, 38);
        fittedText(mc, 'Anında Algılar', 231, 208, 396, style, 900, 44, 38);
      } else {
        // Phase B: Animated 180-degree Flexible Spine Righting Rotation
        mc.save();
        mc.scale(0.92 + 0.08 * phasePop, 0.92 + 0.08 * phasePop);
        drawInkCard(mc, -448, -144, 896, 416, 24, '#F0FDFA', '#0F766E', 4.5, 5);

        const spinP = clamp(((t - 9.83) % 2.4) / 1.75);
        const smoothSpin = smoothstep(spinP);
        const angle = Math.PI * (1 - smoothSpin);
        const arch = Math.sin(smoothSpin * Math.PI);

        // Step 1 static mini (upside down) -> Step 2 live twisting cat -> Step 3 upright landing
        mc.fillStyle = '#64748B';
        fittedText(mc, '1. Ters', -296, -98, 220, style, 800, 36, 32);
        drawDiagramCatSilhouette(mc, -296, 26, 1.05, Math.PI, 0.15, 0.1);

        mc.fillStyle = '#D97706';
        fittedText(mc, '2. Dönüş', 0, -98, 220, style, 900, 36, 32);
        // Clean rotation arc cleanly clear of cat silhouette
        mc.strokeStyle = 'rgba(15, 118, 110, 0.42)';
        mc.lineWidth = 5;
        mc.setLineDash([8, 7]);
        mc.beginPath();
        mc.arc(0, 26, 112, Math.PI * 1.15, Math.PI * 1.85);
        mc.stroke();
        mc.setLineDash([]);
        drawDiagramCatSilhouette(mc, 0, 26, 1.42, angle, arch, 0.25);

        mc.fillStyle = '#0F766E';
        fittedText(mc, '3. Dört Ayak', 296, -98, 240, style, 900, 36, 32);
        drawDiagramCatSilhouette(mc, 296, 26, 1.05, 0, 0.1, 0.35);

        mc.fillStyle = P.navy;
        fittedText(mc, 'Hızla Dönüp 4 Ayak Üzerine İner', 0, 208, 840, style, 900, 44, 38);
        mc.restore();
      }
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, '1. SIR · DOĞRULTMA REFLEKSİ', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CFS3_PARACHUTE_DRAG (14.06 – 23.11s)
// Cue 4 (14.06–18.82s): Bacakları yana açıp vücudu gevşetirler
// Cue 5 (18.82–23.11s): Hava direnci artar, paraşüt gibi düşüş yavaşlar
// ============================================================================
function renderCFS3ParachuteDrag(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 14.06;
  const sceneP = clamp(localT / 9.05);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const inParachutePhase = t >= 18.82;
  const phasePop = inParachutePhase ? backOut(clamp((t - 18.82) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    // Alert/curious cat sitting on floor gazing upward at the gliding diagram
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: inParachutePhase ? 'relaxed' : 'alert',
      gazeX: 0,
      gazeY: -0.45,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;

    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedText(
        mc,
        inParachutePhase ? '2. SIR · HAVA DİRENCİ' : '2. SIR · PARAŞÜT ETKİSİ',
        0,
        -222,
        850,
        style,
        900,
        54,
        44
      );

      mc.save();
      if (inParachutePhase) {
        mc.scale(0.93 + 0.07 * phasePop, 0.93 + 0.07 * phasePop);
      }
      drawInkCard(mc, -448, -144, 896, 416, 24, '#EFF6FF', '#0284C7', 4.5, 5);

      const floatBob = Math.sin(t * 2.6) * 12;
      const legOpen = inParachutePhase ? 1.0 : smoothstep(clamp((t - 14.24) / 1.4));

      // Upward aerodynamic airflow streaks (stronger in Phase B)
      const streamCount = inParachutePhase ? 5 : 3;
      for (let i = 0; i < streamCount; i++) {
        const sx = -290 + i * (580 / (streamCount - 1));
        const flow = ((t * 1.4 + i * 0.24) % 1);
        const sy1 = 148 - flow * 165;
        const sy2 = sy1 - 46;
        mc.strokeStyle = inParachutePhase ? 'rgba(2, 132, 199, 0.72)' : 'rgba(14, 165, 233, 0.48)';
        mc.lineWidth = 5.5;
        mc.lineCap = 'round';
        mc.beginPath();
        mc.moveTo(sx, sy1);
        mc.lineTo(sx, sy2);
        // Arrow head up
        mc.moveTo(sx - 10, sy2 + 12);
        mc.lineTo(sx, sy2);
        mc.lineTo(sx + 10, sy2 + 12);
        mc.stroke();
      }

      if (inParachutePhase) {
        // Translucent golden-teal parachute canopy arc cleanly above the splayed gliding cat
        mc.save();
        mc.translate(0, -64 + floatBob);
        mc.fillStyle = 'rgba(251, 191, 36, 0.36)';
        mc.strokeStyle = '#0F766E';
        mc.lineWidth = 4.5;
        mc.beginPath();
        mc.arc(0, 20, 132, Math.PI * 1.1, Math.PI * 1.9);
        mc.closePath();
        mc.fill();
        mc.stroke();

        // Parachute suspension cords connecting canopy edges to shoulders
        mc.strokeStyle = 'rgba(11, 47, 58, 0.45)';
        mc.lineWidth = 2.8;
        mc.beginPath();
        mc.moveTo(-116, 12);
        mc.lineTo(-42, 96);
        mc.moveTo(116, 12);
        mc.lineTo(42, 96);
        mc.stroke();
        mc.restore();
      }

      // Gliding splayed cat in center of aerodynamic stage
      drawDiagramCatSilhouette(mc, 0, (inParachutePhase ? 62 : 32) + floatBob, 1.48, 0, -0.15, legOpen);

      mc.fillStyle = '#0369A1';
      fittedText(
        mc,
        inParachutePhase ? 'Paraşüt Gibi Düşüşü Yavaşlar' : 'Bacakları Yana Açar & Gevşer',
        0,
        214,
        840,
        style,
        900,
        45,
        38
      );
      mc.restore();
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, '2. SIR · PARAŞÜT ETKİSİ', '#0284C7', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CFS4_PAW_ABSORPTION (23.11 – 28.21s)
// "Yere değdikleri anda güçlü bacakları ve yumuşak pati yastıkları darbeyi emer."
// ============================================================================
function renderCFS4PawAbsorption(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 23.11;
  const sceneP = clamp(localT / 5.1);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  // Rhythmic cushion bounce [0..1]
  const bounce = 0.5 + 0.5 * Math.sin(t * 4.2);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    // Cat performing soft cushion landing pose on the rug
    const catPose = evaluateCatMotion('land', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0,
      gazeY: -0.2,
    });
    catPose.torsoOffsetY += bounce * 10;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedText(mc, '3. SIR · DARBE EMİLİMİ', 0, -222, 850, style, 900, 54, 44);

      // Left Panel: Springy Strong Cat Legs
      drawInkCard(mc, -448, -144, 434, 416, 24, '#ECFDF5', '#0F766E', 4.5, 5);
      // Draw spring-coil shock absorber leg graphic
      const compY = bounce * 26;
      mc.save();
      mc.translate(-231, -6);
      // Ground line
      mc.strokeStyle = P.ink;
      mc.lineWidth = 5;
      mc.beginPath();
      mc.moveTo(-95, 76);
      mc.lineTo(95, 76);
      mc.stroke();
      // Zig-zag muscle spring
      mc.strokeStyle = '#0F766E';
      mc.lineWidth = 9;
      mc.lineJoin = 'round';
      mc.beginPath();
      const topY = -82 + compY;
      const segs = 5;
      mc.moveTo(0, topY);
      for (let s = 1; s <= segs; s++) {
        const yy = topY + ((72 - topY) * s) / segs;
        const xx = s === segs ? 0 : s % 2 === 1 ? -34 : 34;
        mc.lineTo(xx, yy);
      }
      mc.stroke();
      // Amber cat paw cap on top
      mc.fillStyle = '#F59E0B';
      mc.strokeStyle = P.ink;
      mc.lineWidth = 4;
      roundedRectPath(mc, -36, topY - 26, 72, 34, 16);
      mc.fill();
      mc.stroke();
      mc.restore();

      mc.fillStyle = '#0F766E';
      fittedText(mc, 'Güçlü Bacaklar', -231, 152, 396, style, 900, 44, 38);
      fittedText(mc, 'Yay Gibi Esner', -231, 208, 396, style, 900, 44, 38);

      // Right Panel: Soft Pink Paw Pad Cushion Absorbing Impact Waves
      drawInkCard(mc, 14, -144, 434, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
      mc.save();
      mc.translate(231, -6);
      // Dissipation ripples on cushion floor
      for (let r = 0; r < 2; r++) {
        const rr = ((t * 0.8 + r * 0.5) % 1);
        mc.strokeStyle = `rgba(217, 119, 6, ${(1 - rr) * 0.65})`;
        mc.lineWidth = 4.5;
        mc.beginPath();
        mc.ellipse(0, 62, 54 + rr * 76, 14 + rr * 12, 0, 0, Math.PI * 2);
        mc.stroke();
      }
      // Ginger cat paw + soft pink bean pads compressing gently
      const padPress = bounce * 10;
      mc.fillStyle = '#F59E0B';
      mc.strokeStyle = P.ink;
      mc.lineWidth = 4.5;
      roundedRectPath(mc, -68, -74 + padPress * 0.6, 136, 118 - padPress * 0.4, 54);
      mc.fill();
      mc.stroke();

      // Central pink metacarpal pad + toe beans
      mc.fillStyle = '#FB7185';
      mc.lineWidth = 3;
      mc.beginPath();
      mc.ellipse(0, 6 + padPress * 0.3, 34, 24 - padPress * 0.25, 0, 0, Math.PI * 2);
      mc.fill();
      mc.stroke();

      const toeOffsets: Array<[number, number]> = [
        [-36, -34],
        [-12, -46],
        [14, -46],
        [36, -34],
      ];
      for (const [tx, ty] of toeOffsets) {
        mc.beginPath();
        mc.ellipse(tx, ty + padPress * 0.3, 11, 15, 0, 0, Math.PI * 2);
        mc.fill();
        mc.stroke();
      }
      mc.restore();

      mc.fillStyle = '#B45309';
      fittedText(mc, 'Pati Yastıkları', 231, 152, 396, style, 900, 44, 38);
      fittedText(mc, 'Darbeyi Emer', 231, 208, 396, style, 900, 44, 38);
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, '3. SIR · PATİ & BACAK YASTIĞI', '#D97706', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CFS5_SAFETY_NET_CLINIC (28.21 – 39.46s)
// Cue 7 (28.21–34.24s): Tamamen güvende değiller — kırık & iç kanama riski
// Cue 8 (34.24–39.46s): Pencere güvenlik filesi takın, düşerse hemen veterinere gidin
// ============================================================================
function renderCFS5SafetyNetClinic(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 28.21;
  const sceneP = clamp(localT / 11.25);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.035, toZoom: 1.0 }, sceneP, t);
  const inActionPhase = t >= 34.24;
  const actionPop = inActionPhase ? backOut(clamp((t - 34.24) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1285;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawRugAsset(c, W * 0.5, floorY + 26, 480, 50);

    // Cautious / worried cat pose in clinic scene
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'worry',
      gazeX: 0,
      gazeY: -0.18,
    });
    catPose.torsoOffsetY += 8;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (cc) => {
      cc.translate(W / 2, 538 + slideY);
      cc.scale(pop, pop);
      drawInkCard(cc, -480, -296, 960, 592, 34, P.white, '#DC2626', 5.5, 10);

      // Red header strip
      drawInkCard(cc, -448, -268, 896, 104, 20, '#DC2626', P.ink, 3.5, 0);
      cc.fillStyle = '#FFFFFF';
      fittedText(
        cc,
        inActionPhase ? 'ÖNLEM & ACİL MÜDAHALE' : 'GÜVENLİK UYARISI',
        0,
        -216,
        840,
        style,
        900,
        54,
        42
      );

      if (!inActionPhase) {
        // Phase A (29.36–35.90s): Fractures & internal bleeding warning
        cc.fillStyle = P.ink;
        fittedText(cc, 'Tamamen Güvende Değiller!', 0, -82, 860, style, 900, 48, 40);

        drawInkCard(cc, -430, 14, 860, 226, 24, '#FEF2F2', '#DC2626', 4, 0);
        drawClinicCrossBadge(cc, -310, 127, 52, '#DC2626');
        cc.fillStyle = '#B91C1C';
        fittedText(cc, 'Kırık ve İç Kanama', 72, 92, 580, style, 900, 48, 40);
        fittedText(cc, 'Riski Oluşabilir', 72, 158, 580, style, 900, 48, 40);
      } else {
        // Phase B (35.90–41.02s): Window safety net + immediate vet visit
        cc.save();
        cc.scale(0.93 + 0.07 * actionPop, 0.93 + 0.07 * actionPop);

        drawInkCard(cc, -448, -140, 434, 408, 24, '#ECFDF5', '#0F766E', 4.5, 5);
        drawSafetyNetIcon(cc, -231, -8, 1.24, '#10B981');
        cc.fillStyle = '#0F766E';
        fittedText(cc, 'Güvenlik Filesi', -231, 146, 396, style, 900, 44, 38);
        fittedText(cc, 'Takın', -231, 202, 396, style, 900, 44, 38);

        drawInkCard(cc, 14, -140, 434, 408, 24, '#FEF2F2', '#DC2626', 4.5, 5);
        drawClinicCrossBadge(cc, 231, -8, 72, '#DC2626');
        cc.fillStyle = '#B91C1C';
        fittedText(cc, 'Düşerse Hemen', 231, 146, 396, style, 900, 44, 38);
        fittedText(cc, 'Veterinere Gidin', 231, 202, 396, style, 900, 44, 38);

        cc.restore();
      }
    });

    // Small footer note strictly below lowered subtitles (centerY=1480) and inside SHORTS_SAFE_AREA.bottom (1620)
    drawInkCard(c, 220, 1548, 640, 46, 16, 'rgba(255, 248, 230, 0.96)', P.ink, 3, 0);
    c.fillStyle = P.ink;
    fittedText(c, 'Genel bilgilendirme amaçlıdır', W * 0.5, 1571, 590, style, 800, 26, 22);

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
  drawTopSceneTag(ctx, 'GÜVENLİK UYARISI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CFS6_INTERACTIVE_CTA (39.46 – 42.92s)
// "Sizin pencerelerinizde kedi fileleri var mı? Yorumlarda yazın."
// ============================================================================
function renderCFS6InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 39.46;
  const sceneP = clamp(localT / 3.46);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  const lookPhase = smoothstep(clamp((localT - 1.05) / 0.9));
  const gazeX = -0.9 + lookPhase * 1.8;
  const leftHighlight = localT < 1.85;
  const rightHighlight = localT >= 1.85;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX,
      gazeY: -0.45,
    });
    catPose.headTiltRad = -0.14 + lookPhase * 0.28;
    catPose.headOffsetX = -8 + lookPhase * 16;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    // Top Question Card (960px = 88.9%)
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -480, -106, 960, 212, 30, P.navy, P.gold, 5.5, 9);
      qc.fillStyle = P.gold;
      fittedText(qc, 'PENCERELERİNİZDE KEDİ FİLESİ VAR MI?', 0, -34, 900, style, 900, 48, 40);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'YORUMLARDA YAZIN!', 0, 44, 900, style, 900, 46, 40);
    });

    // Two clean interactive option cards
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
        leftHighlight ? '#0F766E' : P.ink,
        leftHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -206, -162, 412, 86, 18, '#0F766E', P.ink, 3.5, 0);
      lc.fillStyle = '#FFFFFF';
      fittedText(lc, '1. Evet, file var', 0, -119, 384, style, 900, 44, 38);
      drawSafetyNetIcon(lc, 0, 56, 1.24, '#10B981');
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
        rightHighlight ? '#D97706' : P.ink,
        rightHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -206, -162, 412, 86, 18, P.gold, P.ink, 3.5, 0);
      rc.fillStyle = P.ink;
      fittedText(rc, '2. Henüz yok', 0, -119, 384, style, 900, 44, 38);
      drawSafetyNetIcon(rc, 0, 56, 1.24, '#F59E0B', 'question');
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'SİZİN EVİNİZDE VAR MI?', P.teal, '#FFFFFF', style);
}

export function renderCatFallSurvivalScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatFallSurvivalSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CFS1_HOOK':
      renderCFS1Hook(ctx, progress, t, style);
      break;
    case 'CFS2_RIGHTING_REFLEX':
      renderCFS2RightingReflex(ctx, progress, t, style);
      break;
    case 'CFS3_PARACHUTE_DRAG':
      renderCFS3ParachuteDrag(ctx, progress, t, style);
      break;
    case 'CFS4_PAW_ABSORPTION':
      renderCFS4PawAbsorption(ctx, progress, t, style);
      break;
    case 'CFS5_SAFETY_NET_CLINIC':
      renderCFS5SafetyNetClinic(ctx, progress, t, style);
      break;
    case 'CFS6_INTERACTIVE_CTA':
      renderCFS6InteractiveCta(ctx, progress, t, style);
      break;
  }
}

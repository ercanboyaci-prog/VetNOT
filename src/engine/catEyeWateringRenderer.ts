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
import type { CatEyeWateringSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_EYE_WATERING_SCENE_SET = new Set<string>([
  'CEW1_HOOK',
  'CEW2_DROP_RISK',
  'CEW3_CAUSES',
  'CEW4_SAFE_CLEAN',
  'CEW5_CLINICAL_WARNING',
  'CEW6_INTERACTIVE_CTA',
]);

export function isCatEyeWateringScene(sceneId: SceneId): sceneId is CatEyeWateringSceneId {
  return CAT_EYE_WATERING_SCENE_SET.has(sceneId);
}

export const CAT_EYE_WATERING_BOTTOM_CALLOUTS: Partial<
  Record<
    CatEyeWateringSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CEW1_HOOK: {
    line1: 'Kedinizin gözü sulanıyorsa',
    highlight: 'insan göz damlası kullanmayın!',
    variant: 'warning',
  },
  CEW2_DROP_RISK: {
    line1: 'İnsan damlaları göz dokusuna zarar verip',
    highlight: 'sorunu hızla kötüleştirebilir!',
    variant: 'warning',
  },
  CEW3_CAUSES: {
    line1: 'Toz ve tüy kadar enfeksiyon,',
    highlight: 'çizik veya kanal tıkanıklığı olabilir.',
    variant: 'info',
  },
  CEW4_SAFE_CLEAN: {
    line1: 'Çayla silmeyin; ılık su veya steril serumlu',
    highlight: 'temiz gazlı bezle nazikçe silin.',
    variant: 'safe',
  },
  CEW5_CLINICAL_WARNING: {
    line1: 'Kızarıklık, şişlik veya sarı-yeşil akıntıda',
    highlight: 'hemen veteriner hekime başvurun!',
    variant: 'warning',
  },
  CEW6_INTERACTIVE_CTA: {
    line1: 'Kedinizde hiç göz sulanması oldu mu?',
    highlight: 'Deneyimlerinizi yorumlarda paylaşın!',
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
  drawPlantAsset(ctx, 96, floorY, 0.85);
  drawPlantAsset(ctx, 984, floorY, 0.8);
  drawRugAsset(ctx, W / 2, floorY + 26, 510, 54);
}

/** Animated shimmering tear drop drawn gently under the right eye of the seated orange cat */
function drawCatTearShimmer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  tint: 'clear' | 'yellowGreen' = 'clear',
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    const drip = (t * 0.65) % 1;
    const dy = drip * 13 * scale;
    const alpha = 0.92 - drip * 0.4;
    c.translate(cx, cy + dy);
    c.scale(scale, scale);
    c.globalAlpha = clamp(alpha, 0.3, 1);

    c.fillStyle = tint === 'yellowGreen' ? '#D9F99D' : '#BAE6FD';
    c.strokeStyle = tint === 'yellowGreen' ? '#65A30D' : '#0284C7';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(0, -14);
    c.bezierCurveTo(10, -2, 11, 10, 0, 14);
    c.bezierCurveTo(-11, 10, -10, -2, 0, -14);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(-2.5, 3, 2.5, 0, Math.PI * 2);
    c.fill();
  });
}

/** Human eye dropper bottle icon with optional red prohibition X badge */
function drawEyeDropperBottleIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  forbidden = true,
  shake = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.rotate(shake);

    // Bottle body
    drawInkCard(c, -28, -14, 56, 78, 14, '#FFFFFF', P.ink, 4, 0);
    // Label band on bottle
    c.fillStyle = '#E2E8F0';
    roundedRectPath(c, -22, 6, 44, 34, 6);
    c.fill();
    c.fillStyle = '#0F766E';
    c.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('RX', 0, 23);

    // Neck & tapered dropper nozzle
    c.fillStyle = '#38BDF8';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    roundedRectPath(c, -18, -32, 36, 20, 6);
    c.fill();
    c.stroke();

    c.fillStyle = '#F8FAFC';
    c.beginPath();
    c.moveTo(-10, -32);
    c.lineTo(-4, -60);
    c.lineTo(4, -60);
    c.lineTo(10, -32);
    c.closePath();
    c.fill();
    c.stroke();

    // Falling drop tip
    c.fillStyle = '#38BDF8';
    c.beginPath();
    c.arc(0, -72, 6, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    if (forbidden) {
      // Bold red prohibition circle & cross
      c.strokeStyle = '#DC2626';
      c.lineWidth = 9;
      c.beginPath();
      c.arc(0, 6, 62, 0, Math.PI * 2);
      c.stroke();

      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-40, -34);
      c.lineTo(40, 46);
      c.moveTo(40, -34);
      c.lineTo(-40, 46);
      c.stroke();
    }
  });
}

/** Stylized close-up feline eye illustration with configurable iris/redness/scratch/teardrop */
function drawFelineEyeDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  opts?: {
    squint?: number; // 0..1
    redness?: number; // 0..1
    scratch?: boolean;
    yellowDischarge?: boolean;
    watery?: boolean;
  }
): void {
  const squint = opts?.squint ?? 0;
  const redness = opts?.redness ?? 0;

  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Outer gentle ginger fur halo
    c.fillStyle = '#FDE68A';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, 0, 88, 56, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Sclera / inflamed rim
    const openH = Math.max(12, 38 * (1 - squint * 0.65));
    c.fillStyle = redness > 0.3 ? '#FEE2E2' : '#FFFFFF';
    c.strokeStyle = redness > 0.5 ? '#DC2626' : P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(-64, 0);
    c.quadraticCurveTo(0, -openH * 1.35, 64, 0);
    c.quadraticCurveTo(0, openH * 1.35, -64, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Feline green-gold iris + vertical slit pupil
    c.save();
    c.clip();
    c.fillStyle = '#84CC16';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 32, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#0B2F3A';
    c.beginPath();
    c.ellipse(0, 0, 8, 24, 0, 0, Math.PI * 2);
    c.fill();

    // Specular shine
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-11, -9, 6, 0, Math.PI * 2);
    c.fill();

    if (opts?.scratch) {
      c.strokeStyle = '#DC2626';
      c.lineWidth = 3.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-18, -12);
      c.lineTo(14, 14);
      c.moveTo(-8, 12);
      c.lineTo(18, -8);
      c.stroke();
    }
    c.restore();

    if (opts?.watery) {
      c.fillStyle = opts?.yellowDischarge ? '#D9F99D' : '#7DD3FC';
      c.strokeStyle = opts?.yellowDischarge ? '#65A30D' : '#0284C7';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-46, 12);
      c.bezierCurveTo(-36, 26, -34, 42, -46, 46);
      c.bezierCurveTo(-58, 42, -56, 26, -46, 12);
      c.closePath();
      c.fill();
      c.stroke();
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

/** Sterile saline ampoule + water drop icon */
function drawSalineDropIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Sterile ampoule pill on left
    c.save();
    c.translate(-34, 4);
    c.rotate(-0.18);
    drawInkCard(c, -22, -44, 44, 84, 16, '#E0F2FE', '#0284C7', 4, 0);
    c.fillStyle = '#0284C7';
    roundedRectPath(c, -16, -24, 32, 34, 6);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('NaCl', 0, -7);
    c.restore();

    // Pure clean water drop on right
    c.fillStyle = '#7DD3FC';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(38, -44);
    c.bezierCurveTo(68, -6, 72, 34, 38, 44);
    c.bezierCurveTo(4, 34, 8, -6, 38, -44);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(28, 14, 7, 0, Math.PI * 2);
    c.fill();
  });
}

/** Clean woven sterile gauze pad icon */
function drawGauzePadIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1, swipe = 0): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx + swipe * 12, cy);
    c.scale(scale, scale);

    drawInkCard(c, -62, -52, 124, 104, 18, '#FFFFFF', '#0F766E', 4.5, 4);
    c.strokeStyle = 'rgba(15, 118, 110, 0.25)';
    c.lineWidth = 2.5;
    for (let x = -42; x <= 42; x += 21) {
      c.beginPath();
      c.moveTo(x, -40);
      c.lineTo(x, 40);
      c.stroke();
    }
    for (let y = -30; y <= 30; y += 20) {
      c.beginPath();
      c.moveTo(-48, y);
      c.lineTo(48, y);
      c.stroke();
    }

    // Gentle green check badge
    c.fillStyle = '#10B981';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(46, 38, 22, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(37, 38);
    c.lineTo(43, 45);
    c.lineTo(56, 31);
    c.stroke();
  });
}

/** Teacup icon with prohibition slash for "Gözü çayla silmeyin" */
function drawNoTeaWashIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1, shake = 0): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.rotate(shake);

    // Handle
    c.strokeStyle = P.ink;
    c.lineWidth = 9;
    c.beginPath();
    c.arc(46, 4, 20, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();

    // Teacup bowl
    c.fillStyle = '#FFFBEB';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(-46, -26);
    c.lineTo(46, -26);
    c.quadraticCurveTo(44, 38, 0, 42);
    c.quadraticCurveTo(-44, 38, -46, -26);
    c.closePath();
    c.fill();
    c.stroke();

    // Dark amber tea liquid rim
    c.fillStyle = '#B45309';
    c.beginPath();
    c.ellipse(0, -24, 42, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Red prohibition circle & slash
    c.strokeStyle = '#DC2626';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(0, 4, 72, 0, Math.PI * 2);
    c.stroke();
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-48, -44);
    c.lineTo(48, 52);
    c.stroke();
  });
}

// ============================================================================
// SCENE 1 — CEW1_HOOK (0.00 – 4.09s)
// "Kedinizin gözü sulanıyorsa sakın insan göz damlalarını kullanmayın."
// ============================================================================
function renderCEW1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.09);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    // Concerned / surprised orange cat on the right side of the rug with shimmering tear drop
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: t < 1.7 ? 'curiosity' : 'worry',
      gazeX: -0.45,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(c, 710, floorY + 10, 2.34, -1, catPose);
    drawCatTearShimmer(c, 672, 970, t, 'clear', 1.08);

    // Left warning card with human eye dropper & red X
    if (t >= 0.22) {
      const cardPop = backOut(clamp((t - 0.22) / 0.26));
      const shake = t >= 1.7 && t < 2.5 ? Math.sin((t - 1.7) * 26) * 0.08 : 0;
      withSafeContext(c, (lc) => {
        lc.translate(288, 690);
        lc.scale(cardPop, cardPop);
        drawInkCard(lc, -230, -162, 460, 324, 28, '#FEF2F2', '#DC2626', 5, 8);
        drawEyeDropperBottleIcon(lc, 0, -24, 1.32, true, shake);
        lc.fillStyle = '#B91C1C';
        fittedText(lc, 'ASLA KULLANMA!', 0, 114, 410, style, 900, 44, 38);
      });
    }
  });

  // Top Hook Card (960px = 88.9% width)
  if (t >= 0.1) {
    const pop = backOut(clamp((t - 0.1) / 0.24));
    withSafeContext(ctx, (c) => {
      c.translate(W / 2, 358);
      c.scale(pop, pop);
      drawInkCard(c, -480, -126, 960, 252, 32, P.navy, P.gold, 5.5, 10);
      c.fillStyle = P.gold;
      fittedText(c, 'KEDİNİZİN GÖZÜ SULANIYORSA', 0, -48, 900, style, 900, 52, 42);
      c.fillStyle = '#FFFFFF';
      fittedText(c, 'SAKIN İNSAN DAMLASI KULLANMA!', 0, 38, 900, style, 900, 48, 40);
    });
  }

  drawTopSceneTag(ctx, 'KEDİ GÖZ SAĞLIĞI · KRİTİK UYARI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — CEW2_DROP_RISK (4.09 – 10.65s)
// "İnsanlar için üretilen damlalar kedinizin göz dokusuna zarar verebilir ve var olan sorun hızla kötüleşebilir."
// ============================================================================
function renderCEW2DropRisk(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 4.09;
  const sceneP = clamp(localT / 6.56);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['headTilt', 'earTwitch'], {
      expression: 'worry',
      gazeX: 0,
      gazeY: -0.24,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);
    drawCatTearShimmer(c, 502, 972, t, 'clear', 1.05);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(mc, -448, -274, 896, 104, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      fittedText(mc, 'İNSAN DAMLALARI ZARARLIDIR', 0, -222, 850, style, 900, 52, 42);

      // Left panel: Delicate feline eye cornea tissue
      drawInkCard(mc, -448, -144, 434, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
      drawFelineEyeDiagram(mc, -231, -12, 1.38, {
        squint: 0.22,
        redness: 0.45,
        watery: true,
      });
      mc.fillStyle = '#B45309';
      fittedText(mc, 'Göz Dokusuna', -231, 146, 396, style, 900, 44, 38);
      fittedText(mc, 'Zarar Verebilir', -231, 202, 396, style, 900, 44, 38);

      // Right panel: Existing issue worsens rapidly
      drawInkCard(mc, 14, -144, 434, 416, 24, '#FEF2F2', '#DC2626', 4.5, 5);
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      drawEyeDropperBottleIcon(mc, 231, -10, 1.05, true, Math.sin(t * 7) * 0.04);
      // Red worsening ring glow
      mc.strokeStyle = `rgba(220, 38, 38, ${0.35 + pulse * 0.45})`;
      mc.lineWidth = 6;
      mc.beginPath();
      mc.arc(231, -12, 94, 0, Math.PI * 2);
      mc.stroke();

      mc.fillStyle = '#B91C1C';
      fittedText(mc, 'Sorunu Hızla', 231, 146, 396, style, 900, 44, 38);
      fittedText(mc, 'Kötüleştirir', 231, 202, 396, style, 900, 44, 38);
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, 'NEDEN TEHLİKELİ?', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CEW3_CAUSES (10.65 – 21.17s)
// Cue 3 (10.65–15.39s): Basit bir toz ya da tüy kaçmasından kaynaklanabilir.
// Cue 4 (15.39–21.17s): Ama enfeksiyon, alerji, kornea çiziği ya da gözyaşı kanalı tıkanıklığı da sebep olabilir.
// ============================================================================
function renderCEW3Causes(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 10.65;
  const sceneP = clamp(localT / 10.52);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const inMedicalPhase = t >= 15.39;
  const phasePop = inMedicalPhase ? backOut(clamp((t - 15.39) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: inMedicalPhase ? 'alert' : 'curiosity',
      gazeX: 0,
      gazeY: -0.28,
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
        inMedicalPhase ? 'DİĞER TIBBİ SEBEPLER' : 'GÖZ SULANMASI NEDENLERİ',
        0,
        -222,
        850,
        style,
        900,
        52,
        42
      );

      if (!inMedicalPhase) {
        // Phase A: Simple Dust or Hair
        drawInkCard(mc, -448, -144, 434, 416, 24, '#EFF6FF', '#0284C7', 4.5, 5);
        // Dust specks floating toward stylized cat eye
        drawFelineEyeDiagram(mc, -250, -6, 1.08, { squint: 0.3, watery: true });
        for (let i = 0; i < 6; i++) {
          const dx = -126 + Math.sin(t * 2.2 + i * 1.4) * 24;
          const dy = -56 + i * 20 + Math.cos(t * 2.8 + i) * 6;
          mc.fillStyle = '#94A3B8';
          mc.beginPath();
          mc.arc(dx, dy, 5 + (i % 2) * 2.5, 0, Math.PI * 2);
          mc.fill();
        }
        mc.fillStyle = '#0369A1';
        fittedText(mc, 'Toz Kaçması', -231, 174, 396, style, 900, 44, 38);

        drawInkCard(mc, 14, -144, 434, 416, 24, '#FFFBEB', '#D97706', 4.5, 5);
        drawFelineEyeDiagram(mc, 214, -6, 1.08, { squint: 0.35, watery: true });
        // Curved ginger fur strand floating gently across corner
        mc.strokeStyle = '#D97706';
        mc.lineWidth = 6;
        mc.lineCap = 'round';
        mc.beginPath();
        mc.moveTo(286, -68 + Math.sin(t * 3) * 6);
        mc.quadraticCurveTo(324, -10, 292, 56);
        mc.stroke();
        mc.fillStyle = '#B45309';
        fittedText(mc, 'Tüy Kaçması', 231, 174, 396, style, 900, 44, 38);
      } else {
        // Phase B: 2x2 Grid of 4 Medical Causes (Enfeksiyon, Alerji, Kornea Çiziği, Kanal Tıkanıklığı)
        mc.save();
        mc.scale(0.93 + 0.07 * phasePop, 0.93 + 0.07 * phasePop);

        const cells: Array<{
          x: number;
          y: number;
          bg: string;
          border: string;
          title: string;
          fg: string;
          kind: 'infection' | 'allergy' | 'scratch' | 'duct';
        }> = [
          { x: -448, y: -144, bg: '#FEF2F2', border: '#DC2626', title: 'Enfeksiyon', fg: '#B91C1C', kind: 'infection' },
          { x: 14, y: -144, bg: '#FFFBEB', border: '#D97706', title: 'Alerji', fg: '#B45309', kind: 'allergy' },
          { x: -448, y: 74, bg: '#F0FDFA', border: '#0F766E', title: 'Kornea Çiziği', fg: '#0F766E', kind: 'scratch' },
          { x: 14, y: 74, bg: '#EFF6FF', border: '#0284C7', title: 'Kanal Tıkanıklığı', fg: '#0369A1', kind: 'duct' },
        ];

        for (const cell of cells) {
          drawInkCard(mc, cell.x, cell.y, 434, 196, 22, cell.bg, cell.border, 4.2, 4);
          const icx = cell.x + 86;
          const icy = cell.y + 98;

          if (cell.kind === 'infection') {
            mc.fillStyle = '#DC2626';
            mc.strokeStyle = P.ink;
            mc.lineWidth = 3.5;
            mc.beginPath();
            mc.arc(icx, icy, 34, 0, Math.PI * 2);
            mc.fill();
            mc.stroke();
            for (let a = 0; a < 6; a++) {
              const ang = (a / 6) * Math.PI * 2 + t * 0.8;
              mc.beginPath();
              mc.arc(icx + Math.cos(ang) * 44, icy + Math.sin(ang) * 44, 6.5, 0, Math.PI * 2);
              mc.fill();
            }
          } else if (cell.kind === 'allergy') {
            mc.fillStyle = '#F59E0B';
            mc.strokeStyle = P.ink;
            mc.lineWidth = 3.5;
            for (let p = 0; p < 5; p++) {
              const ang = (p / 5) * Math.PI * 2 - Math.PI / 2;
              mc.beginPath();
              mc.arc(icx + Math.cos(ang) * 24, icy + Math.sin(ang) * 24, 16, 0, Math.PI * 2);
              mc.fill();
              mc.stroke();
            }
            mc.fillStyle = '#FFF8E6';
            mc.beginPath();
            mc.arc(icx, icy, 14, 0, Math.PI * 2);
            mc.fill();
            mc.stroke();
          } else if (cell.kind === 'scratch') {
            drawFelineEyeDiagram(mc, icx, icy, 0.56, { squint: 0.25, scratch: true });
          } else {
            // Blocked tear duct teardrop + stop bar
            mc.fillStyle = '#38BDF8';
            mc.strokeStyle = P.ink;
            mc.lineWidth = 3.5;
            mc.beginPath();
            mc.moveTo(icx, icy - 38);
            mc.bezierCurveTo(icx + 28, icy - 4, icx + 30, icy + 30, icx, icy + 38);
            mc.bezierCurveTo(icx - 30, icy + 30, icx - 28, icy - 4, icx, icy - 38);
            mc.closePath();
            mc.fill();
            mc.stroke();
            mc.fillStyle = '#DC2626';
            roundedRectPath(mc, icx - 32, icy + 8, 64, 12, 6);
            mc.fill();
            mc.stroke();
          }

          mc.fillStyle = cell.fg;
          if (cell.kind === 'duct') {
            fittedText(mc, 'Kanal', cell.x + 282, icy - 22, 260, style, 900, 40, 34);
            fittedText(mc, 'Tıkanıklığı', cell.x + 282, icy + 22, 260, style, 900, 40, 34);
          } else {
            fittedText(mc, cell.title, cell.x + 282, icy, 260, style, 900, 42, 34);
          }
        }

        mc.restore();
      }
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, 'OLASI SEBEPLER', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CEW4_SAFE_CLEAN (21.17 – 29.49s)
// Cue 5 (21.17–22.72s): Gözü çayla silmeyin.
// Cue 6 (22.72–29.49s): Sadece ılık su veya steril serumla ıslattığınız temiz bir gazlı bezle göz çevresini nazikçe temizleyin.
// ============================================================================
function renderCEW4SafeClean(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 21.17;
  const sceneP = clamp(localT / 8.32);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const inSafeCleanPhase = t >= 22.72;
  const phasePop = inSafeCleanPhase ? backOut(clamp((t - 22.72) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: inSafeCleanPhase ? 'relaxed' : 'worry',
      gazeX: 0,
      gazeY: -0.2,
    });
    if (!inSafeCleanPhase) {
      catPose.headTiltRad = -0.14;
    }
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;

    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540 + slideY);
      mc.scale(pop, pop);
      drawInkCard(mc, -480, -300, 960, 600, 34, '#FFFFFF', P.ink, 5, 10);
      drawInkCard(
        mc,
        -448,
        -274,
        896,
        104,
        20,
        inSafeCleanPhase ? '#0F766E' : '#DC2626',
        P.ink,
        3.5,
        0
      );
      mc.fillStyle = inSafeCleanPhase ? P.gold : '#FFFFFF';
      fittedText(
        mc,
        inSafeCleanPhase ? 'DOĞRU VE NAZİK TEMİZLİK' : 'GÖZÜ ÇAYLA SİLMEYİN!',
        0,
        -222,
        850,
        style,
        900,
        54,
        42
      );

      if (!inSafeCleanPhase) {
        // Phase A: Teacup with bold red prohibition slash
        drawInkCard(mc, -448, -144, 896, 416, 24, '#FEF2F2', '#DC2626', 4.5, 5);
        const shake = Math.sin(localT * 24) * 0.06;
        drawNoTeaWashIcon(mc, 0, -10, 1.52, shake);
        mc.fillStyle = '#B91C1C';
        fittedText(mc, 'Çay Gözü Tahriş Edebilir', 0, 198, 820, style, 900, 48, 40);
      } else {
        // Phase B: Warm water / sterile saline + clean gauze pad
        mc.save();
        mc.scale(0.93 + 0.07 * phasePop, 0.93 + 0.07 * phasePop);

        drawInkCard(mc, -448, -144, 434, 416, 24, '#EFF6FF', '#0284C7', 4.5, 5);
        drawSalineDropIcon(mc, -231, -8, 1.44);
        mc.fillStyle = '#0369A1';
        fittedText(mc, 'Ilık Su veya', -231, 146, 396, style, 900, 44, 38);
        fittedText(mc, 'Steril Serum', -231, 202, 396, style, 900, 44, 38);

        drawInkCard(mc, 14, -144, 434, 416, 24, '#ECFDF5', '#0F766E', 4.5, 5);
        const swipe = Math.sin((t - 22.72) * 3.2);
        drawGauzePadIcon(mc, 231, -8, 1.32, swipe);
        mc.fillStyle = '#0F766E';
        fittedText(mc, 'Temiz Gazlı Bezle', 231, 146, 396, style, 900, 44, 38);
        fittedText(mc, 'Nazikçe Silin', 231, 202, 396, style, 900, 44, 38);

        mc.restore();
      }
    });
  });

  if (localT < 0.26) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.26), P.cream, 0.3);
  }
  drawTopSceneTag(ctx, 'DOĞRU TEMİZLİK YÖNTEMİ', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CEW5_CLINICAL_WARNING (29.49 – 36.74s)
// "Ancak gözde kızarıklık, şişlik, sarı yeşil akıntı ya da göz kısma varsa hiç beklemeden veteriner hekime başvurun."
// ============================================================================
function renderCEW5ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 29.49;
  const sceneP = clamp(localT / 7.25);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.035, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1285;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawRugAsset(c, W * 0.5, floorY + 26, 480, 50);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'worry',
      gazeX: 0,
      gazeY: -0.18,
    });
    catPose.torsoOffsetY += 8;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);
    drawCatTearShimmer(c, 502, 974, t, 'yellowGreen', 1.05);

    const enterT = clamp(localT / 0.26);
    const pop = backOut(enterT);
    const slideY = (1 - smoothstep(enterT)) * 28;
    withSafeContext(c, (cc) => {
      cc.translate(W / 2, 538 + slideY);
      cc.scale(pop, pop);
      drawInkCard(cc, -480, -296, 960, 592, 34, P.white, '#DC2626', 5.5, 10);

      drawInkCard(cc, -448, -268, 896, 104, 20, '#DC2626', P.ink, 3.5, 0);
      cc.fillStyle = '#FFFFFF';
      fittedText(cc, 'HEMEN VETERİNERE BAŞVURUN', 0, -216, 840, style, 900, 52, 42);

      // Left panel: Redness, swelling & squinting eye
      drawInkCard(cc, -448, -140, 434, 408, 24, '#FEF2F2', '#DC2626', 4.5, 5);
      drawFelineEyeDiagram(cc, -231, -12, 1.32, {
        squint: 0.55,
        redness: 0.9,
        watery: true,
        yellowDischarge: true,
      });
      cc.fillStyle = '#B91C1C';
      fittedText(cc, 'Kızarıklık · Şişlik', -231, 144, 396, style, 900, 42, 36);
      fittedText(cc, 'Göz Kısma Varsa', -231, 200, 396, style, 900, 42, 36);

      // Right panel: Yellow-green discharge + Vet clinic cross
      drawInkCard(cc, 14, -140, 434, 408, 24, '#FFFBEB', '#D97706', 4.5, 5);
      drawClinicCrossBadge(cc, 231, -8, 72, '#DC2626');
      cc.fillStyle = '#B45309';
      fittedText(cc, 'Sarı-Yeşil Akıntıda', 231, 144, 396, style, 900, 42, 36);
      cc.fillStyle = '#B91C1C';
      fittedText(cc, 'Vakit Kaybetmeyin', 231, 200, 396, style, 900, 42, 36);
    });

    // Small footer note strictly below lowered subtitle (centerY=1480) & inside SHORTS_SAFE_AREA.bottom (1620)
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
  drawTopSceneTag(ctx, 'ACİL VETERİNER BELİRTİLERİ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CEW6_INTERACTIVE_CTA (36.74 – 41.48s)
// "Peki sizin kedinizde hiç göz sulanması oldu mu? Deneyimlerinizi yorumlarda paylaşın."
// ============================================================================
function renderCEW6InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 36.74;
  const sceneP = clamp(localT / 4.74);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  const lookPhase = smoothstep(clamp((localT - 1.2) / 1.0));
  const gazeX = -0.85 + lookPhase * 1.7;
  const leftHighlight = localT < 2.3;
  const rightHighlight = localT >= 2.3;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawCleanRoomBackdrop(c, floorY);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX,
      gazeY: -0.45,
    });
    catPose.headTiltRad = -0.13 + lookPhase * 0.26;
    catPose.headOffsetX = -8 + lookPhase * 16;
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.34, -1, catPose);

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    // Top Question Card (960px = 88.9%)
    withSafeContext(ctx, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -480, -106, 960, 212, 30, P.navy, P.gold, 5.5, 9);
      qc.fillStyle = P.gold;
      fittedText(qc, 'KEDİNİZDE GÖZ SULANMASI OLDU MU?', 0, -34, 900, style, 900, 48, 38);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'DENEYİMLERİNİZİ YORUMLARDA PAYLAŞIN!', 0, 44, 900, style, 900, 42, 36);
    });

    // Two clean interactive option cards
    const lScale = (leftHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(ctx, (lc) => {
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
      fittedText(lc, '1. Evet, oldu', 0, -119, 384, style, 900, 44, 38);
      drawFelineEyeDiagram(lc, 0, 52, 1.32, { watery: true, squint: 0.2 });
    });

    const rScale = (rightHighlight ? 1.04 : 0.98) * pop;
    withSafeContext(ctx, (rc) => {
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
      fittedText(rc, '2. Hayır, olmadı', 0, -119, 384, style, 900, 44, 38);
      drawFelineEyeDiagram(rc, 0, 52, 1.32, { watery: false, squint: 0 });
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'SİZİN KEDİNİZDE OLDU MU?', P.teal, '#FFFFFF', style);
}

export function renderCatEyeWateringScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatEyeWateringSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CEW1_HOOK':
      renderCEW1Hook(ctx, progress, t, style);
      break;
    case 'CEW2_DROP_RISK':
      renderCEW2DropRisk(ctx, progress, t, style);
      break;
    case 'CEW3_CAUSES':
      renderCEW3Causes(ctx, progress, t, style);
      break;
    case 'CEW4_SAFE_CLEAN':
      renderCEW4SafeClean(ctx, progress, t, style);
      break;
    case 'CEW5_CLINICAL_WARNING':
      renderCEW5ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CEW6_INTERACTIVE_CTA':
      renderCEW6InteractiveCta(ctx, progress, t, style);
      break;
  }
}

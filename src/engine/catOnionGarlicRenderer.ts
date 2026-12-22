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
import type { CatOnionGarlicSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Keeps right YouTube Shorts action bar (x > 950) 100% unobstructed per v3.6.4 */
const SAFE_CX = 504;

const CAT_ONION_GARLIC_SCENE_SET = new Set<string>([
  'COG1_HOOK',
  'COG2_TOXIC_MECHANISM',
  'COG3_CLINICAL_EMERGENCY',
  'COG4_SAFE_PREVENTION',
  'COG5_COMMENT_CTA',
  'COG6_SERIES_BRIDGE',
]);

export function isCatOnionGarlicScene(sceneId: SceneId): sceneId is CatOnionGarlicSceneId {
  return CAT_ONION_GARLIC_SCENE_SET.has(sceneId);
}

export const CAT_ONION_GARLIC_BOTTOM_CALLOUTS: Partial<
  Record<
    CatOnionGarlicSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  COG1_HOOK: {
    line1: 'Kedinize soğan ve sarımsak',
    highlight: 'kesinlikle vermeyin!',
    variant: 'warning',
  },
  COG2_TOXIC_MECHANISM: {
    line1: 'Çiğ, pişmiş ya da toz fark etmez;',
    highlight: 'kan hücrelerine zarar verir.',
    variant: 'warning',
  },
  COG3_CLINICAL_EMERGENCY: {
    line1: 'Halsizlik, solgun diş eti veya koyu idrar:',
    highlight: 'hemen veterinere gidin!',
    variant: 'warning',
  },
  COG4_SAFE_PREVENTION: {
    line1: 'Sofranızdakini paylaşmayın;',
    highlight: 'yalnızca kendi mamasını verin.',
    variant: 'safe',
  },
  COG5_COMMENT_CTA: {
    line1: 'Kediniz yemeğinize hiç uzandı mı?',
    highlight: 'Yorumlara yazın!',
    variant: 'info',
  },
  COG6_SERIES_BRIDGE: {
    line1: 'Zehirli gıdalar serisi #2 yarın.',
    highlight: 'Abone olun!',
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
  minPx = 30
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
    const y = 168; // Strictly below top disclaimer badge (y=114..144)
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

function drawCleanHomeBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  drawPlantAsset(ctx, 96, floorY, 0.84);
  drawPlantAsset(ctx, 916, floorY, 0.78);
  drawRugAsset(ctx, SAFE_CX, floorY + 24, 520, 52);
}

/** Crisp vector purple-red onion bulb with layered skin highlight & top sprout */
function drawOnionBulbVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  sliced = false
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    if (sliced) {
      // Concentric purple/cream onion rings
      const rings: Array<[number, string]> = [
        [44, '#9333EA'],
        [36, '#FAF5FF'],
        [28, '#C084FC'],
        [20, '#FAF5FF'],
        [12, '#E9D5FF'],
      ];
      for (const [r, fill] of rings) {
        c.fillStyle = fill;
        c.strokeStyle = r === 44 ? P.ink : '#7E22CE';
        c.lineWidth = r === 44 ? 4 : 2.2;
        c.beginPath();
        c.arc(0, 4, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      return;
    }

    // Green-gold sprout tip
    c.fillStyle = '#A16207';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-9, -38);
    c.quadraticCurveTo(-6, -60, 0, -64);
    c.quadraticCurveTo(6, -60, 9, -38);
    c.closePath();
    c.fill();
    c.stroke();

    // Teardrop purple onion body
    c.fillStyle = '#A855F7';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(0, -44);
    c.bezierCurveTo(42, -24, 52, 18, 28, 38);
    c.quadraticCurveTo(0, 50, -28, 38);
    c.bezierCurveTo(-52, 18, -42, -24, 0, -44);
    c.closePath();
    c.fill();
    c.stroke();

    // Layered meridian vein arcs
    c.strokeStyle = 'rgba(88, 28, 135, 0.42)';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(0, -40);
    c.quadraticCurveTo(-22, 4, -10, 40);
    c.moveTo(0, -40);
    c.quadraticCurveTo(22, 4, 10, 40);
    c.stroke();

    // Specular shine
    c.fillStyle = 'rgba(255, 255, 255, 0.35)';
    c.beginPath();
    c.ellipse(-18, 2, 7, 17, -0.3, 0, Math.PI * 2);
    c.fill();

    // Root tuft
    c.strokeStyle = '#78350F';
    c.lineWidth = 2.6;
    for (const rx of [-7, 0, 7]) {
      c.beginPath();
      c.moveTo(rx, 42);
      c.lineTo(rx * 1.4, 51);
      c.stroke();
    }
  });
}

/** Crisp vector ivory garlic head with segmented cloves */
function drawGarlicVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Stem tip
    c.fillStyle = '#D6D3D1';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-8, -32);
    c.lineTo(-4, -56);
    c.lineTo(4, -56);
    c.lineTo(8, -32);
    c.closePath();
    c.fill();
    c.stroke();

    // Left clove
    c.fillStyle = '#F5F5F4';
    c.beginPath();
    c.ellipse(-20, 8, 22, 30, 0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Right clove
    c.fillStyle = '#E7E5E4';
    c.beginPath();
    c.ellipse(20, 8, 22, 30, -0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Center hero clove
    c.fillStyle = '#FFFDF9';
    c.beginPath();
    c.moveTo(0, -34);
    c.bezierCurveTo(22, -16, 22, 28, 0, 39);
    c.bezierCurveTo(-22, 28, -22, -16, 0, -34);
    c.closePath();
    c.fill();
    c.stroke();

    // Soft purple-tan papery shadow lines
    c.strokeStyle = 'rgba(124, 58, 237, 0.28)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-4, 18);
    c.quadraticCurveTo(0, 32, 5, 18);
    c.stroke();
  });
}

/** Red prohibition circle + X strike with crisp snap animation */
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

/** Steaming cooking pot icon representing cooked onion/garlic dishes */
function drawCookedPotVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Steam waves
    c.strokeStyle = '#94A3B8';
    c.lineWidth = 4;
    c.lineCap = 'round';
    for (const sx of [-22, 0, 22]) {
      c.beginPath();
      c.moveTo(sx, -24);
      c.quadraticCurveTo(sx - 6, -38, sx + 2, -52);
      c.stroke();
    }

    // Pot handles
    c.strokeStyle = P.ink;
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-46, -2);
    c.lineTo(-56, -2);
    c.moveTo(46, -2);
    c.lineTo(56, -2);
    c.stroke();

    // Pot body
    drawInkCard(c, -46, -14, 92, 56, 14, '#CBD5E1', P.ink, 4, 0);
    c.fillStyle = '#EA580C';
    c.beginPath();
    c.ellipse(0, -14, 42, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

/** Spice shaker icon representing onion/garlic powder */
function drawPowderShakerVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    drawInkCard(c, -30, -24, 60, 74, 14, '#FEF3C7', P.ink, 4, 0);
    drawInkCard(c, -26, -42, 52, 20, 8, '#94A3B8', P.ink, 3.8, 0);
    c.fillStyle = '#F59E0B';
    roundedRectPath(c, -22, 0, 44, 34, 6);
    c.fill();
    c.fillStyle = P.ink;
    c.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('TOZ', 0, 17);
  });
}

/** Vector red blood cell (healthy biconcave disk vs oxidative damaged pale cell) */
function drawRedBloodCellVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  damaged = false,
  pulse = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale * (1 + pulse * 0.04), scale * (1 + pulse * 0.04));

    if (!damaged) {
      c.fillStyle = '#EF4444';
      c.strokeStyle = P.ink;
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 0, 48, 36, -0.15, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Inner dimple
      c.fillStyle = '#B91C1C';
      c.beginPath();
      c.ellipse(0, 0, 22, 14, -0.15, 0, Math.PI * 2);
      c.fill();

      // Shine
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.beginPath();
      c.ellipse(-18, -14, 10, 5, -0.4, 0, Math.PI * 2);
      c.fill();
    } else {
      // Pale damaged cell + Heinz-style oxidative clusters + fracture mark
      c.fillStyle = '#FCA5A5';
      c.strokeStyle = '#991B1B';
      c.lineWidth = 4;
      c.setLineDash([8, 5]);
      c.beginPath();
      c.ellipse(0, 0, 48, 36, 0.18, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.setLineDash([]);

      // Oxidative inclusion dots
      c.fillStyle = '#7F1D1D';
      for (const [dx, dy] of [
        [-16, -8],
        [14, -10],
        [-6, 12],
        [18, 8],
      ]) {
        c.beginPath();
        c.arc(dx, dy, 5.5, 0, Math.PI * 2);
        c.fill();
      }

      // Red lightning/damage crack
      c.strokeStyle = '#DC2626';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-12, -28);
      c.lineTo(2, -4);
      c.lineTo(-8, 4);
      c.lineTo(10, 28);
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
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#FFFFFF';
    const barW = radius * 0.34;
    const barL = radius * 1.12;
    roundedRectPath(c, -barW / 2, -barL / 2, barW, barL, 4);
    c.fill();
    roundedRectPath(c, -barL / 2, -barW / 2, barL, barW, 4);
    c.fill();
  });
}

// ============================================================================
// SCENE 1 — COG1_HOOK (0.00 – 2.30s)
// "Kedinize soğan ve sarımsak vermeyin."
// Visual event inside first 3s: red X breaks/crosses onion & garlic on card
// ============================================================================
function renderCOG1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.3);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    // Worried cat looking up at forbidden kitchen ingredients
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
      expression: 'worry',
      gazeX: -0.2,
      gazeY: -0.55,
    });
    catPose.headTiltRad = -0.14;
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 10, 2.15, -1, catPose);

    const enterT = clamp(t / 0.24);
    const pop = backOut(enterT);
    const strikeP = clamp((t - 0.16) / 0.36);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 504);
      card.scale(pop, pop);
      drawInkCard(card, -432, -260, 864, 520, 32, '#FFFFFF', P.ink, 5, 10);

      // Bold alert header (<= 6 words)
      drawInkCard(card, -402, -234, 804, 96, 18, '#DC2626', P.ink, 3.5, 0);
      card.fillStyle = '#FFFFFF';
      fittedText(card, 'SOĞAN VE SARIMSAK YASAK!', 0, -186, 760, style, 900, 48, 36);

      // Onion tile (left)
      drawInkCard(card, -402, -116, 388, 350, 22, '#FAF5FF', '#9333EA', 4, 5);
      drawOnionBulbVector(card, -208, 12, 1.38);
      drawProhibitionStrike(card, -208, 12, 74, strikeP);
      card.fillStyle = '#7E22CE';
      fittedText(card, 'Soğan', -208, 178, 340, style, 900, 44, 34);

      // Garlic tile (right)
      drawInkCard(card, 14, -116, 388, 350, 22, '#FEF2F2', '#DC2626', 4, 5);
      drawGarlicVector(card, 208, 12, 1.38);
      drawProhibitionStrike(card, 208, 12, 74, clamp((t - 0.3) / 0.36));
      card.fillStyle = '#B91C1C';
      fittedText(card, 'Sarımsak', 208, 178, 340, style, 900, 44, 34);
    });
  });

  drawTopSceneTag(ctx, 'KRİTİK BESLENME UYARISI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — COG2_TOXIC_MECHANISM (2.30 – 9.36s)
// 2.30–5.80s: "Çiğ, pişmiş ya da toz halinde olması fark etmez."
// 5.80–9.36s: "Kırmızı kan hücrelerine zarar verip kansızlığa yol açabilir."
// ============================================================================
function renderCOG2ToxicMechanism(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.3;
  const sceneP = clamp(localT / 7.06);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const inCellPhase = t >= 5.8;
  const phasePop = inCellPhase ? backOut(clamp((t - 5.8) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    // Cat pose distinct from Scene 1 (facing right, headTilt / curiosity -> worry)
    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'tailSway'], {
      expression: inCellPhase ? 'worry' : 'curiosity',
      gazeX: 0.25,
      gazeY: -0.45,
    });
    catPose.headTiltRad = inCellPhase ? -0.1 : 0.14;
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 10, 2.15, 1, catPose);

    const enterT = clamp(localT / 0.25);
    const pop = backOut(enterT);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 504);
      card.scale(pop, pop);
      drawInkCard(card, -432, -260, 864, 520, 32, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(
        card,
        -402,
        -234,
        804,
        96,
        18,
        inCellPhase ? '#B91C1C' : P.navy,
        P.ink,
        3.5,
        0
      );
      card.fillStyle = inCellPhase ? '#FFFFFF' : P.gold;
      fittedText(
        card,
        inCellPhase ? 'KANSIZLIK (ANEMİ) RİSKİ' : 'HER FORMU TEHLİKELİ!',
        0,
        -186,
        760,
        style,
        900,
        46,
        36
      );

      if (!inCellPhase) {
        // 3 Forms: Çiğ · Pişmiş · Toz
        const forms: Array<{ x: number; label: string; bg: string; border: string; fg: string; kind: 'raw' | 'cooked' | 'powder' }> = [
          { x: -402, label: 'Çiğ', bg: '#FAF5FF', border: '#9333EA', fg: '#7E22CE', kind: 'raw' },
          { x: -124, label: 'Pişmiş', bg: '#FFF7ED', border: '#EA580C', fg: '#C2410C', kind: 'cooked' },
          { x: 154, label: 'Toz', bg: '#FEF2F2', border: '#DC2626', fg: '#B91C1C', kind: 'powder' },
        ];
        for (const f of forms) {
          drawInkCard(card, f.x, -116, 248, 350, 22, f.bg, f.border, 4, 4);
          const icx = f.x + 124;
          const icy = 10;
          if (f.kind === 'raw') {
            drawOnionBulbVector(card, icx, icy, 1.15, true);
          } else if (f.kind === 'cooked') {
            drawCookedPotVector(card, icx, icy, 1.18);
          } else {
            drawPowderShakerVector(card, icx, icy, 1.18);
          }
          drawProhibitionStrike(card, icx, icy, 56, clamp((localT - 0.15) / 0.35));
          card.fillStyle = f.fg;
          fittedText(card, f.label, icx, 182, 210, style, 900, 42, 32);
        }
      } else {
        // Sub-phase B: Healthy RBC -> Damaged RBC
        card.save();
        card.scale(0.94 + 0.06 * phasePop, 0.94 + 0.06 * phasePop);

        drawInkCard(card, -402, -116, 372, 350, 22, '#ECFDF5', '#0F766E', 4, 5);
        drawRedBloodCellVector(card, -216, 20, 1.48, false, Math.sin(t * 4));
        card.fillStyle = '#0F766E';
        fittedText(card, 'Sağlıklı Hücre', -216, 178, 336, style, 900, 38, 30);

        drawInkCard(card, 30, -116, 372, 350, 22, '#FEF2F2', '#DC2626', 4, 5);
        drawRedBloodCellVector(card, 216, 20, 1.48, true, Math.sin(t * 7));
        card.fillStyle = '#B91C1C';
        fittedText(card, 'Hasarlı Hücre', 216, 178, 336, style, 900, 38, 30);

        // Direction arrow between panels
        card.fillStyle = '#DC2626';
        card.strokeStyle = P.ink;
        card.lineWidth = 3;
        card.beginPath();
        card.moveTo(-16, -2);
        card.lineTo(14, 18);
        card.lineTo(-16, 38);
        card.closePath();
        card.fill();
        card.stroke();

        card.restore();
      }
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'VÜCUTTA NE OLUR?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — COG3_CLINICAL_EMERGENCY (9.36 – 16.30s)
// v3.6.4: Critical clinical guidance moved to FIRST HALF (9.36s <= 17.12s)!
// Red cross "NE ZAMAN VETERİNER?" card + Vet & Cat + 3 emergency signs
// ============================================================================
function renderCOG3ClinicalEmergency(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 9.36;
  const sceneP = clamp(localT / 6.94);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.035, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1165;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawRugAsset(c, SAFE_CX, floorY + 24, 520, 48);

    // Full-body Vet (head ~y=720) & Cat (head ~y=890) cleanly below card bottom (y=655)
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
      cc.translate(SAFE_CX, 442);
      cc.scale(pop, pop);
      drawInkCard(cc, -432, -214, 864, 428, 30, '#FFFFFF', '#DC2626', 5.5, 10);

      // Red header bar + Medical Red Cross
      drawInkCard(cc, -402, -188, 804, 96, 18, '#DC2626', P.ink, 3.5, 0);
      drawClinicCrossBadge(cc, -342, -140, 32, '#FFFFFF');
      // Red cross inside white circle
      cc.fillStyle = '#DC2626';
      roundedRectPath(cc, -348, -158, 12, 36, 3);
      cc.fill();
      roundedRectPath(cc, -360, -146, 36, 12, 3);
      cc.fill();

      cc.fillStyle = '#FFFFFF';
      fittedText(cc, 'NE ZAMAN VETERİNER?', 34, -140, 670, style, 900, 46, 36);

      // 3 Clinical Emergency Signs (<= 6 words per card)
      const signs: Array<{ x: number; label1: string; label2: string; kind: 'lethargy' | 'gums' | 'urine' }> = [
        { x: -402, label1: 'Halsizlik', label2: 'Durgunluk', kind: 'lethargy' },
        { x: -124, label1: 'Solgun', label2: 'Diş Eti', kind: 'gums' },
        { x: 154, label1: 'Koyu Renkli', label2: 'İdrar', kind: 'urine' },
      ];
      for (const s of signs) {
        drawInkCard(cc, s.x, -72, 248, 258, 20, '#FEF2F2', '#DC2626', 4, 4);
        const icx = s.x + 124;
        const icy = 10;

        if (s.kind === 'lethargy') {
          // Low energy battery bar icon
          drawInkCard(cc, icx - 42, icy - 24, 78, 48, 10, '#FFFFFF', P.ink, 3.5, 0);
          cc.fillStyle = P.ink;
          roundedRectPath(cc, icx + 36, icy - 10, 10, 20, 4);
          cc.fill();
          cc.fillStyle = '#DC2626';
          roundedRectPath(cc, icx - 34, icy - 16, 18, 32, 4);
          cc.fill();
        } else if (s.kind === 'gums') {
          // Pale gum arc + tooth contour
          c.save();
          cc.fillStyle = '#FFE4E6';
          cc.strokeStyle = P.ink;
          cc.lineWidth = 3.5;
          cc.beginPath();
          cc.arc(icx, icy + 6, 40, Math.PI, 0);
          cc.closePath();
          cc.fill();
          cc.stroke();
          cc.fillStyle = '#FFFFFF';
          for (const tx of [-20, 0, 20]) {
            cc.beginPath();
            cc.moveTo(icx + tx - 8, icy + 6);
            cc.lineTo(icx + tx, icy + 24);
            cc.lineTo(icx + tx + 8, icy + 6);
            cc.closePath();
            cc.fill();
            cc.stroke();
          }
          c.restore();
        } else {
          // Dark amber-brown urine drop
          cc.fillStyle = '#92400E';
          cc.strokeStyle = P.ink;
          cc.lineWidth = 3.5;
          cc.beginPath();
          cc.moveTo(icx, icy - 36);
          cc.bezierCurveTo(icx + 28, icy - 4, icx + 30, icy + 28, icx, icy + 36);
          cc.bezierCurveTo(icx - 30, icy + 28, icx - 28, icy - 4, icx, icy - 36);
          cc.closePath();
          cc.fill();
          cc.stroke();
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
  drawTopSceneTag(ctx, 'YEDİYSE BEKLEMEYİN!', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — COG4_SAFE_PREVENTION (16.30 – 20.71s)
// "Sofranızdakini paylaşmayın. Kediye yalnızca kendi mamasını verin."
// Combined card (✗ Sofra Yemeği / ✓ Kedi Maması) + Cat eating from kibble bowl
// ============================================================================
function renderCOG4SafePrevention(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 16.3;
  const sceneP = clamp(localT / 4.41);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.035 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    // Food bowl + happy eating cat action
    drawPetBowlAsset(c, 376, floorY + 10, 'foodBowl', 1.42);
    const catPose = evaluateCatMotion('drinkWater', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.7,
      gazeY: 0.45,
    });
    drawAnimatedVetNotCat(c, 608, floorY + 12, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    withSafeContext(c, (card) => {
      card.translate(SAFE_CX, 502);
      card.scale(pop, pop);
      drawInkCard(card, -432, -254, 864, 508, 32, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(card, -402, -228, 804, 92, 18, '#0F766E', P.ink, 3.5, 0);
      card.fillStyle = P.gold;
      fittedText(card, 'DOĞRU BESLENME KURALI', 0, -182, 760, style, 900, 46, 36);

      // Left half: X Sofra Yemeği
      drawInkCard(card, -402, -116, 388, 344, 22, '#FEF2F2', '#DC2626', 4.2, 5);
      // Dinner plate with forbidden onion/garlic
      card.fillStyle = '#FFFFFF';
      card.strokeStyle = P.ink;
      card.lineWidth = 4;
      card.beginPath();
      card.ellipse(-208, 12, 86, 56, 0, 0, Math.PI * 2);
      card.fill();
      card.stroke();
      drawOnionBulbVector(card, -234, 8, 0.72);
      drawGarlicVector(card, -182, 14, 0.72);
      drawProhibitionStrike(card, -208, 12, 68, clamp(localT / 0.35));
      card.fillStyle = '#B91C1C';
      fittedText(card, '✗ Sofra Yemeği', -208, 174, 348, style, 900, 40, 32);

      // Right half: ✓ Kedi Maması
      drawInkCard(card, 14, -116, 388, 344, 22, '#ECFDF5', '#0F766E', 4.2, 5);
      drawPetBowlAsset(card, 208, 52, 'foodBowl', 1.6);
      // Green check badge
      card.fillStyle = '#10B981';
      card.strokeStyle = P.ink;
      card.lineWidth = 3.8;
      card.beginPath();
      card.arc(276, -34, 28, 0, Math.PI * 2);
      card.fill();
      card.stroke();
      card.strokeStyle = '#FFFFFF';
      card.lineWidth = 5;
      card.lineCap = 'round';
      card.lineJoin = 'round';
      card.beginPath();
      card.moveTo(264, -34);
      card.lineTo(273, -25);
      card.lineTo(290, -44);
      card.stroke();

      card.fillStyle = '#0F766E';
      fittedText(card, '✓ Kedi Maması', 208, 174, 348, style, 900, 40, 32);
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'GÜVENLİ BESLENME', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — COG5_COMMENT_CTA (20.71 – 24.52s)
// "Kediniz mutfakta yemeğinize hiç uzandı mı? Yorumlara yazın."
// ============================================================================
function renderCOG5CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 20.71;
  const sceneP = clamp(localT / 3.81);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  const lookPhase = smoothstep(clamp((localT - 0.9) / 0.9));
  const gazeX = -0.8 + lookPhase * 1.6;
  const leftHighlight = localT < 1.9;
  const rightHighlight = localT >= 1.9;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);
    drawCabinetAsset(c, 132, floorY, 178, 165);

    // Curious cat reaching slightly toward counter
    const catPose = evaluateCatMotion('pawReach', t, ['tailSway', 'earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX,
      gazeY: -0.45,
    });
    catPose.headTiltRad = -0.12 + lookPhase * 0.24;
    drawAnimatedVetNotCat(c, 534, floorY + 10, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.22);
    const pop = backOut(enterT);

    // Top Question Prompt Card
    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 326);
      qc.scale(pop, pop);
      drawInkCard(qc, -432, -88, 864, 176, 28, P.navy, P.gold, 5, 8);
      qc.fillStyle = P.gold;
      fittedText(qc, 'MUTFAKTA YEMEĞE UZANDI MI?', 0, -28, 800, style, 900, 44, 34);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'YORUMLARA YAZIN!', 0, 38, 800, style, 900, 40, 32);
    });

    // Option 1 card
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
        leftHighlight ? '#DC2626' : P.ink,
        leftHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(lc, -182, -112, 364, 76, 16, '#DC2626', P.ink, 3.2, 0);
      lc.fillStyle = '#FFFFFF';
      fittedText(lc, '1. Evet, uzandı', 0, -74, 336, style, 900, 38, 30);
      drawCookedPotVector(lc, 0, 52, 1.05);
    });

    // Option 2 card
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
        rightHighlight ? '#0F766E' : P.ink,
        rightHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(rc, -182, -112, 364, 76, 16, '#0F766E', P.ink, 3.2, 0);
      rc.fillStyle = '#FFFFFF';
      fittedText(rc, '2. Hayır, uslu', 0, -74, 336, style, 900, 38, 30);
      drawPetBowlAsset(rc, 0, 88, 'foodBowl', 1.38);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.26);
  }
  drawTopSceneTag(ctx, 'SİZDE DURUM NE?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — COG6_SERIES_BRIDGE (24.52 – 28.53s)
// "Zehirli gıdalar serisinin ikinci bölümü yarın. Abone olun."
// ============================================================================
function renderCOG6SeriesBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 24.52;
  const sceneP = clamp(localT / 4.01);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    // Calm relaxed cat resting on rug
    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 12, 2.15, -1, catPose);

    const enterT = clamp(localT / 0.24);
    const pop = backOut(enterT);

    // Compact Vet Not summary seal + Series #2 bridge
    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 486);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -220, 864, 440, 32, '#FFFFFF', P.teal, 5.5, 10);

      drawInkCard(sc, -402, -194, 804, 92, 18, P.navy, P.ink, 3.5, 0);
      sc.fillStyle = P.gold;
      fittedText(sc, 'ZEHİRLİ GIDALAR SERİSİ #2', 0, -148, 760, style, 900, 44, 34);

      drawInkCard(sc, -402, -80, 804, 146, 22, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, '2. Bölüm Yarın Yayında!', 0, -28, 740, style, 900, 46, 36);
      sc.fillStyle = '#0F766E';
      fittedText(sc, '✓ Soğan & Sarımsak Uzak Tutuldu', 0, 30, 740, style, 800, 34, 28);

      // Concise subscribe reminder badge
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

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.26);
  }
  drawTopSceneTag(ctx, 'VET NOT · SERİ #1', P.navy, P.gold, style);
}

export function renderCatOnionGarlicScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatOnionGarlicSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'COG1_HOOK':
      renderCOG1Hook(ctx, progress, t, style);
      break;
    case 'COG2_TOXIC_MECHANISM':
      renderCOG2ToxicMechanism(ctx, progress, t, style);
      break;
    case 'COG3_CLINICAL_EMERGENCY':
      renderCOG3ClinicalEmergency(ctx, progress, t, style);
      break;
    case 'COG4_SAFE_PREVENTION':
      renderCOG4SafePrevention(ctx, progress, t, style);
      break;
    case 'COG5_COMMENT_CTA':
      renderCOG5CommentCta(ctx, progress, t, style);
      break;
    case 'COG6_SERIES_BRIDGE':
      renderCOG6SeriesBridge(ctx, progress, t, style);
      break;
  }
}

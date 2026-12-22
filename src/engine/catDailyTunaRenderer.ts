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
import type { CatDailyTunaSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Keeps right YouTube Shorts action bar (x > 950) 100% unobstructed per v3.6.4 */
const SAFE_CX = 504;

const CAT_DAILY_TUNA_SCENE_SET = new Set<string>([
  'CTN1_HOOK',
  'CTN2_NUTRITION_RISK',
  'CTN3_CLINICAL_WARNING',
  'CTN4_SAFE_PORTION',
  'CTN5_COMMENT_CTA',
  'CTN6_SERIES_BRIDGE',
]);

export function isCatDailyTunaScene(sceneId: SceneId): sceneId is CatDailyTunaSceneId {
  return CAT_DAILY_TUNA_SCENE_SET.has(sceneId);
}

export const CAT_DAILY_TUNA_BOTTOM_CALLOUTS: Partial<
  Record<
    CatDailyTunaSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CTN1_HOOK: {
    line1: 'Kediye her gün ton balığı',
    highlight: 'vermeyin!',
    variant: 'warning',
  },
  CTN2_NUTRITION_RISK: {
    line1: 'Konserve ton balığı sık verilirse',
    highlight: 'besin eksikliği ve cıva riski taşır.',
    variant: 'warning',
  },
  CTN3_CLINICAL_WARNING: {
    line1: 'Halsizlik, kusma veya iştahsızlıkta',
    highlight: 'hemen veterinere gidin!',
    variant: 'warning',
  },
  CTN4_SAFE_PORTION: {
    line1: 'Yalnızca ara sıra ödül verin;',
    highlight: 'ana besini kedi maması olsun.',
    variant: 'safe',
  },
  CTN5_COMMENT_CTA: {
    line1: 'Kediniz ton balığına koşuyor mu?',
    highlight: 'Yorumlara yazın!',
    variant: 'info',
  },
  CTN6_SERIES_BRIDGE: {
    line1: 'Serinin devamı yarın.',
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
    const y = 168; // Cleanly below top disclaimer pill (y=114..144)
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

/** Crisp Canvas 2D vector open tuna can with flaky pink fish & pull-tab lid */
function drawTunaCanVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  lidAngle = -0.35
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Metallic cylinder body
    c.fillStyle = '#E2E8F0';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-58, -10);
    c.lineTo(-58, 34);
    c.quadraticCurveTo(0, 56, 58, 34);
    c.lineTo(58, -10);
    c.closePath();
    c.fill();
    c.stroke();

    // Blue-teal label wrap
    c.fillStyle = '#0284C7';
    c.beginPath();
    c.moveTo(-58, 4);
    c.quadraticCurveTo(0, 22, 58, 4);
    c.lineTo(58, 28);
    c.quadraticCurveTo(0, 48, -58, 28);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#FFFFFF';
    c.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('TON', 0, 24);

    // Opened metal rim ellipse
    c.fillStyle = '#CBD5E1';
    c.beginPath();
    c.ellipse(0, -10, 58, 20, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Flaky pink-coral tuna chunks inside can
    c.fillStyle = '#FB7185';
    c.beginPath();
    c.ellipse(0, -10, 48, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#FDA4AF';
    for (const [fx, fy] of [
      [-20, -11],
      [4, -14],
      [22, -9],
      [-6, -7],
    ]) {
      c.beginPath();
      c.ellipse(fx, fy, 11, 5, 0.2, 0, Math.PI * 2);
      c.fill();
    }

    // Tilted metallic pull-tab lid on back rim
    c.save();
    c.translate(34, -22);
    c.rotate(lidAngle);
    c.fillStyle = '#F1F5F9';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(-24, -16, 36, 12, -0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Pull ring
    c.beginPath();
    c.arc(-48, -22, 8, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  });
}

/** Mini "HER GÜN" calendar badge */
function drawDailyCalendarVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    drawInkCard(c, -48, -46, 96, 96, 14, '#FFFFFF', P.ink, 4, 4);
    drawInkCard(c, -48, -46, 96, 32, 12, '#DC2626', P.ink, 3.8, 0);

    // Calendar binder rings
    c.fillStyle = '#CBD5E1';
    for (const rx of [-24, 24]) {
      roundedRectPath(c, rx - 5, -56, 10, 20, 4);
      c.fill();
      c.stroke();
    }

    c.fillStyle = '#FFFFFF';
    c.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('HER GÜN', 0, -30);

    c.fillStyle = P.ink;
    c.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    c.fillText('7/7', 0, 18);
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

/** Mercury accumulation hazard droplet ("Hg") */
function drawMercuryWarningVector(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Metallic silver-slate heavy metal drop
    c.fillStyle = '#94A3B8';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -48);
    c.bezierCurveTo(36, -6, 40, 34, 0, 46);
    c.bezierCurveTo(-40, 34, -36, -6, 0, -48);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.beginPath();
    c.ellipse(-12, 8, 7, 16, -0.25, 0, Math.PI * 2);
    c.fill();

    // Amber warning badge on bottom-right
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(28, 28, 20, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = P.ink;
    c.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Hg', 28, 29);
  });
}

// ============================================================================
// SCENE 1 — CTN1_HOOK (0.00 – 2.40s)
// "Kediye her gün ton balığı vermeyin."
// Visual event inside first 3s: opened tuna can + HER GÜN badge crossed by red X
// ============================================================================
function renderCTN1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.4);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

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

      drawInkCard(card, -402, -234, 804, 96, 18, '#DC2626', P.ink, 3.5, 0);
      card.fillStyle = '#FFFFFF';
      fittedText(card, 'HER GÜN TON BALIĞI YASAK!', 0, -186, 760, style, 900, 46, 34);

      // Left tile: Tuna can
      drawInkCard(card, -402, -116, 388, 350, 22, '#EFF6FF', '#0284C7', 4, 5);
      drawTunaCanVector(card, -208, 22, 1.38, -0.35 + Math.sin(t * 4) * 0.05);
      card.fillStyle = '#0369A1';
      fittedText(card, 'Ton Balığı', -208, 178, 340, style, 900, 42, 32);

      // Right tile: Daily 7/7 badge struck by red X
      drawInkCard(card, 14, -116, 388, 350, 22, '#FEF2F2', '#DC2626', 4, 5);
      drawDailyCalendarVector(card, 208, 12, 1.24);
      drawProhibitionStrike(card, 208, 12, 74, strikeP);
      card.fillStyle = '#B91C1C';
      fittedText(card, '✗ Her Gün', 208, 178, 340, style, 900, 42, 32);
    });
  });

  drawTopSceneTag(ctx, 'BESLENME UYARISI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — CTN2_NUTRITION_RISK (2.40 – 10.41s)
// 2.40–6.20s: "Konserve ton balığı kedinin tüm besin ihtiyacını karşılamaz."
// 6.20–10.41s: "Sık verilirse besin eksikliklerine ve cıva birikimine yol açabilir."
// ============================================================================
function renderCTN2NutritionRisk(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.4;
  const sceneP = clamp(localT / 8.01);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const inRiskPhase = t >= 6.2;
  const phasePop = inRiskPhase ? backOut(clamp((t - 6.2) / 0.28)) : 1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'tailSway'], {
      expression: inRiskPhase ? 'worry' : 'curiosity',
      gazeX: 0.25,
      gazeY: -0.45,
    });
    catPose.headTiltRad = inRiskPhase ? -0.1 : 0.14;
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
        inRiskPhase ? '#B91C1C' : P.navy,
        P.ink,
        3.5,
        0
      );
      card.fillStyle = inRiskPhase ? '#FFFFFF' : P.gold;
      fittedText(
        card,
        inRiskPhase ? 'SIK VERİLİRSE NE OLUR?' : 'BESİN İHTİYACINI KARŞILAMAZ',
        0,
        -186,
        760,
        style,
        900,
        44,
        32
      );

      if (!inRiskPhase) {
        // Left: Tuna can vs Right: Nutrient meter bars showing missing essentials
        drawInkCard(card, -402, -116, 320, 350, 22, '#EFF6FF', '#0284C7', 4, 5);
        drawTunaCanVector(card, -242, 16, 1.32);
        card.fillStyle = '#0369A1';
        fittedText(card, 'Tek Tip Gıda', -242, 178, 290, style, 900, 36, 28);

        drawInkCard(card, -62, -116, 464, 350, 22, '#FFFBEB', '#D97706', 4, 5);
        const bars: Array<{ y: number; label: string; pct: number; color: string }> = [
          { y: -56, label: 'Taurin Dengesi', pct: 0.25, color: '#DC2626' },
          { y: 44, label: 'Vitamin & Mineral', pct: 0.2, color: '#EA580C' },
          { y: 144, label: 'Tam Öğün Uyumu', pct: 0.18, color: '#B91C1C' },
        ];
        for (const b of bars) {
          card.fillStyle = P.ink;
          card.textAlign = 'left';
          card.font = fontStr(style, 800, 26);
          card.fillText(b.label, -34, b.y - 26);
          drawInkCard(card, -34, b.y - 4, 408, 28, 12, '#F1F5F9', P.ink, 2.8, 0);
          card.fillStyle = b.color;
          roundedRectPath(card, -30, b.y, Math.max(28, 400 * b.pct), 20, 9);
          card.fill();
        }
      } else {
        card.save();
        card.scale(0.94 + 0.06 * phasePop, 0.94 + 0.06 * phasePop);

        // Left: Nutrient deficiency alert
        drawInkCard(card, -402, -116, 388, 350, 22, '#FFFBEB', '#D97706', 4, 5);
        // Empty gauge ring
        card.strokeStyle = '#E2E8F0';
        card.lineWidth = 14;
        card.beginPath();
        card.arc(-208, 8, 54, 0, Math.PI * 2);
        card.stroke();
        card.strokeStyle = '#DC2626';
        card.lineCap = 'round';
        card.beginPath();
        card.arc(-208, 8, 54, -Math.PI / 2, 0.1);
        card.stroke();
        card.fillStyle = '#DC2626';
        fittedText(card, '!', -208, 10, 60, style, 900, 46, 36);
        card.fillStyle = '#B45309';
        fittedText(card, 'Besin Eksikliği', -208, 178, 344, style, 900, 38, 30);

        // Right: Mercury accumulation warning
        drawInkCard(card, 14, -116, 388, 350, 22, '#FEF2F2', '#DC2626', 4, 5);
        drawMercuryWarningVector(card, 208, 8, 1.28);
        card.fillStyle = '#B91C1C';
        fittedText(card, 'Cıva Birikimi', 208, 178, 344, style, 900, 38, 30);

        card.restore();
      }
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'NEDEN ZARARLI?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CTN3_CLINICAL_WARNING (10.41 – 14.96s)
// v3.6.4: Critical clinical guidance in FIRST HALF (10.41s <= 15.49s)!
// "Halsizlik, kusma ya da iştahsızlık varsa hemen veterinere gidin."
// ============================================================================
function renderCTN3ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 10.41;
  const sceneP = clamp(localT / 4.55);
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
      cc.translate(SAFE_CX, 442);
      cc.scale(pop, pop);
      drawInkCard(cc, -432, -214, 864, 428, 30, '#FFFFFF', '#DC2626', 5.5, 10);

      // Red header bar + clean white circle with red medical cross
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
      fittedText(cc, 'NE ZAMAN VETERİNER?', 34, -140, 670, style, 900, 46, 36);

      const signs: Array<{ x: number; label1: string; label2: string; kind: 'lethargy' | 'vomit' | 'appetite' }> = [
        { x: -402, label1: 'Halsizlik', label2: 'Durgunluk', kind: 'lethargy' },
        { x: -124, label1: 'Kusma', label2: 'Belirtisi', kind: 'vomit' },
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
          // Stomach / nausea swirl icon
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
          // Untouched full food bowl with red X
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
// SCENE 4 — CTN4_SAFE_PORTION (14.96 – 19.33s)
// "Ton balığını yalnızca ara sıra verin. Ana besini kedi maması olsun."
// ============================================================================
function renderCTN4SafePortion(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 14.96;
  const sceneP = clamp(localT / 4.37);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.035 }, sceneP, t);
  const inKibbleFocus = t >= 17.26;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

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
      fittedText(card, 'DOĞRU BESLENME DENGESİ', 0, -182, 760, style, 900, 44, 34);

      // Left half: Rare tuna treat
      drawInkCard(
        card,
        -402,
        -116,
        388,
        344,
        22,
        '#FFFBEB',
        inKibbleFocus ? P.ink : '#D97706',
        inKibbleFocus ? 3.5 : 5,
        5
      );
      drawTunaCanVector(card, -208, 12, 1.15);
      card.fillStyle = '#B45309';
      fittedText(card, 'Ara Sıra Ödül', -208, 174, 348, style, 900, 40, 30);

      // Right half: Main meal kibble
      drawInkCard(
        card,
        14,
        -116,
        388,
        344,
        22,
        '#ECFDF5',
        inKibbleFocus ? '#0F766E' : P.ink,
        inKibbleFocus ? 5.5 : 4,
        5
      );
      drawPetBowlAsset(card, 208, 52, 'foodBowl', 1.6);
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
      fittedText(card, '✓ Ana Öğün Mama', 208, 174, 348, style, 900, 40, 30);
    });
  });

  if (localT < 0.24) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.24), P.cream, 0.28);
  }
  drawTopSceneTag(ctx, 'GÜVENLİ ÖDÜL ÖLÇÜSÜ', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CTN5_COMMENT_CTA (19.33 – 23.41s)
// "Kediniz ton balığına koşuyor mu, ilgilenmiyor mu? Yorumlara yazın."
// ============================================================================
function renderCTN5CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 19.33;
  const sceneP = clamp(localT / 4.08);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  const lookPhase = smoothstep(clamp((localT - 1.0) / 0.9));
  const gazeX = -0.8 + lookPhase * 1.6;
  const leftHighlight = localT < 2.0;
  const rightHighlight = localT >= 2.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);
    drawCabinetAsset(c, 132, floorY, 178, 165);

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
      fittedText(qc, 'TON BALIĞINA TEPKİSİ NE?', 0, -28, 800, style, 900, 44, 34);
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
        leftHighlight ? '#0284C7' : P.ink,
        leftHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(lc, -182, -112, 364, 76, 16, '#0284C7', P.ink, 3.2, 0);
      lc.fillStyle = '#FFFFFF';
      fittedText(lc, '1. Hemen Koşuyor', 0, -74, 336, style, 900, 36, 28);
      drawTunaCanVector(lc, 0, 56, 1.05);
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
        rightHighlight ? '#0F766E' : P.ink,
        rightHighlight ? 6 : 4.2,
        8
      );
      drawInkCard(rc, -182, -112, 364, 76, 16, '#0F766E', P.ink, 3.2, 0);
      rc.fillStyle = '#FFFFFF';
      fittedText(rc, '2. İlgilenmiyor', 0, -74, 336, style, 900, 36, 28);
      drawPetBowlAsset(rc, 0, 88, 'foodBowl', 1.38);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.26);
  }
  drawTopSceneTag(ctx, 'SİZDE DURUM NE?', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CTN6_SERIES_BRIDGE (23.41 – 25.81s)
// "Serinin devamı yarın. Abone olun."
// ============================================================================
function renderCTN6SeriesBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 23.41;
  const sceneP = clamp(localT / 2.4);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawCleanHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 12, 2.15, -1, catPose);

    const enterT = clamp(localT / 0.22);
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
      fittedText(sc, '✓ Ana Öğün Dengeli Kedi Maması', 0, 30, 740, style, 800, 34, 26);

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

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.26);
  }
  drawTopSceneTag(ctx, 'VET NOT · SERİ #2', P.navy, P.gold, style);
}

export function renderCatDailyTunaScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatDailyTunaSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CTN1_HOOK':
      renderCTN1Hook(ctx, progress, t, style);
      break;
    case 'CTN2_NUTRITION_RISK':
      renderCTN2NutritionRisk(ctx, progress, t, style);
      break;
    case 'CTN3_CLINICAL_WARNING':
      renderCTN3ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CTN4_SAFE_PORTION':
      renderCTN4SafePortion(ctx, progress, t, style);
      break;
    case 'CTN5_COMMENT_CTA':
      renderCTN5CommentCta(ctx, progress, t, style);
      break;
    case 'CTN6_SERIES_BRIDGE':
      renderCTN6SeriesBridge(ctx, progress, t, style);
      break;
  }
}

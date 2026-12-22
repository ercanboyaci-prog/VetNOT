import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawCatToyAsset,
  drawPetBowlAsset,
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
import type { CatLowEnergySceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards and rugs have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_LOW_ENERGY_SCENE_SET = new Set<string>([
  'CLE1_HOOK',
  'CLE2_HIDE_PAIN',
  'CLE3_NORMAL_VS_WARNING',
  'CLE4_FOUR_SIGNS',
  'CLE5_CALL_VET',
  'CLE6_COMMENT_CTA',
  'CLE7_EARLY_SAVES',
  'CLE8_SHARE_BRIDGE',
]);

export function isCatLowEnergyScene(sceneId: SceneId): sceneId is CatLowEnergySceneId {
  return CAT_LOW_ENERGY_SCENE_SET.has(sceneId);
}

export const CAT_LOW_ENERGY_BOTTOM_CALLOUTS: Partial<
  Record<
    CatLowEnergySceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CLE1_HOOK: {
    line1: 'Son günlerde',
    highlight: 'sürekli halsiz mi?',
    variant: 'warning',
  },
  CLE2_HIDE_PAIN: {
    line1: 'Kediler ağrılarını',
    highlight: 'gizlemekte ustadır.',
    variant: 'info',
  },
  CLE3_NORMAL_VS_WARNING: {
    line1: 'Sürekli durgunluk',
    highlight: 'sorun habercisi olabilir.',
    variant: 'warning',
  },
  CLE4_FOUR_SIGNS: {
    line1: 'İştahsızlık, kusma, saklanma',
    highlight: 'veya hızlı nefes alma.',
    variant: 'warning',
  },
  CLE5_CALL_VET: {
    line1: 'Vakit kaybetmeden',
    highlight: 'veterinere başvurun.',
    variant: 'warning',
  },
  CLE6_COMMENT_CTA: {
    line1: 'Sizin kediniz hareketli mi',
    highlight: 'yoksa sakin mi?',
    variant: 'info',
  },
  CLE7_EARLY_SAVES: {
    line1: 'Erken fark edilen belirti',
    highlight: 'hayat kurtarabilir.',
    variant: 'safe',
  },
  CLE8_SHARE_BRIDGE: {
    line1: 'Kedisi olan sevdiklerinize',
    highlight: 'göndermeyi unutmayın!',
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
  drawWindowAsset(ctx, 130, 560, 210, 260, { arched: true, castBeam: false });
  drawCabinetAsset(ctx, 845, floorY, 0.86);
  drawPlantAsset(ctx, 882, floorY, 0.82);
  renderSoftDirectionalLight(ctx, 260, 340, 760);
}

function drawClinicBackdrop(ctx: CanvasRenderingContext2D, floorY: number): void {
  drawRoomBackdropAsset(ctx, W, H, 'clinic', { floorY, wainscoting: true });
  drawRugAsset(ctx, SAFE_CX, floorY + 95, 340, 70);
  drawWallClockAsset(ctx, 185, 650, 56);
}

function drawRedCrossMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color = '#DC2626'
): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineWidth = 13;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - size, cy - size);
    c.lineTo(cx + size, cy + size);
    c.moveTo(cx + size, cy - size);
    c.lineTo(cx - size, cy + size);
    c.stroke();
  });
}

function drawGreenCheckMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color = '#059669'
): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineWidth = 12;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - size * 0.85, cy + size * 0.05);
    c.lineTo(cx - size * 0.2, cy + size * 0.72);
    c.lineTo(cx + size * 0.9, cy - size * 0.65);
    c.stroke();
  });
}

function drawLowBatteryIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, pulse = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(pulse, pulse);
    drawInkCard(c, -56, -28, 102, 56, 12, '#FFFFFF', '#DC2626', 4.5, 4);
    drawInkCard(c, 46, -12, 12, 24, 4, '#DC2626', P.ink, 3, 0);
    c.fillStyle = '#DC2626';
    roundedRectPath(c, -46, -18, 22, 36, 6);
    c.fill();
  });
}

function drawPlushCushion(ctx: CanvasRenderingContext2D, cx: number, groundY: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.beginPath();
    c.ellipse(cx + 4, groundY + 4, 178, 34, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#FEF3C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.ellipse(cx, groundY - 8, 172, 36, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#F59E0B';
    c.beginPath();
    c.ellipse(cx, groundY - 12, 134, 21, 0, 0, Math.PI * 2);
    c.fill();
  });
}

function drawMedicalCrossBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  bg = '#DC2626',
  fg = '#FFFFFF'
): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = bg;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = fg;
    const arm = r * 0.56;
    const thick = r * 0.24;
    c.fillRect(cx - arm, cy - thick / 2, arm * 2, thick);
    c.fillRect(cx - thick / 2, cy - arm, thick, arm * 2);
  });
}

function drawHeartShieldBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#ECFDF5';
    c.strokeStyle = '#059669';
    c.lineWidth = 4.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#059669';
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
    c.lineWidth = 3.5;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx, cy - size);
    c.lineTo(cx + size * 0.95, cy + size * 0.78);
    c.lineTo(cx - size * 0.95, cy + size * 0.78);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = P.ink;
    roundedRectPath(c, cx - 3.5, cy - size * 0.34, 7, size * 0.58, 3.5);
    c.fill();
    c.beginPath();
    c.arc(cx, cy + size * 0.45, 4.2, 0, Math.PI * 2);
    c.fill();
  });
}

function drawEmptyBowlMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#FEF3C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx - 22, cy - 2);
    c.lineTo(cx + 22, cy - 2);
    c.lineTo(cx + 17, cy + 16);
    c.lineTo(cx - 17, cy + 16);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#DC2626';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(cx - 12, cy - 14);
    c.lineTo(cx + 12, cy + 2);
    c.moveTo(cx + 12, cy - 14);
    c.lineTo(cx - 12, cy + 2);
    c.stroke();
  });
}

function drawHideBoxMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#E2E8F0';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    roundedRectPath(c, cx - 22, cy - 14, 44, 30, 6);
    c.fill();
    c.stroke();
    c.fillStyle = '#334155';
    c.beginPath();
    c.arc(cx - 7, cy + 2, 4.5, 0, Math.PI * 2);
    c.arc(cx + 7, cy + 2, 4.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FBBF24';
    c.beginPath();
    c.arc(cx - 7, cy + 2, 2.2, 0, Math.PI * 2);
    c.arc(cx + 7, cy + 2, 2.2, 0, Math.PI * 2);
    c.fill();
  });
}

function drawFastBreathMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = '#DC2626';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx - 24, cy);
    c.lineTo(cx - 12, cy);
    c.lineTo(cx - 6, cy - 16);
    c.lineTo(cx + 2, cy + 16);
    c.lineTo(cx + 10, cy - 12);
    c.lineTo(cx + 16, cy);
    c.lineTo(cx + 24, cy);
    c.stroke();
  });
}

// ============================================================================
// SCENE 1 — CLE1_HOOK (0.00 – 2.60s)
// "Kediniz son günlerde sürekli halsiz mi?"
// ============================================================================
function renderCLE1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.6);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawPlushCushion(c, 430, floorY + 28);
    drawCatToyAsset(c, 220, floorY + 24);

    // Tired cat resting low on cushion
    const catPose = evaluateCatMotion('lieDown', t, ['blink'], {
      expression: 'discomfort',
      gazeX: 0.4,
      gazeY: 0.1,
    });
    drawAnimatedVetNotCat(c, 430, floorY + 12, 1.98, 1, catPose);

    // Low energy battery pulse floating gently above cat (clean gap from card & owner)
    drawLowBatteryIcon(c, 395, floorY - 285, 1 + Math.sin(t * 6) * 0.05);

    // Concerned owner on right with clean horizontal gap
    const ownerPose = evaluateHumanMotion('surprised', t, ['lookAtCat'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 785, floorY + 8, 1.82, -1, ownerPose);

    const pop = backOut(clamp(progress / 0.22));
    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, '#DC2626', P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'SÜREKLİ HALSİZ Mİ?', 0, -66, 740, style, 900, 44, 32);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Tembellik mi, İşaret mi?', 0, 14, 760, style, 900, 46, 32);
      hc.fillStyle = '#B91C1C';
      fittedText(hc, 'Düşük enerji ne anlatır?', 0, 74, 760, style, 800, 34, 26);
    });
  });
}

// ============================================================================
// SCENE 2 — CLE2_HIDE_PAIN (2.60 – 8.42s)
// "Sakın tembellik sanmayın. Çünkü kediler ağrılarını ve rahatsızlıklarını gizlemekte ustadır."
// ============================================================================
function renderCLE2HidePain(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.6;
  const sceneP = clamp(localT / 5.82);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawPetBowlAsset(c, 225, floorY + 26, 'foodBowl', 0.9);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'worry',
      gazeX: 0.4,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 420, floorY + 14, 1.98, 1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 780, floorY + 8, 1.82, -1, ownerPose);

    const enterP = backOut(clamp(localT / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 356);
      cc.scale(enterP, enterP);

      drawInkCard(cc, -432, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawRedCrossMark(cc, -226, -62, 30, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'TEMBELLİK SANMAK', -226, 24, 372, style, 900, 32, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Rahatsızlığı kaçırabilir', -226, 76, 372, style, 700, 26, 20);

      drawInkCard(cc, 20, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, 226, -62, 32, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'AĞRIYI GİZLEMEK', 226, 24, 372, style, 900, 32, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Kedilerin doğal içgüdüsü', 226, 76, 372, style, 700, 26, 20);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.25);
  }
}

// ============================================================================
// SCENE 3 — CLE3_NORMAL_VS_WARNING (8.42 – 14.10s)
// "Oyun sonrası uyumak normaldir. Ama sürekli durgunluk ciddi bir sorunun habercisi olabilir."
// ============================================================================
function renderCLE3NormalVsWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 8.42;
  const sceneP = clamp(localT / 5.68);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);
  const isWarningPhase = localT >= 2.05;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawPlushCushion(c, SAFE_CX, floorY + 28);
    drawCatToyAsset(c, 270, floorY + 24);

    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: isWarningPhase ? 'discomfort' : 'relaxed',
      gazeX: 0,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 12, 2.06, -1, catPose);

    const enterP = backOut(clamp(localT / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 356);
      cc.scale(enterP, enterP);

      // Left green card: Normal rest
      cc.save();
      cc.globalAlpha = isWarningPhase ? 0.55 : 1;
      drawInkCard(cc, -432, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, -226, -62, 30, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'OYUN SONRASI UYKU', -226, 24, 372, style, 900, 30, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Normal dinlenme hali', -226, 76, 372, style, 700, 26, 20);
      cc.restore();

      // Right amber/red card: Persistent lethargy
      cc.save();
      cc.globalAlpha = isWarningPhase ? 1 : 0.45;
      drawInkCard(cc, 20, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawAlertTriangle(cc, 226, -62, 32, '#F59E0B');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'SÜREKLİ DURGUNLUK', 226, 24, 372, style, 900, 30, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Sorun habercisi olabilir', 226, 76, 372, style, 700, 26, 20);
      cc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
}

// ============================================================================
// SCENE 4 — CLE4_FOUR_SIGNS (14.10 – 19.21s)
// "Özellikle iştahsızlık, kusma, saklanma veya hızlı nefes alma varsa"
// ============================================================================
function renderCLE4FourSigns(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 14.1;
  const sceneP = clamp(localT / 5.11);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawPetBowlAsset(c, 275, floorY + 26, 'foodBowl', 0.92);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'discomfort',
      gazeX: -0.4,
      gazeY: 0.1,
    });
    drawAnimatedVetNotCat(c, SAFE_CX + 40, floorY + 14, 2.02, -1, catPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (wc) => {
      wc.translate(SAFE_CX, 369);
      wc.scale(pop, pop);

      drawInkCard(wc, -432, -177, 864, 354, 28, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(wc, -402, -157, 804, 58, 14, '#DC2626', P.ink, 3.5, 0);
      wc.fillStyle = '#FFFFFF';
      fittedText(wc, 'DİKKAT · 4 KRİTİK BELİRTİ', 0, -128, 740, style, 900, 36, 26);

      const rows: Array<{
        y: number;
        alpha: number;
        bg: string;
        label: string;
        drawIcon: (rc: CanvasRenderingContext2D) => void;
      }> = [
        {
          y: -60,
          alpha: localT >= 0.4 ? 1 : 0.35,
          bg: '#FFFBEB',
          label: 'İştahsızlık',
          drawIcon: (rc) => drawEmptyBowlMiniIcon(rc, -322, -60),
        },
        {
          y: 2,
          alpha: localT >= 1.7 ? 1 : 0.35,
          bg: '#FEF3C7',
          label: 'Kusma',
          drawIcon: (rc) => drawAlertTriangle(rc, -322, 2, 19, '#F59E0B'),
        },
        {
          y: 64,
          alpha: localT >= 2.25 ? 1 : 0.35,
          bg: '#F1F5F9',
          label: 'Saklanma eğilimi',
          drawIcon: (rc) => drawHideBoxMiniIcon(rc, -322, 64),
        },
        {
          y: 126,
          alpha: localT >= 3.1 ? 1 : 0.35,
          bg: '#FEE2E2',
          label: 'Hızlı nefes alma',
          drawIcon: (rc) => drawFastBreathMiniIcon(rc, -322, 126),
        },
      ];

      for (const r of rows) {
        wc.save();
        wc.globalAlpha = r.alpha;
        drawInkCard(wc, -384, r.y - 26, 768, 52, 13, r.bg, '#DC2626', 2.8, 0);
        r.drawIcon(wc);
        wc.fillStyle = P.ink;
        fittedText(wc, r.label, 24, r.y + 1, 610, style, 800, 30, 22);
        wc.restore();
      }
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), '#DC2626', 0.2);
  }
}

// ============================================================================
// SCENE 5 — CLE5_CALL_VET (19.21 – 21.52s)
// "vakit kaybetmeden veterinere başvurun."
// ============================================================================
function renderCLE5CallVet(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 19.21;
  const sceneP = clamp(localT / 2.31);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    drawAnimatedVetNotVet(c, 710, floorY + 8, 1.82, t);
    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'worry',
      gazeX: 0.7,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 375, floorY + 14, 1.98, 1, catPose);

    const pop = backOut(clamp(localT / 0.2));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 328);
      cc.scale(pop, pop);
      drawInkCard(cc, -424, -120, 848, 240, 28, '#FFFFFF', '#DC2626', 5.5, 10);
      drawMedicalCrossBadge(cc, 0, -60, 38, '#DC2626', '#FFFFFF');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'VAKİT KAYBETMEYİN', 0, 18, 760, style, 900, 44, 30);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Hemen veteriner hekime başvurun', 0, 76, 760, style, 800, 32, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 6 — CLE6_COMMENT_CTA (21.52 – 26.26s)
// "Peki sizin kediniz hareketli mi yoksa sakin mi? Yorumlara yazın."
// ============================================================================
function renderCLE6CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 21.52;
  const sceneP = clamp(localT / 4.74);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: 0.2,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 420, floorY + 14, 2.02, 1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 780, floorY + 8, 1.82, -1, ownerPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 358);
      qc.scale(pop, pop);
      drawInkCard(qc, -424, -148, 848, 296, 30, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(qc, -396, -124, 792, 74, 18, P.teal, P.ink, 3.5, 0);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'SİZİN KEDİNİZ HANGİSİ?', 0, -87, 740, style, 900, 38, 28);

      drawInkCard(qc, -388, -30, 376, 86, 18, '#FEF3C7', '#D97706', 3.5, 3);
      qc.fillStyle = P.ink;
      fittedText(qc, 'A) Hareketli', -200, 13, 340, style, 800, 31, 22);

      drawInkCard(qc, 12, -30, 376, 86, 18, '#ECFDF5', '#059669', 3.5, 3);
      qc.fillStyle = '#065F46';
      fittedText(qc, 'B) Sakin', 200, 13, 340, style, 800, 31, 22);

      const pulse = localT >= 3.4 ? 1 + Math.sin(localT * 10) * 0.035 : 1;
      qc.save();
      qc.translate(0, 102);
      qc.scale(pulse, pulse);
      drawInkCard(qc, -250, -34, 500, 68, 20, P.navy, P.ink, 3.5, 4);
      qc.fillStyle = P.gold;
      fittedText(qc, '💬 YORUMLARA YAZIN!', 0, 1, 460, style, 900, 32, 24);
      qc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.2);
  }
}

// ============================================================================
// SCENE 7 — CLE7_EARLY_SAVES (26.26 – 30.86s)
// "Unutmayın. Erken fark edilen bir belirti kedinizin hayatını kurtarabilir."
// ============================================================================
function renderCLE7EarlySaves(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 26.26;
  const sceneP = clamp(localT / 4.6);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    drawAnimatedVetNotVet(c, 710, floorY + 8, 1.82, t);
    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'happiness',
      gazeX: 0.6,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 375, floorY + 14, 1.98, 1, catPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (ec) => {
      ec.translate(SAFE_CX, 328);
      ec.scale(pop, pop);
      drawInkCard(ec, -424, -124, 848, 248, 28, '#FFFFFF', '#059669', 5.5, 10);
      drawHeartShieldBadge(ec, 0, -60, 40);
      ec.fillStyle = '#065F46';
      fittedText(ec, 'ERKEN FARK ETMEK', 0, 20, 760, style, 900, 44, 30);
      ec.fillStyle = P.ink;
      fittedText(ec, 'Kedinizin hayatını kurtarabilir', 0, 78, 760, style, 800, 34, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), '#059669', 0.2);
  }
}

// ============================================================================
// SCENE 8 — CLE8_SHARE_BRIDGE (30.86 – 37.15s)
// "Bu videoyu kedisi olan sevdiklerinize gönderin ve minik dostlarımızın sağlığı için takip etmeyi unutmayın."
// ============================================================================
function renderCLE8ShareBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 30.86;
  const sceneP = clamp(localT / 6.29);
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
    drawAnimatedVetNotCat(c, 455, floorY + 14, 1.98, 1, catPose);

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 765, floorY + 8, 1.82, -1, ownerPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 348);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -172, 864, 344, 30, '#FFFFFF', P.teal, 5.5, 10);

      drawInkCard(sc, -402, -150, 804, 68, 16, P.navy, P.ink, 3.5, 0);
      sc.fillStyle = P.gold;
      fittedText(sc, 'VET NOT · KEDİ SAĞLIĞI', 0, -116, 760, style, 900, 38, 28);

      drawInkCard(sc, -402, -64, 804, 120, 20, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, 'Kedisi olan birine gönder!', 0, -22, 740, style, 900, 42, 30);
      sc.fillStyle = '#0F766E';
      fittedText(sc, 'Minik dostlarımız için takip etmeyi unutmayın', 0, 28, 740, style, 800, 26, 22);

      const subPulse = 1 + Math.sin(localT * 6) * 0.025;
      sc.save();
      sc.translate(0, 114);
      sc.scale(subPulse, subPulse);
      drawInkCard(sc, -224, -36, 448, 72, 20, '#DC2626', P.ink, 4, 5);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'ABONE OLUN', 0, 1, 410, style, 900, 38, 30);
      sc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
}

export function renderCatLowEnergyScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatLowEnergySceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CLE1_HOOK':
      renderCLE1Hook(ctx, progress, t, style);
      break;
    case 'CLE2_HIDE_PAIN':
      renderCLE2HidePain(ctx, progress, t, style);
      break;
    case 'CLE3_NORMAL_VS_WARNING':
      renderCLE3NormalVsWarning(ctx, progress, t, style);
      break;
    case 'CLE4_FOUR_SIGNS':
      renderCLE4FourSigns(ctx, progress, t, style);
      break;
    case 'CLE5_CALL_VET':
      renderCLE5CallVet(ctx, progress, t, style);
      break;
    case 'CLE6_COMMENT_CTA':
      renderCLE6CommentCta(ctx, progress, t, style);
      break;
    case 'CLE7_EARLY_SAVES':
      renderCLE7EarlySaves(ctx, progress, t, style);
      break;
    case 'CLE8_SHARE_BRIDGE':
      renderCLE8ShareBridge(ctx, progress, t, style);
      break;
  }
}

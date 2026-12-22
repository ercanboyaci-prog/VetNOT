import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawLitterBoxAsset,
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
import type { CatLitterOutsideSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards and rugs have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_LITTER_OUTSIDE_SCENE_SET = new Set<string>([
  'CLO1_HOOK',
  'CLO2_NO_PUNISHMENT',
  'CLO3_CAUSES',
  'CLO4_ATTENTION_SIGNS',
  'CLO5_CALL_VET',
  'CLO6_EMERGENCY',
  'CLO7_COMMENT_CTA',
  'CLO8_SHARE_BRIDGE',
]);

export function isCatLitterOutsideScene(sceneId: SceneId): sceneId is CatLitterOutsideSceneId {
  return CAT_LITTER_OUTSIDE_SCENE_SET.has(sceneId);
}

export const CAT_LITTER_OUTSIDE_BOTTOM_CALLOUTS: Partial<
  Record<
    CatLitterOutsideSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CLO1_HOOK: {
    line1: 'Kum kabının dışına mı',
    highlight: 'tuvaletini yapıyor?',
    variant: 'warning',
  },
  CLO2_NO_PUNISHMENT: {
    line1: 'Yaramazlık değil,',
    highlight: 'yardım çağrısı olabilir.',
    variant: 'info',
  },
  CLO3_CAUSES: {
    line1: 'Kirli kum, yanlış konum',
    highlight: 'veya stres etkili olabilir.',
    variant: 'info',
  },
  CLO4_ATTENTION_SIGNS: {
    line1: 'Zorlanma, sık tuvalet',
    highlight: 'veya idrarda kan varsa...',
    variant: 'warning',
  },
  CLO5_CALL_VET: {
    line1: 'Vakit kaybetmeden',
    highlight: 'veterinere başvurun.',
    variant: 'warning',
  },
  CLO6_EMERGENCY: {
    line1: 'İdrarını yapamıyorsa',
    highlight: 'acil bir durumdur!',
    variant: 'warning',
  },
  CLO7_COMMENT_CTA: {
    line1: 'Sizin kedinizde de',
    highlight: 'oldu mu?',
    variant: 'info',
  },
  CLO8_SHARE_BRIDGE: {
    line1: 'Yorumlara yazın ve',
    highlight: 'kedisi olan birine gönderin!',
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

function drawOdorWaves(ctx: CanvasRenderingContext2D, cx: number, topY: number, t: number): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = '#65A30D';
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const bx = cx + i * 32;
      const shift = Math.sin(t * 4.5 + i * 1.4) * 7;
      c.beginPath();
      c.moveTo(bx, topY + 26);
      c.quadraticCurveTo(bx - 12 + shift, topY + 2, bx + shift * 0.6, topY - 22);
      c.quadraticCurveTo(bx + 12 + shift, topY - 46, bx - shift * 0.4, topY - 66);
      c.stroke();
    }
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

function drawDropletWarning(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#DC2626';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(cx, cy - size);
    c.bezierCurveTo(cx + size * 0.9, cy - size * 0.1, cx + size * 0.85, cy + size * 0.9, cx, cy + size * 0.9);
    c.bezierCurveTo(cx - size * 0.85, cy + size * 0.9, cx - size * 0.9, cy - size * 0.1, cx, cy - size);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.beginPath();
    c.ellipse(cx - size * 0.24, cy + size * 0.2, size * 0.13, size * 0.24, -0.35, 0, Math.PI * 2);
    c.fill();
  });
}

function drawAlertTriangle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill = '#F59E0B'): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(cx, cy - size);
    c.lineTo(cx + size * 0.95, cy + size * 0.78);
    c.lineTo(cx - size * 0.95, cy + size * 0.78);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = P.ink;
    roundedRectPath(c, cx - 4, cy - size * 0.34, 8, size * 0.62, 4);
    c.fill();
    c.beginPath();
    c.arc(cx, cy + size * 0.48, 5, 0, Math.PI * 2);
    c.fill();
  });
}

function drawClockMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#FEF3C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.strokeStyle = '#B45309';
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx, cy - r * 0.55);
    c.moveTo(cx, cy);
    c.lineTo(cx + r * 0.45, cy + r * 0.15);
    c.stroke();
  });
}

function drawSpeakerNoiseIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#E0F2FE';
    c.strokeStyle = '#0369A1';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#0369A1';
    c.beginPath();
    c.moveTo(cx - 14, cy - 8);
    c.lineTo(cx - 4, cy - 8);
    c.lineTo(cx + 6, cy - 16);
    c.lineTo(cx + 6, cy + 16);
    c.lineTo(cx - 4, cy + 8);
    c.lineTo(cx - 14, cy + 8);
    c.closePath();
    c.fill();

    c.strokeStyle = '#DC2626';
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(cx + 9, cy, 11, -0.7, 0.7);
    c.stroke();
    c.beginPath();
    c.arc(cx + 9, cy, 19, -0.65, 0.65);
    c.stroke();
  });
}

function drawStressBoltIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#FEE2E2';
    c.strokeStyle = '#DC2626';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(cx + 4, cy - 20);
    c.lineTo(cx - 11, cy + 2);
    c.lineTo(cx - 1, cy + 2);
    c.lineTo(cx - 6, cy + 20);
    c.lineTo(cx + 12, cy - 3);
    c.lineTo(cx + 1, cy - 3);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawCleanSparkleLitterIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#ECFDF5';
    c.strokeStyle = '#059669';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Mini box tray
    c.fillStyle = '#99F6E4';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    roundedRectPath(c, cx - 22, cy - 2, 44, 22, 6);
    c.fill();
    c.stroke();

    // Tiny green waves above
    c.strokeStyle = '#65A30D';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (const dx of [-10, 0, 10]) {
      c.beginPath();
      c.moveTo(cx + dx, cy - 8);
      c.quadraticCurveTo(cx + dx - 4, cy - 15, cx + dx + 2, cy - 21);
      c.stroke();
    }
  });
}

function drawOutsidePuddleHint(ctx: CanvasRenderingContext2D, cx: number, groundY: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#FDE68A';
    c.strokeStyle = '#B45309';
    c.lineWidth = 3.2;
    c.beginPath();
    c.ellipse(cx, groundY, 54, 15, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#F59E0B';
    c.beginPath();
    c.ellipse(cx - 10, groundY - 2, 18, 6, 0, 0, Math.PI * 2);
    c.fill();
  });
}

// ============================================================================
// SCENE 1 — CLO1_HOOK (0.00 – 2.70s)
// "Kediniz kum kabının dışına mı tuvaletini yapıyor?"
// ============================================================================
function renderCLO1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.7);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.035 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    // Litter box on left side + subtle puddle hint beside it
    drawLitterBoxAsset(c, 265, floorY + 12, 1.32);
    drawOutsidePuddleHint(c, 430, floorY + 28);

    // Worried cat sniffing outside the box
    const catPose = evaluateCatMotion('sniff', t, ['earTwitch', 'tailSway'], {
      expression: 'worry',
      gazeX: -0.7,
      gazeY: 0.4,
    });
    drawAnimatedVetNotCat(c, 495, floorY + 14, 1.94, -1, catPose);

    // Surprised owner on right with clean spacing from cat
    const ownerPose = evaluateHumanMotion('surprised', t, ['lookAtCat'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 775, floorY + 8, 1.82, -1, ownerPose);

    // Centered Hook Card
    const pop = backOut(clamp(progress / 0.22));
    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, '#DC2626', P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'KUM KABININ DIŞINA MI?', 0, -66, 740, style, 900, 44, 32);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Sakın Ceza Vermeyin!', 0, 14, 760, style, 900, 46, 32);
      hc.fillStyle = '#B91C1C';
      fittedText(hc, 'Asıl sebebi bambaşka olabilir', 0, 74, 760, style, 800, 34, 26);
    });
  });
}

// ============================================================================
// SCENE 2 — CLO2_NO_PUNISHMENT (2.70 – 7.87s)
// "Sakın cezalandırmayın. Çünkü bu bir yaramazlık değil, yardım çağrısı olabilir."
// ============================================================================
function renderCLO2NoPunishment(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.7;
  const sceneP = clamp(localT / 5.17);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawLitterBoxAsset(c, 225, floorY + 12, 1.16);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'worry',
      gazeX: 0.5,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 435, floorY + 14, 1.96, 1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 765, floorY + 8, 1.82, -1, ownerPose);

    // Symmetric comparison cards centered at SAFE_CX = 540
    const enterP = backOut(clamp(localT / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 356);
      cc.scale(enterP, enterP);

      // Left red card
      drawInkCard(cc, -432, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawRedCrossMark(cc, -226, -62, 30, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'CEZALANDIRMAK', -226, 24, 372, style, 900, 34, 24);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Yaramazlık değil, korkutur', -226, 76, 372, style, 700, 26, 20);

      // Right green card
      drawInkCard(cc, 20, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, 226, -62, 32, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'YARDIM ÇAĞRISI', 226, 24, 372, style, 900, 34, 24);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Rahatsızlığı anlatır', 226, 76, 372, style, 700, 26, 20);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.25);
  }
}

// ============================================================================
// SCENE 3 — CLO3_CAUSES (7.87 – 12.14s)
// "Kirli kum, yanlış konum veya stres bu davranışa neden olabilir."
// ============================================================================
function renderCLO3Causes(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 7.87;
  const sceneP = clamp(localT / 4.27);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);

    drawLitterBoxAsset(c, 315, floorY + 12, 1.38);
    drawOdorWaves(c, 315, floorY - 125, t);

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'discomfort',
      gazeX: -0.7,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 645, floorY + 14, 2.02, -1, catPose);

    // 3 symmetric cause cards aligned dead-center around SAFE_CX = 540
    const show1 = clamp(localT / 0.28);
    const show2 = clamp((localT - 1.0) / 0.28);
    const show3 = clamp((localT - 2.05) / 0.28);

    const drawMiniCause = (
      cx: number,
      cy: number,
      alpha: number,
      border: string,
      title: string,
      sub: string,
      iconFn: (ic: CanvasRenderingContext2D) => void
    ) => {
      if (alpha <= 0.02) return;
      const sc = backOut(alpha);
      withSafeContext(c, (mc) => {
        mc.translate(cx, cy);
        mc.scale(sc, sc);
        drawInkCard(mc, -132, -138, 264, 276, 26, '#FFFFFF', border, 4.5, 7);
        iconFn(mc);
        mc.fillStyle = P.ink;
        fittedText(mc, title, 0, 52, 232, style, 900, 31, 22);
        mc.fillStyle = '#475569';
        fittedText(mc, sub, 0, 96, 232, style, 700, 23, 18);
      });
    };

    // Card widths 264, gap 36 => total 264*3 + 36*2 = 864 => left edge 108, right edge 972!
    drawMiniCause(SAFE_CX - 300, 360, show1, '#65A30D', 'KİRLİ KUM', 'Koku & temizlik', (mc) => {
      drawCleanSparkleLitterIcon(mc, 0, -48, 52);
    });
    drawMiniCause(SAFE_CX, 360, show2, '#0369A1', 'YANLIŞ KONUM', 'Gürültülü köşe', (mc) => {
      drawSpeakerNoiseIcon(mc, 0, -48, 52);
    });
    drawMiniCause(SAFE_CX + 300, 360, show3, '#DC2626', 'STRES', 'Ev içi değişim', (mc) => {
      drawStressBoltIcon(mc, 0, -48, 52);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
}

// ============================================================================
// SCENE 4 — CLO4_ATTENTION_SIGNS (12.14 – 18.97s)
// "Ama dikkat! Kediniz tuvaletini yaparken zorlanıyor, sık sık tuvalete gidiyor veya idrarında kan varsa"
// ============================================================================
function renderCLO4AttentionSigns(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 12.14;
  const sceneP = clamp(localT / 6.83);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawLitterBoxAsset(c, 320, floorY + 12, 1.32);

    const catPose = evaluateCatMotion('doorScratch', t, ['earTwitch'], {
      expression: 'discomfort',
      gazeX: -0.5,
      gazeY: 0.2,
    });
    drawAnimatedVetNotCat(c, 640, floorY + 14, 2.02, -1, catPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (wc) => {
      wc.translate(SAFE_CX, 378);
      wc.scale(pop, pop);

      drawInkCard(wc, -432, -184, 864, 368, 30, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(wc, -402, -158, 804, 72, 18, '#DC2626', P.ink, 3.5, 0);
      wc.fillStyle = '#FFFFFF';
      fittedText(wc, 'AMA DİKKAT · UYARI BELİRTİLERİ', 0, -122, 740, style, 900, 38, 28);

      const s1 = localT >= 0.9 ? 1 : 0.35;
      const s2 = localT >= 3.2 ? 1 : 0.35;
      const s3 = localT >= 4.8 ? 1 : 0.35;

      // 3 crisp symptom rows aligned symmetrically inside card
      const rowData: Array<{ y: number; alpha: number; bg: string; label: string; drawIcon: (rc: CanvasRenderingContext2D) => void }> = [
        {
          y: -40,
          alpha: s1,
          bg: '#FFFBEB',
          label: 'Tuvaletini yaparken zorlanma',
          drawIcon: (rc) => drawAlertTriangle(rc, -324, -40, 24, '#F59E0B'),
        },
        {
          y: 44,
          alpha: s2,
          bg: '#FEF3C7',
          label: 'Sık sık tuvalete gitme',
          drawIcon: (rc) => drawClockMiniIcon(rc, -324, 44, 24),
        },
        {
          y: 128,
          alpha: s3,
          bg: '#FEE2E2',
          label: 'İdrarda kan görülmesi',
          drawIcon: (rc) => drawDropletWarning(rc, -324, 128, 21),
        },
      ];

      for (const r of rowData) {
        wc.save();
        wc.globalAlpha = r.alpha;
        drawInkCard(wc, -384, r.y - 34, 768, 68, 16, r.bg, '#DC2626', 3, 0);
        r.drawIcon(wc);
        wc.fillStyle = P.ink;
        fittedText(wc, r.label, 24, r.y + 1, 610, style, 800, 31, 22);
        wc.restore();
      }
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), '#DC2626', 0.2);
  }
}

// ============================================================================
// SCENE 5 — CLO5_CALL_VET (18.97 – 20.61s)
// "hemen veterinere başvurun."
// ============================================================================
function renderCLO5CallVet(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 18.97;
  const sceneP = clamp(localT / 1.64);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    drawAnimatedVetNotVet(c, 710, floorY + 8, 1.92, t);
    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'worry',
      gazeX: 0.7,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 375, floorY + 14, 1.98, 1, catPose);

    const pop = backOut(clamp(localT / 0.2));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 354);
      cc.scale(pop, pop);
      drawInkCard(cc, -424, -134, 848, 268, 30, '#FFFFFF', '#DC2626', 5.5, 10);
      drawMedicalCrossBadge(cc, 0, -68, 42, '#DC2626', '#FFFFFF');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'HEMEN VETERİNERE BAŞVURUN', 0, 18, 760, style, 900, 42, 30);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Erken muayene ciddi riskleri önler', 0, 82, 760, style, 800, 32, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 6 — CLO6_EMERGENCY (20.61 – 24.18s)
// "Özellikle idrarını yapamıyorsa bu acil bir durumdur."
// ============================================================================
function renderCLO6Emergency(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 20.61;
  const sceneP = clamp(localT / 3.57);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawClinicBackdrop(c, floorY);

    drawAnimatedVetNotVet(c, 715, floorY + 8, 1.92, t);
    const catPose = evaluateCatMotion('sit', t, ['blink'], {
      expression: 'discomfort',
      gazeX: 0.7,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 375, floorY + 14, 1.98, 1, catPose);

    const pulse = 1 + Math.sin(t * 7) * 0.015;
    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (ec) => {
      ec.translate(SAFE_CX, 356);
      ec.scale(pop * pulse, pop * pulse);
      drawInkCard(ec, -426, -142, 852, 284, 30, '#FEF2F2', '#991B1B', 6, 10);
      drawInkCard(ec, -398, -116, 796, 76, 18, '#991B1B', P.ink, 3.5, 0);
      ec.fillStyle = '#FEF08A';
      fittedText(ec, 'ACİL DURUM UYARISI', 0, -78, 730, style, 900, 42, 30);

      ec.fillStyle = '#991B1B';
      fittedText(ec, 'İdrarını Yapamıyorsa', 0, 12, 760, style, 900, 44, 32);
      ec.fillStyle = P.ink;
      fittedText(ec, 'Beklemeden veteriner kliniğine gidin!', 0, 82, 760, style, 800, 34, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), '#991B1B', 0.2);
  }
}

// ============================================================================
// SCENE 7 — CLO7_COMMENT_CTA (24.18 – 25.98s)
// "Sizin kedinizde de oldu mu?"
// ============================================================================
function renderCLO7CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 24.18;
  const sceneP = clamp(localT / 1.8);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawLitterBoxAsset(c, 210, floorY + 12, 1.15);

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: 0.2,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 455, floorY + 14, 2.02, 1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 735, floorY + 8, 1.84, -1, ownerPose);

    const pop = backOut(clamp(localT / 0.2));
    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 358);
      qc.scale(pop, pop);
      drawInkCard(qc, -424, -142, 848, 284, 30, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(qc, -396, -118, 792, 74, 18, P.teal, P.ink, 3.5, 0);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'SİZİN KEDİNİZDE DE OLDU MU?', 0, -81, 740, style, 900, 36, 26);

      drawInkCard(qc, -388, -24, 376, 86, 18, '#FEF3C7', '#D97706', 3.5, 3);
      qc.fillStyle = P.ink;
      fittedText(qc, 'A) Evet, oldu', -200, 19, 340, style, 800, 30, 22);

      drawInkCard(qc, 12, -24, 376, 86, 18, '#ECFDF5', '#059669', 3.5, 3);
      qc.fillStyle = '#065F46';
      fittedText(qc, 'B) Hiç olmadı', 200, 19, 340, style, 800, 30, 22);

      qc.fillStyle = P.navy;
      fittedText(qc, 'Yorumlarda paylaşın!', 0, 102, 620, style, 900, 30, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.2);
  }
}

// ============================================================================
// SCENE 8 — CLO8_SHARE_BRIDGE (25.98 – 29.31s)
// "Yorumlara yazın ve kedisi olan bir arkadaşınıza gönderin."
// ============================================================================
function renderCLO8ShareBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 25.98;
  const sceneP = clamp(localT / 3.33);
  const cam = evaluateCamera({ type: 'pullOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY);
    drawLitterBoxAsset(c, 225, floorY + 12, 1.18);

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
      fittedText(sc, 'Yorumlara yazın · Yeni bölümde görüşmek üzere', 0, 28, 740, style, 800, 26, 22);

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

export function renderCatLitterOutsideScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatLitterOutsideSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CLO1_HOOK':
      renderCLO1Hook(ctx, progress, t, style);
      break;
    case 'CLO2_NO_PUNISHMENT':
      renderCLO2NoPunishment(ctx, progress, t, style);
      break;
    case 'CLO3_CAUSES':
      renderCLO3Causes(ctx, progress, t, style);
      break;
    case 'CLO4_ATTENTION_SIGNS':
      renderCLO4AttentionSigns(ctx, progress, t, style);
      break;
    case 'CLO5_CALL_VET':
      renderCLO5CallVet(ctx, progress, t, style);
      break;
    case 'CLO6_EMERGENCY':
      renderCLO6Emergency(ctx, progress, t, style);
      break;
    case 'CLO7_COMMENT_CTA':
      renderCLO7CommentCta(ctx, progress, t, style);
      break;
    case 'CLO8_SHARE_BRIDGE':
      renderCLO8ShareBridge(ctx, progress, t, style);
      break;
  }
}

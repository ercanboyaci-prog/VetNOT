import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawScratchingPostAsset,
  drawWallClockAsset,
  drawWallFrameAsset,
} from './environmentAssets';
import { applyTurkishTextCase, formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatHeadPressingSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_HEAD_PRESSING_SCENE_SET = new Set<string>([
  'CHP1_HOOK',
  'CHP2_NEURO_SIGN',
  'CHP3_CAUSES',
  'CHP4_VS_BUNTING',
  'CHP5_URGENT_VET',
]);

export function isCatHeadPressingScene(sceneId: SceneId): sceneId is CatHeadPressingSceneId {
  return CAT_HEAD_PRESSING_SCENE_SET.has(sceneId);
}

export const CAT_HEAD_PRESSING_BOTTOM_CALLOUTS: Record<
  CatHeadPressingSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CHP1_HOOK: {
    line1: 'Kediniz başını duvara bastırıp duruyorsa',
    highlight: 'bu masum bir hareket değildir!',
    variant: 'warning',
  },
  CHP2_NEURO_SIGN: {
    line1: 'Baş bastırma (Head Pressing)',
    highlight: 'ciddi sinir sistemi uyarısı olabilir',
    variant: 'warning',
  },
  CHP3_CAUSES: {
    line1: 'Zehirlenme, karaciğer yetmezliği',
    highlight: 'veya beyin hastalıkları yol açabilir',
    variant: 'warning',
  },
  CHP4_VS_BUNTING: {
    line1: 'Normal sürtünmeden farklı olarak',
    highlight: 'kedi alnını dayayıp tepkisiz kalır',
    variant: 'info',
  },
  CHP5_URGENT_VET: {
    line1: 'Bu davranışı görürseniz',
    highlight: 'vakit kaybetmeden veterinere gidin',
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

function mcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: TextStyleSettings,
  weight: number,
  px: number
): void {
  ctx.font = fontStr(style, weight, px);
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
    c.font = fontStr(style, 800, 24);
    const tw = c.measureText(text).width;
    const pw = Math.max(240, tw + 60);
    const ph = 48;
    const x = (W - pw) / 2;
    const y = 136;
    const r = style.labelStyle === 'card' ? 14 : 24;
    const cardBg = style.labelStyle === 'outline' ? 'rgba(255, 248, 230, 0.92)' : bg;
    const cardFg = style.labelStyle === 'outline' ? P.ink : fg;
    drawInkCard(c, x, y, pw, ph, r, cardBg, P.ink, style.labelStyle === 'soft' ? 0 : 3.5, style.labelStyle === 'card' ? 4 : 0);
    c.fillStyle = cardFg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, W / 2, y + ph / 2 + 1);
  });
}

function drawWarningTriangleIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  exclaimColor: string = P.ink
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(0, -size * 0.65);
    c.lineTo(size * 0.68, size * 0.52);
    c.lineTo(-size * 0.68, size * 0.52);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = exclaimColor;
    roundedRectPath(c, -size * 0.08, -size * 0.25, size * 0.16, size * 0.42, 3);
    c.fill();
    c.beginPath();
    c.arc(0, size * 0.32, size * 0.09, 0, Math.PI * 2);
    c.fill();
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
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = Math.max(3.5, radius * 0.24);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-radius * 0.42, 0);
    c.lineTo(-radius * 0.12, radius * 0.32);
    c.lineTo(radius * 0.44, -radius * 0.3);
    c.stroke();
  });
}

/** Crisp vector toxin / hazard flask icon (zero Unicode emoji). */
function drawToxinFlaskIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    // Flask neck & body
    c.fillStyle = '#FEF3C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-12, -36);
    c.lineTo(12, -36);
    c.lineTo(12, -14);
    c.lineTo(36, 22);
    c.quadraticCurveTo(40, 34, 24, 36);
    c.lineTo(-24, 36);
    c.quadraticCurveTo(-40, 34, -36, 22);
    c.lineTo(-12, -14);
    c.closePath();
    c.fill();
    c.stroke();

    // Amber/coral toxic liquid inside bottom half
    c.fillStyle = '#F59E0B';
    c.beginPath();
    c.moveTo(-22, 8);
    c.lineTo(22, 8);
    c.lineTo(33, 24);
    c.quadraticCurveTo(34, 32, 22, 33);
    c.lineTo(-22, 33);
    c.quadraticCurveTo(-34, 32, -33, 24);
    c.closePath();
    c.fill();

    // Small lip rim
    c.fillStyle = '#D97706';
    roundedRectPath(c, -16, -42, 32, 9, 4);
    c.fill();
    c.stroke();

    // Small bubbles
    c.fillStyle = '#FFFBEB';
    c.beginPath();
    c.arc(-8, 20, 4, 0, Math.PI * 2);
    c.arc(8, 25, 3, 0, Math.PI * 2);
    c.fill();
  });
}

/** Crisp vector anatomical liver silhouette icon. */
function drawLiverIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.fillStyle = '#EA580C';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.lineJoin = 'round';
    // Right + left hepatic lobes
    c.beginPath();
    c.moveTo(-42, 16);
    c.bezierCurveTo(-46, -24, -12, -34, 18, -28);
    c.bezierCurveTo(44, -22, 50, -6, 36, 4);
    c.bezierCurveTo(18, 12, 8, 8, -2, 24);
    c.bezierCurveTo(-14, 36, -38, 34, -42, 16);
    c.closePath();
    c.fill();
    c.stroke();

    // Falciform ligament crease
    c.beginPath();
    c.moveTo(4, -29);
    c.quadraticCurveTo(2, -6, 4, 10);
    c.stroke();

    // Subtle stress highlight spot
    c.fillStyle = '#FDBA74';
    c.beginPath();
    c.ellipse(-18, -8, 10, 6, -0.35, 0, Math.PI * 2);
    c.fill();
  });
}

/** Crisp vector brain / neurological organ icon. */
function drawBrainIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1, t = 0): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.fillStyle = '#FCA5A5';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.lineJoin = 'round';

    // Brain cortex dome
    c.beginPath();
    c.moveTo(-34, 14);
    c.bezierCurveTo(-44, 2, -40, -24, -16, -30);
    c.bezierCurveTo(-4, -38, 18, -36, 28, -22);
    c.bezierCurveTo(44, -16, 44, 12, 24, 18);
    c.lineTo(14, 22);
    c.lineTo(12, 34);
    c.lineTo(-4, 34);
    c.lineTo(-6, 20);
    c.bezierCurveTo(-18, 24, -28, 22, -34, 14);
    c.closePath();
    c.fill();
    c.stroke();

    // Gyri folds
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-18, -12);
    c.quadraticCurveTo(-4, -22, 6, -8);
    c.moveTo(-22, 4);
    c.quadraticCurveTo(-6, 12, 10, 0);
    c.moveTo(14, -14);
    c.quadraticCurveTo(26, -6, 20, 6);
    c.stroke();

    // Neural pulse indicator
    const pulse = 0.65 + Math.sin(t * 6) * 0.35;
    c.fillStyle = '#DC2626';
    c.globalAlpha = pulse;
    c.beginPath();
    c.arc(2, -8, 6.5, 0, Math.PI * 2);
    c.fill();
  });
}

/**
 * Anatomically faithful Vet Not orange tabby cat in motionless Head Pressing posture:
 * standing / slightly crouched facing a solid vertical wall at `wallX` (cat on left side pressing RIGHT
 * when dir = 1, or on right side pressing LEFT when dir = -1).
 * Forehead rests squarely flat against the wall with tense rotated ears, blank staring eye, and pressure rings.
 */
function drawHeadPressingCat(
  ctx: CanvasRenderingContext2D,
  wallX: number,
  floorY: number,
  scale: number,
  dir: 1 | -1,
  t: number
): void {
  withSafeContext(ctx, (c) => {
    c.translate(wallX, floorY);
    c.scale(dir * scale, scale);

    // Subtle slow breathing chest heave ONLY — head remains rigidly locked against wall (x = 0)
    const breath = Math.sin(t * 2.1) * 1.4;

    // Ground contact shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.20)';
    c.beginPath();
    c.ellipse(-118, 8, 122, 16, 0, 0, Math.PI * 2);
    c.fill();

    // Pulsing red pressure rings at exact forehead-wall contact point (x = 0, y = -100)
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.9 + i * 0.33) % 1;
      c.save();
      c.globalAlpha = (1 - p) * 0.75;
      c.strokeStyle = i % 2 === 0 ? '#DC2626' : '#F59E0B';
      c.lineWidth = 4 - p * 1.6;
      c.beginPath();
      c.arc(0, -100, 22 + p * 52, Math.PI * 0.58, Math.PI * 1.42);
      c.stroke();
      c.restore();
    }

    // Stiff lowered tail hanging down behind (signaling tension / apathy)
    c.strokeStyle = P.ink;
    c.lineWidth = 24;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-195, -96);
    c.quadraticCurveTo(-244, -84, -238, -28);
    c.stroke();
    c.strokeStyle = P.amberCat;
    c.lineWidth = 15;
    c.stroke();

    // Far hind leg + paw
    c.fillStyle = P.amberDeep;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    roundedRectPath(c, -182, -88, 30, 86, 13);
    c.fill();
    c.stroke();

    // Far front leg + paw
    roundedRectPath(c, -92, -88, 26, 86, 12);
    c.fill();
    c.stroke();

    // Main cat torso (horizontal quadruped leaning forward slightly toward wall)
    c.fillStyle = P.amberCat;
    c.beginPath();
    c.moveTo(-198, -104);
    c.bezierCurveTo(-194, -158, -110, -158, -64, -134 + breath * 0.4);
    c.bezierCurveTo(-50, -108, -56, -70, -82, -62 + breath);
    c.lineTo(-176, -64 + breath * 0.5);
    c.bezierCurveTo(-198, -68, -206, -84, -198, -104);
    c.closePath();
    c.fill();
    c.lineWidth = 4.5;
    c.strokeStyle = P.ink;
    c.stroke();

    // Back tabby stripes
    c.strokeStyle = P.amberDeep;
    c.lineWidth = 5;
    c.lineCap = 'round';
    for (const sx of [-162, -134, -106]) {
      c.beginPath();
      c.moveTo(sx, -142);
      c.quadraticCurveTo(sx - 6, -120, sx - 2, -106);
      c.stroke();
    }

    // Cream chest bib
    c.fillStyle = P.cream;
    c.beginPath();
    c.ellipse(-66, -90 + breath * 0.5, 16, 28, 0.25, 0, Math.PI * 2);
    c.fill();

    // Near hind haunch & leg
    c.fillStyle = P.amberCat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.ellipse(-174, -84, 30, 38, -0.1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    roundedRectPath(c, -184, -68, 28, 66, 13);
    c.fill();
    c.stroke();
    // White hind paw
    c.fillStyle = P.white;
    c.beginPath();
    c.ellipse(-168, -4, 18, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Near front leg planted firmly forward under head
    c.fillStyle = P.amberCat;
    roundedRectPath(c, -82, -88, 26, 86, 12);
    c.fill();
    c.stroke();
    // White front paw
    c.fillStyle = P.white;
    c.beginPath();
    c.ellipse(-67, -4, 17, 9, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Head: tilted forward so the FOREHEAD presses flush onto wall at x = 0!
    c.save();
    c.translate(-34, -103);
    c.rotate(0.32); // tilted downward so brow/forehead meets vertical wall cleanly with zero gap

    // Back ear (slightly flattened / tense)
    c.fillStyle = P.amberDeep;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-26, -26);
    c.lineTo(-42, -52);
    c.lineTo(-8, -36);
    c.closePath();
    c.fill();
    c.stroke();

    // Head dome (forehead side at +x touches wall!)
    c.fillStyle = P.amberCat;
    c.beginPath();
    c.ellipse(0, 0, 40, 37, 0, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 4.5;
    c.stroke();

    // Front ear rotated outward/downward (FGS discomfort)
    c.fillStyle = P.amberCat;
    c.beginPath();
    c.moveTo(-18, -28);
    c.lineTo(-34, -58);
    c.lineTo(4, -36);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#F7C9B6';
    c.beginPath();
    c.moveTo(-16, -32);
    c.lineTo(-27, -50);
    c.lineTo(-4, -37);
    c.closePath();
    c.fill();

    // Forehead tabby markings right near contact point
    c.strokeStyle = P.amberDeep;
    c.lineWidth = 3.5;
    for (const fy of [-16, -8]) {
      c.beginPath();
      c.moveTo(12, fy);
      c.lineTo(28, fy + 2);
      c.stroke();
    }

    // Cream muzzle pointing slightly down-right below pressed forehead
    c.fillStyle = P.cream;
    c.beginPath();
    c.ellipse(26, 15, 16, 13, 0.2, 0, Math.PI * 2);
    c.fill();

    // Nose
    c.fillStyle = '#E58B8B';
    c.beginPath();
    c.arc(38, 12, 4.5, 0, Math.PI * 2);
    c.fill();

    // Dull / fixed staring eye (blank & unresponsive)
    c.fillStyle = '#D9F99D';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    c.beginPath();
    c.ellipse(12, -2, 8.5, 6.5, -0.1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Heavy upper eyelid drooping (lethargic/unresponsive)
    c.fillStyle = P.amberCat;
    c.beginPath();
    c.moveTo(2, -3);
    c.lineTo(22, -5);
    c.lineTo(20, -10);
    c.lineTo(4, -9);
    c.closePath();
    c.fill();
    c.stroke();
    // Small fixed pupil
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(14, -1, 2.8, 0, Math.PI * 2);
    c.fill();

    // Drooping whiskers
    c.strokeStyle = P.ink;
    c.lineWidth = 2;
    for (let wi = -1; wi <= 1; wi++) {
      c.beginPath();
      c.moveTo(24, 16 + wi * 3);
      c.quadraticCurveTo(6, 20 + wi * 4, -6, 24 + wi * 5);
      c.stroke();
    }

    c.restore();
  });
}

// ============================================================================
// SCENE 1 — CHP1_HOOK (0.00 – 5.70s)
// Cue 1 (0.00-3.67): "Kediniz başını duvara bastırıp öylece duruyorsa beklemeyin."
// Cue 2 (3.67-5.70): "Bu masum bir hareket değildir."
// ============================================================================
function renderCHP1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 5.7);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);
  const isNotInnocent = t >= 3.67;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 225, floorY, 190, 170);
    drawWallFrameAsset(c, 105, 560, 160, 128, P.creamWarm, 'leaf');
    drawWallClockAsset(c, 505, 580, 50);
    drawPlantAsset(c, 128, floorY, 0.88);
    drawRugAsset(c, 480, floorY + 28, 390, 44);

    // Subtle serious clinical slate tint over room
    c.fillStyle = 'rgba(11, 47, 58, 0.06)';
    c.fillRect(0, 0, W, H);

    // Solid interior wall corner on the right side (full ceiling-to-floor x = 760..1120)
    const wallX = 760;
    drawInkCard(c, wallX, -100, 360, floorY + 100, 0, '#EAE0CC', P.ink, 5, 0);
    // Wall baseboard molding on side wall
    drawInkCard(c, wallX, floorY - 34, 360, 34, 2, '#D9CEB8', P.ink, 4, 0);
    // Subtle vertical corner edge shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.10)';
    c.fillRect(wallX, -100, 22, floorY + 100);

    // Cat standing/crouched completely motionless with forehead pressed squarely into wallX!
    drawHeadPressingCat(c, wallX - 2, floorY, 1.56, 1, t);

    // Clear anatomical callout pointer right above forehead contact point
    const contactPop = backOut(clamp(sceneP * 4.2 + 0.2));
    withSafeContext(c, (pc) => {
      pc.translate(wallX - 115, floorY - 355);
      pc.scale(contactPop, contactPop);
      drawInkCard(pc, -165, -42, 330, 84, 22, '#FEF2F2', '#DC2626', 4, 6);
      drawWarningTriangleIcon(pc, -124, 0, 22, P.gold, P.ink);
      pc.fillStyle = '#DC2626';
      mcText(pc, 'ALNI DUVARA DAYALI', 18, -10, style, 900, 22);
      pc.fillStyle = P.ink;
      mcText(pc, 'Hareketsiz & Tepkisiz', 18, 17, style, 700, 19);
    });
  });

  // Top serious headline card (visible from Frame 0!)
  const pop = backOut(clamp(sceneP * 4.0 + 0.25));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 330);
    c.scale(pop, pop);
    drawInkCard(c, -430, -84, 860, 168, 30, '#0B2F3A', '#DC2626', 5, 9);
    drawWarningTriangleIcon(c, -352, 0, 34, P.gold, P.ink);
    c.fillStyle = P.gold;
    mcText(c, 'BUNU YAPIYORSA BEKLEMEYİN!', 24, -34, style, 900, 29);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Başını Duvara Bastırma', 24, 24, style, 900, 44);
  });

  // At t >= 3.67s ("Bu masum bir hareket değildir."), pop crisp crimson warning bar!
  if (isNotInnocent) {
    const warnPop = backOut(clamp((t - 3.67) / 0.28));
    withSafeContext(ctx, (wc) => {
      wc.translate(W / 2, 476);
      wc.scale(warnPop, warnPop);
      drawInkCard(wc, -365, -40, 730, 80, 24, '#DC2626', P.ink, 4.5, 6);
      wc.fillStyle = '#FFFFFF';
      mcText(wc, '✗  MASUM BİR HAREKET DEĞİLDİR!', 0, 1, style, 900, 30);
    });
  }

  drawTopSceneTag(ctx, 'ACİL DAVRANIŞ UYARISI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — CHP2_NEURO_SIGN (5.70 – 10.65s)
// "Bu durum, sinir sistemini etkileyen ciddi bir sağlık sorununun işareti olabilir."
// ============================================================================
function renderCHP2NeuroSign(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 5.7) / (10.65 - 5.7));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawPlantAsset(c, 122, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 380, 44);

    // Central Clinical Neurology Diagram Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 505);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -255, 860, 510, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -395, -226, 790, 64, 18, '#0B2F3A', P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'SİNİR SİSTEMİ UYARI İŞARETİ', 0, -193, style, 900, 29);

      // Left schematic panel: Stylized feline brain & spinal neural pathway
      drawInkCard(mc, -395, -138, 435, 360, 24, '#08242E', P.teal, 4, 0);

      // Subtle feline cranial silhouette inside dark clinical monitor
      mc.save();
      mc.translate(-178, 42);
      mc.fillStyle = 'rgba(94, 234, 212, 0.14)';
      mc.strokeStyle = '#5EEAD4';
      mc.lineWidth = 4;
      mc.beginPath();
      // Cat profile silhouette (back -> ears -> forehead -> muzzle -> neck)
      mc.moveTo(-115, 118);
      mc.quadraticCurveTo(-112, 20, -68, -42);
      mc.lineTo(-78, -96);
      mc.lineTo(-36, -64);
      mc.lineTo(-10, -96);
      mc.lineTo(14, -56);
      mc.bezierCurveTo(64, -44, 88, -8, 86, 30);
      mc.lineTo(106, 48);
      mc.lineTo(94, 72);
      mc.lineTo(48, 82);
      mc.lineTo(38, 118);
      mc.closePath();
      mc.fill();
      mc.stroke();

      // Highlighted forebrain & spinal cord pathway inside head
      drawBrainIcon(mc, 8, -4, 0.92, t);
      // Spinal nerve trunk going down neck/back
      mc.strokeStyle = '#FCA5A5';
      mc.lineWidth = 7;
      mc.lineCap = 'round';
      mc.beginPath();
      mc.moveTo(-10, 26);
      mc.quadraticCurveTo(-52, 62, -74, 112);
      mc.stroke();

      // Animated neural warning rings around forebrain
      for (let i = 0; i < 2; i++) {
        const rp = (t * 0.9 + i * 0.5) % 1;
        mc.strokeStyle = '#EF4444';
        mc.globalAlpha = (1 - rp) * 0.85;
        mc.lineWidth = 3.5;
        mc.beginPath();
        mc.arc(8, -8, 36 + rp * 44, 0, Math.PI * 2);
        mc.stroke();
      }
      mc.globalAlpha = 1;
      mc.restore();

      // Right diagnostic summary bullets inside card
      drawInkCard(mc, 62, -138, 333, 166, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      drawWarningTriangleIcon(mc, 110, -82, 24, P.gold, P.ink);
      mc.fillStyle = '#DC2626';
      mc.textAlign = 'left';
      mc.font = fontStr(style, 900, 25);
      mc.fillText('ÖN BEYİN &', 148, -94);
      mc.fillText('SİNİR ETKİSİ', 148, -64);
      mc.fillStyle = P.ink;
      mc.font = fontStr(style, 700, 20);
      mc.fillText('Nörolojik kontrol gerekir', 88, -12);

      drawInkCard(mc, 62, 54, 333, 168, 22, '#FFFBEB', P.gold, 3.5, 4);
      mc.fillStyle = '#B45309';
      mcText(mc, 'CİDDİ SAĞLIK SORUNU', 228, 108, style, 900, 21.5);
      mc.fillStyle = P.ink;
      mcText(mc, 'Kendiliğinden geçmesini', 228, 152, style, 700, 20.5);
      mcText(mc, 'beklemek risklidir', 228, 182, style, 700, 20.5);
    });

    // Vet Not cat sitting quietly with worry/discomfort expression below clinical board
    renderContactShadow(c, W / 2, floorY + 10, 132, 22, 0.22);
    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'worry',
      gazeX: 0,
      gazeY: 0.1,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.34, 1, catPose);
  });

  if (t < 6.02) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 5.7) / 0.32), P.teal, 0.36);
  }
  drawTopSceneTag(ctx, 'KLİNİK BULGU', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 3 — CHP3_CAUSES (10.65 – 16.27s)
// "Zehirlenmeler, karaciğer yetmezliği ya da beyinle ilgili rahatsızlıklar buna yol açabilir."
// ============================================================================
function renderCHP3Causes(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 10.65) / (16.27 - 10.65));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1295;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawPlantAsset(c, 125, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 24, 380, 42);

    // Header banner
    drawInkCard(c, 105, 220, 870, 84, 24, '#DC2626', P.ink, 4.5, 7);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'OLASI TIBBİ NEDENLER', W / 2, 263, style, 900, 32);

    const causes = [
      {
        num: '1',
        title: 'ZEHİRLENMELER',
        sub: 'Toksik maddeler sinir sistemini etkileyebilir',
        showT: 10.85,
        accent: '#D97706',
        bg: '#FFFBEB',
      },
      {
        num: '2',
        title: 'KARACİĞER YETMEZLİĞİ',
        sub: 'Metabolik atıkların kanda birikmesi (ensefalopati)',
        showT: 12.15,
        accent: '#EA580C',
        bg: '#FFF7ED',
      },
      {
        num: '3',
        title: 'BEYİN RAHATSIZLIKLARI',
        sub: 'Travma, iltihap veya kitle kaynaklı basınç',
        showT: 13.85,
        accent: '#DC2626',
        bg: '#FEF2F2',
      },
    ];

    causes.forEach((item, idx) => {
      const active = t >= item.showT;
      const pop = active ? backOut(clamp((t - item.showT) / 0.28)) : 0.96;
      const cy = 408 + idx * 168;

      withSafeContext(c, (rc) => {
        rc.translate(W / 2, cy);
        rc.scale(pop, pop);
        drawInkCard(
          rc,
          -435,
          -68,
          870,
          136,
          26,
          active ? '#FFFFFF' : '#F8FAFC',
          active ? item.accent : '#CBD5E1',
          active ? 5 : 3.5,
          active ? 8 : 3
        );

        // Left square vector medical icon box
        drawInkCard(
          rc,
          -410,
          -48,
          112,
          96,
          20,
          active ? item.bg : '#F1F5F9',
          active ? item.accent : '#CBD5E1',
          3.5,
          0
        );
        if (idx === 0) drawToxinFlaskIcon(rc, -354, 0, 0.92);
        else if (idx === 1) drawLiverIcon(rc, -354, 0, 0.95);
        else drawBrainIcon(rc, -354, 0, 0.95, t);

        // Title + clinical subline aligned cleanly left
        rc.textAlign = 'left';
        rc.textBaseline = 'middle';
        rc.fillStyle = active ? item.accent : '#64748B';
        rc.font = fontStr(style, 900, 30);
        rc.fillText(`${item.num}. ${item.title}`, -270, -18);

        rc.fillStyle = active ? P.ink : '#94A3B8';
        rc.font = fontStr(style, 700, 20);
        rc.fillText(item.sub, -270, 22);
      });
    });

    // Bottom resting cat showing clinical discomfort
    renderContactShadow(c, W / 2, floorY + 12, 164, 24, 0.22);
    const catPose = evaluateCatMotion('lieDown', t, ['idleBreathing'], {
      expression: 'discomfort',
      gazeX: -0.2,
      gazeY: 0.05,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.28, -1, catPose);
  });

  if (t < 10.97) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 10.65) / 0.32), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'TIBBİ NEDENLER', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CHP4_VS_BUNTING (16.27 – 21.95s)
// "Normal bir baş sürtünmesinden farklı olarak, kedi alnını duvara dayar ve tepkisiz kalır."
// ============================================================================
function renderCHP4VsBunting(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 16.27) / (21.95 - 16.27));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const focusRight = t >= 18.6;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });

    // Top comparison header
    drawInkCard(c, 120, 214, 840, 74, 22, P.navy, P.ink, 4.5, 6);
    c.fillStyle = P.gold;
    mcText(c, 'NORMAL SÜRTÜNME  vs  BAŞ BASTIRMA', W / 2, 252, style, 900, 28);

    // LEFT PANEL: Normal Head Bunting (Active & Happy)
    const leftX = 56;
    const panelY = 316;
    const panelW = 466;
    const panelH = 824;
    drawInkCard(c, leftX, panelY, panelW, panelH, 30, '#FFFFFF', '#10B981', 5, 8);

    drawInkCard(c, leftX + 24, panelY + 24, panelW - 48, 66, 18, '#10B981', P.ink, 3.5, 0);
    drawCheckBadgeIcon(c, leftX + 64, panelY + 57, 18, '#047857');
    c.fillStyle = '#FFFFFF';
    mcText(c, 'NORMAL SÜRTÜNME', leftX + panelW / 2 + 16, panelY + 58, style, 900, 25);

    // Mini scene inside Left Panel
    const leftRoomTop = panelY + 114;
    const leftRoomH = 445;
    drawInkCard(c, leftX + 24, leftRoomTop, panelW - 48, leftRoomH, 22, '#ECFDF5', '#A7F3D0', 3, 0);
    withSafeContext(c, (lc) => {
      roundedRectPath(lc, leftX + 24, leftRoomTop, panelW - 48, leftRoomH, 22);
      lc.clip();
      const subFloor = leftRoomTop + leftRoomH - 42;
      lc.fillStyle = '#F3D6B3';
      lc.fillRect(leftX + 24, subFloor, panelW - 48, 50);
      lc.strokeStyle = P.ink;
      lc.lineWidth = 3;
      lc.beginPath();
      lc.moveTo(leftX + 24, subFloor);
      lc.lineTo(leftX + panelW - 24, subFloor);
      lc.stroke();

      // Cozy scratching post on left of panel for cat to rub against
      drawScratchingPostAsset(lc, leftX + 148, subFloor, 0.72);

      // Happy Vet Not cat gently rubbing/bunting right next to the post!
      const rubOsc = Math.sin(t * 4.2) * 8;
      const happyCat = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: -0.75,
        gazeY: -0.2,
      });
      drawAnimatedVetNotCat(lc, leftX + 252 + rubOsc, subFloor, 0.96, -1, happyCat);

      // Active motion arcs showing lively cheek rubbing
      lc.strokeStyle = '#10B981';
      lc.lineWidth = 4;
      lc.lineCap = 'round';
      for (let a = 0; a < 2; a++) {
        lc.beginPath();
        lc.arc(leftX + 198, subFloor - 142, 24 + a * 15, Math.PI * 0.75, Math.PI * 1.25);
        lc.stroke();
      }
    });

    // Left bullet summary
    drawInkCard(c, leftX + 24, panelY + 584, panelW - 48, 212, 22, '#ECFDF5', '#10B981', 3.5, 0);
    c.fillStyle = '#047857';
    mcText(c, '✓  AKTİF & CANLI', leftX + panelW / 2, panelY + 628, style, 900, 27);
    c.fillStyle = P.ink;
    mcText(c, '• Kısa sürer, yanak sürter', leftX + panelW / 2, panelY + 686, style, 700, 22);
    mcText(c, '• Ses ve ilgiye tepki verir', leftX + panelW / 2, panelY + 732, style, 700, 22);

    // RIGHT PANEL: Abnormal Head Pressing (Motionless & Unresponsive)
    const rightX = 558;
    const rScale = focusRight ? 1.0 + Math.sin(clamp((t - 18.6) / 0.3) * Math.PI) * 0.025 : 1.0;
    withSafeContext(c, (rc) => {
      rc.translate(rightX + panelW / 2, panelY + panelH / 2);
      rc.scale(rScale, rScale);
      rc.translate(-(rightX + panelW / 2), -(panelY + panelH / 2));

      drawInkCard(rc, rightX, panelY, panelW, panelH, 30, '#FFFFFF', '#DC2626', focusRight ? 6 : 5, 8);
      drawInkCard(rc, rightX + 24, panelY + 24, panelW - 48, 66, 18, '#DC2626', P.ink, 3.5, 0);
      drawWarningTriangleIcon(rc, rightX + 64, panelY + 57, 19, P.gold, P.ink);
      rc.fillStyle = '#FFFFFF';
      mcText(rc, 'BAŞ BASTIRMA (ACİL)', rightX + panelW / 2 + 16, panelY + 58, style, 900, 24);

      const rRoomTop = panelY + 114;
      const rRoomH = 445;
      drawInkCard(rc, rightX + 24, rRoomTop, panelW - 48, rRoomH, 22, '#FEF2F2', '#FCA5A5', 3, 0);
      withSafeContext(rc, (ic) => {
        roundedRectPath(ic, rightX + 24, rRoomTop, panelW - 48, rRoomH, 22);
        ic.clip();
        const subFloor = rRoomTop + rRoomH - 42;
        ic.fillStyle = '#F3D6B3';
        ic.fillRect(rightX + 24, subFloor, panelW - 48, 50);
        ic.strokeStyle = P.ink;
        ic.lineWidth = 3;
        ic.beginPath();
        ic.moveTo(rightX + 24, subFloor);
        ic.lineTo(rightX + panelW - 24, subFloor);
        ic.stroke();

        // Solid inner wall inside right panel at x = rightX + panelW - 102
        const miniWallX = rightX + panelW - 102;
        drawInkCard(ic, miniWallX, rRoomTop - 10, 90, rRoomH - 30, 0, '#E6DCC8', P.ink, 4, 0);

        // Motionless head-pressing cat inside right panel
        drawHeadPressingCat(ic, miniWallX - 2, subFloor, 1.06, 1, t);
      });

      // Right bullet summary
      drawInkCard(rc, rightX + 24, panelY + 584, panelW - 48, 212, 22, '#FEF2F2', '#DC2626', 3.5, 0);
      rc.fillStyle = '#DC2626';
      mcText(rc, '✗  TEPKİSİZ & SABİT', rightX + panelW / 2, panelY + 628, style, 900, 27);
      rc.fillStyle = P.ink;
      mcText(rc, '• Alnını duvara dayar', rightX + panelW / 2, panelY + 686, style, 700, 22);
      mcText(rc, '• Çağrıya tepki vermez', rightX + panelW / 2, panelY + 732, style, 700, 22);
    });
  });

  if (t < 16.59) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 16.27) / 0.32), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'AYIRICI BELİRTİ', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 5 — CHP5_URGENT_VET (21.95 – 26.82775s)
// "Kedinizde bu davranışı görürseniz hiç vakit kaybetmeden veteriner hekime başvurun."
// ============================================================================
function renderCHP5UrgentVet(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 26.82775 - 21.95;
  const sceneP = clamp((t - 21.95) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Urgent Veterinary Assessment Card
    const pop = backOut(clamp(sceneP / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 456);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -124, 860, 248, 30, P.white, '#DC2626', 5.5, 9);

      // Red medical cross badge
      cc.fillStyle = P.red;
      cc.strokeStyle = P.ink;
      cc.lineWidth = 4;
      roundedRectPath(cc, -386, -54, 108, 108, 24);
      cc.fill();
      cc.stroke();
      cc.fillStyle = P.white;
      cc.fillRect(-358, -12, 52, 24);
      cc.fillRect(-344, -26, 24, 52);

      cc.textAlign = 'left';
      cc.textBaseline = 'middle';
      cc.fillStyle = P.red;
      cc.font = fontStr(style, 900, 28);
      cc.fillText('ACİL VETERİNER DEĞERLENDİRMESİ', -246, -50);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 24);
      cc.fillText('• Başını duvara / sert yüzeye bastırma', -246, -4);
      cc.fillText('• Hareketsizlik ve uyaranlara tepkisizlik', -246, 34);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 23);
      cc.fillText('Hiç vakit kaybetmeden kliniğe başvurun.', -246, 76);
    });

    renderScientificGraphic(
      c,
      {
        type: 'warningPulse',
        startTime: 0,
        endTime: 10,
        x: 208,
        y: 456,
        scale: 0.95,
        color: '#DC2626',
        opacity: 0.45,
      },
      t
    );

    renderContactShadow(c, 395, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 395, floorY, 1.48, t);

    renderContactShadow(c, 685, floorY + 10, 118, 18, 0.22);
    const catPose = evaluateCatMotion('sit', t, ['blink'], {
      expression: 'worry',
      gazeX: -0.35,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 685, floorY + 4, 1.32, -1, catPose);

    // Clean clinical footer strip safely below subtitles (y = 1656)
    drawInkCard(c, 74, 1656, 932, 74, 16, P.cream, P.ink, 3, 0);
    c.fillStyle = P.ink;
    mcText(
      c,
      'Genel bilgilendirme amaçlıdır; acil belirtilerde gecikmeden veteriner kliniğine gidin.',
      W * 0.5,
      1694,
      style,
      700,
      21
    );

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  if (t < 22.29) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 21.95) / 0.34), '#FEF2F2', 0.4);
  }
  drawTopSceneTag(ctx, 'VAKİT KAYBETMEYİN', '#DC2626', '#FFFFFF', style);
}

export function renderCatHeadPressingScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatHeadPressingSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CHP1_HOOK':
      renderCHP1Hook(ctx, progress, t, style);
      break;
    case 'CHP2_NEURO_SIGN':
      renderCHP2NeuroSign(ctx, progress, t, style);
      break;
    case 'CHP3_CAUSES':
      renderCHP3Causes(ctx, progress, t, style);
      break;
    case 'CHP4_VS_BUNTING':
      renderCHP4VsBunting(ctx, progress, t, style);
      break;
    case 'CHP5_URGENT_VET':
      renderCHP5UrgentVet(ctx, progress, t, style);
      break;
  }
}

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
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import type { CatKnowsArrivalSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards and rugs have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_KNOWS_ARRIVAL_SCENE_SET = new Set<string>([
  'CKA1_HOOK',
  'CKA2_SECRET',
  'CKA3_HEARING',
  'CKA4_ROUTINE',
  'CKA5_THREE_SOUNDS',
  'CKA6_NOT_COINCIDENCE',
  'CKA7_COMMENT_CTA',
  'CKA8_FOLLOW_SHARE',
]);

export function isCatKnowsArrivalScene(sceneId: SceneId): sceneId is CatKnowsArrivalSceneId {
  return CAT_KNOWS_ARRIVAL_SCENE_SET.has(sceneId);
}

export const CAT_KNOWS_ARRIVAL_BOTTOM_CALLOUTS: Partial<
  Record<
    CatKnowsArrivalSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CKA1_HOOK: {
    line1: 'Kapı açılmadan',
    highlight: 'geldiğinizi nasıl anlıyor?',
    variant: 'info',
  },
  CKA2_SECRET: {
    line1: 'Altıncı his değil',
    highlight: 'çok hassas duyular.',
    variant: 'info',
  },
  CKA3_HEARING: {
    line1: 'Kedilerin işitme duyusu',
    highlight: 'insanlardan çok hassastır.',
    variant: 'safe',
  },
  CKA4_ROUTINE: {
    line1: 'Günlük rutininizi ve',
    highlight: 'dönüş saatini öğrenir.',
    variant: 'safe',
  },
  CKA5_THREE_SOUNDS: {
    line1: 'Asansör, anahtar ve',
    highlight: 'ayak seslerinizi tanır.',
    variant: 'info',
  },
  CKA6_NOT_COINCIDENCE: {
    line1: 'Kapıda karşılaması',
    highlight: 'tesadüf değil!',
    variant: 'safe',
  },
  CKA7_COMMENT_CTA: {
    line1: 'Sizin kediniz de',
    highlight: 'kapıda bekliyor mu?',
    variant: 'info',
  },
  CKA8_FOLLOW_SHARE: {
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

function drawHomeBackdrop(ctx: CanvasRenderingContext2D, floorY: number, showDoor = false, doorOpen = 0): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  drawRugAsset(ctx, SAFE_CX, floorY + 95, 360, 74);
  drawWindowAsset(ctx, 120, 580, 200, 240, { arched: true, castBeam: false });
  if (showDoor) {
    drawFrontDoorProp(ctx, 790, floorY + 4, doorOpen);
  } else {
    drawCabinetAsset(ctx, 845, floorY, 0.86);
    drawPlantAsset(ctx, 882, floorY, 0.82);
  }
  renderSoftDirectionalLight(ctx, 260, 340, 760);
}

function drawFrontDoorProp(ctx: CanvasRenderingContext2D, centerX: number, floorY: number, openRatio = 0): void {
  const dw = 236;
  const dh = 490;
  const x = centerX - dw / 2;
  const y = floorY - dh;

  withSafeContext(ctx, (c) => {
    // Frame shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    roundedRectPath(c, x - 14 + 6, y - 14 + 6, dw + 28, dh + 14, 14);
    c.fill();

    // Outer door trim
    c.fillStyle = '#E2E8F0';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    roundedRectPath(c, x - 14, y - 14, dw + 28, dh + 14, 14);
    c.fill();
    c.stroke();

    // Inside doorway glow (when slightly open)
    c.fillStyle = openRatio > 0 ? '#FEF3C7' : '#CBD5E1';
    roundedRectPath(c, x, y, dw, dh, 8);
    c.fill();
    c.stroke();

    // Door leaf swinging slightly inward/sideways
    const leafW = Math.max(92, dw * (1 - openRatio * 0.56));
    c.fillStyle = '#D97706';
    roundedRectPath(c, x + (dw - leafW), y, leafW, dh, 6);
    c.fill();
    c.stroke();

    // Decorative wood inset panels
    if (leafW > 130) {
      c.fillStyle = '#B45309';
      roundedRectPath(c, x + (dw - leafW) + 26, y + 40, leafW - 52, 168, 10);
      c.fill();
      c.stroke();
      roundedRectPath(c, x + (dw - leafW) + 26, y + 244, leafW - 52, 186, 10);
      c.fill();
      c.stroke();
    }

    // Gold door handle
    c.fillStyle = P.gold;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(x + (dw - leafW) + 28, y + 262, 12, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Welcome mat
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    roundedRectPath(c, x - 6, floorY + 2, dw + 12, 22, 8);
    c.fill();
    c.stroke();
  });
}

function drawSoundWaves(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  direction: -1 | 1,
  t: number,
  color: string = P.teal
): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const phase = (t * 2.2 + i * 0.33) % 1;
      const r = 34 + phase * 115;
      c.globalAlpha = (1 - phase) * 0.85;
      c.lineWidth = 6.5 - phase * 2;
      c.beginPath();
      if (direction === -1) {
        c.arc(originX, originY, r, Math.PI * 0.68, Math.PI * 1.32);
      } else {
        c.arc(originX, originY, r, -Math.PI * 0.32, Math.PI * 0.32);
      }
      c.stroke();
    }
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

function drawHeartBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#ECFDF5';
    c.strokeStyle = '#059669';
    c.lineWidth = 4;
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

function drawElevatorMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#E0F2FE';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    roundedRectPath(c, cx - 20, cy - 20, 40, 40, 6);
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(cx, cy - 20);
    c.lineTo(cx, cy + 20);
    c.stroke();

    // Up/down arrows
    c.fillStyle = P.teal;
    c.beginPath();
    c.moveTo(cx - 10, cy - 8);
    c.lineTo(cx - 4, cy + 2);
    c.lineTo(cx - 16, cy + 2);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(cx + 10, cy + 8);
    c.lineTo(cx + 4, cy - 2);
    c.lineTo(cx + 16, cy - 2);
    c.closePath();
    c.fill();
  });
}

function drawKeyMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(-0.45);
    c.fillStyle = P.gold;
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(-10, 0, 10, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-10, 0, 4, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = P.gold;
    c.fillRect(0, -3.5, 22, 7);
    c.strokeRect(0, -3.5, 22, 7);
    c.fillRect(14, 3.5, 4.5, 6);
    c.fillRect(7, 3.5, 4, 5);
  });
}

function drawFootstepMiniIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(cx - 8, cy + 4, 7.5, 11.5, -0.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.beginPath();
    c.ellipse(cx + 8, cy - 5, 7.5, 11.5, 0.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

function drawHearingBarsGraphic(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number): void {
  withSafeContext(ctx, (c) => {
    // Human row
    c.fillStyle = '#F1F5F9';
    c.strokeStyle = '#64748B';
    c.lineWidth = 3;
    roundedRectPath(c, cx - 375, cy - 72, 750, 62, 14);
    c.fill();
    c.stroke();
    c.fillStyle = P.ink;
    c.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('İnsan', cx - 344, cy - 40);
    for (let i = 0; i < 6; i++) {
      const h = 10 + Math.abs(Math.sin(t * 3 + i * 0.7)) * 12;
      c.fillStyle = '#64748B';
      roundedRectPath(c, cx - 100 + i * 56, cy - 41 - h / 2, 22, h, 6);
      c.fill();
    }

    // Cat row (stronger, wider range waves)
    c.fillStyle = '#ECFDF5';
    c.strokeStyle = '#059669';
    c.lineWidth = 3.5;
    roundedRectPath(c, cx - 375, cy + 8, 750, 74, 14);
    c.fill();
    c.stroke();
    c.fillStyle = '#065F46';
    c.font = 'bold 28px "Segoe UI", Arial, sans-serif';
    c.fillText('Kedi', cx - 344, cy + 45);
    for (let i = 0; i < 10; i++) {
      const h = 16 + Math.abs(Math.sin(t * 5 + i * 0.6)) * 34;
      c.fillStyle = i >= 6 ? '#F59E0B' : '#059669';
      roundedRectPath(c, cx - 100 + i * 44, cy + 45 - h / 2, 22, h, 6);
      c.fill();
    }
  });
}

// ============================================================================
// SCENE 1 — CKA1_HOOK (0.00 – 3.72s)
// "Kediniz daha kapıyı açmadan eve geldiğinizi nasıl anlıyor?"
// ============================================================================
function renderCKA1Hook(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings): void {
  const sceneP = clamp(t / 3.72);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, true, 0);
    drawSoundWaves(c, 690, floorY - 220, -1, t, '#F59E0B');

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'alert',
      gazeX: 0.8,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 435, floorY + 14, 2.02, 1, catPose);

    const pop = backOut(clamp(progress / 0.22));
    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FFFBEB', P.teal, 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, P.teal, P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'KAPI AÇILMADAN NASIL?', 0, -66, 740, style, 900, 44, 30);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Geldiğinizi Nasıl Anlıyor?', 0, 14, 760, style, 900, 46, 30);
      hc.fillStyle = '#0F766E';
      fittedText(hc, 'Sizin adım sesinizi duyuyor mu?', 0, 74, 760, style, 800, 32, 24);
    });
  });
}

// ============================================================================
// SCENE 2 — CKA2_SECRET (3.72 – 6.99s)
// "Bunun sırrı sandığınızdan çok daha ilginç."
// ============================================================================
function renderCKA2Secret(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 3.72;
  const sceneP = clamp(localT / 3.27);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, false);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX: 0.45,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(c, 420, floorY + 14, 1.98, 1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 780, floorY + 8, 1.82, -1, ownerPose);

    const enterP = backOut(clamp(localT / 0.24));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 356);
      cc.scale(enterP, enterP);

      drawInkCard(cc, -432, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawRedCrossMark(cc, -226, -62, 30, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'ALTINCI HİS DEĞİL', -226, 24, 372, style, 900, 31, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Telepati sanmayın', -226, 76, 372, style, 700, 26, 20);

      drawInkCard(cc, 20, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, 226, -62, 32, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'HASSAS DUYULAR', 226, 24, 372, style, 900, 31, 22);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Bilimsel sebebi var', 226, 76, 372, style, 700, 26, 20);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 3 — CKA3_HEARING (6.99 – 10.86s)
// "Kedilerin işitme duyusu insanlardan çok daha hassastır."
// ============================================================================
function renderCKA3Hearing(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 6.99;
  const sceneP = clamp(localT / 3.87);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, false);
    drawSoundWaves(c, 325, floorY - 260, 1, t, '#059669');

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch'], {
      expression: 'alert',
      gazeX: -0.45,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, SAFE_CX, floorY + 14, 2.04, -1, catPose);

    const enterP = backOut(clamp(localT / 0.24));
    withSafeContext(c, (wc) => {
      wc.translate(SAFE_CX, 360);
      wc.scale(enterP, enterP);
      drawInkCard(wc, -424, -158, 848, 316, 28, '#FFFFFF', '#059669', 5.5, 10);
      drawInkCard(wc, -394, -136, 788, 62, 14, '#059669', P.ink, 3.5, 0);
      wc.fillStyle = '#FFFFFF';
      fittedText(wc, 'HASSAS İŞİTME DUYUSU', 0, -105, 740, style, 900, 38, 28);
      drawHearingBarsGraphic(wc, 0, 28, t);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 4 — CKA4_ROUTINE (10.86 – 15.14s)
// "Üstelik günlük rutininizi ve eve dönüş saatlerinizi de öğrenebilirler."
// ============================================================================
function renderCKA4Routine(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 10.86;
  const sceneP = clamp(localT / 4.28);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, true, 0);
    drawWallClockAsset(c, 540, 690, 68);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0.65,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 455, floorY + 14, 2.02, 1, catPose);

    const enterP = backOut(clamp(localT / 0.24));
    withSafeContext(c, (rc) => {
      rc.translate(SAFE_CX, 348);
      rc.scale(enterP, enterP);
      drawInkCard(rc, -424, -138, 848, 276, 28, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(rc, -394, -116, 788, 64, 15, P.navy, P.ink, 3.5, 0);
      rc.fillStyle = P.gold;
      fittedText(rc, 'GÜNLÜK RUTİN HAFIZASI', 0, -84, 740, style, 900, 38, 28);

      rc.fillStyle = P.ink;
      fittedText(rc, 'Eve dönüş saatlerinizi öğrenirler', 0, 14, 760, style, 900, 40, 28);
      rc.fillStyle = '#0F766E';
      fittedText(rc, 'Zamanı geldiğinde kapıda beklerler', 0, 76, 760, style, 800, 30, 22);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 5 — CKA5_THREE_SOUNDS (15.14 – 23.76s)
// "Asansörün sesini, anahtarınızın şıngırtısını ve hatta ayak seslerinizi tanıyarak siz kapıyı açmadan sizi beklemeye başlayabilirler."
// ============================================================================
function renderCKA5ThreeSounds(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 15.14;
  const sceneP = clamp(localT / 8.62);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.025 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, true, 0);
    drawSoundWaves(c, 690, floorY - 220, -1, t, localT >= 5.46 ? '#059669' : '#F59E0B');

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'alert',
      gazeX: 0.85,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 435, floorY + 14, 2.02, 1, catPose);

    const enterP = backOut(clamp(localT / 0.22));
    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 369);
      sc.scale(enterP, enterP);
      // y = 369 ± 177 => 192..546, clears arched window top at 580!
      drawInkCard(sc, -432, -177, 864, 354, 28, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(sc, -402, -157, 804, 58, 14, P.teal, P.ink, 3.5, 0);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'TANIDIK 3 SES İŞARETİ', 0, -128, 740, style, 900, 36, 26);

      const rows: Array<{
        y: number;
        active: boolean;
        bg: string;
        label: string;
        drawIcon: (rc: CanvasRenderingContext2D) => void;
      }> = [
        {
          y: -60,
          active: localT >= 0.0,
          bg: '#E0F2FE',
          label: 'Asansörün sesi',
          drawIcon: (rc) => drawElevatorMiniIcon(rc, -318, -60),
        },
        {
          y: 2,
          active: localT >= 1.43,
          bg: '#FEF3C7',
          label: 'Anahtarınızın şıngırtısı',
          drawIcon: (rc) => drawKeyMiniIcon(rc, -318, 2),
        },
        {
          y: 64,
          active: localT >= 3.19,
          bg: '#ECFDF5',
          label: 'Ayak sesleriniz',
          drawIcon: (rc) => drawFootstepMiniIcon(rc, -318, 64),
        },
      ];

      for (const r of rows) {
        sc.save();
        sc.globalAlpha = r.active ? 1 : 0.35;
        drawInkCard(sc, -384, r.y - 26, 768, 52, 13, r.bg, P.teal, 3, 0);
        r.drawIcon(sc);
        sc.fillStyle = P.ink;
        fittedText(sc, r.label, 24, r.y + 1, 610, style, 800, 30, 22);
        sc.restore();
      }

      if (localT >= 5.46) {
        drawInkCard(sc, -340, 110, 680, 44, 12, '#059669', P.ink, 2.8, 0);
        sc.fillStyle = '#FFFFFF';
        fittedText(sc, 'Siz açmadan kapıda bekler!', 0, 132, 640, style, 900, 25, 20);
      }
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.2);
  }
}

// ============================================================================
// SCENE 6 — CKA6_NOT_COINCIDENCE (23.76 – 27.46s)
// "Yani kedinizin sizi kapıda karşılaması tesadüf değil."
// ============================================================================
function renderCKA6NotCoincidence(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 23.76;
  const sceneP = clamp(localT / 3.7);
  const cam = evaluateCamera({ type: 'pullOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, true, 0.85);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'happiness',
      gazeX: 0.55,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 420, floorY + 14, 2.0, 1, catPose);

    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 780, floorY + 8, 1.82, -1, ownerPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (ac) => {
      ac.translate(SAFE_CX, 316);
      ac.scale(pop, pop);
      drawInkCard(ac, -424, -124, 848, 248, 28, '#FFFFFF', '#059669', 5.5, 10);
      drawHeartBadge(ac, 0, -60, 40);
      ac.fillStyle = '#065F46';
      fittedText(ac, 'TESADÜF DEĞİL!', 0, 20, 760, style, 900, 46, 32);
      ac.fillStyle = P.ink;
      fittedText(ac, 'Hassas işitme + güçlü rutin hafızası', 0, 78, 760, style, 800, 32, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.22);
  }
}

// ============================================================================
// SCENE 7 — CKA7_COMMENT_CTA (27.46 – 32.27s)
// "Peki sizin kediniz de eve geldiğinizde kapıda bekliyor mu? Yorumlara yazın."
// ============================================================================
function renderCKA7CommentCta(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 27.46;
  const sceneP = clamp(localT / 4.81);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, false);

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: 0.25,
      gazeY: -0.25,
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
      fittedText(qc, 'SİZİN KEDİNİZ BEKLİYOR MU?', 0, -87, 740, style, 900, 38, 28);

      drawInkCard(qc, -388, -30, 376, 86, 18, '#ECFDF5', '#059669', 3.5, 3);
      qc.fillStyle = '#065F46';
      fittedText(qc, 'A) Evet, kapıda', -200, 13, 340, style, 800, 30, 22);

      drawInkCard(qc, 12, -30, 376, 86, 18, '#FEF3C7', '#D97706', 3.5, 3);
      qc.fillStyle = P.ink;
      fittedText(qc, 'B) Bazen / Hayır', 200, 13, 340, style, 800, 30, 22);

      const pulse = localT >= 3.4 ? 1 + Math.sin(localT * 10) * 0.035 : 1;
      qc.save();
      qc.translate(0, 102);
      qc.scale(pulse, pulse);
      drawInkCard(qc, -250, -34, 500, 68, 20, P.navy, P.ink, 3.5, 4);
      qc.fillStyle = P.gold;
      fittedText(qc, 'YORUMLARA YAZIN!', 0, 1, 460, style, 900, 32, 24);
      qc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.2);
  }
}

// ============================================================================
// SCENE 8 — CKA8_FOLLOW_SHARE (32.27 – 39.31s)
// "Kedilerin şaşırtıcı dünyasını keşfetmek için Vet Not'u takip edin ve bu videoyu kedi seven arkadaşlarınıza gönderin."
// ============================================================================
function renderCKA8FollowShare(ctx: CanvasRenderingContext2D, _progress: number, t: number, style: TextStyleSettings): void {
  const localT = t - 32.27;
  const sceneP = clamp(localT / 7.04);
  const cam = evaluateCamera({ type: 'pullOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawHomeBackdrop(c, floorY, false);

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
      fittedText(sc, 'VET NOT · KEDİ DÜNYASI', 0, -116, 760, style, 900, 38, 28);

      drawInkCard(sc, -402, -64, 804, 120, 20, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, "Vet Not'u takip edin!", 0, -22, 740, style, 900, 42, 30);
      sc.fillStyle = '#0F766E';
      fittedText(sc, 'Kedi seven arkadaşlarınıza gönderin', 0, 28, 740, style, 800, 28, 22);

      const subPulse = 1 + Math.sin(localT * 6) * 0.025;
      sc.save();
      sc.translate(0, 114);
      sc.scale(subPulse, subPulse);
      drawInkCard(sc, -224, -36, 448, 72, 20, '#DC2626', P.ink, 4, 5);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'TAKİP ET', 0, 1, 410, style, 900, 38, 30);
      sc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
}

export function renderCatKnowsArrivalScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatKnowsArrivalSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CKA1_HOOK':
      renderCKA1Hook(ctx, progress, t, style);
      break;
    case 'CKA2_SECRET':
      renderCKA2Secret(ctx, progress, t, style);
      break;
    case 'CKA3_HEARING':
      renderCKA3Hearing(ctx, progress, t, style);
      break;
    case 'CKA4_ROUTINE':
      renderCKA4Routine(ctx, progress, t, style);
      break;
    case 'CKA5_THREE_SOUNDS':
      renderCKA5ThreeSounds(ctx, progress, t, style);
      break;
    case 'CKA6_NOT_COINCIDENCE':
      renderCKA6NotCoincidence(ctx, progress, t, style);
      break;
    case 'CKA7_COMMENT_CTA':
      renderCKA7CommentCta(ctx, progress, t, style);
      break;
    case 'CKA8_FOLLOW_SHARE':
      renderCKA8FollowShare(ctx, progress, t, style);
      break;
  }
}

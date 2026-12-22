import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawDoorwayAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawScratchingPostAsset,
} from './environmentAssets';
import { applyTurkishTextCase, formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import type { CatDoorDashSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;
/** Exact horizontal frame center (540 px) so all info cards have equal left/right margins */
const SAFE_CX = W / 2;

const CAT_DOOR_DASH_SCENE_SET = new Set<string>([
  'CDD1_HOOK',
  'CDD2_DONT_CHASE',
  'CDD3_METHOD1_TREAT',
  'CDD4_METHOD2_PLAY',
  'CDD5_METHOD3_BARRIER',
  'CDD6_CLINICAL_WARNING',
  'CDD7_COMMENT_CTA',
  'CDD8_SERIES_BRIDGE',
]);

export function isCatDoorDashScene(sceneId: SceneId): sceneId is CatDoorDashSceneId {
  return CAT_DOOR_DASH_SCENE_SET.has(sceneId);
}

export const CAT_DOOR_DASH_BOTTOM_CALLOUTS: Partial<
  Record<
    CatDoorDashSceneId,
    { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
  >
> = {
  CDD1_HOOK: {
    line1: 'Kapıyı açtığınız anda',
    highlight: 'dışarı mı fırlıyor?',
    variant: 'warning',
  },
  CDD2_DONT_CHASE: {
    line1: 'Peşinden koşmak yerine',
    highlight: 'kontrol altına alın.',
    variant: 'info',
  },
  CDD3_METHOD1_TREAT: {
    line1: '1. Yöntem: Kapıdan uzağa',
    highlight: 'ödül maması atın.',
    variant: 'safe',
  },
  CDD4_METHOD2_PLAY: {
    line1: '2. Yöntem: Çıkmadan önce',
    highlight: 'kısa oyunla enerjisini atın.',
    variant: 'safe',
  },
  CDD5_METHOD3_BARRIER: {
    line1: '3. Yöntem: Kapı bariyeri ve',
    highlight: 'güncel mikroçip kaydı.',
    variant: 'safe',
  },
  CDD6_CLINICAL_WARNING: {
    line1: 'Ani huzursuzluk veya',
    highlight: 'ısrarlı kaçışta veteriner!',
    variant: 'warning',
  },
  CDD7_COMMENT_CTA: {
    line1: 'Sizin kediniz kapıda',
    highlight: 'fırsat mı kolluyor?',
    variant: 'info',
  },
  CDD8_SERIES_BRIDGE: {
    line1: 'Güvenli ev rutini:',
    highlight: 'Yeni bölümde görüşmek üzere!',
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

function fittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: TextStyleSettings,
  weight: number,
  basePx: number,
  minPx = 26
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

function drawEntrywayBackdrop(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  style: TextStyleSettings,
  doorOpenRatio: number,
  showSafeSign = false
): void {
  drawRoomBackdropAsset(ctx, W, H, 'wood', { floorY, wainscoting: true });
  drawRugAsset(ctx, SAFE_CX, floorY + 95, 360, 74);
  drawCabinetAsset(ctx, 845, floorY, 0.88);
  drawPlantAsset(ctx, 880, floorY, 0.82);

  // Front doorway on left-center wall
  drawDoorwayAsset(ctx, 132, floorY - 560, 275, 560, doorOpenRatio, fontStr(style, 800, 22), {
    label: showSafeSign ? 'DIŞ KAPI' : 'GİRİŞ',
    doorColor: '#296A6D',
  });

  renderSoftDirectionalLight(ctx, 260, 320, 760);
}

function drawSpeedMotionLines(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  count: number,
  color = '#F59E0B'
): void {
  withSafeContext(ctx, (c) => {
    c.strokeStyle = color;
    c.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ly = y + (i - (count - 1) / 2) * 26;
      const len = 54 + (i % 2) * 28;
      c.lineWidth = 6 - (i % 2) * 1.5;
      c.beginPath();
      c.moveTo(x, ly);
      c.lineTo(x + len, ly);
      c.stroke();
    }
  });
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

function drawTreatBiscuit(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  rot = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(rot);
    c.scale(scale, scale);

    // Fish-shaped cat treat
    c.fillStyle = '#F59E0B';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(-4, 0, 22, 13, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.beginPath();
    c.moveTo(15, 0);
    c.lineTo(30, -11);
    c.lineTo(28, 11);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(-14, -3, 2.5, 0, Math.PI * 2);
    c.fill();
  });
}

function drawTargetMatVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  rx = 112,
  ry = 28
): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.beginPath();
    c.ellipse(cx + 4, groundY + 4, rx * 1.02, ry * 1.04, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#FEF3C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(cx, groundY, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = '#F59E0B';
    c.beginPath();
    c.ellipse(cx, groundY, rx * 0.65, ry * 0.62, 0, 0, Math.PI * 2);
    c.fill();
  });
}

function drawFeatherWandToy(
  ctx: CanvasRenderingContext2D,
  handleX: number,
  handleY: number,
  tipX: number,
  tipY: number,
  featherX: number,
  featherY: number,
  t: number
): void {
  withSafeContext(ctx, (c) => {
    // Rod
    c.strokeStyle = P.ink;
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(handleX, handleY);
    c.lineTo(tipX, tipY);
    c.stroke();

    c.strokeStyle = '#0F766E';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(handleX, handleY);
    c.lineTo(tipX, tipY);
    c.stroke();

    // String
    const ctrlX = (tipX + featherX) * 0.5 + Math.sin(t * 7) * 14;
    const ctrlY = (tipY + featherY) * 0.5 + 24;
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(tipX, tipY);
    c.quadraticCurveTo(ctrlX, ctrlY, featherX, featherY);
    c.stroke();

    // Colorful feathers
    const colors = ['#F59E0B', '#EF4444', '#14B8A6'];
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(featherX, featherY);
      c.rotate(-0.45 + i * 0.35 + Math.sin(t * 9 + i) * 0.14);
      c.fillStyle = colors[i];
      c.strokeStyle = P.ink;
      c.lineWidth = 2.8;
      c.beginPath();
      c.ellipse(0, 22, 10, 24, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
  });
}

function drawDoorBarrierGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w: number,
  h: number
): void {
  withSafeContext(ctx, (c) => {
    const topY = groundY - h;
    // Outer frame posts
    drawInkCard(c, x, topY, 22, h, 8, '#0F766E', P.ink, 4, 4);
    drawInkCard(c, x + w - 22, topY, 22, h, 8, '#0F766E', P.ink, 4, 4);

    // Top & bottom horizontal rails
    drawInkCard(c, x + 8, topY + 12, w - 16, 22, 8, '#F8FAFC', P.ink, 4, 3);
    drawInkCard(c, x + 8, groundY - 34, w - 16, 22, 8, '#F8FAFC', P.ink, 4, 3);

    // Vertical bars
    const barCount = 6;
    for (let i = 1; i <= barCount; i++) {
      const bx = x + 22 + ((w - 44) * i) / (barCount + 1);
      c.fillStyle = '#E2E8F0';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      roundedRectPath(c, bx - 6, topY + 26, 12, h - 52, 5);
      c.fill();
      c.stroke();
    }

    // Center shield lock emblem
    drawInkCard(c, x + w / 2 - 36, topY + h * 0.42 - 36, 72, 72, 18, '#ECFDF5', '#059669', 4, 4);
    drawGreenCheckMark(c, x + w / 2, topY + h * 0.42, 18, '#059669');
  });
}

function drawMicrochipCardVector(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pulse: number,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(pulse, pulse);

    drawInkCard(c, -196, -108, 392, 216, 26, '#FFFFFF', '#0F766E', 4.5, 8);
    drawInkCard(c, -176, -90, 352, 52, 14, '#0F766E', P.ink, 3, 0);
    c.fillStyle = '#FFF8E6';
    fittedText(c, 'MİKROÇİP KAYDI', 0, -64, 320, style, 900, 24, 18);

    // Microchip capsule & contact pins (strictly left zone -168..-52)
    drawInkCard(c, -168, -18, 76, 66, 14, '#FEF3C7', P.ink, 3.5, 0);
    c.strokeStyle = '#D97706';
    c.lineWidth = 3;
    c.strokeRect(-150, -2, 40, 34);
    c.beginPath();
    c.moveTo(-150, 15);
    c.lineTo(-110, 15);
    c.moveTo(-130, -2);
    c.lineTo(-130, 32);
    c.stroke();

    // Signal arcs (stay <= -52 so they never touch right-side status text)
    c.strokeStyle = '#059669';
    c.lineWidth = 3.8;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(-84, 15, 13 + i * 9, -0.65, 0.65);
      c.stroke();
    }

    // Updated info rows (cleanly centered in right column x=+64)
    c.fillStyle = P.ink;
    fittedText(c, 'Telefon: Güncel ✓', 66, 2, 198, style, 800, 23, 17);
    c.fillStyle = '#059669';
    fittedText(c, 'Adres: Doğrulandı ✓', 66, 33, 198, style, 800, 22, 17);

    // Bottom status bar
    drawInkCard(c, -176, 62, 352, 34, 10, '#ECFDF5', '#059669', 2.5, 0);
    c.fillStyle = '#065F46';
    fittedText(c, 'HIZLI GERİ DÖNÜŞ GÜVENCESİ', 0, 79, 320, style, 900, 19, 15);
  });
}

// ============================================================================
// SCENE 1 — CDD1_HOOK (0.00 – 2.78s)
// "Kediniz kapıyı açtığınız anda dışarı mı fırlıyor?"
// ============================================================================
function renderCDD1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.78);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);
  const doorOpen = clamp(0.18 + sceneP * 0.68, 0.18, 0.86);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, doorOpen, true);

    // Owner opening door at right-center looking surprised at darting cat
    const ownerPose = evaluateHumanMotion('surprised', t, ['openDoor'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 695, floorY + 8, 1.85, -1, ownerPose);

    // Cat darting toward the opening doorway on the left
    const catX = 560 - sceneP * 225;
    const catPose = evaluateCatMotion('runCycle', t, ['earTwitch'], {
      expression: 'alert',
      gazeX: -0.9,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(c, catX, floorY + 14, 1.98, -1, catPose);
    drawSpeedMotionLines(c, catX + 145, floorY - 115, 3, '#F59E0B');

    // Hook headline card
    const pop = backOut(clamp(progress / 0.2));
    withSafeContext(c, (hc) => {
      hc.translate(SAFE_CX, 342);
      hc.scale(pop, pop);
      drawInkCard(hc, -424, -124, 848, 248, 30, '#FEF2F2', '#DC2626', 5.5, 10);
      drawInkCard(hc, -396, -102, 792, 72, 18, '#DC2626', P.ink, 3.5, 0);
      hc.fillStyle = '#FFFFFF';
      fittedText(hc, 'KAPIDAN KAÇAN KEDİ!', 0, -66, 740, style, 900, 44, 34);

      hc.fillStyle = P.ink;
      fittedText(hc, 'Kapıyı Açtığınız Anda', 0, 14, 760, style, 900, 44, 32);
      hc.fillStyle = '#B91C1C';
      fittedText(hc, 'Dışarı mı Fırlıyor? · 3 Etkili Yol', 0, 74, 760, style, 800, 34, 26);
    });
  });
}

// ============================================================================
// SCENE 2 — CDD2_DONT_CHASE (2.78 – 6.90s)
// "Peşinden koşmak yerine bu davranışını kontrol altına alabilirsiniz."
// ============================================================================
function renderCDD2DontChase(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 2.78;
  const sceneP = clamp(localT / 4.12);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.25);

    // Owner calmly thinking & pointing away from door
    const ownerPose = evaluateHumanMotion('pointing', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 315, floorY + 8, 1.85, 1, ownerPose);

    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'blink'], {
      expression: 'curiosity',
      gazeX: -0.6,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 675, floorY + 14, 2.02, -1, catPose);

    // Comparison cards: Left X (Chasing) vs Right Check (Control)
    const enterP = backOut(clamp(localT / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 360);
      cc.scale(enterP, enterP);

      // Left red card
      drawInkCard(cc, -432, -138, 412, 276, 26, '#FEF2F2', '#DC2626', 4.5, 8);
      drawRedCrossMark(cc, -226, -62, 30, '#DC2626');
      cc.fillStyle = '#991B1B';
      fittedText(cc, 'PEŞİNDEN KOŞMAK', -226, 24, 372, style, 900, 34, 24);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Kaçma oyununu pekiştirir', -226, 76, 372, style, 700, 26, 20);

      // Right green card
      drawInkCard(cc, 20, -138, 412, 276, 26, '#ECFDF5', '#059669', 4.5, 8);
      drawGreenCheckMark(cc, 226, -62, 32, '#059669');
      cc.fillStyle = '#065F46';
      fittedText(cc, 'KONTROL ALTINA AL', 226, 24, 372, style, 900, 34, 24);
      cc.fillStyle = P.ink;
      fittedText(cc, '3 kalıcı davranış yöntemi', 226, 76, 372, style, 700, 26, 20);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.25);
  }
}

// ============================================================================
// SCENE 3 — CDD3_METHOD1_TREAT (6.90 – 12.43s)
// "Birinci yöntem. Kapıdan uzak bir noktaya ödül maması atarak..."
// ============================================================================
function renderCDD3Method1Treat(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 6.9;
  const sceneP = clamp(localT / 5.53);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.14);

    // Target mat far from door (right side)
    const matX = 720;
    drawTargetMatVector(c, matX, floorY + 28, 126, 32);

    // Owner on left tossing treats toward right target mat
    const tossP = clamp((localT - 0.5) / 2.2);
    const ownerPose = evaluateHumanMotion('pointing', t, ['lookAtCat'], tossP, 'happiness');
    drawAnimatedVetNotHuman(c, 285, floorY + 8, 1.85, 1, ownerPose);

    // Parabolic flying treats from owner toward mat
    for (let i = 0; i < 3; i++) {
      const tp = clamp((localT - 0.45 - i * 0.35) / 1.45);
      const tx = 365 + (matX - 365) * tp;
      const arc = Math.sin(tp * Math.PI) * 210;
      const ty = 815 + (floorY - 815) * tp - arc;
      drawTreatBiscuit(c, tx, ty, 0.95, tp * 4 + i);
    }

    // Dashed arc hint
    c.save();
    c.setLineDash([12, 10]);
    c.strokeStyle = 'rgba(15, 118, 110, 0.45)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(365, 815);
    c.quadraticCurveTo(540, 565, matX, floorY);
    c.stroke();
    c.restore();

    // Cat turning away from door and moving toward treats on target mat
    const catX = 480 + smoothstepClamp((localT - 0.8) / 3.4) * 200;
    const catPose = evaluateCatMotion(localT < 3.8 ? 'walkCycle' : 'sniff', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: 0.9,
      gazeY: 0.2,
    });
    drawAnimatedVetNotCat(c, catX, floorY + 14, 1.98, 1, catPose);

    // Method #1 Card
    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (mc) => {
      mc.translate(SAFE_CX, 342);
      mc.scale(pop, pop);
      drawInkCard(mc, -424, -124, 848, 248, 30, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(mc, -396, -102, 792, 72, 18, P.teal, P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      fittedText(mc, '1. YÖNTEM · ÖDÜL YÖNLENDİRMESİ', 0, -66, 740, style, 900, 38, 28);

      mc.fillStyle = P.ink;
      fittedText(mc, 'Kapıdan Uzak Noktaya Ödül Atın', 0, 14, 760, style, 900, 40, 30);
      mc.fillStyle = '#0F766E';
      fittedText(mc, 'Dikkatini kapı yerine odanın içine çekin', 0, 74, 760, style, 700, 30, 24);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), P.cream, 0.24);
  }
}

function smoothstepClamp(v: number): number {
  const x = clamp(v);
  return x * x * (3 - 2 * x);
}

// ============================================================================
// SCENE 4 — CDD4_METHOD2_PLAY (12.43 – 18.72s)
// "İkinci yöntem. Evden çıkmadan önce kedinizle kısa bir oyun..."
// ============================================================================
function renderCDD4Method2Play(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 12.43;
  const sceneP = clamp(localT / 6.29);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.05);
    drawScratchingPostAsset(c, 885, floorY, 0.78);

    // Owner holding feather wand connected via nearArmIK!
    const handleX = 398;
    const handleY = 824 + Math.sin(t * 4.5) * 10;
    const tipX = 538;
    const tipY = 720 + Math.sin(t * 4.5) * 24;
    const featherX = 605 + Math.sin(t * 5.2) * 26;
    const featherY = 875 + Math.cos(t * 5.2) * 32;

    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['idleBreathing'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 305, floorY + 8, 1.85, 1, ownerPose, {
      nearArmIK: {
        weight: 0.96,
        worldTarget: { x: handleX, y: handleY },
      },
    });
    drawFeatherWandToy(c, handleX - 10, handleY + 6, tipX, tipY, featherX, featherY, t);

    // Playful cat leaping/reaching for the feather wand
    const isJumping = localT > 1.8 && localT < 4.4;
    const catPose = evaluateCatMotion(isJumping ? 'pawReach' : 'jump', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: -0.4,
      gazeY: -0.65,
    });
    drawAnimatedVetNotCat(c, 645, floorY + 14, 1.98, -1, catPose);

    // Method #2 Card
    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (mc) => {
      mc.translate(SAFE_CX, 342);
      mc.scale(pop, pop);
      drawInkCard(mc, -424, -124, 848, 248, 30, '#FFFFFF', '#D97706', 5.5, 10);
      drawInkCard(mc, -396, -102, 792, 72, 18, '#F59E0B', P.ink, 3.5, 0);
      mc.fillStyle = P.ink;
      fittedText(mc, '2. YÖNTEM · ÇIKMADAN ÖNCE OYUN', 0, -66, 740, style, 900, 38, 28);

      mc.fillStyle = P.ink;
      fittedText(mc, 'Kısa Bir Oyunla Enerjisini Atsın', 0, 14, 760, style, 900, 40, 30);
      mc.fillStyle = '#B45309';
      fittedText(mc, 'Av tatmini kapı önü heyecanını azaltır', 0, 74, 760, style, 700, 30, 24);
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.25);
  }
}

// ============================================================================
// SCENE 5 — CDD5_METHOD3_BARRIER (18.72 – 26.18s)
// "Üçüncü yöntem. Kapı girişine güvenlik bariyeri yerleştirin ve mikroçip..."
// ============================================================================
function renderCDD5Method3Barrier(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 18.72;
  const sceneP = clamp(localT / 7.46);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.35, true);

    // Pet security barrier installed right across entryway
    drawDoorBarrierGate(c, 132, floorY + 8, 290, 310);

    // Cat calmly sitting inside behind the barrier
    const catPose = evaluateCatMotion('sit', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: -0.4,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 475, floorY + 14, 1.92, -1, catPose);

    // Microchip & updated contact badge prominently displayed cleanly above floor without overlap
    const chipPulse = 1 + Math.sin(t * 4) * 0.018;
    drawMicrochipCardVector(c, 738, floorY - 295, chipPulse, style);

    // Method #3 Card
    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (mc) => {
      mc.translate(SAFE_CX, 342);
      mc.scale(pop, pop);
      drawInkCard(mc, -424, -124, 848, 248, 30, '#FFFFFF', '#059669', 5.5, 10);
      drawInkCard(mc, -396, -102, 792, 72, 18, '#059669', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      fittedText(mc, '3. YÖNTEM · BARİYER VE MİKROÇİP', 0, -66, 740, style, 900, 38, 28);

      mc.fillStyle = P.ink;
      fittedText(mc, 'Güvenlik Bariyeri + Güncel Mikroçip', 0, 14, 760, style, 900, 38, 28);
      mc.fillStyle = '#065F46';
      fittedText(mc, 'Fiziksel engel ve kalıcı kimlik güvencesi', 0, 74, 760, style, 700, 30, 24);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'doorWipe', clamp(localT / 0.22), P.teal, 0.25);
  }
}

// ============================================================================
// SCENE 6 — CDD6_CLINICAL_WARNING (26.18 – 33.29s)
// "Kediniz aniden huzursuz davranmaya veya sürekli dışarı çıkmaya çalışmaya başladıysa bir veteriner hekime danışın."
// ============================================================================
function renderCDD6ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 26.18;
  const sceneP = clamp(localT / 7.11);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY, wainscoting: true });
    drawRugAsset(c, SAFE_CX, floorY + 95, 340, 70);

    // Veterinarian reassuring on right, cat looking alert/restless on left
    drawAnimatedVetNotVet(c, 710, floorY + 8, 1.92, t);
    const catPose = evaluateCatMotion('doorScratch', t, ['earTwitch'], {
      expression: 'worry',
      gazeX: 0.7,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 370, floorY + 14, 1.98, 1, catPose);

    // Clinical warning banner card
    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (cc) => {
      cc.translate(SAFE_CX, 354);
      cc.scale(pop, pop);
      drawInkCard(cc, -426, -138, 852, 276, 30, '#FEF2F2', '#DC2626', 5.5, 10);

      // Red header strip with medical cross
      drawInkCard(cc, -398, -114, 796, 78, 18, '#DC2626', P.ink, 3.5, 0);
      cc.fillStyle = '#FFFFFF';
      cc.fillRect(-355, -81, 30, 12);
      cc.fillRect(-346, -90, 12, 30);
      fittedText(cc, 'NE ZAMAN VETERİNER?', 16, -75, 680, style, 900, 40, 30);

      cc.fillStyle = '#991B1B';
      fittedText(cc, 'Ani Huzursuzluk veya', 0, 8, 760, style, 900, 38, 28);
      cc.fillStyle = P.ink;
      fittedText(cc, 'Israrlı Dışarı Çıkma İsteği Varsa', 0, 62, 760, style, 800, 34, 26);
      cc.fillStyle = '#DC2626';
      fittedText(cc, 'Mutlaka Veteriner Hekime Danışın!', 0, 110, 760, style, 900, 30, 24);
    });
  });

  if (localT < 0.22) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.22), '#DC2626', 0.2);
  }
}

// ============================================================================
// SCENE 7 — CDD7_COMMENT_CTA (33.29 – 38.01s)
// "Peki, sizin kediniz de kapının önünde fırsat mı kolluyor? Yorumlara yazın."
// ============================================================================
function renderCDD7CommentCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 33.29;
  const sceneP = clamp(localT / 4.72);
  const cam = evaluateCamera({ type: 'medium', fromZoom: 1.0, toZoom: 1.02 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.22);

    const catPose = evaluateCatMotion('curiousLook', t, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: -0.7,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 455, floorY + 14, 2.04, -1, catPose);

    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat'], sceneP, 'curiosity');
    drawAnimatedVetNotHuman(c, 735, floorY + 8, 1.85, -1, ownerPose);

    const pop = backOut(clamp(localT / 0.22));
    withSafeContext(c, (qc) => {
      qc.translate(SAFE_CX, 364);
      qc.scale(pop, pop);
      drawInkCard(qc, -424, -150, 848, 300, 30, '#FFFFFF', P.teal, 5.5, 10);
      drawInkCard(qc, -396, -126, 792, 74, 18, P.teal, P.ink, 3.5, 0);
      qc.fillStyle = '#FFFFFF';
      fittedText(qc, 'SİZİN KEDİNİZ DE FIRSAT KOLLUYOR MU?', 0, -89, 750, style, 900, 33, 24);

      drawInkCard(qc, -388, -32, 376, 86, 18, '#FEF3C7', '#D97706', 3.5, 3);
      qc.fillStyle = P.ink;
      fittedText(qc, 'A) Kapıda bekliyor', -200, 12, 340, style, 800, 28, 22);

      drawInkCard(qc, 12, -32, 376, 86, 18, '#ECFDF5', '#059669', 3.5, 3);
      qc.fillStyle = '#065F46';
      fittedText(qc, 'B) Uzaktan izliyor', 200, 12, 340, style, 800, 28, 22);

      const pulse = localT >= 3.5 ? 1 + Math.sin(localT * 10) * 0.035 : 1;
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
    renderEntryTransition(ctx, 'cleanCut', clamp(localT / 0.2), P.cream, 0.25);
  }
}

// ============================================================================
// SCENE 8 — CDD8_SERIES_BRIDGE (38.01 – 39.81s)
// "Yeni bölümde görüşmek üzere."
// ============================================================================
function renderCDD8SeriesBridge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = t - 38.01;
  const sceneP = clamp(localT / 1.8);
  const cam = evaluateCamera({ type: 'pullOut', fromZoom: 1.03, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1145;
    drawEntrywayBackdrop(c, floorY, style, 0.0);
    drawTargetMatVector(c, 540, floorY + 28, 150, 36);

    const catPose = evaluateCatMotion('lieDown', t, ['blink', 'tailSway'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 12, 2.08, -1, catPose);

    const enterT = clamp(localT / 0.2);
    const pop = backOut(enterT);

    withSafeContext(c, (sc) => {
      sc.translate(SAFE_CX, 430);
      sc.scale(pop, pop);
      drawInkCard(sc, -432, -210, 864, 420, 32, '#FFFFFF', P.teal, 5.5, 10);

      drawInkCard(sc, -402, -184, 804, 88, 18, P.navy, P.ink, 3.5, 0);
      sc.fillStyle = P.gold;
      fittedText(sc, 'VET NOT · GÜVENLİ EV SERİSİ', 0, -140, 760, style, 900, 42, 32);

      drawInkCard(sc, -402, -74, 804, 140, 22, '#ECFDF5', P.teal, 4, 4);
      sc.fillStyle = P.ink;
      fittedText(sc, 'Kedisi olan birine gönder!', 0, -24, 740, style, 900, 44, 32);
      sc.fillStyle = '#0F766E';
      fittedText(sc, 'Yeni Bölümde Görüşmek Üzere · Ödül · Oyun · Bariyer', 0, 32, 740, style, 800, 26, 22);

      const subPulse = 1 + Math.sin(localT * 6) * 0.025;
      sc.save();
      sc.translate(0, 138);
      sc.scale(subPulse, subPulse);
      drawInkCard(sc, -230, -42, 460, 84, 22, '#DC2626', P.ink, 4, 5);
      sc.fillStyle = '#FFFFFF';
      fittedText(sc, 'ABONE OLUN', 0, 2, 420, style, 900, 40, 32);
      sc.restore();
    });
  });

  if (localT < 0.2) {
    renderEntryTransition(ctx, 'softMask', clamp(localT / 0.2), P.cream, 0.24);
  }
}

export function renderCatDoorDashScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatDoorDashSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CDD1_HOOK':
      renderCDD1Hook(ctx, progress, t, style);
      break;
    case 'CDD2_DONT_CHASE':
      renderCDD2DontChase(ctx, progress, t, style);
      break;
    case 'CDD3_METHOD1_TREAT':
      renderCDD3Method1Treat(ctx, progress, t, style);
      break;
    case 'CDD4_METHOD2_PLAY':
      renderCDD4Method2Play(ctx, progress, t, style);
      break;
    case 'CDD5_METHOD3_BARRIER':
      renderCDD5Method3Barrier(ctx, progress, t, style);
      break;
    case 'CDD6_CLINICAL_WARNING':
      renderCDD6ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CDD7_COMMENT_CTA':
      renderCDD7CommentCta(ctx, progress, t, style);
      break;
    case 'CDD8_SERIES_BRIDGE':
      renderCDD8SeriesBridge(ctx, progress, t, style);
      break;
  }
}

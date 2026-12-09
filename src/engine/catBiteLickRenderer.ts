import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawClinicCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatBiteLickSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  renderWindowLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const FONT_STACKS: Record<TextStyleSettings['fontPreset'], string> = {
  sans: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  rounded: 'ui-rounded, "Trebuchet MS", "Avenir Next", "Segoe UI", Verdana, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

const CAT_BITE_LICK_SCENE_SET = new Set<string>([
  'CBL1_HOOK',
  'CBL2_NOT_APOLOGY',
  'CBL3_ALLOGROOMING',
  'CBL4_OVERSTIMULATION',
  'CBL5_WARNING_SIGNS',
  'CBL6_CLINICAL_NOTE',
]);

export function isCatBiteLickScene(sceneId: SceneId): sceneId is CatBiteLickSceneId {
  return CAT_BITE_LICK_SCENE_SET.has(sceneId);
}

export const CAT_BITE_LICK_BOTTOM_CALLOUTS: Record<
  CatBiteLickSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CBL1_HOOK: {
    line1: 'Hafifçe ısırıp hemen yalıyorsa',
    highlight: 'sebebi sandığınızdan farklı!',
    variant: 'info',
  },
  CBL2_NOT_APOLOGY: {
    line1: 'Kediniz yaptığından pişman olup',
    highlight: 'özür dilemiyor!',
    variant: 'info',
  },
  CBL3_ALLOGROOMING: {
    line1: '1. Neden: Sosyal bakım (Allogrooming)',
    highlight: 'güven ve sevgi göstergesi',
    variant: 'safe',
  },
  CBL4_OVERSTIMULATION: {
    line1: '2. Neden: Aşırı uyarılma —',
    highlight: 'önce "dur" uyarısı, sonra sakinleşme',
    variant: 'info',
  },
  CBL5_WARNING_SIGNS: {
    line1: 'Kulaklar geride + kuyruk sertse',
    highlight: 'hemen okşamayı bırakın',
    variant: 'warning',
  },
  CBL6_CLINICAL_NOTE: {
    line1: 'Isırma sertleşir ve sıklaşırsa',
    highlight: 'ağrı ihtimaline karşı hekime danışın',
    variant: 'warning',
  },
};

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOut(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}
function backOut(t: number): number {
  const x = clamp(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function fontStr(style: TextStyleSettings, weight: number, px: number): string {
  const fam = FONT_STACKS[style.fontPreset] ?? FONT_STACKS.rounded;
  return `${weight} ${Math.round(px * style.textScale)}px ${fam}`;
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
    c.font = fontStr(style, 800, 24);
    const tw = c.measureText(label).width;
    const pw = Math.max(220, tw + 56);
    const ph = 48;
    const x = (W - pw) / 2;
    const y = 136;
    drawInkCard(c, x, y, pw, ph, 24, bg, P.ink, 3.5, 4);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, W / 2, y + ph / 2 + 1);
  });
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  alpha = 1
): void {
  withSafeContext(ctx, (c) => {
    c.globalAlpha = clamp(alpha);
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = Math.max(2, size * 0.14);
    c.beginPath();
    c.moveTo(0, size * 0.35);
    c.bezierCurveTo(-size * 0.9, -size * 0.2, -size * 0.55, -size * 0.95, 0, -size * 0.38);
    c.bezierCurveTo(size * 0.55, -size * 0.95, size * 0.9, -size * 0.2, 0, size * 0.35);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawPinkTongueAccent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(x, y);
    c.scale(scale, scale);
    const wag = Math.sin(phase) * 0.18;
    c.rotate(wag);
    c.fillStyle = '#FB7185';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, -4);
    c.quadraticCurveTo(-12, 22, 0, 26);
    c.quadraticCurveTo(12, 22, 10, -4);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#E11D48';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 2);
    c.lineTo(0, 18);
    c.stroke();
  });
}

function drawMiniGroomingPair(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    // Left cute gray cat leaning in to groom
    c.fillStyle = '#8A94A6';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(-52, 24, 42, 34, -0.1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Left head
    c.beginPath();
    c.arc(-36, -16, 30, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Left ears
    c.beginPath();
    c.moveTo(-58, -36);
    c.lineTo(-50, -60);
    c.lineTo(-34, -42);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-30, -44);
    c.lineTo(-16, -60);
    c.lineTo(-10, -34);
    c.closePath();
    c.fill();
    c.stroke();
    // Happy curved eye
    c.beginPath();
    c.arc(-26, -18, 6, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();

    // Right cute cream-tabby cat enjoying grooming
    c.fillStyle = '#F5C487';
    c.beginPath();
    c.ellipse(52, 24, 42, 34, 0.1, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(36, -14, 29, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(12, -34);
    c.lineTo(18, -58);
    c.lineTo(32, -40);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(36, -40);
    c.lineTo(52, -58);
    c.lineTo(58, -34);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(30, -16, 6, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();

    // Animated little pink grooming tongue between heads
    const lickBeat = Math.sin(t * 7);
    if (lickBeat > -0.2) {
      drawPinkTongueAccent(c, -2, -16 + Math.sin(t * 7) * 3, t * 7, 0.72);
    }

    // Heart above pair
    drawHeart(c, 0, -68 + Math.sin(t * 4) * 5, 18, '#F43F5E', 0.95);
  });
}

// ============================================================================
// SCENE 1 — CBL1_HOOK (0.00 – 3.50s)
// "Kediniz sizi hafifçe ısırıp hemen ardından yalıyor mu?"
// ============================================================================
function renderCBL1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 3.5);
  const isLickPhase = t >= 1.65;
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.07 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 245, 300, { arched: true, withCurtains: true });
    renderWindowLight(c, 865, 520, 320, 740, 0.14);
    drawPlantAsset(c, 125, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 26, 420, 46);

    // Cozy low living room sofa / cushioned pet bench (leaves room for full standing/leaning owner!)
    drawInkCard(c, 520, floorY - 116, 420, 116, 30, '#3B7A8C', P.ink, 5, 10);
    drawInkCard(c, 545, floorY - 84, 370, 84, 22, '#5697A8', P.ink, 4, 0);

    // Full Vet Not human character standing beside sofa & reaching arm cleanly to cat
    const humanX = 435;
    const catX = 670;
    const catY = floorY - 84;
    const handPull = isLickPhase ? 0 : Math.sin(t * 9) * 5;
    const handTargetX = catX - 72 + handPull;
    const handTargetY = catY - 122;

    renderContactShadow(c, humanX, floorY + 10, 126, 22, 0.22);
    const humanPose = evaluateHumanMotion(
      'petCat',
      t,
      ['blink'],
      sceneP,
      isLickPhase ? 'happiness' : 'surprise'
    );
    drawAnimatedVetNotHuman(c, humanX, floorY + 6, 1.46, 1, humanPose, {
      nearArmIK: {
        worldTarget: { x: handTargetX, y: handTargetY },
        weight: 1,
        bendSign: 1,
      },
    });

    // Vet Not cat seated on cushioned sofa looking at & interacting with owner's attached hand
    const catPose = evaluateCatMotion(isLickPhase ? 'grooming' : 'headTilt', t, ['tailSway'], {
      expression: isLickPhase ? 'happiness' : 'curiosity',
      gazeX: -0.88,
      gazeY: -0.22,
    });
    drawAnimatedVetNotCat(c, catX, catY, 1.42, -1, catPose);

    // Phase-synced visual cue badge cleanly above cat ears & interaction
    if (!isLickPhase) {
      const nipPop = backOut(clamp(sceneP * 4.5 + 0.2));
      withSafeContext(c, (nc) => {
        nc.translate(645, floorY - 415);
        nc.scale(nipPop, nipPop);
        drawInkCard(nc, -126, -40, 252, 78, 22, P.gold, P.ink, 4, 5);
        nc.fillStyle = P.ink;
        nc.font = fontStr(style, 900, 25);
        nc.textAlign = 'center';
        nc.textBaseline = 'middle';
        nc.fillText('1. HAFİF ISIRIK', 0, 0);
      });
    } else {
      drawPinkTongueAccent(c, catX - 66, catY - 142, t * 11, 0.96);
      drawHeart(c, catX - 24, catY - 235 - Math.sin(t * 5) * 8, 24, '#F43F5E', 0.96);
      const lickPop = backOut(clamp((t - 1.65) / 0.35));
      withSafeContext(c, (lc) => {
        lc.translate(645, floorY - 415);
        lc.scale(lickPop, lickPop);
        drawInkCard(lc, -132, -40, 264, 78, 22, '#10B981', P.ink, 4, 5);
        lc.fillStyle = '#FFFFFF';
        lc.font = fontStr(style, 900, 25);
        lc.textAlign = 'center';
        lc.textBaseline = 'middle';
        lc.fillText('2. HEMEN YALAR', 0, 0);
      });
    }
  });

  // First-frame hook headline card
  const pop = backOut(clamp(sceneP * 3.8 + 0.25));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 336);
    c.scale(pop, pop);
    drawInkCard(c, -418, -84, 836, 168, 30, '#0B2F3A', P.gold, 5, 9);
    c.fillStyle = P.gold;
    c.font = fontStr(style, 900, 28);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KEDİ SAHİPLERİNİN MERAK ETTİĞİ O AN', 0, -34);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 46);
    c.fillText('Isırıp Hemen Yalıyor mu?', 0, 25);
  });

  drawTopSceneTag(ctx, 'KEDİ DAVRANIŞI', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CBL2_NOT_APOLOGY (3.50 – 6.18s)
// "Aslında sandığınız gibi özür dilemiyor."
// ============================================================================
function renderCBL2NotApology(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 3.5) / (6.18 - 3.5));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 230, 230, 285, { arched: true, withCurtains: true });
    drawPlantAsset(c, 955, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 24, 380, 44);
    renderSoftDirectionalLight(c, 220, -0.04, 0.12);

    // Big myth-busting comparison card
    const pop = backOut(clamp(sceneP * 3.4 + 0.15));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 515);
      mc.scale(pop, pop);
      drawInkCard(mc, -420, -210, 840, 420, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -255, -172, 510, 62, 31, '#EF4444', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mc.font = fontStr(style, 900, 27);
      mc.textAlign = 'center';
      mc.textBaseline = 'middle';
      mc.fillText('YAYGIN YANILGI', 0, -140);

      mc.fillStyle = P.ink;
      mc.font = fontStr(style, 900, 52);
      mc.fillText('Özür Dilemiyor!', 0, -34);

      // Two comparison badges
      drawInkCard(mc, -365, 56, 338, 92, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      mc.fillStyle = '#DC2626';
      mc.font = fontStr(style, 900, 26);
      mc.fillText('✗  PİŞMANLIK / ÖZÜR', -196, 103);

      drawInkCard(mc, 27, 56, 338, 92, 22, '#ECFDF5', '#0F766E', 3.5, 4);
      mc.fillStyle = '#047857';
      mc.font = fontStr(style, 900, 26);
      mc.fillText('✓  İÇGÜDÜ & İLETİŞİM', 196, 103);
    });

    // Cute curious cat tilting head at viewer
    renderContactShadow(c, W / 2, floorY + 10, 128, 20, 0.22);
    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: 0,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.32, 1, catPose);

    // Subtle animated '?' thought spark
    const qBob = Math.sin(t * 4.5) * 8;
    withSafeContext(c, (qc) => {
      qc.translate(W / 2 + 135, floorY - 245 + qBob);
      drawInkCard(qc, -34, -34, 68, 68, 34, P.gold, P.ink, 3.5, 4);
      qc.fillStyle = P.ink;
      qc.font = fontStr(style, 900, 38);
      qc.textAlign = 'center';
      qc.textBaseline = 'middle';
      qc.fillText('?', 0, 2);
    });
  });

  if (t < 3.82) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 3.5) / 0.32), P.cream, 0.42);
  }
  drawTopSceneTag(ctx, 'BİLİNEN YANLIŞ', '#EF4444', '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CBL3_ALLOGROOMING (6.18 – 14.56s)
// "İlk neden sosyal bakım davranışıdır. Kediler güvendikleri kişileri,
//  tıpkı diğer kedileri temizler gibi nazikçe dişleyip yalar."
// ============================================================================
function renderCBL3Allogrooming(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 6.18) / (14.56 - 6.18));
  const isParallelPhase = t >= 8.8;
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 240, 290, { arched: true, withCurtains: true });
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 420, 46);

    // Main explanation card: 1. SOSYAL BAKIM (ALLOGROOMING)
    const cardPop = backOut(clamp(sceneP * 4.2 + 0.15));
    withSafeContext(c, (sc) => {
      sc.translate(W / 2, 472);
      sc.scale(cardPop, cardPop);
      drawInkCard(sc, -425, -215, 850, 430, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(sc, -385, -184, 770, 62, 18, P.teal, P.ink, 3.5, 0);
      sc.fillStyle = '#FFFFFF';
      sc.font = fontStr(style, 900, 27);
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillText('1. NEDEN · SOSYAL BAKIM (ALLOGROOMING)', 0, -152);

      // Parallel grooming illustration box
      drawInkCard(sc, -370, -96, 740, 212, 24, '#ECFDF5', '#10B981', 3.5, 0);
      if (isParallelPhase) {
        drawMiniGroomingPair(sc, 0, 12, t);
      } else {
        drawHeart(sc, 0, -10, 46, '#F43F5E', 0.96);
        sc.fillStyle = P.ink;
        sc.font = fontStr(style, 900, 28);
        sc.fillText('Sevgi & Güven Bağı', 0, 62);
      }

      // Summary strip at bottom of card
      drawInkCard(sc, -345, 134, 330, 52, 26, '#FFF8E6', P.ink, 3, 0);
      sc.fillStyle = P.ink;
      mcText(sc, '1. Nazikçe Dişler', -180, 160, style, 800, 23);

      drawInkCard(sc, 15, 134, 330, 52, 26, '#ECFDF5', '#047857', 3, 0);
      sc.fillStyle = '#047857';
      mcText(sc, '✓ 2. Güvenle Yalar', 180, 160, style, 800, 23);
    });

    // Warm bonded scene on floor: seated owner + affectionate cat grooming/nuzzling!
    renderContactShadow(c, 335, floorY + 8, 92, 18, 0.2);
    const humanPose = evaluateHumanMotion('petCat', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 335, floorY + 4, 1.02, 1, humanPose);

    renderContactShadow(c, 645, floorY + 10, 118, 18, 0.22);
    const catPose = evaluateCatMotion('grooming', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: -0.75,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 645, floorY, 1.24, -1, catPose);

    // Floating hearts rising between owner and cat
    for (let i = 0; i < 3; i++) {
      const hp = (t * 0.65 + i * 0.33) % 1;
      drawHeart(c, 495 + Math.sin(t * 2 + i) * 22, floorY - 190 - hp * 115, 20 - hp * 4, '#F43F5E', 1 - hp);
    }
  });

  if (t < 6.52) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 6.18) / 0.34), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, '1 · SOSYAL BAKIM', P.teal, '#FFFFFF', style);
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

// ============================================================================
// SCENE 4 — CBL4_OVERSTIMULATION (14.56 – 23.12s)
// "İkinci nedense aşırı uyarılmadır. Uzun süre sevildiğinde dur demek için
//  hafifçe ısırır, ardından sakinleşmek için yalar."
// ============================================================================
function renderCBL4Overstimulation(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 14.56) / (23.12 - 14.56));
  const isWarningBite = t >= 17.8 && t < 20.81;
  const isCalmLick = t >= 20.81;
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 230, 225, 280, { arched: true, withCurtains: true });
    drawPlantAsset(c, 960, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 410, 46);

    // Threshold / Overstimulation Meter Card
    const cardX = 95;
    const cardY = 236;
    const cardW = 890;
    const cardH = 540;
    drawInkCard(c, cardX, cardY, cardW, cardH, 32, '#FFFFFF', P.ink, 5, 9);

    drawInkCard(c, cardX + 24, cardY + 22, cardW - 48, 66, 18, '#D97706', P.ink, 3.5, 0);
    c.fillStyle = '#FFFFFF';
    mcText(c, '2. NEDEN · AŞIRI UYARILMA DÖNGÜSÜ', W / 2, cardY + 56, style, 900, 28);

    // Tactile threshold meter bar
    const meterX = cardX + 60;
    const meterY = cardY + 132;
    const meterW = cardW - 120;
    const meterH = 62;

    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 24);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('DOKUNMA EŞİĞİ', meterX, meterY - 22);

    // Compute dynamic threshold level synced to audio
    let level = 0.28;
    if (t < 17.8) {
      level = lerp(0.28, 0.72, clamp((t - 14.56) / (17.8 - 14.56)));
    } else if (t < 20.81) {
      level = lerp(0.72, 1.0, easeOut(clamp((t - 17.8) / 1.4)));
    } else {
      level = lerp(1.0, 0.36, easeOut(clamp((t - 20.81) / 1.5)));
    }

    drawInkCard(c, meterX, meterY, meterW, meterH, 31, '#E2E8F0', P.ink, 4, 0);
    const barColor = level > 0.85 ? '#EF4444' : level > 0.62 ? '#F59E0B' : '#10B981';
    const fillW = Math.max(46, Math.round((meterW - 12) * level));
    c.fillStyle = barColor;
    roundedRectPath(c, meterX + 6, meterY + 6, fillW, meterH - 12, 25);
    c.fill();

    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 24);
    c.textAlign = 'right';
    c.textBaseline = 'middle';
    c.fillText(
      isCalmLick ? 'YATIŞIYOR ✓' : level > 0.85 ? 'EŞİK DOLDU! ⚠' : `%${Math.round(level * 100)}`,
      meterX + meterW,
      meterY - 22
    );

    // 3 step cycle boxes inside card!
    const steps = [
      {
        num: '1',
        title: 'UZUN OKŞAMA',
        sub: 'Uyarım birikir',
        active: !isWarningBite && !isCalmLick,
        bg: '#FEF3C7',
        accent: '#D97706',
      },
      {
        num: '2',
        title: 'HAFİF ISIRIK',
        sub: '"Dur" uyarısı',
        active: isWarningBite,
        bg: '#FEE2E2',
        accent: '#DC2626',
      },
      {
        num: '3',
        title: 'YALAMA',
        sub: 'Sakinleşme tepkisi',
        active: isCalmLick,
        bg: '#ECFDF5',
        accent: '#10B981',
      },
    ];

    steps.forEach((st, idx) => {
      const bx = cardX + 54 + idx * 272;
      const by = cardY + 236;
      const bw = 248;
      const bh = 250;
      const pop = st.active ? 1.04 : 0.96;
      withSafeContext(c, (sc) => {
        sc.translate(bx + bw / 2, by + bh / 2);
        sc.scale(pop, pop);
        drawInkCard(
          sc,
          -bw / 2,
          -bh / 2,
          bw,
          bh,
          24,
          st.active ? st.bg : '#F8FAFC',
          st.active ? st.accent : '#94A3B8',
          st.active ? 5 : 3,
          st.active ? 7 : 2
        );
        drawInkCard(sc, -28, -bh / 2 + 24, 56, 56, 28, st.active ? st.accent : '#CBD5E1', P.ink, 3, 0);
        sc.fillStyle = '#FFFFFF';
        mcText(sc, st.num, 0, -bh / 2 + 53, style, 900, 28);

        sc.fillStyle = P.ink;
        mcText(sc, st.title, 0, 14, style, 900, 23);
        sc.fillStyle = st.active ? st.accent : '#64748B';
        mcText(sc, st.sub, 0, 58, style, 800, 20);
      });
    });

    // Characters below synced cleanly to current phase!
    renderContactShadow(c, 330, floorY + 8, 92, 18, 0.2);
    const humanPose = evaluateHumanMotion(
      isCalmLick ? 'lookAtCat' : 'petCat',
      t,
      ['blink'],
      sceneP,
      isWarningBite ? 'surprise' : 'happiness'
    );
    drawAnimatedVetNotHuman(c, 330, floorY + 4, 1.02, 1, humanPose);

    renderContactShadow(c, 650, floorY + 10, 118, 18, 0.22);
    const catPose = evaluateCatMotion(
      isCalmLick ? 'grooming' : 'sit',
      t,
      isWarningBite ? ['earTwitch', 'tailSway'] : ['tailSway'],
      {
        expression: isWarningBite ? 'alert' : isCalmLick ? 'relaxed' : 'curiosity',
        gazeX: -0.78,
        gazeY: -0.25,
      }
    );
    drawAnimatedVetNotCat(c, 650, floorY, 1.24, -1, catPose);

    if (isCalmLick) {
      drawHeart(c, 530, floorY - 210 - Math.sin(t * 4.5) * 6, 20, '#10B981', 0.92);
    }
  });

  if (t < 14.9) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 14.56) / 0.34), '#D97706', 0.35);
  }
  drawTopSceneTag(ctx, '2 · AŞIRI UYARILMA', '#D97706', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CBL5_WARNING_SIGNS (23.12 – 28.19s)
// "Ancak kulakları geriye yatıyor, kuyruğu sertçe sallanıyorsa okşamayı bırakın."
// ============================================================================
function renderCBL5WarningSigns(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 23.12) / (28.19 - 23.12));
  const showTail = t >= 25.05;
  const showStop = t >= 26.85;
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 235, 285, { arched: true, withCurtains: true });
    drawPlantAsset(c, 120, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 410, 46);

    // Subtle warm-amber alert tint
    c.fillStyle = 'rgba(239, 68, 68, 0.06)';
    c.fillRect(0, 0, W, H);

    // Two side-by-side clear body-language signal cards
    const leftPop = backOut(clamp(sceneP * 4.2 + 0.1));
    withSafeContext(c, (lc) => {
      lc.translate(310, 442);
      lc.scale(leftPop, leftPop);
      drawInkCard(lc, -206, -182, 412, 364, 30, '#FFFFFF', '#DC2626', 5, 9);
      drawInkCard(lc, -172, -150, 344, 54, 16, '#DC2626', P.ink, 3, 0);
      lc.fillStyle = '#FFFFFF';
      mcText(lc, '1. KULAKLAR GERİYE', 0, -122, style, 900, 23);

      // Clean vector ear diagram ("Uçak kulağı / geriye yatık")
      drawInkCard(lc, -138, -74, 276, 166, 22, '#FEF2F2', '#FCA5A5', 3, 0);
      lc.fillStyle = '#8A94A6';
      lc.strokeStyle = P.ink;
      lc.lineWidth = 4;
      lc.beginPath();
      lc.arc(0, 26, 48, Math.PI, 0);
      lc.fill();
      lc.stroke();
      // Flattened airplane ears angled backward!
      const earFlap = Math.sin(t * 6) * 0.08;
      [-1, 1].forEach((dir) => {
        lc.save();
        lc.translate(dir * 38, -2);
        lc.rotate(dir * (0.78 + earFlap));
        lc.fillStyle = '#576070';
        lc.beginPath();
        lc.moveTo(0, -12);
        lc.lineTo(dir * 42, -26);
        lc.lineTo(dir * 16, 12);
        lc.closePath();
        lc.fill();
        lc.stroke();
        lc.restore();
      });
      lc.fillStyle = '#B91C1C';
      mcText(lc, 'Gerginlik / Rahatsızlık ⚠', 0, 126, style, 800, 21);
    });

    const rightPop = showTail ? backOut(clamp((t - 25.05) / 0.32)) : 0.94;
    withSafeContext(c, (rc) => {
      rc.translate(770, 442);
      rc.scale(rightPop, rightPop);
      drawInkCard(rc, -206, -182, 412, 364, 30, showTail ? '#FFFFFF' : '#F8FAFC', showTail ? '#DC2626' : '#CBD5E1', showTail ? 5 : 3.5, showTail ? 9 : 4);
      drawInkCard(rc, -172, -150, 344, 54, 16, showTail ? '#DC2626' : '#94A3B8', P.ink, 3, 0);
      rc.fillStyle = '#FFFFFF';
      mcText(rc, '2. SERT KUYRUK', 0, -122, style, 900, 23);

      // Animated swishing tail diagram!
      drawInkCard(rc, -138, -74, 276, 166, 22, showTail ? '#FEF2F2' : '#F1F5F9', showTail ? '#FCA5A5' : '#CBD5E1', 3, 0);
      const swish = Math.sin(t * 14) * 38;
      rc.strokeStyle = 'rgba(220, 38, 38, 0.35)';
      rc.lineWidth = 4;
      rc.setLineDash([8, 8]);
      rc.beginPath();
      rc.arc(0, 62, 74, Math.PI * 1.18, Math.PI * 1.82);
      rc.stroke();
      rc.setLineDash([]);

      rc.strokeStyle = P.ink;
      rc.lineWidth = 14;
      rc.lineCap = 'round';
      rc.beginPath();
      rc.moveTo(0, 68);
      rc.quadraticCurveTo(swish * 0.6, 15, swish, -26);
      rc.stroke();
      rc.strokeStyle = '#8A94A6';
      rc.lineWidth = 8;
      rc.stroke();

      rc.fillStyle = '#B91C1C';
      mcText(rc, 'Hızlı & Sert Sallama ⚠', 0, 126, style, 800, 21);
    });

    // Clear "OKŞAMAYI BIRAKIN" banner when narration says it
    if (showStop) {
      const sp = backOut(clamp((t - 26.85) / 0.3));
      withSafeContext(c, (bc) => {
        bc.translate(W / 2, 710);
        bc.scale(sp, sp);
        drawInkCard(bc, -335, -42, 670, 84, 24, P.gold, P.ink, 4.5, 7);
        bc.fillStyle = P.ink;
        mcText(bc, '✋  HEMEN OKŞAMAYI BIRAKIN', 0, 1, style, 900, 30);
      });
    }

    // Owner stepping hand back + tense cat with flattened ear / alert tail!
    const handRetreat = showStop ? easeOut(clamp((t - 26.85) / 0.5)) * 75 : 0;
    renderContactShadow(c, 315 - handRetreat * 0.5, floorY + 8, 92, 18, 0.22);
    const humanPose = evaluateHumanMotion('surprised', t, ['blink'], sceneP, 'worry');
    drawAnimatedVetNotHuman(c, 315 - handRetreat * 0.5, floorY + 4, 1.02, 1, humanPose);

    renderContactShadow(c, 675, floorY + 10, 122, 18, 0.22);
    const catPose = evaluateCatMotion('sit', t * 2.2, ['tailSway', 'earTwitch'], {
      expression: 'discomfort',
      gazeX: -0.75,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 675, floorY, 1.24, -1, catPose);
  });

  if (t < 23.46) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 23.12) / 0.34), '#FEF2F2', 0.42);
  }
  drawTopSceneTag(ctx, 'DUR SİNYALLERİ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CBL6_CLINICAL_NOTE (28.19 – 34.351s)
// "Isırması sertleşir ve sıklaşırsa, altta yatan bir ağrı ihtimaline karşı
//  veteriner hekime danışın."
// ============================================================================
function renderCBL6ClinicalNote(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 34.351 - 28.19;
  const sceneP = clamp((t - 28.19) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.05, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical warning card (Video 3 standard!)
    const pop = backOut(clamp(sceneP / 0.24));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 456);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -122, 860, 244, 30, P.white, P.ink, 5, 8);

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
      cc.font = fontStr(style, 900, 32);
      cc.fillText('NE ZAMAN VETERİNER?', -246, -50);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 24);
      cc.fillText('• Isırma sertleşiyor ve sıklaşıyorsa', -246, -4);
      cc.fillText('• Dokununca ani agresif tepki varsa', -246, 34);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 22);
      cc.fillText('Altta yatan ağrı ihtimali kontrol edilmelidir.', -246, 76);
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
        color: P.gold,
        opacity: 0.42,
      },
      t
    );

    // Friendly Vet Not veterinarian + calm seated Vet Not cat
    renderContactShadow(c, 395, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 395, floorY, 1.48, t);

    renderContactShadow(c, 685, floorY + 10, 118, 18, 0.22);
    const catPose = evaluateCatMotion('sit', t, ['tailSway'], {
      expression: 'relaxed',
      gazeX: -0.35,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 685, floorY + 4, 1.32, -1, catPose);

    // Clean footer disclaimer strip safely below subtitles (y = 1656)
    drawInkCard(c, 84, 1656, 912, 74, 16, P.cream, P.ink, 3, 0);
    c.fillStyle = P.ink;
    mcText(
      c,
      'Genel bilgilendirme amaçlıdır; tıbbi tanı ve tedavi yerine geçmez.',
      W * 0.5,
      1694,
      style,
      700,
      23
    );

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  // Gentle loop bridge in final 0.35s
  if (sceneP > 0.93) {
    const lp = clamp((sceneP - 0.93) / 0.07);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.4;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 28.55) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 28.19) / 0.36), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'ÖNEMLİ HATIRLATMA', P.gold, P.ink, style);
}

export function renderCatBiteLickScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatBiteLickSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CBL1_HOOK':
      renderCBL1Hook(ctx, progress, t, style);
      break;
    case 'CBL2_NOT_APOLOGY':
      renderCBL2NotApology(ctx, progress, t, style);
      break;
    case 'CBL3_ALLOGROOMING':
      renderCBL3Allogrooming(ctx, progress, t, style);
      break;
    case 'CBL4_OVERSTIMULATION':
      renderCBL4Overstimulation(ctx, progress, t, style);
      break;
    case 'CBL5_WARNING_SIGNS':
      renderCBL5WarningSigns(ctx, progress, t, style);
      break;
    case 'CBL6_CLINICAL_NOTE':
      renderCBL6ClinicalNote(ctx, progress, t, style);
      break;
  }
}

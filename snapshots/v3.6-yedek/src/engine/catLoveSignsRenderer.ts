import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawDoorwayAsset,
  drawExamLampAsset,
  drawFloorLampAsset,
  drawHomeDecorBackdrop,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawSofaAsset,
  drawWallClockAsset,
  drawWallFrameAsset,
} from './environmentAssets';
import { applyTurkishTextCase, formatCanvasFont as fontStr } from './fontCatalog';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatLoveSignsSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_LOVE_SIGNS_SCENE_SET = new Set<string>([
  'CLS1_HOOK',
  'CLS2_SLOW_BLINK',
  'CLS3_SCENT_RUB',
  'CLS4_TAIL_KNEAD',
  'CLS5_SLEEP_BELLY',
  'CLS6_GREET_FOLLOW',
  'CLS7_CLINICAL_WARNING',
  'CLS8_INTERACTIVE_CTA',
]);

export function isCatLoveSignsScene(sceneId: SceneId): sceneId is CatLoveSignsSceneId {
  return CAT_LOVE_SIGNS_SCENE_SET.has(sceneId);
}

export const CAT_LOVE_SIGNS_BOTTOM_CALLOUTS: Record<
  CatLoveSignsSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CLS1_HOOK: {
    line1: 'Kediniz sizi gerçekten seviyor mu?',
    highlight: 'İşte bunu gösteren 5 bilimsel işaret!',
    variant: 'info',
  },
  CLS2_SLOW_BLINK: {
    line1: 'Göz teması kurup gözlerini yavaşça kapatıp açması',
    highlight: 'kedilerin sevgi ve güven öpücüğüdür',
    variant: 'safe',
  },
  CLS3_SCENT_RUB: {
    line1: 'Alnını veya yanağını size sürterek',
    highlight: 'güvenli aile kokusunu paylaşır',
    variant: 'safe',
  },
  CLS4_TAIL_KNEAD: {
    line1: 'Kuyruğunu dik tutarak yanınıza gelmesi',
    highlight: 've patileriyle yoğurması huzur işaretidir',
    variant: 'safe',
  },
  CLS5_SLEEP_BELLY: {
    line1: 'Yanınızda kıvrılıp uyuması ve karnını açması',
    highlight: 'kendini tamamen güvende hissettiğini gösterir',
    variant: 'safe',
  },
  CLS6_GREET_FOLLOW: {
    line1: 'Eve döndüğünüzde kapıda karşılayıp',
    highlight: 'odadan odaya takip etmesi güçlü bir bağdır',
    variant: 'info',
  },
  CLS7_CLINICAL_WARNING: {
    line1: 'Aniden saklanma veya temastan kaçınma başlarsa',
    highlight: 'vakit kaybetmeden veteriner hekime danışın!',
    variant: 'warning',
  },
  CLS8_INTERACTIVE_CTA: {
    line1: 'Sizin kediniz bu 5 işaretten en çok hangisini yapıyor?',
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
    const pw = Math.max(240, tw + 58);
    const ph = 48;
    const x = (W - pw) / 2;
    const y = 136;
    const r = style.labelStyle === 'card' ? 14 : 24;
    const cardBg = style.labelStyle === 'outline' ? 'rgba(255, 248, 230, 0.92)' : bg;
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

function drawHeartIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill = '#F43F5E',
  stroke: string = P.ink,
  alpha = 1
): void {
  withSafeContext(ctx, (c) => {
    c.globalAlpha *= alpha;
    c.translate(cx, cy);
    const s = size / 28;
    c.scale(s, s);
    c.fillStyle = fill;
    c.strokeStyle = stroke;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 12);
    c.bezierCurveTo(-18, 0, -24, -18, -10, -22);
    c.bezierCurveTo(-2, -24, 0, -14, 0, -10);
    c.bezierCurveTo(0, -14, 2, -24, 10, -22);
    c.bezierCurveTo(24, -18, 18, 0, 0, 12);
    c.closePath();
    c.fill();
    c.stroke();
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

function drawWarningBadgeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  fill = '#DC2626'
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
    c.fillStyle = '#FFFFFF';
    roundedRectPath(c, -radius * 0.12, -radius * 0.48, radius * 0.24, radius * 0.56, 3);
    c.fill();
    c.beginPath();
    c.arc(0, radius * 0.36, radius * 0.13, 0, Math.PI * 2);
    c.fill();
  });
}

function drawPlushCushion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  rx = 165,
  ry = 38,
  squash = 0,
  fill = '#CCFBF1'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    renderContactShadow(c, 0, 5, rx * 0.94, 14, 0.16);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, -ry * 0.45 + squash * 4, rx + squash * 6, ry - squash * 5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Inner quilted stitch seam
    c.strokeStyle = P.teal;
    c.lineWidth = 2.5;
    c.setLineDash([7, 7]);
    c.beginPath();
    c.ellipse(0, -ry * 0.48 + squash * 4, rx * 0.72, ry * 0.54, 0, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  });
}

// ============================================================================
// SCENE 1 — CLS1_HOOK (0.00 – 4.27s)
// "Kediniz sizi gerçekten seviyor mu? İşte bunu gösteren beş işaret."
// ============================================================================
function renderCLS1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.27);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 530, floorY, 470, 220);
    drawFloorLampAsset(c, 125, floorY, 0.95);
    drawWallFrameAsset(c, 275, floorY - 380, 150, 118, P.mint, 'paw');
    drawPlantAsset(c, 980, floorY, 0.85);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    const ownerPose = evaluateHumanMotion('bendDown', t, ['lookAtCat', 'blink'], 0.65, 'happiness');
    drawAnimatedVetNotHuman(c, 325, floorY + 10, 1.54, 1, ownerPose);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: -0.45,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 710, floorY + 12, 1.74, -1, catPose);

    // Floating heart badge cleanly above hands, never covering cat or owner face
    const bob = Math.sin(t * 3.8) * 6;
    withSafeContext(c, (hb) => {
      hb.translate(545, floorY - 415 + bob);
      drawInkCard(hb, -135, -36, 270, 72, 20, P.gold, P.ink, 4, 6);
      drawHeartIcon(hb, -92, 4, 24, '#F43F5E');
      hb.fillStyle = P.ink;
      mcText(hb, '5 SEVGİ İŞARETİ', 22, 1, style, 900, 22);
    });
  });

  const pop = backOut(clamp(sceneP * 4.5 + 0.24));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 342);
    c.scale(pop, pop);
    drawInkCard(c, -430, -88, 860, 176, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'KEDİNİZ SİZİ GERÇEKTEN SEVİYOR MU?', 0, -32, style, 900, 29);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'İşte Bunu Gösteren 5 Net İşaret', 0, 28, style, 900, 35);
  });

  drawTopSceneTag(ctx, 'KEDİ SEVGİ REHBERİ', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CLS2_SLOW_BLINK (4.27 – 9.58s)
// "İlki, göz teması kurup gözlerini yavaşça kapatıp açmasıdır; bu kedi öpücüğüdür."
// ============================================================================
function renderCLS2SlowBlink(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 4.27) / (9.58 - 4.27));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  // Explicit smooth slow-blink cycle ("kedi öpücüğü")
  const blinkCycle = ((t - 4.27) % 2.5) / 2.5;
  let slowBlinkOpen = 1;
  if (blinkCycle > 0.25 && blinkCycle < 0.45) {
    slowBlinkOpen = 1 - (blinkCycle - 0.25) / 0.2;
  } else if (blinkCycle >= 0.45 && blinkCycle <= 0.72) {
    slowBlinkOpen = 0.08;
  } else if (blinkCycle > 0.72 && blinkCycle < 0.9) {
    slowBlinkOpen = 0.08 + ((blinkCycle - 0.72) / 0.18) * 0.92;
  }

  const kissMoment = t >= 7.8;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 125, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Top 1st Sign Info Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '1. İŞARET · YAVAŞ GÖZ KIRPMA', 0, -77, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Size bakarken gözlerini yavaşça kapatıp açması', 0, 8, style, 800, 25);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'kedilerde güvenli bağ ve "kedi öpücüğü"dür.', 0, 56, style, 900, 25);
    });

    // Owner smiling gently on left, making calm eye contact
    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
    drawAnimatedVetNotHuman(c, 310, floorY + 10, 1.5, 1, ownerPose);

    // Cat performing smooth slow blink on right
    const catPose = evaluateCatMotion('sit', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: -0.5,
      gazeY: -0.25,
    });
    catPose.blinkOpen = slowBlinkOpen;
    drawAnimatedVetNotCat(c, 715, floorY + 12, 1.82, -1, catPose);

    // Dotted eye-contact love arc between owner & cat
    c.save();
    c.strokeStyle = kissMoment ? '#F43F5E' : P.gold;
    c.lineWidth = 4;
    c.setLineDash([10, 10]);
    c.globalAlpha = 0.65;
    c.beginPath();
    c.moveTo(410, floorY - 310);
    c.quadraticCurveTo(535, floorY - 355, 645, floorY - 250);
    c.stroke();
    c.restore();

    // Floating kedi öpücüğü hearts above cat when phrase hits
    const hAlpha = kissMoment ? clamp((t - 7.8) / 0.5) : 0.45;
    drawHeartIcon(c, 535, floorY - 380 + Math.sin(t * 4) * 8, kissMoment ? 36 : 24, '#F43F5E', P.ink, hAlpha);
    if (kissMoment) {
      drawHeartIcon(c, 595, floorY - 430 + Math.cos(t * 4.5) * 7, 26, P.gold, P.ink, hAlpha);
    }
  });

  if (t < 4.61) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 4.27) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '1. YAVAŞ GÖZ KIRPMA', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CLS3_SCENT_RUB (9.58 – 14.37s)
// "İkincisi, alnını veya yanağını size sürterek güvenli kokusunu paylaşmasıdır."
// ============================================================================
function renderCLS3ScentRub(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 9.58) / (14.37 - 9.58));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 785, floorY, 190, 168);
    drawWallClockAsset(c, 880, floorY - 365, 48);
    drawWallFrameAsset(c, 150, floorY - 360, 155, 122, P.creamWarm, 'leaf');
    drawPlantAsset(c, 130, floorY, 0.85);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(ctx, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '2. İŞARET · ALIN & YANAK SÜRTME', 0, -77, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Yüzündeki özel koku bezleriyle size sürtünerek', 0, 8, style, 800, 24);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'sizi "güvenli ailem" olarak kokusuyla işaretler.', 0, 56, style, 900, 24);
    });

    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
    drawAnimatedVetNotHuman(c, 455, floorY + 10, 1.54, 1, ownerPose);

    const catPose = evaluateCatMotion('legRub', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: -0.2,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, 585 + Math.sin(t * 2.8) * 18, floorY + 12, 1.72, -1, catPose);

    renderScientificGraphic(
      c,
      {
        type: 'scentParticles',
        startTime: 0,
        endTime: 10,
        x: 565,
        y: floorY - 190,
        scale: 1.05,
        color: P.teal,
        opacity: 0.72,
      },
      t
    );
    drawHeartIcon(c, 540, floorY - 385 + Math.sin(t * 3.5) * 6, 26, '#F43F5E', P.ink, 0.9);
  });

  if (t < 9.92) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 9.58) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '2. KOKU PAYLAŞIMI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CLS4_TAIL_KNEAD (14.37 – 19.24s)
// "Üçüncüsü, yanınıza kuyruğunu dik tutarak gelmesi ya da patileriyle yoğurmasıdır."
// ============================================================================
function renderCLS4TailKnead(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 14.37) / (19.24 - 14.37));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const kneadPhase = t >= 17.2;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 130, floorY, 0.95);
    drawPlantAsset(c, 225, floorY, 0.8);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(ctx, (mc) => {
      mc.translate(W / 2, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -134, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '3. İŞARET · DİK KUYRUK & YOĞURMA', 0, -105, style, 900, 26);

      // Left card: Upright Tail
      drawInkCard(
        mc,
        -385,
        -52,
        372,
        186,
        22,
        !kneadPhase ? '#ECFDF5' : '#F8FAFC',
        !kneadPhase ? '#0F766E' : '#CBD5E1',
        !kneadPhase ? 4.5 : 3,
        5
      );
      drawCheckBadgeIcon(mc, -335, -4, 19, '#10B981');
      mc.fillStyle = '#0F766E';
      mcText(mc, 'DİK KUYRUK SELAMI', -172, -2, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Kuyruğu dik tutarak gelmesi', -199, 54, style, 700, 19);
      mcText(mc, 'dostça mutluluk işaretidir', -199, 84, style, 700, 19);

      // Right card: Kneading ("ekmek yoğurma")
      drawInkCard(
        mc,
        13,
        -52,
        372,
        186,
        22,
        kneadPhase ? '#FFFBEB' : '#F8FAFC',
        kneadPhase ? '#D97706' : '#CBD5E1',
        kneadPhase ? 4.5 : 3,
        5
      );
      drawCheckBadgeIcon(mc, 63, -4, 19, '#D97706');
      mc.fillStyle = '#B45309';
      mcText(mc, 'PATİ YOĞURMA', 216, -2, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Yavruluk döneminden kalan', 199, 54, style, 700, 19);
      mcText(mc, 'derin huzur ve güven hissidir', 199, 84, style, 700, 19);
    });

    if (!kneadPhase) {
      // Cat cheerfully walking up with upright question-mark tail
      const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
      drawAnimatedVetNotHuman(c, 320, floorY + 10, 1.5, 1, ownerPose);

      const catX = 760 - clamp((t - 14.37) / 2.6) * 180;
      const catPose = evaluateCatMotion('walkCycle', t, ['earTwitch'], {
        expression: 'happiness',
        gazeX: -0.4,
        gazeY: -0.2,
      });
      catPose.tailAngle = -1.45;
      catPose.tailMidAngle = 0.25;
      catPose.tailTipAngle = 0.55;
      drawAnimatedVetNotCat(c, catX, floorY + 12, 1.72, -1, catPose);
    } else {
      // Cat rhythmically kneading a soft cushion
      const kneadSine = Math.sin((t - 17.2) * 7.5);
      drawPlushCushion(c, 540, floorY + 12, 175, 42, Math.abs(kneadSine) * 0.5, '#CCFBF1');
      const catPose = evaluateCatMotion('sit', t, ['tailSway'], {
        expression: 'relaxed',
        gazeX: 0,
        gazeY: 0.25,
      });
      catPose.frontLeftPawLift = Math.max(0, kneadSine) * 16;
      catPose.frontRightPawLift = Math.max(0, -kneadSine) * 16;
      catPose.blinkOpen = 0.45;
      drawAnimatedVetNotCat(c, 555, floorY - 12, 1.74, -1, catPose);
      drawHeartIcon(c, 425, floorY - 290 + Math.sin(t * 4) * 6, 26, '#F43F5E', P.ink, 0.9);
    }
  });

  if (t < 14.71) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 14.37) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '3. DİK KUYRUK & YOĞURMA', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CLS5_SLEEP_BELLY (19.24 – 24.30s)
// "Dördüncüsü, yanınızda kıvrılıp uyuması ve savunmasız karnını size göstermesidir."
// ============================================================================
function renderCLS5SleepBelly(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 19.24) / (24.30 - 19.24));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const bellyPhase = t >= 21.75;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 535, floorY, 465, 220);
    drawFloorLampAsset(c, 125, floorY, 0.94);
    drawPlantAsset(c, 220, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(ctx, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '4. İŞARET · YANINDA UYUMA & KARIN AÇMA', 0, -77, style, 900, 25);

      mc.fillStyle = P.ink;
      mcText(mc, 'Sizin yanınızda derin uykuya dalması ve karnını açması', 0, 8, style, 800, 23);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'kendini tamamen güvende hissettiğinin kanıtıdır.', 0, 56, style, 900, 24);
    });

    // Warm owner standing/watching affectionately beside sleeping cushion
    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
    drawAnimatedVetNotHuman(c, 315, floorY + 10, 1.52, 1, ownerPose);

    drawPlushCushion(c, 650, floorY + 12, 175, 42, 0.3, '#FEF3C7');

    if (!bellyPhase) {
      // Curled peaceful sleeping cat
      const catPose = evaluateCatMotion('lieDown', t, ['tailSway'], {
        expression: 'relaxed',
        gazeX: 0,
        gazeY: 0,
      });
      catPose.blinkOpen = 0;
      drawAnimatedVetNotCat(c, 650, floorY - 10, 1.72, -1, catPose);
    } else {
      // Relaxed belly-up cute sleeping pose on cushion
      withSafeContext(c, (bc) => {
        bc.translate(650, floorY - 36);
        const breathe = 1 + Math.sin(t * 2.5) * 0.03;
        bc.scale(breathe, 1 / Math.sqrt(breathe));

        // Tail curled gently
        bc.strokeStyle = P.ink;
        bc.lineWidth = 22;
        bc.lineCap = 'round';
        bc.beginPath();
        bc.moveTo(95, 12);
        bc.quadraticCurveTo(152, 6, 146, -34);
        bc.stroke();
        bc.strokeStyle = '#F59E0B';
        bc.lineWidth = 14;
        bc.stroke();

        // Warm ginger body lying upside-down showing creamy soft belly
        bc.fillStyle = '#F59E0B';
        bc.strokeStyle = P.ink;
        bc.lineWidth = 5;
        bc.beginPath();
        bc.ellipse(10, 0, 96, 54, 0, 0, Math.PI * 2);
        bc.fill();
        bc.stroke();

        // Cream belly patch
        bc.fillStyle = '#FFF7ED';
        bc.beginPath();
        bc.ellipse(8, -8, 66, 36, 0, 0, Math.PI * 2);
        bc.fill();

        // Relaxed paws tucked in air
        for (const [px, py, rot] of [
          [-38, -42, -0.35],
          [32, -46, 0.25],
          [66, -32, 0.4],
          [-6, -48, -0.15],
        ]) {
          bc.save();
          bc.translate(px, py);
          bc.rotate(rot);
          bc.fillStyle = '#FFF7ED';
          bc.strokeStyle = P.ink;
          bc.lineWidth = 4;
          roundedRectPath(bc, -13, -22, 26, 34, 13);
          bc.fill();
          bc.stroke();
          // Tiny pink toe bean hint
          bc.fillStyle = '#FDA4AF';
          bc.beginPath();
          bc.arc(0, -10, 4.5, 0, Math.PI * 2);
          bc.fill();
          bc.restore();
        }

        // Relaxed round head tilted happily
        bc.save();
        bc.translate(-92, -6);
        bc.rotate(-0.2);
        // Ears
        bc.fillStyle = '#F59E0B';
        bc.strokeStyle = P.ink;
        bc.lineWidth = 4.5;
        bc.beginPath();
        bc.moveTo(-28, -28);
        bc.lineTo(-42, -60);
        bc.lineTo(-8, -42);
        bc.closePath();
        bc.fill();
        bc.stroke();
        bc.beginPath();
        bc.moveTo(10, -40);
        bc.lineTo(36, -60);
        bc.lineTo(32, -24);
        bc.closePath();
        bc.fill();
        bc.stroke();

        // Face circle
        bc.beginPath();
        bc.ellipse(0, 0, 46, 40, 0, 0, Math.PI * 2);
        bc.fill();
        bc.stroke();

        // Happy closed sleeping eyes + tiny smile
        bc.strokeStyle = P.ink;
        bc.lineWidth = 4;
        bc.beginPath();
        bc.arc(-16, -2, 8, 0.15, Math.PI - 0.15);
        bc.stroke();
        bc.beginPath();
        bc.arc(16, -2, 8, 0.15, Math.PI - 0.15);
        bc.stroke();
        bc.fillStyle = '#FB7185';
        bc.beginPath();
        bc.arc(0, 8, 5, 0, Math.PI * 2);
        bc.fill();
        bc.restore();
      });
    }

    // Floating Zzz & warm heart
    c.fillStyle = P.teal;
    mcText(c, 'Zzz', 745, floorY - 190 - ((t * 24) % 24), style, 900, 28);
    drawHeartIcon(c, 535, floorY - 220 + Math.sin(t * 3.5) * 6, 26, '#F43F5E', P.ink, 0.9);
  });

  if (t < 19.58) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 19.24) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '4. GÜVENLİ UYKU & KARIN', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CLS6_GREET_FOLLOW (24.30 – 29.03s)
// "Beşincisi ise eve döndüğünüzde sizi karşılayıp odadan odaya takip etmesidir."
// ============================================================================
function renderCLS6GreetFollow(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 24.30) / (29.03 - 24.30));
  const cam = evaluateCamera(
    { type: 'pan', fromPanX: -24, toPanX: 24, fromZoom: 1.02, toZoom: 1.04 },
    sceneP,
    t
  );

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawDoorwayAsset(c, 84, floorY - 500, 230, 500, 0.65, fontStr(style, 800, 20), {
      label: 'EV',
      doorColor: '#CCFBF1',
    });
    drawCabinetAsset(c, 795, floorY, 185, 165);
    drawWallFrameAsset(c, 810, floorY - 340, 150, 118, P.mint, 'paw');
    drawPlantAsset(c, 965, floorY, 0.82);
    drawRugAsset(c, 560, floorY + 26, 440, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(ctx, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '5. İŞARET · KARŞILAMA & TAKİP', 0, -77, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Eve geldiğinizde sizi kapıda karşılayıp', 0, 8, style, 800, 24);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'odadan odaya yanınızda yürümesi güçlü bir bağdır.', 0, 56, style, 900, 24);
    });

    // Owner stepping joyfully from entryway toward right, cat trotting right behind
    const walkOffset = sceneP * 170;
    const ownerPose = evaluateHumanMotion('walk', t, ['lookAtCat', 'blink'], 0.65, 'happiness');
    drawAnimatedVetNotHuman(c, 370 + walkOffset, floorY + 10, 1.52, 1, ownerPose);

    const catPose = evaluateCatMotion('walkCycle', t, ['earTwitch'], {
      expression: 'happiness',
      gazeX: 0.45,
      gazeY: -0.25,
    });
    catPose.tailAngle = -1.3;
    drawAnimatedVetNotCat(c, 220 + walkOffset, floorY + 12, 1.66, 1, catPose);

    drawHeartIcon(c, 290 + walkOffset, floorY - 265 + Math.sin(t * 4) * 6, 26, '#F43F5E', P.ink, 0.9);
  });

  if (t < 24.64) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 24.30) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '5. KARŞILAMA & TAKİP', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — CLS7_CLINICAL_WARNING (29.03 – 35.93s)
// "Her kedi sevgisini farklı gösterir; ancak aniden saklanma veya temastan kaçınma başlarsa veteriner hekime danışın."
// ============================================================================
function renderCLS7ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 35.93 - 29.03;
  const sceneP = clamp((t - 29.03) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);
  const alertActive = t >= 31.1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawExamLampAsset(c, 220, 0, floorY - 580);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    const pop = backOut(clamp(sceneP / 0.22));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 465);
      cc.scale(pop, pop);
      drawInkCard(
        cc,
        -430,
        -148,
        860,
        296,
        30,
        P.white,
        alertActive ? '#DC2626' : P.teal,
        5,
        8
      );

      cc.fillStyle = alertActive ? '#FEF2F2' : '#ECFDF5';
      cc.strokeStyle = alertActive ? '#DC2626' : P.teal;
      cc.lineWidth = 4;
      roundedRectPath(cc, -388, -60, 112, 112, 24);
      cc.fill();
      cc.stroke();
      if (alertActive) {
        drawWarningBadgeIcon(cc, -332, -4, 34, '#DC2626');
      } else {
        drawCheckBadgeIcon(cc, -332, -4, 34, '#10B981');
      }

      cc.textAlign = 'left';
      cc.textBaseline = 'middle';
      cc.fillStyle = alertActive ? '#DC2626' : P.teal;
      cc.font = fontStr(style, 900, 28);
      cc.fillText('HER KEDİ FARKLIDIR — ANCAK DİKKAT', -246, -86);

      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 800, 24);
      cc.fillText('• Aniden saklanma veya yalnız kalma eğilimi', -246, -24);
      cc.fillText('• Dokunmaya tepki ve temastan kaçınma varsa', -246, 26);

      cc.fillStyle = alertActive ? '#B91C1C' : P.teal;
      cc.font = fontStr(style, 900, 24);
      cc.fillText('Ağrı veya stres ihtimaline karşı veterinere danışın!', -246, 88);
    });

    if (alertActive) {
      renderScientificGraphic(
        c,
        {
          type: 'warningPulse',
          startTime: 0,
          endTime: 10,
          x: 208,
          y: 465,
          scale: 0.96,
          color: '#EF4444',
          opacity: 0.34,
        },
        t
      );
    }

    renderContactShadow(c, 395, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 395, floorY, 1.48, t);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'earTwitch'], {
      expression: alertActive ? 'discomfort' : 'relaxed',
      gazeX: -0.35,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 695, floorY + 6, 1.68, -1, catPose);

    // Clean footer disclaimer strip safely below subtitles (y = 1656)
    drawInkCard(c, 84, 1656, 912, 74, 16, P.cream, P.ink, 3, 0);
    c.fillStyle = P.ink;
    mcText(
      c,
      'Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
      W * 0.5,
      1694,
      style,
      700,
      23
    );

    renderSoftDirectionalLight(
      c,
      260,
      420,
      520,
      'rgba(255, 248, 230, 0.10)',
      'rgba(167, 243, 208, 0.03)'
    );
  });

  if (t < 29.37) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 29.03) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KLİNİK AYRIM', alertActive ? '#DC2626' : P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 8 — CLS8_INTERACTIVE_CTA (35.93 – 40.280813s)
// "Sizin kediniz bu beş işaretten en çok hangisini yapıyor? Yorumlarda yazın."
// ============================================================================
function renderCLS8InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 40.280813 - 35.93;
  const sceneP = clamp((t - 35.93) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const pulseIdx = Math.floor(((t - 35.93) / 0.72) % 5);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'minimalCabinet');
    drawFloorLampAsset(c, 135, floorY, 0.92);
    drawPlantAsset(c, 225, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(ctx, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZ HANGİSİNİ YAPIYOR?', 0, -28, style, 900, 31);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Paylaşın!', 0, 30, style, 900, 38);
    });

    // Clean 5-sign visual summary board on left + happy cat & owner on right
    withSafeContext(ctx, (lc) => {
      lc.translate(335, 795);
      drawInkCard(lc, -235, -240, 470, 480, 28, '#FFFFFF', P.ink, 5, 9);
      const signs = [
        '1. Yavaş Göz Kırpma',
        '2. Alın & Yanak Sürtme',
        '3. Dik Kuyruk & Yoğurma',
        '4. Yanında Uyuma & Karın',
        '5. Kapıda Karşılama',
      ];
      for (let i = 0; i < signs.length; i++) {
        const active = i === pulseIdx;
        const ry = -196 + i * 86;
        drawInkCard(
          lc,
          -205,
          ry,
          410,
          68,
          16,
          active ? '#FEF3C7' : '#F8FAFC',
          active ? '#D97706' : '#CBD5E1',
          active ? 4 : 3,
          active ? 4 : 0
        );
        drawCheckBadgeIcon(lc, -168, ry + 34, 16, active ? '#D97706' : '#0F766E');
        lc.textAlign = 'left';
        lc.fillStyle = P.ink;
        lc.font = fontStr(style, active ? 900 : 800, 22);
        lc.fillText(signs[i], -136, ry + 35);
      }
      lc.textAlign = 'center';
    });

    // Warm owner + happy cat celebrating on right side
    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
    drawAnimatedVetNotHuman(c, 830, floorY + 10, 1.48, -1, ownerPose);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.35,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 675, floorY + 12, 1.68, 1, catPose);
    drawHeartIcon(c, 745, floorY - 340 + Math.sin(t * 4) * 6, 30, '#F43F5E', P.ink, 0.95);
  });

  if (sceneP > 0.92) {
    const lp = clamp((sceneP - 0.92) / 0.08);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.35;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 36.27) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 35.93) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KEDİN HANGİSİNİ YAPIYOR?', P.teal, '#FFFFFF', style);
}

export function renderCatLoveSignsScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatLoveSignsSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CLS1_HOOK':
      renderCLS1Hook(ctx, progress, t, style);
      break;
    case 'CLS2_SLOW_BLINK':
      renderCLS2SlowBlink(ctx, progress, t, style);
      break;
    case 'CLS3_SCENT_RUB':
      renderCLS3ScentRub(ctx, progress, t, style);
      break;
    case 'CLS4_TAIL_KNEAD':
      renderCLS4TailKnead(ctx, progress, t, style);
      break;
    case 'CLS5_SLEEP_BELLY':
      renderCLS5SleepBelly(ctx, progress, t, style);
      break;
    case 'CLS6_GREET_FOLLOW':
      renderCLS6GreetFollow(ctx, progress, t, style);
      break;
    case 'CLS7_CLINICAL_WARNING':
      renderCLS7ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CLS8_INTERACTIVE_CTA':
      renderCLS8InteractiveCta(ctx, progress, t, style);
      break;
  }
}

import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import { drawAnimatedVetNotDog, evaluateDogMotion } from './dogRig';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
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
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateHumanMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { DogHeadTiltSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const DOG_HEAD_TILT_SCENE_SET = new Set<string>([
  'DHT1_HOOK',
  'DHT2_SOUND_LOCALIZE',
  'DHT3_VISION_ANGLE',
  'DHT4_WORD_ATTENTION',
  'DHT5_PAYOFF',
  'DHT6_CLINICAL_WARNING',
  'DHT7_INTERACTIVE_CTA',
]);

export function isDogHeadTiltScene(sceneId: SceneId): sceneId is DogHeadTiltSceneId {
  return DOG_HEAD_TILT_SCENE_SET.has(sceneId);
}

export const DOG_HEAD_TILT_BOTTOM_CALLOUTS: Record<
  DogHeadTiltSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  DHT1_HOOK: {
    line1: 'Köpeğiniz size bakarken başını yana eğiyorsa',
    highlight: 'bunun arkasında 3 ilginç sebep var!',
    variant: 'info',
  },
  DHT2_SOUND_LOCALIZE: {
    line1: '1. Sesinizin nereden geldiğini ve tonunuzu',
    highlight: 'daha net duymak ister',
    variant: 'safe',
  },
  DHT3_VISION_ANGLE: {
    line1: '2. Yüzünüzü ve mimiklerinizi daha net görmek için',
    highlight: 'bakış açısını değiştirir',
    variant: 'safe',
  },
  DHT4_WORD_ATTENTION: {
    line1: '3. Mama veya gezme gibi bilinen bir kelimeyi duyunca',
    highlight: 'tüm dikkatiyle odaklanır',
    variant: 'info',
  },
  DHT5_PAYOFF: {
    line1: 'Bu tatlı hareket köpeğinizin sizi',
    highlight: 'can kulağıyla dinlediğini gösterir',
    variant: 'safe',
  },
  DHT6_CLINICAL_WARNING: {
    line1: 'Baş sürekli eğik kalırsa veya denge kaybı varsa',
    highlight: 'mutlaka veteriner hekime danışın!',
    variant: 'warning',
  },
  DHT7_INTERACTIVE_CTA: {
    line1: 'Köpeğiniz en çok hangi kelimeyi duyunca başını eğiyor?',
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

function drawSoundArcs(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  color: string = P.teal,
  dir: 1 | -1 = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(x, y);
    c.scale(dir, 1);
    for (let i = 0; i < 3; i++) {
      const phase = ((t * 2.2 + i * 0.33) % 1);
      const radius = 26 + i * 24 + phase * 14;
      c.strokeStyle = color;
      c.lineWidth = 4.5;
      c.lineCap = 'round';
      c.globalAlpha = 0.85 * (1 - phase * 0.6);
      c.beginPath();
      c.arc(0, 0, radius, -0.58, 0.58);
      c.stroke();
    }
  });
}

// ============================================================================
// SCENE 1 — DHT1_HOOK (0.00 – 5.73s)
// "Köpeğiniz size bakarken başını yana eğiyorsa, bunun arkasında üç ilginç sebep var."
// ============================================================================
function renderDHT1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 5.73);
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

    const ownerPose = evaluateHumanMotion('pointing', t, ['lookAtCat', 'blink'], 0.55, 'happiness');
    drawAnimatedVetNotHuman(c, 320, floorY + 10, 1.54, 1, ownerPose);

    // Sound ripple gently leaving owner toward dog
    drawSoundArcs(c, 425, floorY - 315, t, P.gold, 1);

    const dogPose = evaluateDogMotion('headTilt', t, 'curiosity', { lookX: -0.35, lookY: -0.25 });
    dogPose.headTilt = 0.28 + Math.sin(t * 2.2) * 0.08;
    const anchors = drawAnimatedVetNotDog(c, 710, floorY + 12, 1.48, -1, dogPose);

    // Floating question badge cleanly positioned above space between owner's hand & dog's head
    const bob = Math.sin(t * 3.8) * 6;
    withSafeContext(c, (qb) => {
      qb.translate(540, Math.min(anchors.headWorld.y - 125, floorY - 415) + bob);
      drawInkCard(qb, -155, -36, 310, 72, 20, P.gold, P.ink, 4, 6);
      qb.fillStyle = P.ink;
      mcText(qb, 'NEDEN BAŞINI EĞER?', 0, 1, style, 900, 23);
    });
  });

  const pop = backOut(clamp(sceneP * 4.5 + 0.24));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 342);
    c.scale(pop, pop);
    drawInkCard(c, -430, -88, 860, 176, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'KÖPEĞİNİZ BAŞINI YANA EĞİYORSA', 0, -32, style, 900, 29);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Bunun Arkasında 3 İlginç Sebep Var!', 0, 28, style, 900, 34);
  });

  drawTopSceneTag(ctx, 'KÖPEK DAVRANIŞ REHBERİ', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — DHT2_SOUND_LOCALIZE (5.73 – 10.96s)
// "İlk olarak, sesinizin nereden geldiğini ve tonunuzu daha net duymak istemesidir."
// ============================================================================
function renderDHT2SoundLocalize(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 5.73) / (10.96 - 5.73));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 125, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '1. SEBEP · SES YÖNÜ VE TONU', 0, -77, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Kulak açısını ayarlayarak sesinizin nereden geldiğini', 0, 8, style, 800, 23);
      mc.fillStyle = '#0F766E';
      mcText(mc, 've ses tonunuzu daha net ayırt etmeye çalışır.', 0, 56, style, 900, 24);
    });

    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.45, 'happiness');
    drawAnimatedVetNotHuman(c, 315, floorY + 10, 1.52, 1, ownerPose);

    drawSoundArcs(c, 420, floorY - 305, t, P.teal, 1);

    const dogPose = evaluateDogMotion('headTilt', t, 'curiosity', { lookX: -0.35, lookY: -0.25 });
    dogPose.headTilt = 0.25 + Math.sin(t * 2.4) * 0.08;
    dogPose.earPerk = -0.3;
    const anchors = drawAnimatedVetNotDog(c, 705, floorY + 12, 1.5, -1, dogPose);

    renderScientificGraphic(
      c,
      {
        type: 'soundWave',
        startTime: 0,
        endTime: 10,
        x: anchors.headWorld.x - 12,
        y: anchors.headWorld.y - 26,
        scale: 0.95,
        color: P.teal,
        opacity: 0.72,
      },
      t
    );
  });

  if (t < 6.07) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 5.73) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '1. SES YÖNÜ & TONU', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — DHT3_VISION_ANGLE (10.96 – 16.67s)
// "İkincisi, yüzünüzü ve mimiklerinizi daha net görmek için bakış açısını değiştirmesidir."
// ============================================================================
function renderDHT3VisionAngle(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 10.96) / (16.67 - 10.96));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const clearAngle = t >= 13.5;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 785, floorY, 190, 168);
    drawWallClockAsset(c, 880, floorY - 365, 48);
    drawWallFrameAsset(c, 150, floorY - 360, 155, 122, P.creamWarm, 'paw');
    drawPlantAsset(c, 130, floorY, 0.85);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Top 2-panel comparison card: Straight angle vs Tilted open view
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -134, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '2. SEBEP · YÜZÜNÜZÜ DAHA NET GÖRME', 0, -105, style, 900, 26);

      // Left panel: straight view partially occluded by snout
      drawInkCard(
        mc,
        -385,
        -52,
        372,
        186,
        22,
        !clearAngle ? '#FEF3C7' : '#F8FAFC',
        !clearAngle ? '#D97706' : '#CBD5E1',
        !clearAngle ? 4.5 : 3,
        5
      );
      mc.fillStyle = '#B45309';
      mcText(mc, 'DÜZ BAKIŞ', -199, -14, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Burun hizası alt görüşü', -199, 36, style, 700, 19);
      mcText(mc, 'kısmen kapatabilir', -199, 68, style, 700, 19);

      // Right panel: tilted view sees mouth & expressions clearly
      drawInkCard(
        mc,
        13,
        -52,
        372,
        186,
        22,
        clearAngle ? '#ECFDF5' : '#F8FAFC',
        clearAngle ? '#0F766E' : '#CBD5E1',
        clearAngle ? 4.5 : 3,
        5
      );
      drawCheckBadgeIcon(mc, 63, -14, 18, '#10B981');
      mc.fillStyle = '#0F766E';
      mcText(mc, 'BAŞ EĞİK AÇI', 216, -14, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Ağız ve yüz mimikleri', 199, 36, style, 800, 19);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'çok daha net görünür!', 199, 68, style, 900, 20);
    });

    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.4, 'happiness');
    drawAnimatedVetNotHuman(c, 320, floorY + 10, 1.52, 1, ownerPose);

    const dogPose = evaluateDogMotion('headTilt', t, 'curiosity', { lookX: -0.4, lookY: -0.35 });
    dogPose.headTilt = 0.34;
    const anchors = drawAnimatedVetNotDog(c, 700, floorY + 12, 1.48, -1, dogPose);

    // Dotted sightline from dog eye toward owner smiling face
    c.save();
    c.strokeStyle = clearAngle ? '#10B981' : P.gold;
    c.lineWidth = 4;
    c.setLineDash([10, 10]);
    c.globalAlpha = 0.78;
    c.beginPath();
    c.moveTo(anchors.headWorld.x - 18, anchors.headWorld.y - 12);
    c.lineTo(395, floorY - 315);
    c.stroke();
    c.restore();
  });

  if (t < 11.30) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 10.96) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '2. BAKIŞ AÇISI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — DHT4_WORD_ATTENTION (16.67 – 23.25s)
// "Üçüncüsü ise, mama veya gezme gibi bilinen bir kelimeyi duyunca dikkat kesilmesidir."
// ============================================================================
function renderDHT4WordAttention(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 16.67) / (23.25 - 16.67));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const mamaHighlight = t >= 17.8 && t < 19.3;
  const walkHighlight = t >= 19.3;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 130, floorY, 0.95);
    drawPlantAsset(c, 225, floorY, 0.8);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -134, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '3. SEBEP · BİLİNEN KELİME & DİKKAT', 0, -105, style, 900, 26);

      // Word chips: "MAMA?" and "GEZME?"
      drawInkCard(
        mc,
        -345,
        -42,
        320,
        106,
        22,
        mamaHighlight ? '#FEF3C7' : '#F8FAFC',
        mamaHighlight ? '#D97706' : P.teal,
        mamaHighlight ? 5 : 3.5,
        5
      );
      mc.fillStyle = mamaHighlight ? '#B45309' : P.ink;
      mcText(mc, '"MAMA?"', -185, 12, style, 900, 32);

      drawInkCard(
        mc,
        25,
        -42,
        320,
        106,
        22,
        walkHighlight ? '#ECFDF5' : '#F8FAFC',
        walkHighlight ? '#0F766E' : P.teal,
        walkHighlight ? 5 : 3.5,
        5
      );
      mc.fillStyle = walkHighlight ? '#0F766E' : P.ink;
      mcText(mc, '"GEZME?"', 185, 12, style, 900, 32);

      mc.fillStyle = P.ink;
      mcText(mc, 'Tanıdığı kelimeyi duyduğunda odaklanma artar', 0, 108, style, 800, 23);
    });

    const ownerPose = evaluateHumanMotion('pointing', t, ['lookAtCat', 'blink'], 0.5, 'happiness');
    drawAnimatedVetNotHuman(c, 320, floorY + 10, 1.52, 1, ownerPose);

    const dogPose = evaluateDogMotion('alertSit', t, 'surprise', { lookX: -0.35, lookY: -0.25 });
    dogPose.headTilt = 0.26;
    dogPose.earPerk = -0.32;
    const anchors = drawAnimatedVetNotDog(c, 705, floorY + 12, 1.48, -1, dogPose);

    renderScientificGraphic(
      c,
      {
        type: 'neuralSignal',
        startTime: 0,
        endTime: 10,
        x: anchors.headWorld.x,
        y: anchors.headWorld.y - 68,
        scale: 0.9,
        color: P.gold,
        opacity: 0.78,
      },
      t
    );
  });

  if (t < 17.01) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 16.67) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, '3. KELİME ODAKLANMASI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — DHT5_PAYOFF (23.25 – 28.40s)
// "Yani bu tatlı hareket, köpeğinizin sizi duyabildiği kulağıyla dinlediğini gösterir."
// ============================================================================
function renderDHT5Payoff(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 23.25) / (28.40 - 23.25));
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 535, floorY, 465, 220);
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 220, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -135, 850, 270, 32, '#FFFFFF', '#0F766E', 5, 9);
      drawInkCard(mc, -385, -106, 770, 56, 16, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'ÖZET · SİZİ DİKKATLE DİNLİYOR', 0, -77, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Anlık baş eğme, köpeğinizin size odaklanıp', 0, 8, style, 800, 24);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'sizi can kulağıyla dinlediğinin tatlı bir işaretidir.', 0, 56, style, 900, 24);
    });

    const ownerPose = evaluateHumanMotion('bendDown', t, ['lookAtCat', 'blink'], 0.7, 'happiness');
    drawAnimatedVetNotHuman(c, 355, floorY + 10, 1.54, 1, ownerPose);

    const dogPose = evaluateDogMotion('happyWag', t, 'happiness', { lookX: -0.35, lookY: -0.25 });
    dogPose.headTilt = 0.14 + Math.sin(t * 2.8) * 0.06;
    drawAnimatedVetNotDog(c, 675, floorY + 12, 1.5, -1, dogPose);

    drawHeartIcon(c, 515, floorY - 335 + Math.sin(t * 3.8) * 7, 32, '#F43F5E', P.ink, 0.94);
    drawHeartIcon(c, 575, floorY - 385 + Math.cos(t * 4.2) * 6, 22, P.gold, P.ink, 0.9);
  });

  if (t < 23.59) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 23.25) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'İLETİŞİM & DİKKAT', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — DHT6_CLINICAL_WARNING (28.40 – 34.58s)
// "Ancak başı sürekli eğik kalırsa veya denge kaybı varsa mutlaka veteriner hekim onaylıdır."
// ============================================================================
function renderDHT6ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 34.58 - 28.40;
  const sceneP = clamp((t - 28.40) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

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
      drawInkCard(cc, -430, -148, 860, 296, 30, P.white, '#DC2626', 5, 8);

      cc.fillStyle = '#FEF2F2';
      cc.strokeStyle = '#DC2626';
      cc.lineWidth = 4;
      roundedRectPath(cc, -388, -60, 112, 112, 24);
      cc.fill();
      cc.stroke();
      drawWarningBadgeIcon(cc, -332, -4, 34, '#DC2626');

      cc.textAlign = 'left';
      cc.textBaseline = 'middle';
      cc.fillStyle = '#DC2626';
      cc.font = fontStr(style, 900, 29);
      cc.fillText('NE ZAMAN VETERİNER GEREKİR?', -246, -86);

      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 800, 24);
      cc.fillText('• Baş sürekli tek tarafa eğik kalıyorsa', -246, -24);
      cc.fillText('• Denge kaybı veya kulak kaşıntısı varsa', -246, 26);

      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 900, 24);
      cc.fillText('Kulak veya denge için veteriner hekime danışın!', -246, 88);
    });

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

    renderContactShadow(c, 395, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 395, floorY, 1.48, t);

    const dogPose = evaluateDogMotion('sitCalm', t, 'discomfort', { lookX: -0.35, lookY: -0.2 });
    dogPose.headTilt = 0.36; // persistent clinical head tilt contrast
    drawAnimatedVetNotDog(c, 695, floorY + 6, 1.46, -1, dogPose);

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

  if (t < 28.74) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 28.40) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KLİNİK UYARI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — DHT7_INTERACTIVE_CTA (34.58 – 39.62775s)
// "Köpeğinizin en çok hangi kelimeyi duyunca başını yana eğiyor? Yorumlarda yazın."
// ============================================================================
function renderDHT7InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 39.62775 - 34.58;
  const sceneP = clamp((t - 34.58) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const leftHighlight = t < 37.1;
  const rightHighlight = t >= 37.1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'minimalCabinet');
    drawFloorLampAsset(c, 135, floorY, 0.92);
    drawPlantAsset(c, 220, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KÖPEĞİNİZ HANGİ KELİMEDE?', 0, -28, style, 900, 30);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Yazın!', 0, 30, style, 900, 38);
    });

    // Left pedestal card: 1. MAMA / ÖDÜL
    const lScale = leftHighlight ? 1.07 : 1.0;
    withSafeContext(c, (lc) => {
      lc.translate(310, 815);
      lc.scale(lScale, lScale);
      drawInkCard(
        lc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        leftHighlight ? '#D97706' : P.ink,
        leftHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      lc.fillStyle = P.ink;
      mcText(lc, '1. MAMA / ÖDÜL', 0, -206, style, 900, 27);

      const lDogPose = evaluateDogMotion('headTilt', t, 'curiosity', { lookX: 0.25, lookY: -0.2 });
      lDogPose.headTilt = 0.26;
      drawAnimatedVetNotDog(lc, 0, 210, 1.38, 1, lDogPose);
    });

    // Right pedestal card: 2. GEZME / OYUN
    const rScale = rightHighlight ? 1.07 : 1.0;
    withSafeContext(c, (rc) => {
      rc.translate(770, 815);
      rc.scale(rScale, rScale);
      drawInkCard(
        rc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        rightHighlight ? '#0F766E' : P.ink,
        rightHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      rc.fillStyle = '#FFFFFF';
      mcText(rc, '2. GEZME / OYUN', 0, -206, style, 900, 27);

      const rDogPose = evaluateDogMotion('happyWag', t, 'happiness', { lookX: -0.25, lookY: -0.2 });
      rDogPose.headTilt = -0.22;
      drawAnimatedVetNotDog(rc, 0, 210, 1.38, -1, rDogPose);
    });
  });

  if (sceneP > 0.92) {
    const lp = clamp((sceneP - 0.92) / 0.08);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.35;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 34.92) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 34.58) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KÖPEĞİN HANGİ KELİMEDE?', P.teal, '#FFFFFF', style);
}

export function renderDogHeadTiltScene(
  ctx: CanvasRenderingContext2D,
  sceneId: DogHeadTiltSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'DHT1_HOOK':
      renderDHT1Hook(ctx, progress, t, style);
      break;
    case 'DHT2_SOUND_LOCALIZE':
      renderDHT2SoundLocalize(ctx, progress, t, style);
      break;
    case 'DHT3_VISION_ANGLE':
      renderDHT3VisionAngle(ctx, progress, t, style);
      break;
    case 'DHT4_WORD_ATTENTION':
      renderDHT4WordAttention(ctx, progress, t, style);
      break;
    case 'DHT5_PAYOFF':
      renderDHT5Payoff(ctx, progress, t, style);
      break;
    case 'DHT6_CLINICAL_WARNING':
      renderDHT6ClinicalWarning(ctx, progress, t, style);
      break;
    case 'DHT7_INTERACTIVE_CTA':
      renderDHT7InteractiveCta(ctx, progress, t, style);
      break;
  }
}

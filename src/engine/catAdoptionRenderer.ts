import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawCarrierAsset,
  drawClinicCabinetAsset,
  drawDoorwayAsset,
  drawExamLampAsset,
  drawExamTableAsset,
  drawFloorLampAsset,
  drawHomeDecorBackdrop,
  drawLitterBoxAsset,
  drawPetBowlAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawScratchingPostAsset,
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
import type { CatAdoptionSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_ADOPTION_SCENE_SET = new Set<string>([
  'CA1_HOOK',
  'CA2_HOME_PREP',
  'CA3_HOME_HAZARDS',
  'CA4_FIRST_VET',
  'CA5_GRADUAL_INTRO',
  'CA6_BUDGET_CARE',
  'CA7_ADOPT_NOT_SHOP',
  'CA8_INTERACTIVE_CTA',
]);

export function isCatAdoptionScene(sceneId: SceneId): sceneId is CatAdoptionSceneId {
  return CAT_ADOPTION_SCENE_SET.has(sceneId);
}

export const CAT_ADOPTION_BOTTOM_CALLOUTS: Record<
  CatAdoptionSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CA1_HOOK: {
    line1: 'Kedi sahiplenmek büyük mutluluktur;',
    highlight: 'ancak en az 15 yıllık bir sorumluluktur',
    variant: 'info',
  },
  CA2_HOME_PREP: {
    line1: 'Eve gelmeden önce hazır olmalı:',
    highlight: 'kum kabı · taşıma çantası · pencere filesi',
    variant: 'safe',
  },
  CA3_HOME_HAZARDS: {
    line1: 'Zehirli ev bitkilerini ve yutulabilecek',
    highlight: 'küçük eşyaları mutlaka ortadan kaldırın',
    variant: 'warning',
  },
  CA4_FIRST_VET: {
    line1: 'İlk günlerde genel muayene, parazit ve',
    highlight: 'aşı planı için veteriner hekime gidin',
    variant: 'safe',
  },
  CA5_GRADUAL_INTRO: {
    line1: 'Evde başka dostunuz varsa ilk hafta',
    highlight: 'ayrı bir odada yavaşça tanıştırın',
    variant: 'info',
  },
  CA6_BUDGET_CARE: {
    line1: 'Düzenli bakım, kısırlaştırma ve',
    highlight: 'acil sağlık giderleri için bütçe ayırın',
    variant: 'info',
  },
  CA7_ADOPT_NOT_SHOP: {
    line1: 'Mümkünse satın almak yerine',
    highlight: 'barınaktan veya sokaktan sahiplenin',
    variant: 'safe',
  },
  CA8_INTERACTIVE_CTA: {
    line1: 'Sizin kedinizle ilk gününüz nasıldı?',
    highlight: 'Yorumlarda paylaşın!',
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

function drawProhibitionBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.strokeStyle = '#DC2626';
    c.lineWidth = Math.max(6, radius * 0.18);
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-radius * 0.68, -radius * 0.68);
    c.lineTo(radius * 0.68, radius * 0.68);
    c.stroke();
  });
}

function drawHeartIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill = '#F43F5E'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(size, size);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8 / Math.max(0.5, size);
    c.beginPath();
    c.moveTo(0, 12);
    c.bezierCurveTo(-18, -2, -22, -18, -10, -22);
    c.bezierCurveTo(-3, -24, 0, -16, 0, -12);
    c.bezierCurveTo(0, -16, 3, -24, 10, -22);
    c.bezierCurveTo(22, -18, 18, -2, 0, 12);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawMiniSafetyNetBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  active: boolean
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = active ? '#ECFDF5' : '#F1F5F9';
    c.strokeStyle = active ? '#0F766E' : '#94A3B8';
    c.lineWidth = 2.6;
    roundedRectPath(c, -22, -18, 44, 36, 7);
    c.fill();
    c.stroke();

    c.strokeStyle = active ? '#0F766E' : '#94A3B8';
    c.lineWidth = 1.8;
    for (const gx of [-10, 0, 10]) {
      c.beginPath();
      c.moveTo(gx, -16);
      c.lineTo(gx, 16);
      c.stroke();
    }
    for (const gy of [-7, 0, 7]) {
      c.beginPath();
      c.moveTo(-20, gy);
      c.lineTo(20, gy);
      c.stroke();
    }
  });
}

function drawToxicLilyPlant(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 4, 48, 10, 0.16);

    // Terracotta pot
    c.fillStyle = '#D97706';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-34, -56);
    c.lineTo(34, -56);
    c.lineTo(24, 0);
    c.lineTo(-24, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Pot rim
    c.fillStyle = '#F59E0B';
    roundedRectPath(c, -38, -66, 76, 14, 6);
    c.fill();
    c.stroke();

    // Long lily leaves
    c.fillStyle = '#15803D';
    for (const [ang, len] of [
      [-0.55, 86],
      [-0.18, 96],
      [0.24, 92],
      [0.62, 82],
    ]) {
      withSafeContext(c, (lc) => {
        lc.translate(0, -64);
        lc.rotate(ang);
        lc.beginPath();
        lc.moveTo(0, 0);
        lc.quadraticCurveTo(-14, -len * 0.55, 0, -len);
        lc.quadraticCurveTo(14, -len * 0.55, 0, 0);
        lc.fill();
        lc.stroke();
      });
    }

    // White trumpet lily bloom + yellow pollen anthers (distinctive toxic lily silhouette)
    c.fillStyle = '#FFFFFF';
    for (const [fx, fy, rot] of [
      [-18, -142, -0.35],
      [20, -138, 0.35],
    ]) {
      withSafeContext(c, (fc) => {
        fc.translate(fx, fy);
        fc.rotate(rot);
        fc.beginPath();
        fc.moveTo(0, 16);
        fc.quadraticCurveTo(-22, -6, -16, -24);
        fc.quadraticCurveTo(0, -14, 16, -24);
        fc.quadraticCurveTo(22, -6, 0, 16);
        fc.closePath();
        fc.fill();
        fc.stroke();
        c.fillStyle = '#FACC15';
        fc.beginPath();
        fc.arc(0, -10, 4.5, 0, Math.PI * 2);
        fc.fill();
        fc.fillStyle = '#FFFFFF';
      });
    }
  });
}

function drawSmallSwallowHazards(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Yarn / string spool + loose thread coil
    c.fillStyle = '#F43F5E';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;
    c.beginPath();
    c.arc(-34, -8, 28, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(-34, -8, 17, 0.3, Math.PI * 1.4);
    c.stroke();

    c.strokeStyle = '#E11D48';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-10, 6);
    c.bezierCurveTo(18, 22, 42, -16, 62, 12);
    c.stroke();

    // Hair tie / elastic band
    c.strokeStyle = '#7C3AED';
    c.lineWidth = 7;
    c.beginPath();
    c.ellipse(36, -34, 22, 14, 0.3, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = P.ink;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(36, -34, 25, 17, 0.3, 0, Math.PI * 2);
    c.stroke();

    // Small loose button / coin
    c.fillStyle = P.gold;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.8;
    c.beginPath();
    c.arc(24, 34, 15, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

// ============================================================================
// SCENE 1 — CA1_HOOK (0.00 – 5.58s)
// "Kedi sahiplenmek büyük bir mutluluktur; ancak en az on beş yıllık bir sorumluluktur."
// ============================================================================
function renderCA1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 5.58);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);
  const isSecondHalf = t >= 2.5;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'bookshelfCorner');
    drawPlantAsset(c, 220, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    // Owner smiling gently & greeting their new cat
    const ownerPose = evaluateHumanMotion('petCat', t, ['lookAtCat', 'blink'], 0.52, 'happiness');
    drawAnimatedVetNotHuman(c, 360, floorY + 8, 1.54, 1, ownerPose);

    // Happy cat beside owner
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink', 'earTwitch'], {
      expression: 'happiness',
      gazeX: -0.45,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, 645, floorY + 12, 1.78, -1, catPose);

    // Floating heart above cat & owner
    const heartBob = Math.sin(t * 3.8) * 7;
    drawHeartIcon(c, 515, floorY - 295 + heartBob, 1.35, '#FB7185');

    // Bottom 15+ year timeline bar appearing cleanly on the second clause
    if (isSecondHalf) {
      const tp = backOut(clamp((t - 2.5) / 0.45));
      withSafeContext(c, (tc) => {
        tc.translate(W / 2, 742);
        tc.scale(tp, tp);
        drawInkCard(tc, -370, -48, 740, 96, 24, '#FFFFFF', P.teal, 4.5, 6);
        drawInkCard(tc, -348, -32, 150, 64, 16, P.teal, P.ink, 3, 0);
        tc.fillStyle = '#FFFFFF';
        mcText(tc, '1. GÜN', -273, 1, style, 900, 24);

        // Progress bar across lifespan
        tc.fillStyle = '#E2E8F0';
        roundedRectPath(tc, -180, -10, 360, 20, 10);
        tc.fill();
        const fillP = clamp((t - 2.5) / 2.2);
        tc.fillStyle = P.gold;
        roundedRectPath(tc, -180, -10, 360 * fillP, 20, 10);
        tc.fill();

        drawInkCard(tc, 198, -32, 150, 64, 16, P.gold, P.ink, 3, 0);
        tc.fillStyle = P.ink;
        mcText(tc, '15+ YIL', 273, 1, style, 900, 25);
      });
    }
  });

  // First-frame Hook Banner
  const pop = backOut(clamp(sceneP * 4.5 + 0.24));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 340);
    c.scale(pop, pop);
    drawInkCard(c, -435, -88, 870, 176, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'KEDİ SAHİPLENMEDEN ÖNCE', 0, -34, style, 900, 28);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'En Az 15 Yıllık Bir Sorumluluk!', 0, 26, style, 900, 38);
  });

  drawTopSceneTag(ctx, 'KEDİ SAHİPLENME REHBERİ', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CA2_HOME_PREP (5.58 – 10.90s)
// "Eve gelmeden önce kum kabı, taşıma çantası ve pencere filesi hazır olmalıdır."
// ============================================================================
function renderCA2HomePrep(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 5.58) / (10.9 - 5.58));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  const litterReady = t >= 6.8;
  const carrierReady = t >= 7.8;
  const netReady = t >= 9.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 800, floorY, 190, 170);
    drawWallClockAsset(c, 895, floorY - 265, 48);
    drawFloorLampAsset(c, 120, floorY, 0.92);
    drawPlantAsset(c, 195, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 490, 48);

    // Pre-arrival checklist card
    const pop = backOut(clamp(sceneP * 4.0 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2 - 42, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -360, -180, 720, 360, 30, '#FFFFFF', P.ink, 5, 8);
      drawInkCard(mc, -330, -152, 660, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'EVE GELMEDEN ÖNCE HAZIRLAYIN', 0, -123, style, 900, 24);

      const items = [
        { label: '1. Kum Kabı & Kürek', done: litterReady, y: -56 },
        { label: '2. Sağlam Taşıma Çantası', done: carrierReady, y: 24 },
        { label: '3. Pencere Güvenlik Filesi', done: netReady, y: 104 },
      ];
      for (const it of items) {
        drawInkCard(
          mc,
          -330,
          it.y - 32,
          660,
          64,
          16,
          it.done ? '#ECFDF5' : '#F8FAFC',
          it.done ? '#0F766E' : '#CBD5E1',
          3.5,
          0
        );
        if (it.done) {
          drawCheckBadgeIcon(mc, -288, it.y, 18, '#10B981');
        } else {
          mc.strokeStyle = '#94A3B8';
          mc.lineWidth = 3;
          mc.beginPath();
          mc.arc(-288, it.y, 16, 0, Math.PI * 2);
          mc.stroke();
        }
        mc.textAlign = 'left';
        mc.fillStyle = it.done ? P.ink : '#64748B';
        mc.font = fontStr(style, 800, 24);
        mc.fillText(it.label, -252, it.y + 1);
        mc.textAlign = 'center';
        if (it.label.includes('Pencere')) {
          drawMiniSafetyNetBadge(mc, 290, it.y, it.done);
        }
      }
    });

    // Floor props: Litter box (left) & Carrier (right)
    drawLitterBoxAsset(c, 285, floorY + 12, 1.15);
    if (litterReady) {
      drawCheckBadgeIcon(c, 285, floorY - 98, 22, '#10B981');
    }

    drawCarrierAsset(c, 775, floorY + 12, 1.12);
    if (carrierReady) {
      drawCheckBadgeIcon(c, 775, floorY - 165, 22, '#10B981');
    }

    // Curious cat inspecting the carrier
    const catPose = evaluateCatMotion('sniff', t, ['tailSway', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: 0.45,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 530, floorY + 14, 1.62, 1, catPose);
  });

  if (t < 5.92) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 5.58) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'TEMEL EV HAZIRLIĞI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CA3_HOME_HAZARDS (10.90 – 15.50s)
// "Zehirli ev bitkilerini ve yutulabilecek küçük eşyaları ortadan kaldırın."
// ============================================================================
function renderCA3HomeHazards(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 10.9) / (15.5 - 10.9));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const plantHighlight = t >= 11.2;
  const smallObjHighlight = t >= 12.8;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'minimalCabinet');
    drawFloorLampAsset(c, 125, floorY, 0.94);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Hazard Warning Board
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 575);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -295, 860, 590, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -390, -262, 780, 66, 18, '#DC2626', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'EVDEKİ GİZLİ TEHLİKELERİ KALDIRIN', 0, -228, style, 900, 27);

      // Left hazard card: Toxic Lily Plant
      drawInkCard(
        mc,
        -390,
        -170,
        372,
        426,
        24,
        plantHighlight ? '#FEF2F2' : '#F8FAFC',
        plantHighlight ? '#DC2626' : '#CBD5E1',
        plantHighlight ? 4.5 : 3.5,
        6
      );
      drawToxicLilyPlant(mc, -204, 65, 1.15);
      drawProhibitionBadge(mc, -204, -30, 82);
      mc.fillStyle = '#B91C1C';
      mcText(mc, 'ZEHİRLİ BİTKİLER', -204, 136, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, 'Özellikle zambak türleri', -204, 180, style, 700, 20);
      mcText(mc, 'böbrekler için çok risklidir', -204, 212, style, 700, 20);

      // Right hazard card: Small Swallowable Objects
      drawInkCard(
        mc,
        18,
        -170,
        372,
        426,
        24,
        smallObjHighlight ? '#FEF2F2' : '#F8FAFC',
        smallObjHighlight ? '#DC2626' : '#CBD5E1',
        smallObjHighlight ? 4.5 : 3.5,
        6
      );
      drawSmallSwallowHazards(mc, 204, -22, 1.35);
      drawProhibitionBadge(mc, 204, -30, 82);
      mc.fillStyle = '#B91C1C';
      mcText(mc, 'KÜÇÜK EŞYALAR', 204, 136, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, 'İp, kurdele, saç tokası,', 204, 180, style, 700, 20);
      mcText(mc, 'düğme yutulabilir', 204, 212, style, 700, 20);
    });

    // Curious cat safely below looking up at the warning card
    const catPose = evaluateCatMotion('headTilt', t, ['tailSway', 'blink'], {
      expression: 'alert',
      gazeX: 0,
      gazeY: -0.4,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 14, 1.72, 1, catPose);
  });

  if (t < 11.24) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 10.9) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'EV GÜVENLİĞİ KONTROLÜ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CA4_FIRST_VET (15.50 – 20.50s)
// "İlk günlerde genel muayene, parazit ve aşı planı için veteriner hekime gidin."
// ============================================================================
function renderCA4FirstVet(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 15.5) / (20.5 - 15.5));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  const c1 = t >= 16.0;
  const c2 = t >= 17.2;
  const c3 = t >= 18.4;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1245;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 775, floorY - 220, 230, 220);
    drawExamLampAsset(c, 220, 0, floorY - 580);
    drawRugAsset(c, W * 0.5, floorY + 26, 380, 44);

    // Veterinary Plan Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 30, '#FFFFFF', P.teal, 5, 9);

      drawInkCard(mc, -385, -135, 770, 58, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'İLK GÜNLERDE VETERİNER MUAYENESİ', 0, -105, style, 900, 25);

      const steps = [
        { title: '1. GENEL MUAYENE', sub: 'Kilo, ateş, kulak & diş kontrolü', active: c1, x: -255 },
        { title: '2. PARAZİT KONTROLÜ', sub: 'İç ve dış parazit koruması', active: c2, x: 0 },
        { title: '3. AŞI TAKVİMİ', sub: 'Yaşa uygun bağışıklık planı', active: c3, x: 255 },
      ];

      for (const st of steps) {
        drawInkCard(
          mc,
          st.x - 118,
          -52,
          236,
          184,
          20,
          st.active ? '#ECFDF5' : '#F8FAFC',
          st.active ? '#0F766E' : '#CBD5E1',
          st.active ? 4 : 3,
          4
        );
        if (st.active) {
          drawCheckBadgeIcon(mc, st.x, -6, 20, '#10B981');
        }
        mc.fillStyle = st.active ? '#0F766E' : '#64748B';
        mcText(mc, st.title, st.x, 42, style, 900, 18);
        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 700, 17);
        const words = st.sub.split(' ');
        const mid = Math.ceil(words.length / 2);
        mc.fillText(words.slice(0, mid).join(' '), st.x, 80);
        mc.fillText(words.slice(mid).join(' '), st.x, 106);
      }
    });

    // Vet + Exam Table + Cat on Table
    const examAnchor = drawExamTableAsset(c, 620, floorY, 340, 200);
    renderContactShadow(c, 345, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 345, floorY, 1.48, t);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: -0.45,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(c, examAnchor.x + 12, examAnchor.y + 8, 1.5, -1, catPose);

    renderSoftDirectionalLight(
      c,
      260,
      420,
      520,
      'rgba(255, 248, 230, 0.10)',
      'rgba(167, 243, 208, 0.04)'
    );
  });

  if (t < 15.84) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 15.5) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'İLK VETERİNER KONTROLÜ', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CA5_GRADUAL_INTRO (20.50 – 25.25s)
// "Evde başka dostunuz varsa ilk hafta ayrı bir odada yavaşça tanıştırın."
// ============================================================================
function renderCA5GradualIntro(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 20.5) / (25.25 - 20.5));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawCabinetAsset(c, 65, floorY, 180, 160);
    drawWallFrameAsset(c, 80, 740, 150, 118, P.mint, 'paw');
    drawRugAsset(c, 285, floorY + 28, 240, 40);

    // Top explanation card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 378);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -112, 850, 224, 30, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -84, 770, 56, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'EVDE BAŞKA EVCİL DOSTUNUZ VARSA', 0, -55, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, 'İlk Hafta Ayrı Oda · Yavaş Tanışma', 0, 16, style, 900, 34);
      mc.fillStyle = P.teal;
      mcText(mc, 'Önce koku değişimi, sonra kontrollü görüşme', 0, 68, style, 800, 22);
    });

    // Cracked interior door separating the two rooms
    drawDoorwayAsset(c, 430, floorY - 565, 290, 565, 0.16, fontStr(style, 900, 26), {
      label: 'İLK HAFTA',
      textScale: 0.72,
      doorColor: '#93C5FD',
    });

    // Resident cat on the left sniffing curiously toward the door gap
    const residentPose = evaluateCatMotion('sniff', t, ['tailSway', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: 0.65,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(c, 280, floorY + 14, 1.68, 1, residentPose);

    // New cat inside separated room peeking calmly near the threshold
    const newCatPose = evaluateCatMotion('sit', t, ['blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: -0.65,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 815, floorY + 14, 1.54, -1, newCatPose);

    // Soft scent exchange pulse waves drifting across doorway threshold
    renderScientificGraphic(
      c,
      {
        type: 'scentParticles',
        startTime: 0,
        endTime: 10,
        x: 560,
        y: floorY - 120,
        scale: 1.05,
        color: P.teal,
        opacity: 0.6,
      },
      t
    );
  });

  if (t < 20.84) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 20.5) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KADEMELİ ALIŞTIRMA', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CA6_BUDGET_CARE (25.25 – 30.14s)
// "Düzenli bakım, kısırlaştırma ve acil sağlık giderleri için bütçe ayırın."
// ============================================================================
function renderCA6BudgetCare(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 25.25) / (30.14 - 25.25));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  const b1 = t >= 25.6;
  const b2 = t >= 26.8;
  const b3 = t >= 28.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 585, floorY, 435, 200);
    drawWallFrameAsset(c, 770, 880, 160, 125, P.creamWarm, 'hills');
    drawScratchingPostAsset(c, 155, floorY + 8, 1.15);
    drawPetBowlAsset(c, 345, floorY + 12, 'foodBowl');
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Budget Planning Board
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 505);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -235, 850, 470, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -385, -204, 770, 62, 18, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'UZUN VADELİ BAKIM & BÜTÇE PLANI', 0, -172, style, 900, 27);

      const rows = [
        {
          title: '1. DÜZENLİ BAKIM',
          sub: 'Kaliteli mama, kum ve rutin veteriner takibi',
          active: b1,
          bg: '#ECFDF5',
          border: '#0F766E',
          y: -112,
        },
        {
          title: '2. KISIRLAŞTIRMA',
          sub: 'Sağlık risklerini ve istenmeyen gebelikleri önler',
          active: b2,
          bg: '#EFF6FF',
          border: '#2563EB',
          y: 0,
        },
        {
          title: '3. ACİL SAĞLIK FONU',
          sub: 'Beklenmedik hastalık ve tedavilere karşı güvence',
          active: b3,
          bg: '#FFFBEB',
          border: P.gold,
          y: 112,
        },
      ];

      for (const r of rows) {
        drawInkCard(
          mc,
          -385,
          r.y,
          770,
          92,
          20,
          r.active ? r.bg : '#F8FAFC',
          r.active ? r.border : '#CBD5E1',
          r.active ? 4.5 : 3,
          4
        );
        if (r.active) {
          drawCheckBadgeIcon(mc, -330, r.y + 46, 22, r.border);
        }
        mc.textAlign = 'left';
        mc.fillStyle = r.active ? r.border : '#64748B';
        mc.font = fontStr(style, 900, 24);
        mc.fillText(r.title, -285, r.y + 30);
        mc.fillStyle = r.active ? P.ink : '#94A3B8';
        mc.font = fontStr(style, 700, 21);
        mc.fillText(r.sub, -285, r.y + 64);
        mc.textAlign = 'center';
      }
    });

    // Happy owner & cat standing comfortably together
    const ownerPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat', 'blink'], 0.45, 'happiness');
    drawAnimatedVetNotHuman(c, 745, floorY + 8, 1.5, -1, ownerPose);
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.4,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 535, floorY + 12, 1.66, 1, catPose);
  });

  if (t < 25.59) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 25.25) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'BAKIM & BÜTÇE PLANI', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 7 — CA7_ADOPT_NOT_SHOP (30.14 – 34.86s)
// "Ve mümkünse satın almak yerine barınaktan veya sokaktan sahiplenin."
// ============================================================================
function renderCA7AdoptNotShop(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 34.86 - 30.14;
  const sceneP = clamp((t - 30.14) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 130, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    // Warm "Satın Alma Sahiplen" Feature Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -148, 850, 296, 32, '#FFFFFF', '#0F766E', 5, 9);

      drawInkCard(mc, -385, -118, 770, 58, 16, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'SATIN ALMAK YERİNE YUVA OLUN', 0, -88, style, 900, 26);

      mc.fillStyle = P.ink;
      mcText(mc, 'Barınaktan veya Sokaktan Sahiplenin', 0, 10, style, 900, 34);

      drawInkCard(mc, -340, 58, 680, 56, 16, '#ECFDF5', '#0F766E', 3, 0);
      mc.fillStyle = '#0F766E';
      mcText(mc, 'Bir cana sıcak ve güvenli bir ömür kazandırın', 0, 86, style, 800, 23);
    });

    // Owner kneeling/welcoming two rescue cats
    const ownerPose = evaluateHumanMotion('petCat', t, ['lookAtCat', 'blink'], 0.6, 'happiness');
    drawAnimatedVetNotHuman(c, 335, floorY + 8, 1.54, 1, ownerPose);

    const cat1Pose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.45,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, 585, floorY + 12, 1.66, -1, cat1Pose);

    const cat2Pose = evaluateCatMotion('headTilt', t + 0.6, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: -0.5,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 780, floorY + 14, 1.48, -1, cat2Pose);

    drawHeartIcon(c, 585, floorY - 260 + Math.sin(t * 3.5) * 6, 1.25, '#F43F5E');

    // Clean footer disclaimer strip safely below subtitles (y = 1656)
    drawInkCard(c, 84, 1656, 912, 74, 16, P.cream, P.ink, 3, 0);
    c.fillStyle = P.ink;
    mcText(
      c,
      'Genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekime başvurun.',
      W * 0.5,
      1694,
      style,
      700,
      22
    );
  });

  if (t < 30.48) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 30.14) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SATIN ALMA, SAHİPLEN', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 8 — CA8_INTERACTIVE_CTA (34.86 – 38.922438s)
// "Sizin kedinizle ilk gününüz nasıldı? Yorumlarda paylaşın."
// ============================================================================
function renderCA8InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 38.922438 - 34.86;
  const sceneP = clamp((t - 34.86) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const leftHighlight = t >= 35.4 && t < 37.1;
  const rightHighlight = t >= 37.1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 220, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Interactive Question Header Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZLE İLK GÜNÜNÜZ NASILDI?', 0, -28, style, 900, 29);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Paylaşın!', 0, 30, style, 900, 38);
    });

    // Left pedestal card: 1. HEMEN ALIŞTI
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
        leftHighlight ? '#0F766E' : P.ink,
        leftHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      lc.fillStyle = '#FFFFFF';
      mcText(lc, '1. HEMEN ALIŞTI', 0, -206, style, 900, 26);

      drawHeartIcon(lc, 0, -45, 1.35, '#FB7185');
      const happyCat = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: 0,
        gazeY: -0.2,
      });
      drawAnimatedVetNotCat(lc, 0, 222, 1.56, 1, happyCat);
    });

    // Right pedestal card: 2. ÖNCE SAKLANDI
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
        rightHighlight ? '#D97706' : P.ink,
        rightHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      rc.fillStyle = P.ink;
      mcText(rc, '2. ÖNCE SAKLANDI', 0, -206, style, 900, 26);

      drawCarrierAsset(rc, -68, 224, 0.72);
      const shyCat = evaluateCatMotion('headTilt', t, ['earTwitch', 'blink'], {
        expression: 'curiosity',
        gazeX: -0.35,
        gazeY: -0.2,
      });
      drawAnimatedVetNotCat(rc, 76, 222, 1.46, -1, shyCat);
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

  if (t < 35.2) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 34.86) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'İLK GÜN HİKAYENİZ', P.teal, '#FFFFFF', style);
}

export function renderCatAdoptionScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatAdoptionSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CA1_HOOK':
      renderCA1Hook(ctx, progress, t, style);
      break;
    case 'CA2_HOME_PREP':
      renderCA2HomePrep(ctx, progress, t, style);
      break;
    case 'CA3_HOME_HAZARDS':
      renderCA3HomeHazards(ctx, progress, t, style);
      break;
    case 'CA4_FIRST_VET':
      renderCA4FirstVet(ctx, progress, t, style);
      break;
    case 'CA5_GRADUAL_INTRO':
      renderCA5GradualIntro(ctx, progress, t, style);
      break;
    case 'CA6_BUDGET_CARE':
      renderCA6BudgetCare(ctx, progress, t, style);
      break;
    case 'CA7_ADOPT_NOT_SHOP':
      renderCA7AdoptNotShop(ctx, progress, t, style);
      break;
    case 'CA8_INTERACTIVE_CTA':
      renderCA8InteractiveCta(ctx, progress, t, style);
      break;
  }
}

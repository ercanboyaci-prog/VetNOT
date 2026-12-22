import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawExamLampAsset,
  drawFloorLampAsset,
  drawHomeDecorBackdrop,
  drawLitterBoxAsset,
  drawPetBowlAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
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
import type { CatFeedingSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_FEEDING_SCENE_SET = new Set<string>([
  'CF1_HOOK',
  'CF2_PORTION_AGE',
  'CF3_BOWL_LOCATION',
  'CF4_WATER_HYGIENE',
  'CF5_GRADUAL_CHANGE',
  'CF6_NO_HUMAN_FOOD',
  'CF7_CLINICAL_WARNING',
  'CF8_INTERACTIVE_CTA',
]);

export function isCatFeedingScene(sceneId: SceneId): sceneId is CatFeedingSceneId {
  return CAT_FEEDING_SCENE_SET.has(sceneId);
}

export const CAT_FEEDING_BOTTOM_CALLOUTS: Record<
  CatFeedingSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CF1_HOOK: {
    line1: 'Kedinizin sağlığı seçtiğiniz mamaya değil,',
    highlight: 'mamayı nasıl verdiğinize de bağlıdır',
    variant: 'info',
  },
  CF2_PORTION_AGE: {
    line1: 'Yaşına ve kısırlaştırma durumuna göre',
    highlight: 'günlük porsiyonu ölçerek verin',
    variant: 'safe',
  },
  CF3_BOWL_LOCATION: {
    line1: 'Bıyık stresini önlemek için geniş-sığ kap seçin,',
    highlight: 'kum kabından uzağa koyun',
    variant: 'safe',
  },
  CF4_WATER_HYGIENE: {
    line1: 'Kabını her gün yıkayın ve ayrı bir köşede',
    highlight: 'mutlaka taze su bulundurun',
    variant: 'safe',
  },
  CF5_GRADUAL_CHANGE: {
    line1: 'Mama değiştirirken eski ve yeni mamayı',
    highlight: 'bir haftada yavaşça karıştırın',
    variant: 'info',
  },
  CF6_NO_HUMAN_FOOD: {
    line1: 'Soğan, sarımsak, çikolata ve baharatlı',
    highlight: 'ev yemeklerini kesinlikle vermeyin!',
    variant: 'warning',
  },
  CF7_CLINICAL_WARNING: {
    line1: 'İştahsızlık 2 günden uzun sürerse',
    highlight: 'vakit kaybetmeden veteriner hekime danışın!',
    variant: 'warning',
  },
  CF8_INTERACTIVE_CTA: {
    line1: 'Sizin kediniz en çok kuru mamayı mı seviyor,',
    highlight: 'yoksa yaş mamayı mı? Yorumlarda yazın!',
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

function drawCrossBadgeIcon(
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
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = Math.max(3.5, radius * 0.24);
    c.lineCap = 'round';
    const d = radius * 0.36;
    c.beginPath();
    c.moveTo(-d, -d);
    c.lineTo(d, d);
    c.moveTo(d, -d);
    c.lineTo(-d, d);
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

function drawKibbleHeap(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  count: number,
  rx: number,
  ry: number,
  dualColor = false
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996;
      const rn = Math.sqrt((i + 0.4) / count);
      const px = Math.cos(a) * rn * rx;
      const py = Math.sin(a) * rn * ry;
      if (dualColor) {
        c.fillStyle = i % 2 === 0 ? '#B45309' : '#0F766E';
      } else {
        c.fillStyle = i % 3 === 0 ? '#92400E' : i % 2 === 0 ? '#B45309' : '#D97706';
      }
      c.strokeStyle = P.ink;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(px, py, 6.5, 4.8, (i % 4) * 0.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  });
}

function drawMeasuringScoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  tilt = -0.25
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.rotate(tilt);

    // Handle
    c.fillStyle = P.teal;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    roundedRectPath(c, 28, -10, 74, 20, 10);
    c.fill();
    c.stroke();

    // Cup
    c.fillStyle = '#CCFBF1';
    c.beginPath();
    c.moveTo(-38, -24);
    c.lineTo(34, -24);
    c.lineTo(26, 26);
    c.lineTo(-28, 26);
    c.closePath();
    c.fill();
    c.stroke();

    // Kibble inside scoop
    drawKibbleHeap(c, -2, -24, 9, 24, 7);

    // Measurement ticks
    c.strokeStyle = P.teal;
    c.lineWidth = 2.5;
    for (const ty of [-8, 4, 15]) {
      c.beginPath();
      c.moveTo(-14, ty);
      c.lineTo(4, ty);
      c.stroke();
    }
  });
}

function drawShallowWideBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1,
  color = '#F8FAFC'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 4, 86, 13, 0.16);
    drawKibbleHeap(c, 0, -24, 12, 46, 8);

    c.fillStyle = color;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-78, -22);
    c.lineTo(78, -22);
    c.lineTo(68, 0);
    c.lineTo(-68, 0);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = P.teal;
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-66, -11);
    c.lineTo(66, -11);
    c.stroke();
  });
}

function drawNarrowDeepBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 4, 48, 12, 0.16);
    drawKibbleHeap(c, 0, -56, 8, 20, 6);

    c.fillStyle = '#CBD5E1';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-36, -56);
    c.lineTo(36, -56);
    c.lineTo(44, 0);
    c.lineTo(-44, 0);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawWetFoodBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 4, 72, 13, 0.16);

    // Rich wet pate/chunks mound
    c.fillStyle = '#A16207';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, -26, 38, 14, 0, Math.PI, 0);
    c.fill();
    c.stroke();

    for (const [jx, jy] of [
      [-14, -32],
      [8, -34],
      [20, -28],
      [-4, -27],
    ]) {
      c.fillStyle = '#78350F';
      roundedRectPath(c, jx - 6, jy - 4, 12, 8, 3);
      c.fill();
    }

    // Glossy teal ceramic dish
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-64, -24);
    c.lineTo(64, -24);
    c.lineTo(54, 0);
    c.lineTo(-54, 0);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawToxicFoodIcon(
  ctx: CanvasRenderingContext2D,
  kind: 'onion' | 'garlic' | 'chocolate' | 'spicy',
  cx: number,
  cy: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;

    if (kind === 'onion') {
      c.fillStyle = '#C084FC';
      c.beginPath();
      c.moveTo(0, -32);
      c.bezierCurveTo(26, -18, 28, 22, 0, 26);
      c.bezierCurveTo(-28, 22, -26, -18, 0, -32);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = '#7E22CE';
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 2, 12, -0.8, 2.2);
      c.stroke();
    } else if (kind === 'garlic') {
      c.fillStyle = '#FEF3C7';
      c.beginPath();
      c.moveTo(0, -32);
      c.bezierCurveTo(22, -14, 24, 22, 0, 24);
      c.bezierCurveTo(-24, 22, -22, -14, 0, -32);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -28);
      c.lineTo(0, 22);
      c.stroke();
    } else if (kind === 'chocolate') {
      c.fillStyle = '#78350F';
      roundedRectPath(c, -24, -28, 48, 56, 7);
      c.fill();
      c.stroke();
      c.strokeStyle = '#451A03';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(0, 26);
      c.moveTo(-22, -8);
      c.lineTo(22, -8);
      c.moveTo(-22, 10);
      c.lineTo(22, 10);
      c.stroke();
    } else {
      // Spicy red chili pepper + steam
      c.fillStyle = '#EF4444';
      c.beginPath();
      c.moveTo(-18, -14);
      c.quadraticCurveTo(20, -24, 24, 24);
      c.quadraticCurveTo(0, 14, -18, -14);
      c.closePath();
      c.fill();
      c.stroke();
      c.strokeStyle = '#15803D';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-16, -14);
      c.quadraticCurveTo(-24, -26, -14, -30);
      c.stroke();
    }

    // Clean prohibition circle + slash
    c.strokeStyle = '#DC2626';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 0, 38, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(-26, -26);
    c.lineTo(26, 26);
    c.stroke();
  });
}

// ============================================================================
// SCENE 1 — CF1_HOOK (0.00 – 4.97s)
// "Kedinizin sağlığı sadece seçtiğiniz mamaya değil, mamayı nasıl verdiğinize de bağlıdır."
// ============================================================================
function renderCF1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.97);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 955, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    // Owner standing thoughtfully beside bowl with measuring scoop
    const ownerPose = evaluateHumanMotion('pointing', t, ['lookAtCat', 'blink'], 0.55, 'happiness');
    drawAnimatedVetNotHuman(c, 330, floorY + 8, 1.54, 1, ownerPose);

    drawShallowWideBowl(c, 505, floorY + 14, 1.1, '#FFFFFF');
    drawMeasuringScoop(c, 428, floorY - 120 + Math.sin(t * 3.5) * 6, 1.0, -0.35);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: -0.45,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 715, floorY + 12, 1.72, -1, catPose);

    // Floating badge cleanly ABOVE the owner's outstretched hand & clear of cat's ears/face
    const bob = Math.sin(t * 3.8) * 6;
    withSafeContext(c, (qc) => {
      qc.translate(605, floorY - 405 + bob);
      drawInkCard(qc, -160, -36, 320, 72, 20, P.gold, P.ink, 4, 6);
      qc.fillStyle = P.ink;
      mcText(qc, 'NASIL VERİLMELİ?', 0, 1, style, 900, 24);
    });
  });

  // First-frame Hook Banner
  const pop = backOut(clamp(sceneP * 4.5 + 0.24));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 340);
    c.scale(pop, pop);
    drawInkCard(c, -435, -88, 870, 176, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'SADECE MAMA MARKASI DEĞİL', 0, -34, style, 900, 28);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Mamayı Nasıl Verdiğiniz de Önemli!', 0, 26, style, 900, 36);
  });

  drawTopSceneTag(ctx, 'KEDİ BESLENME REHBERİ', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CF2_PORTION_AGE (4.97 – 8.83s)
// "Yaşına ve kısırlaştırma durumuna göre günlük porsiyonu ölçerek verin."
// ============================================================================
function renderCF2PortionAge(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 4.97) / (8.83 - 4.97));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  const p1 = t >= 5.2;
  const p2 = t >= 6.15;
  const p3 = t >= 7.25;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 130, floorY, 0.95);
    drawPlantAsset(c, 210, floorY, 0.8);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Portion Measurement Card
    const pop = backOut(clamp(sceneP * 4.0 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 475);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -185, 850, 370, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -385, -152, 770, 60, 18, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'GÜNLÜK PORSİYONU ÖLÇEREK VERİN', 0, -121, style, 900, 26);

      const factors = [
        { title: 'YAŞ', sub: 'Yavru · Yetişkin · Yaşlı', active: p1, x: -255 },
        { title: 'KISIRLAŞTIRMA', sub: 'Enerji ihtiyacı değişir', active: p2, x: 0 },
        { title: 'ÖLÇÜ KABI', sub: 'Göz kararı yerine gramaj', active: p3, x: 255 },
      ];

      for (const f of factors) {
        drawInkCard(
          mc,
          f.x - 118,
          -66,
          236,
          216,
          22,
          f.active ? '#ECFDF5' : '#F8FAFC',
          f.active ? '#0F766E' : '#CBD5E1',
          f.active ? 4.5 : 3,
          5
        );
        if (f.active) {
          drawCheckBadgeIcon(mc, f.x, -16, 22, '#10B981');
        }
        mc.fillStyle = f.active ? '#0F766E' : '#64748B';
        mcText(mc, f.title, f.x, 38, style, 900, 21);
        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 700, 18);
        const words = f.sub.split(' ');
        const mid = Math.ceil(words.length / 2);
        mc.fillText(words.slice(0, mid).join(' '), f.x, 82);
        mc.fillText(words.slice(mid).join(' '), f.x, 108);
      }
    });

    // Kitchen scale + portioned bowl on floor next to happy cat
    withSafeContext(c, (sc) => {
      sc.translate(360, floorY + 8);
      renderContactShadow(sc, 0, 4, 92, 14, 0.16);
      drawInkCard(sc, -88, -42, 176, 42, 12, '#E2E8F0', P.ink, 3.5, 0);
      drawInkCard(sc, -44, -30, 88, 22, 6, P.navy, P.ink, 2, 0);
      sc.fillStyle = '#34D399';
      mcText(sc, '55 g', 0, -18, style, 900, 16);
      drawShallowWideBowl(sc, 0, -42, 0.9, '#FFFFFF');
    });
    drawMeasuringScoop(c, 360, floorY - 145 + Math.sin(t * 4) * 5, 1.0, -0.2);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.45,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, 635, floorY + 12, 1.7, -1, catPose);
  });

  if (t < 5.31) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 4.97) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'ÖLÇÜLÜ PORSİYON', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CF3_BOWL_LOCATION (8.83 – 13.42s)
// "Bıyık stresini önlemek için geniş ve sığ kap seçin, kum kabından uzağa koyun."
// ============================================================================
function renderCF3BowlLocation(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 8.83) / (13.42 - 8.83));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const locationFocus = t >= 11.85;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 70, floorY, 185, 165);
    drawWallClockAsset(c, 165, 860, 48);
    drawWallFrameAsset(c, 815, 880, 160, 125, P.mint, 'leaf');
    drawRugAsset(c, 310, floorY + 26, 260, 42);

    // Top comparison card: Narrow/Deep vs Wide/Shallow bowl
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 505);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -225, 860, 450, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -390, -194, 780, 58, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'BIYIK STRESİNİ ÖNLEYEN KAP SEÇİMİ', 0, -164, style, 900, 25);

      // Left: Narrow Deep Bowl (Bad)
      drawInkCard(mc, -390, -114, 372, 308, 22, '#FEF2F2', '#DC2626', 4, 5);
      drawCrossBadgeIcon(mc, -340, -64, 18, '#DC2626');
      mc.fillStyle = '#B91C1C';
      mcText(mc, 'DAR & DERİN KAP', -182, -62, style, 900, 22);
      drawNarrowDeepBowl(mc, -204, 122, 1.3);
      mc.fillStyle = P.ink;
      mcText(mc, 'Bıyıklar kenara sürtünür', -204, 162, style, 700, 20);

      // Right: Wide Shallow Bowl (Good)
      drawInkCard(mc, 18, -114, 372, 308, 22, '#ECFDF5', '#0F766E', 4.5, 6);
      drawCheckBadgeIcon(mc, 68, -64, 18, '#10B981');
      mc.fillStyle = '#0F766E';
      mcText(mc, 'GENİŞ & SIĞ KAP', 222, -62, style, 900, 22);
      drawShallowWideBowl(mc, 204, 122, 1.25, '#FFFFFF');
      mc.fillStyle = P.ink;
      mcText(mc, 'Bıyıklar rahat, stres yok', 204, 162, style, 800, 20);
    });

    // Floor zone separation: Food bowl (left) <-> Safe Distance Arrow <-> Litter box (right)
    drawShallowWideBowl(c, 220, floorY + 14, 1.15, '#FFFFFF');
    drawLitterBoxAsset(c, 855, floorY + 14, 1.05);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.45,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 385, floorY + 14, 1.56, -1, catPose);

    // Distance indicator bar between food & litter
    withSafeContext(c, (dc) => {
      dc.translate(615, floorY - 75);
      const s = locationFocus ? 1.07 : 1.0;
      dc.scale(s, s);
      drawInkCard(dc, -145, -36, 290, 72, 18, locationFocus ? '#FEF3C7' : '#FFFFFF', P.ink, 3.5, 5);
      dc.fillStyle = P.ink;
      mcText(dc, 'KUMDAN UZAĞA KOYUN', 0, 1, style, 900, 20);
    });
  });

  if (t < 9.17) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 8.83) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'KAP SEÇİMİ & KONUM', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CF4_WATER_HYGIENE (13.42 – 17.51s)
// "Kabını her gün yıkayın ve ayrı bir köşede mutlaka taze su bulundurun."
// ============================================================================
function renderCF4WaterHygiene(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 13.42) / (17.51 - 13.42));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);
  const waterFocus = t >= 15.1;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 120, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Top 2-step hygiene & water card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 465);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 30, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(mc, -385, -134, 770, 58, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'HİJYEN & SU TÜKETİMİ', 0, -104, style, 900, 26);

      drawInkCard(mc, -385, -52, 372, 186, 22, '#ECFDF5', '#0F766E', 4, 5);
      drawCheckBadgeIcon(mc, -335, -4, 20, '#10B981');
      mc.fillStyle = '#0F766E';
      mcText(mc, 'HER GÜN YIKAYIN', -175, -2, style, 900, 23);
      mc.fillStyle = P.ink;
      mcText(mc, 'Yağ ve bakteri birikimini', -199, 54, style, 700, 20);
      mcText(mc, 've çene aknesini önler', -199, 86, style, 700, 20);

      drawInkCard(
        mc,
        13,
        -52,
        372,
        186,
        22,
        waterFocus ? '#EFF6FF' : '#F8FAFC',
        waterFocus ? '#2563EB' : P.teal,
        waterFocus ? 4.5 : 3.5,
        6
      );
      drawCheckBadgeIcon(mc, 63, -4, 20, '#2563EB');
      mc.fillStyle = '#1D4ED8';
      mcText(mc, 'AYRI KÖŞEDE TAZE SU', 218, -2, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Mamadan ayrı duran su', 199, 54, style, 700, 20);
      mcText(mc, 'daha çok su içmeye teşvik eder', 199, 86, style, 700, 19);
    });

    // Clean sparkling food bowl on left + separate fresh water bowl on right with cat drinking
    drawShallowWideBowl(c, 250, floorY + 14, 1.15, '#FFFFFF');
    // Subtle sparkle stars above clean bowl
    for (const [sx, sy] of [
      [205, floorY - 65],
      [295, floorY - 58],
    ]) {
      const pulse = 0.7 + Math.sin(t * 6 + sx) * 0.3;
      c.fillStyle = '#FACC15';
      c.beginPath();
      c.arc(sx, sy, 6 * pulse, 0, Math.PI * 2);
      c.fill();
    }

    drawPetBowlAsset(c, 745, floorY + 14, 'waterBowl', 1.25);
    const catPose = evaluateCatMotion('drinkWater', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: 0.45,
      gazeY: 0.4,
    });
    drawAnimatedVetNotCat(c, 535, floorY + 14, 1.72, 1, catPose);
  });

  if (t < 13.76) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 13.42) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'HİJYEN & TAZE SU', '#2563EB', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CF5_GRADUAL_CHANGE (17.51 – 21.61s)
// "Mama değiştirirken eski ve yeni mamayı bir haftada yavaşça karıştırın."
// ============================================================================
function renderCF5GradualChange(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 17.51) / (21.61 - 17.51));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  const stage = sceneP < 0.34 ? 0 : sceneP < 0.68 ? 1 : 2;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 785, floorY, 195, 170);
    drawFloorLampAsset(c, 125, floorY, 0.95);
    drawWallFrameAsset(c, 805, floorY - 340, 155, 122, P.creamWarm, 'paw');
    drawPlantAsset(c, 965, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // 7-day Gradual Transition Board
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 485);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -185, 850, 370, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -385, -152, 770, 58, 16, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '7 GÜNDE KADEMELİ MAMA GEÇİŞİ', 0, -122, style, 900, 26);

      const cols = [
        { day: '1–2. GÜN', ratio: '%75 Eski · %25 Yeni', oldFrac: 0.75, x: -255, active: stage >= 0 },
        { day: '3–5. GÜN', ratio: '%50 Eski · %50 Yeni', oldFrac: 0.5, x: 0, active: stage >= 1 },
        { day: '6–7. GÜN', ratio: '%25 Eski · %75 Yeni', oldFrac: 0.25, x: 255, active: stage >= 2 },
      ];

      for (const col of cols) {
        drawInkCard(
          mc,
          col.x - 118,
          -70,
          236,
          224,
          20,
          col.active ? '#ECFDF5' : '#F8FAFC',
          col.active ? '#0F766E' : '#CBD5E1',
          col.active ? 4.5 : 3,
          5
        );
        mc.fillStyle = P.ink;
        mcText(mc, col.day, col.x, -30, style, 900, 24);

        // Ratio bar (amber = old food, teal = new food)
        const bx = col.x - 90;
        const bw = 180;
        drawInkCard(mc, bx, 6, bw, 36, 10, '#0F766E', P.ink, 3, 0);
        mc.fillStyle = P.gold;
        roundedRectPath(mc, bx + 2, 8, (bw - 4) * col.oldFrac, 32, 8);
        c.fill();

        mc.fillStyle = '#0F766E';
        mcText(mc, col.ratio, col.x, 82, style, 800, 19);
      }
    });

    // Mixed kibble bowl + cat curiously sniffing
    withSafeContext(c, (bc) => {
      bc.translate(410, floorY + 14);
      renderContactShadow(bc, 0, 4, 86, 13, 0.16);
      drawKibbleHeap(bc, 0, -24, 16, 46, 9, true);
      bc.fillStyle = '#FFFFFF';
      bc.strokeStyle = P.ink;
      bc.lineWidth = 4;
      bc.beginPath();
      bc.moveTo(-78, -22);
      bc.lineTo(78, -22);
      bc.lineTo(68, 0);
      bc.lineTo(-68, 0);
      bc.closePath();
      bc.fill();
      bc.stroke();
    });

    const catPose = evaluateCatMotion('sniff', t, ['tailSway', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: -0.45,
      gazeY: 0.1,
    });
    drawAnimatedVetNotCat(c, 650, floorY + 12, 1.7, -1, catPose);
  });

  if (t < 17.85) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 17.51) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'KADEMELİ DEĞİŞİM', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CF6_NO_HUMAN_FOOD (21.61 – 26.16s)
// "Soğan, sarımsak, çikolata ve baharatlı ev yemeklerini kesinlikle vermeyin."
// ============================================================================
function renderCF6NoHumanFood(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 21.61) / (26.16 - 21.61));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  const s1 = t >= 21.8;
  const s2 = t >= 22.5;
  const s3 = t >= 23.2;
  const s4 = t >= 24.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 540);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -245, 860, 490, 34, '#FFFFFF', '#DC2626', 5, 10);

      drawInkCard(mc, -390, -212, 780, 62, 18, '#DC2626', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'KESİNLİKLE VERMEYİN!', 0, -180, style, 900, 29);

      const items: Array<{ kind: 'onion' | 'garlic' | 'chocolate' | 'spicy'; label: string; active: boolean; x: number; y: number }> = [
        { kind: 'onion', label: 'SOĞAN', active: s1, x: -195, y: -62 },
        { kind: 'garlic', label: 'SARIMSAK', active: s2, x: 195, y: -62 },
        { kind: 'chocolate', label: 'ÇİKOLATA', active: s3, x: -195, y: 118 },
        { kind: 'spicy', label: 'BAHARATLI YEMEK', active: s4, x: 195, y: 118 },
      ];

      for (const it of items) {
        drawInkCard(
          mc,
          it.x - 178,
          it.y - 68,
          356,
          154,
          22,
          it.active ? '#FEF2F2' : '#F8FAFC',
          it.active ? '#DC2626' : '#CBD5E1',
          it.active ? 4.5 : 3,
          5
        );
        drawToxicFoodIcon(mc, it.kind, it.x - 95, it.y + 8, 1.0);
        mc.textAlign = 'left';
        mc.fillStyle = it.active ? '#B91C1C' : '#64748B';
        mc.font = fontStr(style, 900, 22);
        mc.fillText(it.label, it.x - 32, it.y + 4);
        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 700, 18);
        mc.fillText('Kediler için zararlıdır', it.x - 32, it.y + 34);
        mc.textAlign = 'center';
      }
    });

    const catPose = evaluateCatMotion('headTilt', t, ['tailSway', 'blink'], {
      expression: 'alert',
      gazeX: 0,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, 540, floorY + 14, 1.72, 1, catPose);
  });

  if (t < 21.95) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 21.61) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'YASAKLI EV YEMEKLERİ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — CF7_CLINICAL_WARNING (26.16 – 30.68s)
// "İştahsızlık iki günden uzun sürerse vakit kaybetmeden veteriner hekime danışın."
// ============================================================================
function renderCF7ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 30.68 - 26.16;
  const sceneP = clamp((t - 26.16) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawExamLampAsset(c, 220, 0, floorY - 580);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical Red-Flag Card
    const pop = backOut(clamp(sceneP / 0.24));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 465);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -142, 860, 284, 30, P.white, '#DC2626', 5, 8);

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
      cc.font = fontStr(style, 900, 30);
      cc.fillText('İŞTAHSIZLIK UYARISI', -246, -80);

      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 800, 26);
      cc.fillText('• İştahsızlık 2 günden uzun sürüyorsa', -246, -20);
      cc.fillText('• Su içmeyi de azaltmışsa veya halsizse', -246, 32);

      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 900, 24);
      cc.fillText('Vakit kaybetmeden veteriner hekime danışın!', -246, 92);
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

    const catPose = evaluateCatMotion('sit', t, ['blink', 'earTwitch'], {
      expression: 'discomfort',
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

  if (t < 26.5) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 26.16) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KLİNİK UYARI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 8 — CF8_INTERACTIVE_CTA (30.68 – 35.395875s)
// "Sizin kediniz en çok kuru mamayı mı seviyor, yoksa yaş mamayı mı? Yorumlarda yazın."
// ============================================================================
function renderCF8InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 35.395875 - 30.68;
  const sceneP = clamp((t - 30.68) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const dryHighlight = t >= 31.4 && t < 32.85;
  const wetHighlight = t >= 32.85;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'minimalCabinet');
    drawFloorLampAsset(c, 135, floorY, 0.92);
    drawPlantAsset(c, 220, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Interactive Question Header Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZ HANGİSİNİ SEVİYOR?', 0, -28, style, 900, 31);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Yazın!', 0, 30, style, 900, 38);
    });

    // Left pedestal card: 1. KURU MAMA
    const lScale = dryHighlight ? 1.07 : 1.0;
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
        dryHighlight ? '#D97706' : P.ink,
        dryHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      lc.fillStyle = P.ink;
      mcText(lc, '1. KURU MAMA', 0, -206, style, 900, 27);

      drawShallowWideBowl(lc, -70, 224, 0.82, '#FFFBEB');
      const dryCatPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: -0.3,
        gazeY: -0.25,
      });
      drawAnimatedVetNotCat(lc, 70, 222, 1.42, -1, dryCatPose);
    });

    // Right pedestal card: 2. YAŞ MAMA
    const rScale = wetHighlight ? 1.07 : 1.0;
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
        wetHighlight ? '#0F766E' : P.ink,
        wetHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      rc.fillStyle = '#FFFFFF';
      mcText(rc, '2. YAŞ MAMA', 0, -206, style, 900, 27);

      drawWetFoodBowl(rc, -70, 224, 0.9);
      const wetCatPose = evaluateCatMotion('headTilt', t, ['tailSway', 'earTwitch'], {
        expression: 'happiness',
        gazeX: -0.3,
        gazeY: -0.25,
      });
      drawAnimatedVetNotCat(rc, 70, 222, 1.42, -1, wetCatPose);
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

  if (t < 31.02) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 30.68) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KEDİN HANGİSİNİ SEVİYOR?', P.teal, '#FFFFFF', style);
}

export function renderCatFeedingScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatFeedingSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CF1_HOOK':
      renderCF1Hook(ctx, progress, t, style);
      break;
    case 'CF2_PORTION_AGE':
      renderCF2PortionAge(ctx, progress, t, style);
      break;
    case 'CF3_BOWL_LOCATION':
      renderCF3BowlLocation(ctx, progress, t, style);
      break;
    case 'CF4_WATER_HYGIENE':
      renderCF4WaterHygiene(ctx, progress, t, style);
      break;
    case 'CF5_GRADUAL_CHANGE':
      renderCF5GradualChange(ctx, progress, t, style);
      break;
    case 'CF6_NO_HUMAN_FOOD':
      renderCF6NoHumanFood(ctx, progress, t, style);
      break;
    case 'CF7_CLINICAL_WARNING':
      renderCF7ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CF8_INTERACTIVE_CTA':
      renderCF8InteractiveCta(ctx, progress, t, style);
      break;
  }
}

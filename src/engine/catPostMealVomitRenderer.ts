import { drawBrandIcon } from './brandIcons';
import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawFloorLampAsset,
  drawHomeDecorBackdrop,
  drawPetBowlAsset,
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
import type { CatPostMealVomitSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_POST_MEAL_VOMIT_SCENE_SET = new Set<string>([
  'CV1_HOOK',
  'CV2_FAST_EATING',
  'CV3_REGURG_VS_VOMIT',
  'CV4_OTHER_CAUSES',
  'CV5_SLOW_FEEDER',
  'CV6_GRADUAL_CALM',
  'CV7_CLINICAL_WARNING',
  'CV8_INTERACTIVE_CTA',
]);

export function isCatPostMealVomitScene(sceneId: SceneId): sceneId is CatPostMealVomitSceneId {
  return CAT_POST_MEAL_VOMIT_SCENE_SET.has(sceneId);
}

export const CAT_POST_MEAL_VOMIT_BOTTOM_CALLOUTS: Record<
  CatPostMealVomitSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CV1_HOOK: {
    line1: 'Yedikten hemen sonra çıkarmak',
    highlight: 'her zaman mide hastalığı değildir!',
    variant: 'info',
  },
  CV2_FAST_EATING: {
    line1: 'En yaygın nedenlerden biri:',
    highlight: 'mamayı çiğnemeden çok hızlı yutmak',
    variant: 'info',
  },
  CV3_REGURG_VS_VOMIT: {
    line1: 'Sindirilmemiş mama karın kasılmadan',
    highlight: 'dakikalar içinde geri çıkabilir',
    variant: 'info',
  },
  CV4_OTHER_CAUSES: {
    line1: 'Tüy yumakları, ani mama değişimi ve',
    highlight: 'gıda hassasiyeti mideyi yorabilir',
    variant: 'info',
  },
  CV5_SLOW_FEEDER: {
    line1: 'Günlük mamayı küçük öğünlere bölün,',
    highlight: 'yavaşlatıcı mama kabı kullanın',
    variant: 'safe',
  },
  CV6_GRADUAL_CALM: {
    line1: 'Mama değişimini kademeli yapın,',
    highlight: 'yemek anındaki stresi azaltın',
    variant: 'safe',
  },
  CV7_CLINICAL_WARNING: {
    line1: 'Sık kusma, halsizlik, iştahsızlık veya kan:',
    highlight: 'hemen veteriner hekime başvurun!',
    variant: 'warning',
  },
  CV8_INTERACTIVE_CTA: {
    line1: 'Sizin kediniz mamasını',
    highlight: 'hızlı mı yiyor, yoksa yavaş mı?',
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

/** Draws clean vector kibble nuggets heaped in a bowl or neatly scattered on a tray/mat. */
function drawKibbleMound(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  count: number,
  spreadX: number,
  spreadY: number,
  pelletR = 7
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996;
      const rNorm = Math.sqrt((i + 0.5) / count);
      const px = Math.cos(a) * rNorm * spreadX;
      const py = Math.sin(a) * rNorm * spreadY;
      c.fillStyle = i % 3 === 0 ? '#92400E' : i % 2 === 0 ? '#B45309' : '#D97706';
      c.strokeStyle = P.ink;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(px, py, pelletR, pelletR * 0.72, (i % 5) * 0.4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  });
}

/** Draws a clean, non-gross Vet Not vector food bowl with animated kibble & optional speed lines. */
function drawFullKibbleBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1,
  heaped = true,
  bowlColor = P.teal
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 4, 72, 14, 0.18);

    // Kibble heap before bowl rim
    if (heaped) {
      drawKibbleMound(c, 0, -44, 16, 34, 13, 7);
    } else {
      drawKibbleMound(c, 0, -36, 7, 24, 8, 6.5);
    }

    // Bowl body
    c.fillStyle = bowlColor;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-48, -36);
    c.lineTo(48, -36);
    c.lineTo(58, 0);
    c.lineTo(-58, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Inner rim highlight
    c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-42, -26);
    c.lineTo(42, -26);
    c.stroke();
  });
}

/** Draws a Vet Not maze / spiral slow-feeder bowl (wide low profile + inner ridges). */
function drawSlowFeederBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1,
  t = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 5, 102, 16, 0.18);

    // Wide shallow emerald bowl outer base
    c.fillStyle = '#0F766E';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.moveTo(-82, -28);
    c.lineTo(82, -28);
    c.lineTo(92, 0);
    c.lineTo(-92, 0);
    c.closePath();
    c.fill();
    c.stroke();

    // Top oval tray surface
    c.fillStyle = '#CCFBF1';
    c.beginPath();
    c.ellipse(0, -28, 82, 22, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Inner slow-feeder maze ridges
    c.fillStyle = '#14B8A6';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    for (const [rx, ry, rw, rh] of [
      [-46, -34, 24, 12],
      [-6, -38, 22, 14],
      [30, -33, 24, 12],
      [-26, -24, 28, 10],
      [14, -22, 26, 10],
    ]) {
      roundedRectPath(c, rx, ry, rw, rh, 5);
      c.fill();
      c.stroke();
    }

    // Spaced kibble nuggets tucked cleanly between ridges
    for (const [kx, ky] of [
      [-58, -28],
      [-16, -26],
      [22, -32],
      [56, -24],
      [-2, -18],
    ]) {
      const shimmer = 1 + Math.sin(t * 3 + kx) * 0.05;
      c.fillStyle = '#B45309';
      c.strokeStyle = P.ink;
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(kx, ky, 6 * shimmer, 4.4 * shimmer, 0.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
  });
}

/**
 * Clean, calm Vet Not schematic showing esophagus -> stomach and why rapid undigested kibble
 * bounces back gently (regurgitation) without abdominal strain.
 */
function drawEsophagusRegurgDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Subtle feline torso silhouette outline for anatomical orientation
    c.fillStyle = 'rgba(253, 230, 138, 0.26)';
    c.strokeStyle = '#D97706';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(18, 24, 142, 74, 0.04, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Esophagus tube (neck -> stomach)
    c.lineCap = 'round';
    c.strokeStyle = P.ink;
    c.lineWidth = 34;
    c.beginPath();
    c.moveTo(-112, -54);
    c.quadraticCurveTo(-52, -12, 8, 8);
    c.stroke();
    c.strokeStyle = '#FECDD3';
    c.lineWidth = 25;
    c.stroke();

    // Stomach pouch
    c.fillStyle = '#FDA4AF';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(58, 24, 54, 38, -0.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Animated kibble + air pocket sliding quickly down then bouncing back up esophagus
    const cycle = (t * 0.55) % 1;
    const goDown = cycle < 0.45 ? cycle / 0.45 : 1 - (cycle - 0.45) / 0.55;
    const p = clamp(goDown);
    const bx = -102 + p * 116;
    const by = -48 + p * 56;

    // 3 undigested kibble pellets + air pocket bubble
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#B45309';
      c.strokeStyle = P.ink;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(bx + (i - 1) * 11, by + (i % 2) * 5, 7, 5, 0.3, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Air pocket circle showing swallowed air pushing kibble back
    c.fillStyle = 'rgba(147, 197, 253, 0.85)';
    c.strokeStyle = '#2563EB';
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(bx - 16, by - 8, 8 + Math.sin(t * 7) * 1.2, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Upward reflux arrow when bouncing back
    if (cycle >= 0.45) {
      c.strokeStyle = '#D97706';
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-24, -46);
      c.lineTo(-82, -74);
      c.lineTo(-65, -78);
      c.moveTo(-82, -74);
      c.lineTo(-74, -58);
      c.stroke();
    }
  });
}

// ============================================================================
// SCENE 1 — CV1_HOOK (0.00 – 5.71s)
// "Kediniz mamasını yedikten hemen sonra çıkarıyorsa, bunun sebebi her zaman mide hastalığı değildir."
// ============================================================================
function renderCV1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 5.71);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 955, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 480, 48);

    // Owner standing thoughtfully looking down at bowl & cat
    const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat', 'blink'], 0.55, 'worry');
    drawAnimatedVetNotHuman(c, 710, floorY + 8, 1.54, -1, ownerPose);

    // Feeding bowl + neat small clean floor mat with untouched kibble nuggets
    drawFullKibbleBowl(c, 225, floorY + 10, 1.15, true, P.teal);
    withSafeContext(c, (mc) => {
      mc.translate(362, floorY + 22);
      mc.fillStyle = 'rgba(255, 248, 230, 0.9)';
      mc.strokeStyle = 'rgba(11, 47, 58, 0.25)';
      mc.lineWidth = 2.5;
      mc.beginPath();
      mc.ellipse(0, 0, 52, 16, 0, 0, Math.PI * 2);
      mc.fill();
      mc.stroke();
      drawKibbleMound(mc, 0, -2, 6, 28, 7, 5.5);
    });

    // Cat sitting near bowl looking up toward owner
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink', 'earTwitch'], {
      expression: 'worry',
      gazeX: 0.45,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, 485, floorY + 12, 1.72, 1, catPose);

    // Floating question badge above food bowl
    const bob = Math.sin(t * 4.0) * 6;
    withSafeContext(c, (qc) => {
      qc.translate(275, floorY - 265 + bob);
      drawInkCard(qc, -162, -38, 324, 76, 22, P.gold, P.ink, 4, 6);
      qc.fillStyle = P.ink;
      mcText(qc, 'MİDE HASTALIĞI MI?', 0, 1, style, 900, 25);
    });
  });

  // First-frame hook banner
  const pop = backOut(clamp(sceneP * 4.5 + 0.24));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 336);
    c.scale(pop, pop);
    drawInkCard(c, -435, -86, 870, 172, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'HER ZAMAN MİDE HASTALIĞI DEĞİL', 0, -34, style, 900, 27);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Yedikten Hemen Sonra Çıkarıyorsa?', 0, 25, style, 900, 38);
  });

  drawTopSceneTag(ctx, 'KEDİ BESLENME & SAĞLIK', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CV2_FAST_EATING (5.71 – 9.78s)
// "En yaygın nedenlerden biri, mamayı çiğnemeden çok hızlı yutmaktır."
// ============================================================================
function renderCV2FastEating(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 5.71) / (9.78 - 5.71));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 125, floorY, 0.94);
    drawPlantAsset(c, 210, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 24, 460, 46);

    // Top explanation card
    const pop = backOut(clamp(sceneP * 4.0 + 0.18));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -162, 850, 324, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -385, -128, 770, 62, 18, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, '1. EN YAYGIN NEDEN', 0, -96, style, 900, 28);

      mc.fillStyle = P.ink;
      mcText(mc, 'Çiğnemeden Çok Hızlı Yutma', 0, -4, style, 900, 40);

      drawInkCard(mc, -350, 56, 700, 74, 18, '#FFFBEB', P.gold, 3.5, 0);
      mc.fillStyle = '#B45309';
      mcText(mc, 'Kuru mamayla birlikte fazla hava yutulur', 0, 94, style, 800, 24);
    });

    // Cat leaning eagerly into heaped kibble bowl with fast munch rhythm & comic speed arcs
    const fastBowlX = 635;
    drawFullKibbleBowl(c, fastBowlX, floorY + 12, 1.32, true, P.teal);

    const munchBob = Math.sin(t * 16) * 5;
    const catPose = evaluateCatMotion('drinkWater', t, ['tailSway'], {
      expression: 'surprise',
      gazeX: 0.5,
      gazeY: 0.4,
    });
    drawAnimatedVetNotCat(c, 420, floorY + 14 + munchBob * 0.4, 1.88, 1, catPose);

    // Flying kibble bits & animated speed lines around bowl
    c.strokeStyle = P.gold;
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const p = (t * 2.2 + i * 0.25) % 1;
      const sx = fastBowlX - 42 - i * 16;
      const sy = floorY - 110 - i * 24 - p * 18;
      c.globalAlpha = 1 - p;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(sx - 34, sy - 14);
      c.stroke();
    }
    c.globalAlpha = 1;

    // Fast eating timer badge
    withSafeContext(c, (tc) => {
      tc.translate(fastBowlX + 125, floorY - 190);
      drawInkCard(tc, -108, -40, 216, 80, 20, '#FEF2F2', '#DC2626', 3.5, 5);
      tc.fillStyle = '#DC2626';
      mcText(tc, 'ÇOK HIZLI!', 0, -10, style, 900, 23);
      tc.fillStyle = P.ink;
      mcText(tc, 'Çiğnemeden', 0, 19, style, 700, 19);
    });
  });

  if (t < 6.05) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 5.71) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'HIZLI YEME DAVRANIŞI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CV3_REGURG_VS_VOMIT (9.78 – 14.29s)
// "Bu durumda sindirilmemiş mama, karın kasılmadan dakikalar içinde geri çıkar."
// ============================================================================
function renderCV3RegurgVsVomit(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 9.78) / (14.29 - 9.78));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 75, floorY, 190, 165);
    drawWallClockAsset(c, 170, floorY - 260, 48);
    drawPlantAsset(c, 955, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 24, 420, 44);

    // Main Scientific Comparison Board
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 650);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -415, 860, 830, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -390, -382, 780, 68, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'YEMEK BORUSU REFLEKSİ (REGÜRJİTASYON)', 0, -347, style, 900, 26);

      // Diagram box
      drawInkCard(mc, -390, -292, 780, 340, 26, '#FFF8E6', P.teal, 4, 0);
      drawEsophagusRegurgDiagram(mc, 0, -125, 1.48, t);

      // Diagram caption labels
      drawInkCard(mc, -365, -268, 260, 48, 14, '#FFFFFF', P.teal, 3, 0);
      mc.fillStyle = P.teal;
      mcText(mc, 'SİNDİRİLMEMİŞ MAMA', -235, -243, style, 900, 18);

      drawInkCard(mc, 110, -268, 255, 48, 14, '#FFFBEB', P.gold, 3, 0);
      mc.fillStyle = '#B45309';
      mcText(mc, 'DAKİKALAR İÇİNDE', 238, -243, style, 900, 18);

      // Two-column distinction cards below diagram
      drawInkCard(mc, -390, 74, 376, 305, 24, '#FFFBEB', P.gold, 4.5, 6);
      drawCheckBadgeIcon(mc, -338, 130, 18, '#F59E0B');
      mc.fillStyle = '#B45309';
      mcText(mc, 'REGÜRJİTASYON', -178, 132, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, '• Bütün / bütünce mama', -202, 202, style, 700, 22);
      mcText(mc, '• Karın kasılması YOK', -202, 248, style, 800, 22);
      mcText(mc, '• Yemekten hemen sonra', -202, 294, style, 700, 22);

      drawInkCard(mc, 14, 74, 376, 305, 24, '#F8FAFC', '#64748B', 3.5, 4);
      drawWarningBadgeIcon(mc, 66, 130, 18, '#64748B');
      mc.fillStyle = '#334155';
      mcText(mc, 'GERÇEK KUSMA', 218, 132, style, 900, 24);
      mc.fillStyle = '#475569';
      mcText(mc, '• Sindirilmiş içerik / safra', 202, 202, style, 700, 22);
      mcText(mc, '• Karın kasılması VAR', 202, 248, style, 800, 22);
      mcText(mc, '• Öğürme ve salya eşlik eder', 202, 294, style, 700, 21);
    });
  });

  if (t < 10.12) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 9.78) / 0.34), P.teal, 0.34);
  }
  drawTopSceneTag(ctx, 'BİLİMSEL MEKANİZMA', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 4 — CV4_OTHER_CAUSES (14.29 – 19.13s)
// "Tüy yumakları, ani mama değişimi veya gıda hassasiyeti de mideyi yorabilir."
// ============================================================================
function renderCV4OtherCauses(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 14.29) / (19.13 - 14.29));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  const hairActive = t >= 14.45;
  const changeActive = t >= 15.85;
  const sensActive = t >= 17.3;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 575, floorY, 435, 200);
    drawWallFrameAsset(c, 775, 880, 160, 125, P.creamWarm, 'hills');
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // 3 Cause Cards stacked cleanly above the cat
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 515);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -245, 850, 490, 32, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(mc, -385, -212, 770, 62, 18, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'MİDEYİ YORABİLEN DİĞER ETKENLER', 0, -180, style, 900, 27);

      const causes = [
        {
          title: '1. TÜY YUMAKLARI',
          sub: 'Yalanırken yutulan tüyler mideyi tahriş edebilir',
          active: hairActive,
          bg: '#FFFBEB',
          border: P.gold,
          fg: '#B45309',
          y: -120,
        },
        {
          title: '2. ANİ MAMA DEĞİŞİMİ',
          sub: 'Alışılmamış içerik sindirim dengesini zorlayabilir',
          active: changeActive,
          bg: '#EFF6FF',
          border: '#2563EB',
          fg: '#1D4ED8',
          y: -4,
        },
        {
          title: '3. GIDA HASSASİYETİ',
          sub: 'Bazı protein veya bileşenlere mide tepki verebilir',
          active: sensActive,
          bg: '#ECFDF5',
          border: P.teal,
          fg: P.teal,
          y: 112,
        },
      ];

      for (const item of causes) {
        drawInkCard(
          mc,
          -385,
          item.y,
          770,
          96,
          20,
          item.active ? item.bg : '#F8FAFC',
          item.active ? item.border : '#CBD5E1',
          item.active ? 4.5 : 3,
          item.active ? 5 : 2
        );
        mc.fillStyle = item.active ? item.border : '#CBD5E1';
        mc.strokeStyle = P.ink;
        mc.lineWidth = 3;
        mc.beginPath();
        mc.arc(-330, item.y + 48, 24, 0, Math.PI * 2);
        mc.fill();
        mc.stroke();

        // Simple clean emblem inside circle
        mc.fillStyle = '#FFFFFF';
        mcText(mc, item.title[0], -330, item.y + 49, style, 900, 22);

        mc.textAlign = 'left';
        mc.fillStyle = item.active ? item.fg : '#64748B';
        mc.font = fontStr(style, 900, 24);
        mc.fillText(item.title, -285, item.y + 32);
        mc.fillStyle = item.active ? P.ink : '#94A3B8';
        mc.font = fontStr(style, 700, 21);
        mc.fillText(item.sub, -285, item.y + 66);
        mc.textAlign = 'center';
      }
    });

    // Grooming / headTilt cat below card
    const catPose = evaluateCatMotion(
      t < 16.2 ? 'grooming' : 'headTilt',
      t,
      ['tailSway', 'blink'],
      {
        expression: 'curiosity',
        gazeX: 0.25,
        gazeY: -0.3,
      }
    );
    drawAnimatedVetNotCat(c, 535, floorY + 12, 1.75, 1, catPose);
  });

  if (t < 14.63) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 14.29) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'DİĞER YAYGIN NEDENLER', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CV5_SLOW_FEEDER (19.13 – 23.65s)
// "Önlemek için günlük mamayı küçük porsiyonlara bölün ve yavaşlatıcı kap kullanın."
// ============================================================================
function renderCV5SlowFeeder(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 19.13) / (23.65 - 19.13));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);
  const feederActive = t >= 21.3;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'minimalCabinet');
    drawFloorLampAsset(c, 125, floorY, 0.94);
    drawPlantAsset(c, 210, floorY, 0.8);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Solution card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 445);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -172, 850, 344, 32, '#FFFFFF', '#10B981', 5, 9);

      drawInkCard(mc, -385, -138, 770, 62, 18, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'EVDE NE YAPABİLİRSİNİZ? · ÇÖZÜM 1', 0, -106, style, 900, 27);

      // Left tile: Küçük Porsiyonlar
      drawInkCard(mc, -385, -46, 368, 184, 22, '#FFFBEB', P.gold, 4, 4);
      drawCheckBadgeIcon(mc, -342, 8, 16, '#F59E0B');
      mc.fillStyle = '#B45309';
      mcText(mc, 'KÜÇÜK PORSİYON', -182, 8, style, 900, 23);
      mc.fillStyle = P.ink;
      mcText(mc, 'Günlük mamayı', -201, 56, style, 700, 21);
      mcText(mc, 'azar azar öğünlere bölün', -201, 88, style, 700, 21);

      // Right tile: Yavaşlatıcı Kap
      const rScale = feederActive ? 1 + Math.sin(clamp((t - 21.3) / 0.35) * Math.PI) * 0.045 : 1;
      withSafeContext(mc, (rc) => {
        rc.translate(201, 46);
        rc.scale(rScale, rScale);
        drawInkCard(
          rc,
          -184,
          -92,
          368,
          184,
          22,
          feederActive ? '#ECFDF5' : '#F8FAFC',
          feederActive ? '#10B981' : '#CBD5E1',
          feederActive ? 4.5 : 3.5,
          4
        );
        drawCheckBadgeIcon(rc, -142, -38, 16, '#10B981');
        rc.fillStyle = feederActive ? '#047857' : '#64748B';
        mcText(rc, 'YAVAŞLATICI KAP', 18, -38, style, 900, 23);
        rc.fillStyle = P.ink;
        mcText(rc, 'Çiğneyerek ve yavaş', 0, 10, style, 700, 21);
        mcText(rc, 'yemesini destekler', 0, 42, style, 700, 21);
      });
    });

    // Calm cat eating slowly from a wide Vet Not maze slow-feeder bowl
    const slowBowlX = 635;
    drawSlowFeederBowl(c, slowBowlX, floorY + 12, 1.24, t);

    const catPose = evaluateCatMotion('drinkWater', t * 0.45, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.45,
      gazeY: 0.35,
    });
    drawAnimatedVetNotCat(c, 405, floorY + 14, 1.8, 1, catPose);

    // Floating emerald checkmark beside bowl
    drawCheckBadgeIcon(c, slowBowlX + 125, floorY - 110, 28, '#10B981');
  });

  if (t < 19.47) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 19.13) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'PRATİK ÇÖZÜM · 1', '#10B981', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CV6_GRADUAL_CALM (23.65 – 28.07s)
// "Mama değiştirirken kademeli geçiş yapın ve yemek anındaki stresi azaltın."
// ============================================================================
function renderCV6GradualCalm(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 23.65) / (28.07 - 23.65));
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 130, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Top Gradual Transition & Calm Eating Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 445);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -172, 850, 344, 32, '#FFFFFF', '#0F766E', 5, 9);

      drawInkCard(mc, -385, -138, 770, 62, 18, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'KADEMELİ GEÇİŞ & SAKİN ORTAM · ÇÖZÜM 2', 0, -106, style, 900, 26);

      // Left visual: 7-10 Day Transition ratio bars
      drawInkCard(mc, -385, -48, 410, 188, 22, '#FFFBEB', P.gold, 3.5, 4);
      mc.fillStyle = '#B45309';
      mcText(mc, '7–10 GÜNLÜK MAMA GEÇİŞİ', -180, -12, style, 900, 21);

      const bars = [
        { label: 'Gün 1–3', newPct: 0.25, y: 26 },
        { label: 'Gün 4–6', newPct: 0.5, y: 62 },
        { label: 'Gün 7–10', newPct: 1.0, y: 98 },
      ];
      for (const b of bars) {
        mc.textAlign = 'left';
        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 800, 17);
        mc.fillText(b.label, -360, b.y + 8);
        // Track (old kibble = amber, new kibble = teal)
        mc.fillStyle = '#FDE68A';
        roundedRectPath(mc, -260, b.y - 4, 250, 20, 10);
        mc.fill();
        mc.fillStyle = '#0F766E';
        roundedRectPath(mc, -260, b.y - 4, 250 * b.newPct, 20, 10);
        mc.fill();
        mc.strokeStyle = P.ink;
        mc.lineWidth = 2;
        roundedRectPath(mc, -260, b.y - 4, 250, 20, 10);
        mc.stroke();
      }
      mc.textAlign = 'center';

      // Right visual: Calm stress-free meal space
      drawInkCard(mc, 45, -48, 340, 188, 22, '#ECFDF5', '#10B981', 3.5, 4);
      drawBrandIcon(mc, 'heart', 215, 2, 34, { fill: '#10B981', alpha: 0.95 });
      mc.fillStyle = '#047857';
      mcText(mc, 'SAKİN YEMEK ALANI', 215, 48, style, 900, 22);
      mc.fillStyle = P.ink;
      mcText(mc, 'Rekabet ve acele olmadan', 215, 86, style, 700, 19);
      mcText(mc, 'ayrı, sessiz beslenme', 215, 112, style, 700, 19);
    });

    // Calmly smiling owner & relaxed cat beside tidy water/food station
    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.6, 'happiness');
    drawAnimatedVetNotHuman(c, 705, floorY + 8, 1.54, -1, ownerPose);

    drawPetBowlAsset(c, 225, floorY + 10, 'waterBowl', 1.1);
    drawSlowFeederBowl(c, 365, floorY + 12, 1.0, t);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.4,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 505, floorY + 12, 1.75, 1, catPose);
  });

  if (t < 23.99) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 23.65) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'PRATİK ÇÖZÜM · 2', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — CV7_CLINICAL_WARNING (28.07 – 34.43s)
// "Ancak kusma sıklaşıyor, halsizlik, iştahsızlık veya kan görülüyorsa hemen veteriner hekime başvurun."
// ============================================================================
function renderCV7ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 34.43 - 28.07;
  const sceneP = clamp((t - 28.07) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  const b1 = t >= 28.5;
  const b2 = t >= 29.8;
  const b3 = t >= 31.3;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical Red-Flag Warning Card
    const pop = backOut(clamp(sceneP / 0.22));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 465);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -144, 860, 288, 30, P.white, '#DC2626', 5, 8);

      // Red alert emblem on left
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
      cc.fillText('NE ZAMAN VETERİNER HEKİME GİTMELİ?', -246, -84);

      cc.fillStyle = b1 ? P.ink : '#94A3B8';
      cc.font = fontStr(style, 800, 24);
      cc.fillText('• Kusma sıklaşıyor veya art arda sürüyorsa', -246, -28);

      cc.fillStyle = b2 ? P.ink : '#94A3B8';
      cc.fillText('• Halsizlik, iştahsızlık ya da su içememe varsa', -246, 16);

      cc.fillStyle = b3 ? '#DC2626' : '#94A3B8';
      cc.font = fontStr(style, 900, 24);
      cc.fillText('• Kusmukta kan veya koyu renk görülüyorsa', -246, 60);

      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 22);
      cc.fillText('Vakit kaybetmeden veteriner muayenesi gerekir.', -246, 106);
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

  if (t < 28.41) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 28.07) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KLİNİK UYARI', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 8 — CV8_INTERACTIVE_CTA (34.43 – 37.720813s)
// "Sizin kediniz mamasını hızlı mı yiyor, yoksa yavaş mı?"
// ============================================================================
function renderCV8InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 37.720813 - 34.43;
  const sceneP = clamp((t - 34.43) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const fastHighlight = t >= 35.15 && t < 36.45;
  const slowHighlight = t >= 36.45;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'bookshelfCorner');
    drawPlantAsset(c, 210, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Interactive Question Header Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZ NASIL YİYOR?', 0, -28, style, 900, 32);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Paylaşın!', 0, 30, style, 900, 38);
    });

    // Left pedestal card: 1. HIZLI YİYOR
    const lScale = fastHighlight ? 1.07 : 1.0;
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
        fastHighlight ? '#D97706' : P.ink,
        fastHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      lc.fillStyle = P.ink;
      mcText(lc, '1. HIZLI YİYOR', 0, -206, style, 900, 27);

      drawFullKibbleBowl(lc, -78, 224, 0.95, true, P.teal);
      const fastCatPose = evaluateCatMotion('drinkWater', t * 1.4, ['tailSway'], {
        expression: 'surprise',
        gazeX: -0.3,
        gazeY: 0.35,
      });
      drawAnimatedVetNotCat(lc, 62, 222, 1.42, -1, fastCatPose);
    });

    // Right pedestal card: 2. YAVAŞ YİYOR
    const rScale = slowHighlight ? 1.07 : 1.0;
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
        slowHighlight ? '#0F766E' : P.ink,
        slowHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      rc.fillStyle = '#FFFFFF';
      mcText(rc, '2. YAVAŞ YİYOR', 0, -206, style, 900, 27);

      drawSlowFeederBowl(rc, -72, 224, 0.85, t);
      const slowCatPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: -0.3,
        gazeY: -0.25,
      });
      drawAnimatedVetNotCat(rc, 68, 222, 1.42, -1, slowCatPose);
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

  if (t < 34.77) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 34.43) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KEDİN HANGİSİ?', P.teal, '#FFFFFF', style);
}

export function renderCatPostMealVomitScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatPostMealVomitSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CV1_HOOK':
      renderCV1Hook(ctx, progress, t, style);
      break;
    case 'CV2_FAST_EATING':
      renderCV2FastEating(ctx, progress, t, style);
      break;
    case 'CV3_REGURG_VS_VOMIT':
      renderCV3RegurgVsVomit(ctx, progress, t, style);
      break;
    case 'CV4_OTHER_CAUSES':
      renderCV4OtherCauses(ctx, progress, t, style);
      break;
    case 'CV5_SLOW_FEEDER':
      renderCV5SlowFeeder(ctx, progress, t, style);
      break;
    case 'CV6_GRADUAL_CALM':
      renderCV6GradualCalm(ctx, progress, t, style);
      break;
    case 'CV7_CLINICAL_WARNING':
      renderCV7ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CV8_INTERACTIVE_CTA':
      renderCV8InteractiveCta(ctx, progress, t, style);
      break;
  }
}

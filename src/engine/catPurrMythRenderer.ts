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
import type { CatPurrMythSceneId, SceneId, TextStyleSettings } from './types';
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

const CAT_PURR_MYTH_SCENE_SET = new Set<string>([
  'CPM1_HOOK',
  'CPM2_MYTH_BREAK',
  'CPM3_HAPPY_PURR',
  'CPM4_STRESS_PAIN',
  'CPM5_FREQUENCY_SCIENCE',
  'CPM6_CLINICAL_WARNING',
  'CPM7_CLINICAL_NOTE',
]);

export function isCatPurrMythScene(sceneId: SceneId): sceneId is CatPurrMythSceneId {
  return CAT_PURR_MYTH_SCENE_SET.has(sceneId);
}

export const CAT_PURR_MYTH_BOTTOM_CALLOUTS: Record<
  CatPurrMythSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CPM1_HOOK: {
    line1: 'Kediniz yanınıza gelip mırladığında',
    highlight: 'her zaman mutlu olmayabilir!',
    variant: 'info',
  },
  CPM2_MYTH_BREAK: {
    line1: 'Mırlamayı yalnızca mutluluk sanan',
    highlight: 'pek çok kişi yanılıyor!',
    variant: 'info',
  },
  CPM3_HAPPY_PURR: {
    line1: 'Sevildiklerinde ve güvende iken',
    highlight: 'keyifle mırlarlar',
    variant: 'safe',
  },
  CPM4_STRESS_PAIN: {
    line1: 'Stres, korku veya ağrı anlarında da',
    highlight: 'aynı sesi çıkarabilirler',
    variant: 'warning',
  },
  CPM5_FREQUENCY_SCIENCE: {
    line1: '25–150 Hz titreşim',
    highlight: 'öz düzenleme ve sakinleşme sağlar',
    variant: 'info',
  },
  CPM6_CLINICAL_WARNING: {
    line1: 'Hareketsiz kalıp saklanarak mırlıyorsa',
    highlight: 'altta yatan bir rahatsızlık olabilir',
    variant: 'warning',
  },
  CPM7_CLINICAL_NOTE: {
    line1: 'Şüpheli belirtilerde gecikmeden',
    highlight: 'veteriner hekiminize danışın',
    variant: 'warning',
  },
};

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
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

function drawPurrWaves(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  color: string,
  maxRadius = 115
): void {
  withSafeContext(ctx, (c) => {
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.85 + i * 0.33) % 1;
      const rad = 28 + p * maxRadius;
      c.globalAlpha = (1 - p) * 0.72;
      c.strokeStyle = color;
      c.lineWidth = 4.5 - p * 2;
      c.beginPath();
      c.arc(cx, cy, rad, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, rad, Math.PI * 0.15, Math.PI * 0.85);
      c.stroke();
    }
  });
}

function drawBoneIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    c.fillStyle = '#FFF8E6';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-42, -10);
    c.arc(-50, -14, 14, 0.4, Math.PI * 1.65);
    c.arc(-50, 14, 14, Math.PI * 0.35, Math.PI * 1.6, true);
    c.lineTo(42, 10);
    c.arc(50, 14, 14, Math.PI * 0.65, Math.PI * 2.35, true);
    c.arc(50, -14, 14, Math.PI * 1.35, Math.PI * 0.65, true);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawHouseIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    // House body
    c.fillStyle = '#FFFBEB';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    roundedRectPath(c, -26, -6, 52, 36, 6);
    c.fill();
    c.stroke();
    // Roof
    c.fillStyle = '#D97706';
    c.beginPath();
    c.moveTo(-34, -4);
    c.lineTo(0, -32);
    c.lineTo(34, -4);
    c.closePath();
    c.fill();
    c.stroke();
    // Warm door
    c.fillStyle = P.teal;
    roundedRectPath(c, -9, 8, 18, 22, 4);
    c.fill();
    c.stroke();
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

// ============================================================================
// SCENE 1 — CPM1_HOOK (0.00 – 4.45s)
// "Kediniz yanınıza gelip mırladığında her zaman mutlu olduğunu mu sanıyorsunuz?"
// ============================================================================
function renderCPM1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.45);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 245, 295, { arched: true, withCurtains: true });
    renderWindowLight(c, 865, 520, 320, 740, 0.14);
    drawPlantAsset(c, 125, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 26, 420, 46);

    // Full Vet Not human owner standing warmly beside cozy cushion & reaching to cat
    const humanX = 395;
    const catX = 635;
    const catY = floorY - 68;
    drawInkCard(c, 505, floorY - 96, 390, 96, 26, '#3B7A8C', P.ink, 5, 9);
    drawInkCard(c, 528, floorY - 68, 344, 68, 18, '#5697A8', P.ink, 4, 0);

    renderContactShadow(c, humanX, floorY + 10, 126, 22, 0.22);
    const humanPose = evaluateHumanMotion('petCat', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, humanX, floorY + 6, 1.44, 1, humanPose, {
      nearArmIK: {
        worldTarget: { x: catX - 38, y: catY - 140 + Math.sin(t * 4.5) * 6 },
        weight: 1,
        bendSign: 1,
      },
    });

    // Purr resonance waves around Vet Not cat chest/neck
    drawPurrWaves(c, catX - 18, catY - 115, t, '#0F766E', 98);

    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.78,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, catX, catY, 1.4, -1, catPose);

    // Floating "MIRRR..." badge right above cat!
    const bob = Math.sin(t * 5) * 6;
    withSafeContext(c, (mc) => {
      mc.translate(catX + 10, catY - 290 + bob);
      drawInkCard(mc, -112, -34, 224, 68, 22, P.gold, P.ink, 4, 5);
      mc.fillStyle = P.ink;
      mcText(mc, '〰 MIRRR...', 0, 1, style, 900, 27);
    });
  });

  // First-frame hook headline card
  const pop = backOut(clamp(sceneP * 3.8 + 0.25));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 336);
    c.scale(pop, pop);
    drawInkCard(c, -425, -84, 850, 168, 30, '#0B2F3A', P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'KEDİ MIRLAMASI HAKKINDA', 0, -34, style, 900, 28);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Her Zaman Mutlu mu?', 0, 25, style, 900, 48);
  });

  drawTopSceneTag(ctx, 'KEDİ DAVRANIŞI', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CPM2_MYTH_BREAK (4.45 – 7.03s)
// "Aslında çoğu kişi bu konuda yanılıyor."
// ============================================================================
function renderCPM2MythBreak(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 4.45) / (7.03 - 4.45));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 230, 230, 285, { arched: true, withCurtains: true });
    drawPlantAsset(c, 955, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 24, 380, 44);
    renderSoftDirectionalLight(c, 220, -0.04, 0.12);

    const pop = backOut(clamp(sceneP * 3.4 + 0.15));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 515);
      mc.scale(pop, pop);
      drawInkCard(mc, -420, -210, 840, 420, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -255, -172, 510, 62, 31, '#EF4444', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'YAYGIN YANILGI', 0, -140, style, 900, 27);

      mc.fillStyle = P.ink;
      mcText(mc, 'Çoğu Kişi Yanılıyor!', 0, -34, style, 900, 50);

      drawInkCard(mc, -365, 56, 338, 92, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      mc.fillStyle = '#DC2626';
      mcText(mc, '✗  SADECE MUTLULUK', -196, 103, style, 900, 25);

      drawInkCard(mc, 27, 56, 338, 92, 22, '#ECFDF5', '#0F766E', 3.5, 4);
      mc.fillStyle = '#047857';
      mcText(mc, '✓  ÇOK YÖNLÜ SİNYAL', 196, 103, style, 900, 25);
    });

    renderContactShadow(c, W / 2, floorY + 10, 128, 20, 0.22);
    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'earTwitch'], {
      expression: 'curiosity',
      gazeX: 0,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.32, 1, catPose);

    const qBob = Math.sin(t * 4.5) * 8;
    withSafeContext(c, (qc) => {
      qc.translate(W / 2 + 135, floorY - 245 + qBob);
      drawInkCard(qc, -34, -34, 68, 68, 34, P.gold, P.ink, 3.5, 4);
      qc.fillStyle = P.ink;
      mcText(qc, '?', 0, 2, style, 900, 38);
    });
  });

  if (t < 4.77) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 4.45) / 0.32), P.cream, 0.42);
  }
  drawTopSceneTag(ctx, 'BİLİNEN YANLIŞ', '#EF4444', '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CPM3_HAPPY_PURR (7.03 – 11.83s)
// "Evet, kediler sevildiklerinde ve güvende hissettiklerinde keyifle mırlar."
// ============================================================================
function renderCPM3HappyPurr(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 7.03) / (11.83 - 7.03));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 240, 290, { arched: true, withCurtains: true });
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 420, 46);

    const pop = backOut(clamp(sceneP * 4.0 + 0.15));
    withSafeContext(c, (sc) => {
      sc.translate(W / 2, 435);
      sc.scale(pop, pop);
      drawInkCard(sc, -415, -172, 830, 344, 32, '#FFFFFF', P.ink, 5, 9);
      drawInkCard(sc, -375, -142, 750, 62, 18, '#10B981', P.ink, 3.5, 0);
      sc.fillStyle = '#FFFFFF';
      mcText(sc, '1 · KEYİF & GÜVEN MIRLAMASI', 0, -110, style, 900, 28);

      // Two cheerful reassurance badges inside
      drawInkCard(sc, -365, -45, 345, 165, 24, '#ECFDF5', '#10B981', 3.5, 4);
      drawHeart(sc, -192, 10, 34, '#F43F5E', 0.95);
      sc.fillStyle = '#047857';
      mcText(sc, '✓ SEVGİ & TEMAS', -192, 76, style, 900, 24);

      drawInkCard(sc, 20, -45, 345, 165, 24, '#FFF8E6', P.gold, 3.5, 4);
      drawHouseIcon(sc, 192, 12, 0.96);
      sc.fillStyle = P.ink;
      mcText(sc, '✓ GÜVENLİ ORTAM', 192, 76, style, 900, 24);
    });

    // Full Vet Not owner petting relaxed happy cat with connected IK arm!
    const humanX = 360;
    const catX = 635;
    renderContactShadow(c, humanX, floorY + 10, 124, 22, 0.22);
    const humanPose = evaluateHumanMotion('petCat', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, humanX, floorY + 6, 1.38, 1, humanPose, {
      nearArmIK: {
        worldTarget: { x: catX - 24, y: floorY - 196 + Math.sin(t * 5) * 6 },
        weight: 1,
        bendSign: 1,
      },
    });

    renderContactShadow(c, catX, floorY + 10, 120, 20, 0.22);
    drawPurrWaves(c, catX, floorY - 125, t, '#10B981', 90);
    const catPose = evaluateCatMotion('sit', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: -0.7,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, catX, floorY, 1.34, -1, catPose);

    for (let i = 0; i < 3; i++) {
      const hp = (t * 0.68 + i * 0.33) % 1;
      drawHeart(c, 520 + Math.sin(t * 2 + i) * 18, floorY - 210 - hp * 95, 20 - hp * 4, '#F43F5E', 1 - hp);
    }
  });

  if (t < 7.36) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 7.03) / 0.33), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'HUZUR & GÜVEN', '#10B981', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CPM4_STRESS_PAIN (11.83 – 17.79s)
// "Ancak aynı sesi stres altındayken, korktuklarında ya da ağrı çekerken de çıkarırlar."
// ============================================================================
function renderCPM4StressPain(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 11.83) / (17.79 - 11.83));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 230, 225, 280, { arched: true, withCurtains: true });
    drawPlantAsset(c, 960, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 410, 46);

    // Subtle alert wash
    c.fillStyle = 'rgba(239, 68, 68, 0.05)';
    c.fillRect(0, 0, W, H);

    // Header card
    drawInkCard(c, 110, 232, 860, 86, 24, '#DC2626', P.ink, 4.5, 7);
    c.fillStyle = '#FFFFFF';
    mcText(scTextSafe(c), 'AYNI SES · FARKLI SEBEPLER', W / 2, 276, style, 900, 32);

    const cards = [
      { title: '1. STRES', sub: 'Gerginlik anı', showT: 13.0, color: '#D97706', bg: '#FEF3C7', sym: '⚡' },
      { title: '2. KORKU', sub: 'Tehdit algısı', showT: 14.5, color: '#EA580C', bg: '#FFEDD5', sym: '⚠' },
      { title: '3. AĞRI', sub: 'Fiziksel acı', showT: 15.9, color: '#DC2626', bg: '#FEE2E2', sym: '➕' },
    ];

    cards.forEach((cd, idx) => {
      const isActive = t >= cd.showT;
      const pop = isActive ? backOut(clamp((t - cd.showT) / 0.3)) : 0.94;
      const cx = 216 + idx * 324;
      const cy = 512;
      withSafeContext(c, (cc) => {
        cc.translate(cx, cy);
        cc.scale(pop, pop);
        drawInkCard(
          cc,
          -142,
          -160,
          284,
          320,
          28,
          isActive ? '#FFFFFF' : '#F8FAFC',
          isActive ? cd.color : '#CBD5E1',
          isActive ? 5 : 3.5,
          isActive ? 8 : 3
        );
        drawInkCard(cc, -110, -126, 220, 140, 22, isActive ? cd.bg : '#F1F5F9', isActive ? cd.color : '#CBD5E1', 3, 0);
        if (idx === 0) {
          // Crisp lightning bolt
          cc.fillStyle = isActive ? '#D97706' : '#94A3B8';
          cc.strokeStyle = P.ink;
          cc.lineWidth = 3.5;
          cc.beginPath();
          cc.moveTo(6, -98);
          cc.lineTo(-22, -52);
          cc.lineTo(-2, -52);
          cc.lineTo(-10, -14);
          cc.lineTo(24, -62);
          cc.lineTo(4, -62);
          cc.closePath();
          cc.fill();
          cc.stroke();
        } else if (idx === 1) {
          drawWarningTriangleIcon(cc, 0, -54, 44, isActive ? '#FB923C' : '#CBD5E1', P.ink);
        } else {
          // Crisp medical cross
          cc.fillStyle = isActive ? '#DC2626' : '#94A3B8';
          cc.strokeStyle = P.ink;
          cc.lineWidth = 3.5;
          roundedRectPath(cc, -34, -90, 68, 68, 16);
          cc.fill();
          cc.stroke();
          cc.fillStyle = '#FFFFFF';
          cc.fillRect(-18, -62, 36, 12);
          cc.fillRect(-6, -74, 12, 36);
        }

        cc.fillStyle = isActive ? P.ink : '#64748B';
        mcText(cc, cd.title, 0, 62, style, 900, 28);
        cc.fillStyle = isActive ? cd.color : '#94A3B8';
        mcText(cc, cd.sub, 0, 104, style, 700, 21);
      });
    });

    // Tense crouched Vet Not cat still emitting purr vibration rings!
    renderContactShadow(c, W / 2, floorY + 10, 134, 22, 0.24);
    drawPurrWaves(c, W / 2, floorY - 125, t * 1.25, '#EF4444', 105);
    const catPose = evaluateCatMotion('sit', t, ['earTwitch'], {
      expression: 'discomfort',
      gazeX: 0,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.36, 1, catPose);
  });

  if (t < 12.16) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 11.83) / 0.33), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'STRES & AĞRI SİNYALİ', '#DC2626', '#FFFFFF', style);
}

function scTextSafe(c: CanvasRenderingContext2D): CanvasRenderingContext2D {
  return c;
}

// ============================================================================
// SCENE 5 — CPM5_FREQUENCY_SCIENCE (17.79 – 27.18s)
// Cue 5 (17.79-22.61): "25 ile 150 hertz arasındaki bu titreşim vücudu sakinleştirir."
// Cue 6 (22.61-27.18): "Hatta kemik ve doku onarımını destekleyen bir öz düzenleme tepkisidir."
// ============================================================================
function renderCPM5FrequencyScience(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 17.79) / (27.18 - 17.79));
  const isRepairPhase = t >= 22.61;
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 235, 285, { arched: true, withCurtains: true });
    drawPlantAsset(c, 120, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 420, 46);

    // Scientific Acoustic Card
    const cardX = 95;
    const cardY = 232;
    const cardW = 890;
    const cardH = 545;
    drawInkCard(c, cardX, cardY, cardW, cardH, 32, '#FFFFFF', P.ink, 5, 9);

    drawInkCard(c, cardX + 24, cardY + 22, cardW - 48, 66, 18, P.navy, P.ink, 3.5, 0);
    c.fillStyle = P.gold;
    mcText(c, '25 – 150 Hz · BİYOLOJİK TİTREŞİM', W / 2, cardY + 56, style, 900, 29);

    if (!isRepairPhase) {
      // Phase 1: Live oscilloscope purr wave (25-150 Hz) + calming nervous system indicator
      const waveX = cardX + 60;
      const waveY = cardY + 125;
      const waveW = cardW - 120;
      const waveH = 215;
      drawInkCard(c, waveX, waveY, waveW, waveH, 24, '#08242E', P.teal, 4, 0);

      // Oscilloscope grid
      c.strokeStyle = 'rgba(94, 234, 212, 0.14)';
      c.lineWidth = 2;
      for (let gx = waveX + 80; gx < waveX + waveW; gx += 80) {
        c.beginPath();
        c.moveTo(gx, waveY);
        c.lineTo(gx, waveY + waveH);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(waveX, waveY + waveH / 2);
      c.lineTo(waveX + waveW, waveY + waveH / 2);
      c.stroke();

      // Animated harmonic purr waveform
      c.strokeStyle = '#5EEAD4';
      c.lineWidth = 6;
      c.lineCap = 'round';
      c.beginPath();
      for (let x = 0; x <= waveW - 40; x += 6) {
        const px = waveX + 20 + x;
        const env = Math.sin((x / (waveW - 40)) * Math.PI);
        const py =
          waveY +
          waveH / 2 +
          Math.sin(x * 0.055 - t * 11) * 56 * env +
          Math.sin(x * 0.12 + t * 7) * 18 * env;
        if (x === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();

      // Secondary golden harmonic curve
      c.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 0; x <= waveW - 40; x += 8) {
        const px = waveX + 20 + x;
        const env = Math.sin((x / (waveW - 40)) * Math.PI);
        const py = waveY + waveH / 2 + Math.cos(x * 0.045 - t * 8) * 34 * env;
        if (x === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();

      // Bottom calming badges
      drawInkCard(c, cardX + 64, cardY + 375, 362, 128, 24, '#ECFDF5', '#10B981', 3.5, 4);
      c.fillStyle = P.teal;
      mcText(c, '25 – 150 Hz', cardX + 245, cardY + 422, style, 900, 34);
      c.fillStyle = P.ink;
      mcText(c, 'Ölçülen Titreşim Aralığı', cardX + 245, cardY + 468, style, 700, 21);

      drawInkCard(c, cardX + 464, cardY + 375, 362, 128, 24, '#FFF8E6', P.gold, 3.5, 4);
      c.fillStyle = '#B45309';
      mcText(c, 'VÜCUDU SAKİNLEŞTİRİR', cardX + 645, cardY + 422, style, 900, 26);
      c.fillStyle = P.ink;
      mcText(c, 'Doğal Yatışma Tepkisi ✓', cardX + 645, cardY + 468, style, 700, 21);
    } else {
      // Phase 2: Bone & tissue repair + self-regulation visual proof!
      const rPop = backOut(clamp((t - 22.61) / 0.35));
      withSafeContext(c, (rc) => {
        rc.translate(W / 2, cardY + 305);
        rc.scale(rPop, rPop);

        // Left: Kemik & Doku Onarımı
        drawInkCard(rc, -385, -182, 362, 364, 26, '#ECFDF5', '#10B981', 4, 6);
        drawBoneIcon(rc, -204, -55, 1.35);
        drawPurrWaves(rc, -204, -55, t, '#10B981', 64);
        rc.fillStyle = P.ink;
        mcText(rc, 'KEMİK & DOKU', -204, 58, style, 900, 28);
        rc.fillStyle = '#047857';
        mcText(rc, 'Onarım Sürecini Destekler', -204, 102, style, 800, 21);

        // Right: Öz Düzenleme Tepkisi
        drawInkCard(rc, 23, -182, 362, 364, 26, '#FFF8E6', P.gold, 4, 6);
        // Balanced wave icon
        rc.strokeStyle = '#D97706';
        rc.lineWidth = 6;
        rc.beginPath();
        rc.arc(204, -55, 48, 0, Math.PI * 2);
        rc.stroke();
        rc.fillStyle = P.gold;
        rc.beginPath();
        rc.arc(204, -55, 22 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
        rc.fill();
        rc.stroke();
        rc.fillStyle = P.ink;
        mcText(rc, 'ÖZ DÜZENLEME', 204, 58, style, 900, 28);
        rc.fillStyle = '#B45309';
        mcText(rc, 'Kendi Kendini Dengeleme', 204, 102, style, 800, 21);
      });
    }

    // Calm Vet Not cat resting peacefully inside soothing vibration waves!
    renderContactShadow(c, W / 2, floorY + 12, 165, 24, 0.22);
    drawPurrWaves(c, W / 2 - 20, floorY - 82, t, P.teal, 118);
    const catPose = evaluateCatMotion('lieDown', t, ['idleBreathing'], {
      expression: 'relaxed',
      gazeX: -0.25,
      gazeY: 0,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.35, -1, catPose);
  });

  if (t < 18.13) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 17.79) / 0.34), P.teal, 0.35);
  }
  drawTopSceneTag(ctx, 'BİLİMSEL GERÇEK', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CPM6_CLINICAL_WARNING (27.18 – 32.36s)
// "Kediniz hareketsiz kalıp saklanarak mırlıyorsa altta yatan bir rahatsızlık olabilir."
// ============================================================================
function renderCPM6ClinicalWarning(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 27.18) / (32.36 - 27.18));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 420, 46);

    // Dim moody tint indicating withdrawal/hiding
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.fillRect(0, 0, W, H);

    // Two warning cards at top
    const cPop = backOut(clamp(sceneP * 3.8 + 0.15));
    withSafeContext(c, (wc) => {
      wc.translate(W / 2, 430);
      wc.scale(cPop, cPop);
      drawInkCard(wc, -425, -182, 850, 364, 32, '#FFFFFF', '#DC2626', 5, 9);
      drawInkCard(wc, -385, -150, 770, 62, 18, '#DC2626', P.ink, 3.5, 0);
      drawWarningTriangleIcon(wc, -295, -119, 22, P.gold, P.ink);
      wc.fillStyle = '#FFFFFF';
      mcText(wc, 'DİKKAT EDİLECEK UYARI İŞARETLERİ', 18, -118, style, 900, 26);

      drawInkCard(wc, -368, -54, 348, 178, 22, '#FEF2F2', '#FCA5A5', 3.5, 4);
      wc.fillStyle = '#DC2626';
      mcText(wc, 'HAREKETSİZLİK', -194, 4, style, 900, 27);
      wc.fillStyle = P.ink;
      mcText(wc, 'İçe kapanma & durgunluk', -194, 52, style, 700, 20);

      drawInkCard(wc, 20, -54, 348, 178, 22, '#FEF2F2', '#FCA5A5', 3.5, 4);
      wc.fillStyle = '#DC2626';
      mcText(wc, 'SAKLANARAK MIRLAMA', 194, 4, style, 900, 25);
      wc.fillStyle = P.ink;
      mcText(wc, 'Koltuk altı / kuytu köşe', 194, 52, style, 700, 20);
    });

    // Cozy low console/table shelf creating a hiding nook on the right
    drawInkCard(c, 360, floorY - 340, 440, 44, 14, '#7C533D', P.ink, 4.5, 6);
    drawInkCard(c, 385, floorY - 296, 26, 296, 8, '#5C3D2E', P.ink, 4, 0);
    drawInkCard(c, 749, floorY - 296, 26, 296, 8, '#5C3D2E', P.ink, 4, 0);
    // Shaded hiding space underneath table
    c.fillStyle = 'rgba(11, 47, 58, 0.24)';
    roundedRectPath(c, 412, floorY - 295, 336, 295, 8);
    c.fill();

    // Hiding crouched Vet Not cat tucked under table with discomfort expression
    drawPurrWaves(c, 580, floorY - 88, t, '#EF4444', 82);
    const catPose = evaluateCatMotion('lieDown', t, ['idleBreathing'], {
      expression: 'discomfort',
      gazeX: -0.2,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, 580, floorY, 1.24, -1, catPose);
  });

  if (t < 27.52) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 27.18) / 0.34), '#FEF2F2', 0.42);
  }
  drawTopSceneTag(ctx, 'UYARI İŞARETİ', '#DC2626', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — CPM7_CLINICAL_NOTE (32.36 – 35.47425s)
// "Böyle bir durumda mutlaka veteriner hekiminize danışın."
// ============================================================================
function renderCPM7ClinicalNote(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 35.47425 - 32.36;
  const sceneP = clamp((t - 32.36) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.05, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical warning card (Video 3 standard!)
    const pop = backOut(clamp(sceneP / 0.3));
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
      cc.fillText('• Hareketsiz kalıp saklanarak mırlama', -246, -4);
      cc.fillText('• İştahsızlık, halsizlik veya ağrı şüphesi', -246, 34);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 22);
      cc.fillText('Altta yatan rahatsızlık muayene edilmelidir.', -246, 76);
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

  if (sceneP > 0.93) {
    const lp = clamp((sceneP - 0.93) / 0.07);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.4;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 32.72) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 32.36) / 0.36), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'ÖNEMLİ HATIRLATMA', P.gold, P.ink, style);
}

export function renderCatPurrMythScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatPurrMythSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CPM1_HOOK':
      renderCPM1Hook(ctx, progress, t, style);
      break;
    case 'CPM2_MYTH_BREAK':
      renderCPM2MythBreak(ctx, progress, t, style);
      break;
    case 'CPM3_HAPPY_PURR':
      renderCPM3HappyPurr(ctx, progress, t, style);
      break;
    case 'CPM4_STRESS_PAIN':
      renderCPM4StressPain(ctx, progress, t, style);
      break;
    case 'CPM5_FREQUENCY_SCIENCE':
      renderCPM5FrequencyScience(ctx, progress, t, style);
      break;
    case 'CPM6_CLINICAL_WARNING':
      renderCPM6ClinicalWarning(ctx, progress, t, style);
      break;
    case 'CPM7_CLINICAL_NOTE':
      renderCPM7ClinicalNote(ctx, progress, t, style);
      break;
  }
}

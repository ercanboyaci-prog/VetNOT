import { drawBrandIcon } from './brandIcons';
import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawDoorwayAsset,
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
  DynamicLayerQueue,
  computeCatAnchors,
  evaluateInteractionPhase,
} from './interactionPhysics';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  drawHumanForegroundArmIK,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatLegRubbingSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_LEG_RUBBING_SCENE_SET = new Set<string>([
  'CLR1_HOOK',
  'CLR2_MYTH_BREAK',
  'CLR3_SCENT_GLANDS',
  'CLR4_SAFE_MARKING',
  'CLR5_DOOR_RETURN',
  'CLR6_FAMILY_BOND',
  'CLR7_CLINICAL_NOTE',
  'CLR8_INTERACTIVE_CTA',
]);

export function isCatLegRubbingScene(sceneId: SceneId): sceneId is CatLegRubbingSceneId {
  return CAT_LEG_RUBBING_SCENE_SET.has(sceneId);
}

export const CAT_LEG_RUBBING_BOTTOM_CALLOUTS: Record<
  CatLegRubbingSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CLR1_HOOK: {
    line1: 'Kediniz ayaklarınıza sürtünürken',
    highlight: 'sadece mama mı istiyor?',
    variant: 'info',
  },
  CLR2_MYTH_BREAK: {
    line1: 'Bu davranışın arkasında',
    highlight: 'sandığınızdan farklı bir neden var',
    variant: 'info',
  },
  CLR3_SCENT_GLANDS: {
    line1: 'Yanak, çene ve kuyruk dibinde',
    highlight: 'özel koku bezleri bulunur',
    variant: 'info',
  },
  CLR4_SAFE_MARKING: {
    line1: 'Kendi kokusunu bırakarak',
    highlight: 'sizi güvenli ve tanıdık işaretler',
    variant: 'safe',
  },
  CLR5_DOOR_RETURN: {
    line1: 'Eve döndüğünüzde yabancı kokuları',
    highlight: 'kendi kokusuyla değiştirir',
    variant: 'info',
  },
  CLR6_FAMILY_BOND: {
    line1: 'Bu hareket kedinizin sizi',
    highlight: 'ailesinin parçası gördüğünü gösterir',
    variant: 'safe',
  },
  CLR7_CLINICAL_NOTE: {
    line1: 'Temastan ani kaçınma veya tepkide',
    highlight: 'veteriner hekiminize danışın',
    variant: 'warning',
  },
  CLR8_INTERACTIVE_CTA: {
    line1: 'Kediniz ne zaman sürtünüyor?',
    highlight: 'Eve dönünce mi, mama saatinde mi?',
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
    drawInkCard(c, x, y, pw, ph, r, cardBg, P.ink, style.labelStyle === 'soft' ? 0 : 3.5, style.labelStyle === 'card' ? 4 : 0);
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
  fill = '#EF4444'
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
    c.beginPath();
    c.moveTo(-radius * 0.34, -radius * 0.34);
    c.lineTo(radius * 0.34, radius * 0.34);
    c.moveTo(radius * 0.34, -radius * 0.34);
    c.lineTo(-radius * 0.34, radius * 0.34);
    c.stroke();
  });
}

/** Draw subtle glowing scent/pheromone arcs radiating from cat cheek/flank onto leg. */
function drawScentWaves(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  t: number,
  color: string = P.gold,
  count = 3,
  maxR = 64
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    for (let i = 0; i < count; i++) {
      const phase = (t * 0.72 + i / count) % 1;
      const r = 14 + phase * maxR;
      c.globalAlpha = (1 - phase) * 0.72;
      c.strokeStyle = color;
      c.lineWidth = 4.5 - phase * 1.8;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, 0, r, -Math.PI * 0.65, Math.PI * 0.15);
      c.stroke();
    }
  });
}

/** Stylized side-profile vector cat diagram highlighting the 3 scent gland zones. */
function drawScentAnatomyCatDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number,
  cheekActive: boolean,
  chinActive: boolean,
  tailActive: boolean,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Subtle ground oval
    c.fillStyle = 'rgba(11, 47, 58, 0.12)';
    c.beginPath();
    c.ellipse(0, 86, 175, 18, 0, 0, Math.PI * 2);
    c.fill();

    // Raised curved tail (pointing up-right)
    c.lineCap = 'round';
    c.strokeStyle = P.ink;
    c.lineWidth = 26;
    c.beginPath();
    c.moveTo(96, -16);
    c.bezierCurveTo(148, -22, 168, -96, 134, -126);
    c.stroke();
    c.strokeStyle = P.amberCat;
    c.lineWidth = 17;
    c.stroke();

    // Legs (4 grounded limbs)
    for (const [lx, darker] of [
      [78, true],
      [62, false],
      [-52, true],
      [-70, false],
    ] as Array<[number, boolean]>) {
      c.fillStyle = darker ? '#D97706' : P.amberCat;
      c.strokeStyle = P.ink;
      c.lineWidth = 4;
      roundedRectPath(c, lx - 12, 14, 24, 68, 12);
      c.fill();
      c.stroke();
      c.fillStyle = P.cream;
      c.beginPath();
      c.ellipse(lx - 2, 82, 14, 8, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Torso
    c.fillStyle = P.amberCat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.ellipse(10, -4, 102, 46, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Back stripes
    c.strokeStyle = P.amberDeep;
    c.lineWidth = 5;
    for (const sx of [-24, 4, 32, 60]) {
      c.beginPath();
      c.moveTo(sx, -45);
      c.quadraticCurveTo(sx + 6, -24, sx - 2, -10);
      c.stroke();
    }

    // Neck & Chest bib
    c.fillStyle = P.cream;
    c.beginPath();
    c.ellipse(-74, 8, 22, 26, 0.3, 0, Math.PI * 2);
    c.fill();

    // Head facing left
    c.save();
    c.translate(-102, -48);

    // Ears
    for (const [ex, ey] of [
      [-12, -32],
      [18, -30],
    ]) {
      c.fillStyle = P.amberCat;
      c.strokeStyle = P.ink;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(ex - 14, ey + 14);
      c.lineTo(ex - 2, ey - 28);
      c.lineTo(ex + 14, ey + 10);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#F7C9B6';
      c.beginPath();
      c.moveTo(ex - 7, ey + 10);
      c.lineTo(ex - 1, ey - 16);
      c.lineTo(ex + 7, ey + 8);
      c.closePath();
      c.fill();
    }

    // Head oval
    c.fillStyle = P.amberCat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.ellipse(0, 0, 44, 38, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Snout/muzzle facing left
    c.fillStyle = P.cream;
    c.beginPath();
    c.ellipse(-28, 12, 18, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 3;
    c.stroke();

    // Nose
    c.fillStyle = '#E58B8B';
    c.beginPath();
    c.arc(-43, 5, 5.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Friendly eye
    c.fillStyle = P.lime;
    c.beginPath();
    c.arc(-18, -8, 8.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(-18, -8, 3, 5.6, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-20, -10.5, 2.2, 0, Math.PI * 2);
    c.fill();

    // Whiskers
    c.strokeStyle = P.ink;
    c.lineWidth = 2;
    for (const wy of [8, 14, 20]) {
      c.beginPath();
      c.moveTo(-34, wy);
      c.lineTo(-64, wy + (wy - 14) * 0.5);
      c.stroke();
    }
    c.restore();

    // Helper for pulsing anatomical scent gland spots + crisp numbered callout
    const drawGlandMarker = (
      gx: number,
      gy: number,
      lx: number,
      ly: number,
      num: string,
      title: string,
      active: boolean,
      color: string,
      badgeW: number
    ) => {
      const pulse = active ? 0.65 + Math.sin(t * 6) * 0.35 : 0.2;
      if (active) {
        c.fillStyle = color;
        c.globalAlpha = 0.22 * pulse;
        c.beginPath();
        c.arc(gx, gy, 28, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = 1;
      }

      // Leader line
      c.strokeStyle = active ? P.ink : '#94A3B8';
      c.lineWidth = 3.2;
      c.beginPath();
      c.moveTo(gx, gy);
      c.lineTo(lx, ly);
      c.stroke();

      // Gland node dot
      c.fillStyle = active ? color : '#CBD5E1';
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(gx, gy, active ? 11 : 8, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Label pill
      drawInkCard(
        c,
        lx - badgeW / 2,
        ly - 22,
        badgeW,
        44,
        14,
        active ? '#FFFFFF' : '#F8FAFC',
        active ? color : '#CBD5E1',
        active ? 3.5 : 2.5,
        active ? 4 : 0
      );
      c.fillStyle = active ? P.ink : '#64748B';
      mcText(c, `${num}. ${title}`, lx, ly + 1, style, 900, 17);
    };

    // 1. Yanak (cheek) scent gland
    drawGlandMarker(-108, -36, -155, -138, '1', 'YANAK BEZİ', cheekActive, '#F59E0B', 175);
    // 2. Çene (chin) scent gland
    drawGlandMarker(-124, -23, -172, 74, '2', 'ÇENE BEZİ', chinActive, '#0F766E', 165);
    // 3. Kuyruk dibi (supracaudal) scent gland
    drawGlandMarker(96, -24, 152, -142, '3', 'KUYRUK DİBİ', tailActive, '#2563EB', 180);
  });
}

// ============================================================================
// SCENE 1 — CLR1_HOOK (0.00 – 4.10s)
// "Kediniz ayaklarınıza sürtünürken sadece mama istediğini mi sanıyorsunuz?"
// ============================================================================
function renderCLR1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 4.1);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 955, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 24, 460, 48);

    // Food bowl on the left side hinting at the common assumption
    drawPetBowlAsset(c, 210, floorY + 6, 'foodBowl', 1.15);

    // Owner standing warmly looking down at cat
    const ownerPose = evaluateHumanMotion('lookAtCat', t, ['blink'], 0.5, 'happiness');
    const ownerX = 635;
    drawAnimatedVetNotHuman(c, ownerX, floorY + 8, 1.54, -1, ownerPose);

    // Cat rubbing affectionately against owner's front leg
    const rubSway = Math.sin(t * 2.5) * 14;
    const catX = 480 + rubSway;
    const catPose = evaluateCatMotion('legRub', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.4,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, catX, floorY + 12, 1.78, 1, catPose);

    // Subtle glowing gold scent wave around leg contact point
    drawScentWaves(c, catX + 64, floorY - 120, t, P.gold, 3, 52);

    // Floating question badge beside bowl/cat
    const bob = Math.sin(t * 4.2) * 7;
    withSafeContext(c, (qc) => {
      qc.translate(290, floorY - 295 + bob);
      drawInkCard(qc, -142, -38, 284, 76, 22, P.gold, P.ink, 4, 6);
      qc.fillStyle = P.ink;
      mcText(qc, 'MAMA MI İSTİYOR?', 0, 1, style, 900, 25);
    });
  });

  // First-frame hook card
  const pop = backOut(clamp(sceneP * 4.0 + 0.25));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 336);
    c.scale(pop, pop);
    drawInkCard(c, -430, -84, 860, 168, 30, P.navy, P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'SANDIĞINIZDAN ÇOK FARKLI', 0, -34, style, 900, 27);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Neden Ayaklarınıza Sürtünüyor?', 0, 25, style, 900, 40);
  });

  drawTopSceneTag(ctx, 'KEDİ DAVRANIŞI', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CLR2_MYTH_BREAK (4.10 – 8.35s)
// "Aslında bunun arkasında sandığınızdan çok daha ilginç bir neden var."
// ============================================================================
function renderCLR2MythBreak(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 4.1) / (8.35 - 4.1));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.048 }, sceneP, t);
  const revealFact = t >= 6.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 125, floorY, 0.94);
    drawPlantAsset(c, 210, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 24, 420, 44);
    renderSoftDirectionalLight(c, 220, -0.04, 0.12);

    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 495);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -205, 850, 410, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -255, -168, 510, 62, 31, P.teal, P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'GERÇEK SEBEBİ NE?', 0, -136, style, 900, 27);

      mc.fillStyle = P.ink;
      mcText(mc, 'Sadece Açlık Değil!', 0, -34, style, 900, 48);

      // Left box: Myth
      drawInkCard(mc, -372, 52, 344, 102, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      drawCrossBadgeIcon(mc, -328, 103, 19, '#DC2626');
      mc.fillStyle = '#DC2626';
      mcText(mc, 'SADECE MAMA', -172, 104, style, 900, 25);

      // Right box: Fact
      const rScale = revealFact ? 1 + Math.sin(clamp((t - 6.0) / 0.3) * Math.PI) * 0.045 : 1;
      withSafeContext(mc, (rc) => {
        rc.translate(200, 103);
        rc.scale(rScale, rScale);
        drawInkCard(rc, -172, -51, 344, 102, 22, '#ECFDF5', '#10B981', revealFact ? 4.5 : 3.5, 4);
        drawCheckBadgeIcon(rc, -128, 0, 19, '#10B981');
        rc.fillStyle = '#047857';
        mcText(rc, 'KOKU İLETİŞİMİ', 24, 1, style, 900, 24);
      });
    });

    // Curious head-tilted cat + thinking owner
    const ownerPose = evaluateHumanMotion('thinking', t, ['blink'], 0.5, 'curiosity');
    drawAnimatedVetNotHuman(c, 710, floorY + 8, 1.48, -1, ownerPose);

    const catPose = evaluateCatMotion('headTilt', t, ['tailSway', 'blink'], {
      expression: 'curiosity',
      gazeX: 0.35,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 365, floorY + 10, 1.65, 1, catPose);
  });

  if (t < 4.44) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 4.1) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'SANDIĞINDAN FARKLI', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CLR3_SCENT_GLANDS (8.35 – 13.46s)
// "Kedilerin yanaklarında, çenesinde ve kuyruk dibinde özel koku bezleri bulunur."
// ============================================================================
function renderCLR3ScentGlands(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 8.35) / (13.46 - 8.35));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  const cheekActive = t >= 9.0;
  const chinActive = t >= 10.3;
  const tailActive = t >= 11.5;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 75, floorY, 190, 165);
    drawWallClockAsset(c, 170, floorY - 260, 48);
    drawPlantAsset(c, 955, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 24, 420, 44);

    // Main Scientific Anatomy Diagram Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 650);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -415, 860, 830, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -390, -382, 780, 68, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'ÖZEL KOKU BEZLERİ (FEROMON)', 0, -347, style, 900, 29);

      // Warm diagram canvas area
      drawInkCard(mc, -390, -292, 780, 470, 26, '#FFF8E6', P.teal, 4, 0);

      drawScentAnatomyCatDiagram(
        mc,
        12,
        -20,
        1.5,
        t,
        cheekActive,
        chinActive,
        tailActive,
        style
      );

      // Bottom 3 highlight tiles synced to spoken sequence
      const zones = [
        { title: '1. YANAK', desc: 'Yüz feromonu', active: cheekActive, bg: '#FFFBEB', border: P.gold, fg: '#B45309' },
        { title: '2. ÇENE', desc: 'Tanıdık imza', active: chinActive, bg: '#ECFDF5', border: '#10B981', fg: '#047857' },
        { title: '3. KUYRUK DİBİ', desc: 'Grup kokusu', active: tailActive, bg: '#EFF6FF', border: '#2563EB', fg: '#1D4ED8' },
      ];
      zones.forEach((z, idx) => {
        const tx = -390 + idx * 268;
        drawInkCard(
          mc,
          tx,
          206,
          244,
          174,
          22,
          z.active ? z.bg : '#F8FAFC',
          z.active ? z.border : '#CBD5E1',
          z.active ? 4 : 3,
          z.active ? 5 : 2
        );
        mc.fillStyle = z.active ? z.fg : '#64748B';
        mcText(mc, z.title, tx + 122, 268, style, 900, 24);
        mc.fillStyle = z.active ? P.ink : '#94A3B8';
        mcText(mc, z.desc, tx + 122, 320, style, 700, 21);
      });
    });
  });

  if (t < 8.69) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 8.35) / 0.34), P.teal, 0.34);
  }
  drawTopSceneTag(ctx, 'ANATOMİK BİLİM', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 4 — CLR4_SAFE_MARKING (13.46 – 19.85s)
// "Bacaklarınıza sürtünerek size kendi kokusunu bırakır; yani sizi güvenli ve tanıdık olarak işaretler."
// ============================================================================
function renderCLR4SafeMarking(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 13.46) / (19.85 - 13.46));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);
  const safeHighlight = t >= 16.58;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'sideboardArt');
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Top explanation card showing pheromone transfer + safe stamp
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -168, 850, 336, 32, '#FFFFFF', safeHighlight ? '#10B981' : P.teal, 5, 9);

      drawInkCard(mc, -385, -134, 770, 62, 18, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'KOKUYLA GÜVEN İŞARETLEMESİ', 0, -102, style, 900, 28);

      // Left tile: Koku Bırakma
      drawInkCard(mc, -385, -42, 368, 178, 22, '#FFFBEB', P.gold, 3.5, 4);
      mc.fillStyle = '#B45309';
      mcText(mc, 'KENDİ KOKUSU', -201, 14, style, 900, 26);
      mc.fillStyle = P.ink;
      mcText(mc, 'Yüz bezlerinden', -201, 60, style, 700, 21);
      mcText(mc, 'bacağınıza aktarılır', -201, 90, style, 700, 21);

      // Right tile: Güvenli & Tanıdık (pops cleanly at 16.58s)
      const rScale = safeHighlight ? 1 + Math.sin(clamp((t - 16.58) / 0.35) * Math.PI) * 0.045 : 1;
      withSafeContext(mc, (rc) => {
        rc.translate(201, 47);
        rc.scale(rScale, rScale);
        drawInkCard(
          rc,
          -184,
          -89,
          368,
          178,
          22,
          safeHighlight ? '#ECFDF5' : '#F8FAFC',
          safeHighlight ? '#10B981' : '#CBD5E1',
          safeHighlight ? 4.5 : 3.5,
          4
        );
        drawCheckBadgeIcon(rc, -146, -32, 16, '#10B981');
        rc.fillStyle = safeHighlight ? '#047857' : '#64748B';
        mcText(rc, 'GÜVENLİ & TANIDIK', 18, -32, style, 900, 22);
        rc.fillStyle = P.ink;
        mcText(rc, 'Sizi güvenilir birey', 0, 14, style, 700, 21);
        mcText(rc, 'olarak işaretler', 0, 44, style, 700, 21);
      });
    });

    // Warm animated interaction: Owner & leg-rubbing cat with floating scent rings
    const ownerPose = evaluateHumanMotion('petCat', t, ['lookAtCat', 'blink'], 0.6, 'happiness');
    const ownerX = 635;
    const ownerScale = 1.6;
    const catRub = Math.sin(t * 2.8) * 18;
    const catX = 468 + catRub;
    const catPose = evaluateCatMotion('legRub', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.45,
      gazeY: -0.35,
    });
    const catAnchors = computeCatAnchors(catX, floorY + 12, 1.88, 1, catPose);
    const petTarget = {
      x: catAnchors.catHead.x + Math.sin(t * 4.5) * 10,
      y: catAnchors.catHead.y + 4,
    };

    const layers = new DynamicLayerQueue();
    layers.add('characterBody', () => {
      drawAnimatedVetNotHuman(c, ownerX, floorY + 8, ownerScale, -1, ownerPose, {
        skipNearArm: true,
      });
      drawAnimatedVetNotCat(c, catX, floorY + 12, 1.88, 1, catPose);
    });
    layers.add('foregroundInteractionLimbs', () => {
      drawHumanForegroundArmIK(c, ownerX, floorY + 8, ownerScale, -1, ownerPose, 'near', {
        worldTarget: petTarget,
        weight: 0.85,
        bendSign: 1,
      });
    });
    layers.flush();

    // Expanding golden & teal scent rings at cheek-to-leg contact
    drawScentWaves(c, catX + 68, floorY - 125, t, P.gold, 4, 82);
    drawScentWaves(c, ownerX - 42, floorY - 95, t + 0.4, P.tealBright, 3, 64);
  });

  if (t < 13.8) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 13.46) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'GÜVEN İŞARETİ', '#10B981', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CLR5_DOOR_RETURN (19.85 – 25.45s)
// "Özellikle eve döndüğünüzde, dışarıdan getirdiğiniz yabancı kokuları kendi kokusuyla değiştirir."
// ============================================================================
function renderCLR5DoorReturn(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 19.85) / (25.45 - 19.85));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);
  const replaced = t >= 22.8;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawDoorwayAsset(c, 68, floorY - 520, 220, 520, 0.25, fontStr(style, 800, 18), {
      label: 'GİRİŞ',
      doorColor: P.teal,
    });
    drawPlantAsset(c, 955, floorY, 0.9);
    drawRugAsset(c, 560, floorY + 26, 440, 46);

    // Top Scent Replacement Process Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -165, 850, 330, 32, '#FFFFFF', P.navy, 5, 9);

      drawInkCard(mc, -385, -132, 770, 62, 18, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'EVE DÖNÜŞTE KOKU YENİLEME', 0, -100, style, 900, 28);

      // Left box: Foreign Outside Scents
      drawInkCard(mc, -385, -42, 330, 172, 22, '#EFF6FF', '#64748B', 3.5, 4);
      mc.fillStyle = '#475569';
      mcText(mc, 'YABANCI KOKULAR', -220, 8, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, 'Sokak, eşya ve', -220, 54, style, 700, 21);
      mcText(mc, 'dış ortam izleri', -220, 84, style, 700, 21);
      if (replaced) {
        drawCrossBadgeIcon(mc, -82, -16, 17, '#EF4444');
      }

      // Arrow between boxes
      mc.strokeStyle = P.teal;
      mc.lineWidth = 6;
      mc.lineCap = 'round';
      mc.beginPath();
      mc.moveTo(-42, 44);
      mc.lineTo(38, 44);
      mc.lineTo(20, 26);
      mc.moveTo(38, 44);
      mc.lineTo(20, 62);
      mc.stroke();

      // Right box: Cat's Own Scent
      drawInkCard(
        mc,
        55,
        -42,
        330,
        172,
        22,
        replaced ? '#ECFDF5' : '#FFFBEB',
        replaced ? '#10B981' : P.gold,
        replaced ? 4.5 : 3.5,
        4
      );
      mc.fillStyle = replaced ? '#047857' : '#B45309';
      mcText(mc, 'KEDİNİN KOKUSU', 220, 8, style, 900, 24);
      mc.fillStyle = P.ink;
      mcText(mc, 'Tanıdık feromonla', 220, 54, style, 700, 21);
      mcText(mc, 'kokunuzu tazeler', 220, 84, style, 700, 21);
      if (replaced) {
        drawCheckBadgeIcon(mc, 358, -16, 17, '#10B981');
      }
    });

    // Owner stepping inside from doorway, cat weaving right around legs
    const stepX = 435 + Math.min(1, sceneP * 1.8) * 145;
    const ownerPose = evaluateHumanMotion(
      sceneP < 0.4 ? 'walk' : 'lookAtCat',
      t,
      ['blink'],
      0.5,
      'happiness'
    );
    drawAnimatedVetNotHuman(c, stepX, floorY + 8, 1.54, 1, ownerPose);

    const catX = stepX + 140 + Math.sin(t * 2.9) * 16;
    const catPose = evaluateCatMotion('legRub', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: -0.4,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, catX, floorY + 12, 1.78, -1, catPose);

    // Visual scent swap circles near ankles
    drawScentWaves(c, stepX + 35, floorY - 95, t, replaced ? '#10B981' : P.gold, 3, 66);
  });

  if (t < 20.19) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 19.85) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'EVE DÖNÜŞ RİTÜELİ', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 6 — CLR6_FAMILY_BOND (25.45 – 30.52s)
// "Kısacası bu hareket, kedinizin sizi ailesinin bir parçası olarak gördüğünü gösterir."
// ============================================================================
function renderCLR6FamilyBond(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 25.45) / (30.52 - 25.45));
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 585, floorY, 435, 200);
    drawWallFrameAsset(c, 775, 880, 160, 125, P.creamWarm, 'hills');
    drawPlantAsset(c, 130, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Warm Payoff Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 435);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -162, 850, 324, 32, '#FFFFFF', '#0F766E', 5, 9);

      drawInkCard(mc, -385, -128, 770, 62, 18, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'ORTAK GRUP KOKUSU · AİLE BAĞI', 0, -96, style, 900, 29);

      mc.fillStyle = P.ink;
      mcText(mc, 'Ailesinin Bir Parçasısınız', 0, 2, style, 900, 42);

      drawInkCard(mc, -340, 60, 680, 70, 18, '#ECFDF5', '#10B981', 3.5, 0);
      drawCheckBadgeIcon(mc, -296, 95, 17, '#10B981');
      mc.fillStyle = '#047857';
      mcText(mc, 'Sosyal bağ kurma ve güven paylaşımı', 16, 96, style, 800, 24);
    });

    // Warm owner bending/petting relaxed happy cat
    const ownerPose = evaluateHumanMotion('petCat', t, ['lookAtCat', 'blink'], 0.72, 'happiness');
    const ownerX = 635;
    const ownerScale = 1.58;
    const catX = 450;
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'happiness',
      gazeX: 0.4,
      gazeY: -0.3,
    });
    const catAnchors = computeCatAnchors(catX, floorY + 12, 1.85, 1, catPose);
    const petTarget = {
      x: catAnchors.catHead.x + Math.sin(t * 4.2) * 10,
      y: catAnchors.catHead.y + 4,
    };
    const petPhase = evaluateInteractionPhase(sceneP, {
      approachEnd: 0.05,
      reachEnd: 0.22,
      contactEnd: 0.92,
      releaseStart: 0.98,
    });

    const layers = new DynamicLayerQueue();
    layers.add('characterBody', () => {
      drawAnimatedVetNotHuman(c, ownerX, floorY + 8, ownerScale, -1, ownerPose, {
        skipNearArm: true,
      });
      drawAnimatedVetNotCat(c, catX, floorY + 12, 1.85, 1, catPose);
    });
    layers.add('foregroundInteractionLimbs', () => {
      drawHumanForegroundArmIK(c, ownerX, floorY + 8, ownerScale, -1, ownerPose, 'near', {
        worldTarget: petTarget,
        weight: petPhase.ikWeight,
        bendSign: 1,
      });
    });
    layers.flush();

    // Pure Vet Not vector affection hearts (zero Unicode emojis)
    for (let i = 0; i < 4; i++) {
      const hp = (t * 0.45 + i * 0.25) % 1;
      const hx = 520 + Math.sin(hp * Math.PI * 2 + i) * 58 + (i - 1.5) * 32;
      const hy = 980 - hp * 310;
      const hAlpha = Math.sin(hp * Math.PI) * 0.88;
      drawBrandIcon(c, 'heart', hx, hy, 28 + (i % 2) * 8, {
        fill: i % 2 === 0 ? P.gold : '#FB7185',
        alpha: hAlpha,
      });
    }
  });

  if (t < 25.79) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 25.45) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'GÜVEN & AİLE BAĞI', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — CLR7_CLINICAL_NOTE (30.52 – 36.75s)
// "Ancak kediniz temastan aniden kaçınıyor ya da dokunulmasına tepki veriyorsa, veteriner hekiminize danışın."
// ============================================================================
function renderCLR7ClinicalNote(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 36.75 - 30.52;
  const sceneP = clamp((t - 30.52) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical Behavior Change Warning Card
    const pop = backOut(clamp(sceneP / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 456);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -124, 860, 248, 30, P.white, P.ink, 5, 8);

      // Amber medical attention badge
      cc.fillStyle = P.gold;
      cc.strokeStyle = P.ink;
      cc.lineWidth = 4;
      roundedRectPath(cc, -386, -54, 108, 108, 24);
      cc.fill();
      cc.stroke();
      cc.fillStyle = P.ink;
      roundedRectPath(cc, -339, -30, 14, 38, 7);
      cc.fill();
      cc.beginPath();
      cc.arc(-332, 24, 8, 0, Math.PI * 2);
      cc.fill();

      cc.textAlign = 'left';
      cc.textBaseline = 'middle';
      cc.fillStyle = '#B45309';
      cc.font = fontStr(style, 900, 30);
      cc.fillText('NE ZAMAN HEKİME DANIŞMALI?', -246, -52);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 23);
      cc.fillText('• Temastan ve sürtünmeden aniden kaçınma', -246, -6);
      cc.fillText('• Dokunulduğunda hassasiyet veya tepki verme', -246, 32);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 22);
      cc.fillText('Ağrı ya da stres yönünden veteriner muayenesi önemlidir.', -246, 74);
    });

    renderScientificGraphic(
      c,
      {
        type: 'warningPulse',
        startTime: 0,
        endTime: 10,
        x: 208,
        y: 456,
        scale: 0.92,
        color: P.gold,
        opacity: 0.36,
      },
      t
    );

    renderContactShadow(c, 395, floorY + 8, 96, 18, 0.22);
    drawAnimatedVetNotVet(c, 395, floorY, 1.48, t);

    const catPose = evaluateCatMotion('sit', t, ['blink', 'earTwitch'], {
      expression: 'curiosity',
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

  if (t < 30.86) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 30.52) / 0.34), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'KLİNİK HATIRLATMA', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 8 — CLR8_INTERACTIVE_CTA (36.75 – 42.919125s)
// "Peki sizin kediniz en çok ne zaman ayaklarınıza sürtünüyor? Eve döndüğünüzde mi, yoksa mama saatinde mi?"
// ============================================================================
function renderCLR8InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 42.919125 - 36.75;
  const sceneP = clamp((t - 36.75) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const doorHighlight = t >= 40.0 && t < 41.55;
  const foodHighlight = t >= 41.55;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'bookshelfCorner');
    drawPlantAsset(c, 210, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Interactive Question Header Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZ NE ZAMAN SÜRTÜNÜYOR?', 0, -28, style, 900, 30);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Paylaşın!', 0, 30, style, 900, 38);
    });

    // Left pedestal card: 1. EVE DÖNÜNCE (Door + greeting rubbing cat)
    const dScale = doorHighlight ? 1.07 : 1.0;
    withSafeContext(c, (lc) => {
      lc.translate(310, 815);
      lc.scale(dScale, dScale);
      drawInkCard(
        lc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        doorHighlight ? '#0F766E' : P.ink,
        doorHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      lc.fillStyle = '#FFFFFF';
      mcText(lc, '1. EVE DÖNÜNCE', 0, -206, style, 900, 27);

      // Compact vector front door graphic behind left side of card
      drawInkCard(lc, -126, -135, 168, 255, 16, '#E2E8F0', P.ink, 3.5, 0);
      drawInkCard(lc, -110, -115, 136, 235, 10, '#F8FAFC', P.teal, 3, 0);
      lc.fillStyle = P.gold;
      lc.strokeStyle = P.ink;
      lc.lineWidth = 2.5;
      lc.beginPath();
      lc.arc(-2, 0, 8, 0, Math.PI * 2);
      lc.fill();
      lc.stroke();

      const doorCatPose = evaluateCatMotion('legRub', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: -0.25,
        gazeY: -0.25,
      });
      drawAnimatedVetNotCat(lc, 32, 222, 1.44, -1, doorCatPose);
      if (doorHighlight) {
        drawScentWaves(lc, -22, 92, t, P.tealBright, 2, 48);
      }
    });

    // Right pedestal card: 2. MAMA SAATİNDE (Food bowl + eager cat)
    const fScale = foodHighlight ? 1.07 : 1.0;
    withSafeContext(c, (rc) => {
      rc.translate(770, 815);
      rc.scale(fScale, fScale);
      drawInkCard(
        rc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        foodHighlight ? '#D97706' : P.ink,
        foodHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      rc.fillStyle = P.ink;
      mcText(rc, '2. MAMA SAATİNDE', 0, -206, style, 900, 26);

      // Pet food bowl drawn neatly inside pedestal card
      drawPetBowlAsset(rc, -74, 225, 'foodBowl', 0.96);

      const foodCatPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'curiosity',
        gazeX: -0.35,
        gazeY: -0.3,
      });
      drawAnimatedVetNotCat(rc, 62, 222, 1.44, -1, foodCatPose);
    });
  });

  if (sceneP > 0.93) {
    const lp = clamp((sceneP - 0.93) / 0.07);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.35;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 37.09) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 36.75) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KEDİN NE ZAMAN?', P.teal, '#FFFFFF', style);
}

export function renderCatLegRubbingScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatLegRubbingSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CLR1_HOOK':
      renderCLR1Hook(ctx, progress, t, style);
      break;
    case 'CLR2_MYTH_BREAK':
      renderCLR2MythBreak(ctx, progress, t, style);
      break;
    case 'CLR3_SCENT_GLANDS':
      renderCLR3ScentGlands(ctx, progress, t, style);
      break;
    case 'CLR4_SAFE_MARKING':
      renderCLR4SafeMarking(ctx, progress, t, style);
      break;
    case 'CLR5_DOOR_RETURN':
      renderCLR5DoorReturn(ctx, progress, t, style);
      break;
    case 'CLR6_FAMILY_BOND':
      renderCLR6FamilyBond(ctx, progress, t, style);
      break;
    case 'CLR7_CLINICAL_NOTE':
      renderCLR7ClinicalNote(ctx, progress, t, style);
      break;
    case 'CLR8_INTERACTIVE_CTA':
      renderCLR8InteractiveCta(ctx, progress, t, style);
      break;
  }
}

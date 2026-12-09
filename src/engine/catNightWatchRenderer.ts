import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawClinicCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawWallFrameAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotVet,
  evaluateCatMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatNightWatchSceneId, SceneId, TextStyleSettings } from './types';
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

const CAT_NIGHT_SCENE_SET = new Set<string>([
  'CN1_HOOK',
  'CN2_CURIOSITY',
  'CN3_CREPUSCULAR',
  'CN4_NIGHT_VISION',
  'CN5_BOND_SECURITY',
  'CN6_ROUTINE',
  'CN7_PAYOFF',
  'CN8_CLINICAL_NOTE',
]);

export function isCatNightWatchScene(sceneId: SceneId): sceneId is CatNightWatchSceneId {
  return CAT_NIGHT_SCENE_SET.has(sceneId);
}

export const CAT_NIGHT_WATCH_BOTTOM_CALLOUTS: Record<
  CatNightWatchSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CN1_HOOK: {
    line1: 'Gece uyanıp kedinizin karanlıkta',
    highlight: 'sizi izlediğini gördünüz mü?',
    variant: 'info',
  },
  CN2_CURIOSITY: {
    line1: 'Bu ürkütücü değil;',
    highlight: 'arkasında üç doğal neden var!',
    variant: 'info',
  },
  CN3_CREPUSCULAR: {
    line1: '1. Biyolojik saat · Kediler',
    highlight: 'alacakaranlıkta aktiftir',
    variant: 'info',
  },
  CN4_NIGHT_VISION: {
    line1: 'Göz yapıları sayesinde',
    highlight: 'loş ışıkta çok iyi görürler',
    variant: 'info',
  },
  CN5_BOND_SECURITY: {
    line1: '2. Merak & Güven · Nefesinizi',
    highlight: 've alanı takip ederler',
    variant: 'info',
  },
  CN6_ROUTINE: {
    line1: '3. Rutin beklentisi · Mama,',
    highlight: 'oyun ya da ilgi saati',
    variant: 'info',
  },
  CN7_PAYOFF: {
    line1: 'Sizi izlemesi çoğu zaman',
    highlight: 'bağ ve rutinle ilgilidir',
    variant: 'safe',
  },
  CN8_CLINICAL_NOTE: {
    line1: 'Ani gece miyavlaması varsa',
    highlight: 'veteriner hekime danışın',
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
  strokeW = 5,
  shadow = 7
) {
  if (shadow > 0) {
    ctx.fillStyle = P.ink;
    roundedRectPath(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  if (strokeW > 0) {
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }
}

function drawTopSceneTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  bg: string,
  fg: string,
  style: TextStyleSettings,
  y = 196
) {
  withSafeContext(ctx, (c) => {
    const text = style.textCase === 'upper' ? label.toLocaleUpperCase('tr-TR') : label;
    c.font = fontStr(style, 800, 26);
    const tw = c.measureText(text).width;
    const bw = Math.min(820, tw + 56);
    const bh = 56;
    drawInkCard(c, W * 0.5 - bw * 0.5, y - bh * 0.5, bw, bh, 18, bg, 4, 5);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, W * 0.5, y + 1);
  });
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, fill: string, alpha = 1) {
  withSafeContext(ctx, (c) => {
    c.globalAlpha = alpha;
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = Math.max(2.2, size * 0.14);
    c.beginPath();
    c.moveTo(0, size * 0.36);
    c.bezierCurveTo(-size * 0.9, -size * 0.2, -size * 0.75, -size * 0.95, 0, -size * 0.35);
    c.bezierCurveTo(size * 0.75, -size * 0.95, size * 0.9, -size * 0.2, 0, size * 0.36);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

/** Draw rich stylized twilight/night bedroom backdrop with moonlit window & soft lamp glow. */
function drawNightBedroomBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  floorY: number,
  dawnBlend = 0
) {
  // Wall gradient smoothly interpolates from deep teal-blue twilight to warm dawn peach-cream
  const g = ctx.createLinearGradient(0, 0, 0, floorY);
  if (dawnBlend < 0.05) {
    g.addColorStop(0, '#164252');
    g.addColorStop(0.58, '#235B6E');
    g.addColorStop(1, '#306E82');
  } else {
    g.addColorStop(0, '#4E7B96');
    g.addColorStop(0.55, '#B7C7CC');
    g.addColorStop(1, '#F5DEC0');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, floorY);

  // Subtle wainscotting trim
  ctx.fillStyle = dawnBlend < 0.05 ? '#1B4D5E' : '#E7D4B8';
  ctx.fillRect(0, floorY - 220, W, 220);
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, floorY - 224, W, 5);
  ctx.fillRect(0, floorY - 20, W, 20);

  // Warm wooden floor
  const fg = ctx.createLinearGradient(0, floorY, 0, H);
  fg.addColorStop(0, dawnBlend < 0.05 ? '#5E4B3B' : '#C7A27A');
  fg.addColorStop(1, dawnBlend < 0.05 ? '#433428' : '#A9825A');
  ctx.fillStyle = fg;
  ctx.fillRect(0, floorY, W, H - floorY);
  ctx.fillStyle = P.ink;
  ctx.fillRect(0, floorY - 2, W, 6);

  // Bedroom window on upper left-center
  const wx = 120;
  const wy = 290;
  const ww = 290;
  const wh = 340;
  drawInkCard(ctx, wx - 14, wy - 14, ww + 28, wh + 28, 18, dawnBlend < 0.05 ? '#DCEAF0' : P.cream, 5, 6);

  // Sky inside window
  const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  if (dawnBlend < 0.05) {
    sky.addColorStop(0, '#0B2433');
    sky.addColorStop(1, '#1E5270');
  } else {
    sky.addColorStop(0, '#3B6F94');
    sky.addColorStop(0.55, '#F5B971');
    sky.addColorStop(1, '#FFF1C1');
  }
  ctx.fillStyle = sky;
  roundedRectPath(ctx, wx, wy, ww, wh, 10);
  ctx.fill();

  if (dawnBlend < 0.05) {
    // Twinkling stars
    const stars = [
      [wx + 55, wy + 68, 4.2],
      [wx + 125, wy + 46, 3.0],
      [wx + 230, wy + 128, 3.6],
      [wx + 74, wy + 165, 2.8],
      [wx + 178, wy + 190, 3.2],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy, sr] = stars[i];
      const pulse = 0.65 + 0.35 * Math.sin(t * 2.8 + i * 1.4);
      ctx.fillStyle = `rgba(255, 248, 220, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crescent moon
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(wx + 210, wy + 80, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#103145';
    ctx.beginPath();
    ctx.arc(wx + 226, wy + 70, 32, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rising dawn sun
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(wx + ww * 0.5, wy + wh - 55, 58, 0, Math.PI * 2);
    ctx.fill();
  }

  // Window mullions
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy);
  ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh / 2);
  ctx.lineTo(wx + ww, wy + wh / 2);
  ctx.stroke();

  // Diagonal light shaft entering bedroom
  withSafeContext(ctx, (c) => {
    const beam = c.createLinearGradient(wx + ww * 0.5, wy, wx + ww + 340, floorY);
    beam.addColorStop(0, dawnBlend < 0.05 ? 'rgba(186, 230, 253, 0.22)' : 'rgba(254, 240, 138, 0.34)');
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
    c.fillStyle = beam;
    c.beginPath();
    c.moveTo(wx, wy + wh);
    c.lineTo(wx + ww, wy);
    c.lineTo(wx + ww + 460, floorY + 120);
    c.lineTo(wx + 120, floorY + 120);
    c.closePath();
    c.fill();
  });
}

/** Draw stylized cozy bed + sleeping/waking owner under quilt. */
function drawCozyBedAndOwner(
  ctx: CanvasRenderingContext2D,
  bedX: number,
  floorY: number,
  mode: 'waking' | 'sleeping',
  t: number
) {
  const bedW = 680;
  const bedH = 260;
  const topY = floorY - bedH;

  // Bed contact shadow
  renderContactShadow(ctx, bedX + bedW * 0.5, floorY + 12, bedW * 0.52, 24, 0.28);

  // Wooden headboard (left)
  drawInkCard(ctx, bedX - 18, topY - 170, 56, bedH + 170, 16, '#8B5E3C', 5, 0);
  // Mattress
  drawInkCard(ctx, bedX + 20, topY, bedW - 20, 135, 22, P.cream, 5, 0);
  // Pillow
  drawInkCard(ctx, bedX + 42, topY - 46, 175, 68, 28, '#FFFFFF', 4, 0);

  // Owner head on pillow
  const breath = Math.sin(t * 2.1) * 3.5;
  const hx = mode === 'waking' ? bedX + 165 : bedX + 135;
  const hy = mode === 'waking' ? topY - 82 : topY - 44 + breath * 0.4;

  withSafeContext(ctx, (c) => {
    // Hair bun / waves behind head
    c.fillStyle = '#6B3E26';
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.arc(hx - 24, hy - 8, 46, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Face
    c.fillStyle = '#FAD3B3';
    c.beginPath();
    c.arc(hx + 6, hy, 42, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Soft bangs
    c.fillStyle = '#6B3E26';
    c.beginPath();
    c.arc(hx + 2, hy - 14, 40, Math.PI * 0.95, Math.PI * 1.95);
    c.fill();
    c.stroke();

    // Eyes
    if (mode === 'waking') {
      // Surprised wide awake eyes glancing right toward cat!
      for (const ex of [hx + 6, hx + 27]) {
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(ex, hy - 2, 9, 10.5, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = P.ink;
        c.lineWidth = 2.6;
        c.stroke();
        c.fillStyle = P.ink;
        c.beginPath();
        c.arc(ex + 3, hy - 2, 4.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(ex + 4.5, hy - 4, 1.8, 0, Math.PI * 2);
        c.fill();
      }
      // Small surprised O mouth
      c.fillStyle = '#9F3A38';
      c.beginPath();
      c.ellipse(hx + 17, hy + 19, 6, 7.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else {
      // Peaceful closed eyes
      c.strokeStyle = P.ink;
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      for (const ex of [hx + 6, hx + 26]) {
        c.beginPath();
        c.arc(ex, hy, 7, 0.2, Math.PI - 0.2);
        c.stroke();
      }
      // Soft calm smile
      c.beginPath();
      c.arc(hx + 16, hy + 14, 7, 0.15, Math.PI - 0.15);
      c.stroke();
    }
  });

  // Cozy petrol-sky quilt rising gently with breathing
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#6FA8C7';
    c.strokeStyle = P.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(bedX + 185, topY + 2);
    c.quadraticCurveTo(bedX + 360, topY - 48 - breath * 2.2, bedX + 540, topY - 12 - breath);
    c.lineTo(bedX + bedW, topY + 8);
    c.lineTo(bedX + bedW, topY + 135);
    c.lineTo(bedX + 175, topY + 135);
    c.closePath();
    c.fill();
    c.stroke();

    // Folded cream blanket cuff
    c.fillStyle = '#E6F4F1';
    roundedRectPath(c, bedX + 170, topY - 10, 44, 145, 14);
    c.fill();
    c.stroke();
  });

  // Wooden bed frame & legs
  drawInkCard(ctx, bedX, topY + 120, bedW + 14, 70, 12, '#9C6B43', 5, 0);
  drawInkCard(ctx, bedX + 18, topY + 185, 36, 75, 8, '#7A5130', 4, 0);
  drawInkCard(ctx, bedX + bedW - 44, topY + 185, 36, 75, 8, '#7A5130', 4, 0);
}

// ============================================================================
// SCENE 1 · CN1_HOOK (0.00 – 3.64s)
// "Gece uyanıp kedinizin karanlıkta sizi izlediğini gördünüz mü?"
// ============================================================================
function renderCN1Hook(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1280;
  const cam = evaluateCamera(
    { type: 'zoomIn', fromZoom: 1.0, toZoom: 1.12, fromPanX: 0, toPanX: -48, fromPanY: 0, toPanY: -22 },
    progress,
    t
  );

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawNightBedroomBackdrop(c, t, floorY, 0);

    // Nightstand + soft warm bedside clock (03:14)
    drawInkCard(c, 818, floorY - 210, 180, 210, 14, '#8B5E3C', 5, 6);
    drawInkCard(c, 848, floorY - 270, 120, 62, 12, '#0B2F3A', 4, 0);
    c.fillStyle = '#A7F3D0';
    c.font = fontStr(style, 900, 30);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('03:14', 908, floorY - 239);

    // Bed + waking surprised owner
    drawCozyBedAndOwner(c, 92, floorY, 'waking', t);

    // Vet Not cat perched at foot of bed staring directly back at owner!
    const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'idleBreathing'], {
      expression: 'alert',
      gazeX: -0.65,
      gazeY: -0.05,
    });
    drawAnimatedVetNotCat(c, 690, floorY - 256, 1.88, -1, catPose);

    // Subtle luminous yellow-green eye reflection glow in moonlight (Tapetum lucidum hook!)
    const glowPulse = 0.45 + 0.25 * Math.sin(t * 5.0);
    withSafeContext(c, (gc) => {
      const rg = gc.createRadialGradient(646, floorY - 404, 6, 646, floorY - 404, 58);
      rg.addColorStop(0, `rgba(217, 249, 157, ${glowPulse.toFixed(2)})`);
      rg.addColorStop(1, 'rgba(163, 217, 119, 0)');
      gc.fillStyle = rg;
      gc.beginPath();
      gc.arc(646, floorY - 404, 58, 0, Math.PI * 2);
      gc.fill();
    });

    // Subtle dashed gaze line connecting cat eyes → waking owner
    withSafeContext(c, (gc) => {
      gc.strokeStyle = 'rgba(251, 191, 36, 0.58)';
      gc.lineWidth = 4;
      gc.setLineDash([12, 12]);
      gc.lineDashOffset = -t * 36;
      gc.beginPath();
      gc.moveTo(615, floorY - 400);
      gc.lineTo(315, floorY - 348);
      gc.stroke();
    });

    // Floating '?' curiosity icon above owner
    const qScale = backOut(clamp((progress - 0.12) / 0.35));
    if (qScale > 0.02) {
      withSafeContext(c, (qc) => {
        qc.translate(310, floorY - 438 + Math.sin(t * 3.8) * 6);
        qc.scale(qScale, qScale);
        drawInkCard(qc, -34, -34, 68, 68, 20, P.gold, 4, 4);
        qc.fillStyle = P.ink;
        qc.font = fontStr(style, 900, 42);
        qc.textAlign = 'center';
        qc.textBaseline = 'middle';
        qc.fillText('?', 0, 2);
      });
    }
  });

  drawTopSceneTag(ctx, 'GECE SİZİ NEDEN İZLER?', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 · CN2_CURIOSITY (3.64 – 7.35s)
// "Bu ürkütücü değil; arkasında üç doğal neden var."
// ============================================================================
function renderCN2Curiosity(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1285;
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.08, toZoom: 1.0 }, progress, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 310, 230, 280, { withCurtains: true, castBeam: true, beamBottomY: floorY });
    drawPlantAsset(c, 920, floorY, 1.05);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 46);

    // Three numbered natural-reason cards popping in smoothly
    const reasons = [
      { num: '1', title: 'BİYOLOJİK SAAT', sub: 'Alacakaranlık aktivitesi', color: '#0F766E', icon: '🌙' },
      { num: '2', title: 'MERAK & GÜVEN', sub: 'Alan ve nefes kontrolü', color: '#1D6F8A', icon: '👁' },
      { num: '3', title: 'RUTİN BEKLENTİSİ', sub: 'Mama, oyun ve ilgi', color: '#D97706', icon: '🍽' },
    ];

    // Show cards progressively across the 2 cues of CN2 (3.64..7.35s -> absolute t)
    const sceneLocalP = clamp((t - 3.64) / (7.35 - 3.64));
    reasons.forEach((r, i) => {
      const pop = backOut(clamp((sceneLocalP - (0.18 + i * 0.16)) / 0.26));
      if (pop <= 0.01) return;
      const cy = 395 + i * 168;
      withSafeContext(c, (cc) => {
        cc.translate(W * 0.5, cy);
        cc.scale(pop, pop);
        drawInkCard(cc, -380, -64, 760, 128, 26, P.white, 5, 7);
        drawInkCard(cc, -352, -40, 84, 80, 20, r.color, 4, 0);
        cc.fillStyle = P.white;
        cc.font = fontStr(style, 900, 42);
        cc.textAlign = 'center';
        cc.textBaseline = 'middle';
        cc.fillText(r.num, -310, 2);

        cc.textAlign = 'left';
        cc.fillStyle = P.ink;
        cc.font = fontStr(style, 900, 32);
        cc.fillText(r.title, -238, -14);
        cc.fillStyle = '#475569';
        cc.font = fontStr(style, 700, 24);
        cc.fillText(r.sub, -238, 24);
      });
    });

    // Cute curious Vet Not cat seated below
    const catPose = evaluateCatMotion('headTilt', t, ['tailSway'], {
      expression: 'curiosity',
      gazeX: 0.05,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, W * 0.5, floorY, 2.15, 1, catPose);

    renderSoftDirectionalLight(c, 220, 400, 560, 'rgba(255, 248, 230, 0.14)', 'rgba(15, 118, 110, 0.03)');
  });

  renderEntryTransition(ctx, 'softMask', progress, '#164252', 0.14);
  drawTopSceneTag(ctx, '3 DOĞAL NEDEN', P.teal, P.white, style);
}

// ============================================================================
// SCENE 3 · CN3_CREPUSCULAR (7.35 – 14.84s)
// "İlki biyolojik saatleri. Kediler özellikle alacakaranlıkta aktiftir; siz uyurken hâlâ uyanık olabilirler."
// ============================================================================
function renderCN3Crepuscular(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1290;
  const sceneP = clamp((t - 7.35) / (14.84 - 7.35));
  const cam = evaluateCamera({ type: 'zoomIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });

    // Main scientific panel: 24-Hour Crepuscular Activity Ring
    drawInkCard(c, 84, 286, 912, 646, 34, P.white, 5, 8);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 34);
    c.textAlign = 'center';
    c.fillText('24 SAATLİK AKTİVİTE DÖNGÜSÜ', W * 0.5, 344);
    c.fillStyle = P.teal;
    c.font = fontStr(style, 800, 23);
    c.fillText('Krepüsküler (Alacakaranlık) Biyolojik Saat', W * 0.5, 380);

    const cx = W * 0.5;
    const cy = 626;
    const rOuter = 192;
    const rInner = 122;

    // Base ring: Night half (bottom/sides) & Day half (top)
    c.save();
    // Day arc (06:00 -> 18:00, top)
    c.beginPath();
    c.arc(cx, cy, rOuter, Math.PI, 0, false);
    c.arc(cx, cy, rInner, 0, Math.PI, true);
    c.closePath();
    c.fillStyle = '#E0F2FE';
    c.fill();

    // Night arc (18:00 -> 06:00, bottom)
    c.beginPath();
    c.arc(cx, cy, rOuter, 0, Math.PI, false);
    c.arc(cx, cy, rInner, Math.PI, 0, true);
    c.closePath();
    c.fillStyle = '#164252';
    c.fill();

    // Dawn peak highlight (04:30 -> 07:30, around left PI)
    const peakAlpha = 0.72 + 0.25 * Math.sin(t * 4.2);
    c.fillStyle = `rgba(251, 191, 36, ${peakAlpha.toFixed(2)})`;
    c.beginPath();
    c.arc(cx, cy, rOuter + 14, Math.PI - 0.52, Math.PI + 0.42, false);
    c.arc(cx, cy, rInner - 8, Math.PI + 0.42, Math.PI - 0.52, true);
    c.closePath();
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.stroke();

    // Dusk peak highlight (18:00 -> 21:00, around right 0)
    c.fillStyle = `rgba(245, 158, 11, ${peakAlpha.toFixed(2)})`;
    c.beginPath();
    c.arc(cx, cy, rOuter + 14, -0.42, 0.52, false);
    c.arc(cx, cy, rInner - 8, 0.52, -0.42, true);
    c.closePath();
    c.fill();
    c.stroke();

    // Crisp outer & inner ring borders
    c.strokeStyle = P.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.arc(cx, cy, rOuter, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(cx, cy, rInner, 0, Math.PI * 2);
    c.stroke();

    // Center dial
    c.fillStyle = P.cream;
    c.beginPath();
    c.arc(cx, cy, rInner - 2, 0, Math.PI * 2);
    c.fill();

    // Rotating animated clock hand sweeping from dusk through night to dawn!
    const handAngle = lerp(-0.2, Math.PI + 0.15, easeOut(sceneP));
    c.strokeStyle = P.teal;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(handAngle) * (rInner - 24), cy + Math.sin(handAngle) * (rInner - 24));
    c.stroke();
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(cx, cy, 14, 0, Math.PI * 2);
    c.fill();

    // Hour labels
    c.font = fontStr(style, 900, 26);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = P.ink;
    c.fillText('12:00 · GÜNDÜZ', cx, cy - rOuter - 28);
    c.fillText('00:00 · GECE', cx, cy + rOuter + 30);

    // Side peak callout badges
    drawInkCard(c, 112, cy - 36, 178, 72, 16, P.gold, 3.5, 4);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 22);
    c.fillText('ŞAFAK PİKİ', 201, cy - 9);
    c.font = fontStr(style, 700, 19);
    c.fillText('04:30 – 07:30', 201, cy + 18);

    drawInkCard(c, 790, cy - 36, 178, 72, 16, P.gold, 3.5, 4);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 22);
    c.fillText('AKŞAM PİKİ', 879, cy - 9);
    c.font = fontStr(style, 700, 19);
    c.fillText('18:00 – 21:00', 879, cy + 18);
    c.restore();

    // Legend strip inside card
    drawInkCard(c, 152, 870, 366, 44, 12, '#FEF3C7', 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 20);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Kedi: Alacakaranlıkta aktif', 335, 892);

    drawInkCard(c, 562, 870, 366, 44, 12, '#E0F2FE', 3, 0);
    c.fillStyle = P.ink;
    c.fillText('İnsan: Gündüz aktif', 745, 892);

    // Awake walking/alert Vet Not cat below panel
    const catX = lerp(330, 740, sceneP);
    const catPose = evaluateCatMotion('walkCycle', t, ['earTwitch'], { expression: 'alert' });
    drawAnimatedVetNotCat(c, catX, floorY, 1.72, 1, catPose);
  });

  if (t < 7.75) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 7.35) / 0.4), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, '1 · BİYOLOJİK SAAT', P.teal, P.white, style);
}

// ============================================================================
// SCENE 4 · CN4_NIGHT_VISION (14.84 – 18.27s)
// "Göz yapıları sayesinde loş ışıkta çok iyi görürler."
// ============================================================================
function renderCN4NightVision(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const cam = evaluateCamera({ type: 'zoomIn', fromZoom: 1.0, toZoom: 1.08 }, progress, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);

    // Dark-teal scientific lab board
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0F3744');
    bg.addColorStop(1, '#1A5263');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Subtle scientific blueprint grid
    c.strokeStyle = 'rgba(167, 243, 208, 0.08)';
    c.lineWidth = 2;
    for (let gx = 0; gx < W; gx += 60) {
      c.beginPath();
      c.moveTo(gx, 0);
      c.lineTo(gx, H);
      c.stroke();
    }
    for (let gy = 0; gy < H; gy += 60) {
      c.beginPath();
      c.moveTo(0, gy);
      c.lineTo(W, gy);
      c.stroke();
    }

    // Main anatomical eye cross-section card
    drawInkCard(c, 74, 292, 932, 620, 34, '#FFFDF7', 5, 8);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 33);
    c.textAlign = 'center';
    c.fillText('KEDİ GÖZÜ · LOŞ IŞIK ANATOMİSİ', W * 0.5, 352);

    const ex = 550;
    const ey = 610;
    const er = 195;

    // Eyeball outer shell
    c.fillStyle = '#E2ECEF';
    c.strokeStyle = P.ink;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(ex, ey, er, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Glowing Tapetum Lucidum reflector arc at back of eye (right interior!)
    const reflectGlow = 0.65 + 0.35 * Math.sin(t * 5.2);
    c.strokeStyle = `rgba(163, 217, 119, ${reflectGlow.toFixed(2)})`;
    c.lineWidth = 24;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(ex, ey, er - 22, -0.95, 0.95);
    c.stroke();

    c.strokeStyle = '#FBBF24';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(ex, ey, er - 34, -0.88, 0.88);
    c.stroke();

    // Cornea bulge (left side)
    c.fillStyle = '#BAE6FD';
    c.strokeStyle = P.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(ex - er + 10, ey, 46, 108, 0, Math.PI * 0.5, Math.PI * 1.5);
    c.fill();
    c.stroke();

    // Large biconvex feline lens
    c.fillStyle = 'rgba(147, 197, 253, 0.72)';
    c.beginPath();
    c.ellipse(ex - er + 76, ey, 44, 96, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Incoming dim light rays (left -> lens -> Tapetum -> bounce back!)
    const rayProgress = clamp((progress * 1.5) % 1);
    const rayOffsets = [-54, 0, 54];
    for (const dy of rayOffsets) {
      // Incoming yellow ray
      c.strokeStyle = '#F59E0B';
      c.lineWidth = 5;
      c.setLineDash([14, 10]);
      c.lineDashOffset = -t * 95;
      c.beginPath();
      c.moveTo(140, ey + dy);
      c.lineTo(ex - er + 76, ey + dy * 0.7);
      c.lineTo(ex + er - 36, ey + dy * 0.25);
      c.stroke();

      // Reflected green-gold ray from Tapetum Lucidum!
      c.strokeStyle = '#65A30D';
      c.lineWidth = 3.5;
      c.lineDashOffset = t * 75;
      c.beginPath();
      c.moveTo(ex + er - 36, ey + dy * 0.25);
      c.lineTo(ex - 20, ey - dy * 0.45);
      c.stroke();
    }
    c.setLineDash([]);

    // Moving photon dots
    const px = lerp(150, ex + er - 42, rayProgress);
    c.fillStyle = '#FDE047';
    c.beginPath();
    c.arc(px, ey, 9, 0, Math.PI * 2);
    c.fill();

    // Crisp callout labels
    c.textAlign = 'left';
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 22);
    c.fillText('LOŞ IŞIK', 120, 495);
    c.fillText('GİRİŞİ', 120, 522);

    c.textAlign = 'center';
    c.fillStyle = '#0F766E';
    c.fillText('GENİŞ GÖZ BEBEĞİ', 350, 845);
    c.fillStyle = '#4D7C0F';
    c.fillText('TAPETUM LUCİDUM', 748, 845);
    c.fillStyle = '#475569';
    c.font = fontStr(style, 700, 19);
    c.fillText('(Işığı 2. kez yansıtır)', 748, 872);

    // Bottom side-by-side pupil dilation comparison cards
    drawInkCard(c, 92, 956, 424, 240, 26, '#1E293B', 4, 6);
    drawInkCard(c, 564, 956, 424, 240, 26, '#ECFDF5', 4, 6);

    // Left: Human dim view (darker circle)
    c.fillStyle = '#334155';
    c.beginPath();
    c.arc(304, 1054, 58, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#94A3B8';
    c.font = fontStr(style, 800, 24);
    c.textAlign = 'center';
    c.fillText('İNSAN · LOŞ IŞIK', 304, 1160);

    // Right: Cat dilated luminous eye
    const pupilR = lerp(24, 46, easeOut(progress));
    c.fillStyle = '#A3D977';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(776, 1054, 58, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(776, 1054, pupilR, 50, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(794, 1036, 11, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 24);
    c.fillText('KEDİ · LOŞ IŞIK', 776, 1160);

    renderSoftDirectionalLight(c, ex + 120, ey, 360, 'rgba(163, 217, 119, 0.14)', 'rgba(15, 118, 110, 0)');
  });

  renderEntryTransition(ctx, 'softMask', progress, P.ink, 0.12);
  drawTopSceneTag(ctx, 'GECE GÖRÜŞÜ · BİLİMSEL DETAY', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 5 · CN5_BOND_SECURITY (18.27 – 25.50s)
// "İkincisi merak ve güven. Sessiz odada nefesinizi, hafif hareketlerinizi ve alanı kontrol ederler."
// ============================================================================
function renderCN5BondSecurity(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1280;
  const sceneP = clamp((t - 18.27) / (25.50 - 18.27));
  const cam = evaluateCamera({ type: 'pan', fromPanX: 28, toPanX: -28, fromZoom: 1.03, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawNightBedroomBackdrop(c, t, floorY, 0);

    // Closed quiet bedroom door on right
    drawInkCard(c, 818, floorY - 560, 196, 560, 12, '#6C5340', 5, 0);
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(846, floorY - 265, 11, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.stroke();

    // Bed + peacefully sleeping owner
    drawCozyBedAndOwner(c, 74, floorY, 'sleeping', t);

    // Soft teal rhythmic breathing waves rising above sleeping owner!
    for (let i = 0; i < 3; i++) {
      const rp = ((t * 0.65 + i * 0.33) % 1);
      const rad = 28 + rp * 110;
      const al = (1 - rp) * 0.55;
      c.strokeStyle = `rgba(167, 243, 208, ${al.toFixed(2)})`;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(380, floorY - 285, rad, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    }

    // Badge: NEFES & HAREKET
    drawInkCard(c, 226, 742, 310, 56, 16, '#E6F4F1', 4, 4);
    c.fillStyle = P.teal;
    c.font = fontStr(style, 900, 22);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('〰  NEFES & HAREKET', 381, 770);

    // Calm Vet Not cat seated attentively on bed foot scanning room & owner
    const lookDir = Math.sin(sceneP * Math.PI * 2) > -0.2 ? -0.55 : 0.55;
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch'], {
      expression: 'relaxed',
      gazeX: lookDir,
      gazeY: -0.05,
    });
    drawAnimatedVetNotCat(c, 678, floorY - 256, 1.9, -1, catPose);

    // Soft floating heart symbolizing social bond & trust
    const heartY = floorY - 498 - Math.sin(t * 2.6) * 14;
    drawHeart(c, 650, heartY, 26, '#F472B6', 0.92);

    // Subtle territory check radar ring around room
    withSafeContext(c, (rc) => {
      const rp = (t * 0.42) % 1;
      rc.strokeStyle = `rgba(167, 243, 208, ${((1 - rp) * 0.42).toFixed(2)})`;
      rc.lineWidth = 3.5;
      rc.setLineDash([14, 12]);
      rc.beginPath();
      rc.arc(678, floorY - 340, 85 + rp * 175, 0, Math.PI * 2);
      rc.stroke();
    });
  });

  if (t < 18.67) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 18.27) / 0.4), '#0F3744', 0.4);
  }
  drawTopSceneTag(ctx, '2 · MERAK & GÜVEN', '#1D6F8A', P.white, style);
}

// ============================================================================
// SCENE 6 · CN6_ROUTINE (25.50 – 32.08s)
// "Üçüncüsü rutin beklentisi. Mama, oyun ya da ilgi saati yaklaştığında uyanmanızı gözlerler."
// ============================================================================
function renderCN6Routine(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1280;
  const sceneP = clamp((t - 25.50) / (32.08 - 25.50));
  const cam = evaluateCamera({ type: 'zoomIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawNightBedroomBackdrop(c, t, floorY, 1.0); // Warm golden dawn!

    // Bedside dawn digital clock (05:55 -> 06:00!)
    drawInkCard(c, 775, floorY - 220, 210, 220, 16, '#9C6B43', 5, 6);
    drawInkCard(c, 804, floorY - 294, 152, 74, 14, P.ink, 4, 0);
    c.fillStyle = P.gold;
    c.font = fontStr(style, 900, 34);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(sceneP > 0.6 ? '06:00' : '05:55', 880, floorY - 257);

    // Three routine expectation thought-cards across top area!
    const items = [
      { label: 'MAMA', color: '#0F766E', sub: 'Kahvaltı saati', drawIcon: (g: CanvasRenderingContext2D, x: number, y: number) => {
        g.fillStyle = '#0F766E';
        g.strokeStyle = P.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x - 42, y + 20);
        g.lineTo(x - 32, y - 10);
        g.lineTo(x + 32, y - 10);
        g.lineTo(x + 42, y + 20);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#B45309';
        g.beginPath();
        g.ellipse(x, y - 10, 28, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }},
      { label: 'OYUN', color: '#D97706', sub: 'Enerji atma', drawIcon: (g: CanvasRenderingContext2D, x: number, y: number) => {
        g.fillStyle = '#FBBF24';
        g.strokeStyle = P.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, y, 28, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.beginPath();
        g.arc(x - 8, y - 6, 14, 0.2, 2.5);
        g.stroke();
      }},
      { label: 'İLGİ', color: '#E11D48', sub: 'Sevgi & temas', drawIcon: (g: CanvasRenderingContext2D, x: number, y: number) => {
        drawHeart(g, x, y + 4, 34, '#FB7185', 1);
      }},
    ];

    items.forEach((it, i) => {
      const pop = backOut(clamp((sceneP - (0.08 + i * 0.16)) / 0.25));
      if (pop <= 0.01) return;
      const bx = 216 + i * 324;
      const by = 468 + Math.sin(t * 2.8 + i) * 7;
      withSafeContext(c, (bc) => {
        bc.translate(bx, by);
        bc.scale(pop, pop);
        drawInkCard(bc, -138, -110, 276, 220, 28, P.white, 5, 7);
        it.drawIcon(bc, 0, -28);
        bc.fillStyle = it.color;
        bc.font = fontStr(style, 900, 30);
        bc.textAlign = 'center';
        bc.fillText(it.label, 0, 44);
        bc.fillStyle = '#475569';
        bc.font = fontStr(style, 700, 20);
        bc.fillText(it.sub, 0, 76);
      });
    });

    // Small rising thought bubble dots leading from cat head
    for (let d = 0; d < 3; d++) {
      c.fillStyle = P.white;
      c.strokeStyle = P.ink;
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(520 + d * 12, 742 - d * 36, 10 + d * 4, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Bed + owner + eager Vet Not cat waiting patiently for morning routine!
    drawCozyBedAndOwner(c, 58, floorY, 'sleeping', t);
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'earTwitch'], {
      expression: 'happiness',
      gazeX: -0.4,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(c, 540, floorY - 256, 2.0, -1, catPose);
  });

  if (t < 25.9) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 25.5) / 0.4), '#164252', 0.4);
  }
  drawTopSceneTag(ctx, '3 · RUTİN BEKLENTİSİ', '#D97706', P.white, style);
}

// ============================================================================
// SCENE 7 · CN7_PAYOFF (32.08 – 35.84s)
// "Yani sizi izlemesi çoğu zaman bağ ve rutinle ilgilidir."
// ============================================================================
function renderCN7Payoff(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1280;
  const cam = evaluateCamera({ type: 'zoomIn', fromZoom: 1.0, toZoom: 1.07 }, progress, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 740, 290, 240, 300, { withCurtains: true });
    renderWindowLight(c, 860, 440, 360, floorY + 80, 0.22);
    drawWallFrameAsset(c, 120, 340, 175, 200);
    drawPlantAsset(c, 140, floorY, 1.05);
    drawRugAsset(c, W * 0.5, floorY + 26, 380, 48);

    // Big warm summary card at top
    const pop = backOut(clamp(progress / 0.28));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 480);
      cc.scale(pop, pop);
      drawInkCard(cc, -410, -110, 820, 220, 32, '#ECFDF5', 5, 8);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 900, 36);
      cc.textAlign = 'center';
      cc.fillText('ÖZETLE: ÜRKÜTÜCÜ DEĞİL!', 0, -40);

      // Two clean summary pills
      drawInkCard(cc, -356, 8, 330, 72, 20, P.white, 3.5, 4);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 900, 26);
      cc.textBaseline = 'middle';
      cc.fillText('✓  GÜVEN & BAĞ', -191, 44);

      drawInkCard(cc, 26, 8, 330, 72, 20, P.white, 3.5, 4);
      cc.fillStyle = P.ink;
      cc.fillText('✓  DOĞAL RUTİN', 191, 44);
    });

    // Happy affectionate Vet Not cat giving a slow blink!
    const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
      expression: 'relaxed',
      gazeX: 0,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, W * 0.5, floorY, 2.55, 1, catPose);

    // Floating hearts symbolizing trust & slow-blink affection
    drawHeart(c, W * 0.5 - 150, 790 - Math.sin(t * 2.5) * 14, 30, '#F472B6', 0.92);
    drawHeart(c, W * 0.5 + 160, 750 - Math.cos(t * 2.9) * 16, 24, '#FB7185', 0.86);
    drawHeart(c, W * 0.5 + 10, 690 - Math.sin(t * 3.1 + 1) * 12, 20, '#FBBF24', 0.85);
  });

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.14);
  drawTopSceneTag(ctx, 'SONUÇ · DOĞAL DAVRANIŞ', '#059669', P.white, style);
}

// ============================================================================
// SCENE 8 · CN8_CLINICAL_NOTE (35.84 – 43.23s)
// "Ancak gece aşırı miyavlama ve huzursuzluk aniden başladıysa, özellikle yaşlı kedilerde veteriner hekime danışın."
// ============================================================================
function renderCN8ClinicalNote(ctx: CanvasRenderingContext2D, progress: number, t: number, style: TextStyleSettings) {
  const floorY = 1236;
  const sceneP = clamp((t - 35.84) / (43.232625 - 35.84));
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.05, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical warning card (matches Video 3 DD8_CLINICAL_NOTE style!)
    const pop = backOut(clamp(sceneP / 0.22));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 462);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -118, 860, 236, 30, P.white, 5, 8);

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
      cc.font = fontStr(style, 900, 33);
      cc.fillText('NE ZAMAN VETERİNER?', -246, -48);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 25);
      cc.fillText('• Ani gece aşırı miyavlaması', -246, -2);
      cc.fillText('• Huzursuzluk ve yönelim bozukluğu', -246, 36);
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 800, 23);
      cc.fillText('Özellikle yaşlı kedilerde kontrol önerilir.', -246, 76);
    });

    renderScientificGraphic(
      c,
      {
        type: 'warningPulse',
        startTime: 0,
        endTime: 10,
        x: 208,
        y: 462,
        scale: 0.95,
        color: P.gold,
        opacity: 0.42,
      },
      t
    );

    // Friendly Vet Not veterinarian alongside calm seated cat
    drawAnimatedVetNotVet(c, 405, floorY, 1.54, t);
    const catPose = evaluateCatMotion('sit', t, ['tailSway'], {
      expression: 'relaxed',
      gazeX: -0.35,
      gazeY: -0.3,
    });
    drawAnimatedVetNotCat(c, 692, floorY + 8, 1.95, -1, catPose);

    // Clean footer disclaimer strip safely below subtitles
    drawInkCard(c, 84, 1656, 912, 76, 16, P.cream, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 700, 23);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(
      'Genel bilgilendirme amaçlıdır; tıbbi tanı ve tedavi yerine geçmez.',
      W * 0.5,
      1695
    );

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  // Gentle loop bridge in final 0.35s
  if (sceneP > 0.93) {
    const lp = clamp((sceneP - 0.93) / 0.07);
    ctx.save();
    ctx.fillStyle = '#164252';
    ctx.globalAlpha = lp * 0.4;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 36.2) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 35.84) / 0.36), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'ÖNEMLİ HATIRLATMA', P.gold, P.ink, style);
}

export function renderCatNightWatchScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatNightWatchSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CN1_HOOK':
      renderCN1Hook(ctx, progress, t, style);
      break;
    case 'CN2_CURIOSITY':
      renderCN2Curiosity(ctx, progress, t, style);
      break;
    case 'CN3_CREPUSCULAR':
      renderCN3Crepuscular(ctx, progress, t, style);
      break;
    case 'CN4_NIGHT_VISION':
      renderCN4NightVision(ctx, progress, t, style);
      break;
    case 'CN5_BOND_SECURITY':
      renderCN5BondSecurity(ctx, progress, t, style);
      break;
    case 'CN6_ROUTINE':
      renderCN6Routine(ctx, progress, t, style);
      break;
    case 'CN7_PAYOFF':
      renderCN7Payoff(ctx, progress, t, style);
      break;
    case 'CN8_CLINICAL_NOTE':
      renderCN8ClinicalNote(ctx, progress, t, style);
      break;
  }
}

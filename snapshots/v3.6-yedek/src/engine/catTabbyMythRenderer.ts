import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawBookshelfAsset,
  drawCabinetAsset,
  drawClinicCabinetAsset,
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
  drawAnimatedVetNotVet,
  evaluateCatMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { CatTabbyMythSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const CAT_TABBY_MYTH_SCENE_SET = new Set<string>([
  'CTM1_HOOK',
  'CTM2_MYTH_BREAK',
  'CTM3_M_MARK',
  'CTM4_BREEDS',
  'CTM5_CAMOUFLAGE',
  'CTM6_CLINICAL_NOTE',
  'CTM7_INTERACTIVE_CTA',
]);

export function isCatTabbyMythScene(sceneId: SceneId): sceneId is CatTabbyMythSceneId {
  return CAT_TABBY_MYTH_SCENE_SET.has(sceneId);
}

export const CAT_TABBY_MYTH_BOTTOM_CALLOUTS: Record<
  CatTabbyMythSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CTM1_HOOK: {
    line1: 'Çoğu kişi tekiri',
    highlight: 'ayrı bir kedi ırkı sanıyor!',
    variant: 'info',
  },
  CTM2_MYTH_BREAK: {
    line1: 'Tekir belirli bir ırk değil,',
    highlight: 'doğal bir tüy desenidir!',
    variant: 'safe',
  },
  CTM3_M_MARK: {
    line1: 'En belirgin işareti',
    highlight: 'alnındaki "M" harfi izidir',
    variant: 'info',
  },
  CTM4_BREEDS: {
    line1: 'Sokak kedilerinden safkan ırklara kadar',
    highlight: 'pek çok kedide görülebilir',
    variant: 'info',
  },
  CTM5_CAMOUFLAGE: {
    line1: 'Tekir bir kedi ırkı değil,',
    highlight: 'doğal kamuflaj desenidir',
    variant: 'safe',
  },
  CTM6_CLINICAL_NOTE: {
    line1: 'Irkı ve deseni ne olursa olsun',
    highlight: 'yıllık veteriner kontrollerini aksatmayın',
    variant: 'warning',
  },
  CTM7_INTERACTIVE_CTA: {
    line1: 'Sizin kediniz hangi desende?',
    highlight: 'Klasik tekir mi, sarman mı?',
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
    const pw = Math.max(230, tw + 58);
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

type TabbyCoatVariant = 'classicGrey' | 'britishSilver' | 'maineCoonBrown' | 'gingerSarman';

const TABBY_PALETTES: Record<
  TabbyCoatVariant,
  { coat: string; stripe: string; bib: string; earInner: string; eye: string; collar?: string }
> = {
  classicGrey: {
    coat: '#94A3B8',
    stripe: '#334155',
    bib: '#F8FAFC',
    earInner: '#FBCFE8',
    eye: '#A3D977',
    collar: '#0F766E',
  },
  britishSilver: {
    coat: '#CBD5E1',
    stripe: '#475569',
    bib: '#F8FAFC',
    earInner: '#F9A8D4',
    eye: '#F59E0B',
  },
  maineCoonBrown: {
    coat: '#B47B48',
    stripe: '#451A03',
    bib: '#FFFBEB',
    earInner: '#FDBA74',
    eye: '#84CC16',
  },
  gingerSarman: {
    coat: '#F59E0B',
    stripe: '#B45309',
    bib: '#FFF8E6',
    earInner: '#F7C9B6',
    eye: '#84CC16',
  },
};

/**
 * Custom anatomically faithful seated Vet Not tabby cat supporting multiple coat palettes
 * and an optional golden illuminated forehead "M" mark highlight.
 */
function drawCustomTabbyCat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  dir: 1 | -1,
  t: number,
  variant: TabbyCoatVariant,
  opts?: {
    headTilt?: number;
    blinkOpen?: number;
    highlightM?: boolean;
    eyeMood?: 'curious' | 'happy' | 'calm';
  }
): void {
  const pal = TABBY_PALETTES[variant];
  const blink = opts?.blinkOpen ?? (Math.sin(t * 1.8 + 0.5) > 0.96 ? 0.1 : 1);
  const tailWag = Math.sin(t * 2.6) * 14;
  const breath = Math.sin(t * 2.4) * 2.2;
  const headTilt = opts?.headTilt ?? 0;

  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(dir * scale, scale);

    // Ground shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.2)';
    c.beginPath();
    c.ellipse(0, 6, 86, 15, 0, 0, Math.PI * 2);
    c.fill();

    // Curled striped tail wrapping side
    c.lineCap = 'round';
    c.strokeStyle = P.ink;
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(42, -26);
    c.bezierCurveTo(96, -24, 114, -76 + tailWag, 88, -112 + tailWag);
    c.stroke();
    c.strokeStyle = pal.coat;
    c.lineWidth = 15;
    c.stroke();

    // Tail rings
    c.strokeStyle = pal.stripe;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(74, -42);
    c.lineTo(84, -32);
    c.moveTo(92, -74 + tailWag * 0.6);
    c.lineTo(104, -70 + tailWag * 0.6);
    c.stroke();

    // Seated torso
    c.fillStyle = pal.coat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(-42, -108 + breath);
    c.bezierCurveTo(-56, -40, -52, -4, -30, 0);
    c.lineTo(44, 0);
    c.bezierCurveTo(64, -14, 58, -76, 28, -112 + breath);
    c.closePath();
    c.fill();
    c.stroke();

    // Side tabby coat stripes on body
    c.strokeStyle = pal.stripe;
    c.lineWidth = 5.5;
    c.lineCap = 'round';
    for (const sy of [-72, -52, -32]) {
      c.beginPath();
      c.moveTo(14, sy);
      c.quadraticCurveTo(32, sy - 6, 46, sy + 6);
      c.stroke();
    }

    // Cream/white chest bib
    c.fillStyle = pal.bib;
    c.beginPath();
    c.ellipse(-10, -68 + breath * 0.5, 22, 34, 0, 0, Math.PI * 2);
    c.fill();

    // Optional Vet Not teal collar + gold tag on classic grey cat
    if (pal.collar) {
      c.strokeStyle = P.ink;
      c.lineWidth = 11;
      c.beginPath();
      c.moveTo(-30, -104 + breath);
      c.quadraticCurveTo(-4, -92 + breath, 26, -104 + breath);
      c.stroke();
      c.strokeStyle = pal.collar;
      c.lineWidth = 6;
      c.stroke();
      c.fillStyle = P.gold;
      c.strokeStyle = P.ink;
      c.lineWidth = 2.8;
      c.beginPath();
      c.arc(-6, -86 + breath, 8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Front seated legs + paws
    for (const lx of [-24, 12]) {
      c.fillStyle = pal.coat;
      c.strokeStyle = P.ink;
      c.lineWidth = 4;
      roundedRectPath(c, lx - 11, -70, 22, 68, 11);
      c.fill();
      c.stroke();

      c.fillStyle = pal.bib;
      c.beginPath();
      c.ellipse(lx, -3, 14, 9, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Head
    c.save();
    c.translate(-6, -138 + breath * 0.6);
    c.rotate(headTilt);

    // Left & right ears
    for (const eDir of [-1, 1]) {
      c.save();
      c.translate(eDir * 29, -28);
      c.fillStyle = pal.coat;
      c.strokeStyle = P.ink;
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(-16, 8);
      c.lineTo(eDir * 5, variant === 'maineCoonBrown' ? -44 : -36);
      c.lineTo(17, 6);
      c.closePath();
      c.fill();
      c.stroke();

      c.fillStyle = pal.earInner;
      c.beginPath();
      c.moveTo(-8, 4);
      c.lineTo(eDir * 3, -24);
      c.lineTo(8, 4);
      c.closePath();
      c.fill();

      // Lynx ear tufts for Maine Coon
      if (variant === 'maineCoonBrown') {
        c.strokeStyle = pal.stripe;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(eDir * 5, -44);
        c.lineTo(eDir * 8, -54);
        c.stroke();
      }
      c.restore();
    }

    // Round/cheeked feline cranium
    const cheekW = variant === 'britishSilver' ? 50 : 45;
    c.fillStyle = pal.coat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.beginPath();
    c.ellipse(0, 0, cheekW, 39, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Cheek tabby stripes
    c.strokeStyle = pal.stripe;
    c.lineWidth = 3.2;
    for (const cDir of [-1, 1]) {
      c.beginPath();
      c.moveTo(cDir * 24, 6);
      c.lineTo(cDir * (cheekW - 4), 2);
      c.moveTo(cDir * 24, 15);
      c.lineTo(cDir * (cheekW - 6), 17);
      c.stroke();
    }

    // Forehead "M" pattern!
    if (opts?.highlightM) {
      c.strokeStyle = '#FBBF24';
      c.lineWidth = 8.5 + Math.sin(t * 6) * 2;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-16, -15);
      c.lineTo(-10, -30);
      c.lineTo(0, -19);
      c.lineTo(10, -30);
      c.lineTo(16, -15);
      c.stroke();
    }
    c.strokeStyle = pal.stripe;
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-16, -15);
    c.lineTo(-10, -30);
    c.lineTo(0, -19);
    c.lineTo(10, -30);
    c.lineTo(16, -15);
    c.stroke();

    // Muzzle pads
    c.fillStyle = pal.bib;
    c.beginPath();
    c.ellipse(-10, 14, 13, 10, 0, 0, Math.PI * 2);
    c.ellipse(10, 14, 13, 10, 0, 0, Math.PI * 2);
    c.fill();

    // Eyes
    for (const eDir of [-1, 1]) {
      const ex = eDir * 17;
      const ey = -2;
      if (opts?.eyeMood === 'happy') {
        c.strokeStyle = P.ink;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(ex, ey + 3, 9, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else if (blink < 0.3) {
        c.strokeStyle = P.ink;
        c.lineWidth = 3.8;
        c.beginPath();
        c.moveTo(ex - 9, ey);
        c.lineTo(ex + 9, ey);
        c.stroke();
      } else {
        c.fillStyle = pal.eye;
        c.strokeStyle = P.ink;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(ex, ey, 8.5, 9 * blink, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = P.ink;
        c.beginPath();
        c.ellipse(ex, ey, 3.2, 6.2 * blink, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.arc(ex - 2.5, ey - 3, 2.2, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Nose & smile
    c.fillStyle = '#E58B8B';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-6, 6);
    c.lineTo(6, 6);
    c.lineTo(0, 13);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(0, 13);
    c.lineTo(0, 17);
    c.moveTo(-8, 19);
    c.quadraticCurveTo(0, 23, 8, 19);
    c.stroke();

    // Whiskers
    c.lineWidth = 2;
    for (const wDir of [-1, 1]) {
      for (let wi = -1; wi <= 1; wi++) {
        c.beginPath();
        c.moveTo(wDir * 22, 13 + wi * 4);
        c.quadraticCurveTo(wDir * 42, 11 + wi * 5, wDir * 58, 15 + wi * 7);
        c.stroke();
      }
    }

    c.restore();
  });
}

/** Compact vector cat portrait vignette for breed diversity cards. */
function drawCatPortraitAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  variant: TabbyCoatVariant,
  scale = 1
): void {
  const pal = TABBY_PALETTES[variant];
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Subtle chest ruff for Maine Coon
    if (variant === 'maineCoonBrown') {
      c.fillStyle = pal.bib;
      c.strokeStyle = P.ink;
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(0, 36, 36, 18, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Ears
    for (const dir of [-1, 1]) {
      c.save();
      c.translate(dir * 26, -24);
      c.fillStyle = pal.coat;
      c.strokeStyle = P.ink;
      c.lineWidth = 3.8;
      c.beginPath();
      c.moveTo(-14, 8);
      c.lineTo(dir * 4, variant === 'maineCoonBrown' ? -40 : variant === 'britishSilver' ? -24 : -32);
      c.lineTo(15, 6);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = pal.earInner;
      c.beginPath();
      c.moveTo(-7, 4);
      c.lineTo(dir * 2, -20);
      c.lineTo(7, 4);
      c.closePath();
      c.fill();
      if (variant === 'maineCoonBrown') {
        c.strokeStyle = pal.stripe;
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(dir * 4, -40);
        c.lineTo(dir * 7, -49);
        c.stroke();
      }
      c.restore();
    }

    // Face oval
    const faceRx = variant === 'britishSilver' ? 46 : 40;
    c.fillStyle = pal.coat;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(0, 2, faceRx, 35, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Forehead "M" stripes
    c.strokeStyle = pal.stripe;
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-14, -12);
    c.lineTo(-9, -25);
    c.lineTo(0, -15);
    c.lineTo(9, -25);
    c.lineTo(14, -12);
    c.stroke();

    // Cheek lines
    for (const dir of [-1, 1]) {
      c.beginPath();
      c.moveTo(dir * 22, 6);
      c.lineTo(dir * (faceRx - 4), 2);
      c.stroke();
    }

    // Muzzle + eyes
    c.fillStyle = pal.bib;
    c.beginPath();
    c.ellipse(-8, 13, 11, 8, 0, 0, Math.PI * 2);
    c.ellipse(8, 13, 11, 8, 0, 0, Math.PI * 2);
    c.fill();

    for (const dir of [-1, 1]) {
      c.fillStyle = pal.eye;
      c.strokeStyle = P.ink;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(dir * 15, -1, 7.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = P.ink;
      c.beginPath();
      c.ellipse(dir * 15, -1, 2.8, 5.2, 0, 0, Math.PI * 2);
      c.fill();
    }

    c.fillStyle = '#E58B8B';
    c.beginPath();
    c.moveTo(-5, 6);
    c.lineTo(5, 6);
    c.lineTo(0, 12);
    c.closePath();
    c.fill();
  });
}

// ============================================================================
// SCENE 1 — CTM1_HOOK (0.00 – 2.88s)
// "Çoğu kişi tekiri ayrı bir kedi ırkı sanıyor."
// ============================================================================
function renderCTM1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 2.88);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'bookshelfCorner');
    drawPlantAsset(c, 220, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 26, 420, 46);

    // Classic grey Vet Not tekir cat front-and-center
    drawCustomTabbyCat(c, W / 2, floorY + 6, 1.85, 1, t, 'classicGrey', {
      headTilt: Math.sin(t * 2.4) * 0.04,
      eyeMood: 'curious',
      highlightM: false,
    });

    // Floating curiosity question badge above cat
    const bob = Math.sin(t * 4.6) * 7;
    withSafeContext(c, (qc) => {
      qc.translate(W / 2 + 185, floorY - 315 + bob);
      drawInkCard(qc, -120, -38, 240, 76, 24, P.gold, P.ink, 4, 6);
      qc.fillStyle = P.ink;
      mcText(qc, 'TEKİR = IRK ?', 0, 1, style, 900, 27);
    });
  });

  // First-frame hook headline card
  const pop = backOut(clamp(sceneP * 4.2 + 0.28));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 336);
    c.scale(pop, pop);
    drawInkCard(c, -425, -84, 850, 168, 30, '#0B2F3A', P.gold, 5, 9);
    c.fillStyle = P.gold;
    mcText(c, 'ÇOK BİLİNEN BİR YANILGI', 0, -34, style, 900, 28);
    c.fillStyle = '#FFFFFF';
    mcText(c, 'Tekir Bir Kedi Irkı mı?', 0, 25, style, 900, 46);
  });

  drawTopSceneTag(ctx, 'MİT VS GERÇEK', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CTM2_MYTH_BREAK (2.88 – 6.31s)
// "Oysa tekir bir ırk değil, doğal bir tüy desenidir."
// ============================================================================
function renderCTM2MythBreak(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 2.88) / (6.31 - 2.88));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);
  const patternFocus = t >= 4.45;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawHomeDecorBackdrop(c, floorY, 'lampAndCabinet');
    drawPlantAsset(c, 955, floorY, 0.84);
    drawRugAsset(c, W / 2, floorY + 24, 380, 44);
    renderSoftDirectionalLight(c, 220, -0.04, 0.12);

    const pop = backOut(clamp(sceneP * 3.6 + 0.18));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 505);
      mc.scale(pop, pop);
      drawInkCard(mc, -425, -210, 850, 420, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -255, -172, 510, 62, 31, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'BİLİMSEL GERÇEK', 0, -140, style, 900, 27);

      mc.fillStyle = P.ink;
      mcText(mc, 'Irk Değil, Tüy Deseni!', 0, -34, style, 900, 48);

      // Left box: Myth
      drawInkCard(mc, -372, 52, 344, 102, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      drawCrossBadgeIcon(mc, -328, 103, 19, '#DC2626');
      mc.fillStyle = '#DC2626';
      mcText(mc, 'AYRI KEDİ IRKI', -172, 104, style, 900, 24);

      // Right box: Fact (pops cleanly as speech reaches "doğal bir tüy desenidir")
      const rScale = patternFocus ? 1 + Math.sin(clamp((t - 4.45) / 0.3) * Math.PI) * 0.04 : 1;
      withSafeContext(mc, (rc) => {
        rc.translate(200, 103);
        rc.scale(rScale, rScale);
        drawInkCard(rc, -172, -51, 344, 102, 22, '#ECFDF5', '#10B981', patternFocus ? 4.5 : 3.5, 4);
        drawCheckBadgeIcon(rc, -128, 0, 19, '#10B981');
        rc.fillStyle = '#047857';
        mcText(rc, 'TÜY DESENİ', 22, 1, style, 900, 26);
      });
    });

    // Head-tilting classic tekir cat below
    drawCustomTabbyCat(c, W / 2, floorY + 4, 1.65, 1, t, 'classicGrey', {
      headTilt: 0.14,
      eyeMood: 'curious',
      highlightM: false,
    });
  });

  if (t < 3.2) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 2.88) / 0.32), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'GERÇEK TANIM', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CTM3_M_MARK (6.31 – 11.05s)
// "En belirgin işareti ise alnındaki M harfine benzeyen çizgilerdir."
// ============================================================================
function renderCTM3MMark(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 6.31) / (11.05 - 6.31));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawCabinetAsset(c, 795, floorY, 195, 170);
    drawWallClockAsset(c, 170, floorY - 260, 48);
    drawPlantAsset(c, 125, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 420, 46);

    // Large Forensic Close-Up Card showcasing the Forehead "M" Mark
    const pop = backOut(clamp(sceneP * 3.8 + 0.16));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 650);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -415, 860, 830, 34, '#FFFFFF', P.ink, 5, 10);

      drawInkCard(mc, -390, -382, 780, 68, 20, P.navy, P.ink, 3.5, 0);
      mc.fillStyle = P.gold;
      mcText(mc, 'EN BELİRGİN İŞARET: ALINDAKİ "M" İZİ', 0, -347, style, 900, 28);

      // Warm framed close-up portrait area
      drawInkCard(mc, -390, -292, 780, 470, 26, '#FFF8E6', P.teal, 4, 0);

      // Oversized detailed tabby cat head inside close-up frame
      withSafeContext(mc, (hc) => {
        hc.translate(0, -18);
        hc.scale(2.95, 2.95);

        // Ears
        for (const dir of [-1, 1]) {
          hc.save();
          hc.translate(dir * 29, -28);
          hc.fillStyle = '#94A3B8';
          hc.strokeStyle = P.ink;
          hc.lineWidth = 2.6;
          hc.beginPath();
          hc.moveTo(-16, 8);
          hc.lineTo(dir * 5, -36);
          hc.lineTo(17, 6);
          hc.closePath();
          hc.fill();
          hc.stroke();
          hc.fillStyle = '#FBCFE8';
          hc.beginPath();
          hc.moveTo(-8, 4);
          hc.lineTo(dir * 3, -24);
          hc.lineTo(8, 4);
          hc.closePath();
          hc.fill();
          hc.restore();
        }

        // Head
        hc.fillStyle = '#94A3B8';
        hc.strokeStyle = P.ink;
        hc.lineWidth = 2.8;
        hc.beginPath();
        hc.ellipse(0, 0, 47, 40, 0, 0, Math.PI * 2);
        hc.fill();
        hc.stroke();

        // Cheek tabby lines
        hc.strokeStyle = '#334155';
        hc.lineWidth = 2.2;
        for (const dir of [-1, 1]) {
          hc.beginPath();
          hc.moveTo(dir * 23, 5);
          hc.lineTo(dir * 43, 1);
          hc.moveTo(dir * 23, 14);
          hc.lineTo(dir * 41, 16);
          hc.stroke();
        }

        // Animated GOLDEN HALO around the "M" forehead marking
        const pulse = 0.5 + Math.sin(t * 5) * 0.5;
        hc.fillStyle = `rgba(251, 191, 36, ${0.26 + pulse * 0.25})`;
        hc.beginPath();
        hc.ellipse(0, -21, 25, 13, 0, 0, Math.PI * 2);
        hc.fill();

        hc.strokeStyle = '#F59E0B';
        hc.lineWidth = 5.2;
        hc.lineCap = 'round';
        hc.lineJoin = 'round';
        hc.beginPath();
        hc.moveTo(-17, -14);
        hc.lineTo(-10, -30);
        hc.lineTo(0, -18);
        hc.lineTo(10, -30);
        hc.lineTo(17, -14);
        hc.stroke();

        hc.strokeStyle = '#1E293B';
        hc.lineWidth = 2.4;
        hc.stroke();

        // Muzzle & eyes
        hc.fillStyle = '#F8FAFC';
        hc.beginPath();
        hc.ellipse(-10, 14, 13, 10, 0, 0, Math.PI * 2);
        hc.ellipse(10, 14, 13, 10, 0, 0, Math.PI * 2);
        hc.fill();

        for (const dir of [-1, 1]) {
          hc.fillStyle = '#A3D977';
          hc.strokeStyle = P.ink;
          hc.lineWidth = 2;
          hc.beginPath();
          hc.arc(dir * 17, -1, 8.2, 0, Math.PI * 2);
          hc.fill();
          hc.stroke();
          hc.fillStyle = P.ink;
          hc.beginPath();
          hc.ellipse(dir * 17, -1, 2.8, 5.8, 0, 0, Math.PI * 2);
          hc.fill();
          hc.fillStyle = '#FFFFFF';
          hc.beginPath();
          hc.arc(dir * 17 - 2, -3.5, 2, 0, Math.PI * 2);
          hc.fill();
        }

        hc.fillStyle = '#E58B8B';
        hc.strokeStyle = P.ink;
        hc.lineWidth = 1.6;
        hc.beginPath();
        hc.moveTo(-5.5, 6);
        hc.lineTo(5.5, 6);
        hc.lineTo(0, 12);
        hc.closePath();
        hc.fill();
        hc.stroke();
      });

      // Gold pointer badge pointing directly to forehead "M"
      drawInkCard(mc, 135, -245, 225, 68, 18, P.gold, P.ink, 3.5, 5);
      mc.fillStyle = P.ink;
      mcText(mc, '"M" ÇİZGİSİ', 247, -210, style, 900, 26);

      // Curved pointer arrow from badge directly to forehead "M"
      mc.strokeStyle = '#DC2626';
      mc.lineWidth = 5;
      mc.lineCap = 'round';
      mc.beginPath();
      mc.moveTo(132, -210);
      mc.quadraticCurveTo(102, -165, 46, -86);
      mc.stroke();
      mc.fillStyle = '#DC2626';
      mc.beginPath();
      mc.arc(46, -86, 7.5, 0, Math.PI * 2);
      mc.fill();

      // Bottom two crisp explanatory tiles inside card
      drawInkCard(mc, -390, 206, 374, 174, 24, '#ECFDF5', '#10B981', 3.5, 4);
      mc.fillStyle = '#047857';
      mcText(mc, 'ALIN İZİ', -203, 256, style, 900, 28);
      mc.fillStyle = P.ink;
      mcText(mc, 'Çizgiler belirgin bir', -203, 304, style, 700, 22);
      mcText(mc, '"M" harfi oluşturur', -203, 336, style, 700, 22);

      drawInkCard(mc, 16, 206, 374, 174, 24, '#FFFBEB', P.gold, 3.5, 4);
      mc.fillStyle = '#B45309';
      mcText(mc, 'ORTAK İMZA', 203, 256, style, 900, 28);
      mc.fillStyle = P.ink;
      mcText(mc, 'Tekir desenli kedilerin', 203, 304, style, 700, 22);
      mcText(mc, 'karakteristik izidir', 203, 336, style, 700, 22);
    });
  });

  if (t < 6.64) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 6.31) / 0.33), P.teal, 0.34);
  }
  drawTopSceneTag(ctx, 'BELİRGİN İŞARET', P.navy, P.gold, style);
}

// ============================================================================
// SCENE 4 — CTM4_BREEDS (11.05 – 18.01s)
// "Bu desen sokak kedilerinden British Shorthair ve Maine Coon gibi cins kedilere kadar pek çok kedide görülebilir."
// ============================================================================
function renderCTM4Breeds(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 11.05) / (18.01 - 11.05));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1285;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawPlantAsset(c, 120, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 24, 410, 44);

    // Header card
    drawInkCard(c, 105, 218, 870, 82, 24, P.navy, P.ink, 4.5, 7);
    c.fillStyle = P.gold;
    mcText(c, 'AYNI DESEN · PEK ÇOK KEDİDE', W / 2, 260, style, 900, 31);

    const breeds: Array<{
      title: string;
      sub: string;
      badge: string;
      variant: TabbyCoatVariant;
      showT: number;
      accent: string;
      bg: string;
    }> = [
      {
        title: 'SOKAK KEDİLERİ',
        sub: 'Melez ev kedilerinde en sık görülen desen',
        badge: 'MELEZ',
        variant: 'classicGrey',
        showT: 11.3,
        accent: '#0F766E',
        bg: '#ECFDF5',
      },
      {
        title: 'BRITISH SHORTHAIR',
        sub: 'Yuvarlak yüzlü safkan ırklarda gümüş tekir',
        badge: 'SAFKAN IRK',
        variant: 'britishSilver',
        showT: 13.0,
        accent: '#2563EB',
        bg: '#EFF6FF',
      },
      {
        title: 'MAINE COON',
        sub: 'Uzun tüylü dev ırklarda kahverengi tekir',
        badge: 'SAFKAN IRK',
        variant: 'maineCoonBrown',
        showT: 14.8,
        accent: '#D97706',
        bg: '#FFFBEB',
      },
    ];

    breeds.forEach((b, idx) => {
      const active = t >= b.showT;
      const pop = active ? backOut(clamp((t - b.showT) / 0.28)) : 0.95;
      const cy = 408 + idx * 178;

      withSafeContext(c, (rc) => {
        rc.translate(W / 2, cy);
        rc.scale(pop, pop);
        drawInkCard(
          rc,
          -435,
          -74,
          870,
          148,
          26,
          active ? '#FFFFFF' : '#F8FAFC',
          active ? b.accent : '#CBD5E1',
          active ? 5 : 3.5,
          active ? 8 : 3
        );

        // Left cat portrait avatar box
        drawInkCard(
          rc,
          -412,
          -56,
          144,
          112,
          20,
          active ? b.bg : '#F1F5F9',
          active ? b.accent : '#CBD5E1',
          3.5,
          0
        );
        drawCatPortraitAvatar(rc, -340, 6, b.variant, 0.94);

        // Text on right
        rc.textAlign = 'left';
        rc.textBaseline = 'middle';
        rc.fillStyle = active ? b.accent : '#64748B';
        rc.font = fontStr(style, 900, 30);
        rc.fillText(b.title, -242, -20);

        rc.fillStyle = active ? P.ink : '#94A3B8';
        rc.font = fontStr(style, 700, 19);
        rc.fillText(b.sub, -242, 22);

        // Right pill tag
        drawInkCard(rc, 264, -24, 148, 48, 16, active ? b.bg : '#F1F5F9', active ? b.accent : '#CBD5E1', 2.8, 0);
        rc.fillStyle = active ? b.accent : '#64748B';
        mcText(rc, b.badge, 338, 1, style, 900, 18);
      });
    });

    // Bottom cat relaxing beside breed showcase
    drawCustomTabbyCat(c, W / 2, floorY, 1.48, -1, t, 'britishSilver', {
      eyeMood: 'calm',
      highlightM: false,
    });
  });

  if (t < 11.38) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 11.05) / 0.33), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'ORTAK ÖZELLİK', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CTM5_CAMOUFLAGE (18.01 – 23.39s)
// "Yani tekir dediğimiz şey kedinin ırkı değil, üzerindeki doğal kamuflaj desenidir."
// ============================================================================
function renderCTM5Camouflage(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 18.01) / (23.39 - 18.01));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1280;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawSofaAsset(c, 585, floorY, 435, 200);
    drawWallFrameAsset(c, 775, 880, 160, 125, P.mint, 'leaf');
    drawFloorLampAsset(c, 105, floorY, 0.94);
    drawRugAsset(c, W / 2, floorY + 26, 440, 46);

    // Botanical camouflage science card at top
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 470);
      mc.scale(pop, pop);
      drawInkCard(mc, -430, -220, 860, 440, 32, '#FFFFFF', '#0F766E', 5, 9);

      drawInkCard(mc, -390, -186, 780, 66, 18, '#0F766E', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mcText(mc, 'DOĞAL KAMUFLAJ DESENİ', 0, -152, style, 900, 30);

      // Left swatch: Stripe camouflage visual bar
      drawInkCard(mc, -390, -90, 365, 275, 24, '#ECFDF5', '#10B981', 3.5, 4);
      // Tall grass / dappled light stripes inside box
      withSafeContext(mc, (gc) => {
        roundedRectPath(gc, -390, -90, 365, 275, 24);
        gc.clip();
        gc.fillStyle = '#D1FAE5';
        gc.fillRect(-390, -90, 365, 275);
        for (let b = 0; b < 7; b++) {
          const bx = -360 + b * 54;
          const sway = Math.sin(t * 2 + b) * 7;
          gc.fillStyle = b % 2 === 0 ? '#10B981' : '#059669';
          gc.beginPath();
          gc.moveTo(bx - 16, 185);
          gc.quadraticCurveTo(bx + sway, 40, bx + 6 + sway, -30);
          gc.quadraticCurveTo(bx + 20 + sway, 40, bx + 16, 185);
          gc.closePath();
          gc.fill();
        }
      });
      drawInkCard(mc, -365, 92, 315, 68, 16, '#FFFFFF', P.ink, 3, 0);
      mc.fillStyle = '#047857';
      mcText(mc, '✓ DOĞADA GİZLENME', -207, 126, style, 900, 24);

      // Right summary points
      drawInkCard(mc, 25, -90, 365, 124, 22, '#FFFBEB', P.gold, 3.5, 4);
      mc.fillStyle = '#B45309';
      mcText(mc, 'KÜRK DESENİ', 207, -46, style, 900, 26);
      mc.fillStyle = P.ink;
      mcText(mc, 'Işık ve gölgeyle uyumlu', 207, -6, style, 700, 22);

      drawInkCard(mc, 25, 61, 365, 124, 22, '#F0FDF4', '#10B981', 3.5, 4);
      mc.fillStyle = '#047857';
      mcText(mc, 'ATALARDAN MİRAS', 207, 105, style, 900, 26);
      mc.fillStyle = P.ink;
      mcText(mc, 'Tüm tekirlerin ortak kodu', 207, 145, style, 700, 22);
    });

    // Stylized tall indoor fern plants flanking tabby cat to visually illustrate camouflage!
    drawPlantAsset(c, 180, floorY, 1.08);
    drawPlantAsset(c, 890, floorY, 1.02);

    // Classic grey tabby cat nestled cleanly between the leaves
    drawCustomTabbyCat(c, W / 2, floorY + 6, 1.68, 1, t, 'classicGrey', {
      eyeMood: 'calm',
      highlightM: true,
    });
  });

  if (t < 18.33) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 18.01) / 0.32), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'DOĞAL KAMUFLAJ', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CTM6_CLINICAL_NOTE (23.39 – 29.48s)
// "Irkı ve deseni ne olursa olsun kedinizin sağlığı için yıllık veteriner kontrollerini aksatmayın."
// ============================================================================
function renderCTM6ClinicalNote(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 29.48 - 23.39;
  const sceneP = clamp((t - 23.39) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.045, toZoom: 1.0 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 770, floorY - 220, 230, 220);
    drawPlantAsset(c, 130, floorY, 0.95);
    drawRugAsset(c, W * 0.5, floorY + 26, 360, 44);

    // Clinical Routine Checkup Card
    const pop = backOut(clamp(sceneP / 0.25));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 456);
      cc.scale(pop, pop);
      drawInkCard(cc, -430, -122, 860, 244, 30, P.white, P.ink, 5, 8);

      // Teal medical cross badge
      cc.fillStyle = P.teal;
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
      cc.fillStyle = P.teal;
      cc.font = fontStr(style, 900, 30);
      cc.fillText('YILLIK VETERİNER KONTROLÜ', -246, -50);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 23);
      cc.fillText('• Melez veya safkan tüm kediler için önemli', -246, -4);
      cc.fillText('• Rutin muayene erken tanı sağlar', -246, 34);
      cc.fillStyle = '#B45309';
      cc.font = fontStr(style, 800, 22);
      cc.fillText('Sağlıklı bir yaşam için kontrolleri aksatmayın.', -246, 76);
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

    drawCustomTabbyCat(c, 690, floorY + 6, 1.5, -1, t, 'classicGrey', {
      eyeMood: 'happy',
      highlightM: false,
    });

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

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  if (t < 23.73) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 23.39) / 0.34), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'SAĞLIK HATIRLATMASI', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 7 — CTM7_INTERACTIVE_CTA (29.48 – 34.429375s)
// "Peki sizin kediniz hangi desende? Klasik tekir mi, yoksa sarman mı?"
// ============================================================================
function renderCTM7InteractiveCta(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 34.429375 - 29.48;
  const sceneP = clamp((t - 29.48) / sceneDur);
  const cam = evaluateCamera({ type: 'zoomOut', fromZoom: 1.04, toZoom: 1.0 }, sceneP, t);
  const classicHighlight = t >= 31.4 && t < 33.0;
  const sarmanHighlight = t >= 33.0;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1275;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawBookshelfAsset(c, 815, floorY, 185, 330);
    drawFloorLampAsset(c, 125, floorY, 0.92);
    drawPlantAsset(c, 210, floorY, 0.82);
    drawRugAsset(c, W / 2, floorY + 26, 460, 48);

    // Interactive Question Header Card
    const pop = backOut(clamp(sceneP * 3.8 + 0.18));
    withSafeContext(c, (qc) => {
      qc.translate(W / 2, 336);
      qc.scale(pop, pop);
      drawInkCard(qc, -425, -86, 850, 172, 30, P.navy, P.gold, 5, 9);
      qc.fillStyle = P.gold;
      mcText(qc, 'SİZİN KEDİNİZ HANGİ DESENDE?', 0, -28, style, 900, 32);
      qc.fillStyle = '#FFFFFF';
      mcText(qc, 'Yorumlarda Paylaşın!', 0, 30, style, 900, 38);
    });

    // Left pedestal & Klasik Tekir Cat
    const cScale = classicHighlight ? 1.07 : 1.0;
    withSafeContext(c, (lc) => {
      lc.translate(310, 815);
      lc.scale(cScale, cScale);
      drawInkCard(
        lc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        classicHighlight ? '#0F766E' : P.ink,
        classicHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(lc, -172, -238, 344, 62, 18, '#0F766E', P.ink, 3.5, 0);
      lc.fillStyle = '#FFFFFF';
      mcText(lc, '1. KLASİK TEKİR', 0, -206, style, 900, 27);
      drawCustomTabbyCat(lc, 0, 215, 1.42, 1, t, 'classicGrey', {
        eyeMood: 'happy',
        highlightM: classicHighlight,
      });
    });

    // Right pedestal & Sarman Cat (Vet Not Orange Tabby!)
    const sScale = sarmanHighlight ? 1.07 : 1.0;
    withSafeContext(c, (rc) => {
      rc.translate(770, 815);
      rc.scale(sScale, sScale);
      drawInkCard(
        rc,
        -200,
        -265,
        400,
        560,
        30,
        '#FFFFFF',
        sarmanHighlight ? '#D97706' : P.ink,
        sarmanHighlight ? 6 : 4.5,
        8
      );
      drawInkCard(rc, -172, -238, 344, 62, 18, P.gold, P.ink, 3.5, 0);
      rc.fillStyle = P.ink;
      mcText(rc, '2. SARMAN', 0, -206, style, 900, 27);
      const sarmanPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: -0.25,
        gazeY: -0.2,
      });
      drawAnimatedVetNotCat(rc, 0, 215, 1.58, -1, sarmanPose);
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

  if (t < 29.82) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 29.48) / 0.34), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'SENİN KEDİN HANGİSİ?', P.teal, '#FFFFFF', style);
}

export function renderCatTabbyMythScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatTabbyMythSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CTM1_HOOK':
      renderCTM1Hook(ctx, progress, t, style);
      break;
    case 'CTM2_MYTH_BREAK':
      renderCTM2MythBreak(ctx, progress, t, style);
      break;
    case 'CTM3_M_MARK':
      renderCTM3MMark(ctx, progress, t, style);
      break;
    case 'CTM4_BREEDS':
      renderCTM4Breeds(ctx, progress, t, style);
      break;
    case 'CTM5_CAMOUFLAGE':
      renderCTM5Camouflage(ctx, progress, t, style);
      break;
    case 'CTM6_CLINICAL_NOTE':
      renderCTM6ClinicalNote(ctx, progress, t, style);
      break;
    case 'CTM7_INTERACTIVE_CTA':
      renderCTM7InteractiveCta(ctx, progress, t, style);
      break;
  }
}

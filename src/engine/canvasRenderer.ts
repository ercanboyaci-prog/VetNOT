import {
  BATHROOM_BOTTOM_CALLOUTS,
  isBathroomScene,
  renderBathroomScene,
} from './bathroomRenderer';
import { VET_NOT_PALETTE } from './brandPalette';
import {
  CAT_NIGHT_WATCH_BOTTOM_CALLOUTS,
  isCatNightWatchScene,
  renderCatNightWatchScene,
} from './catNightWatchRenderer';
import {
  DOG_DISEASE_BOTTOM_CALLOUTS,
  isDogDiseaseScene,
  renderDogDiseaseScene,
} from './dogDiseaseRenderer';
import {
  DOG_POOP_WATCH_BOTTOM_CALLOUTS,
  isDogPoopWatchScene,
  renderDogPoopWatchScene,
} from './dogPoopWatchRenderer';
import {
  CAT_ZOOMIES_BOTTOM_CALLOUTS,
  isCatZoomiesScene,
  renderCatZoomiesScene,
} from './catZoomiesRenderer';
import {
  CAT_BITE_LICK_BOTTOM_CALLOUTS,
  isCatBiteLickScene,
  renderCatBiteLickScene,
} from './catBiteLickRenderer';
import {
  CAT_PURR_MYTH_BOTTOM_CALLOUTS,
  isCatPurrMythScene,
  renderCatPurrMythScene,
} from './catPurrMythRenderer';
import {
  CAT_HEAD_PRESSING_BOTTOM_CALLOUTS,
  isCatHeadPressingScene,
  renderCatHeadPressingScene,
} from './catHeadPressingRenderer';
import {
  CAT_TABBY_MYTH_BOTTOM_CALLOUTS,
  isCatTabbyMythScene,
  renderCatTabbyMythScene,
} from './catTabbyMythRenderer';
import {
  CAT_LEG_RUBBING_BOTTOM_CALLOUTS,
  isCatLegRubbingScene,
  renderCatLegRubbingScene,
} from './catLegRubbingRenderer';
import {
  CAT_POST_MEAL_VOMIT_BOTTOM_CALLOUTS,
  isCatPostMealVomitScene,
  renderCatPostMealVomitScene,
} from './catPostMealVomitRenderer';
import {
  CAT_ADOPTION_BOTTOM_CALLOUTS,
  isCatAdoptionScene,
  renderCatAdoptionScene,
} from './catAdoptionRenderer';
import {
  CAT_FEEDING_BOTTOM_CALLOUTS,
  isCatFeedingScene,
  renderCatFeedingScene,
} from './catFeedingRenderer';
import {
  CAT_LOVE_SIGNS_BOTTOM_CALLOUTS,
  isCatLoveSignsScene,
  renderCatLoveSignsScene,
} from './catLoveSignsRenderer';
import {
  DOG_HEAD_TILT_BOTTOM_CALLOUTS,
  isDogHeadTiltScene,
  renderDogHeadTiltScene,
} from './dogHeadTiltRenderer';
import {
  CAT_NAIL_TRIM_BOTTOM_CALLOUTS,
  isCatNailTrimScene,
  renderCatNailTrimScene,
} from './catNailTrimRenderer';
import {
  CAT_FALL_SURVIVAL_BOTTOM_CALLOUTS,
  isCatFallSurvivalScene,
  renderCatFallSurvivalScene,
} from './catFallSurvivalRenderer';
import {
  CAT_EYE_WATERING_BOTTOM_CALLOUTS,
  isCatEyeWateringScene,
  renderCatEyeWateringScene,
} from './catEyeWateringRenderer';
import {
  CAT_ONION_GARLIC_BOTTOM_CALLOUTS,
  isCatOnionGarlicScene,
  renderCatOnionGarlicScene,
} from './catOnionGarlicRenderer';
import {
  CAT_DAILY_TUNA_BOTTOM_CALLOUTS,
  isCatDailyTunaScene,
  renderCatDailyTunaScene,
} from './catDailyTunaRenderer';
import {
  CAT_LILY_TOXIC_BOTTOM_CALLOUTS,
  isCatLilyToxicScene,
  renderCatLilyToxicScene,
} from './catLilyToxicRenderer';
import {
  CAT_DOOR_DASH_BOTTOM_CALLOUTS,
  isCatDoorDashScene,
  renderCatDoorDashScene,
} from './catDoorDashRenderer';
import {
  CAT_LITTER_OUTSIDE_BOTTOM_CALLOUTS,
  isCatLitterOutsideScene,
  renderCatLitterOutsideScene,
} from './catLitterOutsideRenderer';
import {
  CAT_LOW_ENERGY_BOTTOM_CALLOUTS,
  isCatLowEnergyScene,
  renderCatLowEnergyScene,
} from './catLowEnergyRenderer';
import {
  CAT_KNOWS_ARRIVAL_BOTTOM_CALLOUTS,
  isCatKnowsArrivalScene,
  renderCatKnowsArrivalScene,
} from './catKnowsArrivalRenderer';
import {
  CAT_TURNS_BACK_BOTTOM_CALLOUTS,
  isCatTurnsBackScene,
  renderCatTurnsBackScene,
} from './catTurnsBackRenderer';
import {
  CAT_FLEHMEN_RESPONSE_BOTTOM_CALLOUTS,
  isCatFlehmenResponseScene,
  renderCatFlehmenResponseScene,
} from './catFlehmenResponseRenderer';
import { applyTurkishTextCase, resolveFontStack, resolveScaledFontWeight } from './fontCatalog';
import { resolveSceneTimingContext, type SceneTimingContext } from './masterTimelineEngine';
import {
  getCharacterDirectionMode,
  setCharacterDirectionMode,
  setV361RenderTime,
} from './motionEngine';
import { renderKineticSubtitles } from './subtitleEngine';
import {
  DEFAULT_TEXT_STYLE,
  type PhraseCue,
  type RenderOptions,
  type TextStyleSettings,
  type UrinarySceneId,
} from './types';

export const LOGICAL_W = 1080;
export const LOGICAL_H = 1920;

export const PALETTE = VET_NOT_PALETTE;

let activeTextStyle: TextStyleSettings = { ...DEFAULT_TEXT_STYLE };

function getFontFamily(): string {
  return resolveFontStack(activeTextStyle.fontPreset);
}

function getScaledWeight(baseWeight: number): number {
  return resolveScaledFontWeight(baseWeight, activeTextStyle);
}

function makeFont(weight: number, sizePx: number, scaleAware = true): string {
  const scaled = scaleAware ? Math.round(sizePx * activeTextStyle.textScale) : sizePx;
  return `${getScaledWeight(weight)} ${scaled}px ${getFontFamily()}`;
}

function formatDisplayLabel(text: string): string {
  return applyTurkishTextCase(text, activeTextStyle.textCase);
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  cx: number,
  cy: number,
  maxWidth: number,
  weight: number,
  baseSizePx: number,
  color: string,
  options?: {
    applyCase?: boolean;
    baseline?: CanvasTextBaseline;
    align?: CanvasTextAlign;
    minSizePx?: number;
  }
) {
  const text = options?.applyCase === false ? rawText : formatDisplayLabel(rawText);
  const minSize = options?.minSizePx ?? 16;
  let size = Math.round(baseSizePx * activeTextStyle.textScale);
  const resolvedW = getScaledWeight(weight);
  ctx.save();
  ctx.font = `${resolvedW} ${size}px ${getFontFamily()}`;
  const measured = ctx.measureText(text).width;
  if (measured > maxWidth && maxWidth > 0) {
    size = Math.max(minSize, Math.floor(size * (maxWidth / measured)));
    ctx.font = `${resolvedW} ${size}px ${getFontFamily()}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = options?.align ?? 'center';
  ctx.textBaseline = options?.baseline ?? 'middle';
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

function drawCalloutBadge(
  ctx: CanvasRenderingContext2D,
  rawText: string,
  cx: number,
  cy: number,
  maxWidth: number,
  opts?: {
    baseSizePx?: number;
    bg?: string;
    fg?: string;
    borderColor?: string;
    padX?: number;
    padY?: number;
    radius?: number;
    shadow?: number;
    highlightTail?: string;
    highlightColor?: string;
  }
) {
  const text = formatDisplayLabel(rawText);
  const tail = opts?.highlightTail ?? '';
  const fullText = tail ? `${text} ${tail}` : text;
  const padX = opts?.padX ?? 24;
  const padY = opts?.padY ?? 12;
  const radius = opts?.radius ?? 14;
  const bg = opts?.bg ?? PALETTE.white;
  const fg = opts?.fg ?? PALETTE.navy;
  const borderColor = opts?.borderColor ?? PALETTE.ink;

  let size = Math.round((opts?.baseSizePx ?? 24) * activeTextStyle.textScale);
  const badgeWeight = getScaledWeight(800);
  ctx.save();
  ctx.font = `${badgeWeight} ${size}px ${getFontFamily()}`;
  const availTextW = Math.max(80, maxWidth - padX * 2);
  let textW = ctx.measureText(fullText).width;
  if (textW > availTextW) {
    size = Math.max(15, Math.floor(size * (availTextW / textW)));
    ctx.font = `${badgeWeight} ${size}px ${getFontFamily()}`;
    textW = ctx.measureText(fullText).width;
  }

  const boxW = textW + padX * 2;
  const boxH = size + padY * 2;
  const x = cx - boxW / 2;
  const y = cy - boxH / 2;

  const style = activeTextStyle.labelStyle;
  if (style === 'card') {
    const sh = opts?.shadow ?? 5;
    if (sh > 0) {
      ctx.fillStyle = PALETTE.ink;
      drawRoundedRectPath(ctx, x + sh, y + sh, boxW, boxH, radius);
      ctx.fill();
    }
    ctx.fillStyle = bg;
    drawRoundedRectPath(ctx, x, y, boxW, boxH, radius);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  } else if (style === 'soft') {
    ctx.fillStyle = bg === PALETTE.white ? 'rgba(255, 246, 220, 0.96)' : bg;
    drawRoundedRectPath(ctx, x, y, boxW, boxH, radius);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(24, 22, 27, 0.28)';
    ctx.stroke();
  } else {
    // 'outline': crisp white halo around text so background lines never cut through letters
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(7, size * 0.34);
    ctx.strokeStyle = PALETTE.cream;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText(fullText, cx, cy + 1);
  }

  ctx.textBaseline = 'middle';
  if (tail) {
    const prefix = `${text} `;
    const prefixW = ctx.measureText(prefix).width;
    const tailW = ctx.measureText(tail).width;
    const startX = cx - (prefixW + tailW) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = fg;
    ctx.fillText(prefix, startX, cy + 1);
    ctx.fillStyle = opts?.highlightColor ?? PALETTE.red;
    ctx.fillText(tail, startX + prefixW, cy + 1);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = fg;
    ctx.fillText(text, cx, cy + 1);
  }

  ctx.restore();
}

// Deterministic PRNG for reproducible frames at any timestamp t
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

// Cached offscreen paper texture (memory bounded, created once)
let cachedPaperTile: HTMLCanvasElement | null = null;
function getPaperTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (cachedPaperTile) return cachedPaperTile;

  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.fillStyle = PALETTE.cream;
  tctx.fillRect(0, 0, 256, 256);

  const rand = mulberry32(20261204);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 0.6 + rand() * 1.4;
    tctx.fillStyle = rand() > 0.5 ? 'rgba(24,22,27,0.035)' : 'rgba(242,193,78,0.06)';
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }
  tctx.strokeStyle = 'rgba(24,22,27,0.025)';
  tctx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    const y = rand() * 256;
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(256, y + (rand() - 0.5) * 8);
    tctx.stroke();
  }
  cachedPaperTile = tile;
  return tile;
}

function fillPaperBackground(ctx: CanvasRenderingContext2D, tint?: string) {
  const tile = getPaperTile();
  if (tile) {
    const pat = ctx.createPattern(tile, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    } else {
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
  } else {
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  }
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawInkCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  strokeWidth = 5,
  shadowOffset = 8
) {
  if (shadowOffset > 0) {
    ctx.fillStyle = PALETTE.ink;
    drawRoundedRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  drawRoundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCenteredWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  color: string,
  font: string
): number {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const lines = wrapTextLines(ctx, text, maxWidth);
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], cx, y + i * lineHeight);
  }
  ctx.restore();
  return lines.length * lineHeight;
}

function drawPawIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  rotation = 0,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.fillStyle = color;

  // Main pad
  ctx.beginPath();
  ctx.ellipse(0, size * 0.22, size * 0.42, size * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  // Four toes
  const toes = [
    { x: -0.44, y: -0.14, rx: 0.16, ry: 0.21, r: -0.35 },
    { x: -0.16, y: -0.36, rx: 0.16, ry: 0.22, r: -0.12 },
    { x: 0.16, y: -0.36, rx: 0.16, ry: 0.22, r: 0.12 },
    { x: 0.44, y: -0.14, rx: 0.16, ry: 0.21, r: 0.35 },
  ];
  for (const toe of toes) {
    ctx.beginPath();
    ctx.ellipse(toe.x * size, toe.y * size, toe.rx * size, toe.ry * size, toe.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAccentRays(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseAngle: number,
  color: string = PALETTE.gold,
  len = 28
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (const offset of [-0.52, 0, 0.52]) {
    const a = baseAngle + offset;
    const r1 = 10;
    const r2 = r1 + (offset === 0 ? len * 1.18 : len * 0.85);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWarningTriangle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.06);

  const h = size * 0.92;
  const w = size * 1.06;
  const buildTri = (pad: number) => {
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.56 - pad);
    ctx.lineTo(w * 0.56 + pad, h * 0.44 + pad * 0.7);
    ctx.lineTo(-w * 0.56 - pad, h * 0.44 + pad * 0.7);
    ctx.closePath();
  };

  ctx.lineJoin = 'round';
  ctx.fillStyle = PALETTE.white;
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 24;
  buildTri(2);
  ctx.stroke();
  ctx.fill();

  ctx.fillStyle = PALETTE.red;
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 14;
  buildTri(0);
  ctx.stroke();
  ctx.fill();

  // Exclamation mark
  ctx.fillStyle = PALETTE.white;
  drawRoundedRectPath(ctx, -6, -h * 0.24, 12, h * 0.36, 6);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, h * 0.24, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCheckCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.green;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-radius * 0.42, radius * 0.02);
  ctx.lineTo(-radius * 0.1, radius * 0.34);
  ctx.lineTo(radius * 0.44, -radius * 0.28);
  ctx.stroke();
  ctx.restore();
}

interface BottomCalloutSpec {
  line1: string;
  highlight: string;
  variant: 'warning' | 'info' | 'safe';
}

const SCENE_BOTTOM_CALLOUTS: Record<UrinarySceneId, BottomCalloutSpec> = {
  S1_LITTER_STRAIN: {
    line1: 'Kum kabında ıkınma, idrar çıkmaması',
    highlight: 'ciddi bir sağlık sorunu olabilir!',
    variant: 'warning',
  },
  S2_CONSTIPATION_MYTH: {
    line1: 'Yalnızca kabızlık sanıp beklemek',
    highlight: 'hayati tıkanıklığı gizleyebilir!',
    variant: 'warning',
  },
  S3_EMERGENCY_CLINIC: {
    line1: 'İdrar yapamama acil bir durumdur,',
    highlight: 'gecikmeden veteriner kliniğine gidin!',
    variant: 'warning',
  },
  S4_URETHRA_BLOCKAGE: {
    line1: 'Erkek kedilerde dar idrar kanalı',
    highlight: 'tıkaç veya kristalle kapanabilir.',
    variant: 'info',
  },
  S5_BLADDER_DISTENSION: {
    line1: 'İdrar dışarı atılamadığında',
    highlight: 'mesane hızla dolar ve gerginleşir!',
    variant: 'warning',
  },
  S6_TIMELINE_TOXINS: {
    line1: 'Biriken atıklar ve elektrolit bozukluğu',
    highlight: '24–48 saatte hayati risk oluşturur!',
    variant: 'warning',
  },
  S7_SIGNS_LITTER_VOCAL: {
    line1: 'Kumda ıslak topak olmaması ve',
    highlight: 'ıkınırken acılı ses uyarı işaretidir!',
    variant: 'warning',
  },
  S8_SIGNS_LICK_HIDE: {
    line1: 'Genital bölgeyi yoğun yalama ve',
    highlight: 'saklanma davranışı dikkate alınmalı.',
    variant: 'info',
  },
  S9_NO_MEDS_NO_PRESSURE: {
    line1: 'Evde ilaç kullanmayın ve',
    highlight: 'karın bölgesine baskı uygulamayın!',
    variant: 'warning',
  },
  S10_CARRIER_VET_END: {
    line1: 'Kedinizi strese sokmadan taşıyıp',
    highlight: 'acil veteriner hekime ulaştırın.',
    variant: 'safe',
  },
};

function drawBottomCalloutBanner(
  ctx: CanvasRenderingContext2D,
  spec: BottomCalloutSpec,
  centerY = 1525
) {
  ctx.save();
  const hasIcon = spec.variant === 'warning' || spec.variant === 'safe';
  const boxW = hasIcon ? 840 : 880;
  const boxH = 166;
  const boxX = hasIcon ? 168 : (LOGICAL_W - boxW) / 2;
  const boxY = centerY - boxH / 2;

  // Soft translucent cream-white rounded pill card matching Vet Not brand sheet
  ctx.fillStyle = 'rgba(255, 250, 240, 0.94)';
  drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 42);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.14)';
  ctx.stroke();

  const textCx = boxX + boxW / 2 + (hasIcon ? 12 : 0);

  // Line 1 (clean dark ink sentence case)
  const calloutWeight = getScaledWeight(800);
  let sz1 = Math.round(35 * activeTextStyle.textScale);
  ctx.font = `${calloutWeight} ${sz1}px ${getFontFamily()}`;
  const maxW1 = boxW - 76;
  const m1 = ctx.measureText(spec.line1).width;
  if (m1 > maxW1) {
    sz1 = Math.max(22, Math.floor(sz1 * (maxW1 / m1)));
    ctx.font = `${calloutWeight} ${sz1}px ${getFontFamily()}`;
  }
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.line1, textCx, boxY + 52);

  // Line 2 inside golden amber (#FBBF24) highlight capsule
  let sz2 = Math.round(35 * activeTextStyle.textScale);
  ctx.font = `${calloutWeight} ${sz2}px ${getFontFamily()}`;
  const maxW2 = boxW - 110;
  const m2 = ctx.measureText(spec.highlight).width;
  if (m2 > maxW2) {
    sz2 = Math.max(22, Math.floor(sz2 * (maxW2 / m2)));
    ctx.font = `${calloutWeight} ${sz2}px ${getFontFamily()}`;
  }
  const pillW = Math.min(boxW - 44, ctx.measureText(spec.highlight).width + 58);
  const pillH = Math.max(58, sz2 + 24);
  const pillFill = spec.variant === 'safe' ? PALETTE.mint : PALETTE.gold;
  ctx.fillStyle = pillFill;
  drawRoundedRectPath(ctx, textCx - pillW / 2, boxY + 114 - pillH / 2, pillW, pillH, pillH / 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(spec.highlight, textCx, boxY + 115);

  // Left semantic icon overlapping card edge cleanly
  if (spec.variant === 'warning') {
    drawWarningTriangle(ctx, boxX - 24, centerY + 4, 118);
  } else if (spec.variant === 'safe') {
    drawCheckCircle(ctx, boxX - 20, centerY, 50);
  }

  // Bottom-right golden accent rays
  drawAccentRays(ctx, boxX + boxW + 4, boxY + boxH - 22, 0.45, PALETTE.gold, 24);

  ctx.restore();
}

function drawTopHookTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  accentColor: string = PALETTE.navy,
  textColor: string = PALETTE.white,
  pulse = 0
) {
  // Split two-tone titles on '·' or '–' so second clause glows in Vet Not gold (#FBBF24)
  const splitMatch = label.match(/^(.*?)\s*[·–-]\s*(.+)$/);
  const hasTwoTone = !!splitMatch && accentColor === PALETTE.navy;
  const part1 = hasTwoTone ? formatDisplayLabel(splitMatch[1]) + ' – ' : formatDisplayLabel(label);
  const part2 = hasTwoTone ? formatDisplayLabel(splitMatch[2]) : '';
  const fullDisplay = part1 + part2;

  ctx.save();
  let size = Math.round(35 * activeTextStyle.textScale);
  const tagWeight = getScaledWeight(900);
  ctx.font = `${tagWeight} ${size}px ${getFontFamily()}`;
  const maxTextW = 800;
  const measured = ctx.measureText(fullDisplay).width;
  if (measured > maxTextW) {
    size = Math.max(22, Math.floor(size * (maxTextW / measured)));
    ctx.font = `${tagWeight} ${size}px ${getFontFamily()}`;
  }
  const padX = 46;
  const w = Math.min(900, ctx.measureText(fullDisplay).width + padX * 2);
  const h = Math.max(88, size + 46);
  const x = (LOGICAL_W - w) / 2;
  const y = 148 - pulse * 4;

  // Crisp pill/capsule banner matching Vet Not brand identity
  const radius = activeTextStyle.labelStyle === 'card' ? 32 : h / 2;
  ctx.fillStyle = accentColor;
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.fill();
  if (accentColor !== PALETTE.navy) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
  }

  ctx.textBaseline = 'middle';
  if (hasTwoTone) {
    const w1 = ctx.measureText(part1).width;
    const w2 = ctx.measureText(part2).width;
    const startX = LOGICAL_W / 2 - (w1 + w2) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = textColor;
    ctx.fillText(part1, startX, y + h / 2 + 1);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(part2, startX + w1, y + h / 2 + 1);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = textColor;
    ctx.fillText(fullDisplay, LOGICAL_W / 2, y + h / 2 + 1);
  }

  // Cheerful editorial gold accent rays at top-right of banner
  drawAccentRays(ctx, x + w + 10, y + 6, -0.58, PALETTE.gold, 28);

  ctx.restore();
}

function drawVetNotWatermark(ctx: CanvasRenderingContext2D, darkBg = false) {
  ctx.save();
  // Teal paw icon
  drawPawIcon(ctx, 82, 84, 30, darkBg ? PALETTE.mint : PALETTE.teal, -0.12, 1);

  // Wordmark
  ctx.font = makeFont(900, 34, false);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = darkBg ? PALETTE.cream : PALETTE.ink;
  const brandText = applyTurkishTextCase('Vet Not', activeTextStyle.textCase);
  ctx.fillText(brandText, 118, 82);

  // Signature subtle curved teal underline under wordmark
  const tw = ctx.measureText(brandText).width;
  ctx.strokeStyle = darkBg ? PALETTE.mint : PALETTE.teal;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(118, 105);
  ctx.quadraticCurveTo(118 + tw * 0.5, 98, 118 + tw, 104);
  ctx.stroke();
  ctx.restore();
}

function drawTopDisclaimerBadge(
  ctx: CanvasRenderingContext2D,
  text = 'Genel bilgilendirme amaçlıdır',
  darkBg = false
) {
  ctx.save();
  ctx.font = makeFont(700, 21, false);
  const label = text.length > 42 ? 'Genel bilgilendirme amaçlıdır' : text;
  const tw = ctx.measureText(label).width;
  const x = 68;
  const y = 114;
  const w = Math.min(460, Math.ceil(tw + 26));
  const h = 30;
  ctx.fillStyle = darkBg ? 'rgba(11, 47, 58, 0.78)' : 'rgba(255, 248, 230, 0.90)';
  drawRoundedRectPath(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darkBg ? 'rgba(167, 243, 208, 0.45)' : 'rgba(11, 47, 58, 0.28)';
  ctx.stroke();
  ctx.fillStyle = darkBg ? PALETTE.cream : PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 13, y + h / 2 + 1);
  ctx.restore();
}

function countTurkishWordWeight(word: string): number {
  const vowels = word.match(/[aeıioöuüAEIİOÖUÜ]/g);
  const syl = Math.max(1, vowels ? vowels.length : 1);
  let pause = 0;
  if (/[.!?]$/.test(word)) pause = 1.6;
  else if (/[,;:]$/.test(word)) pause = 0.85;
  return syl + pause;
}

function drawSubtitlesIfEnabled(
  ctx: CanvasRenderingContext2D,
  text: string,
  progress: number,
  isEndDisclaimer = false
) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const animMode = activeTextStyle.subtitleAnim ?? 'karaoke';
  const size = Math.round(35 * activeTextStyle.textScale);
  const fontFamily = getFontFamily();
  const baseFont = `${getScaledWeight(800)} ${size}px ${fontFamily}`;

  ctx.save();
  ctx.font = baseFont;

  // Syllable-weighted timing per word across [0.02 .. 0.96] of cue progress
  const weights = words.map(countTurkishWordWeight);
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  const spans: Array<{ start: number; end: number }> = [];
  let acc = 0;
  for (let i = 0; i < words.length; i++) {
    const s = 0.02 + (acc / totalW) * 0.94;
    acc += weights[i];
    const e = 0.02 + (acc / totalW) * 0.94;
    spans.push({ start: s, end: e });
  }

  // Determine currently active word index
  let activeIdx = 0;
  for (let i = 0; i < spans.length; i++) {
    if (progress >= spans[i].start) activeIdx = i;
  }

  // Group words into wrapped lines (max 800px wide)
  const spaceW = ctx.measureText(' ').width + 4;
  const maxLineW = 790;
  const allLines: Array<Array<{ word: string; idx: number; w: number }>> = [];
  let curLine: Array<{ word: string; idx: number; w: number }> = [];
  let curW = 0;
  for (let i = 0; i < words.length; i++) {
    const ww = ctx.measureText(words[i]).width;
    if (curLine.length > 0 && curW + spaceW + ww > maxLineW) {
      allLines.push(curLine);
      curLine = [{ word: words[i], idx: i, w: ww }];
      curW = ww;
    } else {
      curLine.push({ word: words[i], idx: i, w: ww });
      curW = curLine.length === 1 ? ww : curW + spaceW + ww;
    }
  }
  if (curLine.length > 0) allLines.push(curLine);

  // If >2 lines and animated, chunk cleanly into 2-line windows centered on active word
  let visibleLines = allLines;
  let chunkStartProgress = 0;
  if (animMode !== 'static' && allLines.length > 2) {
    let activeLineIdx = 0;
    for (let li = 0; li < allLines.length; li++) {
      if (allLines[li].some((item) => item.idx === activeIdx)) {
        activeLineIdx = li;
        break;
      }
    }
    const pageStart = Math.floor(activeLineIdx / 2) * 2;
    visibleLines = allLines.slice(pageStart, pageStart + 2);
    const firstWordIdx = visibleLines[0][0].idx;
    chunkStartProgress = spans[firstWordIdx].start;
  }

  const lineH = Math.round(size * 1.48);
  const padX = 40;
  const padY = 22;
  const lineWidths = visibleLines.map(
    (ln) => ln.reduce((s, it) => s + it.w, 0) + Math.max(0, ln.length - 1) * spaceW
  );
  const boxW = Math.min(930, Math.max(280, Math.max(...lineWidths) + padX * 2 + 24));
  const boxH = visibleLines.length * lineH + padY * 2;

  // Smooth card slide-up + fade-in on cue/chunk entry
  const localEnter = animMode === 'static' ? 1 : easeOutCubic(clamp((progress - chunkStartProgress) / 0.08, 0, 1));
  const slideY = (1 - localEnter) * 18;
  const baseCenterY = isEndDisclaimer ? 1405 : 1515;
  const x = (LOGICAL_W - boxW) / 2;
  const y = baseCenterY - boxH / 2 + slideY;

  ctx.globalAlpha = 0.25 + 0.75 * localEnter;

  // Subtle hard offset shadow + dark teal brand card
  ctx.fillStyle = 'rgba(11, 47, 58, 0.26)';
  drawRoundedRectPath(ctx, x + 4, y + 6, boxW, boxH, 26);
  ctx.fill();

  ctx.fillStyle = 'rgba(11, 47, 58, 0.94)';
  drawRoundedRectPath(ctx, x, y, boxW, boxH, 26);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = PALETTE.cream;
  ctx.stroke();

  // Subtle golden phrase progress accent bar along bottom edge
  if (animMode !== 'static') {
    const barPad = 28;
    const barW = Math.max(0, (boxW - barPad * 2) * clamp(progress, 0, 1));
    ctx.fillStyle = 'rgba(255, 248, 230, 0.16)';
    drawRoundedRectPath(ctx, x + barPad, y + boxH - 9, boxW - barPad * 2, 4, 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    drawRoundedRectPath(ctx, x + barPad, y + boxH - 9, barW, 4, 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let li = 0; li < visibleLines.length; li++) {
    const ln = visibleLines[li];
    const lw = lineWidths[li];
    let cursorX = LOGICAL_W / 2 - lw / 2;
    const rowCy = y + padY + li * lineH + lineH / 2 - 1;

    for (const item of ln) {
      const wx = cursorX + item.w / 2;
      cursorX += item.w + spaceW;

      const sp = spans[item.idx];
      const wordP = clamp((progress - sp.start) / Math.max(0.015, sp.end - sp.start), 0, 1);
      const isSpoken = item.idx < activeIdx;
      const isActive = item.idx === activeIdx && animMode !== 'static';

      if (animMode === 'reveal' && item.idx > activeIdx) {
        continue;
      }

      if (isActive) {
        // Elastic spring pop on active spoken word
        const popT = clamp(wordP * 3.6, 0, 1);
        const popScale = 1 + Math.sin(popT * Math.PI) * 0.11 + 0.04 * popT;
        const liftY = -Math.sin(popT * Math.PI) * 4;
        ctx.save();
        ctx.translate(wx, rowCy + liftY);
        ctx.scale(popScale, popScale);
        // Gold (#FBBF24) Vet Not highlight capsule behind active word
        const pillW = item.w + 22;
        const pillH = size + 16;
        ctx.fillStyle = PALETTE.gold;
        drawRoundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 13);
        ctx.fill();
        ctx.font = `${getScaledWeight(900)} ${size}px ${fontFamily}`;
        ctx.fillStyle = PALETTE.ink;
        ctx.fillText(item.word, 0, 1);
        ctx.restore();
      } else {
        ctx.save();
        ctx.font = baseFont;
        if (animMode === 'static' || isSpoken) {
          ctx.fillStyle = PALETTE.white;
        } else {
          ctx.fillStyle = 'rgba(255, 248, 230, 0.62)';
        }
        ctx.fillText(item.word, wx, rowCy + 1);
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

// ---------- ENVIRONMENTS ----------

function drawHomeRoom(ctx: CanvasRenderingContext2D, panX = 0, shadowMood = 0) {
  fillPaperBackground(ctx);

  // Subtle organic mint corner blob (#A7F3D0) in top-right (signature Vet Not frame accent)
  ctx.save();
  ctx.fillStyle = PALETTE.mintSoft;
  ctx.beginPath();
  ctx.moveTo(780, 0);
  ctx.bezierCurveTo(790, 95, 920, 65, 980, 145);
  ctx.bezierCurveTo(1020, 195, 1055, 200, 1080, 210);
  ctx.lineTo(1080, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(panX, 0);

  // Delicate floating mint paw prints on the cream wall
  drawPawIcon(ctx, 455, 585, 28, PALETTE.teal, -0.22, 0.22);
  drawPawIcon(ctx, 540, 495, 30, PALETTE.teal, 0.16, 0.22);
  drawPawIcon(ctx, 1010, 315, 30, PALETTE.teal, 0.24, 0.24);

  // Warm peach-sand wooden floor
  ctx.fillStyle = PALETTE.creamWarm;
  ctx.fillRect(-300, 1140, LOGICAL_W + 600, 780);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-300, 1140);
  ctx.lineTo(LOGICAL_W + 300, 1140);
  ctx.stroke();

  // Soft horizontal wood floor lines
  ctx.strokeStyle = PALETTE.woodLine;
  ctx.lineWidth = 3;
  for (let fy = 1215; fy < 1920; fy += 72) {
    ctx.beginPath();
    ctx.moveTo(-300, fy);
    ctx.lineTo(LOGICAL_W + 300, fy);
    ctx.stroke();
  }

  // Illustrated sky window with cloud & soft green bushes
  ctx.save();
  drawRoundedRectPath(ctx, 56, 330, 272, 345, 14);
  ctx.clip();
  ctx.fillStyle = PALETTE.skyLight;
  ctx.fillRect(56, 330, 272, 345);
  // Soft white cloud
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(145, 425, 48, 22, 0, 0, Math.PI * 2);
  ctx.ellipse(175, 412, 34, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(120, 430, 28, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Soft green outdoor bushes
  ctx.fillStyle = PALETTE.leafLight;
  ctx.beginPath();
  ctx.arc(98, 665, 62, 0, Math.PI * 2);
  ctx.arc(170, 680, 56, 0, Math.PI * 2);
  ctx.arc(285, 650, 72, 0, Math.PI * 2);
  ctx.arc(232, 668, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Window frame mullions in deep teal-ink (#0B2F3A)
  drawRoundedRectPath(ctx, 56, 330, 272, 345, 14);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(192, 330);
  ctx.lineTo(192, 675);
  ctx.moveTo(56, 502);
  ctx.lineTo(328, 502);
  ctx.stroke();

  // Potted indoor leafy plant on the left
  ctx.save();
  ctx.translate(106, 1085);
  const leaves = [
    { a: -0.78, len: 88, w: 26, c: PALETTE.leafLight },
    { a: -0.35, len: 112, w: 28, c: PALETTE.leafDark },
    { a: 0.05, len: 132, w: 30, c: PALETTE.leafLight },
    { a: 0.48, len: 108, w: 26, c: PALETTE.leafDark },
    { a: 0.85, len: 84, w: 24, c: PALETTE.leafLight },
  ];
  for (const lf of leaves) {
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(lf.a);
    ctx.fillStyle = lf.c;
    ctx.beginPath();
    ctx.ellipse(0, -lf.len * 0.56, lf.w, lf.len * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // White ceramic pot
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.moveTo(-48, -18);
  ctx.lineTo(48, -18);
  ctx.lineTo(36, 72);
  ctx.quadraticCurveTo(0, 82, -36, 72);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.restore();

  // Framed stylized bladder wall illustration on right (matching reference visual)
  drawInkCard(ctx, 712, 352, 232, 238, 18, PALETTE.white, 5, 0);
  ctx.save();
  ctx.translate(828, 466);
  // Ureters
  ctx.strokeStyle = PALETTE.bladderRim;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-58, -56);
  ctx.quadraticCurveTo(-52, -18, -32, -8);
  ctx.moveTo(58, -56);
  ctx.quadraticCurveTo(52, -18, 32, -8);
  ctx.stroke();
  // Bladder body
  ctx.fillStyle = PALETTE.bladderFill;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.bezierCurveTo(56, -36, 62, 26, 12, 46);
  ctx.lineTo(10, 68);
  ctx.quadraticCurveTo(0, 74, -10, 68);
  ctx.lineTo(-12, 46);
  ctx.bezierCurveTo(-62, 26, -56, -36, 0, -36);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.bladderRim;
  ctx.stroke();
  // Subtle red tension ticks around lower bladder
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-48, 56);
  ctx.lineTo(-68, 66);
  ctx.moveTo(-36, 68);
  ctx.lineTo(-50, 84);
  ctx.moveTo(48, 56);
  ctx.lineTo(68, 66);
  ctx.moveTo(36, 68);
  ctx.lineTo(50, 84);
  ctx.stroke();
  ctx.restore();

  // Soft muted teal oval rug (frameless so no harsh black stroke clashes with text!)
  ctx.fillStyle = PALETTE.rugTeal;
  ctx.beginPath();
  ctx.ellipse(535, 1300, 445, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  if (shadowMood > 0) {
    ctx.fillStyle = `rgba(11,47,58,${0.18 * shadowMood})`;
    ctx.fillRect(-300, 0, LOGICAL_W + 600, LOGICAL_H);
  }
  ctx.restore();
}

function drawClinicRoom(ctx: CanvasRenderingContext2D, panX = 0) {
  fillPaperBackground(ctx, 'rgba(147,197,253,0.10)');

  // Subtle mint top-right corner accent
  ctx.save();
  ctx.fillStyle = PALETTE.mintSoft;
  ctx.beginPath();
  ctx.moveTo(790, 0);
  ctx.bezierCurveTo(810, 90, 940, 75, 1080, 195);
  ctx.lineTo(1080, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(panX, 0);

  // Clinic lower tile wall
  ctx.fillStyle = '#E6F4F1';
  ctx.fillRect(-200, 1040, LOGICAL_W + 400, 880);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-200, 1040);
  ctx.lineTo(LOGICAL_W + 200, 1040);
  ctx.stroke();

  // Tile lines
  ctx.strokeStyle = 'rgba(11,47,58,0.10)';
  ctx.lineWidth = 2.5;
  for (let tx = -120; tx < LOGICAL_W + 200; tx += 120) {
    ctx.beginPath();
    ctx.moveTo(tx, 1040);
    ctx.lineTo(tx, 1450);
    ctx.stroke();
  }

  // Clinic wall poster (simple urinary/feline badge)
  drawInkCard(ctx, 110, 350, 240, 300, 16, PALETTE.white, 4.5, 0);
  ctx.fillStyle = PALETTE.teal;
  drawRoundedRectPath(ctx, 130, 370, 200, 50, 8);
  ctx.fill();
  drawFittedText(ctx, 'VETERİNER KLİNİĞİ', 230, 396, 184, 800, 19, PALETTE.white);
  // Teal cross
  ctx.fillStyle = PALETTE.tealBright;
  ctx.fillRect(214, 470, 32, 96);
  ctx.fillRect(182, 502, 96, 32);

  // Exam table
  drawInkCard(ctx, 430, 1080, 520, 46, 12, PALETTE.white, 5, 0);
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(500, 1126, 40, 240);
  ctx.fillRect(840, 1126, 40, 240);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(500, 1126, 40, 240);
  ctx.strokeRect(840, 1126, 40, 240);

  ctx.restore();
}

// ---------- PROPS ----------

function drawLitterBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  clumpCount = 0,
  sandDisturb = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Soft ground shadow under tray
  ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 74, 178, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Teal litter box tray body (#159A8C with #0F766E bottom shade)
  ctx.fillStyle = PALETTE.tealBright;
  ctx.beginPath();
  ctx.moveTo(-185, -36);
  ctx.lineTo(185, -36);
  ctx.lineTo(160, 62);
  ctx.quadraticCurveTo(155, 76, 136, 76);
  ctx.lineTo(-136, 76);
  ctx.quadraticCurveTo(-155, 76, -160, 62);
  ctx.closePath();
  ctx.fill();

  // Subtle darker teal shading at bottom edge
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(-162, 52);
  ctx.lineTo(162, 52);
  ctx.lineTo(156, 68);
  ctx.quadraticCurveTo(150, 76, 136, 76);
  ctx.lineTo(-136, 76);
  ctx.quadraticCurveTo(-150, 76, -156, 68);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.moveTo(-185, -36);
  ctx.lineTo(185, -36);
  ctx.lineTo(160, 62);
  ctx.quadraticCurveTo(155, 76, 136, 76);
  ctx.lineTo(-136, 76);
  ctx.quadraticCurveTo(-155, 76, -160, 62);
  ctx.closePath();
  ctx.stroke();

  // Rounded sky-blue outer rim (#93C5FD matching Vet Not reference!)
  ctx.fillStyle = PALETTE.sky;
  ctx.beginPath();
  ctx.ellipse(0, -38, 198, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Clean dry warm litter sand inside rim
  ctx.fillStyle = '#F5E4C3';
  ctx.beginPath();
  ctx.ellipse(0, -40, 174, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Litter grain dots
  const rand = mulberry32(991);
  ctx.fillStyle = 'rgba(100, 116, 139, 0.35)';
  for (let i = 0; i < 48; i++) {
    const gx = (rand() - 0.5) * 290;
    const gy = -56 + rand() * 32;
    ctx.beginPath();
    ctx.arc(gx, gy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flying sand particles if digging
  if (sandDisturb > 0.02) {
    ctx.fillStyle = '#E2C99A';
    for (let i = 0; i < 8; i++) {
      const phase = (sandDisturb * 2 + i * 0.21) % 1;
      const sx = -95 - phase * 65 + (i % 3) * 14;
      const sy = -55 - Math.sin(phase * Math.PI) * 52;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Clean compact label only when explicitly needed without interfering with floor/rug lines
  if (clumpCount === 0) {
    drawCalloutBadge(ctx, 'Islak Topak:', 0, 20, 260, {
      baseSizePx: 19,
      bg: 'rgba(255, 248, 230, 0.95)',
      fg: PALETTE.ink,
      padX: 16,
      padY: 7,
      radius: 12,
      shadow: 0,
      highlightTail: '0',
      highlightColor: PALETTE.red,
    });
  }

  ctx.restore();
}

function drawScoop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  siftPhase: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Handle
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(110, -70);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.green;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Scoop head
  ctx.fillStyle = PALETTE.white;
  drawRoundedRectPath(ctx, -68, -22, 74, 48, 12);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Slots
  for (let sx = -52; sx <= -10; sx += 14) {
    ctx.beginPath();
    ctx.moveTo(sx, -12);
    ctx.lineTo(sx, 14);
    ctx.stroke();
  }

  // Dry sand falling through slots (proving NO wet clump!)
  if (siftPhase > 0.05) {
    ctx.fillStyle = '#D9C38C';
    for (let i = 0; i < 10; i++) {
      const p = (siftPhase * 1.8 + i * 0.17) % 1;
      const dx = -56 + (i % 4) * 14;
      const dy = 26 + p * 78;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawCarrier(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  doorOpen = 0,
  showCatInside = true
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Carrier body (cream + sky blue top, ink outline)
  drawInkCard(ctx, -165, -135, 330, 210, 28, PALETTE.sky, 5, 6);
  ctx.fillStyle = PALETTE.creamWarm;
  drawRoundedRectPath(ctx, -165, -35, 330, 110, 22);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Top handle
  ctx.beginPath();
  ctx.moveTo(-48, -135);
  ctx.lineTo(-38, -168);
  ctx.lineTo(38, -168);
  ctx.lineTo(48, -135);
  ctx.lineWidth = 8;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Interior opening
  ctx.fillStyle = '#1E293B';
  drawRoundedRectPath(ctx, -110, -95, 220, 145, 18);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Soft towel inside
  ctx.fillStyle = PALETTE.gold;
  drawRoundedRectPath(ctx, -100, 16, 200, 32, 12);
  ctx.fill();

  if (showCatInside) {
    // Calm ginger cat peeking safely from carrier
    ctx.save();
    ctx.translate(0, -10);
    // Cat body curled
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-6, 18, 56, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    // Cat head
    drawCatHead(ctx, 26, -12, 0.72, 0, 0.15, false);
    ctx.restore();
  }

  // Mesh door (hinged on left)
  const doorScaleX = Math.max(0.12, 1 - doorOpen * 0.88);
  ctx.save();
  ctx.translate(-110, -95);
  ctx.scale(doorScaleX, 1);
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 4;
  for (let gx = 32; gx < 200; gx += 34) {
    ctx.beginPath();
    ctx.moveTo(gx, 8);
    ctx.lineTo(gx, 138);
    ctx.stroke();
  }
  for (let gy = 36; gy < 130; gy += 34) {
    ctx.beginPath();
    ctx.moveTo(8, gy);
    ctx.lineTo(212, gy);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 220, 145);
  ctx.restore();

  ctx.restore();
}

// ---------- ANATOMICALLY FAITHFUL 2D CAT ----------

function drawCatHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  scale = 1,
  earDrop = 0, // 0 = alert, 1 = rotated outward (pain/FGS)
  eyeSquint = 0, // 0 = open, 1 = squinted (FGS)
  vocalization = false,
  waveTime = 0
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(scale, scale);

  // Left & Right Ears (triangular feline anatomy)
  const earAngle = earDrop * 0.42;
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(dir * 26, -26);
    ctx.rotate(dir * earAngle);
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.moveTo(-14, 6);
    ctx.lineTo(dir * 4, -36);
    ctx.lineTo(16, 4);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Inner ear
    ctx.fillStyle = '#F7C9B6';
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(dir * 2, -22);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Head shape (feline cheeked oval)
  ctx.fillStyle = PALETTE.amberCat;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 37, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Forehead tabby stripes
  ctx.strokeStyle = PALETTE.amberDeep;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  for (const sx of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(sx, -28);
    ctx.lineTo(sx * 0.7, -15);
    ctx.stroke();
  }

  // Cream muzzle pads
  ctx.fillStyle = PALETTE.cream;
  ctx.beginPath();
  ctx.ellipse(-9, 13, 12, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(9, 13, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (Feline Grimace Scale: open vs orbital tightening)
  for (const dir of [-1, 1]) {
    const ex = dir * 16;
    const ey = -4;
    if (eyeSquint > 0.65) {
      // Crisp '> <' strained feline eyes matching reference sheet
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (dir < 0) {
        ctx.moveTo(ex - 7, ey - 5);
        ctx.lineTo(ex + 5, ey);
        ctx.lineTo(ex - 7, ey + 5);
      } else {
        ctx.moveTo(ex + 7, ey - 5);
        ctx.lineTo(ex - 5, ey);
        ctx.lineTo(ex + 7, ey + 5);
      }
      ctx.stroke();
    } else if (eyeSquint > 0.45) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex - 8, ey + 2);
      ctx.quadraticCurveTo(ex, ey - 3, ex + 8, ey + 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.lime;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 7.5, 7.5 * (1 - eyeSquint * 0.55), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
      // Vertical feline pupil
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 2.3, 5.2 * (1 - eyeSquint * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Nose triangle
  ctx.fillStyle = '#E58B8B';
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.lineTo(6, 5);
  ctx.lineTo(0, 12);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Mouth (no speech lip-sync! small distress open arc only during feline vocalization cue)
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  if (vocalization) {
    ctx.fillStyle = '#B84A52';
    ctx.beginPath();
    ctx.ellipse(0, 20, 7, 6 + Math.sin(waveTime * 12) * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, 16);
    ctx.moveTo(-7, 18);
    ctx.quadraticCurveTo(0, 21, 7, 18);
    ctx.stroke();
  }

  // Whiskers (tension straightens them slightly during pain)
  const wBend = earDrop > 0.5 ? 2 : 8;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  for (const dir of [-1, 1]) {
    for (let wi = -1; wi <= 1; wi++) {
      ctx.beginPath();
      ctx.moveTo(dir * 20, 12 + wi * 4);
      ctx.quadraticCurveTo(dir * 38, 10 + wi * 6, dir * 56, 12 + wi * 8 + wBend);
      ctx.stroke();
    }
  }

  // Stylised ink acoustic arcs when vocalizing (not human speech!)
  if (vocalization) {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 3.5;
    for (let r = 0; r < 3; r++) {
      const pulse = (waveTime * 2.4 + r * 0.33) % 1;
      ctx.globalAlpha = 1 - pulse;
      ctx.beginPath();
      ctx.arc(46, 10, 16 + pulse * 36, -0.55, 0.55);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

type CatPose =
  | 'straining'
  | 'sitting_uneasy'
  | 'walking'
  | 'hiding'
  | 'grooming_genital'
  | 'on_exam_table';

function drawCat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pose: CatPose,
  time: number,
  scale = 1,
  flipX = false,
  vocalization = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flipX ? -scale : scale, scale);

  const breath = Math.sin(time * 4.5);

  if (pose === 'straining') {
    const strainPulse = 0.5 + 0.5 * Math.sin(time * 5.2);
    // Tail rigid & curled low
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-62, -18);
    ctx.bezierCurveTo(-110, -24, -125, 10 + strainPulse * 8, -96, 18);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amberCat;
    ctx.lineWidth = 10;
    ctx.stroke();

    // Crouched, arched feline torso
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-6, -26 - strainPulse * 4, 68, 36 + strainPulse * 2, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Back stripes
    ctx.strokeStyle = PALETTE.amberDeep;
    ctx.lineWidth = 4;
    for (const sx of [-28, -10, 8]) {
      ctx.beginPath();
      ctx.moveTo(sx, -56);
      ctx.lineTo(sx - 5, -32);
      ctx.stroke();
    }

    // Hind crouched leg + forelegs
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-42, 4, 26, 16, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Front paws planted forward
    for (const px of [34, 52]) {
      ctx.fillStyle = PALETTE.cream;
      drawRoundedRectPath(ctx, px - 10, -14, 18, 36, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Subtle red (#EF4444) strain/discomfort ticks above arched back
    drawAccentRays(ctx, -30, -78 - strainPulse * 4, -2.2, PALETTE.red, 16);

    drawCatHead(ctx, 56, -54 + strainPulse * 4, 0.92, 0.85, 0.78, vocalization, time);
  } else if (pose === 'sitting_uneasy') {
    const tailSwish = Math.sin(time * 3.8) * 18;
    // Tail swishing
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 8);
    ctx.bezierCurveTo(-85, 16, -105, -20 + tailSwish, -88, -46 + tailSwish);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amberCat;
    ctx.lineWidth = 9;
    ctx.stroke();

    // Upright seated cat body
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-4, -22, 42, 50, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Cream chest
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.ellipse(16, -24, 18, 32, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Front legs
    for (const lx of [8, 26]) {
      ctx.fillStyle = PALETTE.amberCat;
      drawRoundedRectPath(ctx, lx - 8, -14, 15, 44, 7);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    }

    drawCatHead(ctx, 18, -82 + breath * 1.5, 0.92, 0.45, 0.35, vocalization, time);
  } else if (pose === 'walking') {
    const gait = Math.sin(time * 7);
    // Tail raised in natural curve
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-64, -38);
    ctx.bezierCurveTo(-105, -52, -112, -98, -86, -116);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amberCat;
    ctx.lineWidth = 9;
    ctx.stroke();

    // Back legs
    for (let i = 0; i < 2; i++) {
      const off = (i === 0 ? gait : -gait) * 14;
      ctx.fillStyle = PALETTE.amberCat;
      drawRoundedRectPath(ctx, -56 + off, -20, 16, 48, 7);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    }

    // Torso
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(0, -36 + Math.abs(gait) * 3, 68, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Front legs
    for (let i = 0; i < 2; i++) {
      const off = (i === 0 ? -gait : gait) * 14;
      ctx.fillStyle = PALETTE.amberCat;
      drawRoundedRectPath(ctx, 36 + off, -20, 16, 48, 7);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    }

    drawCatHead(ctx, 68, -62 + Math.abs(gait) * 3, 0.9, 0.2, 0.1, false, time);
  } else if (pose === 'grooming_genital') {
    const lickBob = Math.sin(time * 9.5) * 6;
    // Classic feline grooming pose: seated with one hind leg raised upward!
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-6, -14, 48, 42, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Raised hind leg angled upward
    ctx.save();
    ctx.translate(-34, -18);
    ctx.rotate(-0.62);
    ctx.fillStyle = PALETTE.amberCat;
    drawRoundedRectPath(ctx, -12, -74, 24, 78, 12);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(0, -76, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Support front paw on floor
    ctx.fillStyle = PALETTE.cream;
    drawRoundedRectPath(ctx, 28, -10, 18, 40, 8);
    ctx.fill();
    ctx.stroke();

    // Head bent downward toward rear
    drawCatHead(ctx, -2, -46 + lickBob, 0.88, 0.5, 0.72, false, time);
  } else if (pose === 'hiding') {
    // Curled low, ears flattened, tucked tail
    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(0, -10, 62, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    // Tucked tail around body
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-54, 4);
    ctx.quadraticCurveTo(-18, 24, 28, 14);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amberCat;
    ctx.lineWidth = 8;
    ctx.stroke();

    drawCatHead(ctx, 42, -20 + breath * 1.2, 0.88, 0.92, 0.72, false, time);
  } else {
    // on_exam_table — calm seated cat
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, 10);
    ctx.quadraticCurveTo(-76, 8, -70, -22);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.amberCat;
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.fillStyle = PALETTE.amberCat;
    ctx.beginPath();
    ctx.ellipse(-4, -24, 40, 48, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.ellipse(14, -26, 16, 30, 0.08, 0, Math.PI * 2);
    ctx.fill();

    for (const lx of [8, 25]) {
      ctx.fillStyle = PALETTE.amberCat;
      drawRoundedRectPath(ctx, lx - 7, -14, 14, 42, 7);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = PALETTE.ink;
      ctx.stroke();
    }

    drawCatHead(ctx, 14, -84 + breath * 1.5, 0.92, 0.15, 0.05, false, time);
  }

  ctx.restore();
}

// ---------- ROUND-HEADED 2D HUMAN CHARACTERS (NO SPEECH / NO LIP-SYNC) ----------

function drawOwnerCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  mood: 'curious' | 'worried' | 'holding_scoop' | 'carrying' = 'curious',
  time = 0,
  flipX = false
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX ? -scale : scale, scale);

  const bob = Math.sin(time * 3.5) * 3;

  // Trousers (#17243A)
  ctx.fillStyle = PALETTE.navy;
  drawRoundedRectPath(ctx, -34, -120, 28, 120, 12);
  ctx.fill();
  drawRoundedRectPath(ctx, 6, -120, 28, 120, 12);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(-34, -120, 28, 120);
  ctx.strokeRect(6, -120, 28, 120);

  // Crisp white sneakers with #0B2F3A outline
  ctx.fillStyle = PALETTE.white;
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.ellipse(-20, 4, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(24, 4, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Vet Not signature teal sweater torso (#159A8C) with tiny white paw emblem
  drawInkCard(ctx, -48, -250 + bob, 96, 138, 28, PALETTE.tealBright, 5, 0);
  drawPawIcon(ctx, -12, -206 + bob, 14, PALETTE.white, 0.08, 0.95);

  // Round head
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath();
  ctx.arc(0, -304 + bob, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Warm dark brown hair cap
  ctx.fillStyle = PALETTE.hair;
  ctx.beginPath();
  ctx.arc(0, -314 + bob, 52, Math.PI * 0.98, Math.PI * 2.05);
  ctx.quadraticCurveTo(22, -316 + bob, -14, -326 + bob);
  ctx.quadraticCurveTo(-38, -320 + bob, -50, -300 + bob);
  ctx.fill();

  // Expressive eyes & brows (NO mouth lip movement!)
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(14, -302 + bob, 4.5, 0, Math.PI * 2);
  ctx.arc(34, -302 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (mood === 'worried' || mood === 'curious') {
    ctx.moveTo(6, -318 + bob);
    ctx.lineTo(20, -313 + bob);
    ctx.moveTo(28, -313 + bob);
    ctx.lineTo(42, -318 + bob);
  } else {
    ctx.moveTo(6, -316 + bob);
    ctx.lineTo(22, -318 + bob);
    ctx.moveTo(28, -318 + bob);
    ctx.lineTo(42, -314 + bob);
  }
  ctx.stroke();

  // Static gentle worried/neutral line (never talks)
  ctx.beginPath();
  ctx.moveTo(16, -281 + bob);
  ctx.quadraticCurveTo(24, mood === 'worried' || mood === 'curious' ? -286 + bob : -280 + bob, 32, -281 + bob);
  ctx.stroke();

  // Arm gesture in matching teal sweater
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'curious') {
    ctx.moveTo(24, -220 + bob);
    ctx.lineTo(54, -264 + bob);
    ctx.lineTo(34, -294 + bob);
  } else if (mood === 'carrying') {
    ctx.moveTo(28, -220 + bob);
    ctx.lineTo(74, -172 + bob);
  } else {
    ctx.moveTo(28, -220 + bob);
    ctx.lineTo(78, -162 + bob);
  }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.tealBright;
  ctx.lineWidth = 10;
  ctx.stroke();

  // Floating teal '?' thought bubble when curious (un-flipped so '?' is never backwards)
  if (mood === 'curious') {
    ctx.save();
    ctx.translate(-74, -342 + bob);
    if (flipX) ctx.scale(-1, 1);
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, 22);
    ctx.lineTo(-26, 34);
    ctx.lineTo(-2, 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.font = `900 36px ${getFontFamily()}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawVetCharacter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  time = 0,
  armPose: 'welcome' | 'examine' | 'point_board' = 'welcome'
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const bob = Math.sin(time * 2.8) * 2.5;

  // Navy clinical trousers
  ctx.fillStyle = PALETTE.navy;
  drawRoundedRectPath(ctx, -32, -120, 26, 120, 10);
  ctx.fill();
  drawRoundedRectPath(ctx, 6, -120, 26, 120, 10);
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.strokeRect(-32, -120, 26, 120);
  ctx.strokeRect(6, -120, 26, 120);

  // White coat
  drawInkCard(ctx, -50, -252 + bob, 100, 148, 22, PALETTE.white, 5, 0);
  // Navy scrub V-neck inside coat
  ctx.fillStyle = PALETTE.navy;
  ctx.beginPath();
  ctx.moveTo(-16, -252 + bob);
  ctx.lineTo(16, -252 + bob);
  ctx.lineTo(0, -206 + bob);
  ctx.closePath();
  ctx.fill();

  // Stethoscope
  ctx.strokeStyle = PALETTE.sky;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -252 + bob);
  ctx.quadraticCurveTo(-24, -192 + bob, 0, -182 + bob);
  ctx.quadraticCurveTo(24, -192 + bob, 22, -252 + bob);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(0, -172 + bob, 9, 0, Math.PI * 2);
  ctx.fill();

  // Round head + bun hair + round glasses
  ctx.fillStyle = '#F7D7B8';
  ctx.beginPath();
  ctx.arc(0, -306 + bob, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Hair + bun
  ctx.fillStyle = '#3B2F2F';
  ctx.beginPath();
  ctx.arc(44, -334 + bob, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -314 + bob, 50, Math.PI * 0.9, Math.PI * 2.08);
  ctx.fill();

  // Glasses
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-28, -304 + bob, 12, 0, Math.PI * 2);
  ctx.moveTo(-16, -304 + bob);
  ctx.lineTo(-8, -304 + bob);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, -304 + bob, 12, 0, Math.PI * 2);
  ctx.stroke();

  // Eyes & calm smile
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-28, -304 + bob, 3.5, 0, Math.PI * 2);
  ctx.arc(2, -304 + bob, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-22, -284 + bob);
  ctx.quadraticCurveTo(-14, -279 + bob, -6, -284 + bob);
  ctx.stroke();

  // Arm
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 17;
  ctx.beginPath();
  if (armPose === 'examine') {
    ctx.moveTo(-30, -220 + bob);
    ctx.lineTo(-96, -184 + bob);
  } else if (armPose === 'point_board') {
    ctx.moveTo(-30, -220 + bob);
    ctx.lineTo(-105, -245 + bob);
  } else {
    ctx.moveTo(-30, -220 + bob);
    ctx.lineTo(-84, -196 + bob);
  }
  ctx.stroke();
  ctx.strokeStyle = PALETTE.white;
  ctx.lineWidth = 9;
  ctx.stroke();

  ctx.restore();
}

// ---------- ANATOMICAL URINARY DIAGRAM (CLEAN, NON-GRAPHIC, SCIENTIFIC) ----------

function drawFelineUrinaryDiagram(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  options: {
    bladderFill: number; // 0.25 .. 1.0
    plugProgress: number; // 0 .. 1
    showBackPressure: boolean;
    time: number;
  }
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const { bladderFill, plugProgress, showBackPressure, time } = options;

  // Soft silhouette outline of male cat hindquarters/pelvis
  ctx.fillStyle = 'rgba(242,193,78,0.14)';
  ctx.strokeStyle = 'rgba(24,22,27,0.32)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -10, 290, 220, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Kidneys (left/right stylized beans at top)
  for (const kx of [-125, -45]) {
    ctx.fillStyle = showBackPressure ? '#E06D6D' : '#D98E73';
    ctx.beginPath();
    ctx.ellipse(kx, -145, 36, 24, kx < -80 ? 0.35 : -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
  }

  // Ureters down to bladder
  ctx.strokeStyle = showBackPressure ? PALETTE.red : PALETTE.sky;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-115, -124);
  ctx.quadraticCurveTo(-90, -70, -45, -24);
  ctx.moveTo(-45, -122);
  ctx.quadraticCurveTo(-30, -70, -18, -28);
  ctx.stroke();

  // Back-pressure animated arrows toward kidneys
  if (showBackPressure) {
    const arrowP = (time * 1.3) % 1;
    const ay = lerp(-40, -118, arrowP);
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath();
    ctx.moveTo(-98, ay - 14);
    ctx.lineTo(-110, ay + 6);
    ctx.lineTo(-86, ay + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Bladder (expands & shifts tint under tension)
  const bRx = lerp(52, 108, bladderFill);
  const bRy = lerp(42, 86, bladderFill);
  const pulse = bladderFill > 0.7 ? Math.sin(time * 9) * 3 : 0;
  const bladderColor =
    bladderFill > 0.78 ? '#E8736D' : bladderFill > 0.55 ? PALETTE.gold : PALETTE.sky;

  ctx.fillStyle = bladderColor;
  ctx.beginPath();
  ctx.ellipse(-20, 12, bRx + pulse, bRy + pulse, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Tension radial lines around distended bladder
  if (bladderFill > 0.65) {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 4;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + 0.2;
      const r1 = bRx + 14;
      const r2 = bRx + 30 + Math.sin(time * 8 + a) * 5;
      ctx.beginPath();
      ctx.moveTo(-20 + Math.cos(ang) * r1, 12 + Math.sin(ang) * (r1 * 0.8));
      ctx.lineTo(-20 + Math.cos(ang) * r2, 12 + Math.sin(ang) * (r2 * 0.8));
      ctx.stroke();
    }
  }

  // Urethra (wide near bladder, anatomically narrowing distally!)
  ctx.fillStyle = PALETTE.sky;
  ctx.beginPath();
  ctx.moveTo(bRx * 0.68, 2);
  ctx.quadraticCurveTo(135, 6, 225, 22);
  ctx.lineTo(225, 34); // Narrow male distal urethra!
  ctx.quadraticCurveTo(135, 26, bRx * 0.62, 34);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Clean readable organ labels with crisp callout badges
  drawFittedText(ctx, 'MESANE', -20, 12, Math.max(76, bRx * 1.45), 800, 21, PALETTE.ink);

  // Pointer tick + badge for narrow urethra
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(155, -18);
  ctx.lineTo(155, 6);
  ctx.stroke();
  drawCalloutBadge(ctx, 'DAR İDRAR KANALI', 155, -42, 235, {
    baseSizePx: 18,
    bg: PALETTE.white,
    fg: PALETTE.navy,
    padX: 14,
    padY: 7,
    radius: 10,
    shadow: 3,
  });

  // Flowing urine droplets before blockage vs crystal/mucus plug at narrow end
  const plugX = lerp(95, 198, easeOutCubic(plugProgress));
  if (plugProgress < 0.75) {
    for (let d = 0; d < 4; d++) {
      const dp = (time * 1.4 + d * 0.25) % 1;
      const dx = lerp(75, plugX - 18, dp);
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(dx, 22, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crystal & mucus plug cluster
  const rand = mulberry32(4421);
  for (let i = 0; i < 9; i++) {
    const ox = (rand() - 0.5) * 28;
    const oy = (rand() - 0.5) * 14;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.gold : PALETTE.red;
    ctx.beginPath();
    ctx.moveTo(plugX + ox, 25 + oy - 7);
    ctx.lineTo(plugX + ox + 7, 25 + oy);
    ctx.lineTo(plugX + ox, 25 + oy + 7);
    ctx.lineTo(plugX + ox - 7, 25 + oy);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
  }

  if (plugProgress > 0.7) {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(plugX, 42);
    ctx.lineTo(175, 62);
    ctx.stroke();
    drawCalloutBadge(ctx, 'TIKAÇ / KRİSTAL', 175, 84, 220, {
      baseSizePx: 19,
      bg: '#FDF2F2',
      fg: PALETTE.red,
      borderColor: PALETTE.red,
      padX: 14,
      padY: 8,
      radius: 10,
      shadow: 3,
    });
  }

  ctx.restore();
}

// ---------- SCENE RENDERERS ----------

function renderScene1(ctx: CanvasRenderingContext2D, p: number, t: number) {
  // Ev — Kum kabında ıkınma ve hiç topak çıkmaması
  const zoom = lerp(1.0, 1.08, easeInOutCubic(p));
  ctx.save();
  ctx.translate(LOGICAL_W / 2, 1020);
  ctx.scale(zoom, zoom);
  ctx.translate(-LOGICAL_W / 2, -1020);

  drawHomeRoom(ctx);

  // Litter box in center-left
  const digging = p < 0.5 ? Math.sin(p * Math.PI * 4) * 0.5 + 0.5 : 0;
  drawLitterBox(ctx, 470, 1265, 1.08, 0, digging);

  // Cat inside litter box straining (first 55%), then stepping out looking uneasy
  if (p < 0.55) {
    drawCat(ctx, 465, 1188, 'straining', t, 1.38, false, false);
  } else {
    const stepP = easeOutCubic((p - 0.55) / 0.45);
    const catX = lerp(465, 250, stepP);
    drawCat(ctx, catX, 1245, stepP < 0.7 ? 'walking' : 'sitting_uneasy', t, 1.28, true, false);
  }

  // Owner with scoop checking litter (scoop enters after p > 0.45)
  drawOwnerCharacter(ctx, 815, 1340, 1.48, p < 0.5 ? 'curious' : 'holding_scoop', t, true);
  if (p > 0.45) {
    const scoopP = easeOutCubic((p - 0.45) / 0.55);
    const sx = lerp(695, 515, clamp(scoopP * 1.4));
    const sy = lerp(1090, 1040, Math.sin(scoopP * Math.PI));
    drawScoop(ctx, sx, sy, -0.25 + Math.sin(t * 7) * 0.06, scoopP);
  }

  ctx.restore();

  drawTopHookTag(ctx, 'KUMDA IKINMA · İDRAR YOK?', PALETTE.navy, PALETTE.white, easeOutCubic(p * 3));
}

function renderScene2(ctx: CanvasRenderingContext2D, p: number, t: number) {
  const panX = lerp(0, -45, easeInOutCubic(p));
  drawHomeRoom(ctx, panX);

  drawLitterBox(ctx, 320 + panX, 1275, 0.95, 0, 0);
  drawCat(ctx, 290 + panX, 1210, 'sitting_uneasy', t, 1.25, false, false);
  drawOwnerCharacter(ctx, 780 + panX, 1340, 1.5, 'worried', t, true);

  // Thought comparison panel above owner
  const pop = easeOutCubic(clamp(p * 2.4));
  ctx.save();
  ctx.translate(540, 610);
  ctx.scale(pop, pop);

  drawInkCard(ctx, -430, -220, 860, 390, 28, PALETTE.white, 5, 8);

  // Left side: Kabızlık? (crossed out as insufficient assumption)
  ctx.fillStyle = PALETTE.creamWarm;
  drawRoundedRectPath(ctx, -395, -185, 370, 320, 20);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  drawFittedText(ctx, 'Kabızlık mı?', -210, -138, 320, 800, 34, PALETTE.ink);

  // Simple stylized question icon
  drawFittedText(ctx, '?', -210, -34, 160, 900, 96, PALETTE.slateMuted, { applyCase: false });
  drawFittedText(ctx, 'Tek ihtimal değil', -210, 72, 320, 600, 24, PALETTE.slateMuted, {
    applyCase: false,
  });

  // Red slash after p > 0.38
  if (p > 0.38) {
    const slashP = easeOutCubic((p - 0.38) / 0.25);
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-340, -140);
    ctx.lineTo(lerp(-340, -80, slashP), lerp(-140, 90, slashP));
    ctx.stroke();
  }

  // Right side: İdrar Tıkanıklığı Riski
  ctx.fillStyle = '#E8F5FE';
  drawRoundedRectPath(ctx, 25, -185, 370, 320, 20);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Water/urine drop icon with exclamation
  ctx.fillStyle = PALETTE.sky;
  ctx.beginPath();
  ctx.moveTo(210, -135);
  ctx.bezierCurveTo(265, -55, 270, 15, 210, 25);
  ctx.bezierCurveTo(150, 15, 155, -55, 210, -135);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  drawFittedText(ctx, 'İDRAR TIKANIKLIĞI?', 210, 78, 330, 800, 31, PALETTE.red);

  ctx.restore();

  drawTopHookTag(ctx, 'YALNIZCA KABIZLIK SANMAYIN', PALETTE.gold, PALETTE.ink);
}

function renderScene3(ctx: CanvasRenderingContext2D, p: number, t: number) {
  // Part A (0..0.38): Navy emergency alert card -> Whip-pan -> Part B (0.38..1): Clinic entry
  if (p < 0.38) {
    const subP = p / 0.38;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle concentric alert rings (red ONLY on focal warning card)
    const cardScale = easeOutCubic(clamp(subP * 2.4));
    ctx.save();
    ctx.translate(LOGICAL_W / 2, 880);
    ctx.scale(cardScale, cardScale);

    drawInkCard(ctx, -400, -280, 800, 560, 32, PALETTE.cream, 6, 10);

    // Focal emergency badge
    drawInkCard(ctx, -270, -220, 540, 110, 20, PALETTE.red, 5, 0);
    drawFittedText(ctx, 'ACİL DURUM', 0, -165, 480, 900, 44, PALETTE.white);

    // Clock icon moving urgently
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(0, 20, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    const handAng = -Math.PI / 2 + subP * Math.PI * 1.4;
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(Math.cos(handAng) * 76, 20 + Math.sin(handAng) * 76);
    ctx.stroke();

    drawFittedText(ctx, 'İDRAR YAPAMAMA BEKLETİLMEZ', 0, 198, 720, 800, 35, PALETTE.ink);

    ctx.restore();
  } else {
    const subP = (p - 0.38) / 0.62;
    const whipOffset = subP < 0.14 ? lerp(900, 0, easeOutCubic(subP / 0.14)) : 0;
    drawClinicRoom(ctx, whipOffset);

    // Owner hurrying calmly into clinic carrying cat in carrier
    const walkX = lerp(-80, 285, easeOutCubic(clamp(subP * 1.3)));
    drawOwnerCharacter(ctx, walkX + whipOffset, 1340, 1.45, 'carrying', t, false);
    drawCarrier(ctx, walkX + 145 + whipOffset, 1215, 0.62, 0, true);

    // Vet waiting calmly by exam table
    drawVetCharacter(ctx, 795 + whipOffset, 1340, 1.48, t, 'welcome');

    drawTopHookTag(ctx, 'GECİKMEDEN VETERİNER KLİNİĞİNE', PALETTE.red, PALETTE.white);
  }
}

function renderScene4(ctx: CanvasRenderingContext2D, p: number, t: number) {
  drawClinicRoom(ctx, -40);

  // Vet character subtly positioned on right edge pointing toward board
  drawVetCharacter(ctx, 900, 1365, 1.3, t, 'point_board');

  // Large crisp educational anatomy board centered
  const boardZoom = lerp(0.95, 1.03, easeOutCubic(p));
  ctx.save();
  ctx.translate(510, 810);
  ctx.scale(boardZoom, boardZoom);
  drawInkCard(ctx, -430, -410, 860, 770, 28, PALETTE.cream, 5, 10);

  drawFittedText(ctx, 'ERKEK KEDİ İDRAR YOLU ŞEMASI', 0, -352, 780, 800, 34, PALETTE.navy);

  drawFelineUrinaryDiagram(ctx, 0, -25, 1.15, {
    bladderFill: lerp(0.28, 0.56, easeInOutCubic(p)),
    plugProgress: clamp((p - 0.35) / 0.55),
    showBackPressure: false,
    time: t,
  });

  // Caption box inside board
  ctx.fillStyle = PALETTE.white;
  drawRoundedRectPath(ctx, -370, 225, 740, 96, 16);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  drawCenteredWrappedText(
    ctx,
    p < 0.55
      ? 'Erkek kedilerde üretra uca doğru belirgin biçimde daralır.'
      : 'Mukus tıkacı veya kristaller bu dar geçidi tıkayabilir.',
    0,
    244,
    690,
    34,
    PALETTE.ink,
    makeFont(700, 27)
  );
  ctx.restore();

  drawTopHookTag(ctx, 'DAR KANAL · TIKAÇ VE KRİSTALLER', PALETTE.navy, PALETTE.white);
}

function renderScene5(ctx: CanvasRenderingContext2D, p: number, t: number) {
  fillPaperBackground(ctx);

  // Close-up of anatomical diagram showing bladder distension
  drawInkCard(ctx, 70, 310, 940, 990, 32, PALETTE.white, 5, 10);

  drawFittedText(ctx, 'İDRAR ÇIKAMADIĞINDA MESANE', 540, 376, 860, 800, 36, PALETTE.navy);

  const fillAmount = lerp(0.56, 0.98, easeOutCubic(p));
  drawFelineUrinaryDiagram(ctx, 515, 770, 1.32, {
    bladderFill: fillAmount,
    plugProgress: 1.0,
    showBackPressure: p > 0.5,
    time: t,
  });

  // Tension progress meter at bottom of card
  const barW = 740;
  const barX = 170;
  const barY = 1170;
  ctx.fillStyle = PALETTE.creamWarm;
  drawRoundedRectPath(ctx, barX, barY, barW, 44, 14);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  ctx.fillStyle = fillAmount > 0.8 ? PALETTE.red : PALETTE.gold;
  drawRoundedRectPath(ctx, barX + 4, barY + 4, (barW - 8) * fillAmount, 36, 10);
  ctx.fill();

  drawFittedText(ctx, 'MESANE İÇ BASINCI ARTIYOR', 540, 1138, 760, 800, 26, PALETTE.ink);

  drawTopHookTag(ctx, 'MESANE HIZLA GERGİNLEŞİR', PALETTE.red, PALETTE.white);
}

function renderScene6(ctx: CanvasRenderingContext2D, p: number, t: number) {
  fillPaperBackground(ctx, 'rgba(23,36,58,0.05)');

  // Top card: Kidney & Heart Systemic Effect
  drawInkCard(ctx, 75, 290, 930, 560, 28, PALETTE.white, 5, 8);
  drawFittedText(
    ctx,
    'METABOLİK ATIKLAR & ELEKTROLİT DENGESİZLİĞİ',
    540,
    348,
    850,
    800,
    32,
    PALETTE.navy
  );

  // Kidney icon (left)
  drawInkCard(ctx, 135, 420, 360, 360, 22, PALETTE.creamWarm, 4, 0);
  ctx.fillStyle = '#D96B6B';
  ctx.beginPath();
  ctx.ellipse(315, 565, 68, 46, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  // Floating toxin specks around kidney
  const rand = mulberry32(606);
  for (let i = 0; i < 12; i++) {
    const a = rand() * Math.PI * 2 + t * 1.4;
    const dist = 52 + rand() * 48;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.navy : PALETTE.red;
    ctx.beginPath();
    ctx.arc(315 + Math.cos(a) * dist, 565 + Math.sin(a) * dist, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFittedText(ctx, 'BÖBREK YÜKÜ', 315, 718, 320, 800, 28, PALETTE.ink);

  // Heart / ECG icon (right)
  drawInkCard(ctx, 585, 420, 360, 360, 22, '#FDF2F2', 4, 0);
  // Stylized heart
  const beat = 1 + Math.abs(Math.sin(t * 5.5)) * 0.08;
  ctx.save();
  ctx.translate(765, 550);
  ctx.scale(beat, beat);
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.bezierCurveTo(-64, 0, -64, -52, -26, -52);
  ctx.bezierCurveTo(-6, -52, 0, -28, 0, -28);
  ctx.bezierCurveTo(0, -28, 6, -52, 26, -52);
  ctx.bezierCurveTo(64, -52, 64, 0, 0, 44);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  ctx.restore();

  // ECG trace under heart
  ctx.strokeStyle = PALETTE.navy;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let ex = 620; ex <= 910; ex += 8) {
    const phase = ((ex - 620) / 290 + t * 0.6) % 1;
    const spike = phase > 0.42 && phase < 0.48 ? -28 : phase >= 0.48 && phase < 0.54 ? 22 : 0;
    const ey = 655 + spike;
    if (ex === 620) ctx.moveTo(ex, ey);
    else ctx.lineTo(ex, ey);
  }
  ctx.stroke();
  drawFittedText(ctx, 'KALP RİTMİ RİSKİ', 765, 718, 320, 800, 28, PALETTE.ink);

  // Bottom card: 24-48 Hour Timeline
  drawInkCard(ctx, 75, 900, 930, 430, 28, PALETTE.navy, 5, 8);
  drawFittedText(ctx, 'ZAMAN KRİTİKTİR', 540, 965, 820, 800, 38, PALETTE.white);

  // Progress track
  const trackX = 145;
  const trackW = 790;
  const trackY = 1095;
  ctx.fillStyle = '#2A3B59';
  drawRoundedRectPath(ctx, trackX, trackY, trackW, 38, 19);
  ctx.fill();

  const timeProg = easeInOutCubic(clamp((p - 0.1) / 0.85));
  ctx.fillStyle = timeProg > 0.5 ? PALETTE.red : PALETTE.gold;
  drawRoundedRectPath(ctx, trackX, trackY, Math.max(44, trackW * timeProg), 38, 19);
  ctx.fill();

  // Tick labels
  drawFittedText(ctx, '0 SAAT', trackX + 52, trackY + 80, 170, 800, 28, PALETTE.sky);
  drawFittedText(ctx, '24 SAAT', trackX + trackW * 0.5, trackY + 80, 170, 800, 28, PALETTE.gold);
  drawFittedText(ctx, '48 SAAT', trackX + trackW - 56, trackY + 80, 170, 800, 28, '#FCA5A5');

  drawFittedText(
    ctx,
    '24–48 SAAT İÇİNDE HAYATİ RİSK OLUŞABİLİR',
    540,
    1260,
    840,
    700,
    31,
    PALETTE.white
  );

  drawTopHookTag(ctx, '24–48 SAAT HAYATİ RİSK PENCERESİ', PALETTE.red, PALETTE.white);
}

function renderScene7(ctx: CanvasRenderingContext2D, p: number, t: number) {
  drawHomeRoom(ctx);

  // Split dynamic action: First half top-down litter scoop 0 clumps; second half close-up cat vocalizing
  if (p < 0.52) {
    const subP = p / 0.52;
    drawInkCard(ctx, 110, 320, 860, 880, 30, PALETTE.white, 5, 10);
    drawFittedText(ctx, 'BELİRTİ 1: KUMDA ISLAK TOPAK YOK', 540, 392, 780, 800, 33, PALETTE.navy);

    // Top-down litter box view
    drawInkCard(ctx, 220, 470, 640, 470, 24, PALETTE.sky, 5, 0);
    ctx.fillStyle = '#E8D8B0';
    drawRoundedRectPath(ctx, 250, 500, 580, 410, 18);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    const rand = mulberry32(771);
    ctx.fillStyle = 'rgba(24,22,27,0.22)';
    for (let i = 0; i < 65; i++) {
      ctx.beginPath();
      ctx.arc(280 + rand() * 520, 530 + rand() * 350, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    const scoopY = 690 + Math.sin(subP * Math.PI * 2) * 35;
    drawScoop(ctx, 560, scoopY, -0.35, subP);

    drawCalloutBadge(ctx, 'ISLAK TOPAK:', 540, 1072, 540, {
      baseSizePx: 38,
      bg: '#FDF2F2',
      fg: PALETTE.navy,
      borderColor: PALETTE.red,
      padX: 34,
      padY: 16,
      radius: 18,
      shadow: 5,
      highlightTail: '0',
      highlightColor: PALETTE.red,
    });
  } else {
    const subP = (p - 0.52) / 0.48;
    const zoom = lerp(1.0, 1.12, easeOutCubic(subP));
    drawLitterBox(ctx, 540, 1270, 1.15, 0, 0);
    ctx.save();
    ctx.translate(540, 1060);
    ctx.scale(zoom, zoom);
    ctx.translate(-540, -1060);
    drawCat(ctx, 520, 1185, 'straining', t, 1.55, false, true);
    ctx.restore();

    drawInkCard(ctx, 130, 340, 820, 150, 22, PALETTE.cream, 5, 8);
    drawFittedText(ctx, 'BELİRTİ 2: IKINIRKEN SES ÇIKARMA', 540, 394, 760, 800, 33, PALETTE.navy);
    drawFittedText(
      ctx,
      'Kulaklar yana dönük · Gözler kısık · Acılı miyavlama',
      540,
      448,
      760,
      600,
      25,
      PALETTE.slateMuted,
      { applyCase: false }
    );
  }

  drawTopHookTag(ctx, 'BU UYARI İŞARETLERİNE DİKKAT', PALETTE.navy, PALETTE.white);
}

function renderScene8(ctx: CanvasRenderingContext2D, p: number, t: number) {
  if (p < 0.48) {
    // Sign 3: Intense genital grooming
    drawHomeRoom(ctx, 0);
    drawCat(ctx, 530, 1245, 'grooming_genital', t, 1.65, false, false);

    drawInkCard(ctx, 130, 340, 820, 150, 22, PALETTE.white, 5, 8);
    drawFittedText(
      ctx,
      'BELİRTİ 3: GENİTAL BÖLGEYİ YOĞUN YALAMA',
      540,
      394,
      760,
      800,
      32,
      PALETTE.navy
    );
    drawFittedText(
      ctx,
      'Bölgedeki ağrı ve rahatsızlık hissinden kaynaklanır',
      540,
      448,
      760,
      600,
      25,
      PALETTE.slateMuted,
      { applyCase: false }
    );
  } else {
    // Sign 4: Hiding in shadow under furniture
    const subP = (p - 0.48) / 0.52;
    const panX = lerp(0, -80, easeInOutCubic(subP));
    drawHomeRoom(ctx, panX, 0.6);

    // Sofa / corner table silhouette creating hiding nook
    ctx.save();
    ctx.translate(panX, 0);
    drawInkCard(ctx, 80, 860, 560, 320, 24, '#3A4A63', 5, 0);
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(110, 1180, 32, 140);
    ctx.fillRect(570, 1180, 32, 140);
    // Deep shadow nook under sofa
    ctx.fillStyle = 'rgba(24,22,27,0.45)';
    ctx.beginPath();
    ctx.ellipse(340, 1300, 230, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCat(ctx, 330, 1280, 'hiding', t, 1.35, false, false);
    drawOwnerCharacter(ctx, 860, 1340, 1.45, 'worried', t, true);
    ctx.restore();

    drawInkCard(ctx, 130, 340, 820, 150, 22, PALETTE.white, 5, 8);
    drawFittedText(ctx, 'BELİRTİ 4: SAKLANMA VE İÇE KAPANMA', 540, 394, 760, 800, 33, PALETTE.navy);
    drawFittedText(
      ctx,
      'Kediler ağrıyı gizlemek için kuytu köşelere çekilir',
      540,
      448,
      760,
      600,
      25,
      PALETTE.slateMuted,
      { applyCase: false }
    );
  }

  drawTopHookTag(ctx, 'YALAMA VE SAKLANMA İPUÇLARI', PALETTE.navy, PALETTE.white);
}

function renderScene9(ctx: CanvasRenderingContext2D, p: number, t: number) {
  fillPaperBackground(ctx);

  // Two clear prohibition panels: NO home medication, NO abdominal pressure
  const p1 = easeOutCubic(clamp(p / 0.45));
  const p2 = easeOutCubic(clamp((p - 0.45) / 0.45));

  // Panel 1: Evde İlaç Kullanmayın
  drawInkCard(ctx, 90, 310, 900, 460, 28, PALETTE.white, 5, 8);
  drawFittedText(ctx, 'EVDE İLAÇ KULLANMAYIN', 540, 368, 820, 800, 34, PALETTE.navy);

  // Medicine bottle + pills
  drawInkCard(ctx, 410, 455, 130, 175, 16, PALETTE.sky, 4, 0);
  ctx.fillStyle = PALETTE.navy;
  drawRoundedRectPath(ctx, 425, 425, 100, 32, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.fillRect(430, 505, 90, 68);
  // Pills
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.ellipse(610, 585, 28, 16, 0.4, 0, Math.PI * 2);
  ctx.ellipse(665, 550, 24, 15, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();

  // Animated prohibition X
  if (p1 > 0.15) {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(540, 540, 145, 0, Math.PI * 2 * p1);
    ctx.stroke();
    if (p1 > 0.5) {
      const xp = (p1 - 0.5) * 2;
      ctx.beginPath();
      ctx.moveTo(440, 440);
      ctx.lineTo(lerp(440, 640, xp), lerp(440, 640, xp));
      ctx.moveTo(640, 440);
      ctx.lineTo(lerp(640, 440, xp), lerp(440, 640, xp));
      ctx.stroke();
    }
  }
  drawFittedText(
    ctx,
    'İnsan ilaçları ve reçetesiz ürünler zehirli olabilir',
    540,
    724,
    820,
    600,
    25,
    PALETTE.slateMuted,
    { applyCase: false }
  );

  // Panel 2: Karın Bölgesine Baskı Uygulamayın
  drawInkCard(ctx, 90, 830, 900, 480, 28, PALETTE.white, 5, 8);
  drawFittedText(ctx, 'KARIN BÖLGESİNE BASKI UYGULAMAYIN', 540, 888, 820, 800, 34, PALETTE.navy);

  // Cat abdomen silhouette + highlighted delicate bladder + stopped hands
  ctx.save();
  ctx.translate(540, 1085);
  ctx.fillStyle = PALETTE.amberCat;
  ctx.beginPath();
  ctx.ellipse(0, 10, 120, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.ink;
  ctx.stroke();
  // Highlighted delicate bladder inside
  ctx.fillStyle = 'rgba(200,36,44,0.38)';
  ctx.beginPath();
  ctx.ellipse(-20, 22, 44, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Pressing hands stopping
  const handShake = Math.sin(t * 8) * 3;
  ctx.fillStyle = '#F7D7B8';
  drawRoundedRectPath(ctx, -70, -82 + handShake, 52, 40, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  drawRoundedRectPath(ctx, 18, -82 + handShake, 52, 40, 14);
  ctx.fill();
  ctx.stroke();

  if (p2 > 0.1) {
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -10, 130, 0, Math.PI * 2 * p2);
    ctx.stroke();
    if (p2 > 0.5) {
      const xp = (p2 - 0.5) * 2;
      ctx.beginPath();
      ctx.moveTo(-90, -100);
      ctx.lineTo(lerp(-90, 90, xp), lerp(-100, 80, xp));
      ctx.moveTo(90, -100);
      ctx.lineTo(lerp(90, -90, xp), lerp(-100, 80, xp));
      ctx.stroke();
    }
  }
  ctx.restore();

  drawFittedText(
    ctx,
    'Gergin mesaneye baskı ciddi hasar riski doğurur',
    540,
    1262,
    820,
    600,
    25,
    PALETTE.slateMuted,
    { applyCase: false }
  );

  drawTopHookTag(ctx, 'BUNLARI ASLA UYGULAMAYIN', PALETTE.red, PALETTE.white);
}

function renderScene10(ctx: CanvasRenderingContext2D, p: number, t: number) {
  if (p < 0.45) {
    // Step 1: Calmly placing cat into carrier (no stress)
    const subP = p / 0.45;
    drawHomeRoom(ctx);
    const doorOpen = clamp(1 - subP * 1.3);
    drawCarrier(ctx, 430, 1205, 1.32, doorOpen, subP > 0.35);

    if (subP <= 0.35) {
      const catX = lerp(210, 390, subP / 0.35);
      drawCat(ctx, catX, 1260, 'walking', t, 1.15, false, false);
    }

    drawOwnerCharacter(ctx, 815, 1340, 1.48, 'carrying', t, true);

    // Green safe check badge
    if (subP > 0.55) {
      const checkPop = easeOutCubic((subP - 0.55) / 0.3);
      ctx.save();
      ctx.translate(430, 935);
      ctx.scale(checkPop, checkPop);
      drawInkCard(ctx, -230, -56, 460, 112, 22, PALETTE.green, 5, 6);
      drawFittedText(ctx, 'SAKİN TAŞIMA ÇANTASI', 0, 2, 420, 800, 32, PALETTE.white);
      ctx.restore();
    }

    drawTopHookTag(ctx, 'STRESE SOKMADAN TAŞIMA ÇANTASIYLA', PALETTE.green, PALETTE.ink);
  } else {
    // Step 2: Safe clinic exam + final unified message (no black padding!)
    drawClinicRoom(ctx);
    drawVetCharacter(ctx, 790, 1340, 1.48, t, 'examine');
    drawCat(ctx, 560, 1080, 'on_exam_table', t, 1.15, false, false);
    drawOwnerCharacter(ctx, 215, 1340, 1.45, 'curious', t, false);

    // Final action summary card
    drawInkCard(ctx, 90, 320, 900, 320, 28, PALETTE.navy, 5, 8);
    drawFittedText(ctx, 'İDRAR YOKSA ACİL VETERİNER', 540, 405, 820, 900, 42, PALETTE.gold);
    drawCenteredWrappedText(
      ctx,
      'Erken müdahale hayat kurtarır. Kedinizi sarsmadan kliniğe ulaştırın.',
      540,
      472,
      780,
      40,
      PALETTE.white,
      makeFont(600, 29)
    );

    // Mandatory clinical disclaimer cleanly placed in safe footer zone
    ctx.save();
    ctx.fillStyle = 'rgba(255, 246, 220, 0.96)';
    drawRoundedRectPath(ctx, 110, 1525, 860, 86, 14);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();
    drawCenteredWrappedText(
      ctx,
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize başvurun.',
      540,
      1544,
      810,
      28,
      PALETTE.ink,
      makeFont(600, 22, false)
    );
    ctx.restore();

    drawTopHookTag(ctx, 'ACİL VETERİNER DEĞERLENDİRMESİ', PALETTE.green, PALETTE.ink);
  }
}

const SCENE_HANDLERS: Record<
  UrinarySceneId,
  (ctx: CanvasRenderingContext2D, progress: number, t: number) => void
> = {
  S1_LITTER_STRAIN: renderScene1,
  S2_CONSTIPATION_MYTH: renderScene2,
  S3_EMERGENCY_CLINIC: renderScene3,
  S4_URETHRA_BLOCKAGE: renderScene4,
  S5_BLADDER_DISTENSION: renderScene5,
  S6_TIMELINE_TOXINS: renderScene6,
  S7_SIGNS_LITTER_VOCAL: renderScene7,
  S8_SIGNS_LICK_HIDE: renderScene8,
  S9_NO_MEDS_NO_PRESSURE: renderScene9,
  S10_CARRIER_VET_END: renderScene10,
};

function drawSafeGuides(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 200, 248, 0.55)';
  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 3;
  // Shorts safe content area (avoiding right action column and bottom caption bar)
  ctx.strokeRect(56, 130, 895, 1490);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(23, 36, 58, 0.72)';
  ctx.fillRect(56, 130, 230, 36);
  ctx.fillStyle = PALETTE.white;
  ctx.font = makeFont(700, 20, false);
  ctx.textAlign = 'left';
  ctx.fillText('SHORTS GÜVENLİ ALAN', 68, 155);
  ctx.restore();
}

export function renderVetNotFrame(
  ctx: CanvasRenderingContext2D,
  rawTime: number,
  targetWidth: number,
  targetHeight: number,
  options: RenderOptions
): void {
  activeTextStyle = options.textStyle
    ? { ...DEFAULT_TEXT_STYLE, ...options.textStyle }
    : { ...DEFAULT_TEXT_STYLE };
  const duration = Math.max(0.1, options.duration);
  const timingMode = options.timingMode ?? 'v36_legacy';
  const fps = options.fps ?? 30;
  const cues = options.cues;

  // M1: In explicit V3.7 mode, resolve one canonical, validated SceneTimingContext.
  // In V3.6 legacy mode (default), preserve exact existing cue-lookup math unchanged.
  let timingCtx: SceneTimingContext | undefined;
  let activeCue: PhraseCue;
  let progress: number;
  let t: number;

  if (timingMode === 'v37_cue_relative') {
    timingCtx = resolveSceneTimingContext(cues, rawTime, {
      fps,
      duration: options.duration,
      timingMode,
    });
    activeCue = cues[timingCtx.sceneIndex];
    progress = timingCtx.normalizedProgress;
    t = timingCtx.globalTime;
  } else {
    t = clamp(rawTime, 0, duration);
    activeCue = cues[cues.length - 1];
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && (t < cues[i].end || i === cues.length - 1)) {
        activeCue = cues[i];
        break;
      }
    }
    const cueDur = Math.max(0.05, activeCue.end - activeCue.start);
    progress = clamp((t - activeCue.start) / cueDur, 0, 1);
  }

  const characterDirectionMode = options.characterDirectionMode ?? 'v36_legacy';
  const prevDirectionMode = getCharacterDirectionMode();
  setCharacterDirectionMode(characterDirectionMode);
  setV361RenderTime(t);

  try {
  ctx.save();
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.scale(targetWidth / LOGICAL_W, targetHeight / LOGICAL_H);

  if (isBathroomScene(activeCue.sceneId)) {
    renderBathroomScene(ctx, activeCue.sceneId, progress, t, activeTextStyle, duration);
  } else if (isDogDiseaseScene(activeCue.sceneId)) {
    renderDogDiseaseScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatNightWatchScene(activeCue.sceneId)) {
    renderCatNightWatchScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isDogPoopWatchScene(activeCue.sceneId)) {
    renderDogPoopWatchScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatZoomiesScene(activeCue.sceneId)) {
    renderCatZoomiesScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatBiteLickScene(activeCue.sceneId)) {
    renderCatBiteLickScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatPurrMythScene(activeCue.sceneId)) {
    renderCatPurrMythScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatHeadPressingScene(activeCue.sceneId)) {
    renderCatHeadPressingScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatTabbyMythScene(activeCue.sceneId)) {
    renderCatTabbyMythScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatLegRubbingScene(activeCue.sceneId)) {
    renderCatLegRubbingScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatPostMealVomitScene(activeCue.sceneId)) {
    renderCatPostMealVomitScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatAdoptionScene(activeCue.sceneId)) {
    renderCatAdoptionScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatFeedingScene(activeCue.sceneId)) {
    renderCatFeedingScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatLoveSignsScene(activeCue.sceneId)) {
    renderCatLoveSignsScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isDogHeadTiltScene(activeCue.sceneId)) {
    renderDogHeadTiltScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatNailTrimScene(activeCue.sceneId)) {
    renderCatNailTrimScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatFallSurvivalScene(activeCue.sceneId)) {
    renderCatFallSurvivalScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatEyeWateringScene(activeCue.sceneId)) {
    renderCatEyeWateringScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatOnionGarlicScene(activeCue.sceneId)) {
    renderCatOnionGarlicScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatDailyTunaScene(activeCue.sceneId)) {
    renderCatDailyTunaScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatLilyToxicScene(activeCue.sceneId)) {
    renderCatLilyToxicScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatDoorDashScene(activeCue.sceneId)) {
    renderCatDoorDashScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatLitterOutsideScene(activeCue.sceneId)) {
    renderCatLitterOutsideScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatLowEnergyScene(activeCue.sceneId)) {
    renderCatLowEnergyScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatKnowsArrivalScene(activeCue.sceneId)) {
    renderCatKnowsArrivalScene(ctx, activeCue.sceneId, progress, t, activeTextStyle);
  } else if (isCatTurnsBackScene(activeCue.sceneId)) {
    renderCatTurnsBackScene(
      ctx,
      activeCue.sceneId,
      progress,
      t,
      activeTextStyle,
      timingCtx,
      characterDirectionMode
    );
  } else if (isCatFlehmenResponseScene(activeCue.sceneId)) {
    renderCatFlehmenResponseScene(
      ctx,
      activeCue.sceneId,
      progress,
      t,
      activeTextStyle,
      timingCtx,
      characterDirectionMode
    );
  } else {
    const handler = SCENE_HANDLERS[activeCue.sceneId] ?? renderScene1;
    handler(ctx, progress, t);
  }

  const isDarkBg =
    (activeCue.sceneId === 'S3_EMERGENCY_CLINIC' && progress < 0.38) ||
    activeCue.sceneId === 'CN1_HOOK' ||
    activeCue.sceneId === 'CN4_NIGHT_VISION' ||
    activeCue.sceneId === 'CN5_BOND_SECURITY' ||
    activeCue.sceneId === 'CZ1_CLOCK_HOOK' ||
    activeCue.sceneId === 'CZ2_HALLWAY_ZOOM';
  drawVetNotWatermark(ctx, isDarkBg);
  if (options.disclaimerPosition === 'top') {
    drawTopDisclaimerBadge(ctx, options.disclaimerText || 'Genel bilgilendirme amaçlıdır', isDarkBg);
  }

  // Signature Vet Not bottom takeaway callout banner (or v3.0 64-80px kinetic subtitles, always OUTSIDE camera transform)
  const isEndDisclaimer =
    (activeCue.sceneId === 'S10_CARRIER_VET_END' && progress >= 0.45) ||
    activeCue.sceneId === 'T9_VET_CLOSING' ||
    activeCue.sceneId === 'DD8_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CN8_CLINICAL_NOTE' ||
    activeCue.sceneId === 'DP8_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CZ6_ROUTINE_CLOSE' ||
    activeCue.sceneId === 'CBL6_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CPM7_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CHP5_URGENT_VET' ||
    activeCue.sceneId === 'CTM6_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CLR7_CLINICAL_NOTE' ||
    activeCue.sceneId === 'CV7_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CA7_ADOPT_NOT_SHOP' ||
    activeCue.sceneId === 'CF7_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CLS7_CLINICAL_WARNING' ||
    activeCue.sceneId === 'DHT6_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CNT5_CLINICAL_SAFETY' ||
    activeCue.sceneId === 'CNT6_LOOP' ||
    activeCue.sceneId === 'CFS5_SAFETY_NET_CLINIC' ||
    activeCue.sceneId === 'CFS6_INTERACTIVE_CTA' ||
    activeCue.sceneId === 'CEW5_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CEW6_INTERACTIVE_CTA' ||
    activeCue.sceneId === 'COG3_CLINICAL_EMERGENCY' ||
    activeCue.sceneId === 'COG6_SERIES_BRIDGE' ||
    activeCue.sceneId === 'CTN3_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CTN6_SERIES_BRIDGE' ||
    activeCue.sceneId === 'ZMB3_CLINICAL_WARNING' ||
    activeCue.sceneId === 'ZMB6_SERIES_BRIDGE' ||
    activeCue.sceneId === 'CDD6_CLINICAL_WARNING' ||
    activeCue.sceneId === 'CDD8_SERIES_BRIDGE' ||
    activeCue.sceneId === 'CLO5_CALL_VET' ||
    activeCue.sceneId === 'CLO6_EMERGENCY' ||
    activeCue.sceneId === 'CLO8_SHARE_BRIDGE' ||
    activeCue.sceneId === 'CLE5_CALL_VET' ||
    activeCue.sceneId === 'CLE7_EARLY_SAVES' ||
    activeCue.sceneId === 'CLE8_SHARE_BRIDGE' ||
    activeCue.sceneId === 'CKA8_FOLLOW_SHARE' ||
    activeCue.sceneId === 'CTB6_VET_WARNING' ||
    activeCue.sceneId === 'CTB8_FOLLOW_SHARE' ||
    activeCue.sceneId === 'CFR6_VET_WARNING' ||
    activeCue.sceneId === 'CFR8_FOLLOW_SHARE';
  if (options.showSubtitles && activeCue.text) {
    const resolvedSubStyle =
      activeTextStyle.subtitleY === undefined &&
      (isCatDoorDashScene(activeCue.sceneId) ||
        isCatLitterOutsideScene(activeCue.sceneId) ||
        isCatLowEnergyScene(activeCue.sceneId) ||
        isCatKnowsArrivalScene(activeCue.sceneId) ||
        isCatTurnsBackScene(activeCue.sceneId) ||
        isCatFlehmenResponseScene(activeCue.sceneId))
        ? { ...activeTextStyle, subtitleY: 1385 }
        : activeTextStyle;
    renderKineticSubtitles(ctx, activeCue, progress, resolvedSubStyle, isEndDisclaimer, {
      channelDataRules: options.channelDataRules,
    });
  } else if (!isDarkBg && !isEndDisclaimer) {
    const callout = isBathroomScene(activeCue.sceneId)
      ? BATHROOM_BOTTOM_CALLOUTS[activeCue.sceneId]
      : isDogDiseaseScene(activeCue.sceneId)
        ? DOG_DISEASE_BOTTOM_CALLOUTS[activeCue.sceneId]
        : isCatNightWatchScene(activeCue.sceneId)
          ? CAT_NIGHT_WATCH_BOTTOM_CALLOUTS[activeCue.sceneId]
          : isDogPoopWatchScene(activeCue.sceneId)
            ? DOG_POOP_WATCH_BOTTOM_CALLOUTS[activeCue.sceneId]
            : isCatZoomiesScene(activeCue.sceneId)
              ? CAT_ZOOMIES_BOTTOM_CALLOUTS[activeCue.sceneId]
              : isCatBiteLickScene(activeCue.sceneId)
                ? CAT_BITE_LICK_BOTTOM_CALLOUTS[activeCue.sceneId]
                : isCatPurrMythScene(activeCue.sceneId)
                  ? CAT_PURR_MYTH_BOTTOM_CALLOUTS[activeCue.sceneId]
                  : isCatHeadPressingScene(activeCue.sceneId)
                    ? CAT_HEAD_PRESSING_BOTTOM_CALLOUTS[activeCue.sceneId]
                    : isCatTabbyMythScene(activeCue.sceneId)
                      ? CAT_TABBY_MYTH_BOTTOM_CALLOUTS[activeCue.sceneId]
                      : isCatLegRubbingScene(activeCue.sceneId)
                        ? CAT_LEG_RUBBING_BOTTOM_CALLOUTS[activeCue.sceneId]
                        : isCatPostMealVomitScene(activeCue.sceneId)
                          ? CAT_POST_MEAL_VOMIT_BOTTOM_CALLOUTS[activeCue.sceneId]
                          : isCatAdoptionScene(activeCue.sceneId)
                            ? CAT_ADOPTION_BOTTOM_CALLOUTS[activeCue.sceneId]
                            : isCatFeedingScene(activeCue.sceneId)
                              ? CAT_FEEDING_BOTTOM_CALLOUTS[activeCue.sceneId]
                              : isCatLoveSignsScene(activeCue.sceneId)
                                ? CAT_LOVE_SIGNS_BOTTOM_CALLOUTS[activeCue.sceneId]
                                : isDogHeadTiltScene(activeCue.sceneId)
                                  ? DOG_HEAD_TILT_BOTTOM_CALLOUTS[activeCue.sceneId]
                                  : isCatNailTrimScene(activeCue.sceneId)
                                    ? CAT_NAIL_TRIM_BOTTOM_CALLOUTS[activeCue.sceneId]
                                    : isCatFallSurvivalScene(activeCue.sceneId)
                                      ? CAT_FALL_SURVIVAL_BOTTOM_CALLOUTS[activeCue.sceneId]
                                      : isCatEyeWateringScene(activeCue.sceneId)
                                        ? CAT_EYE_WATERING_BOTTOM_CALLOUTS[activeCue.sceneId]
                                        : isCatOnionGarlicScene(activeCue.sceneId)
                                          ? CAT_ONION_GARLIC_BOTTOM_CALLOUTS[activeCue.sceneId]
                                          : isCatDailyTunaScene(activeCue.sceneId)
                                            ? CAT_DAILY_TUNA_BOTTOM_CALLOUTS[activeCue.sceneId]
                                            : isCatLilyToxicScene(activeCue.sceneId)
                                              ? CAT_LILY_TOXIC_BOTTOM_CALLOUTS[activeCue.sceneId]
                                              : isCatDoorDashScene(activeCue.sceneId)
                                                ? CAT_DOOR_DASH_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                : isCatLitterOutsideScene(activeCue.sceneId)
                                                  ? CAT_LITTER_OUTSIDE_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                  : isCatLowEnergyScene(activeCue.sceneId)
                                                    ? CAT_LOW_ENERGY_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                    : isCatKnowsArrivalScene(activeCue.sceneId)
                                                      ? CAT_KNOWS_ARRIVAL_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                      : isCatTurnsBackScene(activeCue.sceneId)
                                                        ? CAT_TURNS_BACK_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                        : isCatFlehmenResponseScene(activeCue.sceneId)
                                                          ? CAT_FLEHMEN_RESPONSE_BOTTOM_CALLOUTS[activeCue.sceneId]
                                                          : SCENE_BOTTOM_CALLOUTS[activeCue.sceneId];
    if (callout) {
      drawBottomCalloutBanner(ctx, callout, 1525);
    }
  }

  if (options.showSafeGuides) {
    drawSafeGuides(ctx);
  }

  ctx.restore();
  } finally {
    setCharacterDirectionMode(prevDirectionMode);
  }
}

import { drawBrandIcon } from './brandIcons';
import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawCabinetAsset,
  drawClinicCabinetAsset,
  drawDoorwayAsset,
  drawExamLampAsset,
  drawExamTableAsset,
  drawMirrorAsset,
  drawPatientMonitorAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawSinkAndFaucetAsset,
  drawSofaAsset,
  drawTowelRackAsset,
  drawWallFrameAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  chooseHumanArmForWorldTarget,
  computeCatAnchors,
  computeDynamicSafeZones,
  DynamicLayerQueue,
  evaluateInteractionPhase,
} from './interactionPhysics';
import { getLoopTransitionWeight } from './loopEngine';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  drawHumanForegroundArmIK,
  evaluateCatMotion,
  evaluateHumanMotion,
  getUseV361Characters,
} from './motionEngine';
import { evaluateRetentionPulse } from './retentionEngine';
import { drawTerritoryMapOverlay, renderScientificGraphic } from './scientificGraphics';
import { getClosingTemplate } from './storyEngine';
import type { BathroomSceneId, TextStyleSettings } from './types';
import {
  renderSoftDirectionalLight,
  renderWindowLight,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const FONT_STACKS: Record<TextStyleSettings['fontPreset'], string> = {
  sans: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  rounded: 'ui-rounded, "Trebuchet MS", "Avenir Next", "Segoe UI", Verdana, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

const LOWER_TR = new Set(['ve', 'veya', 'ile', 'mı?', 'mi?', 'mu?', 'mü?', 'mı', 'mi', 'için', 'ya', 'da', 'de']);

function clamp(v: number, mn = 0, mx = 1) {
  return Math.max(mn, Math.min(mx, v));
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function easeOut(t: number) {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}
function easeInOut(t: number) {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function fmtLabel(txt: string, style: TextStyleSettings): string {
  if (style.textCase === 'upper') return txt.toLocaleUpperCase('tr-TR');
  return txt
    .toLocaleLowerCase('tr-TR')
    .split(/(\s+|·|\/|–)/)
    .map((part, idx) => {
      if (!part || /^(\s+|·|\/|–)$/.test(part)) return part;
      if (idx > 0 && LOWER_TR.has(part)) return part;
      const ch = Array.from(part);
      ch[0] = ch[0].toLocaleUpperCase('tr-TR');
      return ch.join('');
    })
    .join('');
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function card(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  sw = 5,
  sh = 7
) {
  if (sh > 0) {
    ctx.fillStyle = P.ink;
    rr(ctx, x + sh, y + sh, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, r);
  ctx.fill();
  if (sw > 0) {
    ctx.lineWidth = sw;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
  }
}

function drawPaw(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc: number, color: string, alpha = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 7, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes: Array<[number, number, number]> = [
    [-13, -5, -0.32],
    [-4.8, -12, -0.1],
    [4.8, -12, 0.1],
    [13, -5, 0.32],
  ];
  for (const [tx, ty, rot] of toes) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawRays(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const rays: Array<[number, number, number]> = [
    [-0.55, 14, 34],
    [0, 16, 40],
    [0.55, 14, 32],
  ];
  for (const [a, r1, r2] of rays) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, sz: number, fill: string, stroke = P.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sz / 36, sz / 36);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-24, -4, -22, -22, -8, -22);
  ctx.bezierCurveTo(-1, -22, 0, -14, 0, -14);
  ctx.bezierCurveTo(0, -14, 1, -22, 8, -22);
  ctx.bezierCurveTo(22, -22, 24, -4, 0, 14);
  ctx.closePath();
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
  ctx.restore();
}

function drawFit(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  weight: number,
  baseSize: number,
  color: string,
  fontStack: string,
  scale = 1
) {
  ctx.save();
  let sz = Math.round(baseSize * scale);
  ctx.font = `${weight} ${sz}px ${fontStack}`;
  const tw = ctx.measureText(text).width;
  if (tw > maxW) {
    sz = Math.max(16, Math.floor(sz * (maxW / tw)));
    ctx.font = `${weight} ${sz}px ${fontStack}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy);
  ctx.restore();
}

function drawTopBanner(
  ctx: CanvasRenderingContext2D,
  rawLabel: string,
  bg: string,
  fg: string,
  style: TextStyleSettings,
  pulse = 0
) {
  const font = FONT_STACKS[style.fontPreset] ?? FONT_STACKS.rounded;
  const disp = fmtLabel(rawLabel, style).replace(/\s*·\s*/g, ' – ');
  ctx.save();
  let sz = Math.round(35 * (style.textScale || 1));
  ctx.font = `900 ${sz}px ${font}`;
  const tw = ctx.measureText(disp).width;
  if (tw > 800) {
    sz = Math.max(22, Math.floor(sz * (800 / tw)));
    ctx.font = `900 ${sz}px ${font}`;
  }
  const w = Math.min(890, ctx.measureText(disp).width + 82);
  const h = Math.max(82, sz + 44);
  const x = (W - w) / 2;
  const y = 148 - pulse * 4;
  const isDark = bg === P.navy || bg === P.ink;

  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, 36);
  ctx.fill();
  if (!isDark) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
  }
  ctx.textBaseline = 'middle';
  const dashIdx = disp.indexOf(' – ');
  if (isDark && dashIdx !== -1) {
    const left = disp.slice(0, dashIdx + 3);
    const right = disp.slice(dashIdx + 3);
    const lw = ctx.measureText(left).width;
    const rw = ctx.measureText(right).width;
    const sx = W / 2 - (lw + rw) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = P.white;
    ctx.fillText(left, sx, y + h / 2 + 2);
    ctx.fillStyle = P.gold;
    ctx.fillText(right, sx + lw, y + h / 2 + 2);
  } else {
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.fillText(disp, W / 2, y + h / 2 + 2);
  }
  drawRays(ctx, x + w + 2, y + 6, P.gold, -0.78);
  ctx.restore();
}

/** Shared warm Vet Not room backdrop (cream wall, mint top-right corner blob, subtle paw prints, plank or tile floor) */
function drawBackdrop(ctx: CanvasRenderingContext2D, floor: 'wood' | 'tile' = 'wood', withRug = true, panX = 0) {
  ctx.fillStyle = P.cream;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(panX, 0);

  // Top-right organic mint corner blob
  ctx.fillStyle = 'rgba(167, 243, 208, 0.5)';
  ctx.beginPath();
  ctx.moveTo(760, -10);
  ctx.quadraticCurveTo(815, 78, 920, 62);
  ctx.quadraticCurveTo(1015, 50, 1095, 165);
  ctx.lineTo(1160, -10);
  ctx.closePath();
  ctx.fill();

  // Subtle mint paw prints
  drawPaw(ctx, 1005, 295, 1.02, P.teal, 0.24);
  drawPaw(ctx, 165, 390, 0.85, P.teal, 0.18);
  drawPaw(ctx, 905, 540, 0.88, P.teal, 0.18);

  if (floor === 'wood') {
    ctx.fillStyle = P.creamWarm;
    ctx.fillRect(-300, 1140, W + 600, H - 1140);
    ctx.strokeStyle = P.woodLine;
    ctx.lineWidth = 3;
    for (let fy = 1225; fy < H; fy += 88) {
      ctx.beginPath();
      ctx.moveTo(-300, fy);
      ctx.lineTo(W + 300, fy);
      ctx.stroke();
    }
  } else {
    // Cool calm bathroom tiles
    ctx.fillStyle = '#E6F4F1';
    ctx.fillRect(-300, 1140, W + 600, H - 1140);
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.14)';
    ctx.lineWidth = 3;
    for (let fy = 1220; fy < H; fy += 90) {
      ctx.beginPath();
      ctx.moveTo(-300, fy);
      ctx.lineTo(W + 300, fy);
      ctx.stroke();
    }
    for (let fx = -200; fx < W + 200; fx += 140) {
      ctx.beginPath();
      ctx.moveTo(fx, 1140);
      ctx.lineTo(fx, H);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = 'rgba(11, 47, 58, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-300, 1140);
  ctx.lineTo(W + 300, 1140);
  ctx.stroke();

  if (withRug) {
    // Frameless soft teal oval rug (zero dark outline overlap)
    ctx.fillStyle = P.rugTeal;
    ctx.beginPath();
    ctx.ellipse(540, 1288, 445, 102, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlant(ctx: CanvasRenderingContext2D, cx: number, bottomY: number, sc = 1) {
  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.scale(sc, sc);
  ctx.fillStyle = P.leafLight;
  const leaves: Array<[number, number, number, number, number]> = [
    [-34, -212, -0.45, 38, 18],
    [6, -242, -0.08, 42, 18],
    [46, -202, 0.52, 36, 16],
    [-42, -147, -0.92, 34, 15],
    [36, -137, 0.85, 32, 15],
  ];
  for (const [lx, ly, rot, rx, ry] of leaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = P.leafDark;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(4, -226);
  ctx.moveTo(0, -70);
  ctx.lineTo(-34, -187);
  ctx.moveTo(0, -70);
  ctx.lineTo(38, -177);
  ctx.stroke();
  ctx.fillStyle = P.white;
  ctx.beginPath();
  ctx.moveTo(-52, -74);
  ctx.lineTo(52, -74);
  ctx.lineTo(38, 0);
  ctx.lineTo(-38, 0);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.ink;
  ctx.stroke();
  ctx.restore();
}

function drawOwner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sc: number,
  mood: 'curious' | 'happy' | 'worried',
  t: number,
  flipX = false,
  fontStack = FONT_STACKS.rounded
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX ? -sc : sc, sc);
  const bob = Math.sin(t * 3.2) * 3;
  // Legs
  ctx.fillStyle = P.navy;
  ctx.fillRect(-34, -120, 28, 112);
  ctx.fillRect(6, -120, 28, 112);
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = P.ink;
  ctx.strokeRect(-34, -120, 28, 112);
  ctx.strokeRect(6, -120, 28, 112);
  // White sneakers
  ctx.fillStyle = P.white;
  rr(ctx, -40, -14, 40, 18, 9);
  ctx.fill();
  ctx.stroke();
  rr(ctx, 4, -14, 40, 18, 9);
  ctx.fill();
  ctx.stroke();
  // Teal sweater with paw badge
  card(ctx, -48, -250 + bob, 96, 138, 28, P.tealBright, 5, 0);
  drawPaw(ctx, -16, -205 + bob, 0.54, P.white, 0.96);
  // Head
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.arc(0, -304 + bob, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Hair
  ctx.fillStyle = P.hair;
  ctx.beginPath();
  ctx.arc(0, -314 + bob, 52, Math.PI * 0.98, Math.PI * 2.05);
  ctx.fill();
  // Eyes
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(14, -302 + bob, 4.5, 0, Math.PI * 2);
  ctx.arc(34, -302 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Mouth
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'happy') {
    ctx.moveTo(14, -284 + bob);
    ctx.quadraticCurveTo(24, -274 + bob, 34, -284 + bob);
  } else if (mood === 'worried') {
    ctx.moveTo(15, -278 + bob);
    ctx.quadraticCurveTo(24, -286 + bob, 33, -278 + bob);
  } else {
    ctx.moveTo(17, -281 + bob);
    ctx.quadraticCurveTo(24, -284 + bob, 31, -281 + bob);
  }
  ctx.stroke();

  if (mood === 'curious') {
    ctx.save();
    ctx.translate(-76, -366 + Math.sin(t * 3) * 4);
    if (flipX) ctx.scale(-1, 1);
    ctx.fillStyle = P.teal;
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = P.white;
    ctx.stroke();
    ctx.fillStyle = P.white;
    ctx.font = `900 34px ${fontStack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawVet(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  const bob = Math.sin(t * 2.8) * 2.5;
  ctx.fillStyle = P.navy;
  ctx.fillRect(-32, -120, 26, 112);
  ctx.fillRect(6, -120, 26, 112);
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = P.ink;
  ctx.strokeRect(-32, -120, 26, 112);
  ctx.strokeRect(6, -120, 26, 112);
  ctx.fillStyle = P.white;
  rr(ctx, -38, -14, 36, 18, 9);
  ctx.fill();
  ctx.stroke();
  rr(ctx, 2, -14, 36, 18, 9);
  ctx.fill();
  ctx.stroke();
  card(ctx, -50, -252 + bob, 100, 148, 22, P.white, 5, 0);
  // Teal collar + stethoscope
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.moveTo(-22, -252 + bob);
  ctx.lineTo(0, -220 + bob);
  ctx.lineTo(22, -252 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = P.sky;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-22, -248 + bob);
  ctx.quadraticCurveTo(-24, -190 + bob, 0, -180 + bob);
  ctx.quadraticCurveTo(24, -190 + bob, 22, -248 + bob);
  ctx.stroke();
  // Head
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.arc(0, -306 + bob, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.ink;
  ctx.stroke();
  ctx.fillStyle = P.hair;
  ctx.beginPath();
  ctx.arc(44, -334 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -314 + bob, 50, Math.PI * 0.9, Math.PI * 2.08);
  ctx.fill();
  ctx.fillStyle = P.ink;
  ctx.beginPath();
  ctx.arc(-20, -302 + bob, 4.2, 0, Math.PI * 2);
  ctx.arc(-2, -302 + bob, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-20, -284 + bob);
  ctx.quadraticCurveTo(-11, -276 + bob, -2, -284 + bob);
  ctx.stroke();
  ctx.restore();
}

function drawCuteCat(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sc: number,
  pose: 'sit' | 'peek' | 'pawDoor' | 'loaf' | 'meow',
  t: number,
  flipX = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flipX ? -sc : sc, sc);
  const br = Math.sin(t * 4) * 2;
  const tailWag = Math.sin(t * 3.6) * 14;

  const drawHead = (hx: number, hy: number, happy = false, meow = false, earTilt = 0) => {
    ctx.save();
    ctx.translate(hx, hy);
    // Ears
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(dir * 26, -26);
      ctx.rotate(dir * earTilt);
      ctx.fillStyle = P.amberCat;
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.lineTo(dir * 4, -36);
      ctx.lineTo(16, 6);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = P.ink;
      ctx.stroke();
      ctx.fillStyle = '#FDBA9B';
      ctx.beginPath();
      ctx.moveTo(-7, 2);
      ctx.lineTo(dir * 2, -22);
      ctx.lineTo(8, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Head ellipse
    ctx.fillStyle = P.amberCat;
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 39, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    // Forehead tabby stripes
    ctx.strokeStyle = P.amberDeep;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(-8, -22);
    ctx.moveTo(0, -36);
    ctx.lineTo(0, -21);
    ctx.moveTo(10, -34);
    ctx.lineTo(8, -22);
    ctx.stroke();
    // Muzzle pads
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(-9, 13, 12, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(9, 13, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    for (const dir of [-1, 1]) {
      const ex = dir * 16;
      const ey = -4;
      if (happy) {
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(ex, ey + 2, 8, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      } else {
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 6.2, 7.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.white;
        ctx.beginPath();
        ctx.arc(ex - 2, ey - 2.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Nose
    ctx.fillStyle = '#E58B8B';
    ctx.beginPath();
    ctx.moveTo(-6, 5);
    ctx.lineTo(6, 5);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    // Mouth
    if (meow) {
      ctx.fillStyle = P.red;
      ctx.beginPath();
      ctx.ellipse(0, 21, 7.5, 6.5 + Math.sin(t * 10) * 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.ink;
      ctx.stroke();
    } else {
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, 16);
      ctx.moveTo(-7, 17);
      ctx.quadraticCurveTo(-3, 21, 0, 16);
      ctx.quadraticCurveTo(3, 21, 7, 17);
      ctx.stroke();
    }
    // Whiskers
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.4;
    for (const dir of [-1, 1]) {
      for (let wi = -1; wi <= 1; wi++) {
        ctx.beginPath();
        ctx.moveTo(dir * 22, 11 + wi * 4);
        ctx.lineTo(dir * 52, 10 + wi * 8);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  if (pose === 'peek') {
    // Soft ground shadow under feet
    ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 10, 48, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail gently curling behind
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, -22);
    ctx.bezierCurveTo(-72, -26, -80, -64, -62 + tailWag * 0.4, -84);
    ctx.stroke();
    ctx.strokeStyle = P.amberCat;
    ctx.lineWidth = 9;
    ctx.stroke();
    // Back hind leg & white paw
    ctx.fillStyle = P.amberDeep;
    rr(ctx, -36, -34, 24, 38, 11);
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    ctx.fillStyle = P.white;
    rr(ctx, -38, -5, 26, 16, 8);
    ctx.fill();
    ctx.stroke();
    // Standing/stepping body
    ctx.fillStyle = P.amberCat;
    ctx.beginPath();
    ctx.ellipse(-6, -44, 42, 46, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    // White chest patch
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(10, -40, 18, 28, 0.05, 0, Math.PI * 2);
    ctx.fill();
    // Two clear front legs + white paws grounded on the floor
    ctx.fillStyle = P.amberCat;
    rr(ctx, -14, -34, 20, 38, 9);
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    rr(ctx, 12, -34, 20, 38, 9);
    ctx.fill();
    ctx.stroke();
    // Grounded white paws with tiny toe ticks
    const stepLift = Math.max(0, Math.sin(t * 4.5)) * 4;
    ctx.fillStyle = P.white;
    rr(ctx, -16, -4, 25, 16, 8);
    ctx.fill();
    ctx.stroke();
    rr(ctx, 11, -4 - stepLift, 26, 16, 8);
    ctx.fill();
    ctx.stroke();
    // Curious peeking head
    drawHead(10, -104 + br, false, false, 0.05);
  } else if (pose === 'loaf') {
    // Soft ground shadow
    ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 12, 68, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Relaxed loafing cat on cool bathroom tiles
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-58, -10);
    ctx.quadraticCurveTo(-98, -18, -88 + tailWag * 0.4, -46);
    ctx.stroke();
    ctx.strokeStyle = P.amberCat;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = P.amberCat;
    ctx.beginPath();
    ctx.ellipse(0, -18, 66, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    // Folded hind haunch + tucked back paw
    ctx.fillStyle = P.amberCat;
    ctx.beginPath();
    ctx.ellipse(-34, -8, 28, 20, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    ctx.fillStyle = P.white;
    rr(ctx, -44, -2, 26, 15, 7.5);
    ctx.fill();
    ctx.stroke();
    // White front paws tucked neatly forward
    ctx.fillStyle = P.white;
    rr(ctx, 10, -3, 25, 17, 8.5);
    ctx.fill();
    ctx.stroke();
    rr(ctx, 32, -3, 25, 17, 8.5);
    ctx.fill();
    ctx.stroke();
    drawHead(38, -48 + br * 0.6, true, false, 0);
  } else {
    // Soft ground shadow under seated cat
    ctx.fillStyle = 'rgba(11, 47, 58, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 54, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tail
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-36, -12);
    ctx.bezierCurveTo(-82, -14, -92, -56, -72 + tailWag * 0.5, -80);
    ctx.stroke();
    ctx.strokeStyle = P.amberCat;
    ctx.lineWidth = 9.5;
    ctx.stroke();
    // Back hind haunch + grounded hind white paw
    ctx.fillStyle = P.amberDeep;
    ctx.beginPath();
    ctx.ellipse(-28, -20, 26, 26, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.4;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    ctx.fillStyle = P.white;
    rr(ctx, -46, -4, 28, 17, 8.5);
    ctx.fill();
    ctx.stroke();
    // Sitting body
    ctx.fillStyle = P.amberCat;
    ctx.beginPath();
    ctx.ellipse(-4, -44, 42, 48, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    // White chest belly patch
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(10, -38, 19, 30, 0.06, 0, Math.PI * 2);
    ctx.fill();
    // Standing left front leg + white paw
    ctx.fillStyle = P.amberCat;
    rr(ctx, -14, -36, 20, 40, 9);
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = P.ink;
    ctx.stroke();
    ctx.fillStyle = P.white;
    rr(ctx, -16, -4, 26, 17, 8.5);
    ctx.fill();
    ctx.stroke();
    if (pose === 'pawDoor') {
      // Raised right front arm gently tapping the closed door
      const tap = Math.sin(t * 7.5) * 14;
      ctx.save();
      ctx.translate(18, -54);
      ctx.rotate(-0.48 + tap * 0.015);
      ctx.fillStyle = P.amberCat;
      rr(ctx, 0, -10, 58, 20, 10);
      ctx.fill();
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = P.ink;
      ctx.stroke();
      ctx.fillStyle = P.white;
      ctx.beginPath();
      ctx.arc(56, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Standing right front leg + white paw
      ctx.fillStyle = P.amberCat;
      rr(ctx, 11, -36, 20, 40, 9);
      ctx.fill();
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = P.ink;
      ctx.stroke();
      ctx.fillStyle = P.white;
      rr(ctx, 10, -4, 26, 17, 8.5);
      ctx.fill();
      ctx.stroke();
    }
    drawHead(10, -104 + br, false, pose === 'meow', pose === 'meow' ? 0.35 : 0.04);
    if (pose === 'meow') {
      ctx.strokeStyle = P.red;
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const pu = (t * 2.2 + i * 0.33) % 1;
        ctx.globalAlpha = 1 - pu;
        ctx.beginPath();
        ctx.arc(56, -90, 18 + pu * 36, -0.55, 0.55);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

export const BATHROOM_BOTTOM_CALLOUTS: Record<
  BathroomSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  T1_DOOR_PEEK: {
    line1: 'Kapıyı kapatır kapatmaz peşinizde mi?',
    highlight: 'Bunun bilimsel nedenleri var!',
    variant: 'info',
  },
  T2_THREE_INSTINCTS: {
    line1: 'Merak etmeyin, bu davranışın arkasında',
    highlight: '3 doğal kedi içgüdüsü bulunur.',
    variant: 'info',
  },
  T3_TERRITORY_HOME: {
    line1: 'Kediler yaşadıkları tüm evi',
    highlight: 'kendi güvenli bölgeleri olarak görür.',
    variant: 'info',
  },
  T4_CLOSED_DOOR: {
    line1: 'Kapalı bir kapı, kediniz için',
    highlight: 'kontrol edemediği bir alan demektir!',
    variant: 'info',
  },
  T5_SOCIAL_BOND: {
    line1: 'Yanınızda durarak hem sizi gözler',
    highlight: 'hem de kendini güvende hisseder.',
    variant: 'safe',
  },
  T6_BATHROOM_APPEAL: {
    line1: 'Serin fayanslar kediniz için',
    highlight: 'rahatlatıcı bir dinlenme alanıdır.',
    variant: 'info',
  },
  T6B_FAUCET_WATER: {
    line1: 'Akan su sesi ve bölünmemiş ilginiz',
    highlight: 'banyoyu çok cazip kılar.',
    variant: 'info',
  },
  T7_TRUST_SUMMARY: {
    line1: 'Tuvalete peşinizden gelmesi çoğu zaman',
    highlight: 'güçlü güven ve merak işaretidir!',
    variant: 'safe',
  },
  T8_WATCH_CHANGES: {
    line1: 'Aniden başlayan aşırı yapışkanlık,',
    highlight: 'huzursuzluk veya sık miyavlama varsa:',
    variant: 'warning',
  },
  T9_VET_CLOSING: {
    line1: 'Stres ya da sağlık sorunları için',
    highlight: 'veteriner hekiminize danışın.',
    variant: 'safe',
  },
};

export function isBathroomScene(sceneId: string): sceneId is BathroomSceneId {
  return sceneId.startsWith('T');
}

function drawCompactChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  badgeText: string,
  label: string,
  font: string,
  alpha = 1,
  scale = 1
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(scale, scale);
  card(ctx, -w / 2, -h / 2, w, h, 22, fill, 4.5, 5);
  ctx.fillStyle = P.navy;
  ctx.beginPath();
  ctx.arc(-w / 2 + 36, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.gold;
  ctx.font = `900 22px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, -w / 2 + 36, 2);

  drawFit(ctx, label, 20, 2, w - 88, 900, 23, P.ink, font, 1);
  ctx.restore();
}

/** Shared animated bathroom doorway used in T1 (hook) and T9 (seamless loop bridge). */
function drawBathroomDoorway(
  ctx: CanvasRenderingContext2D,
  frameX: number,
  frameY: number,
  frameW: number,
  frameH: number,
  openRatio: number,
  font: string,
  scTxt = 1
) {
  card(ctx, frameX, frameY, frameW, frameH, 20, P.navy, 6, 0);
  ctx.fillStyle = '#E6F4F1';
  ctx.fillRect(frameX + 18, frameY + 18, frameW - 36, frameH - 22);
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.14)';
  ctx.lineWidth = 2;
  for (let gy = frameY + 80; gy < frameY + frameH; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(frameX + 18, gy);
    ctx.lineTo(frameX + frameW - 18, gy);
    ctx.stroke();
  }
  if (openRatio > 0.06) {
    ctx.fillStyle = `rgba(251, 191, 36, ${0.15 * clamp(openRatio)})`;
    ctx.beginPath();
    ctx.moveTo(frameX + frameW - 22, frameY + 20);
    ctx.lineTo(frameX + frameW + 92 * openRatio, frameY + frameH + 60);
    ctx.lineTo(frameX + frameW - 140 * openRatio, frameY + frameH + 60);
    ctx.closePath();
    ctx.fill();
  }

  const closedW = frameW - 28;
  const doorW = lerp(closedW, closedW * 0.45, clamp(openRatio));
  ctx.fillStyle = P.sky;
  rr(ctx, frameX + 14, frameY + 14, doorW, frameH - 18, 10);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = P.ink;
  ctx.stroke();

  if (doorW > 95) {
    ctx.fillStyle = 'rgba(255,248,230,0.48)';
    rr(ctx, frameX + 38, frameY + 62, doorW - 48, frameH * 0.34, 10);
    ctx.fill();
    ctx.stroke();
    rr(ctx, frameX + 38, frameY + frameH * 0.47, doorW - 48, frameH * 0.39, 10);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = P.gold;
  ctx.beginPath();
  ctx.arc(frameX + 14 + doorW - 26, frameY + frameH * 0.53, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  card(ctx, frameX + frameW / 2 - 58, frameY - 78, 116, 56, 15, P.white, 4.5, 4);
  drawFit(ctx, 'WC', frameX + frameW / 2, frameY - 50, 86, 900, 28, P.teal, font, scTxt);
}

/** Subtle 4-point cartoon sparkle used on gleaming cool tiles and trust scenes. */
function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, alpha = 1) {
  if (alpha <= 0.02 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = clamp(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Soft foreground framing foliage silhouette (layer depth 1.26x parallax). */
function drawForegroundEdgeLeaves(ctx: CanvasRenderingContext2D, side: 'left' | 'right', yBase: number, alpha = 0.88) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const dir = side === 'left' ? 1 : -1;
  const x0 = side === 'left' ? -18 : W + 18;
  ctx.fillStyle = P.teal;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 4;

  const leaves = [
    { dx: 118, dy: -165, rx: 58, ry: 26, rot: -0.42 },
    { dx: 148, dy: -82, rx: 66, ry: 28, rot: -0.14 },
    { dx: 96, dy: -22, rx: 52, ry: 24, rot: 0.22 },
  ];
  for (const lf of leaves) {
    ctx.save();
    ctx.translate(x0 + lf.dx * dir, yBase + lf.dy);
    ctx.rotate(lf.rot * dir);
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/** Subtle framed wall art for hallway/living room background depth. */
function drawWallFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent: string = P.mint) {
  ctx.save();
  card(ctx, x, y, w, h, 14, P.white, 4, 4);
  ctx.fillStyle = accent;
  rr(ctx, x + 16, y + 16, w - 32, h - 32, 8);
  ctx.fill();
  drawPaw(ctx, x + w / 2, y + h / 2 + 4, 0.72, P.teal, 0.55);
  ctx.restore();
}

/** Large low-angle amber-and-white cat forearm + pink toe beans reaching under closed bathroom door. */
function drawUnderDoorReachingPaw(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  gapY: number,
  reachLen: number,
  swayX: number,
  tapLift: number
) {
  ctx.save();
  const tipX = anchorX + swayX;
  const tipY = gapY + reachLen - tapLift;

  // Floor contact shadow under the reaching paw
  ctx.fillStyle = 'rgba(11, 47, 58, 0.22)';
  ctx.beginPath();
  ctx.ellipse(tipX, gapY + reachLen + 14, 72 - tapLift * 0.4, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Striped forearm emerging from the dark door gap (matches VETNOT_CAT_01 when v3.6.1 enabled)
  const v361 = getUseV361Characters();
  ctx.fillStyle = v361 ? '#8A94A6' : P.amberCat;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(anchorX - 56, gapY - 6);
  ctx.quadraticCurveTo(anchorX - 54 + swayX * 0.45, gapY + reachLen * 0.55, tipX - 58, tipY - 26);
  ctx.lineTo(tipX + 58, tipY - 26);
  ctx.quadraticCurveTo(anchorX + 54 + swayX * 0.45, gapY + reachLen * 0.55, anchorX + 56, gapY - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tabby forearm stripes
  ctx.fillStyle = v361 ? '#576070' : P.amberDeep;
  for (let i = 0; i < 2; i++) {
    const sy = gapY + 42 + i * 52;
    const sx = anchorX + swayX * (0.2 + i * 0.25);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 42, 10, swayX * 0.002, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fluffy white paw mitten
  ctx.fillStyle = v361 ? '#F5F7FA' : '#FFFDF8';
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(tipX, tipY - 6, 70, 50, swayX * 0.0018, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4 rounded toe cushions facing the viewer
  const toes = [
    { dx: -46, dy: 20, rx: 20, ry: 22 },
    { dx: -16, dy: 30, rx: 21, ry: 24 },
    { dx: 16, dy: 30, rx: 21, ry: 24 },
    { dx: 46, dy: 20, rx: 20, ry: 22 },
  ];
  for (const toe of toes) {
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(tipX + toe.dx, tipY + toe.dy, toe.rx, toe.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute soft pink toe bean
    ctx.fillStyle = '#F9A8B8';
    ctx.beginPath();
    ctx.ellipse(tipX + toe.dx, tipY + toe.dy + 3, toe.rx * 0.52, toe.ry * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Central metacarpal pink pad
  ctx.fillStyle = '#F9A8B8';
  ctx.beginPath();
  ctx.ellipse(tipX, tipY - 2, 30, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Shared bathroom hallway opening composition used in T1 (hook) and T9 (seamless loop bridge). */
function drawDoorCloseHookMidground(
  ctx: CanvasRenderingContext2D,
  p: number,
  t: number,
  font: string,
  scTxt: number,
  groundY = 1300
) {
  // 5-stage interaction cycle: Approach (0..0.04) -> Reach (0.04..0.22) -> Contact/Close (0.22..0.72) -> Hold (0.72..0.84) -> Release (0.84..1.0)
  // Door ONLY starts closing AFTER the owner's hand reaches and grips the gold doorknob!
  const doorPhase = evaluateInteractionPhase(p, {
    approachEnd: 0.04,
    reachEnd: 0.22,
    contactEnd: 0.72,
    releaseStart: 0.84,
  });

  const frameX = 560;
  const frameY = groundY - 910;
  const frameW = 415;
  const frameH = 890;
  const doorOpen = lerp(0.72, 0.22, doorPhase.objectActionProgress);
  // v3.4 architectural doorway with beveled panels, hinges, escutcheon & exact world-space anchors
  const doorAnchors = drawDoorwayAsset(ctx, frameX, frameY, frameW, frameH, doorOpen, font, {
    label: 'WC',
    textScale: scTxt,
  });

  // Jointed owner stands inside natural arm reach and tracks the moving doorknob via 2-bone IK.
  const ownerX = lerp(678, 772, doorPhase.objectActionProgress);
  const ownerFacing: 1 | -1 = -1;
  const ownerScale = 1.62;
  const ownerPose = evaluateHumanMotion(
    'lookAtCat',
    t,
    ['idleBreathing', 'blink'],
    clamp(p),
    p < 0.45 ? 'curiosity' : 'surprise'
  );

  const gripArmSide = chooseHumanArmForWorldTarget(ownerX, doorAnchors.doorHandle.x, ownerFacing);
  const handleIK = {
    worldTarget: doorAnchors.doorHandle,
    weight: doorPhase.ikWeight,
    bendSign: (gripArmSide === 'far' ? -1 : 1) as 1 | -1,
  };

  drawAnimatedVetNotHuman(ctx, ownerX, groundY, ownerScale, ownerFacing, ownerPose, {
    farArmIK: gripArmSide === 'far' ? handleIK : undefined,
    nearArmIK: gripArmSide === 'near' ? handleIK : undefined,
  });

  // Large amber-and-white cat on the LEFT always facing RIGHT (facing = 1) toward owner & closing door.
  // Stops at x = 460 for clean visual separation (no ear/sleeve clipping against owner).
  const catGroundY = groundY - 5;
  if (p < 0.22) {
    const reactPose = evaluateCatMotion('surprised', t, ['earTwitch', 'tailSway'], {
      expression: 'surprise',
      gazeX: 0.9,
      gazeY: -0.15,
    });
    drawAnimatedVetNotCat(ctx, 225, catGroundY, 1.92, 1, reactPose);

    const sparkAlpha = clamp(1 - p / 0.24);
    ctx.save();
    ctx.globalAlpha = sparkAlpha;
    drawRays(ctx, 288, catGroundY - 336, P.gold, -0.35);
    ctx.restore();
  } else if (p < 0.72) {
    const moveP = easeInOut((p - 0.22) / 0.5);
    const catX = lerp(225, 460, moveP);
    const catPose = evaluateCatMotion(moveP < 0.65 ? 'runCycle' : 'walkCycle', t, ['earTwitch', 'tailSway'], {
      expression: 'alert',
      gazeX: 0.95,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(ctx, catX, catGroundY, 1.92, 1, catPose);
  } else {
    const reachP = clamp((p - 0.72) / 0.28);
    const catPose = evaluateCatMotion('pawReach', t, ['tailSway', 'earTwitch'], {
      expression: 'curiosity',
      phase: reachP,
      gazeX: 0.95,
      gazeY: -0.25,
    });
    drawAnimatedVetNotCat(ctx, 460, catGroundY, 1.92, 1, catPose);

    const qBob = Math.sin(t * 7) * 6;
    drawBrandIcon(ctx, 'question', 456, catGroundY - 412 + qBob, 64, {
      fill: P.gold,
      alpha: easeOut(reachP),
    });
  }
}

export function renderBathroomScene(
  ctx: CanvasRenderingContext2D,
  sceneId: BathroomSceneId,
  p: number,
  t: number,
  style: TextStyleSettings,
  totalDuration = 47.568938
): void {
  const font = FONT_STACKS[style.fontPreset] ?? FONT_STACKS.rounded;
  const scTxt = style.textScale || 1;
  const pulse = evaluateRetentionPulse(t);

  switch (sceneId) {
    // 1. HOOK (0.00–3.55s): Closer framing, architectural doorway, soft window light, expressive cat dash
    case 'T1_DOOR_PEEK': {
      const cam = evaluateCamera(
        {
          type: 'focusZoom',
          fromZoom: 1.07,
          toZoom: 1.19,
          focusX: 540,
          focusY: 990,
          fromPanX: -12,
          toPanX: 18,
        },
        p,
        t
      );

      // Layer 1: Background architectural hallway (0.48x parallax)
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: cam.parallaxOffsetX });
      renderWindowLight(ctx, -40, 120, 340, 1340, 290, 0.11, 'gold');
      drawWallFrameAsset(ctx, 138, 415, 212, 255, P.mint, 'paw');
      drawPlantAsset(ctx, 118, 1205, 1.06);
      ctx.restore();

      // Layer 2: Midground characters & architectural doorway (1.0x)
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);
      drawDoorCloseHookMidground(ctx, p, t, font, scTxt);
      ctx.restore();

      // Layer 3: Foreground framing foliage (1.26x parallax)
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'left', 1365, 0.84);
      ctx.restore();
      break;
    }

    // 2. EXTREME LOW-ANGLE CLOSE-UP (3.55–7.88s): Cat's paw reaching & tapping under closed bathroom door
    case 'T2_THREE_INSTINCTS': {
      const cam = evaluateCamera(
        {
          type: 'lowAngle',
          fromZoom: 1.08,
          toZoom: 1.21,
          focusX: 540,
          focusY: 1110,
          fromPanY: -8,
          toPanY: 14,
        },
        p,
        t
      );

      // Layer 1: Perspective tiled bathroom floor
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'tile', { withRug: false, panX: cam.parallaxOffsetX * 0.5, floorY: 1020 });
      ctx.restore();

      // Layer 2: Monumental beveled sky-blue bathroom door + warm under-door light spill + reaching paw
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      // Warm hallway light beam spilling onto bathroom perspective tiles
      const lightGrad = ctx.createLinearGradient(0, 1018, 0, 1480);
      lightGrad.addColorStop(0, 'rgba(251, 191, 36, 0.48)');
      lightGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.16)');
      lightGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lightGrad;
      ctx.beginPath();
      ctx.moveTo(116, 1024);
      ctx.lineTo(964, 1024);
      ctx.lineTo(1080, 1480);
      ctx.lineTo(0, 1480);
      ctx.closePath();
      ctx.fill();

      // Subtle brushed aluminum door threshold bar
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(108, 1018, 864, 14);
      ctx.strokeStyle = 'rgba(11, 47, 58, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(108, 1018, 864, 14);

      // Dark shadowed gap beneath door
      ctx.fillStyle = P.navy;
      ctx.fillRect(108, 956, 864, 68);

      // Curious glowing amber eyes peeking through the narrow gap
      const eyeShiftX = Math.sin(t * 2.3) * 18;
      const blinkGap = Math.abs(Math.sin(t * 0.9)) < 0.04 ? 0.15 : 1;
      for (const side of [-1, 1]) {
        const ex = 340 + side * 34 + eyeShiftX;
        const ey = 994;
        ctx.fillStyle = P.gold;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 16, 11 * blinkGap, 0, 0, Math.PI * 2);
        ctx.fill();
        if (blinkGap > 0.3) {
          ctx.fillStyle = P.navy;
          ctx.beginPath();
          ctx.ellipse(ex + Math.sin(t * 2.3) * 3, ey, 6, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = P.white;
          ctx.beginPath();
          ctx.arc(ex - 4 + Math.sin(t * 2.3) * 2, ey - 3, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Concentric tile-tap ripples synced to paw tap
      const tapCycle = (t * 2.6) % 1;
      const tapLift = tapCycle < 0.38 ? Math.sin((tapCycle / 0.38) * Math.PI) * 26 : 0;
      const reachLen = lerp(115, 238, easeOut(clamp(p * 1.7))) + Math.sin(t * 3.1) * 18;
      const swayX = Math.sin(t * 2.4) * 92;
      if (tapCycle > 0.36 && tapCycle < 0.85) {
        const rp = (tapCycle - 0.36) / 0.49;
        ctx.save();
        ctx.strokeStyle = `rgba(15, 118, 110, ${(1 - rp) * 0.58})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.ellipse(575 + swayX, 1020 + reachLen + 12, 55 + rp * 98, 18 + rp * 28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Articulated amber-and-white forearm & paw sweeping under door
      drawUnderDoorReachingPaw(ctx, 575, 1016, reachLen, swayX, tapLift);

      // Architectural door frame jambs + plinth blocks
      ctx.fillStyle = P.navy;
      ctx.fillRect(64, 40, 48, 996);
      ctx.fillRect(968, 40, 48, 996);
      ctx.fillStyle = '#08242D';
      ctx.fillRect(58, 986, 58, 50);
      ctx.fillRect(964, 986, 58, 50);

      // Soft vertical gradient on massive sky-blue door slab
      const slabGrad = ctx.createLinearGradient(112, 40, 968, 976);
      slabGrad.addColorStop(0, '#A8D0FE');
      slabGrad.addColorStop(0.6, P.sky);
      slabGrad.addColorStop(1, '#7DB5FA');
      ctx.fillStyle = slabGrad;
      ctx.fillRect(112, 40, 856, 934);
      ctx.lineWidth = 7;
      ctx.strokeStyle = P.ink;
      ctx.strokeRect(112, 40, 856, 934);

      // Lower recessed molded door panel + inner bevel highlight
      ctx.fillStyle = 'rgba(255, 248, 230, 0.5)';
      rr(ctx, 184, 330, 712, 520, 18);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 4;
      rr(ctx, 204, 350, 672, 480, 12);
      ctx.stroke();

      // Subtle door-bottom thickness lip shadow
      ctx.fillStyle = '#5F9BE8';
      ctx.fillRect(115, 956, 850, 15);

      // Brass/slate doorstop bumper
      ctx.fillStyle = P.slateMuted;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 5;
      rr(ctx, 120, 906, 52, 24, 9);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Layer 3: Foreground woven bathmat corner (1.26x parallax)
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      ctx.fillStyle = P.rugTeal;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 5;
      rr(ctx, 725, 1345, 410, 136, 34);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 248, 230, 0.35)';
      ctx.lineWidth = 4;
      rr(ctx, 745, 1363, 370, 100, 24);
      ctx.stroke();
      ctx.restore();

      renderEntryTransition(ctx, 'doorWipe', p, P.sky, 0.14);
      break;
    }

    // 3. STORY SCENE 1 (7.88–13.27s): Sunlit living room + animated Territory Map metaphor + scent particles
    case 'T3_TERRITORY_HOME': {
      const cam = evaluateCamera(
        {
          type: 'pan',
          fromZoom: 1.05,
          toZoom: 1.1,
          fromPanX: -44,
          toPanX: 44,
          focusX: 540,
          focusY: 970,
        },
        p,
        t
      );

      // Layer 1: Rich sunlit living room (arched curtained window, plush sofa, wall art)
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: cam.parallaxOffsetX });
      drawWindowAsset(ctx, 84, 330, 260, 345, {
        arched: true,
        withCurtains: true,
        castBeam: true,
        beamBottomY: 1320,
      });
      drawWallFrameAsset(ctx, 418, 560, 165, 190, P.gold, 'hills');
      drawSofaAsset(ctx, 86, 1148, 495, 225);
      ctx.restore();

      // Layer 2: Territory trail + architectural closed WC door + patrolling cat + scent graphic
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      drawDoorwayAsset(ctx, 745, 420, 300, 820, 0.0, font, { label: 'WC', textScale: scTxt });

      // Golden territory patrol trail along floor
      const trailProgress = clamp(p / 0.65);
      const trailEndX = lerp(140, 560, easeOut(trailProgress));
      ctx.save();
      ctx.strokeStyle = P.gold;
      ctx.lineWidth = 7;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.moveTo(110, 1285);
      ctx.quadraticCurveTo(340, 1255, trailEndX, 1280);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      for (let i = 0; i < 4; i++) {
        const px = 175 + i * 95;
        if (trailEndX > px + 24) {
          drawPaw(ctx, px, 1278 + (i % 2 === 0 ? -8 : 10), 0.42, P.gold, 0.68);
        }
      }

      if (p < 0.48) {
        const wp = easeInOut(p / 0.48);
        const catX = lerp(185, 495, wp);
        const pose = evaluateCatMotion('walkCycle', t, ['tailSway', 'earTwitch'], {
          expression: 'curiosity',
          gazeX: 0.85,
        });
        drawAnimatedVetNotCat(ctx, catX, 1285, 1.9, 1, pose);
      } else if (p < 0.74) {
        const sp = (p - 0.48) / 0.26;
        const pose = evaluateCatMotion('sniff', t, ['tailSway'], {
          expression: 'curiosity',
          phase: sp,
          gazeX: 0.7,
          gazeY: 0.5,
        });
        drawAnimatedVetNotCat(ctx, 510, 1285, 1.9, 1, pose);

        // v3.4 Scientific Motion Graphic: animated scentParticles metaphor
        renderScientificGraphic(
          ctx,
          {
            type: 'scentParticles',
            startTime: 0,
            endTime: 100,
            x: 660,
            y: 1125,
            scale: 1.15,
            color: P.teal,
            secondaryColor: P.gold,
            opacity: Math.sin(sp * Math.PI) * 0.95,
          },
          t
        );
      } else {
        const ap = (p - 0.74) / 0.26;
        const pose = evaluateCatMotion('headTilt', t, ['earTwitch', 'tailSway'], {
          expression: 'alert',
          gazeX: 1.0,
          gazeY: -0.25,
        });
        drawAnimatedVetNotCat(ctx, 510, 1285, 1.9, 1, pose);

        ctx.save();
        ctx.globalAlpha = easeOut(ap);
        drawRays(ctx, 738, 795, P.gold, 0.25);
        ctx.restore();
      }
      ctx.restore();

      // Layer 3: Foreground edge leaves
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'left', 1365, 0.78);
      ctx.restore();

      renderEntryTransition(ctx, 'objectWipe', p, P.teal, 0.14);
      drawTopBanner(ctx, '1. BÖLGE HİSSİ', P.navy, P.white, style, pulse.microPulse * 0.3);

      // v3.4 Minimalist animated Territory Floorplan Map (screen space, cleanly positioned under banner)
      drawTerritoryMapOverlay(ctx, 360, 260, 360, 146, p, t, font);
      break;
    }

    // 4. FOLLOW CAMERA (13.27–17.88s): Layered hallway + natural follow camera + neural attention link
    case 'T4_CLOSED_DOOR': {
      const followX = lerp(380, 620, easeInOut(p));
      const cam = evaluateCamera(
        {
          type: 'followCharacter',
          fromZoom: 1.07,
          toZoom: 1.14,
          focusX: followX,
          focusY: 1020,
        },
        p,
        t
      );

      // Layer 1: Scrolling layered hallway background
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: false, panX: cam.parallaxOffsetX });
      renderWindowLight(ctx, 180, 120, 260, 1340, 240, 0.09, 'gold');
      drawWallFrameAsset(ctx, 98, 420, 178, 224, P.sky, 'leaf');
      drawWallFrameAsset(ctx, 355, 420, 178, 224, P.mint, 'paw');
      drawCabinetAsset(ctx, 130, 1148, 225, 170);
      drawPlantAsset(ctx, 645, 1185, 0.96);
      ctx.restore();

      // Layer 2: Hallway bathroom door + walking owner + following cat (exact v3.3.1 spacing & door-handle IK)
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      const openPhase = evaluateInteractionPhase(p, {
        approachEnd: 0.68,
        reachEnd: 0.80,
        contactEnd: 0.96,
        releaseStart: 0.99,
      });
      const doorOpen = lerp(0.05, 0.52, openPhase.objectActionProgress);
      const t4Door = drawDoorwayAsset(ctx, 780, 410, 290, 845, doorOpen, font, {
        label: 'WC',
        textScale: scTxt,
      });

      const walkP = easeInOut(clamp(p / 0.78));
      const ownerX = lerp(475, 738, walkP);
      const ownerPose =
        p < 0.72
          ? evaluateHumanMotion('walk', t, ['blink'], walkP, 'relaxed')
          : evaluateHumanMotion('lookAtCat', t, ['blink'], (p - 0.72) / 0.28, 'curiosity');
      const t4Arm = chooseHumanArmForWorldTarget(ownerX, t4Door.doorHandle.x, 1);
      const t4HandleIK =
        openPhase.ikWeight > 0.01
          ? { worldTarget: t4Door.doorHandle, weight: openPhase.ikWeight, bendSign: 1 as const }
          : undefined;
      drawAnimatedVetNotHuman(ctx, ownerX, 1300, 1.62, 1, ownerPose, {
        nearArmIK: t4Arm === 'near' ? t4HandleIK : undefined,
        farArmIK: t4Arm === 'far' ? t4HandleIK : undefined,
      });

      const catX = lerp(160, 430, walkP);
      const catAnim = p < 0.5 ? 'walkCycle' : p < 0.80 ? 'runCycle' : 'pawReach';
      const catPose = evaluateCatMotion(catAnim, t, ['tailSway', 'earTwitch'], {
        expression: p < 0.80 ? 'curiosity' : 'alert',
        phase: p >= 0.80 ? clamp((p - 0.80) / 0.20) : undefined,
        gazeX: 0.95,
        gazeY: -0.15,
      });
      drawAnimatedVetNotCat(ctx, catX, 1298, 1.84, 1, catPose);

      // v3.4 subtle attention signal curve linking cat gaze to owner
      renderScientificGraphic(
        ctx,
        {
          type: 'neuralSignal',
          startTime: 0,
          endTime: 100,
          x: catX + 92,
          y: 1045,
          target: { x: ownerX - 48, y: 1005 },
          scale: 0.85,
          color: P.teal,
          secondaryColor: P.gold,
          opacity: 0.72,
        },
        t
      );

      ctx.restore();

      // Layer 3: Foreground passing foliage
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'right', 1375, 0.8);
      ctx.restore();

      renderEntryTransition(ctx, 'cameraPush', p, P.cream, 0.12);
      break;
    }

    // 5. STORY SCENE 2 (17.88–25.00s): Social bond — sunlit window, foreground IK petting hand, purr waves
    case 'T5_SOCIAL_BOND': {
      const cam = evaluateCamera(
        {
          type: 'closeUp',
          fromZoom: 1.12,
          toZoom: 1.22,
          focusX: 545,
          focusY: 1020,
        },
        p,
        t
      );

      // Layer 1: Warm home interior + sunlit arched window casting soft golden beam
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: cam.parallaxOffsetX });
      drawWindowAsset(ctx, 112, 345, 224, 305, {
        arched: true,
        withCurtains: true,
        castBeam: true,
        beamBottomY: 1360,
      });
      drawWallFrameAsset(ctx, 752, 430, 174, 206, P.gold, 'paw');
      renderSoftDirectionalLight(ctx, 545, 980, 440, 'rgba(251, 191, 36, 0.28)', 'rgba(167, 243, 208, 0.18)');
      ctx.restore();

      // Layer 2: Dynamic Layer Queue — owner body -> cat -> owner's FOREGROUND petting arm on catHead crown
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      const bendP = easeInOut(clamp(p * 2.1));
      const ownerX = 688;
      const ownerGroundY = 1320;
      const ownerScale = 1.86;
      const ownerPose = evaluateHumanMotion(
        p < 0.20 ? 'bendDown' : 'petCat',
        t,
        ['lookAtCat', 'blink'],
        bendP,
        'happiness'
      );

      const rubOffset = Math.sin(t * 2.4) * 16;
      const catX = 466 + rubOffset;
      const catGroundY = 1320;
      const catScale = 2.14;
      const catPose = evaluateCatMotion('legRub', t, ['tailSway', 'blink'], {
        expression: 'happiness',
        gazeX: 0.45,
        gazeY: -0.35,
      });

      const catAnchors = computeCatAnchors(catX, catGroundY, catScale, 1, catPose);
      const strokeSwayX = Math.sin(t * 4.8) * 14;
      const petTarget = {
        x: catAnchors.catHead.x + strokeSwayX,
        y: catAnchors.catHead.y + 4,
      };
      const petPhase = evaluateInteractionPhase(p, {
        approachEnd: 0.04,
        reachEnd: 0.20,
        contactEnd: 0.90,
        releaseStart: 0.95,
      });

      const layers = new DynamicLayerQueue();
      layers.add('characterBody', () => {
        drawAnimatedVetNotHuman(ctx, ownerX, ownerGroundY, ownerScale, -1, ownerPose, {
          skipNearArm: true,
        });
        drawAnimatedVetNotCat(ctx, catX, catGroundY, catScale, 1, catPose);
      });
      layers.add('foregroundInteractionLimbs', () => {
        drawHumanForegroundArmIK(ctx, ownerX, ownerGroundY, ownerScale, -1, ownerPose, 'near', {
          worldTarget: petTarget,
          weight: petPhase.ikWeight,
          bendSign: 1,
        });
      });
      layers.flush();

      // Uniform Brand Icon floating affection hearts
      for (let i = 0; i < 4; i++) {
        const hp = (t * 0.46 + i * 0.25) % 1;
        const hx = 495 + Math.sin(hp * Math.PI * 2 + i) * 64 + (i - 1.5) * 32;
        const hy = lerp(948, 545, hp);
        const hAlpha = Math.sin(hp * Math.PI) * 0.88;
        drawBrandIcon(ctx, 'heart', hx, hy, 30 + (i % 2) * 8, {
          fill: i % 2 === 0 ? P.gold : '#FB7185',
          alpha: hAlpha,
        });
      }

      // v3.4 subtle purr soundWave arcs near happy cat cheek
      renderScientificGraphic(
        ctx,
        {
          type: 'soundWave',
          startTime: 0,
          endTime: 100,
          x: catX - 74,
          y: 1068,
          angle: Math.PI,
          scale: 0.65,
          color: P.teal,
          secondaryColor: P.mint,
          opacity: 0.65,
        },
        t
      );

      ctx.restore();

      // Layer 3: Foreground framing foliage
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'left', 1390, 0.74);
      drawForegroundEdgeLeaves(ctx, 'right', 1390, 0.74);
      ctx.restore();

      renderEntryTransition(ctx, 'scientificFocusZoom', p, P.gold, 0.14);
      drawTopBanner(ctx, '2. GÜVEN BAĞI', P.teal, P.white, style, pulse.microPulse * 0.3);
      break;
    }

    // 6. STORY SCENE 3A (25.00–28.54s): Beveled subway tiles, mirror, towel rack, cool thermal map & stretch->lieDown
    case 'T6_BATHROOM_APPEAL': {
      const cam = evaluateCamera(
        {
          type: 'eyeLevel',
          fromZoom: 1.12,
          toZoom: 1.21,
          focusX: 540,
          focusY: 1055,
        },
        p,
        t
      );

      // Layer 1: Beveled subway ceramic bathroom backdrop + framed mirror + layered towel rack
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'tile', {
        withRug: false,
        panX: cam.parallaxOffsetX,
        wainscoting: true,
      });
      drawMirrorAsset(ctx, 718, 608, 162);
      drawTowelRackAsset(ctx, 138, 602, 224);
      ctx.restore();

      // Layer 2: Glossy cool tile floor shine + subtle thermal cool-zone map + stretching/resting cat
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      // Cool diagonal tile shimmer sweep
      const shimmerX = lerp(-180, W + 180, (t * 0.45) % 1);
      ctx.save();
      ctx.fillStyle = 'rgba(147, 197, 253, 0.2)';
      ctx.beginPath();
      ctx.moveTo(shimmerX, 1138);
      ctx.lineTo(shimmerX + 180, 1138);
      ctx.lineTo(shimmerX + 60, 1440);
      ctx.lineTo(shimmerX - 120, 1440);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // v3.4 Scientific Motion Graphic: clean minimal cool-tile temperatureMap directly under cat
      renderScientificGraphic(
        ctx,
        {
          type: 'temperatureMap',
          startTime: 0,
          endTime: 100,
          x: 530,
          y: 1272,
          scale: 1.38,
          opacity: 0.9,
        },
        t
      );

      // Subtle cool-air breeze ribbons floating above tiles
      ctx.save();
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.65)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const bx = 225 + i * 285;
        const by = 1130 - Math.sin(t * 2 + i) * 12;
        ctx.beginPath();
        ctx.moveTo(bx - 40, by);
        ctx.quadraticCurveTo(bx, by - 20, bx + 40, by);
        ctx.stroke();
      }
      ctx.restore();

      // 4-point cool sparkles on tiles
      const sparkles = [
        { x: 245, y: 1250, ph: 0 },
        { x: 830, y: 1210, ph: 1.7 },
        { x: 690, y: 1315, ph: 3.1 },
        { x: 350, y: 1170, ph: 4.5 },
      ];
      for (const sp of sparkles) {
        const wave = 0.5 + 0.5 * Math.sin(t * 4.2 + sp.ph);
        drawSparkle(ctx, sp.x, sp.y, 11 + wave * 11, P.sky, 0.4 + wave * 0.55);
      }

      if (p < 0.46) {
        const stretchPose = evaluateCatMotion('stretch', t, ['tailSway'], {
          expression: 'relaxed',
          phase: clamp(p / 0.46),
        });
        drawAnimatedVetNotCat(ctx, 530, 1265, 2.24, 1, stretchPose);
      } else {
        const restPose = evaluateCatMotion('lieDown', t, ['tailSway', 'blink'], {
          expression: 'relaxed',
        });
        drawAnimatedVetNotCat(ctx, 530, 1272, 2.28, 1, restPose);
      }

      // Subtle brand thermometer icon badge signaling cool floor temperature
      drawBrandIcon(ctx, 'thermometer', 826, 1138, 42, {
        fill: P.sky,
        withBadge: true,
        badgeFill: '#F0F9FF',
        alpha: 0.92,
      });
      ctx.restore();

      // Layer 3: Foreground woven teal bathmat corner
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      ctx.fillStyle = P.rugTeal;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 5;
      rr(ctx, -60, 1345, 330, 120, 32);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      renderEntryTransition(ctx, 'softMask', p, P.mint, 0.14);
      drawTopBanner(ctx, '3. BANYO ORTAMI', P.navy, P.white, style, pulse.microPulse * 0.3);
      break;
    }

    // 7. STORY SCENE 3B (28.54–32.96s): Upgraded porcelain vanity & gooseneck faucet + exact mouth-water contact
    case 'T6B_FAUCET_WATER': {
      const cam = evaluateCamera(
        {
          type: 'objectDetail',
          fromZoom: 1.05,
          toZoom: 1.16,
          focusX: 520,
          focusY: 940,
        },
        p,
        t
      );

      // Layer 1: Beveled ceramic backsplash tiles + subtle upper mirror hint
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'tile', {
        withRug: false,
        panX: cam.parallaxOffsetX * 0.5,
        wainscoting: true,
      });
      drawMirrorAsset(ctx, 845, 420, 148);
      ctx.restore();

      // Layer 2: Premium sink & chrome gooseneck faucet + animated stream + cat tracking & lapping
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      const faucetAnchors = drawSinkAndFaucetAsset(ctx, t, 392, 635, 1142);

      // Tiny splash sparkles at basin impact point
      drawSparkle(ctx, 355, 1106, 12 + Math.sin(t * 12) * 4, '#FFFFFF', 0.92);
      drawSparkle(ctx, 434, 1098, 10 + Math.cos(t * 12) * 4, P.sky, 0.85);

      const leadDropCycle = (t * 1.9) % 1;
      const gazeY = lerp(-0.55, 0.72, leadDropCycle * leadDropCycle);
      const drinkApproachP = easeInOut(clamp((p - 0.44) / 0.16));
      // Refined to 478px so tongue tip laps dead-center inside the shimmering water stream
      const catDrinkX = lerp(642, 478, drinkApproachP);
      const isDrinking = p >= 0.50;
      const catPose = !isDrinking
        ? evaluateCatMotion('headTilt', t, ['earTwitch', 'tailSway'], {
            expression: 'curiosity',
            gazeX: -0.92,
            gazeY,
          })
        : evaluateCatMotion('drinkWater', t, ['tailSway'], {
            expression: 'curiosity',
            phase: clamp((p - 0.50) / 0.50),
            gazeX: -0.95,
            gazeY: 0.45,
          });
      drawAnimatedVetNotCat(ctx, catDrinkX, 1152, 2.15, -1, catPose);

      // Real contact splashes & micro-droplets generated directly at the waterStream / catMouth anchor
      if (p >= 0.56) {
        const catAnchors = computeCatAnchors(catDrinkX, 1152, 2.15, -1, catPose);
        const contactPt = faucetAnchors.waterStreamAtY(catAnchors.catMouth.y);
        const lapWave = 0.5 + 0.5 * Math.sin(t * 14);
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = P.sky;
        ctx.lineWidth = 3;
        for (const [dx, dy, r] of [
          [-16 - lapWave * 10, -10 - lapWave * 8, 5.5],
          [14 + lapWave * 9, -14 - lapWave * 6, 4.8],
          [-10 - lapWave * 6, 12 + lapWave * 6, 4.2],
        ]) {
          ctx.beginPath();
          ctx.arc(contactPt.x + dx, contactPt.y + dy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        drawSparkle(ctx, contactPt.x, contactPt.y, 12 + lapWave * 5, '#FFFFFF', 0.94);
        ctx.restore();
      }

      ctx.restore();

      // Layer 3: Foreground soft porcelain rim reflection
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      rr(ctx, 110, 1365, 860, 34, 16);
      ctx.fill();
      ctx.restore();
      break;
    }

    // 8. EMOTIONAL PAYOFF (32.96–37.20s): Warm uncluttered trust moment — sunlit window, smiling owner & calm cat
    case 'T7_TRUST_SUMMARY': {
      const cam = evaluateCamera(
        {
          type: 'pullOut',
          fromZoom: 1.20,
          toZoom: 1.10,
          focusX: 540,
          focusY: 1005,
        },
        p,
        t
      );

      // Layer 1: Warm home interior + sunlit arched window + soft mint circle
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: cam.parallaxOffsetX });
      drawWindowAsset(ctx, 120, 315, 232, 312, {
        arched: true,
        withCurtains: true,
        castBeam: true,
        beamBottomY: 1350,
      });
      drawWallFrameAsset(ctx, 755, 388, 175, 215, P.gold, 'leaf');

      ctx.fillStyle = 'rgba(167, 243, 208, 0.46)';
      ctx.beginPath();
      ctx.arc(540, 880, 395, 0, Math.PI * 2);
      ctx.fill();
      drawSparkle(ctx, 255, 625, 22, P.gold, 0.82);
      drawSparkle(ctx, 830, 595, 20, P.gold, 0.78);
      ctx.restore();

      // Layer 2: Relaxed smiling owner & calm seated cat side by side
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      const ownerPose = evaluateHumanMotion('lookAtCat', t, ['idleBreathing', 'blink'], p, 'happiness');
      drawAnimatedVetNotHuman(ctx, 690, 1315, 1.80, -1, ownerPose);

      const catPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
        expression: 'relaxed',
        gazeX: 0.7,
        gazeY: -0.45,
      });
      drawAnimatedVetNotCat(ctx, 385, 1315, 2.12, 1, catPose);

      // Warm floating Brand Icon heart linking the pair
      const heartBob = Math.sin(t * 2.8) * 10;
      drawBrandIcon(ctx, 'heart', 535, 795 + heartBob, 48, { fill: P.gold });

      ctx.restore();

      // Layer 3: Foreground corner plant
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'right', 1380, 0.78);
      ctx.restore();
      break;
    }

    // 9. CLINICAL WARNING (37.20–43.07s): Sudden clinginess / restlessness / vocalizing alert + warningPulse & soundWave
    case 'T8_WATCH_CHANGES': {
      const cam = evaluateCamera(
        {
          type: 'subtleShake',
          fromZoom: 1.05,
          toZoom: 1.11,
          focusX: 520,
          focusY: 1020,
          shakeAmp: 2.0,
        },
        p,
        t
      );

      // Layer 1: Calm cream interior with gentle warm attention glow behind cat
      ctx.save();
      applyCameraTransform(ctx, cam, 0.48);
      drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: cam.parallaxOffsetX });
      drawWallFrameAsset(ctx, 128, 420, 180, 218, P.sky, 'hills');
      renderSoftDirectionalLight(ctx, 405, 1080, 355, 'rgba(239, 68, 68, 0.16)', 'rgba(251, 191, 36, 0.12)');
      ctx.restore();

      // Layer 2: Vocalizing/uncomfortable cat (Feline Grimace cues) + attentive worried owner
      ctx.save();
      applyCameraTransform(ctx, cam, 1.0);

      const catPose = evaluateCatMotion('sit', t, ['earTwitch', 'tailSway'], {
        expression: 'discomfort',
        gazeX: 0.75,
        gazeY: -0.35,
      });
      drawAnimatedVetNotCat(ctx, 400, 1300, 2.04, 1, catPose);

      // v3.4 Scientific Motion Graphic: rhythmic vocalization soundWave arcs
      renderScientificGraphic(
        ctx,
        {
          type: 'soundWave',
          startTime: 0,
          endTime: 100,
          x: 505,
          y: 1018,
          angle: -0.08,
          scale: 1.05,
          color: P.red,
          secondaryColor: P.gold,
          opacity: 0.92,
        },
        t
      );

      const ownerPose = evaluateHumanMotion('thinking', t, ['lookAtCat', 'blink'], p, 'worry');
      drawAnimatedVetNotHuman(ctx, 720, 1300, 1.66, -1, ownerPose);

      // v3.4 Scientific Motion Graphic: pulsing warning ring + Brand Icon warning badge
      renderScientificGraphic(
        ctx,
        {
          type: 'warningPulse',
          startTime: 0,
          endTime: 100,
          x: 642,
          y: 760,
          scale: 0.9,
          color: P.red,
          opacity: 0.85,
        },
        t
      );
      const badgeScale = 1 + Math.sin(t * 5.2) * 0.05;
      drawBrandIcon(ctx, 'warning', 642, 760, 56 * badgeScale, {
        fill: P.red,
        withBadge: true,
        badgeFill: '#FFF8E6',
      });

      ctx.restore();

      // Layer 3: Foreground left framing leaf
      ctx.save();
      applyCameraTransform(ctx, cam, 1.26);
      drawForegroundEdgeLeaves(ctx, 'left', 1390, 0.72);
      ctx.restore();

      renderEntryTransition(ctx, 'focusTransition', p, P.gold, 0.12);
      drawTopBanner(ctx, 'NE ZAMAN DİKKAT?', P.red, P.white, style, pulse.microPulse * 0.35);
      break;
    }

    // 10. CLOSING + SEAMLESS LOOP BRIDGE (43.07–47.57s): Full Vet Clinic Composition + examTable anchor + safe zone
    case 'T9_VET_CLOSING': {
      const closing = getClosingTemplate('normalBehavior');
      const loopW = getLoopTransitionWeight(t, totalDuration, true, 1.35);
      const cam = evaluateCamera(
        {
          type: 'centerFocus',
          fromZoom: 1.0,
          toZoom: 1.05,
          focusX: 540,
          focusY: 940,
        },
        p,
        t
      );

      const safeZones = computeDynamicSafeZones(true);
      const vetGroundY = safeZones.maxCharacterGroundY - 14; // 1212px -> clean ~84px clearance above closing subtitle box

      // Vet clinic closing layer (fades cleanly into the opening v3.4 doorway frame — zero black frames)
      if (loopW < 0.99) {
        ctx.save();
        ctx.globalAlpha = 1 - loopW;
        applyCameraTransform(ctx, cam, 0.48);
        drawRoomBackdropAsset(ctx, W, H, 'clinic', {
          withRug: false,
          panX: cam.parallaxOffsetX * 0.4,
          floorY: 1125,
        });

        // Overhead clinic equipment & subtle medical cross halo
        drawClinicCabinetAsset(ctx, 118, 355, 250, 152);
        drawPatientMonitorAsset(ctx, 736, 405, 206, 136, t);
        drawExamLampAsset(ctx, 648, 0, 290, true);

        ctx.fillStyle = 'rgba(167, 243, 208, 0.42)';
        ctx.beginPath();
        ctx.arc(495, 760, 255, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(15, 118, 110, 0.12)';
        rr(ctx, 474, 596, 42, 130, 10);
        ctx.fill();
        rr(ctx, 430, 640, 130, 42, 10);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = 1 - loopW;
        applyCameraTransform(ctx, cam, 1.0);

        // Polished Vet Not veterinarian on left + stainless exam table with cat anchored directly on surface!
        drawAnimatedVetNotVet(ctx, 368, vetGroundY, 1.48, t);
        const examAnchor = drawExamTableAsset(ctx, 718, vetGroundY, 336, 178);
        const calmCatPose = evaluateCatMotion('sit', t, ['tailSway', 'blink'], {
          expression: 'relaxed',
          gazeX: -0.78,
          gazeY: -0.12,
        });
        drawAnimatedVetNotCat(ctx, examAnchor.x + 8, examAnchor.y + 4, 1.48, -1, calmCatPose);

        // Subtle check icon badge symbolizing healthy regular checkup
        drawBrandIcon(ctx, 'check', 548, 695 + Math.sin(t * 2.5) * 5, 44, {
          fill: P.mint,
          alpha: 0.92,
        });
        ctx.restore();
      }

      // Seamless loop bridge matching v3.4 T1_DOOR_PEEK opening frame
      if (loopW > 0.01) {
        ctx.save();
        ctx.globalAlpha = loopW;
        drawRoomBackdropAsset(ctx, W, H, 'wood', { withRug: true, panX: -12 });
        renderWindowLight(ctx, -40, 120, 340, 1340, 290, 0.11, 'gold');
        drawWallFrameAsset(ctx, 138, 415, 212, 255, P.mint, 'paw');
        drawPlantAsset(ctx, 118, 1185, 1.04);
        drawDoorCloseHookMidground(ctx, 0.0, t, font, scTxt, lerp(vetGroundY + 12, 1242, loopW));
        drawForegroundEdgeLeaves(ctx, 'left', 1365, 0.84);
        ctx.restore();
      }

      // Mandatory concise editorial disclaimer (ALWAYS preserved even during loop bridge)
      ctx.save();
      ctx.fillStyle = 'rgba(11, 47, 58, 0.94)';
      rr(ctx, 86, 1510, 908, 86, 20);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = P.cream;
      ctx.stroke();
      drawFit(ctx, closing.disclaimerTr, 540, 1554, 855, 700, 22, P.cream, font, scTxt);
      ctx.restore();
      break;
    }
  }
}


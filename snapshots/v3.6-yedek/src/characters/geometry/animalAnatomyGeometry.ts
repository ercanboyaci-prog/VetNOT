/**
 * Vet Not V3.6.2 — Organic Feline & Canine Anatomy Geometry Engine
 *
 * Reconstructs VETNOT_CAT_01 and VETNOT_DOG_01 with:
 * - Sculpted S-curve anatomical spines (pelvis -> lumbar tuck -> thoracic back -> scapula -> integrated neck -> head)
 * - True digitigrade forelimbs (shoulder -> backward elbow -> carpus -> plump 3-toe paw)
 * - True digitigrade hindlimbs (hip -> muscular femur thigh -> forward stifle/knee -> backward tarsus/hock -> paw)
 * - Distinct posture deformations (sit, walk, run, stretch bow, drink, lieDown, playBow, headTilt)
 * - Reference-faithful heads (cat wide cheek tufts & pink cupped ears; dog LONG floppy teardrop ears & sculpted forward cream muzzle!)
 * - Dual dog modes: `naturalQuadruped` (default) and `anthropomorphicMascot` (optional).
 */

import { evaluateAnimalActing, type AnimalActingPose } from '../animations/actingEngine';
import { resolveExpression, type MouthShape } from '../expressions/expressionSystem';

function getAnimalMouthMetrics(mouth: MouthShape): { open: number; curve: number; tongue: boolean } {
  switch (mouth) {
    case 'catOpenHappy':
    case 'openSmile':
      return { open: 0.86, curve: 0.9, tongue: true };
    case 'pant':
      return { open: 0.82, curve: 0.7, tongue: true };
    case 'bark':
    case 'openSurprised':
    case 'felineMeow':
      return { open: 0.74, curve: -0.05, tongue: false };
    case 'smile':
    case 'reassuringSmile':
    case 'catW':
      return { open: 0.0, curve: 0.78, tongue: false };
    case 'slightFrown':
      return { open: 0.0, curve: -0.55, tongue: false };
    case 'seriousLine':
    case 'tenseClosed':
      return { open: 0.0, curve: -0.2, tongue: false };
    default:
      return { open: 0.0, curve: 0.35, tongue: false };
  }
}
import { transformAnchor, type AnimalWorldAnchors } from '../interactions/characterAnchors';
import type {
  CharacterQuality,
  CharacterView,
  DogAppearanceMode,
} from '../registry/characterRegistry';
import { drawPremiumEye } from '../renderers/eyeRenderer';
import {
  applyContourStyle,
  buildSpineEnvelopePoints,
  clamp,
  drawOrganicGroundShadow,
  fillClippedRimLight,
  fillVolumetricGradient,
  lerpPt,
  normVec,
  rightNormal,
  sampleCubicSpine,
  traceSmoothClosedContour,
  traceTaperedRibbon,
  type EnvelopeSection,
  type Pt,
} from './characterGeometryEngine';

export interface CatDrawV362Params {
  x: number;
  groundY: number;
  scale?: number;
  view?: CharacterView;
  animation?: string;
  expression?: string;
  t?: number;
  quality?: CharacterQuality;
  lookX?: number;
  lookY?: number;
}

export interface DogDrawV362Params {
  x: number;
  groundY: number;
  scale?: number;
  view?: CharacterView;
  animation?: string;
  expression?: string;
  mode?: DogAppearanceMode;
  t?: number;
  quality?: CharacterQuality;
  lookX?: number;
  lookY?: number;
}

// ============================================================================
// SHARED DIGITIGRADE LIMB & PLUMP PAW HELPERS
// ============================================================================

function drawPlumpAnimalPaw(
  ctx: CanvasRenderingContext2D,
  center: Pt,
  rx: number,
  ry: number,
  hi: string,
  base: string,
  sh: string,
  facing = 1
): void {
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.scale(facing, 1);
  ctx.beginPath();
  ctx.moveTo(-rx * 0.85, ry * 0.45);
  ctx.bezierCurveTo(-rx, -ry * 0.55, -rx * 0.3, -ry, rx * 0.28, -ry * 0.92);
  ctx.bezierCurveTo(rx * 0.98, -ry * 0.78, rx * 1.12, 0, rx * 0.92, ry * 0.55);
  ctx.quadraticCurveTo(0, ry * 0.85, -rx * 0.85, ry * 0.45);
  ctx.closePath();
  fillVolumetricGradient(ctx, -rx, -ry, rx, ry, hi, base, sh);
  applyContourStyle(ctx, 'mid');
  ctx.stroke();

  // Soft 2 toe cushion crease lines
  applyContourStyle(ctx, 'crease');
  ctx.beginPath();
  ctx.moveTo(rx * 0.12, -ry * 0.12);
  ctx.quadraticCurveTo(rx * 0.18, ry * 0.35, rx * 0.14, ry * 0.62);
  ctx.moveTo(rx * 0.54, -ry * 0.08);
  ctx.quadraticCurveTo(rx * 0.60, ry * 0.34, rx * 0.54, ry * 0.56);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a 3-joint digitigrade limb (e.g. hip -> stifle/knee -> hock/tarsus -> paw,
 * or shoulder -> elbow -> carpus -> paw) as ONE continuous organic tapered silhouette!
 */
function drawDigitigradeLimb(
  ctx: CanvasRenderingContext2D,
  j0: Pt,
  j1: Pt,
  j2: Pt,
  j3: Pt,
  widths: [number, number, number, number],
  colors: { hi: string; base: string; sh: string; stripe?: string; pawHi: string; paw: string; pawSh: string },
  pawRx = 11.5,
  pawRy = 6.8
): void {
  const chain: Pt[] = [j0, lerpPt(j0, j1, 0.5), j1, lerpPt(j1, j2, 0.5), j2, lerpPt(j2, j3, 0.55), j3];
  const ws = [
    widths[0],
    (widths[0] * 0.62 + widths[1] * 0.38) * 1.06,
    widths[1],
    (widths[1] + widths[2]) * 0.5,
    widths[2],
    (widths[2] * 0.55 + widths[3] * 0.45),
    widths[3],
  ];

  const minX = Math.min(j0.x, j1.x, j2.x, j3.x) - widths[0] - 4;
  const maxX = Math.max(j0.x, j1.x, j2.x, j3.x) + widths[0] + 4;
  const minY = Math.min(j0.y, j1.y, j2.y, j3.y) - widths[0];
  const maxY = Math.max(j0.y, j1.y, j2.y, j3.y) + 8;

  traceTaperedRibbon(ctx, chain, ws, true);
  fillVolumetricGradient(ctx, minX, minY, maxX, maxY, colors.hi, colors.base, colors.sh);

  if (colors.stripe) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = colors.stripe;
    ctx.lineWidth = 4.6;
    for (const seg of [
      { a: j0, b: j1, t: 0.45 },
      { a: j1, b: j2, t: 0.52 },
    ]) {
      const c = lerpPt(seg.a, seg.b, seg.t);
      const tan = normVec(seg.b.x - seg.a.x, seg.b.y - seg.a.y);
      const nrm = rightNormal(tan.x, tan.y);
      ctx.beginPath();
      ctx.moveTo(c.x - nrm.x * 22, c.y - nrm.y * 22);
      ctx.lineTo(c.x + nrm.x * 22, c.y + nrm.y * 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  traceTaperedRibbon(ctx, chain, ws, true);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  drawPlumpAnimalPaw(ctx, { x: j3.x + 3.2, y: j3.y }, pawRx, pawRy, colors.pawHi, colors.paw, colors.pawSh);
}

// ============================================================================
// VETNOT_CAT_01 — ORGANIC FELINE RECONSTRUCTION
// ============================================================================

const CAT_PAL = {
  furHi: '#A9B2C2',
  fur: '#8A94A6',
  furSh: '#677183',
  furBack: '#727C8E',
  stripe: '#50596A',
  whiteHi: '#FFFFFF',
  white: '#F5F7FA',
  whiteSh: '#D4DCE6',
  pink: '#F9A8B4',
  pinkSh: '#E57F90',
  iris: '#A3D977',
  irisIn: '#D0F0A8',
  collar: '#0F766E',
  collarSh: '#094E48',
  goldHi: '#FDE68A',
  gold: '#FBBF24',
  goldSh: '#D97706',
};

function drawOrganicCatEar(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  rot: number,
  scaleX: number,
  showInner: boolean
): void {
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(rot);
  ctx.scale(scaleX, 1);

  // Large cupped triangular-rounded feline ear
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.bezierCurveTo(-18, -12, -10, -32, 0, -37);
  ctx.bezierCurveTo(10, -31, 17, -11, 14, 7);
  ctx.quadraticCurveTo(0, 11, -14, 6);
  ctx.closePath();
  fillVolumetricGradient(ctx, -14, -36, 14, 8, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  if (showInner) {
    ctx.beginPath();
    ctx.moveTo(-8.5, 4);
    ctx.bezierCurveTo(-11, -9, -5.5, -24, 0.5, -28);
    ctx.bezierCurveTo(6.5, -22, 10, -8, 8.2, 4.5);
    ctx.quadraticCurveTo(0, 7.2, -8.5, 4);
    ctx.closePath();
    fillVolumetricGradient(ctx, -8, -26, 8, 6, '#FCCAD2', CAT_PAL.pink, CAT_PAL.pinkSh);
    applyContourStyle(ctx, 'inner', 'rgba(130, 58, 72, 0.42)');
    ctx.stroke();

    // Soft white ear-base fur tuft
    ctx.fillStyle = CAT_PAL.white;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.quadraticCurveTo(-3, -1, 1, 5);
    ctx.quadraticCurveTo(-4, 7, -10, 4);
    ctx.fill();
  }
  ctx.restore();
}

export function drawOrganicCatHead(
  ctx: CanvasRenderingContext2D,
  mode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back',
  pose: AnimalActingPose,
  expression: string,
  quality: CharacterQuality,
  lookX = 0,
  lookY = 0
): void {
  const expr = resolveExpression('feline', expression);
  const mouthM = getAnimalMouthMetrics(expr.mouth);
  const earFlop = expr.earFlatten * 0.42;
  const eyeOpen = clamp(expr.eyeOpen * pose.blinkOpen, 0, 1.15);

  ctx.save();

  if (mode === 'back' || mode === 'rearThreeQuarter') {
    drawOrganicCatEar(ctx, -21, -20, -0.34 - earFlop, 1, false);
    drawOrganicCatEar(ctx, 21, -20, 0.34 + earFlop, -1, false);

    // Wide plush feline cranium with cheek tufts from rear
    const pts: Pt[] = [
      { x: 0, y: -32 },
      { x: 24, y: -24 },
      { x: 35, y: -2 },
      { x: 40, y: 11 }, // cheek fluff
      { x: 26, y: 24 },
      { x: 0, y: 28 },
      { x: -26, y: 24 },
      { x: -40, y: 11 },
      { x: -35, y: -2 },
      { x: -24, y: -24 },
    ];
    traceSmoothClosedContour(ctx, pts, 0.45);
    fillVolumetricGradient(ctx, -34, -32, 34, 28, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = CAT_PAL.stripe;
    for (const sx of [-11, 0, 11]) {
      ctx.beginPath();
      ctx.ellipse(sx, -22, 4.2, 16, sx * 0.015, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    traceSmoothClosedContour(ctx, pts, 0.45);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'side') {
    // Far ear slightly ahead & behind brow
    drawOrganicCatEar(ctx, 4, -22, 0.16 + earFlop, 0.88, true);

    // Sculpted side feline head facing RIGHT (+x): domed brow, cute forward white muzzle, plush rear cheek tuft
    const traceSideCatHead = () => {
      ctx.beginPath();
      ctx.moveTo(-6, -30);
      ctx.bezierCurveTo(16, -30, 29, -18, 30, -2); // forehead
      ctx.bezierCurveTo(38, 1, 44, 6, 43, 12.5); // projecting muzzle bridge
      ctx.bezierCurveTo(42, 18.5, 36, 23.5, 25, 25.5); // soft chin
      ctx.bezierCurveTo(12, 28.5, -14, 27.5, -27, 16); // jaw
      ctx.bezierCurveTo(-36, 14, -38, 9, -31, 5); // rear cheek fluff spike
      ctx.bezierCurveTo(-35, -12, -24, -29, -6, -30); // cranium
      ctx.closePath();
    };
    traceSideCatHead();
    fillVolumetricGradient(ctx, -30, -30, 40, 26, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);

    // Clipped white muzzle + tabby stripes
    ctx.save();
    ctx.clip();
    ctx.fillStyle = CAT_PAL.white;
    ctx.beginPath();
    ctx.ellipse(27, 16, 22, 14, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CAT_PAL.stripe;
    for (const [sx, sy, rot] of [
      [-6, -24, 0.3],
      [6, -24, 0.45],
      [-20, 6, -0.25],
    ]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12, 4.2, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    traceSideCatHead();
    fillClippedRimLight(ctx, -2, 1.6, 'rgba(255, 255, 255, 0.34)', 2.4);
    traceSideCatHead();
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Near ear sitting organically on skull
    drawOrganicCatEar(ctx, -10, -21, -0.18 - earFlop, 1, true);

    // Big yellow-green 10-layer eye
    drawPremiumEye(ctx, {
      cx: 17,
      cy: -1,
      rx: 9.2,
      ry: 10.6,
      irisColor: CAT_PAL.iris,
      irisInnerColor: CAT_PAL.irisIn,
      species: 'feline',
      openAmount: eyeOpen,
      upperLidDroop: expr.upperLidDroop,
      upperLidTilt: expr.upperLidTilt,
      lowerLidLift: expr.lowerLidLift,
      closedMode: expr.closedMode,
      pupilScale: expr.pupilScale,
      lookX: clamp(0.28 + lookX * 0.3, -0.2, 0.5),
      lookY: clamp(lookY * 0.35, -0.4, 0.4),
      quality,
    });

    // Cute pink side nose
    ctx.fillStyle = CAT_PAL.pink;
    ctx.beginPath();
    ctx.ellipse(41.5, 8.2, 4.4, 3.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();

    // Smile line / open mouth / lapping tongue
    if (pose.animation === 'drink') {
      ctx.fillStyle = '#F0758A';
      ctx.beginPath();
      ctx.ellipse(37, 23, 5.2, 8.5, 0.28, 0, Math.PI * 2);
      ctx.fill();
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    } else {
      applyContourStyle(ctx, 'mid');
      ctx.beginPath();
      ctx.moveTo(40.5, 13.5);
      ctx.quadraticCurveTo(34, 18.5 + mouthM.curve * 3.5, 26, 15.2);
      ctx.stroke();
    }

    // Crisp side whiskers
    applyContourStyle(ctx, 'inner', 'rgba(19, 42, 53, 0.65)');
    for (const [wy, ang] of [
      [11, -0.12],
      [14, 0.04],
      [17, 0.18],
    ]) {
      ctx.beginPath();
      ctx.moveTo(31, wy);
      ctx.quadraticCurveTo(44, wy + ang * 22, 55, wy + ang * 44);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // FRONT & 3/4 FRONT SCULPTED PLUSH FELINE HEAD
  const is34 = mode === 'threeQuarter';
  const shiftX = is34 ? 6.5 : 0;

  drawOrganicCatEar(ctx, -23 + shiftX * 0.2, -20, -0.34 - earFlop + pose.earLeftRot, 1, true);
  drawOrganicCatEar(ctx, 23 + shiftX * 0.1, -20, 0.32 + earFlop + pose.earRightRot, -1, true);

  // Wide plush head with fluffy twin cheek tufts (matches cat-01.png!)
  const traceFrontCatHead = () => {
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.bezierCurveTo(22, -31, 35, -18, 36, -1);
    ctx.lineTo(43, 5); // upper right cheek tuft
    ctx.lineTo(38, 10);
    ctx.lineTo(42, 16); // lower right cheek tuft
    ctx.bezierCurveTo(32, 26, 16, 30, shiftX * 0.5, 30.5);
    ctx.bezierCurveTo(-16, 30, -32, 26, -42, 16); // lower left cheek tuft
    ctx.lineTo(-38, 10);
    ctx.lineTo(-43, 5); // upper left cheek tuft
    ctx.lineTo(-36, -1);
    ctx.bezierCurveTo(-35, -18, -22, -31, 0, -31);
    ctx.closePath();
  };
  traceFrontCatHead();
  fillVolumetricGradient(ctx, -38, -32, 38, 30, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);

  // Clipped white blaze, white lower cheeks & tabby M-stripes
  ctx.save();
  ctx.clip();

  // White nose-bridge blaze & plush white cheeks/muzzle (exact cat-01 pattern!)
  ctx.fillStyle = CAT_PAL.white;
  ctx.beginPath();
  ctx.moveTo(shiftX, -8);
  ctx.bezierCurveTo(shiftX + 14, 0, 38, 2, 45, 16);
  ctx.lineTo(45, 36);
  ctx.lineTo(-45, 36);
  ctx.lineTo(-45, 16);
  ctx.bezierCurveTo(-38, 2, shiftX - 14, 0, shiftX, -8);
  ctx.closePath();
  ctx.fill();

  // Soft curved forehead tabby M-stripes
  ctx.fillStyle = CAT_PAL.stripe;
  for (const [dx, w, h, rot] of [
    [-11, 3.6, 15, -0.22],
    [0, 4.0, 17, 0],
    [11, 3.6, 15, 0.22],
  ]) {
    ctx.beginPath();
    ctx.ellipse(shiftX * 0.65 + dx, -23, w, h, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  // Temple stripes
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 32, -5, 10, 3.6, dir * 0.28, 0, Math.PI * 2);
    ctx.ellipse(dir * 34, 3, 9, 3.2, dir * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  traceFrontCatHead();
  fillClippedRimLight(ctx, 2, 1.5, 'rgba(255, 255, 255, 0.36)', 2.4);
  traceFrontCatHead();
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Expressive large yellow-green 10-layer eyes
  const lx = is34 ? -8.5 : -15.2;
  const rx = is34 ? 19.2 : 15.2;
  drawPremiumEye(ctx, {
    cx: lx,
    cy: -1.5,
    rx: is34 ? 10.6 : 10.2,
    ry: 11.4,
    irisColor: CAT_PAL.iris,
    irisInnerColor: CAT_PAL.irisIn,
    species: 'feline',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.14 : 0) + lookX * 0.32, -0.45, 0.45),
    lookY: clamp(lookY * 0.35, -0.4, 0.4),
    quality,
  });
  drawPremiumEye(ctx, {
    cx: rx,
    cy: -1.5,
    rx: is34 ? 9.4 : 10.2,
    ry: 11.2,
    irisColor: CAT_PAL.iris,
    irisInnerColor: CAT_PAL.irisIn,
    species: 'feline',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.14 : 0) + lookX * 0.32, -0.45, 0.45),
    lookY: clamp(lookY * 0.35, -0.4, 0.4),
    quality,
  });

  // Subtle expressive brow arcs (shows Feline Grimace / alert / worried clearly)
  if (Math.abs(expr.browTilt) > 0.12 || Math.abs(expr.browLift) > 0.18) {
    const bt = expr.browTilt * 6.5;
    const by = -14.8 - expr.browLift * 2.8;
    applyContourStyle(ctx, 'mid', '#323B48');
    ctx.beginPath();
    ctx.moveTo(lx - 7, by - bt);
    ctx.quadraticCurveTo(lx, by - 2.2, lx + 7, by + bt);
    ctx.moveTo(rx - 7, by + bt);
    ctx.quadraticCurveTo(rx, by - 2.2, rx + 7, by - bt);
    ctx.stroke();
  }

  // Sculpted white ω muzzle pads + pink inverted triangle nose
  const nx = shiftX;
  const ny = 8.4;
  ctx.fillStyle = CAT_PAL.pink;
  ctx.beginPath();
  ctx.moveTo(nx - 5.4, ny - 2.4);
  ctx.quadraticCurveTo(nx, ny - 3.6, nx + 5.4, ny - 2.4);
  ctx.quadraticCurveTo(nx + 4.2, ny + 2.8, nx, ny + 3.6);
  ctx.quadraticCurveTo(nx - 4.2, ny + 2.8, nx - 5.4, ny - 2.4);
  ctx.closePath();
  ctx.fill();
  applyContourStyle(ctx, 'inner');
  ctx.stroke();

  // Open happy feline mouth (with subtle tiny canines & coral tongue) or soft ω smile
  if (mouthM.open > 0.34) {
    const mh = 6.5 + mouthM.open * 7.8;
    ctx.fillStyle = '#5E1A22';
    ctx.beginPath();
    ctx.moveTo(nx - 10.5, ny + 6.5);
    ctx.quadraticCurveTo(nx, ny + 4.8, nx + 10.5, ny + 6.5);
    ctx.bezierCurveTo(nx + 9, ny + 6.5 + mh, nx - 9, ny + 6.5 + mh, nx - 10.5, ny + 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F27D8F';
    ctx.beginPath();
    ctx.ellipse(nx, ny + 6.5 + mh * 0.68, 6.2, mh * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute tiny white feline canines
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(nx - 7.5, ny + 6.2);
    ctx.lineTo(nx - 5.8, ny + 9.4);
    ctx.lineTo(nx - 4.2, ny + 6.2);
    ctx.moveTo(nx + 4.2, ny + 6.2);
    ctx.lineTo(nx + 5.8, ny + 9.4);
    ctx.lineTo(nx + 7.5, ny + 6.2);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();
  }

  // Soft ω whisker pad smile line
  applyContourStyle(ctx, 'mid');
  ctx.beginPath();
  ctx.moveTo(nx, ny + 3.5);
  ctx.lineTo(nx, ny + 6.2);
  ctx.moveTo(nx - 11.5, ny + 6.2 - mouthM.curve * 2.2);
  ctx.quadraticCurveTo(nx - 5.6, ny + 10.6 + mouthM.curve * 2.2, nx, ny + 6.2);
  ctx.quadraticCurveTo(nx + 5.6, ny + 10.6 + mouthM.curve * 2.2, nx + 11.5, ny + 6.2 - mouthM.curve * 2.2);
  ctx.stroke();

  // Delicate curved whiskers
  applyContourStyle(ctx, 'inner', 'rgba(19, 42, 53, 0.58)');
  for (const dir of [-1, 1]) {
    for (const [dy, tilt] of [
      [-1, -0.15],
      [2.5, 0.02],
      [6, 0.16],
    ]) {
      const sx = nx + dir * 20;
      const sy = ny + 5 + dy;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + dir * 14, sy + tilt * 16, sx + dir * 27, sy + tilt * 34);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawCatCollarAndMedallion(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  rot: number,
  showMedallion: boolean,
  medShiftX = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  ctx.fillStyle = CAT_PAL.collar;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  applyContourStyle(ctx, 'mid');
  ctx.stroke();

  if (showMedallion) {
    const mx = medShiftX;
    const my = 11.5;
    ctx.beginPath();
    ctx.arc(mx, my, 8.2, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, mx - 7, my - 7, mx + 7, my + 7, CAT_PAL.goldHi, CAT_PAL.gold, CAT_PAL.goldSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();

    // Subtle engraved paw inside gold medallion
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.ellipse(mx, my + 1.4, 2.7, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [tx, ty] of [
      [-2.3, -1.5],
      [0, -2.5],
      [2.3, -1.5],
    ]) {
      ctx.beginPath();
      ctx.arc(mx + tx, my + ty, 0.95, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFluffyCatTail(
  ctx: CanvasRenderingContext2D,
  base: Pt,
  mid1: Pt,
  mid2: Pt,
  tip: Pt
): void {
  const pts = [base, lerpPt(base, mid1, 0.5), mid1, lerpPt(mid1, mid2, 0.5), mid2, lerpPt(mid2, tip, 0.55), tip];
  const ws = [8.2, 9.2, 10.2, 11.2, 11.8, 12.2, 9.6];

  traceTaperedRibbon(ctx, pts, ws, true);
  fillVolumetricGradient(ctx, Math.min(base.x, tip.x) - 12, Math.min(base.y, tip.y) - 12, Math.max(base.x, tip.x) + 12, Math.max(base.y, tip.y) + 12, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);

  // Clipped tabby tail rings + fluffy white tail tip!
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = CAT_PAL.stripe;
  ctx.lineWidth = 5.4;
  for (const idx of [1, 3, 4]) {
    const c = pts[idx];
    const tan = normVec(pts[idx + 1].x - pts[idx - 1].x, pts[idx + 1].y - pts[idx - 1].y);
    const nrm = rightNormal(tan.x, tan.y);
    ctx.beginPath();
    ctx.moveTo(c.x - nrm.x * 18, c.y - nrm.y * 18);
    ctx.lineTo(c.x + nrm.x * 18, c.y + nrm.y * 18);
    ctx.stroke();
  }
  ctx.fillStyle = CAT_PAL.white;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  traceTaperedRibbon(ctx, pts, ws, true);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();
}

/**
 * Draw VETNOT_CAT_01 using full V3.6.2 organic feline anatomy.
 */
export function drawOrganicCatV362(
  ctx: CanvasRenderingContext2D,
  params: CatDrawV362Params
): AnimalWorldAnchors {
  const {
    x,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'sit',
    expression = 'curiosity',
    t = 0,
    quality = 'cinematic',
    lookX = 0,
    lookY = 0,
  } = params;

  const pose = evaluateAnimalActing('feline', animation, expression, t);
  const isMirrored = view === 'sideLeft';
  const facing: 1 | -1 = isMirrored ? -1 : 1;
  const mode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back' =
    view === 'sideLeft' || view === 'sideRight'
      ? 'side'
      : view === 'frontThreeQuarter'
        ? 'threeQuarter'
        : view === 'rearThreeQuarter'
          ? 'rearThreeQuarter'
          : view;

  const sway = Math.sin(t * 2.8) * 10;
  const breath = (pose.breathScale - 1) * -35;
  const walkPhase = t * (animation === 'run' ? 11.5 : 6.4);
  const isQuadrupedAction =
    animation === 'walk' ||
    animation === 'trot' ||
    animation === 'run' ||
    animation === 'stretch' ||
    animation === 'drink' ||
    animation === 'sniff' ||
    animation === 'pawReach' ||
    animation === 'scratch' ||
    animation === 'legRub' ||
    (mode === 'side' && animation !== 'sit' && animation !== 'lieDown' && animation !== 'sleep');

  let headPos: Pt = { x: 4, y: -102 };
  let neckPos: Pt = { x: 2, y: -74 };
  let chestPos: Pt = { x: 4, y: -56 };
  let backPos: Pt = { x: -12, y: -56 };
  let tailBase: Pt = { x: -26, y: -22 };
  let tailTip: Pt = { x: -56, y: -78 };

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);

  if (animation === 'lieDown' || animation === 'sleep') {
    // Cozy organic curled loaf / resting posture
    drawOrganicGroundShadow(ctx, 0, 1, 66, 12, 0.22);
    tailBase = { x: -46, y: -16 };
    tailTip = { x: -12, y: -12 + sway * 0.25 };
    drawFluffyCatTail(ctx, tailBase, { x: -64, y: -24 }, { x: -50, y: -4 }, tailTip);

    // Sculpted arched lying spine torso
    const p0: Pt = { x: -46, y: -18 };
    const p1: Pt = { x: -18, y: -44 + breath };
    const p2: Pt = { x: 18, y: -44 + breath };
    const p3: Pt = { x: 38, y: -24 };
    const pts = buildSpineEnvelopePoints(p0, p1, p2, p3, [
      { t: 0.0, left: 16, right: 16 },
      { t: 0.35, left: 26, right: 18 },
      { t: 0.72, left: 25, right: 18 },
      { t: 1.0, left: 18, right: 14 },
    ], 10, 10);
    traceSmoothClosedContour(ctx, pts, 0.48);
    fillVolumetricGradient(ctx, -48, -56, 42, 0, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = CAT_PAL.stripe;
    for (const sx of [-24, -6, 12]) {
      ctx.beginPath();
      ctx.ellipse(sx, -38, 6.5, 22, 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    traceSmoothClosedContour(ctx, pts, 0.48);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    drawPlumpAnimalPaw(ctx, { x: 26, y: -6 }, 15, 7.5, CAT_PAL.whiteHi, CAT_PAL.white, CAT_PAL.whiteSh);
    drawPlumpAnimalPaw(ctx, { x: 46, y: -5 }, 14, 7.0, CAT_PAL.whiteHi, CAT_PAL.white, CAT_PAL.whiteSh);

    neckPos = { x: 32, y: -38 };
    headPos = { x: 38, y: -56 + breath * 0.5 };
    drawCatCollarAndMedallion(ctx, neckPos.x, neckPos.y, 16, 0.18, true, 4);
    ctx.save();
    ctx.translate(headPos.x, headPos.y);
    ctx.rotate(pose.headTilt);
    drawOrganicCatHead(ctx, mode === 'side' ? 'side' : 'threeQuarter', pose, animation === 'sleep' ? 'sleepy' : expression, quality, lookX, lookY);
    ctx.restore();
  } else if (isQuadrupedAction) {
    // TRUE DIGITIGRADE QUADRUPED ANATOMY (walk / run / stretch bow / drink / pawReach)
    const isStretch = animation === 'stretch';
    const isDrink = animation === 'drink';
    const isRun = animation === 'run';
    const isWalk = animation === 'walk' || animation === 'trot' || isRun;
    const isReach = animation === 'pawReach' || animation === 'scratch';

    drawOrganicGroundShadow(ctx, 0, 1, isStretch ? 74 : 62, 11, 0.22);

    const bounce = isWalk ? Math.abs(Math.sin(walkPhase)) * (isRun ? 9 : 4.5) : 0;

    // Anatomical spine control points (pelvis -> lumbar -> thoracic -> scapula)
    const pelvis: Pt = { x: -40, y: (isStretch ? -72 : -56) - bounce };
    const scapula: Pt = { x: 34, y: (isStretch ? -32 : isDrink ? -46 : -58) - bounce + breath };
    const sp1: Pt = { x: -16, y: (isStretch ? -66 : -62) - bounce };
    const sp2: Pt = { x: 10, y: (isStretch ? -36 : -56) - bounce + breath };

    backPos = sampleCubicSpine(pelvis, sp1, sp2, scapula, 0.48);
    chestPos = { x: scapula.x + 8, y: scapula.y + 12 };
    neckPos = {
      x: scapula.x + (isDrink ? 12 : 12),
      y: scapula.y - (isDrink ? 2 : 15),
    };
    headPos = {
      x: neckPos.x + (isDrink ? 10 : 10),
      y: neckPos.y - (isDrink ? -6 : 24),
    };

    // High curved expressive fluffy tail
    tailBase = { x: pelvis.x - 10, y: pelvis.y - 2 };
    tailTip = {
      x: pelvis.x - 42 + sway * 0.6,
      y: pelvis.y - (isStretch ? 52 : 44) - Math.cos(t * 2.4) * 5,
    };
    drawFluffyCatTail(
      ctx,
      tailBase,
      { x: pelvis.x - 28, y: pelvis.y - 12 },
      { x: pelvis.x - 44 + sway * 0.3, y: pelvis.y - 28 },
      tailTip
    );

    const stride = isRun ? 26 : isWalk ? 18 : 0;
    const phase = walkPhase;
    const backLimbCol = {
      hi: CAT_PAL.fur,
      base: CAT_PAL.furBack,
      sh: '#545D6E',
      stripe: CAT_PAL.stripe,
      pawHi: CAT_PAL.white,
      paw: '#E5EBF2',
      pawSh: CAT_PAL.whiteSh,
    };
    const frontLimbCol = {
      hi: CAT_PAL.furHi,
      base: CAT_PAL.fur,
      sh: CAT_PAL.furSh,
      stripe: CAT_PAL.stripe,
      pawHi: CAT_PAL.whiteHi,
      paw: CAT_PAL.white,
      pawSh: CAT_PAL.whiteSh,
    };

    // Helper for true digitigrade hindlimb (hip -> forward stifle -> backward hock -> paw)
    const hindJoints = (phOffset: number): [Pt, Pt, Pt, Pt] => {
      const s = isWalk ? Math.sin(phase + phOffset) * stride : 0;
      const lift = isWalk ? Math.max(0, Math.cos(phase + phOffset)) * (isRun ? 16 : 10) : 0;
      const hip: Pt = { x: pelvis.x + 2, y: pelvis.y + 4 };
      const paw: Pt = { x: pelvis.x - 2 + s, y: -6 - lift };
      const stifle: Pt = { x: hip.x + 12 + s * 0.35, y: (hip.y + paw.y) * 0.44 };
      const hock: Pt = { x: paw.x - 11 - s * 0.12, y: paw.y - 18 };
      return [hip, stifle, hock, paw];
    };

    // Helper for true digitigrade forelimb (shoulder -> backward elbow -> carpus -> paw)
    const foreJoints = (phOffset: number, reachOut = false): [Pt, Pt, Pt, Pt] => {
      const sh: Pt = { x: scapula.x, y: scapula.y + 8 };
      if (isStretch) {
        return [sh, { x: sh.x + 12, y: sh.y + 10 }, { x: sh.x + 30, y: -12 }, { x: sh.x + 42, y: -6 }];
      }
      if (reachOut) {
        const wave = Math.sin(t * 5.2) * 8;
        return [sh, { x: sh.x + 14, y: sh.y + 2 }, { x: sh.x + 34, y: sh.y - 14 + wave }, { x: sh.x + 48, y: sh.y - 22 + wave }];
      }
      const s = isWalk ? Math.sin(phase + phOffset) * stride : 0;
      const lift = isWalk ? Math.max(0, Math.cos(phase + phOffset)) * (isRun ? 16 : 10) : 0;
      const paw: Pt = { x: scapula.x + 4 + s, y: -6 - lift };
      const elbow: Pt = { x: sh.x - 9 + s * 0.28, y: (sh.y + paw.y) * 0.48 };
      const carpus: Pt = { x: paw.x + 2, y: paw.y - 14 };
      return [sh, elbow, carpus, paw];
    };

    // Far-side limbs (behind torso)
    const [bh0, bh1, bh2, bh3] = hindJoints(Math.PI);
    drawDigitigradeLimb(ctx, bh0, bh1, bh2, bh3, [14, 10.5, 6.8, 5.8], backLimbCol, 10.5, 6.0);
    const [bf0, bf1, bf2, bf3] = foreJoints(0, false);
    drawDigitigradeLimb(ctx, bf0, bf1, bf2, bf3, [11.5, 8.2, 6.2, 5.5], backLimbCol, 10.5, 6.0);

    // Sculpted feline torso (deep chest, scapular bump, tucked lumbar waist, rounded rump!)
    const torsoSections: EnvelopeSection[] = [
      { t: 0.0, left: 17, right: 17 },
      { t: 0.22, left: 21, right: 20 }, // rounded pelvis/rump
      { t: 0.52, left: 17, right: 14.5 }, // natural tucked lumbar waist!
      { t: 0.82, left: 20, right: 22.5 }, // deeper ribcage & scapular shoulder
      { t: 1.0, left: 16, right: 17 },
    ];
    const tPts = buildSpineEnvelopePoints(pelvis, sp1, sp2, scapula, torsoSections, 12, 12);
    traceSmoothClosedContour(ctx, tPts, 0.48);
    fillVolumetricGradient(ctx, pelvis.x - 16, Math.min(pelvis.y, scapula.y) - 24, scapula.x + 20, Math.max(pelvis.y, scapula.y) + 24, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);

    // Clipped white chest/belly + curved dorsal tabby stripes
    ctx.save();
    ctx.clip();
    ctx.fillStyle = CAT_PAL.white;
    ctx.beginPath();
    ctx.ellipse(scapula.x + 12, scapula.y + 12, 18, 22, 0.25, 0, Math.PI * 2);
    ctx.ellipse((pelvis.x + scapula.x) * 0.5, Math.max(pelvis.y, scapula.y) + 18, 34, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = CAT_PAL.stripe;
    for (const frac of [0.18, 0.38, 0.58, 0.78]) {
      const s = sampleCubicSpine(pelvis, sp1, sp2, scapula, frac);
      ctx.beginPath();
      ctx.ellipse(s.x, s.y - 12, 5.5, 19, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    traceSmoothClosedContour(ctx, tPts, 0.48);
    fillClippedRimLight(ctx, 1.5, 1.5, 'rgba(255, 255, 255, 0.30)', 2.2);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Integrated curved neck bridging scapula to skull (zero floating head!)
    traceTaperedRibbon(ctx, [scapula, lerpPt(scapula, headPos, 0.5), headPos], [16, 13.5, 12], true);
    fillVolumetricGradient(ctx, scapula.x - 10, headPos.y, neckPos.x + 16, scapula.y + 10, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Near-side limbs (in front of torso)
    const [nh0, nh1, nh2, nh3] = hindJoints(0);
    drawDigitigradeLimb(ctx, nh0, nh1, nh2, nh3, [15.5, 11.2, 7.0, 5.8], frontLimbCol, 11.2, 6.2);
    const [nf0, nf1, nf2, nf3] = foreJoints(Math.PI, isReach);
    drawDigitigradeLimb(ctx, nf0, nf1, nf2, nf3, [12.0, 8.6, 6.4, 5.6], frontLimbCol, 11.2, 6.2);

    // Optional small ceramic water bowl when drinking (centered cleanly under forward snout & tongue)
    if (isDrink) {
      const bx = headPos.x + 26;
      ctx.fillStyle = '#0F766E';
      ctx.beginPath();
      ctx.moveTo(bx - 24, 0);
      ctx.lineTo(bx - 18, -17);
      ctx.lineTo(bx + 18, -17);
      ctx.lineTo(bx + 24, 0);
      ctx.closePath();
      ctx.fill();
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.ellipse(bx, -16, 17, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      applyContourStyle(ctx, 'inner', 'rgba(11, 47, 58, 0.45)');
      ctx.stroke();
    }

    drawCatCollarAndMedallion(ctx, neckPos.x, neckPos.y + 4, 15, isDrink ? 0.5 : 0.25, true, 5);

    ctx.save();
    ctx.translate(headPos.x, headPos.y);
    ctx.rotate(pose.headTilt + (isDrink ? 0.35 : 0));
    drawOrganicCatHead(ctx, 'side', pose, expression, quality, lookX, lookY);
    ctx.restore();
  } else {
    // ICONIC SEATED FELINE POSTURE (matches cat-01.png turnaround!)
    drawOrganicGroundShadow(ctx, 0, 1, mode === 'side' ? 46 : 44, 10, 0.22);

    const isBack = mode === 'back' || mode === 'rearThreeQuarter';
    const isSide = mode === 'side';
    const is34 = mode === 'threeQuarter';

    tailBase = { x: isSide ? -24 : is34 ? -22 : 18, y: -16 };
    tailTip = {
      x: (isSide ? -52 : is34 ? -48 : 42) + sway * 0.45,
      y: -74 - Math.cos(t * 2.5) * 4,
    };
    if (!isBack) {
      drawFluffyCatTail(
        ctx,
        tailBase,
        { x: tailBase.x + (tailBase.x < 0 ? -18 : 16), y: -22 },
        { x: tailTip.x + (tailBase.x < 0 ? -4 : 4), y: -50 },
        tailTip
      );
    }

    // Pear-shaped graceful seated torso (narrow shoulders -> plush chest -> wide grounded rump!)
    const pBot: Pt = { x: isSide ? -6 : is34 ? -4 : 0, y: -12 };
    const pMid1: Pt = { x: isSide ? -8 : is34 ? -4 : 0, y: -38 };
    const pMid2: Pt = { x: isSide ? 4 : is34 ? 2 : 0, y: -62 + breath };
    const pTop: Pt = { x: isSide ? 10 : is34 ? 4 : 0, y: -78 + breath };
    const seatedPts = buildSpineEnvelopePoints(
      pBot,
      pMid1,
      pMid2,
      pTop,
      [
        { t: 0.0, left: 28, right: 24 },
        { t: 0.32, left: 30, right: 27 },
        { t: 0.68, left: 22, right: 22 },
        { t: 1.0, left: 15, right: 15 },
      ],
      8,
      10
    );
    traceSmoothClosedContour(ctx, seatedPts, 0.48);
    fillVolumetricGradient(ctx, -32, -82, 32, -4, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);

    ctx.save();
    ctx.clip();
    // Fluffy white chest ruff bib (exact cat-01 detail!)
    if (!isBack) {
      ctx.fillStyle = CAT_PAL.white;
      ctx.beginPath();
      ctx.ellipse(isSide ? 18 : is34 ? 9 : 0, -48, isSide ? 14 : 18, 30, 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    // Horizontal curved tabby back/flank stripes
    ctx.fillStyle = CAT_PAL.stripe;
    for (const sy of [-56, -40, -24]) {
      ctx.beginPath();
      ctx.ellipse(isBack ? 0 : -14, sy, isBack ? 24 : 18, 4.6, -0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    traceSmoothClosedContour(ctx, seatedPts, 0.48);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Tucked folded muscular rear haunch visible on side/3-4
    if (isSide || is34) {
      ctx.beginPath();
      ctx.ellipse(-15, -23, 18, 17, -0.22, 0, Math.PI * 2);
      fillVolumetricGradient(ctx, -32, -38, 2, -6, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
      drawPlumpAnimalPaw(ctx, { x: -12, y: -5 }, 11, 6, CAT_PAL.whiteHi, CAT_PAL.white, CAT_PAL.whiteSh);
    }

    // Tapered organic seated front legs & plump white paws
    if (!isBack) {
      const legXs = isSide ? [14] : is34 ? [-2, 16] : [-12, 12];
      for (const lx of legXs) {
        traceTaperedRibbon(
          ctx,
          [
            { x: lx, y: -54 + breath },
            { x: lx + (isSide ? 2 : 0), y: -30 },
            { x: lx + (isSide ? 3 : 0), y: -8 },
          ],
          [9.2, 7.6, 6.2],
          true
        );
        fillVolumetricGradient(ctx, lx - 8, -54, lx + 8, -6, CAT_PAL.furHi, CAT_PAL.fur, CAT_PAL.furSh);
        applyContourStyle(ctx, 'mid');
        ctx.stroke();
        drawPlumpAnimalPaw(ctx, { x: lx + (isSide ? 6 : 2), y: -5 }, 11.8, 6.5, CAT_PAL.whiteHi, CAT_PAL.white, CAT_PAL.whiteSh);
      }
    } else {
      // Tail wraps gracefully across rear in back view
      drawFluffyCatTail(ctx, { x: 0, y: -14 }, { x: 20, y: -14 }, { x: 32, y: -34 }, { x: 28, y: -62 + sway * 0.3 });
    }

    neckPos = { x: pTop.x, y: pTop.y + 3 };
    chestPos = { x: pTop.x + 2, y: pTop.y + 22 };
    headPos = { x: pTop.x + (isSide ? 4 : is34 ? 2 : 0), y: pTop.y - 26 };

    drawCatCollarAndMedallion(ctx, neckPos.x, neckPos.y, 18.5, 0, !isBack, isSide ? 11 : is34 ? 5 : 0);

    ctx.save();
    ctx.translate(headPos.x, headPos.y);
    ctx.rotate(pose.headTilt);
    drawOrganicCatHead(ctx, mode, pose, expression, quality, lookX, lookY);
    ctx.restore();
  }

  ctx.restore();

  const toW = (p: Pt) => transformAnchor(x, groundY, scale, facing, p.x, p.y);
  return {
    head: toW(headPos),
    mouth: toW({ x: headPos.x + 10, y: headPos.y + 14 }),
    nose: toW({ x: headPos.x + 12, y: headPos.y + 8 }),
    earLeft: toW({ x: headPos.x - 22, y: headPos.y - 34 }),
    earRight: toW({ x: headPos.x + 22, y: headPos.y - 34 }),
    neck: toW(neckPos),
    chest: toW(chestPos),
    back: toW(backPos),
    abdomen: toW({ x: backPos.x, y: backPos.y + 18 }),
    frontPawLeft: toW({ x: 18, y: -4 }),
    frontPawRight: toW({ x: 34, y: -4 }),
    rearPawLeft: toW({ x: -30, y: -4 }),
    rearPawRight: toW({ x: -16, y: -4 }),
    tailBase: toW(tailBase),
    tailTip: toW(tailTip),
  };
}

export function drawOrganicCatPortraitV362(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic',
  mode: 'front' | 'threeQuarter' | 'side' = 'threeQuarter'
): void {
  const pose = evaluateAnimalActing('feline', 'idle', expression, 0.25);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Subtle turquoise collar & medallion hint under neck
  drawCatCollarAndMedallion(ctx, 0, 31, 18, 0, true, mode === 'threeQuarter' ? 4 : 0);
  drawOrganicCatHead(ctx, mode, pose, expression, quality, 0, 0);
  ctx.restore();
}

// ============================================================================
// VETNOT_DOG_01 — ORGANIC CANINE RECONSTRUCTION (LONG FLOPPY EARS + MUZZLE!)
// ============================================================================

const DOG_PAL = {
  furHi: '#A4AEC6',
  fur: '#858FA8',
  furSh: '#5E6882',
  furBack: '#6E7892',
  creamHi: '#FFFBF2',
  cream: '#F9F0DF',
  creamSh: '#DED0B8',
  coralHi: '#FBBAB0',
  coral: '#F49B8C',
  coralSh: '#D97465',
  nose: '#13242E',
  iris: '#8B4A14',
  irisIn: '#D28232',
  sweaterHi: '#249D4A',
  sweater: '#167A36',
  sweaterSh: '#0E5424',
  shorts: '#EA7A1C',
  shortsCheck: '#1E8449',
  bulb: '#FBBF24',
  leather: '#734627',
  leatherSh: '#4D2C16',
};

/**
 * Long, soft, floppy teardrop dog ear draping gently down past jawline
 * with coral inner cup visible on front fold (matches dog-01.png!).
 */
function drawFloppyDogEar(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  side: -1 | 1,
  rotOffset: number,
  showCoralInner: boolean,
  lengthScale = 1
): void {
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(side * 0.28 + rotOffset);
  ctx.scale(side, lengthScale);

  // Soft lifted root crest -> draping lush teardrop blade!
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.bezierCurveTo(10, -14, 27, -6, 30, 14);
  ctx.bezierCurveTo(32, 34, 24, 52, 12, 54);
  ctx.bezierCurveTo(1, 55, -4, 42, -2, 24);
  ctx.bezierCurveTo(-1, 14, -2, 6, -4, 0);
  ctx.closePath();
  fillVolumetricGradient(ctx, -4, -10, 30, 52, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  if (showCoralInner) {
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.bezierCurveTo(15, 2, 22, 14, 20, 32);
    ctx.bezierCurveTo(18, 44, 11, 46, 6, 40);
    ctx.bezierCurveTo(2, 32, 2, 16, 4, 6);
    ctx.closePath();
    fillVolumetricGradient(ctx, 2, 4, 20, 44, DOG_PAL.coralHi, DOG_PAL.coral, DOG_PAL.coralSh);
    applyContourStyle(ctx, 'inner', 'rgba(130, 58, 48, 0.36)');
    ctx.stroke();
  }
  ctx.restore();
}

export function drawOrganicDogHead(
  ctx: CanvasRenderingContext2D,
  mode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back',
  pose: AnimalActingPose,
  expression: string,
  quality: CharacterQuality,
  lookX = 0,
  lookY = 0
): void {
  const expr = resolveExpression('canine', expression);
  const mouthM = getAnimalMouthMetrics(expr.mouth);
  const eyeOpen = clamp(expr.eyeOpen * pose.blinkOpen, 0, 1.15);
  const earPerk = -expr.earFlatten * 0.35;

  ctx.save();

  if (mode === 'back' || mode === 'rearThreeQuarter') {
    drawFloppyDogEar(ctx, -25, -18, -1, pose.earLeftRot + earPerk, false);
    drawFloppyDogEar(ctx, 25, -18, 1, pose.earRightRot - earPerk, false);

    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 30, 0, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, -32, -30, 32, 30, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Scruffy crown fur tufts
    ctx.beginPath();
    ctx.moveTo(-10, -28);
    ctx.quadraticCurveTo(-14, -44, -2, -33);
    ctx.quadraticCurveTo(4, -48, 9, -32);
    ctx.quadraticCurveTo(18, -42, 14, -26);
    ctx.closePath();
    fillVolumetricGradient(ctx, -12, -46, 16, -26, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (mode === 'side') {
    // Far floppy ear behind head
    drawFloppyDogEar(ctx, 6, -18, 1, 0.25 + pose.earRightRot, true, 0.92);

    // Sculpted side cranium
    ctx.beginPath();
    ctx.ellipse(-4, -2, 31, 29, -0.06, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, -32, -30, 26, 26, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Prominent sculpted forward cream canine muzzle/snout!
    ctx.beginPath();
    ctx.moveTo(10, -4);
    ctx.bezierCurveTo(28, -6, 48, -2, 50, 8);
    ctx.bezierCurveTo(51, 18, 38, 26, 18, 26);
    ctx.bezierCurveTo(6, 26, 0, 18, 2, 8);
    ctx.closePath();
    fillVolumetricGradient(ctx, 4, -6, 50, 26, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Large glossy dark nose on snout bridge tip
    ctx.fillStyle = DOG_PAL.nose;
    ctx.beginPath();
    ctx.ellipse(47, 5.5, 8.2, 6.2, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(45, 3.2, 3.1, 1.6, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Warm canine smile / panting coral tongue
    if (mouthM.open > 0.3 || mouthM.tongue) {
      ctx.fillStyle = '#52181E';
      ctx.beginPath();
      ctx.moveTo(42, 16);
      ctx.quadraticCurveTo(28, 18, 18, 15);
      ctx.bezierCurveTo(20, 26, 36, 27, 42, 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = DOG_PAL.coral;
      ctx.beginPath();
      ctx.ellipse(32, 24, 5.6, 8.2, 0.22, 0, Math.PI * 2);
      ctx.fill();
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    } else {
      applyContourStyle(ctx, 'mid');
      ctx.beginPath();
      ctx.moveTo(44, 15.5);
      ctx.quadraticCurveTo(31, 20.5 + mouthM.curve * 3.5, 19, 15.8);
      ctx.stroke();
    }

    // Amber-brown 10-layer eye
    drawPremiumEye(ctx, {
      cx: 12,
      cy: -6,
      rx: 8.8,
      ry: 10.6,
      irisColor: DOG_PAL.iris,
      irisInnerColor: DOG_PAL.irisIn,
      species: 'canine',
      openAmount: eyeOpen,
      upperLidDroop: expr.upperLidDroop,
      upperLidTilt: expr.upperLidTilt,
      lowerLidLift: expr.lowerLidLift,
      closedMode: expr.closedMode,
      pupilScale: expr.pupilScale,
      lookX: clamp(0.28 + lookX * 0.3, -0.2, 0.5),
      lookY: clamp(lookY * 0.35, -0.4, 0.4),
      quality,
    });

    // Expressive dark brow
    applyContourStyle(ctx, 'outer', '#242E42');
    ctx.beginPath();
    ctx.moveTo(4, -19 - expr.browLift * 3);
    ctx.quadraticCurveTo(13, -23 - expr.browLift * 3, 21, -18 - expr.browLift * 2);
    ctx.stroke();

    // Scruffy crown tufts
    ctx.beginPath();
    ctx.moveTo(-12, -28);
    ctx.quadraticCurveTo(-16, -45, -3, -32);
    ctx.quadraticCurveTo(5, -48, 11, -30);
    ctx.closePath();
    fillVolumetricGradient(ctx, -14, -46, 12, -28, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();

    // Near LONG floppy teardrop ear draping organically over rear cheek!
    drawFloppyDogEar(ctx, -14, -14, -1, -0.1 + pose.earLeftRot + earPerk, false, 1.04);

    ctx.restore();
    return;
  }

  // FRONT & 3/4 FRONT SCULPTED DOG HEAD
  const is34 = mode === 'threeQuarter';
  const shiftX = is34 ? 7.5 : 0;

  // Signature LONG floppy teardrop ears draping smoothly below jawline!
  drawFloppyDogEar(ctx, -26 + shiftX * 0.15, -18, -1, pose.earLeftRot + earPerk, true, 1.02);
  drawFloppyDogEar(ctx, 26 + shiftX * 0.1, -18, 1, pose.earRightRot - earPerk, true, is34 ? 0.94 : 1.02);

  // Plush rounded canine head with subtle side cheek fluff tufts
  const traceFrontDogHead = () => {
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.bezierCurveTo(22, -32, 34, -18, 34, -2);
    ctx.lineTo(39, 6);
    ctx.lineTo(35, 12);
    ctx.bezierCurveTo(32, 25, 16, 30, shiftX * 0.4, 30);
    ctx.bezierCurveTo(-16, 30, -32, 25, -35, 12);
    ctx.lineTo(-39, 6);
    ctx.lineTo(-34, -2);
    ctx.bezierCurveTo(-34, -18, -22, -32, 0, -32);
    ctx.closePath();
  };
  traceFrontDogHead();
  fillVolumetricGradient(ctx, -34, -32, 34, 30, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);

  // Soft cream eye-mask contour (dog-01 signature!)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(249, 240, 223, 0.55)';
  ctx.beginPath();
  ctx.ellipse(shiftX - 11, -2, 13, 15, -0.1, 0, Math.PI * 2);
  ctx.ellipse(shiftX + 12, -2, 12, 15, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  traceFrontDogHead();
  fillClippedRimLight(ctx, 2, 1.5, 'rgba(255, 255, 255, 0.34)', 2.4);
  traceFrontDogHead();
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Scruffy top-of-head fur tufts (matches dog-01.png!)
  ctx.beginPath();
  ctx.moveTo(-12, -29);
  ctx.quadraticCurveTo(-18, -45, -4, -33);
  ctx.quadraticCurveTo(2, -50, 9, -33);
  ctx.quadraticCurveTo(20, -44, 15, -28);
  ctx.closePath();
  fillVolumetricGradient(ctx, -16, -48, 18, -28, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
  applyContourStyle(ctx, 'mid');
  ctx.stroke();

  // Expressive amber-brown 10-layer eyes
  const lx = is34 ? -7.5 : -13.2;
  const rx = is34 ? 17.5 : 13.2;
  drawPremiumEye(ctx, {
    cx: lx,
    cy: -4.5,
    rx: is34 ? 9.4 : 9.2,
    ry: 11.2,
    irisColor: DOG_PAL.iris,
    irisInnerColor: DOG_PAL.irisIn,
    species: 'canine',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.15 : 0) + lookX * 0.3, -0.45, 0.45),
    lookY: clamp(lookY * 0.35, -0.4, 0.4),
    quality,
  });
  drawPremiumEye(ctx, {
    cx: rx,
    cy: -4.5,
    rx: is34 ? 8.2 : 9.2,
    ry: 11.0,
    irisColor: DOG_PAL.iris,
    irisInnerColor: DOG_PAL.irisIn,
    species: 'canine',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.15 : 0) + lookX * 0.3, -0.45, 0.45),
    lookY: clamp(lookY * 0.35, -0.4, 0.4),
    quality,
  });

  // Expressive sculpted brows
  const bt = expr.browTilt * 6.5;
  const by = -18.5 - expr.browLift * 3.4;
  ctx.strokeStyle = '#242E42';
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx - 7.5, by + 1 - bt);
  ctx.quadraticCurveTo(lx, by - 3.2, lx + 7.2, by + bt);
  ctx.moveTo(rx - 6.8, by + bt);
  ctx.quadraticCurveTo(rx, by - 3.2, rx + 7.2, by + 1 - bt);
  ctx.stroke();

  // Prominent sculpted cream muzzle projecting forward!
  const mx = shiftX + (is34 ? 6 : 0);
  const my = 15.5;
  ctx.beginPath();
  ctx.ellipse(mx, my, is34 ? 23.5 : 22, 16.5, is34 ? -0.06 : 0, 0, Math.PI * 2);
  fillVolumetricGradient(ctx, mx - 20, my - 15, mx + 20, my + 16, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Large glossy dark canine nose
  const nx = mx + (is34 ? 6 : 0);
  const ny = my - 8.2;
  ctx.fillStyle = DOG_PAL.nose;
  ctx.beginPath();
  ctx.ellipse(nx, ny, 9.2, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.beginPath();
  ctx.ellipse(nx - 2.6, ny - 2.2, 3.2, 1.5, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Happy open mouth with coral tongue or warm curved smile
  if (mouthM.open > 0.30 || mouthM.tongue) {
    const mh = 7 + mouthM.open * 7.5;
    ctx.fillStyle = '#52181E';
    ctx.beginPath();
    ctx.moveTo(mx - 12, my + 1.5);
    ctx.quadraticCurveTo(mx, my + 3.8, mx + 12, my + 1.5);
    ctx.bezierCurveTo(mx + 10, my + 2 + mh, mx - 10, my + 2 + mh, mx - 12, my + 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = DOG_PAL.coral;
    ctx.beginPath();
    ctx.ellipse(mx, my + 2 + mh * 0.72, 7.2, mh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();
  } else {
    applyContourStyle(ctx, 'mid');
    ctx.beginPath();
    ctx.moveTo(mx - 12, my + 2.5 - mouthM.curve * 2.5);
    ctx.quadraticCurveTo(mx, my + 7.5 + mouthM.curve * 4.5, mx + 12, my + 2.5 - mouthM.curve * 2.5);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFeatheredDogTail(
  ctx: CanvasRenderingContext2D,
  base: Pt,
  mid: Pt,
  tip: Pt
): void {
  const pts = [base, lerpPt(base, mid, 0.5), mid, lerpPt(mid, tip, 0.55), tip];
  const ws = [8.5, 11.2, 13.5, 11.8, 5.2];
  traceTaperedRibbon(ctx, pts, ws, true);
  fillVolumetricGradient(ctx, Math.min(base.x, tip.x) - 10, Math.min(base.y, tip.y) - 10, Math.max(base.x, tip.x) + 10, Math.max(base.y, tip.y) + 10, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.fur);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();
}

/**
 * Draw VETNOT_DOG_01 in either:
 * - `naturalQuadruped` (DEFAULT — true athletic canine anatomy for scientific videos)
 * - `anthropomorphicMascot` (OPTIONAL — emerald sweater + lightbulb + checkered shorts + satchel)
 */
export function drawOrganicDogV362(
  ctx: CanvasRenderingContext2D,
  params: DogDrawV362Params
): AnimalWorldAnchors {
  const {
    x,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'idle',
    expression = 'happiness',
    mode: dogMode = 'naturalQuadruped',
    t = 0,
    quality = 'cinematic',
    lookX = 0,
    lookY = 0,
  } = params;

  const pose = evaluateAnimalActing('canine', animation, expression, t);
  const isMirrored = view === 'sideLeft';
  const facing: 1 | -1 = isMirrored ? -1 : 1;
  const viewMode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back' =
    view === 'sideLeft' || view === 'sideRight'
      ? 'side'
      : view === 'frontThreeQuarter'
        ? 'threeQuarter'
        : view === 'rearThreeQuarter'
          ? 'rearThreeQuarter'
          : view;

  // Emotion-aware canine tail height & wag (NEVER blindly happy when worried/discomfort!)
  const isTucked = expression === 'worry' || expression === 'discomfort';
  const isAlert = expression === 'alert' || expression === 'determined';
  const wagFreq = isTucked ? 1.0 : isAlert ? 2.2 : 6.2;
  const wagAmp = isTucked ? 3 : isAlert ? 4 : 14;
  const wag = Math.sin(t * wagFreq) * wagAmp;

  let headPos: Pt = { x: 6, y: -118 };
  let neckPos: Pt = { x: 4, y: -86 };
  let chestPos: Pt = { x: 6, y: -62 };
  let backPos: Pt = { x: -16, y: -66 };
  let tailBase: Pt = { x: -38, y: -56 };
  let tailTip: Pt = { x: -64, y: -92 };

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);

  if (dogMode === 'anthropomorphicMascot') {
    // OPTIONAL MASCOT MODE (faithful to dog-01.png emerald sweater + lightbulb + checkered shorts + satchel!)
    const isBack = viewMode === 'back' || viewMode === 'rearThreeQuarter';
    const isSide = viewMode === 'side';
    drawOrganicGroundShadow(ctx, 0, 1, 46, 10, 0.22);

    // Feathered fluffy tail
    tailBase = { x: isSide ? -20 : -24, y: -62 };
    tailTip = { x: tailBase.x - 28 + wag * 0.45, y: isTucked ? -42 : -92 };
    if (!isBack) drawFeatheredDogTail(ctx, tailBase, { x: tailBase.x - 18, y: -68 }, tailTip);

    // Tapered blue-grey legs & plump cream paws
    const dogWalkPhase = t * (animation === 'run' ? 11 : 6.2);
    const walkS = animation === 'walk' || animation === 'run' ? Math.sin(dogWalkPhase) * 16 : 0;
    const legSpecs = isSide ? [walkS, -walkS] : [-15, 15];
    for (let i = 0; i < legSpecs.length; i++) {
      const lx = isSide ? legSpecs[i] : legSpecs[i];
      traceTaperedRibbon(ctx, [{ x: lx, y: -56 }, { x: lx, y: -32 }, { x: lx, y: -10 }], [11.5, 9.5, 8.2], true);
      fillVolumetricGradient(ctx, lx - 10, -56, lx + 10, -8, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
      drawPlumpAnimalPaw(ctx, { x: lx + (isSide ? 8 : 3), y: -6 }, 15.5, 7.6, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
    }

    // Orange & green checkered shorts
    ctx.beginPath();
    ctx.roundRect(isSide ? -20 : -28, -76, isSide ? 40 : 56, 30, 8);
    ctx.fillStyle = DOG_PAL.shorts;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = DOG_PAL.shortsCheck;
    for (let gx = -32; gx < 34; gx += 12) {
      for (let gy = -78; gy < -44; gy += 12) {
        if (((gx + gy) / 12) % 2 === 0) ctx.fillRect(gx, gy, 7, 7);
      }
    }
    ctx.restore();
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Sculpted emerald green sweater torso (tapered, NOT boxy!)
    const swPts = buildSpineEnvelopePoints(
      { x: 0, y: -74 },
      { x: 0, y: -92 },
      { x: 0, y: -112 },
      { x: 0, y: -128 },
      [
        { t: 0.0, left: isSide ? 19 : 26, right: isSide ? 21 : 26 },
        { t: 0.45, left: isSide ? 20 : 25, right: isSide ? 22 : 25 },
        { t: 0.96, left: isSide ? 16 : 22, right: isSide ? 17 : 22 },
      ],
      4,
      8
    );
    traceSmoothClosedContour(ctx, swPts, 0.46);
    fillVolumetricGradient(ctx, -26, -130, 26, -72, DOG_PAL.sweaterHi, DOG_PAL.sweater, DOG_PAL.sweaterSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Crisp white shirt collar + glowing yellow lightbulb emblem
    if (!isBack) {
      const ex = isSide ? 11 : viewMode === 'threeQuarter' ? 4 : 0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(ex - 12, -126);
      ctx.lineTo(ex - 4, -116);
      ctx.lineTo(ex, -123);
      ctx.lineTo(ex + 4, -116);
      ctx.lineTo(ex + 12, -126);
      ctx.closePath();
      ctx.fill();
      applyContourStyle(ctx, 'inner');
      ctx.stroke();

      // Lightbulb icon
      ctx.fillStyle = DOG_PAL.bulb;
      ctx.beginPath();
      ctx.arc(ex, -102, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(ex - 3.2, -95.5, 6.4, 4.2);
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    }

    // Brown leather belt + cross-body flap satchel
    ctx.fillStyle = DOG_PAL.leather;
    ctx.beginPath();
    ctx.roundRect(isSide ? -21 : -29, -79, isSide ? 42 : 58, 7.5, 3);
    ctx.fill();
    applyContourStyle(ctx, 'mid');
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(isSide ? -10 : -24, -77, 19, 17, 4);
    fillVolumetricGradient(ctx, -24, -77, -5, -60, '#915A34', DOG_PAL.leather, DOG_PAL.leatherSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    ctx.fillStyle = DOG_PAL.bulb;
    ctx.beginPath();
    ctx.arc(isSide ? -0.5 : -14.5, -67, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Organic tapered sweater sleeves + sculpted cream paws
    const wave = Math.sin(t * 3.2) * 8;
    const armDirs = isSide ? [1] : [-1, 1];
    for (const dir of armDirs) {
      const sh: Pt = { x: isSide ? 2 : dir * 22, y: -120 };
      const el: Pt = { x: sh.x + dir * (isSide ? 12 : 13), y: -99 };
      const wr: Pt = { x: el.x + dir * (dir === 1 ? 10 : 5), y: dir === 1 ? -86 + wave * 0.4 : -84 };
      traceTaperedRibbon(ctx, [sh, el, wr], [8.8, 7.6, 6.4], true);
      fillVolumetricGradient(ctx, sh.x - 10, sh.y, wr.x + 10, wr.y, DOG_PAL.sweaterHi, DOG_PAL.sweater, DOG_PAL.sweaterSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
      drawPlumpAnimalPaw(ctx, wr, 9.5, 7.2, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh, dir);
    }

    if (isBack) drawFeatheredDogTail(ctx, { x: 0, y: -62 }, { x: 14, y: -74 }, { x: 10 + wag * 0.35, y: -96 });

    neckPos = { x: 0, y: -128 };
    headPos = { x: 0, y: -158 };
    ctx.save();
    ctx.translate(headPos.x, headPos.y);
    ctx.rotate(pose.headTilt);
    drawOrganicDogHead(ctx, viewMode, pose, expression, quality, lookX, lookY);
    ctx.restore();
  } else {
    // DEFAULT: NATURAL QUADRUPED CANINE ANATOMY (deep ribcage, waist tuck, digitigrade hindlimb!)
    const isSit =
      animation === 'sit' ||
      animation === 'headTilt' ||
      animation === 'pawGive' ||
      ((animation === 'idle' || animation === 'tailWag') && viewMode !== 'side');
    const isPlayBow = animation === 'playBow';
    const isLie = animation === 'lieDown' || animation === 'sleep';
    const isWalk = animation === 'walk' || animation === 'trot' || animation === 'run';

    if (isLie) {
      drawOrganicGroundShadow(ctx, 0, 1, 74, 13, 0.22);
      drawFeatheredDogTail(ctx, { x: -50, y: -18 }, { x: -68, y: -26 }, { x: -62 + wag * 0.4, y: -44 });
      const pts = buildSpineEnvelopePoints(
        { x: -50, y: -20 },
        { x: -20, y: -46 },
        { x: 18, y: -48 },
        { x: 42, y: -26 },
        [
          { t: 0, left: 18, right: 16 },
          { t: 0.4, left: 27, right: 18 },
          { t: 0.8, left: 28, right: 19 },
          { t: 1, left: 19, right: 15 },
        ],
        12,
        12
      );
      traceSmoothClosedContour(ctx, pts, 0.48);
      fillVolumetricGradient(ctx, -50, -56, 44, 0, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
      drawPlumpAnimalPaw(ctx, { x: 34, y: -7 }, 16, 7.5, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
      drawPlumpAnimalPaw(ctx, { x: 52, y: -6 }, 15, 7.2, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
      headPos = { x: 42, y: -62 };
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      drawOrganicDogHead(ctx, viewMode === 'side' ? 'side' : 'threeQuarter', pose, expression, quality, lookX, lookY);
      ctx.restore();
    } else if (isSit) {
      const isBack = viewMode === 'back' || viewMode === 'rearThreeQuarter';
      const isSide = viewMode === 'side';
      const is34 = viewMode === 'threeQuarter';
      drawOrganicGroundShadow(ctx, 0, 1, 50, 11, 0.22);

      tailBase = { x: isSide ? -28 : is34 ? -25 : 22, y: -20 };
      tailTip = {
        x: tailBase.x + (tailBase.x < 0 ? -28 : 26) + wag * 0.55,
        y: isTucked ? -14 : -68,
      };
      if (!isBack) drawFeatheredDogTail(ctx, tailBase, { x: tailBase.x + (tailBase.x < 0 ? -18 : 16), y: -32 }, tailTip);

      // Deep-chested seated canine torso
      const dogBreath = (pose.breathScale - 1) * -35;
      const pBot: Pt = { x: isSide ? -8 : is34 ? -4 : 0, y: -14 };
      const pTop: Pt = { x: isSide ? 12 : is34 ? 4 : 0, y: -88 + dogBreath };
      const sPts = buildSpineEnvelopePoints(
        pBot,
        { x: pBot.x - 2, y: -42 },
        { x: pTop.x - 2, y: -68 },
        pTop,
        [
          { t: 0, left: 30, right: 26 },
          { t: 0.34, left: 32, right: 29 },
          { t: 0.72, left: 26, right: 27 }, // fuller canine chest
          { t: 1.0, left: 17, right: 17 },
        ],
        9,
        11
      );
      traceSmoothClosedContour(ctx, sPts, 0.48);
      fillVolumetricGradient(ctx, -34, -92, 34, -6, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
      ctx.save();
      ctx.clip();
      if (!isBack) {
        ctx.fillStyle = DOG_PAL.cream;
        ctx.beginPath();
        ctx.ellipse(isSide ? 20 : is34 ? 9 : 0, -52, isSide ? 16 : 21, 34, 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      traceSmoothClosedContour(ctx, sPts, 0.48);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();

      // Folded muscular rear thigh on side/3-4
      if (isSide || is34) {
        ctx.beginPath();
        ctx.ellipse(-18, -26, 20, 19, -0.22, 0, Math.PI * 2);
        fillVolumetricGradient(ctx, -36, -42, 4, -8, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
        applyContourStyle(ctx, 'mid');
        ctx.stroke();
        drawPlumpAnimalPaw(ctx, { x: -12, y: -6 }, 13, 6.8, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
      }

      // Tapered sturdy front legs (or raised pawGive!)
      if (!isBack) {
        const lxs = isSide ? [16] : is34 ? [-2, 18] : [-14, 14];
        lxs.forEach((lx, idx) => {
          const liftPaw = animation === 'pawGive' && idx === lxs.length - 1;
          const chain: Pt[] = liftPaw
            ? [{ x: lx, y: -62 }, { x: lx + 12, y: -48 }, { x: lx + 30, y: -46 + Math.sin(t * 4) * 5 }]
            : [{ x: lx, y: -62 }, { x: lx + (isSide ? 2 : 0), y: -34 }, { x: lx + (isSide ? 4 : 0), y: -8 }];
          traceTaperedRibbon(ctx, chain, [10.5, 8.8, 7.2], true);
          fillVolumetricGradient(ctx, lx - 10, -62, lx + 14, -8, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
          applyContourStyle(ctx, 'mid');
          ctx.stroke();
          drawPlumpAnimalPaw(ctx, chain[2], 13.5, 7.2, DOG_PAL.creamHi, DOG_PAL.cream, DOG_PAL.creamSh);
        });
      } else {
        drawFeatheredDogTail(ctx, { x: 0, y: -16 }, { x: 18, y: -24 }, { x: 24 + wag * 0.4, y: -56 });
      }

      neckPos = { x: pTop.x, y: pTop.y + 4 };
      headPos = { x: pTop.x + (isSide ? 6 : is34 ? 2 : 0), y: pTop.y - 28 };
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(pose.headTilt + (animation === 'headTilt' ? 0.24 * Math.sin(t * 1.8) + 0.16 : 0));
      drawOrganicDogHead(ctx, viewMode, pose, expression, quality, lookX, lookY);
      ctx.restore();
    } else {
      // STANDING / WALKING / RUNNING / PLAYBOW ATHLETIC QUADRUPED DOG
      drawOrganicGroundShadow(ctx, 0, 1, 70, 12, 0.22);
      const dogWalkPhase = t * (animation === 'run' ? 11 : 6.2);
      const dogBreath = (pose.breathScale - 1) * -35;
      const bounce = isWalk ? Math.abs(Math.sin(dogWalkPhase)) * 6 : 0;
      const pelvis: Pt = { x: -46, y: (isPlayBow ? -80 : -66) - bounce };
      const scapula: Pt = { x: 38, y: (isPlayBow ? -34 : -70) - bounce + dogBreath };
      const sp1: Pt = { x: -18, y: (isPlayBow ? -74 : -72) - bounce };
      const sp2: Pt = { x: 12, y: (isPlayBow ? -42 : -68) - bounce };

      backPos = sampleCubicSpine(pelvis, sp1, sp2, scapula, 0.48);
      neckPos = { x: scapula.x + 14, y: scapula.y - 18 };
      headPos = { x: neckPos.x + 14, y: neckPos.y - 26 };

      tailBase = { x: pelvis.x - 12, y: pelvis.y - 4 };
      tailTip = {
        x: pelvis.x - 42 + wag * 0.65,
        y: isTucked ? pelvis.y + 26 : pelvis.y - 44,
      };
      drawFeatheredDogTail(ctx, tailBase, { x: pelvis.x - 28, y: isTucked ? pelvis.y + 12 : pelvis.y - 18 }, tailTip);

      const stride = animation === 'run' ? 28 : isWalk ? 20 : 0;
      const ph = dogWalkPhase;
      const backCol = { hi: DOG_PAL.fur, base: DOG_PAL.furBack, sh: '#4C556B', pawHi: DOG_PAL.cream, paw: '#EAE0CE', pawSh: DOG_PAL.creamSh };
      const frontCol = { hi: DOG_PAL.furHi, base: DOG_PAL.fur, sh: DOG_PAL.furSh, pawHi: DOG_PAL.creamHi, paw: DOG_PAL.cream, pawSh: DOG_PAL.creamSh };

      const hind = (off: number): [Pt, Pt, Pt, Pt] => {
        const s = isWalk ? Math.sin(ph + off) * stride : 0;
        const lift = isWalk ? Math.max(0, Math.cos(ph + off)) * 12 : 0;
        const hip: Pt = { x: pelvis.x + 4, y: pelvis.y + 6 };
        const paw: Pt = { x: pelvis.x - 4 + s, y: -7 - lift };
        return [hip, { x: hip.x + 14 + s * 0.35, y: (hip.y + paw.y) * 0.44 }, { x: paw.x - 12, y: paw.y - 22 }, paw];
      };
      const fore = (off: number): [Pt, Pt, Pt, Pt] => {
        const sh: Pt = { x: scapula.x, y: scapula.y + 10 };
        if (isPlayBow) return [sh, { x: sh.x + 14, y: -12 }, { x: sh.x + 32, y: -10 }, { x: sh.x + 46, y: -7 }];
        const s = isWalk ? Math.sin(ph + off) * stride : 0;
        const lift = isWalk ? Math.max(0, Math.cos(ph + off)) * 12 : 0;
        const paw: Pt = { x: scapula.x + 6 + s, y: -7 - lift };
        return [sh, { x: sh.x - 10 + s * 0.25, y: (sh.y + paw.y) * 0.46 }, { x: paw.x + 2, y: paw.y - 16 }, paw];
      };

      const [bh0, bh1, bh2, bh3] = hind(Math.PI);
      drawDigitigradeLimb(ctx, bh0, bh1, bh2, bh3, [16, 11.5, 7.6, 6.4], backCol, 12.5, 6.8);
      const [bf0, bf1, bf2, bf3] = fore(0);
      drawDigitigradeLimb(ctx, bf0, bf1, bf2, bf3, [13, 9.5, 7.2, 6.2], backCol, 12.5, 6.8);

      // Deep athletic canine ribcage + tucked flank!
      const tPts = buildSpineEnvelopePoints(
        pelvis,
        sp1,
        sp2,
        scapula,
        [
          { t: 0.0, left: 19, right: 18 },
          { t: 0.24, left: 23, right: 20 },
          { t: 0.50, left: 19, right: 14.5 }, // athletic canine waist tuck!
          { t: 0.80, left: 22, right: 27.5 }, // deep canine chest!
          { t: 1.0, left: 18, right: 20 },
        ],
        13,
        14
      );
      traceSmoothClosedContour(ctx, tPts, 0.48);
      fillVolumetricGradient(ctx, pelvis.x - 16, scapula.y - 26, scapula.x + 22, scapula.y + 30, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = DOG_PAL.cream;
      ctx.beginPath();
      ctx.ellipse(scapula.x + 14, scapula.y + 14, 22, 26, 0.28, 0, Math.PI * 2);
      ctx.ellipse((pelvis.x + scapula.x) * 0.5, scapula.y + 24, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      traceSmoothClosedContour(ctx, tPts, 0.48);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();

      // Integrated muscular canine neck
      traceTaperedRibbon(ctx, [scapula, neckPos, headPos], [19, 16, 14], true);
      fillVolumetricGradient(ctx, scapula.x - 8, headPos.y, headPos.x + 16, scapula.y + 10, DOG_PAL.furHi, DOG_PAL.fur, DOG_PAL.furSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();

      const [nh0, nh1, nh2, nh3] = hind(0);
      drawDigitigradeLimb(ctx, nh0, nh1, nh2, nh3, [17.5, 12.2, 7.8, 6.6], frontCol, 13.2, 7.0);
      const [nf0, nf1, nf2, nf3] = fore(Math.PI);
      drawDigitigradeLimb(ctx, nf0, nf1, nf2, nf3, [13.5, 9.8, 7.4, 6.4], frontCol, 13.2, 7.0);

      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(pose.headTilt);
      drawOrganicDogHead(ctx, 'side', pose, expression, quality, lookX, lookY);
      ctx.restore();
    }
  }

  ctx.restore();

  const toW = (p: Pt) => transformAnchor(x, groundY, scale, facing, p.x, p.y);
  return {
    head: toW(headPos),
    mouth: toW({ x: headPos.x + 16, y: headPos.y + 16 }),
    nose: toW({ x: headPos.x + 26, y: headPos.y + 6 }),
    earLeft: toW({ x: headPos.x - 28, y: headPos.y - 16 }),
    earRight: toW({ x: headPos.x + 28, y: headPos.y - 16 }),
    neck: toW(neckPos),
    chest: toW(chestPos),
    back: toW(backPos),
    abdomen: toW({ x: backPos.x, y: backPos.y + 20 }),
    frontPawLeft: toW({ x: 20, y: -4 }),
    frontPawRight: toW({ x: 38, y: -4 }),
    rearPawLeft: toW({ x: -34, y: -4 }),
    rearPawRight: toW({ x: -18, y: -4 }),
    tailBase: toW(tailBase),
    tailTip: toW(tailTip),
  };
}

export function drawOrganicDogPortraitV362(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic',
  mode: 'front' | 'threeQuarter' | 'side' = 'threeQuarter'
): void {
  const pose = evaluateAnimalActing('canine', 'idle', expression, 0.25);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Subtle cream chest ruff hint
  ctx.fillStyle = DOG_PAL.cream;
  ctx.beginPath();
  ctx.ellipse(0, 34, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  applyContourStyle(ctx, 'mid');
  ctx.stroke();
  drawOrganicDogHead(ctx, mode, pose, expression, quality, 0, 0);
  ctx.restore();
}

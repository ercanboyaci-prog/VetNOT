/**
 * Vet Not V3.6.2 — Organic Human Anatomy Geometry Engine
 *
 * Reconstructs all 3 permanent Vet Not humans with sculpted multi-segment spline torsos,
 * independent true side profiles (NO squished front views!), integrated head-neck-trapezius
 * bridges, tapered joint-deforming limbs, sculpted sneakers, layered wavy hair, and
 * 9 anatomical stylized hand poses.
 *
 * Characters:
 * - VETNOT_VET_FEMALE_01
 * - VETNOT_OWNER_FEMALE_01
 * - VETNOT_OWNER_MALE_01
 */

import { evaluateHumanActing, type HumanActingPose } from '../animations/actingEngine';
import { resolveExpression, type MouthShape } from '../expressions/expressionSystem';

function getHumanMouthMetrics(mouth: MouthShape): { open: number; curve: number } {
  switch (mouth) {
    case 'openSmile':
    case 'catOpenHappy':
      return { open: 0.85, curve: 0.9 };
    case 'openSurprised':
    case 'felineMeow':
    case 'bark':
      return { open: 0.72, curve: -0.1 };
    case 'pant':
      return { open: 0.78, curve: 0.6 };
    case 'smile':
    case 'reassuringSmile':
    case 'catW':
      return { open: 0.0, curve: 0.85 };
    case 'slightFrown':
      return { open: 0.0, curve: -0.55 };
    case 'seriousLine':
    case 'tenseClosed':
      return { open: 0.0, curve: -0.15 };
    case 'thinking':
      return { open: 0.0, curve: 0.1 };
    default:
      return { open: 0.0, curve: 0.35 };
  }
}
import { transformAnchor, type HumanWorldAnchors } from '../interactions/characterAnchors';
import type { CharacterQuality, CharacterView } from '../registry/characterRegistry';
import { drawPremiumEye } from '../renderers/eyeRenderer';
import {
  applyContourStyle,
  buildSpineEnvelopePoints,
  clamp,
  drawOrganicGroundShadow,
  fillClippedRimLight,
  fillVolumetricGradient,
  lerpPt,
  sampleCubicSpine,
  solveOrganicTwoBoneIK,
  traceSmoothClosedContour,
  traceSmoothOpenCurve,
  type EnvelopeSection,
  type Pt,
} from './characterGeometryEngine';
import {
  drawOrganicHand,
  drawSculptedSneaker,
  drawTaperedLimbEnvelope,
  type HumanHandPose,
  type LimbProfile,
} from './organicLimbRenderer';

export type HumanCharacterId =
  | 'VETNOT_VET_FEMALE_01'
  | 'VETNOT_OWNER_FEMALE_01'
  | 'VETNOT_OWNER_MALE_01';

export interface HumanDrawV362Params {
  id: HumanCharacterId;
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
  rightHandWorldTarget?: { x: number; y: number };
  leftHandWorldTarget?: { x: number; y: number };
  handPoseRight?: HumanHandPose;
  handPoseLeft?: HumanHandPose;
}

interface HumanPalette {
  skinHi: string;
  skin: string;
  skinSh: string;
  blush: string;
  hairHi: string;
  hair: string;
  hairSh: string;
  eyeIris: string;
  eyeInner: string;
  isMale: boolean;
}

function getHumanPalette(id: HumanCharacterId): HumanPalette {
  if (id === 'VETNOT_OWNER_MALE_01') {
    return {
      skinHi: '#FFE4CE',
      skin: '#F8CCA9',
      skinSh: '#D99C73',
      blush: 'rgba(235, 122, 102, 0.25)',
      hairHi: '#855334',
      hair: '#5A341E',
      hairSh: '#361D0E',
      eyeIris: '#5A2F15',
      eyeInner: '#94542A',
      isMale: true,
    };
  }
  if (id === 'VETNOT_OWNER_FEMALE_01') {
    return {
      skinHi: '#FFE8D4',
      skin: '#FAD3B3',
      skinSh: '#DDA27B',
      blush: 'rgba(244, 130, 118, 0.34)',
      hairHi: '#A8683C',
      hair: '#784422',
      hairSh: '#472510',
      eyeIris: '#633519',
      eyeInner: '#9D5B2E',
      isMale: false,
    };
  }
  return {
    skinHi: '#FFE7D3',
    skin: '#FAD1B0',
    skinSh: '#DBA078',
    blush: 'rgba(244, 128, 118, 0.34)',
    hairHi: '#9C5E35',
    hair: '#6E3E22',
    hairSh: '#422210',
    eyeIris: '#5D3117',
    eyeInner: '#98562C',
    isMale: false,
  };
}

/**
 * Reference-calibrated proportions (total height ~348px female / ~360px male,
 * ~4.6-4.8 head heights matching the approved Vet Not reference sheets).
 */
export interface HumanProportions {
  headH: number;
  headW: number;
  hipY: number;
  waistY: number;
  chestY: number;
  shoulderY: number;
  neckTopY: number;
  headCenterY: number;
  shoulderHalfFront: number;
  chestHalfFront: number;
  waistHalfFront: number;
  hipHalfFront: number;
  /** True anatomical side-profile depth (front-to-back) — NEVER a thin stick! */
  chestDepthFront: number;
  chestDepthBack: number;
  waistDepthFront: number;
  waistDepthBack: number;
  hipDepthFront: number;
  hipDepthBack: number;
  thighLen: number;
  shinLen: number;
  upperArmLen: number;
  forearmLen: number;
}

export function getHumanProportions(id: HumanCharacterId): HumanProportions {
  if (id === 'VETNOT_OWNER_MALE_01') {
    return {
      headH: 74,
      headW: 64,
      hipY: -154,
      waistY: -186,
      chestY: -222,
      shoulderY: -248,
      neckTopY: -268,
      headCenterY: -302,
      shoulderHalfFront: 34,
      chestHalfFront: 31,
      waistHalfFront: 26,
      hipHalfFront: 28,
      chestDepthFront: 25,
      chestDepthBack: 22,
      waistDepthFront: 20,
      waistDepthBack: 17,
      hipDepthFront: 21,
      hipDepthBack: 22,
      thighLen: 72,
      shinLen: 70,
      upperArmLen: 50,
      forearmLen: 46,
    };
  }
  return {
    headH: 73,
    headW: 63,
    hipY: -150,
    waistY: -182,
    chestY: -216,
    shoulderY: -240,
    neckTopY: -260,
    headCenterY: -294,
    shoulderHalfFront: 26,
    chestHalfFront: 24,
    waistHalfFront: 18.5,
    hipHalfFront: 27.5,
    chestDepthFront: 23,
    chestDepthBack: 19,
    waistDepthFront: 15.5,
    waistDepthBack: 15,
    hipDepthFront: 19,
    hipDepthBack: 23,
    thighLen: 70,
    shinLen: 68,
    upperArmLen: 46,
    forearmLen: 43,
  };
}

function inferHandPoses(
  id: HumanCharacterId,
  animation: string,
  hasRightTarget: boolean
): { left: HumanHandPose; right: HumanHandPose } {
  switch (animation) {
    case 'explain':
    case 'present':
    case 'greet':
      return { left: 'relaxed', right: 'openPalm' };
    case 'point':
      return { left: 'relaxed', right: 'pointing' };
    case 'petCat':
    case 'petDog':
    case 'bendDown':
      return { left: 'relaxed', right: 'petting' };
    case 'openDoor':
    case 'closeDoor':
      return { left: 'relaxed', right: 'doorHandleGrip' };
    case 'takeNotes':
      return { left: 'holdingClipboard', right: 'gripping' };
    case 'examinePet':
      return {
        left: 'supportingAnimal',
        right: id === 'VETNOT_VET_FEMALE_01' ? 'holdingStethoscope' : 'petting',
      };
    case 'carryPetCarrier':
      return { left: 'relaxed', right: 'gripping' };
    case 'reassure':
      return { left: 'openPalm', right: 'openPalm' };
    default:
      if (hasRightTarget) {
        return {
          left: 'relaxed',
          right: id === 'VETNOT_VET_FEMALE_01' ? 'holdingStethoscope' : 'petting',
        };
      }
      return { left: 'relaxed', right: 'openPalm' };
  }
}

/**
 * Draw sculpted layered female hair bun & optional wavy back ponytail tuft (owner).
 */
function drawFemaleBackHairLayer(
  ctx: CanvasRenderingContext2D,
  id: HumanCharacterId,
  pal: HumanPalette,
  mode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back',
  sway: number
): void {
  const isOwner = id === 'VETNOT_OWNER_FEMALE_01';

  // High swirled bun position adapts organically per angle
  const bunX =
    mode === 'side'
      ? -25
      : mode === 'threeQuarter'
        ? -20
        : mode === 'rearThreeQuarter'
          ? 12
          : mode === 'front'
            ? -8
            : 0;
  const bunY = mode === 'side' ? -30 : -36;
  const bunRx = mode === 'back' ? 23 : 21;
  const bunRy = mode === 'back' ? 19 : 18;

  ctx.save();
  ctx.translate(bunX + sway * 1.4, bunY);
  ctx.rotate(mode === 'side' ? -0.42 : mode === 'threeQuarter' ? -0.28 : 0.04);

  // Sculpted lumpy braided/swirled bun silhouette (organic, not plain circle)
  const bunPts: Pt[] = [
    { x: -bunRx, y: 2 },
    { x: -bunRx * 0.85, y: -bunRy * 0.72 },
    { x: -bunRx * 0.22, y: -bunRy * 1.05 },
    { x: bunRx * 0.45, y: -bunRy * 0.92 },
    { x: bunRx * 0.96, y: -bunRy * 0.32 },
    { x: bunRx * 0.88, y: bunRy * 0.55 },
    { x: 0, y: bunRy * 0.88 },
    { x: -bunRx * 0.78, y: bunRy * 0.65 },
  ];
  traceSmoothClosedContour(ctx, bunPts, 0.52);
  fillVolumetricGradient(ctx, -bunRx, -bunRy, bunRx, bunRy, pal.hairHi, pal.hair, pal.hairSh);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Internal swirled hair lock lines
  applyContourStyle(ctx, 'hairStrand');
  ctx.beginPath();
  ctx.moveTo(-bunRx * 0.68, -2);
  ctx.bezierCurveTo(-bunRx * 0.15, -bunRy * 0.68, bunRx * 0.42, -bunRy * 0.48, bunRx * 0.7, 2);
  ctx.moveTo(-bunRx * 0.45, bunRy * 0.35);
  ctx.bezierCurveTo(0, -bunRy * 0.12, bunRx * 0.38, bunRy * 0.05, bunRx * 0.55, bunRy * 0.45);
  ctx.stroke();

  // Soft glossy highlight arc on upper bun
  ctx.strokeStyle = 'rgba(255, 224, 188, 0.34)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-bunRx * 0.48, -bunRy * 0.52);
  ctx.quadraticCurveTo(0, -bunRy * 0.78, bunRx * 0.36, -bunRy * 0.48);
  ctx.stroke();

  // Teal hair tie band for female veterinarian
  if (!isOwner) {
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.ellipse(0, bunRy * 0.68, bunRx * 0.58, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();
  }
  ctx.restore();

  // Loose wavy back hair tuft for female owner (signature from reference sheet!)
  if (isOwner) {
    const tuftX = mode === 'side' ? -27 : mode === 'threeQuarter' ? -26 : mode === 'front' ? -22 : 0;
    ctx.save();
    ctx.translate(tuftX + sway * 2.2, -2);
    ctx.beginPath();
    ctx.moveTo(4, -14);
    ctx.bezierCurveTo(-10, -8, -19, 6, -15, 22);
    ctx.bezierCurveTo(-13, 30, -21, 34, -14, 38);
    ctx.bezierCurveTo(-4, 41, 4, 30, 6, 18);
    ctx.bezierCurveTo(12, 26, 20, 24, 18, 12);
    ctx.bezierCurveTo(16, -2, 12, -10, 4, -14);
    ctx.closePath();
    fillVolumetricGradient(ctx, -18, -12, 14, 36, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    applyContourStyle(ctx, 'hairStrand');
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.bezierCurveTo(-9, 4, -10, 18, -9, 31);
    ctx.moveTo(5, -4);
    ctx.bezierCurveTo(4, 8, 2, 18, -1, 27);
    ctx.stroke();
    ctx.restore();
  }

  // Cranial rear hair cap behind ears/neck
  if (mode !== 'back' && mode !== 'rearThreeQuarter') {
    const capShift = mode === 'side' ? -8 : mode === 'threeQuarter' ? -5 : 0;
    ctx.beginPath();
    ctx.ellipse(capShift, -2, mode === 'side' ? 31 : 35, 34, 0, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, -34, -34, 30, 30, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();
  }
}

/**
 * Draw sculpted organic human head (all 5 distinct geometries: front, 3/4, TRUE side profile,
 * rear 3/4, back) with cheekbone volume, tapered jaw, expressive 10-layer eyes, soft nose,
 * natural mouth, layered hair strands, gold hoops / beard stubble.
 */
export function drawOrganicHumanHead(
  ctx: CanvasRenderingContext2D,
  id: HumanCharacterId,
  mode: 'front' | 'threeQuarter' | 'side' | 'rearThreeQuarter' | 'back',
  pose: HumanActingPose,
  expression: string,
  quality: CharacterQuality,
  lookX = 0,
  lookY = 0
): void {
  const pal = getHumanPalette(id);
  const expr = resolveExpression('human', expression);
  const hairSway = pose.hairSway * 3.2;

  ctx.save();

  // 1. Back hair layer
  if (!pal.isMale) {
    drawFemaleBackHairLayer(ctx, id, pal, mode, hairSway);
  }

  // 2. Full back / rear three-quarter head
  if (mode === 'back' || mode === 'rearThreeQuarter') {
    const isRear34 = mode === 'rearThreeQuarter';
    if (isRear34) {
      // Slight peek of cheek & ear on side
      ctx.beginPath();
      ctx.ellipse(-22, 6, 13, 21, 0.14, 0, Math.PI * 2);
      fillVolumetricGradient(ctx, -34, -12, -10, 26, pal.skinHi, pal.skin, pal.skinSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();

      // Side ear
      ctx.beginPath();
      ctx.ellipse(-18, 7, 5.5, 8.2, -0.15, 0, Math.PI * 2);
      fillVolumetricGradient(ctx, -23, 0, -13, 14, pal.skinHi, pal.skin, pal.skinSh);
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
    }

    // Back skull covered in rich layered hair
    const skullPts: Pt[] = [
      { x: 0, y: -36 },
      { x: 24, y: -30 },
      { x: 33, y: -8 },
      { x: 30, y: 18 },
      { x: 14, y: 31 },
      { x: 0, y: 33 },
      { x: -16, y: 30 },
      { x: -30, y: 16 },
      { x: -32, y: -10 },
      { x: -22, y: -30 },
    ];
    traceSmoothClosedContour(ctx, skullPts, 0.48);
    fillVolumetricGradient(ctx, -30, -34, 28, 30, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Swept vertical hair texture lines
    applyContourStyle(ctx, 'hairStrand');
    for (const hx of [-16, -6, 6, 16]) {
      ctx.beginPath();
      ctx.moveTo(hx * 0.7, -28);
      ctx.quadraticCurveTo(hx * 1.15, 0, hx * 0.85, 25);
      ctx.stroke();
    }

    if (!pal.isMale) {
      drawFemaleBackHairLayer(ctx, id, pal, mode, hairSway);
    } else {
      // Male crown tousled spikes visible from behind
      ctx.beginPath();
      ctx.moveTo(-22, -26);
      ctx.bezierCurveTo(-18, -44, -6, -42, -2, -34);
      ctx.bezierCurveTo(4, -46, 16, -44, 18, -32);
      ctx.bezierCurveTo(26, -38, 32, -28, 26, -18);
      ctx.closePath();
      fillVolumetricGradient(ctx, -22, -45, 28, -18, pal.hairHi, pal.hair, pal.hairSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // 3. TRUE SCULPTED SIDE PROFILE (fixes flat V3.6.1 profile!)
  if (mode === 'side') {
    // Organic side head profile facing RIGHT (+x): forehead -> brow -> cute nose -> lips -> chin -> jaw
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.bezierCurveTo(16, -34, 28, -22, 29, -8); // forehead
    ctx.bezierCurveTo(29.5, -3, 28.5, 0, 30, 3); // brow indent
    ctx.bezierCurveTo(35.5, 7.5, 37.5, 11.2, 34.5, 13.5); // sculpted upturned nose tip
    ctx.bezierCurveTo(32.5, 15.0, 29.8, 15.2, 29.2, 17.5); // philtrum
    ctx.bezierCurveTo(31.0, 19.5, 30.8, 22.8, 28.6, 25.0); // upper/lower lip
    ctx.bezierCurveTo(29.2, 29.2, 25.5, 33.8, 17.5, 35.2); // rounded chin
    ctx.bezierCurveTo(4, 37.0, -14, 32.5, -22, 18); // soft curved jawline
    ctx.bezierCurveTo(-29, 4, -27, -26, -6, -34); // rear skull
    ctx.closePath();
    fillVolumetricGradient(ctx, -20, -32, 32, 34, pal.skinHi, pal.skin, pal.skinSh);
    fillClippedRimLight(ctx, -2.2, 1.5, 'rgba(255, 252, 244, 0.32)', 2.4);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Male soft jaw stubble in profile
    if (pal.isMale) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(28, 21);
      ctx.bezierCurveTo(29, 30, 23, 35, 13, 35.5);
      ctx.bezierCurveTo(0, 35.5, -13, 30, -16, 17);
      ctx.quadraticCurveTo(-2, 27, 16, 26);
      ctx.quadraticCurveTo(24, 25, 28, 21);
      ctx.closePath();
      ctx.fillStyle = 'rgba(90, 52, 30, 0.24)';
      ctx.fill();
      ctx.restore();
    }

    // Warm cheek blush
    ctx.fillStyle = pal.blush;
    ctx.beginPath();
    ctx.ellipse(16, 15, 7.8, 4.8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Expressive large side-profile eye
    const eyeOpen = clamp(expr.eyeOpen * pose.blinkOpen, 0, 1.15);
    const mouthM = getHumanMouthMetrics(expr.mouth);
    drawPremiumEye(ctx, {
      cx: 17.5,
      cy: 3,
      rx: 7.4,
      ry: 9.6,
      irisColor: pal.eyeIris,
      irisInnerColor: pal.eyeInner,
      species: 'human',
      openAmount: eyeOpen,
      upperLidDroop: expr.upperLidDroop,
      upperLidTilt: expr.upperLidTilt,
      lowerLidLift: expr.lowerLidLift,
      closedMode: expr.closedMode,
      pupilScale: expr.pupilScale,
      lookX: clamp(0.32 + lookX * 0.35, -0.2, 0.55),
      lookY: clamp(lookY * 0.4, -0.4, 0.4),
      lashes: pal.isMale ? 'none' : 'feminine',
      side: 1,
      quality,
    });

    // Side eyebrow
    ctx.strokeStyle = pal.hairSh;
    ctx.lineWidth = pal.isMale ? 3.8 : 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -10.5 - expr.browLift * 3.2);
    ctx.quadraticCurveTo(19, -14.2 - expr.browLift * 3.5, 26, -10.2 - expr.browLift * 2.5);
    ctx.stroke();

    // Side profile smile / open mouth
    const mOpen = mouthM.open;
    if (mOpen > 0.28) {
      ctx.fillStyle = '#5B1A1E';
      ctx.beginPath();
      ctx.moveTo(29.2, 20.5);
      ctx.quadraticCurveTo(21, 21, 18.5, 22.8);
      ctx.quadraticCurveTo(21, 27 + mOpen * 4, 28.6, 24.8);
      ctx.closePath();
      ctx.fill();
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    } else {
      applyContourStyle(ctx, 'mid', '#4A2018');
      ctx.beginPath();
      ctx.moveTo(29.0, 21.8);
      ctx.quadraticCurveTo(22.5, 22.4 + mouthM.curve * 3.8, 17.5, 20.4 - mouthM.curve * 2.0);
      ctx.stroke();
    }

    // Layered side hair crown
    if (pal.isMale) {
      ctx.beginPath();
      ctx.moveTo(-14, 20);
      ctx.bezierCurveTo(-29, 12, -33, -14, -22, -30);
      ctx.bezierCurveTo(-28, -38, -14, -42, -8, -36);
      ctx.bezierCurveTo(-2, -48, 14, -46, 20, -35);
      ctx.bezierCurveTo(30, -38, 37, -28, 30, -18);
      ctx.bezierCurveTo(20, -24, 8, -22, 0, -12);
      ctx.bezierCurveTo(-4, -2, -4, 8, -10, 14);
      ctx.closePath();
      fillVolumetricGradient(ctx, -28, -46, 30, 18, pal.hairHi, pal.hair, pal.hairSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    } else {
      // Swept wavy side crown & temple wave
      ctx.beginPath();
      ctx.moveTo(-12, 24);
      ctx.bezierCurveTo(-30, 16, -34, -12, -20, -30);
      ctx.bezierCurveTo(-6, -42, 18, -39, 28, -24);
      ctx.bezierCurveTo(21, -24, 12, -19, 6, -10);
      ctx.bezierCurveTo(1, 0, -2, 12, -12, 24);
      ctx.closePath();
      fillVolumetricGradient(ctx, -28, -38, 26, 22, pal.hairHi, pal.hair, pal.hairSh);
      applyContourStyle(ctx, 'outer');
      ctx.stroke();

      // Wavy face-framing side lock
      ctx.beginPath();
      ctx.moveTo(8, -16);
      ctx.bezierCurveTo(2, -2, 8, 12, 3, 24);
      ctx.bezierCurveTo(0, 30, -4, 31, -6, 28);
      ctx.bezierCurveTo(-2, 18, -4, 4, 2, -16);
      ctx.closePath();
      fillVolumetricGradient(ctx, -4, -14, 10, 28, pal.hairHi, pal.hair, pal.hairSh);
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
    }

    // Side ear (with inner contour + gold hoop for female owner)
    ctx.beginPath();
    ctx.ellipse(-6, 10, 6.2, 8.8, -0.1, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, -12, 2, 0, 18, pal.skinHi, pal.skin, pal.skinSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    applyContourStyle(ctx, 'crease', 'rgba(140, 82, 52, 0.5)');
    ctx.beginPath();
    ctx.arc(-6.2, 10.5, 3.1, 0.5, 4.1);
    ctx.stroke();

    if (id === 'VETNOT_OWNER_FEMALE_01') {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-6, 20.5, 4.4, -0.6, Math.PI * 1.45);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // 4. FRONT & 3/4 FRONT SCULPTED HEAD (cheek fullness + tapered soft chin)
  const is34 = mode === 'threeQuarter';
  const shiftX = is34 ? 6.5 : 0;

  // Back/side ears behind jawline
  const earList = is34 ? [{ x: -29, y: 8, rx: 6.2, ry: 8.8, showHoop: true }] : [
    { x: -31, y: 8, rx: 5.6, ry: 8.4, showHoop: true },
    { x: 31, y: 8, rx: 5.6, ry: 8.4, showHoop: true },
  ];
  for (const ear of earList) {
    ctx.beginPath();
    ctx.ellipse(ear.x, ear.y, ear.rx, ear.ry, ear.x < 0 ? -0.12 : 0.12, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, ear.x - 6, ear.y - 8, ear.x + 6, ear.y + 8, pal.skinHi, pal.skin, pal.skinSh);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    applyContourStyle(ctx, 'crease', 'rgba(140, 82, 52, 0.45)');
    ctx.beginPath();
    ctx.arc(ear.x, ear.y + 0.6, 2.7, 0.4, 3.8);
    ctx.stroke();

    if (id === 'VETNOT_OWNER_FEMALE_01' && ear.showHoop) {
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ear.x, ear.y + 10.2, 4.4, -0.6, Math.PI * 1.45);
      ctx.stroke();
    }
  }

  // Sculpted cartoon face contour (wider warm cheeks, gentle tapered chin — NOT a plain circle!)
  const chinW = pal.isMale ? 15.5 : 11.5;
  const cheekW = pal.isMale ? 30.5 : 31.5;
  const facePts: Pt[] = [
    { x: 0, y: -34 },
    { x: cheekW * 0.82, y: -27 },
    { x: cheekW, y: -6 },
    { x: cheekW + (is34 ? 2.5 : 0.5), y: 12 }, // warm apple cheek
    { x: chinW + (is34 ? 4 : 0), y: 29 },
    { x: shiftX * 0.5, y: 35.5 }, // chin
    { x: -chinW + (is34 ? 1 : 0), y: 29 },
    { x: -cheekW + (is34 ? 2 : 0), y: 11 },
    { x: -cheekW, y: -7 },
    { x: -cheekW * 0.82, y: -27 },
  ];
  traceSmoothClosedContour(ctx, facePts, 0.48);
  fillVolumetricGradient(ctx, -28, -32, 28, 35, pal.skinHi, pal.skin, pal.skinSh);
  fillClippedRimLight(ctx, 2.0, 1.5, 'rgba(255, 252, 245, 0.36)', 2.5);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Male soft warm stubble along lower jaw & upper lip
  if (pal.isMale) {
    ctx.save();
    traceSmoothClosedContour(ctx, facePts, 0.48);
    ctx.clip();
    ctx.fillStyle = 'rgba(90, 52, 30, 0.22)';
    ctx.beginPath();
    ctx.moveTo(-30, 11);
    ctx.quadraticCurveTo(-18, 25, shiftX * 0.5, 26.5);
    ctx.quadraticCurveTo(22, 25, 34, 11);
    ctx.lineTo(34, 42);
    ctx.lineTo(-34, 42);
    ctx.closePath();
    ctx.fill();
    // Subtle mustache shadow bridge
    ctx.beginPath();
    ctx.ellipse(shiftX, 17.5, 11.5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft rosy cheek blush
  const leftCheekX = is34 ? -10 : -18;
  const rightCheekX = is34 ? 22 : 18;
  ctx.fillStyle = pal.blush;
  ctx.beginPath();
  ctx.ellipse(leftCheekX, 14.5, 7.6, 4.6, -0.08, 0, Math.PI * 2);
  ctx.ellipse(rightCheekX, 14.5, is34 ? 6.4 : 7.6, 4.4, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Large expressive 10-layer animated-film eyes
  const eyeOpen = clamp(expr.eyeOpen * pose.blinkOpen, 0, 1.15);
  const mouthM = getHumanMouthMetrics(expr.mouth);
  const lx = is34 ? -6.5 : -13.2;
  const rx = is34 ? 17.2 : 13.2;
  drawPremiumEye(ctx, {
    cx: lx,
    cy: 2.2,
    rx: is34 ? 8.2 : 8.0,
    ry: 10.2,
    irisColor: pal.eyeIris,
    irisInnerColor: pal.eyeInner,
    species: 'human',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.14 : 0) + lookX * 0.35, -0.45, 0.45),
    lookY: clamp(lookY * 0.38, -0.4, 0.4),
    lashes: pal.isMale ? 'none' : 'feminine',
    side: -1,
    quality,
  });
  drawPremiumEye(ctx, {
    cx: rx,
    cy: 2.2,
    rx: is34 ? 7.2 : 8.0,
    ry: 10.0,
    irisColor: pal.eyeIris,
    irisInnerColor: pal.eyeInner,
    species: 'human',
    openAmount: eyeOpen,
    upperLidDroop: expr.upperLidDroop,
    upperLidTilt: expr.upperLidTilt,
    lowerLidLift: expr.lowerLidLift,
    closedMode: expr.closedMode,
    pupilScale: expr.pupilScale,
    lookX: clamp((is34 ? 0.14 : 0) + lookX * 0.35, -0.45, 0.45),
    lookY: clamp(lookY * 0.38, -0.4, 0.4),
    lashes: pal.isMale ? 'none' : 'feminine',
    side: 1,
    quality,
  });

  // Expressive sculpted eyebrows
  const browTilt = expr.browTilt * 6.5;
  const browY = -11.6 - expr.browLift * 3.6;
  ctx.strokeStyle = pal.hairSh;
  ctx.lineWidth = pal.isMale ? 4.2 : 2.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(lx - 7.5, browY + 1.8 - browTilt);
  ctx.quadraticCurveTo(lx, browY - 2.6, lx + 7.2, browY + 0.6 + browTilt);
  ctx.moveTo(rx - 6.8, browY + 0.6 + browTilt);
  ctx.quadraticCurveTo(rx, browY - 2.6, rx + 7.0, browY + 1.8 - browTilt);
  ctx.stroke();

  // Soft sculpted nose with warm underside shadow
  const noseX = shiftX + (is34 ? 1.5 : 0);
  ctx.fillStyle = 'rgba(205, 136, 94, 0.36)';
  ctx.beginPath();
  ctx.ellipse(noseX, 11.4, 4.4, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  applyContourStyle(ctx, 'inner', 'rgba(130, 74, 46, 0.65)');
  ctx.beginPath();
  if (is34) {
    ctx.moveTo(noseX - 1.2, 6.2);
    ctx.quadraticCurveTo(noseX + 4.8, 10.2, noseX - 0.5, 12.2);
  } else {
    ctx.moveTo(noseX - 3.6, 10.8);
    ctx.quadraticCurveTo(noseX, 13.0, noseX + 3.6, 10.8);
  }
  ctx.stroke();

  // Expressive mouth (open happy smile with upper teeth & pink tongue, or warm curved smile/frown)
  const mx = shiftX;
  const my = 21.8;
  const mw = (10.5 + Math.abs(mouthM.curve) * 4.5) * (is34 ? 0.92 : 1);
  if (mouthM.open > 0.32) {
    const mh = 5.5 + mouthM.open * 7.2;
    const traceOpenMouth = () => {
      ctx.beginPath();
      ctx.moveTo(mx - mw, my - mouthM.curve * 1.6);
      ctx.quadraticCurveTo(mx, my + (mouthM.curve > 0 ? 1.2 : -2.2), mx + mw, my - mouthM.curve * 1.6);
      ctx.bezierCurveTo(mx + mw * 0.85, my + mh, mx - mw * 0.85, my + mh, mx - mw, my - mouthM.curve * 1.6);
      ctx.closePath();
    };
    ctx.fillStyle = '#5E1A22';
    traceOpenMouth();
    ctx.fill();

    // Teeth highlight band + warm coral tongue
    ctx.save();
    ctx.clip();
    if (mouthM.curve >= -0.05) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx - mw, my - 3, mw * 2, 4.2);
    }
    ctx.fillStyle = '#E8737A';
    ctx.beginPath();
    ctx.ellipse(mx, my + mh * 0.78, mw * 0.62, mh * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    traceOpenMouth();
    applyContourStyle(ctx, 'inner', '#3B1217');
    ctx.stroke();
  } else {
    applyContourStyle(ctx, 'mid', '#4A1F18');
    ctx.beginPath();
    ctx.moveTo(mx - mw * 0.82, my - mouthM.curve * 2.2);
    ctx.quadraticCurveTo(mx, my + mouthM.curve * 6.0, mx + mw * 0.82, my - mouthM.curve * 2.2);
    ctx.stroke();
  }

  // 5. Front layered hair (swept volume, natural part, glossy rim)
  if (pal.isMale) {
    // Tousled swept-up male hair matching pet-owners-01 reference
    ctx.beginPath();
    ctx.moveTo(-31, 4);
    ctx.bezierCurveTo(-36, -10, -34, -24, -27, -30);
    ctx.bezierCurveTo(-35, -34, -30, -40, -21, -37);
    ctx.bezierCurveTo(-24, -46, -12, -48, -6, -40);
    ctx.bezierCurveTo(-2, -52, 12, -50, 16, -39);
    ctx.bezierCurveTo(26, -47, 35, -39, 28, -28);
    ctx.bezierCurveTo(36, -24, 36, -10, 31, 4);
    ctx.bezierCurveTo(28, -8, 25, -18, 19, -22);
    ctx.bezierCurveTo(10, -26, -6, -25, -18, -20);
    ctx.bezierCurveTo(-25, -15, -28, -6, -31, 4);
    ctx.closePath();
    fillVolumetricGradient(ctx, -32, -50, 32, -4, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Swept crown lock texture lines
    applyContourStyle(ctx, 'hairStrand');
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.quadraticCurveTo(-8, -36, 4, -41);
    ctx.moveTo(2, -25);
    ctx.quadraticCurveTo(12, -35, 22, -33);
    ctx.stroke();
  } else {
    // Lush parted wavy female bangs + twin organic face-framing locks
    const partX = is34 ? 4 : -3;
    // Left swept wave
    ctx.beginPath();
    ctx.moveTo(partX, -35);
    ctx.bezierCurveTo(-18, -39, -37, -24, -35, 2);
    ctx.bezierCurveTo(-34, 16, -28, 26, -25, 31 + hairSway * 0.4);
    ctx.bezierCurveTo(-22, 23, -24, 14, -25, 4);
    ctx.bezierCurveTo(-25, -10, -14, -20, partX, -24);
    ctx.closePath();
    fillVolumetricGradient(ctx, -35, -38, partX, 26, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Right swept wave
    ctx.beginPath();
    ctx.moveTo(partX - 2, -35);
    ctx.bezierCurveTo(18, -39, 36, -25, 35, 0);
    ctx.bezierCurveTo(35, 13, 39, 20, 32 + hairSway * 0.5, 29);
    ctx.bezierCurveTo(28, 22, 30, 12, 28, 1);
    ctx.bezierCurveTo(26, -12, 16, -20, partX - 2, -24);
    ctx.closePath();
    fillVolumetricGradient(ctx, partX, -38, 36, 26, pal.hairHi, pal.hair, pal.hairSh);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Warm glossy curved hair highlight ribbon
    ctx.strokeStyle = 'rgba(255, 226, 192, 0.34)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(-10, -31, 0, -29);
    ctx.moveTo(8, -29);
    ctx.quadraticCurveTo(18, -29, 26, -20);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw any of the 3 permanent Vet Not humans using the V3.6.2 organic geometry engine.
 */
export function drawOrganicHumanV362(
  ctx: CanvasRenderingContext2D,
  params: HumanDrawV362Params
): HumanWorldAnchors {
  const {
    id,
    x,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'idle',
    expression = id === 'VETNOT_VET_FEMALE_01' ? 'friendly' : 'happy',
    t = 0,
    quality = 'cinematic',
    lookX = 0,
    lookY = 0,
    rightHandWorldTarget,
    leftHandWorldTarget,
    handPoseRight,
    handPoseLeft,
  } = params;

  const pal = getHumanPalette(id);
  const prop = getHumanProportions(id);
  const pose = evaluateHumanActing(animation, expression, t);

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

  const isSide = mode === 'side';
  const isBack = mode === 'back' || mode === 'rearThreeQuarter';

  // Deformable spine curve (hip -> waist -> chest -> shoulder -> neck)
  const drop = pose.bodyOffsetY * 0.9;
  const breath = (pose.breathScale - 1) * -45;
  const lean = clamp(pose.torsoLean, -0.35, 0.58);
  const torsoLen = Math.abs(prop.shoulderY - prop.hipY);

  const hipCenter: Pt = { x: pose.hipShiftX * 0.5, y: prop.hipY + drop };
  const shoulderCenter: Pt = {
    x: hipCenter.x + Math.sin(lean) * torsoLen,
    y: hipCenter.y - Math.cos(lean) * torsoLen + breath,
  };
  // Curved natural S-spine control points (lumbar + thoracic bend!)
  const spineP1: Pt = {
    x: hipCenter.x + Math.sin(lean * 0.45) * (torsoLen * 0.36) + (isSide ? -4 : 0),
    y: hipCenter.y - Math.cos(lean * 0.45) * (torsoLen * 0.36),
  };
  const spineP2: Pt = {
    x: hipCenter.x + Math.sin(lean * 0.85) * (torsoLen * 0.72) + (isSide ? 4 : 0),
    y: hipCenter.y - Math.cos(lean * 0.85) * (torsoLen * 0.72),
  };

  const neckBase = sampleCubicSpine(hipCenter, spineP1, spineP2, shoulderCenter, 0.97);
  const neckLen = Math.abs(prop.neckTopY - prop.shoulderY);
  const headTilt = pose.headTilt + lean * 0.25;
  const neckTop: Pt = {
    x: neckBase.x + Math.sin(lean * 0.65) * neckLen,
    y: neckBase.y - Math.cos(lean * 0.65) * neckLen,
  };
  const headCenter: Pt = {
    x: neckTop.x + Math.sin(headTilt) * 30 + (isSide ? 2 : 0),
    y: neckTop.y - Math.cos(headTilt) * 30 + pose.headNodY * 0.4,
  };

  // Hip sockets & grounded leg IK (prevents stiff parallel sticks!)
  const stanceSpread = isSide ? 4 : mode === 'threeQuarter' ? 14 : 15;
  const hipL: Pt = { x: hipCenter.x - (isSide ? 2 : stanceSpread * 0.85), y: hipCenter.y + 4 };
  const hipR: Pt = { x: hipCenter.x + (isSide ? 2 : stanceSpread * 0.85), y: hipCenter.y + 4 };

  const isWalking = pose.posture === 'walk' || animation === 'walk' || animation === 'run';
  const walkPhase = t * (animation === 'run' ? 9.5 : 5.6);
  const walkAmt = isWalking ? 1 : 0;
  const strideX = isSide ? 32 : mode === 'threeQuarter' ? 24 : 10;
  const stepL = Math.sin(walkPhase) * strideX * walkAmt;
  const stepR = Math.sin(walkPhase + Math.PI) * strideX * walkAmt;
  const liftL = Math.max(0, Math.cos(walkPhase)) * 12 * walkAmt;
  const liftR = Math.max(0, Math.cos(walkPhase + Math.PI)) * 12 * walkAmt;

  // Natural relaxed athletic contrapposto stance when idle (matches reference sheets!)
  const isStraightFrontBack = (mode === 'front' || mode === 'back') && !isWalking;
  const footBaseY = isStraightFrontBack ? -9 : -12;
  const footTargetL: Pt = {
    x: isSide
      ? hipCenter.x - 10 + stepL
      : mode === 'threeQuarter'
        ? hipCenter.x - 18 + stepL
        : hipCenter.x - 15,
    y: footBaseY - liftL,
  };
  const footTargetR: Pt = {
    x: isSide
      ? hipCenter.x + 12 + stepR
      : mode === 'threeQuarter'
        ? hipCenter.x + 20 + stepR
        : hipCenter.x + 15,
    y: footBaseY - liftR,
  };

  const kneeBendSignL: 1 | -1 = isStraightFrontBack ? 1 : -1;
  const kneeBendSignR: 1 | -1 = isStraightFrontBack ? -1 : -1;
  const legL = solveOrganicTwoBoneIK(hipL, footTargetL, prop.thighLen, prop.shinLen, kneeBendSignL);
  const legR = solveOrganicTwoBoneIK(hipR, footTargetR, prop.thighLen, prop.shinLen, kneeBendSignR);

  // Shoulders & organic arms (with optional world-space IK targets!)
  const shOff = isSide ? 4 : mode === 'threeQuarter' ? prop.shoulderHalfFront * 0.86 : prop.shoulderHalfFront;
  const shL: Pt = { x: shoulderCenter.x - shOff, y: shoulderCenter.y + 8 };
  const shR: Pt = { x: shoulderCenter.x + shOff * (isSide ? 0.4 : 1), y: shoulderCenter.y + 8 };

  const worldToLocal = (wp: { x: number; y: number }): Pt => ({
    x: ((wp.x - x) / scale) * facing,
    y: (wp.y - groundY) / scale,
  });

  const computeFKArm = (sh: Pt, upperRad: number, foreRad: number): { mid: Pt; end: Pt } => {
    const mid: Pt = {
      x: sh.x + Math.sin(upperRad) * prop.upperArmLen,
      y: sh.y + Math.cos(upperRad) * prop.upperArmLen,
    };
    const end: Pt = {
      x: mid.x + Math.sin(upperRad + foreRad) * prop.forearmLen,
      y: mid.y + Math.cos(upperRad + foreRad) * prop.forearmLen,
    };
    return { mid, end };
  };

  const armL = leftHandWorldTarget
    ? solveOrganicTwoBoneIK(shL, worldToLocal(leftHandWorldTarget), prop.upperArmLen, prop.forearmLen, -1)
    : computeFKArm(
        shL,
        isSide ? Math.sin(walkPhase + Math.PI) * 0.48 * walkAmt : -0.28 + pose.leftShoulder * 0.35,
        isSide ? 0.32 : 0.28 + Math.abs(pose.leftElbow) * 0.35
      );

  const armR = rightHandWorldTarget
    ? solveOrganicTwoBoneIK(shR, worldToLocal(rightHandWorldTarget), prop.upperArmLen, prop.forearmLen, 1)
    : computeFKArm(
        shR,
        animation === 'explain' || animation === 'present'
          ? 0.62
          : animation === 'point'
            ? 0.85
            : isSide && isWalking
              ? Math.sin(walkPhase) * 0.52
              : 0.24 + pose.rightShoulder * 0.35,
        animation === 'explain' || animation === 'present'
          ? 0.92
          : animation === 'point'
            ? 0.55
            : isSide && isWalking
              ? 0.38
              : 0.34 + Math.abs(pose.rightElbow) * 0.35
      );

  const inferredHands = inferHandPoses(id, animation, Boolean(rightHandWorldTarget));
  const poseHandL = handPoseLeft ?? inferredHands.left;
  const poseHandR = handPoseRight ?? inferredHands.right;

  // Limb anatomical taper profiles (NEVER uniform tubes!)
  const legProfile: LimbProfile = pal.isMale
    ? {
        rootLeft: 13.5,
        rootRight: 13.5,
        upperBellyLeft: 14.2,
        upperBellyRight: 14.5,
        midLeft: 11.2,
        midRight: 11.2,
        lowerBellyLeft: 11.8,
        lowerBellyRight: 11.4,
        endLeft: 9.4,
        endRight: 9.4,
      }
    : {
        rootLeft: 12.5,
        rootRight: 12.8,
        upperBellyLeft: 13.2,
        upperBellyRight: 13.8,
        midLeft: 9.4,
        midRight: 9.6,
        lowerBellyLeft: 10.6,
        lowerBellyRight: 9.6,
        endLeft: 7.4,
        endRight: 7.4,
      };

  const armProfile: LimbProfile = pal.isMale
    ? {
        rootLeft: 10.6,
        rootRight: 10.6,
        upperBellyLeft: 10.2,
        upperBellyRight: 10.0,
        midLeft: 8.6,
        midRight: 8.6,
        lowerBellyLeft: 8.4,
        lowerBellyRight: 8.2,
        endLeft: 6.2,
        endRight: 6.2,
      }
    : {
        rootLeft: 9.0,
        rootRight: 9.0,
        upperBellyLeft: 8.4,
        upperBellyRight: 8.4,
        midLeft: 7.2,
        midRight: 7.2,
        lowerBellyLeft: 7.4,
        lowerBellyRight: 7.2,
        endLeft: 5.2,
        endRight: 5.2,
      };

  const skinColors = { highlight: pal.skinHi, base: pal.skin, shadow: pal.skinSh };

  const pantStyle = (isBackLeg: boolean, side: 'left' | 'right') => {
    if (id === 'VETNOT_VET_FEMALE_01') {
      return {
        highlight: isBackLeg ? '#159A9C' : '#26B6B8',
        base: isBackLeg ? '#0E787A' : '#159A9C',
        shadow: '#095254',
      };
    }
    if (id === 'VETNOT_OWNER_FEMALE_01') {
      return {
        highlight: isBackLeg ? '#587EAD' : '#739BCC',
        base: isBackLeg ? '#466B98' : '#5F87B8',
        shadow: '#36547B',
        cuff: { color: '#9BBBE0', shadow: '#799EC8', height: 9.5, flare: 1.5 },
      };
    }
    return {
      highlight: isBackLeg ? '#C99E67' : '#E3BC88',
      base: isBackLeg ? '#B48853' : '#D5AC76',
      shadow: '#986F3E',
      cuff: { color: '#C49962', shadow: '#A47B48', height: 9.5, flare: 1.5 },
      cargoPocket: { side, color: '#D5AC76', shadow: '#B0854F' },
    };
  };

  const sleeveStyle = (isLeft: boolean, showPawBadge: boolean) => {
    if (id === 'VETNOT_VET_FEMALE_01') {
      return {
        highlight: '#FFFFFF',
        base: '#F5F8FC',
        shadow: '#CBD5E1',
        pawBadgeColor: showPawBadge ? '#0F766E' : undefined,
      };
    }
    if (id === 'VETNOT_OWNER_FEMALE_01') {
      return {
        highlight: '#FFFBF0',
        base: '#FBF4E4',
        shadow: '#DDD1B8',
        stripes: { color: '#155D75', fractions: [0.22, 0.44, 0.66], bandWidth: 6.2 },
        cuff: { color: '#155D75', shadow: '#0E4153', height: 8.2, flare: 1.1 },
      };
    }
    return {
      highlight: '#277F9C',
      base: '#14607A',
      shadow: '#0C4154',
      cuff: { color: '#0F4D63', shadow: '#083242', height: 7.5, flare: 0.9 },
      forearmSkin: { startFrac: 0.62, highlight: pal.skinHi, base: pal.skin, shadow: pal.skinSh },
      watch: isLeft ? { bandColor: '#1E293B', screenColor: '#475569' } : undefined,
    };
  };

  const shoeStripe =
    id === 'VETNOT_VET_FEMALE_01' ? undefined : id === 'VETNOT_OWNER_FEMALE_01' ? '#155D75' : '#14607A';
  const doubleStripe = id === 'VETNOT_OWNER_MALE_01';

  const drawSingleArm = (
    sh: Pt,
    arm: { mid: Pt; end: Pt },
    isLeft: boolean,
    handPose: HumanHandPose,
    showPaw: boolean
  ) => {
    drawTaperedLimbEnvelope(ctx, sh, arm.mid, arm.end, armProfile, sleeveStyle(isLeft, showPaw));
    const handAng = Math.atan2(arm.end.y - arm.mid.y, arm.end.x - arm.mid.x);
    drawOrganicHand(ctx, arm.end, handAng, 0.96, handPose, skinColors, isLeft ? -1 : 1);

    // Optional clipboard prop for vet takeNotes animation
    if (handPose === 'holdingClipboard') {
      ctx.save();
      ctx.translate(arm.end.x + 8, arm.end.y - 6);
      ctx.rotate(-0.22);
      ctx.fillStyle = '#2C5282';
      ctx.beginPath();
      ctx.roundRect(-14, -20, 28, 38, 4);
      ctx.fill();
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-10.5, -14, 21, 28);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-6, -22, 12, 6);
      ctx.restore();
    }
  };

  // --- BEGIN DRAWING ---
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);

  // Ground contact shadow
  drawOrganicGroundShadow(ctx, hipCenter.x, 1, isSide ? 42 : 48, 10, 0.22);

  // Far arm behind torso in side/3-4 views
  if (isSide || mode === 'threeQuarter' || mode === 'rearThreeQuarter') {
    drawSingleArm(shL, armL, true, poseHandL, false);
  }

  // Far leg (back leg)
  drawTaperedLimbEnvelope(ctx, hipL, legL.mid, legL.end, legProfile, pantStyle(true, 'left'));
  drawSculptedSneaker(
    ctx,
    legL.end,
    isSide ? 'side' : isBack ? 'back' : mode === 'threeQuarter' ? 'threeQuarter' : 'front',
    1,
    shoeStripe,
    doubleStripe
  );

  // Near leg
  drawTaperedLimbEnvelope(ctx, hipR, legR.mid, legR.end, legProfile, pantStyle(false, 'right'));
  drawSculptedSneaker(
    ctx,
    legR.end,
    isSide ? 'side' : isBack ? 'back' : mode === 'threeQuarter' ? 'threeQuarter' : 'front',
    1,
    shoeStripe,
    doubleStripe
  );

  // Sculpted organic pelvis bridge connecting legs smoothly (NO gap or flat bar!)
  const pelvisSections: EnvelopeSection[] = isSide
    ? [
        { t: 0.0, left: prop.hipDepthBack * 0.95, right: prop.hipDepthFront * 0.92 },
        { t: 0.22, left: prop.hipDepthBack * 1.05, right: prop.hipDepthFront * 0.96 },
        { t: 0.44, left: prop.waistDepthBack * 1.04, right: prop.waistDepthFront * 1.04 },
      ]
    : [
        { t: 0.0, left: prop.hipHalfFront * 0.92, right: prop.hipHalfFront * 0.92 },
        { t: 0.2, left: prop.hipHalfFront * 1.02, right: prop.hipHalfFront * 1.02 },
        { t: 0.42, left: prop.waistHalfFront * 1.08, right: prop.waistHalfFront * 1.08 },
      ];
  const pelvisPts = buildSpineEnvelopePoints(hipCenter, spineP1, spineP2, shoulderCenter, pelvisSections, 12, 0);
  const pStyle = pantStyle(false, 'right');
  traceSmoothClosedContour(ctx, pelvisPts, 0.46);
  fillVolumetricGradient(ctx, hipCenter.x - 28, hipCenter.y - 36, hipCenter.x + 28, hipCenter.y + 12, pStyle.highlight, pStyle.base, pStyle.shadow);
  applyContourStyle(ctx, 'outer');
  ctx.stroke();

  // Integrated neck & trapezius collar (organic bridge from ribcage to skull base!)
  const neckWBase = isSide ? 11 : pal.isMale ? 15 : 12.5;
  const neckWTop = isSide ? 9.5 : pal.isMale ? 11.5 : 9.2;
  ctx.beginPath();
  ctx.moveTo(neckBase.x - neckWBase * 1.35, neckBase.y + 8);
  ctx.bezierCurveTo(
    neckBase.x - neckWBase * 0.9,
    neckBase.y - 4,
    neckTop.x - neckWTop,
    neckTop.y + 8,
    neckTop.x - neckWTop,
    neckTop.y - 10
  );
  ctx.lineTo(neckTop.x + neckWTop, neckTop.y - 10);
  ctx.bezierCurveTo(
    neckTop.x + neckWTop,
    neckTop.y + 8,
    neckBase.x + neckWBase * 0.9,
    neckBase.y - 4,
    neckBase.x + neckWBase * 1.35,
    neckBase.y + 8
  );
  ctx.closePath();
  fillVolumetricGradient(ctx, neckTop.x - 12, neckTop.y - 6, neckBase.x + 14, neckBase.y + 8, pal.skinHi, pal.skin, pal.skinSh);
  applyContourStyle(ctx, 'mid');
  ctx.stroke();

  // Soft cast shadow right beneath chin on upper neck (grounds head visually!)
  ctx.fillStyle = 'rgba(130, 74, 46, 0.24)';
  ctx.beginPath();
  ctx.ellipse(neckTop.x, neckTop.y + 1, neckWTop * 0.95, 5.5, headTilt * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // --- SCULPTED ORGANIC MULTI-SEGMENT TORSO (NEVER A RECTANGLE!) ---
  const torsoSections: EnvelopeSection[] = isSide
    ? [
        { t: 0.08, left: prop.hipDepthBack * 0.98, right: prop.hipDepthFront * 0.92 },
        { t: 0.36, left: prop.waistDepthBack, right: prop.waistDepthFront },
        { t: 0.72, left: prop.chestDepthBack * 1.04, right: prop.chestDepthFront * 1.08 },
        { t: 0.94, left: prop.chestDepthBack * 0.76, right: prop.chestDepthFront * 0.72 },
      ]
    : [
        { t: 0.08, left: prop.hipHalfFront * 0.96, right: prop.hipHalfFront * 0.96 },
        { t: 0.36, left: prop.waistHalfFront, right: prop.waistHalfFront },
        { t: 0.72, left: prop.chestHalfFront * 1.04, right: prop.chestHalfFront * 1.04 },
        { t: 0.96, left: prop.shoulderHalfFront * 0.92, right: prop.shoulderHalfFront * 0.92 },
      ];

  const torsoPts = buildSpineEnvelopePoints(hipCenter, spineP1, spineP2, shoulderCenter, torsoSections, 4, 9);

  if (id === 'VETNOT_OWNER_FEMALE_01') {
    // Cream & petrol curved horizontal striped sweater
    traceSmoothClosedContour(ctx, torsoPts, 0.48);
    fillVolumetricGradient(ctx, shoulderCenter.x - 32, shoulderCenter.y, shoulderCenter.x + 32, hipCenter.y, '#FFFDF6', '#FBF4E4', '#DED2B8');

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = '#155D75';
    ctx.lineWidth = 7.4;
    for (const frac of [0.22, 0.42, 0.62, 0.80]) {
      const s = sampleCubicSpine(hipCenter, spineP1, spineP2, shoulderCenter, frac);
      ctx.beginPath();
      ctx.moveTo(s.x - s.nx * 46, s.y - s.ny * 46);
      ctx.quadraticCurveTo(s.x - s.tx * 5, s.y - s.ty * 5, s.x + s.nx * 46, s.y + s.ny * 46);
      ctx.stroke();
    }
    ctx.restore();

    traceSmoothClosedContour(ctx, torsoPts, 0.48);
    fillClippedRimLight(ctx, 2.2, 1.5, 'rgba(255, 255, 250, 0.38)', 2.4);
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Ribbed dark petrol crew-neck collar
    ctx.fillStyle = '#155D75';
    ctx.beginPath();
    ctx.ellipse(neckBase.x, neckBase.y + 4, isSide ? 11.5 : 15.5, 5.2, lean, 0, Math.PI * 2);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();

    // Brown leather belt + gold rectangular buckle
    const beltS = sampleCubicSpine(hipCenter, spineP1, spineP2, shoulderCenter, 0.14);
    const beltHalf = isSide ? prop.waistDepthFront * 1.12 : prop.hipHalfFront * 0.96;
    ctx.save();
    ctx.translate(beltS.x, beltS.y);
    ctx.rotate(lean);
    ctx.fillStyle = '#7A4824';
    ctx.beginPath();
    ctx.roundRect(-beltHalf, -4.8, beltHalf * 2, 9.6, 3.2);
    ctx.fill();
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    if (!isBack) {
      const bx = isSide ? beltHalf - 6 : mode === 'threeQuarter' ? 4 : 0;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.roundRect(bx - 5.5, -5.2, 11, 10.4, 2.5);
      ctx.fill();
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    }
    ctx.restore();
  } else if (id === 'VETNOT_OWNER_MALE_01') {
    // Inner white crew-neck t-shirt + outer open dark petrol zip hoodie
    traceSmoothClosedContour(ctx, torsoPts, 0.46);
    fillVolumetricGradient(ctx, shoulderCenter.x - 36, shoulderCenter.y, shoulderCenter.x + 36, hipCenter.y, '#FFFFFF', '#F8FAFC', '#DCE3EC');
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    if (isBack) {
      traceSmoothClosedContour(ctx, torsoPts, 0.46);
      fillVolumetricGradient(ctx, shoulderCenter.x - 36, shoulderCenter.y, shoulderCenter.x + 36, hipCenter.y, '#277F9C', '#14607A', '#0B3E50');
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    } else if (isSide) {
      // Side hoodie wraps full back & side chest with visible white tee slice at front
      const hoodieSideSections: EnvelopeSection[] = [
        { t: 0.04, left: prop.hipDepthBack * 1.08, right: prop.hipDepthFront * 0.72 },
        { t: 0.36, left: prop.waistDepthBack * 1.12, right: prop.waistDepthFront * 0.76 },
        { t: 0.72, left: prop.chestDepthBack * 1.14, right: prop.chestDepthFront * 0.78 },
        { t: 0.96, left: prop.chestDepthBack * 0.88, right: prop.chestDepthFront * 0.65 },
      ];
      const hPts = buildSpineEnvelopePoints(hipCenter, spineP1, spineP2, shoulderCenter, hoodieSideSections, 4, 8);
      traceSmoothClosedContour(ctx, hPts, 0.46);
      fillVolumetricGradient(ctx, shoulderCenter.x - 28, shoulderCenter.y, shoulderCenter.x + 22, hipCenter.y, '#277F9C', '#14607A', '#0B3E50');
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    } else {
      // Open left & right hoodie panels framing crisp white tee center
      const openOff = mode === 'threeQuarter' ? 6 : 0;
      const drawPanel = (isLeftPanel: boolean) => {
        const sSign = isLeftPanel ? -1 : 1;
        const innerEdge = openOff + sSign * 10.5;
        const pSections: EnvelopeSection[] = [
          {
            t: 0.05,
            left: isLeftPanel ? prop.hipHalfFront * 1.06 : -innerEdge,
            right: isLeftPanel ? innerEdge : prop.hipHalfFront * 1.06,
          },
          {
            t: 0.38,
            left: isLeftPanel ? prop.waistHalfFront * 1.14 : -innerEdge,
            right: isLeftPanel ? innerEdge : prop.waistHalfFront * 1.14,
          },
          {
            t: 0.74,
            left: isLeftPanel ? prop.chestHalfFront * 1.12 : -innerEdge,
            right: isLeftPanel ? innerEdge : prop.chestHalfFront * 1.12,
          },
          {
            t: 0.96,
            left: isLeftPanel ? prop.shoulderHalfFront * 0.98 : -innerEdge + 2,
            right: isLeftPanel ? innerEdge - 2 : prop.shoulderHalfFront * 0.98,
          },
        ];
        const pts = buildSpineEnvelopePoints(hipCenter, spineP1, spineP2, shoulderCenter, pSections, 3, 7);
        traceSmoothClosedContour(ctx, pts, 0.42);
        fillVolumetricGradient(ctx, shoulderCenter.x - 36, shoulderCenter.y, shoulderCenter.x + 36, hipCenter.y, '#277F9C', '#14607A', '#0B3E50');
        applyContourStyle(ctx, 'outer');
        ctx.stroke();
      };
      drawPanel(true);
      drawPanel(false);

      // White hoodie drawstrings
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      for (const dx of [-10, 10]) {
        ctx.beginPath();
        ctx.moveTo(neckBase.x + openOff + dx, neckBase.y + 8);
        ctx.quadraticCurveTo(neckBase.x + openOff + dx * 1.05, neckBase.y + 24, neckBase.x + openOff + dx * 0.92, neckBase.y + 38);
        ctx.stroke();
      }
    }

    // Draped sculpted hood collar around neck/shoulders
    ctx.beginPath();
    ctx.ellipse(neckBase.x + (isSide ? -6 : 0), neckBase.y + 4, isSide ? 18 : 24, 9.2, lean, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, neckBase.x - 20, neckBase.y - 6, neckBase.x + 20, neckBase.y + 12, '#277F9C', '#14607A', '#0B3E50');
    applyContourStyle(ctx, 'outer');
    ctx.stroke();
  } else {
    // VETNOT_VET_FEMALE_01: V-neck teal scrubs + sculpted flared white lab coat + stethoscope
    traceSmoothClosedContour(ctx, torsoPts, 0.48);
    fillVolumetricGradient(ctx, shoulderCenter.x - 28, shoulderCenter.y, shoulderCenter.x + 28, hipCenter.y, '#26B6B8', '#159A9C', '#0C6F71');
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // V-neck collarbone skin cutout
    if (!isBack && !isSide) {
      const vx = mode === 'threeQuarter' ? 4 : 0;
      ctx.beginPath();
      ctx.moveTo(neckBase.x + vx - 10, neckBase.y + 2);
      ctx.lineTo(neckBase.x + vx, neckBase.y + 22);
      ctx.lineTo(neckBase.x + vx + 10, neckBase.y + 2);
      ctx.closePath();
      fillVolumetricGradient(ctx, neckBase.x - 8, neckBase.y, neckBase.x + 8, neckBase.y + 22, pal.skinHi, pal.skin, pal.skinSh);
      applyContourStyle(ctx, 'inner');
      ctx.stroke();
    }

    // Flared white lab coat skirt extending below pelvis to mid-thigh!
    const coatBottom: Pt = { x: hipCenter.x - Math.sin(lean) * 44, y: hipCenter.y + 44 };
    if (isBack || isSide) {
      const coatSections: EnvelopeSection[] = isSide
        ? [
            { t: 0.0, left: prop.hipDepthBack * 1.18, right: prop.hipDepthFront * 0.98 },
            { t: 0.34, left: prop.hipDepthBack * 1.06, right: prop.hipDepthFront * 0.92 },
            { t: 0.56, left: prop.waistDepthBack * 1.14, right: prop.waistDepthFront * 1.06 },
            { t: 0.80, left: prop.chestDepthBack * 1.16, right: prop.chestDepthFront * 1.10 },
            { t: 0.97, left: prop.chestDepthBack * 0.86, right: prop.chestDepthFront * 0.78 },
          ]
        : [
            { t: 0.0, left: prop.hipHalfFront * 1.24, right: prop.hipHalfFront * 1.24 },
            { t: 0.34, left: prop.hipHalfFront * 1.08, right: prop.hipHalfFront * 1.08 },
            { t: 0.56, left: prop.waistHalfFront * 1.18, right: prop.waistHalfFront * 1.18 },
            { t: 0.80, left: prop.chestHalfFront * 1.14, right: prop.chestHalfFront * 1.14 },
            { t: 0.98, left: prop.shoulderHalfFront * 0.98, right: prop.shoulderHalfFront * 0.98 },
          ];
      const coatPts = buildSpineEnvelopePoints(coatBottom, hipCenter, spineP2, shoulderCenter, coatSections, 2, 8);
      traceSmoothClosedContour(ctx, coatPts, 0.44);
      fillVolumetricGradient(ctx, shoulderCenter.x - 32, shoulderCenter.y, shoulderCenter.x + 32, coatBottom.y, '#FFFFFF', '#F6F9FC', '#CBD5E1');
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    } else {
      const openOff = mode === 'threeQuarter' ? 5 : 0;
      const drawCoatSide = (isLeftCoat: boolean) => {
        const sSign = isLeftCoat ? -1 : 1;
        const innerTop = openOff + sSign * 8;
        const innerBot = openOff + sSign * 14;
        const cPts: Pt[] = [
          { x: shoulderCenter.x + sSign * prop.shoulderHalfFront * 0.96, y: shoulderCenter.y + 4 },
          { x: spineP2.x + sSign * prop.chestHalfFront * 1.14, y: spineP2.y },
          { x: spineP1.x + sSign * prop.waistHalfFront * 1.18, y: spineP1.y },
          { x: hipCenter.x + sSign * prop.hipHalfFront * 1.16, y: hipCenter.y + 4 },
          { x: coatBottom.x + sSign * prop.hipHalfFront * 1.32, y: coatBottom.y },
          { x: coatBottom.x + innerBot, y: coatBottom.y + 2 },
          { x: hipCenter.x + innerBot * 0.85, y: hipCenter.y },
          { x: spineP1.x + innerTop * 1.05, y: spineP1.y },
          { x: shoulderCenter.x + innerTop, y: shoulderCenter.y + 3 },
        ];
        traceSmoothClosedContour(ctx, cPts, 0.36);
        fillVolumetricGradient(ctx, shoulderCenter.x - 34, shoulderCenter.y, shoulderCenter.x + 34, coatBottom.y, '#FFFFFF', '#F5F8FC', '#CBD5E1');
        applyContourStyle(ctx, 'outer');
        ctx.stroke();

        // Patch pocket on lower coat panel
        const px = hipCenter.x + sSign * prop.hipHalfFront * 0.82;
        const py = hipCenter.y + 18;
        ctx.fillStyle = '#EEF2F7';
        ctx.beginPath();
        ctx.roundRect(px - 8, py - 9, 16, 18, 3);
        ctx.fill();
        applyContourStyle(ctx, 'inner');
        ctx.stroke();
      };
      drawCoatSide(true);
      drawCoatSide(false);

      // Curved petrol stethoscope draped around trapezius + silver chestpiece
      const stShift = mode === 'threeQuarter' ? 4 : 0;
      ctx.strokeStyle = '#0F3D4C';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      traceSmoothOpenCurve(ctx, [
        { x: neckBase.x - 13 + stShift, y: neckBase.y + 2 },
        { x: neckBase.x - 17 + stShift, y: neckBase.y + 24 },
        { x: neckBase.x - 10 + stShift, y: neckBase.y + 42 },
      ]);
      ctx.stroke();
      if (animation === 'examinePet' && rightHandWorldTarget) {
        traceSmoothOpenCurve(ctx, [
          { x: neckBase.x + 12 + stShift, y: neckBase.y + 2 },
          { x: neckBase.x + 20 + stShift, y: neckBase.y + 26 },
          lerpPt(neckBase, armR.end, 0.65),
          armR.end,
        ]);
        ctx.stroke();
      } else {
        traceSmoothOpenCurve(ctx, [
          { x: neckBase.x + 12 + stShift, y: neckBase.y + 2 },
          { x: neckBase.x + 17 + stShift, y: neckBase.y + 26 },
          { x: neckBase.x + 15 + stShift, y: neckBase.y + 44 },
        ]);
        ctx.stroke();
        // Resting silver stethoscope chestpiece
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(neckBase.x + 15 + stShift, neckBase.y + 48, 6.2, 0, Math.PI * 2);
        ctx.fill();
        applyContourStyle(ctx, 'mid');
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(neckBase.x + 15 + stShift, neckBase.y + 48, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Sculpted head anchored cleanly to neckTop
  ctx.save();
  ctx.translate(headCenter.x, headCenter.y);
  ctx.rotate(headTilt);
  drawOrganicHumanHead(ctx, id, mode, pose, expression, quality, lookX, lookY);
  ctx.restore();

  // Foreground arm(s)
  if (!isSide && mode !== 'threeQuarter' && mode !== 'rearThreeQuarter') {
    drawSingleArm(shL, armL, true, poseHandL, false);
  }
  drawSingleArm(shR, armR, false, poseHandR, id === 'VETNOT_VET_FEMALE_01');

  ctx.restore();

  // World-space anatomical anchors for Interaction Physics & QA validation
  const toWorld = (p: Pt) => transformAnchor(x, groundY, scale, facing, p.x, p.y);
  return {
    head: toWorld(headCenter),
    neck: toWorld(neckTop),
    shoulderLeft: toWorld(shL),
    shoulderRight: toWorld(shR),
    elbowLeft: toWorld(armL.mid),
    elbowRight: toWorld(armR.mid),
    handLeft: toWorld(armL.end),
    handRight: toWorld(armR.end),
    hip: toWorld(hipCenter),
    kneeLeft: toWorld(legL.mid),
    kneeRight: toWorld(legR.mid),
    footLeft: toWorld({ x: legL.end.x, y: legL.end.y + 12 }),
    footRight: toWorld({ x: legR.end.x, y: legR.end.y + 12 }),
  };
}

export function drawOrganicHumanPortraitV362(
  ctx: CanvasRenderingContext2D,
  id: HumanCharacterId,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic',
  mode: 'front' | 'threeQuarter' | 'side' = 'threeQuarter'
): void {
  const pose = evaluateHumanActing('idle', expression, 0.2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Integrated upper neck & shoulder hint so portrait never looks severed
  const pal = getHumanPalette(id);
  ctx.beginPath();
  ctx.moveTo(-24, 52);
  ctx.quadraticCurveTo(-12, 42, -10, 28);
  ctx.lineTo(10, 28);
  ctx.quadraticCurveTo(12, 42, 24, 52);
  ctx.closePath();
  fillVolumetricGradient(ctx, -18, 28, 18, 52, pal.skinHi, pal.skin, pal.skinSh);
  applyContourStyle(ctx, 'mid');
  ctx.stroke();

  drawOrganicHumanHead(ctx, id, mode, pose, expression, quality, 0, 0);
  ctx.restore();
}

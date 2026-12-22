import { evaluateAnimalActing, type AnimalActingPose } from '../animations/actingEngine';
import type { ExpressionChannelValues } from '../expressions/expressionSystem';
import { transformAnchor, type AnimalWorldAnchors } from '../interactions/characterAnchors';
import {
  createMaterialFill,
  drawCharacterGroundShadow,
  drawRimHighlightArc,
  setCharacterStroke,
} from '../materials/materialSystem';
import {
  CHARACTER_REGISTRY,
  type CharacterQuality,
  type CharacterView,
  type DogAppearanceMode,
} from '../registry/characterRegistry';
import { drawPremiumEye } from './eyeRenderer';
import { drawFurTuftCluster } from './hairAndFurRenderer';

const DOG = CHARACTER_REGISTRY.VETNOT_DOG_01.colorPalette;

export interface DogRenderParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: CharacterView;
  mode?: DogAppearanceMode; // Defaults to 'naturalQuadruped' (mandatory for clinical videos!)
  animation?: string;
  expression?: string;
  t?: number;
  quality?: CharacterQuality;
  lookX?: number;
  lookY?: number;
  poseOverride?: AnimalActingPose;
}

/** Draws one articulated bent floppy blue-grey dog ear with coral-peach inner recess. */
function drawDogFloppyEar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: 1 | -1,
  rot: number,
  showInner: boolean,
  quality: CharacterQuality,
  scale: number,
  widthScale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side * widthScale, 1);
  ctx.rotate(rot);

  // Outer bent ear shape (matches reference sheet large expressive arched ear!)
  ctx.fillStyle = createMaterialFill(
    ctx,
    quality,
    'fur',
    16,
    10,
    38,
    DOG.furPrimary,
    DOG.furShadow,
    DOG.furHighlight
  );
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(18, -20, 42, -10, 44, 20);
  ctx.bezierCurveTo(46, 42, 30, 52, 18, 44);
  ctx.bezierCurveTo(14, 28, 12, 14, 0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (showInner) {
    ctx.fillStyle = createMaterialFill(
      ctx,
      quality,
      'skin',
      24,
      16,
      20,
      DOG.earInner,
      '#DB7D6F',
      '#FBC3B8'
    );
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.bezierCurveTo(22, -4, 34, 4, 34, 24);
    ctx.bezierCurveTo(32, 34, 24, 38, 20, 32);
    ctx.bezierCurveTo(17, 22, 16, 12, 10, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDogMouth(
  ctx: CanvasRenderingContext2D,
  mx: number,
  my: number,
  expr: ExpressionChannelValues,
  tongueOut: number,
  scale: number
) {
  ctx.save();
  ctx.translate(mx, my);
  setCharacterStroke(ctx, 'fine', scale);

  if (expr.mouth === 'openSmile' || expr.mouth === 'pant' || expr.mouth === 'bark') {
    const h = expr.mouth === 'pant' ? 18 : expr.mouth === 'bark' ? 20 : 15;
    const w = expr.mouth === 'bark' ? 13 : 16;
    ctx.fillStyle = '#5E1E26';
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.quadraticCurveTo(0, 3, w, 0);
    ctx.bezierCurveTo(w * 0.9, h, -w * 0.9, h, -w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cheerful coral tongue
    ctx.fillStyle = DOG.tongue;
    ctx.beginPath();
    ctx.ellipse(0, h * (tongueOut > 0.5 ? 0.72 : 0.62), w * 0.52, h * (tongueOut > 0.5 ? 0.48 : 0.34), 0, 0, Math.PI * 2);
    ctx.fill();
    if (tongueOut > 0.5) ctx.stroke();
  } else if (expr.mouth === 'openSurprised') {
    ctx.fillStyle = '#5E1E26';
    ctx.beginPath();
    ctx.ellipse(0, 7, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr.mouth === 'slightFrown' || expr.mouth === 'tenseClosed' || expr.mouth === 'seriousLine') {
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.quadraticCurveTo(0, expr.mouth === 'seriousLine' ? 3 : -1, 11, 5);
    ctx.stroke();
  } else if (expr.mouth === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.quadraticCurveTo(2, 2, 10, 5);
    ctx.stroke();
  } else {
    // Warm cheerful dog smile
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.quadraticCurveTo(0, 10, 14, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDogHead(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  view: CharacterView,
  pose: AnimalActingPose,
  quality: CharacterQuality,
  scale: number
): void {
  const expr = pose.expression;
  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isSide = view === 'sideLeft' || view === 'sideRight';
  const isFront34 = view === 'frontThreeQuarter';
  const facing = view === 'sideLeft' ? -1 : 1;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pose.headTilt);
  if (facing === -1) ctx.scale(-1, 1);

  // Far/Back ears
  if (isBack) {
    drawDogFloppyEar(ctx, -28, -28, -1, -0.05 + pose.earLeftRot, false, quality, scale);
    drawDogFloppyEar(ctx, 28, -28, 1, -0.05 + pose.earRightRot, false, quality, scale);
  } else if (isRear34) {
    drawDogFloppyEar(ctx, 20, -28, 1, 0.1 + pose.earRightRot, false, quality, scale, 0.78);
    drawDogFloppyEar(ctx, -26, -26, -1, -0.05 + pose.earLeftRot, false, quality, scale, 1.0);
  } else if (isSide) {
    drawDogFloppyEar(ctx, 4, -28, -1, 0.16 + pose.earRightRot, false, quality, scale, 0.72);
  } else if (isFront34) {
    drawDogFloppyEar(ctx, 24, -28, 1, -0.08 + pose.earRightRot, true, quality, scale, 0.85);
    drawDogFloppyEar(ctx, -30, -26, -1, -0.1 + pose.earLeftRot, true, quality, scale, 1.0);
  } else {
    drawDogFloppyEar(ctx, -30, -26, -1, -0.08 + pose.earLeftRot, true, quality, scale);
    drawDogFloppyEar(ctx, 30, -26, 1, -0.08 + pose.earRightRot, true, quality, scale);
  }

  // Signature fluffy forehead tuft (3 soft blue-grey spikes!)
  drawFurTuftCluster(ctx, isFront34 ? 4 : 0, -40, 0.96, DOG.furPrimary, DOG.furHighlight, quality, pose.headTilt * 0.25);

  // Skull silhouette
  const traceSkull = () => {
    ctx.beginPath();
    if (isSide) {
      ctx.moveTo(-40, 2);
      ctx.bezierCurveTo(-42, -32, -14, -46, 14, -42);
      ctx.bezierCurveTo(32, -38, 38, -20, 38, -6);
      // Rounded canine snout extending forward
      ctx.bezierCurveTo(58, -4, 68, 4, 66, 16);
      ctx.bezierCurveTo(64, 28, 44, 34, 24, 34);
      ctx.bezierCurveTo(4, 42, -26, 38, -36, 20);
      ctx.quadraticCurveTo(-44, 12, -40, 2);
    } else {
      ctx.moveTo(-44, 0);
      ctx.bezierCurveTo(-44, -32, -22, -45, 0, -45);
      ctx.bezierCurveTo(22, -45, 44, -32, 44, 0);
      ctx.quadraticCurveTo(52, 12, 42, 22);
      ctx.bezierCurveTo(30, 42, -30, 42, -42, 22);
      ctx.quadraticCurveTo(-52, 12, -44, 0);
    }
    ctx.closePath();
  };

  ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -4, 52, DOG.furPrimary, DOG.furShadow, DOG.furHighlight);
  traceSkull();
  ctx.fill();

  ctx.save();
  traceSkull();
  ctx.clip();
  // Soft cream inner-face & muzzle mask (exact reference detail!)
  if (!isBack && !isRear34) {
    ctx.fillStyle = DOG.furLight;
    if (isSide) {
      ctx.beginPath();
      ctx.ellipse(40, 18, 32, 22, -0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sx = isFront34 ? 10 : 0;
      ctx.beginPath();
      ctx.ellipse(sx, 20, 32, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(sx, -2, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawRimHighlightArc(ctx, quality, -6, -8, 42, 40, 0.34);
  ctx.restore();

  setCharacterStroke(ctx, 'outer', scale);
  traceSkull();
  ctx.stroke();

  // Near ear in front for side view
  if (isSide) {
    drawDogFloppyEar(ctx, -18, -24, -1, 0.08 + pose.earLeftRot, true, quality, scale, 0.92);
  }

  // Face details
  if (!isBack && !isRear34) {
    const sx = isFront34 ? 10 : 0;

    // 3/4 protruding rounded cream muzzle cushion
    if (isFront34) {
      ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 22, 14, 24, DOG.furLight, '#E4D5BC', '#FFFDF7');
      setCharacterStroke(ctx, 'inner', scale);
      ctx.beginPath();
      ctx.ellipse(20, 15, 25, 17, 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 10-layer Warm Amber-Brown Eyes
    const eyeOpen = Math.min(pose.blinkOpen, expr.eyeOpen);
    if (isSide) {
      drawPremiumEye(ctx, {
        cx: 18,
        cy: -10,
        rx: 10.2,
        ry: 13.4,
        species: 'canine',
        irisColor: DOG.eyeIris,
        irisInnerColor: DOG.eyeIrisInner,
        irisRimColor: DOG.eyeIrisRim,
        lookX: Math.max(0.2, pose.lookX),
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        quality,
      });
    } else {
      const lcx = sx - (isFront34 ? 16 : 16);
      const rcx = sx + (isFront34 ? 14 : 16);
      drawPremiumEye(ctx, {
        cx: lcx,
        cy: -9,
        rx: isFront34 ? 11.8 : 11.4,
        ry: 13.6,
        species: 'canine',
        irisColor: DOG.eyeIris,
        irisInnerColor: DOG.eyeIrisInner,
        irisRimColor: DOG.eyeIrisRim,
        lookX: pose.lookX,
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        side: -1,
        quality,
      });
      drawPremiumEye(ctx, {
        cx: rcx,
        cy: -9,
        rx: isFront34 ? 9.8 : 11.4,
        ry: 13.2,
        species: 'canine',
        irisColor: DOG.eyeIris,
        irisInnerColor: DOG.eyeIrisInner,
        irisRimColor: DOG.eyeIrisRim,
        lookX: pose.lookX,
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: -expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        side: 1,
        quality,
      });

      // Signature thick dark expressive dog eyebrows!
      ctx.strokeStyle = DOG.outline;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      const by = -27 - expr.browLift * 4.5;
      ctx.beginPath();
      ctx.moveTo(lcx - 10, by - expr.browTilt * 10);
      ctx.quadraticCurveTo(lcx, by - 4, lcx + 9, by + expr.browTilt * 10);
      ctx.moveTo(rcx - 9, by + expr.browTilt * 10);
      ctx.quadraticCurveTo(rcx, by - 4, rcx + 10, by - expr.browTilt * 10);
      ctx.stroke();
    }

    // Shiny wet dark nose (#0B2F3A)
    const nx = isSide ? 60 : isFront34 ? 32 : 0;
    const ny = (isSide ? 2 : 5) - pose.sniffPulse * 1.8;
    ctx.fillStyle = DOG.nose;
    ctx.beginPath();
    ctx.ellipse(nx, ny, isSide ? 9.5 : 12.5, 8.8, isSide ? 0.14 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(nx - 3.5, ny - 2.8, 4.2, 2.2, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    if (isSide) {
      setCharacterStroke(ctx, 'fine', scale);
      ctx.beginPath();
      ctx.moveTo(54, 18);
      ctx.quadraticCurveTo(40, 26, 26, 17);
      ctx.stroke();
    } else {
      drawDogMouth(ctx, isFront34 ? 19 : 0, 19, expr, pose.tongueOut, scale);
    }
  }

  ctx.restore();
}

function drawDogFluffyTail(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  quality: CharacterQuality,
  scale: number,
  dir: 1 | -1 = -1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(angle);

  ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 22, -16, 36, DOG.furLight, '#CBD1DF', '#FFFFFF');
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(22, 10, 44, -8, 42, -34);
  ctx.quadraticCurveTo(32, -26, 28, -42);
  ctx.bezierCurveTo(18, -28, 12, -12, -4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawDogLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  len: number,
  w: number,
  angle: number,
  isFar: boolean,
  quality: CharacterQuality,
  scale: number
) {
  ctx.save();
  ctx.translate(hipX, hipY);
  ctx.rotate(angle);

  ctx.fillStyle = isFar
    ? DOG.furShadow
    : createMaterialFill(ctx, quality, 'fur', 0, len * 0.4, len * 0.6, DOG.furPrimary, DOG.furShadow, DOG.furHighlight);
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.roundRect(-w * 0.5, -4, w, len, w * 0.44);
  ctx.fill();
  ctx.stroke();

  // Cream rounded paw
  ctx.fillStyle = DOG.furLight;
  ctx.beginPath();
  ctx.ellipse(2.5, len - 2, w * 0.68, w * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Draws the optional anthropomorphic mascot outfit (ONLY when mode === 'anthropomorphicMascot'). */
function drawDogMascotBody(
  ctx: CanvasRenderingContext2D,
  view: CharacterView,
  pose: AnimalActingPose,
  quality: CharacterQuality,
  scale: number
): { headLx: number; headLy: number } {
  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isSide = view === 'sideLeft' || view === 'sideRight';
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;

  const by = pose.bodyOffsetY;
  // Fluffy cream tail behind
  if (!isBack) {
    drawDogFluffyTail(ctx, isSide ? -facing * 24 : -26, -54 + by, pose.tailBaseAngle, quality, scale, isSide ? -facing as 1 | -1 : -1);
  }

  // Legs + cream mascot feet
  drawDogLeg(ctx, -16, -58 + by, 56, 22, pose.rearLeftHip, false, quality, scale);
  drawDogLeg(ctx, 16, -58 + by, 56, 22, pose.rearRightHip, false, quality, scale);

  // Orange & green checkered shorts (reference sheet!)
  const traceShorts = () => {
    ctx.beginPath();
    ctx.roundRect(-34, -84 + by, 68, 42, 10);
  };
  ctx.fillStyle = DOG.shortsOrange;
  traceShorts();
  ctx.fill();
  ctx.save();
  traceShorts();
  ctx.clip();
  ctx.fillStyle = DOG.shortsGreen;
  for (let gx = -36; gx < 38; gx += 16) {
    for (let gy = -84; gy < -40; gy += 16) {
      if (((gx + gy) / 16) % 2 === 0) {
        ctx.fillRect(gx, gy + by, 10, 10);
      }
    }
  }
  ctx.restore();
  setCharacterStroke(ctx, 'outer', scale);
  traceShorts();
  ctx.stroke();

  // Emerald green sweater (#167A36)
  ctx.fillStyle = createMaterialFill(ctx, quality, 'fabric', 0, -118 + by, 44, DOG.sweater, DOG.sweaterShade, '#23A34C');
  ctx.beginPath();
  ctx.roundRect(-34, -150 + by, 68, 68, 20);
  ctx.fill();
  ctx.stroke();

  // White pointed collar & yellow lightbulb emblem (front & 3/4)
  if (!isBack && !isRear34) {
    const ox = isSide ? facing * 14 : view === 'frontThreeQuarter' ? 6 : 0;
    ctx.fillStyle = DOG.collarShirt;
    setCharacterStroke(ctx, 'inner', scale);
    ctx.beginPath();
    ctx.moveTo(ox - 16, -150 + by);
    ctx.lineTo(ox - 6, -135 + by);
    ctx.lineTo(ox, -144 + by);
    ctx.lineTo(ox + 6, -135 + by);
    ctx.lineTo(ox + 16, -150 + by);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing yellow lightbulb emblem (#FBBF24)
    ctx.fillStyle = DOG.emblemGold;
    ctx.beginPath();
    ctx.arc(ox, -116 + by, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(ox - 4.5, -106 + by, 9, 5);
  }

  // Brown leather belt + small satchel pouch
  ctx.fillStyle = DOG.bagLeather;
  setCharacterStroke(ctx, 'inner', scale);
  ctx.beginPath();
  ctx.roundRect(-35, -88 + by, 70, 9, 3);
  ctx.fill();
  ctx.stroke();
  if (!isBack) {
    const bx = isSide ? facing * 6 : -28;
    ctx.fillStyle = createMaterialFill(ctx, quality, 'leather', bx, -74 + by, 16, DOG.bagLeather, '#533018', DOG.bagLeatherLight);
    ctx.beginPath();
    ctx.roundRect(bx - 12, -84 + by, 24, 22, 6);
    ctx.fill();
    ctx.stroke();
    // Flap + gold clasp
    ctx.beginPath();
    ctx.moveTo(bx - 12, -74 + by);
    ctx.quadraticCurveTo(bx, -68 + by, bx + 12, -74 + by);
    ctx.stroke();
    ctx.fillStyle = DOG.emblemGold;
    ctx.beginPath();
    ctx.arc(bx, -71 + by, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sweater sleeves & cream mascot hands
  const drawArm = (ax: number, ay: number, ang: number) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.fillStyle = DOG.sweater;
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.roundRect(-10, -4, 20, 44, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = DOG.furLight;
    ctx.beginPath();
    ctx.arc(0, 44, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  drawArm(-34, -140 + by, 0.35 + pose.frontLeftHip * 0.6);
  drawArm(34, -140 + by, -0.35 - pose.frontRightHip * 0.6);

  if (isBack) {
    drawDogFluffyTail(ctx, 0, -56 + by, pose.tailBaseAngle * 0.4, quality, scale, 1);
  }

  return { headLx: 0, headLy: -186 + by + pose.headLiftY };
}

/**
 * Renders full-body articulated VETNOT_DOG_01 anchored at (x, groundY).
 * Defaults to `naturalQuadruped` (four-legged natural anatomy, NO clothes).
 */
export function drawVetNotDogV361(
  ctx: CanvasRenderingContext2D,
  params: DogRenderParams
): AnimalWorldAnchors {
  const scale = params.scale ?? 1;
  const view: CharacterView = params.view ?? 'frontThreeQuarter';
  const mode: DogAppearanceMode = params.mode ?? 'naturalQuadruped';
  const quality: CharacterQuality = params.quality ?? 'cinematic';
  const t = params.t ?? 0;
  const pose =
    params.poseOverride ??
    evaluateAnimalActing('canine', params.animation ?? 'sit', params.expression ?? 'happiness', t, {
      lookX: params.lookX,
      lookY: params.lookY,
    });

  const isSide = view === 'sideLeft' || view === 'sideRight';
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isFront = view === 'front';

  let headLx = 0;
  let headLy = -126;
  let neckLx = 0;
  let neckLy = -86;
  let backLx = 0;
  let backLy = -66;

  ctx.save();
  drawCharacterGroundShadow(
    ctx,
    params.x,
    params.groundY,
    (mode === 'anthropomorphicMascot' ? 46 : pose.posture === 'stand' || pose.posture === 'lie' ? 78 : 54) * scale,
    12 * scale,
    quality
  );
  ctx.translate(params.x, params.groundY);
  ctx.scale(scale, scale);

  if (mode === 'anthropomorphicMascot') {
    const res = drawDogMascotBody(ctx, view, pose, quality, scale);
    headLx = res.headLx;
    headLy = res.headLy;
    neckLx = 0;
    neckLy = -148;
    backLx = 0;
    backLy = -114;
    drawDogHead(ctx, headLx, headLy, view, pose, quality, scale);
  } else if (pose.posture === 'lie') {
    const f = isSide ? facing : 1;
    ctx.save();
    ctx.scale(f, 1);
    drawDogFluffyTail(ctx, -50, -18, 0.55 + pose.tailBaseAngle * 0.4, quality, scale, -1);
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -6, -28, 60, DOG.furPrimary, DOG.furShadow, DOG.furHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.ellipse(-6, -28 + pose.bodyOffsetY, 58, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = DOG.furLight;
    ctx.beginPath();
    ctx.ellipse(30, -8, 17, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(48, -7, 16, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    headLx = f * 34;
    headLy = -74 + pose.headLiftY;
    drawDogHead(ctx, headLx, headLy, view, pose, quality, scale);
  } else if (pose.posture === 'stand' || pose.posture === 'stretch' || pose.posture === 'playBow') {
    // True natural quadruped canine walking / running / sniffing / playBow!
    const f = view === 'sideLeft' ? -1 : 1;
    ctx.save();
    ctx.scale(f, 1);

    const by = -74 + pose.bodyOffsetY;
    drawDogFluffyTail(ctx, -56, by - 6, pose.tailBaseAngle, quality, scale, -1);

    // Far legs
    drawDogLeg(ctx, -40, by + 14, 58, 20, pose.rearRightHip, true, quality, scale);
    drawDogLeg(ctx, 36, by + 14, 58, 19, pose.frontRightHip, true, quality, scale);

    // Horizontal Bézier torso
    ctx.save();
    ctx.translate(0, by);
    ctx.rotate(pose.bodyPitch);
    const traceTorso = () => {
      ctx.beginPath();
      ctx.roundRect(-62, -30, 122, 56, 28);
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -4, 64, DOG.furPrimary, DOG.furShadow, DOG.furHighlight);
    traceTorso();
    ctx.fill();
    ctx.save();
    traceTorso();
    ctx.clip();
    // Cream chest & soft lower belly
    ctx.fillStyle = DOG.furLight;
    ctx.beginPath();
    ctx.ellipse(26, 20, 42, 18, -0.15, 0, Math.PI * 2);
    ctx.fill();
    drawRimHighlightArc(ctx, quality, -6, -10, 52, 20, 0.34);
    ctx.restore();
    setCharacterStroke(ctx, 'outer', scale);
    traceTorso();
    ctx.stroke();
    ctx.restore();

    // Near legs
    drawDogLeg(ctx, -32, by + 14, 58, 21, pose.rearLeftHip, false, quality, scale);
    drawDogLeg(ctx, 44, by + 14, 58, 20, pose.frontLeftHip, false, quality, scale);
    ctx.restore();

    headLx = f * (54 + pose.headExtendX);
    headLy = by - 50 + pose.headLiftY;
    neckLx = f * 44;
    neckLy = by - 18;
    backLx = 0;
    backLy = by - 26;
    drawDogHead(ctx, headLx, headLy, view, pose, quality, scale);
  } else {
    // Natural seated quadruped dog (NO clothes!)
    const tailDir: 1 | -1 = isFront || view === 'frontThreeQuarter' || isRear34 ? -1 : facing === 1 ? -1 : 1;
    if (!isBack) {
      drawDogFluffyTail(ctx, tailDir * 30, -24, pose.tailBaseAngle, quality, scale, tailDir);
    }

    const traceSit = () => {
      ctx.beginPath();
      ctx.moveTo(-42, -6);
      ctx.bezierCurveTo(-50, -44, -32, -84, 0, -88);
      ctx.bezierCurveTo(32, -84, 50, -44, 42, -6);
      ctx.quadraticCurveTo(0, 4, -42, -6);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -46, 54, DOG.furPrimary, DOG.furShadow, DOG.furHighlight);
    traceSit();
    ctx.fill();

    ctx.save();
    traceSit();
    ctx.clip();
    if (!isBack && !isRear34) {
      ctx.fillStyle = DOG.furLight;
      ctx.beginPath();
      ctx.ellipse(isFront ? 0 : facing * 12, -46, 22, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRimHighlightArc(ctx, quality, -8, -48, 38, 36, 0.3);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceSit();
    ctx.stroke();

    if (!isBack) {
      ctx.fillStyle = DOG.furLight;
      ctx.beginPath();
      ctx.ellipse(-34, -7, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(34, -7, 14, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const ps = isFront ? 0 : facing * 6;
      drawDogLeg(ctx, -14 + ps, -54, 50, 19, pose.frontLeftHip, false, quality, scale);
      drawDogLeg(ctx, 14 + ps, -54, 50, 19, pose.frontRightHip, false, quality, scale);
    } else {
      drawDogFluffyTail(ctx, 2, -16, pose.tailBaseAngle * 0.45, quality, scale, 1);
    }

    headLx = isSide ? facing * 6 : 0;
    headLy = -126 + pose.bodyOffsetY + pose.headLiftY;
    neckLx = 0;
    neckLy = -86;
    backLx = -14;
    backLy = -56;
    drawDogHead(ctx, headLx, headLy, view, pose, quality, scale);
  }

  ctx.restore();

  const a = (lx: number, ly: number) => transformAnchor(params.x, params.groundY, scale, 1, lx, ly);
  return {
    head: a(headLx, headLy),
    mouth: a(headLx + (isSide ? facing * 42 : 0), headLy + 19),
    nose: a(headLx + (isSide ? facing * 58 : 0), headLy + 5),
    earLeft: a(headLx - 44, headLy - 18),
    earRight: a(headLx + 44, headLy - 18),
    neck: a(neckLx, neckLy),
    chest: a(neckLx + (isSide ? facing * 12 : 0), neckLy + 24),
    back: a(backLx, backLy),
    abdomen: a(backLx, backLy + 24),
    frontPawLeft: a(isSide ? facing * 44 : -14, -4),
    frontPawRight: a(isSide ? facing * 36 : 14, -4),
    rearPawLeft: a(isSide ? facing * -32 : -34, -4),
    rearPawRight: a(isSide ? facing * -40 : 34, -4),
    tailBase: a(-42, -32),
    tailTip: a(-76, -64),
  };
}

/** Draws a zoomed dog head portrait for the expression sheet. */
export function drawDogHeadPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic'
): void {
  const pose = evaluateAnimalActing('canine', 'idle', expression, 0.25);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawDogHead(ctx, 0, 0, 'frontThreeQuarter', pose, quality, scale);
  ctx.restore();
}

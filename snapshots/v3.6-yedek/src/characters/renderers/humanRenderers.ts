import { evaluateHumanActing, type HumanActingPose } from '../animations/actingEngine';
import type { ExpressionChannelValues } from '../expressions/expressionSystem';
import { transformAnchor, type HumanWorldAnchors } from '../interactions/characterAnchors';
import {
  createMaterialFill,
  drawCharacterGroundShadow,
  drawMetallicHighlight,
  drawRimHighlightArc,
  setCharacterStroke,
} from '../materials/materialSystem';
import {
  CHARACTER_REGISTRY,
  type CharacterQuality,
  type CharacterView,
} from '../registry/characterRegistry';
import { drawPremiumEye } from './eyeRenderer';
import { drawFaceFramingStrand, drawHighHairBun } from './hairAndFurRenderer';

export type HumanCharacterId =
  | 'VETNOT_VET_FEMALE_01'
  | 'VETNOT_OWNER_FEMALE_01'
  | 'VETNOT_OWNER_MALE_01';

export interface HumanRenderParams {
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
  poseOverride?: HumanActingPose;
  /** Optional world-space target for right hand (e.g. petting cat head or stethoscope chestpiece on cat chest). */
  rightHandWorldTarget?: { x: number; y: number };
}

function drawHumanMouth(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  expr: ExpressionChannelValues,
  isMale: boolean,
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);
  setCharacterStroke(ctx, 'fine', scale);

  if (expr.mouth === 'openSmile') {
    const w = isMale ? 15 : 13.5;
    const h = isMale ? 13 : 12.5;
    ctx.fillStyle = '#6B222C';
    ctx.beginPath();
    ctx.moveTo(-w, -1);
    ctx.quadraticCurveTo(0, 2, w, -1);
    ctx.bezierCurveTo(w * 0.85, h, -w * 0.85, h, -w, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright upper teeth arc (clean stylized look from all human reference sheets!)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-w * 0.82, 0);
    ctx.quadraticCurveTo(0, 2.5, w * 0.82, 0);
    ctx.lineTo(w * 0.72, 4.2);
    ctx.quadraticCurveTo(0, 5.2, -w * 0.72, 4.2);
    ctx.closePath();
    ctx.fill();

    // Soft pink tongue hint
    ctx.fillStyle = '#E87A82';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.68, w * 0.45, h * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr.mouth === 'openSurprised') {
    ctx.fillStyle = '#6B222C';
    ctx.beginPath();
    ctx.ellipse(0, 5, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr.mouth === 'slightFrown') {
    ctx.beginPath();
    ctx.moveTo(-9, 5);
    ctx.quadraticCurveTo(0, -1, 9, 5);
    ctx.stroke();
  } else if (expr.mouth === 'seriousLine') {
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.quadraticCurveTo(0, 1.5, 10, 3);
    ctx.stroke();
  } else if (expr.mouth === 'thinking') {
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.quadraticCurveTo(2, 1, 9, 4.5);
    ctx.stroke();
  } else {
    // Warm reassuring smile
    ctx.beginPath();
    ctx.moveTo(-12, 1);
    ctx.quadraticCurveTo(0, 9.5, 12, 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHumanHead(
  ctx: CanvasRenderingContext2D,
  id: HumanCharacterId,
  cx: number,
  cy: number,
  view: CharacterView,
  pose: HumanActingPose,
  quality: CharacterQuality,
  scale: number
): void {
  const pal = CHARACTER_REGISTRY[id].colorPalette;
  const isMale = id === 'VETNOT_OWNER_MALE_01';
  const isVet = id === 'VETNOT_VET_FEMALE_01';
  const isOwnerF = id === 'VETNOT_OWNER_FEMALE_01';

  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isSide = view === 'sideLeft' || view === 'sideRight';
  const isFront34 = view === 'frontThreeQuarter';
  const facing = view === 'sideLeft' ? -1 : 1;
  const expr = pose.expression;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pose.headTilt);
  if (facing === -1) ctx.scale(-1, 1);

  const rx = isMale ? 43 : 41;
  const ry = isMale ? 46 : 44;

  // 1. High voluminous hair bun BEHIND head for Vet & Female Owner
  if (!isMale) {
    const bunX = isBack ? 0 : isRear34 ? 18 : isSide ? -36 : isFront34 ? -28 : -22;
    const bunY = isBack ? -48 : isSide ? -36 : -48;
    if (!isBack) {
      drawHighHairBun(ctx, bunX, bunY, 27, 22, pal.hair, pal.hairShadow, pal.hairHighlight, quality, {
        tieColor: isVet ? pal.hairTie : undefined,
        looseWave: isOwnerF,
        swayRad: pose.hairSway,
        entityScale: scale,
      });
    }
  }

  // 2. Back hair mass behind skull
  ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', 0, -14, 52, pal.hair, pal.hairShadow, pal.hairHighlight);
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.ellipse(isSide ? -4 : 0, -10, rx + 7, ry + 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 3. Ears (+ signature gold hoop earrings for Female Owner!)
  const drawEar = (ex: number, ey: number, side: 1 | -1) => {
    ctx.fillStyle = pal.skin;
    setCharacterStroke(ctx, 'inner', scale);
    ctx.beginPath();
    ctx.ellipse(ex, ey, 8.5, 11.5, side * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isOwnerF) {
      // Gold hoop earring (#FBBF24) — distinguishes Female Owner from Vet!
      ctx.strokeStyle = pal.earringGold;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(ex + side * 1, ey + 11, 5.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  };

  if (!isBack) {
    if (isSide) {
      drawEar(-10, 6, -1);
    } else if (isFront34) {
      drawEar(-rx + 1, 6, -1);
    } else if (isRear34) {
      drawEar(-rx + 4, 6, -1);
    } else {
      drawEar(-rx, 6, -1);
      drawEar(rx, 6, 1);
    }
  }

  // 4. Face shape (Bézier jaw & cheeks — softer rounded for women, slightly squarer chin for male)
  if (!isBack) {
    const traceFace = () => {
      ctx.beginPath();
      if (isSide) {
        ctx.moveTo(-34, -8);
        ctx.bezierCurveTo(-34, -38, -6, -46, 20, -40);
        ctx.bezierCurveTo(38, -32, 40, -10, 38, 2);
        // Cute subtle profile nose
        ctx.quadraticCurveTo(47, 7, 45, 13);
        ctx.quadraticCurveTo(41, 16, 37, 16);
        ctx.bezierCurveTo(38, 32, 22, 44, 0, 44);
        ctx.bezierCurveTo(-24, 44, -34, 24, -34, -8);
      } else {
        ctx.moveTo(-rx, -4);
        ctx.bezierCurveTo(-rx, -36, -22, -ry, 0, -ry);
        ctx.bezierCurveTo(22, -ry, rx, -36, rx, -4);
        if (isMale) {
          ctx.bezierCurveTo(rx, 24, 26, ry, 0, ry + 2);
          ctx.bezierCurveTo(-26, ry, -rx, 24, -rx, -4);
        } else {
          ctx.bezierCurveTo(rx - 2, 22, 22, ry, 0, ry);
          ctx.bezierCurveTo(-22, ry, -rx + 2, 22, -rx, -4);
        }
      }
      ctx.closePath();
    };

    ctx.fillStyle = createMaterialFill(ctx, quality, 'skin', 0, 0, 48, pal.skin, pal.skinShadow, pal.skinHighlight);
    traceFace();
    ctx.fill();

    // Clipped facial shading & male subtle stubble!
    ctx.save();
    traceFace();
    ctx.clip();

    if (isMale && !isRear34) {
      // Soft light stubble beard wrapping jaw & chin (reference sheet!)
      ctx.fillStyle = pal.beardStubble;
      ctx.beginPath();
      ctx.moveTo(-rx - 4, 14);
      ctx.quadraticCurveTo(0, 22, rx + 4, 14);
      ctx.lineTo(rx + 4, ry + 10);
      ctx.lineTo(-rx - 4, ry + 10);
      ctx.closePath();
      ctx.fill();
    }

    if (isRear34) {
      // Back hair sweeps over most of rear 3/4 skull
      ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', -10, 0, 48, pal.hair, pal.hairShadow, pal.hairHighlight);
      ctx.beginPath();
      ctx.ellipse(-10, -2, rx, ry + 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    setCharacterStroke(ctx, 'outer', scale);
    traceFace();
    ctx.stroke();
  }

  // 5. Eyes, Brows, Blush, Nose, Mouth (when facing forward / 3/4 / side)
  if (!isBack && !isRear34) {
    const sx = isFront34 ? 9 : 0;

    // Soft warm cheek blush
    if (expr.blush > 0.05 && quality !== 'preview') {
      ctx.fillStyle = pal.blush;
      if (isSide) {
        ctx.beginPath();
        ctx.ellipse(22, 16, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(sx - 24, 16, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.ellipse(sx + 24, 16, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 10-layer Premium Brown Eyes
    const eyeOpen = Math.min(pose.blinkOpen, expr.eyeOpen);
    const lashMode = isMale ? 'subtle' : 'feminine';
    if (isSide) {
      drawPremiumEye(ctx, {
        cx: 22,
        cy: 1,
        rx: 9.2,
        ry: 12.6,
        species: 'human',
        irisColor: pal.eyeIris,
        irisInnerColor: pal.eyeIrisInner,
        lookX: Math.max(0.25, pose.lookX),
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        lashes: lashMode,
        side: 1,
        quality,
      });
    } else {
      const lcx = sx - (isFront34 ? 17 : 16);
      const rcx = sx + (isFront34 ? 14 : 16);
      drawPremiumEye(ctx, {
        cx: lcx,
        cy: 1,
        rx: isFront34 ? 10.6 : 10.4,
        ry: 12.8,
        species: 'human',
        irisColor: pal.eyeIris,
        irisInnerColor: pal.eyeIrisInner,
        lookX: pose.lookX,
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        lashes: lashMode,
        side: -1,
        quality,
      });
      drawPremiumEye(ctx, {
        cx: rcx,
        cy: 1,
        rx: isFront34 ? 9.2 : 10.4,
        ry: 12.6,
        species: 'human',
        irisColor: pal.eyeIris,
        irisInnerColor: pal.eyeIrisInner,
        lookX: pose.lookX,
        lookY: pose.lookY,
        openAmount: eyeOpen,
        upperLidDroop: expr.upperLidDroop,
        upperLidTilt: -expr.upperLidTilt,
        lowerLidLift: expr.lowerLidLift,
        pupilScale: expr.pupilScale,
        closedMode: expr.closedMode,
        lashes: lashMode,
        side: 1,
        quality,
      });

      // Expressive arched eyebrows (thicker for male owner)
      ctx.strokeStyle = isMale ? '#3A2011' : '#542B13';
      ctx.lineWidth = isMale ? 5.2 : 3.8;
      ctx.lineCap = 'round';
      const by = -18 - expr.browLift * 4;
      ctx.beginPath();
      ctx.moveTo(lcx - 10, by - expr.browTilt * 10);
      ctx.quadraticCurveTo(lcx, by - 4, lcx + 9, by + expr.browTilt * 10);
      ctx.moveTo(rcx - 9, by + expr.browTilt * 10);
      ctx.quadraticCurveTo(rcx, by - 4, rcx + 10, by - expr.browTilt * 10);
      ctx.stroke();

      // Delicate cute curved cartoon nose
      ctx.strokeStyle = '#C98A68';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sx + (isFront34 ? 2 : -1), 8);
      ctx.quadraticCurveTo(sx + (isFront34 ? 7 : 3), 13, sx + (isFront34 ? 1 : -2), 14);
      ctx.stroke();

      // Subtle male mustache edge line
      if (isMale) {
        ctx.strokeStyle = 'rgba(72, 42, 24, 0.55)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx - 13, 21);
        ctx.quadraticCurveTo(sx, 18, sx + 13, 21);
        ctx.stroke();
      }
    }

    // Mouth
    if (isSide) {
      setCharacterStroke(ctx, 'fine', scale);
      ctx.beginPath();
      ctx.moveTo(35, 25);
      ctx.quadraticCurveTo(26, 29, 20, 24);
      ctx.stroke();
    } else {
      drawHumanMouth(ctx, sx, 24, expr, isMale, scale);
    }
  }

  // 6. Front Hair / Bangs / Tousled Top
  if (isBack) {
    // Full textured back of head hair
    ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', 0, -6, 52, pal.hair, pal.hairShadow, pal.hairHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.ellipse(0, -6, rx + 6, ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isMale) {
      drawHighHairBun(ctx, 0, -48, 28, 22, pal.hair, pal.hairShadow, pal.hairHighlight, quality, {
        tieColor: isVet ? pal.hairTie : undefined,
        looseWave: isOwnerF,
        swayRad: pose.hairSway,
        entityScale: scale,
      });
    }
  } else if (isMale) {
    // Voluminous swept-up tousled brown hair (exact reference silhouette!)
    ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', 0, -34, 48, pal.hair, pal.hairShadow, pal.hairHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.moveTo(-rx - 2, -6);
    ctx.bezierCurveTo(-rx - 8, -32, -32, -52, -16, -64);
    ctx.quadraticCurveTo(-8, -54, 4, -66);
    ctx.quadraticCurveTo(18, -58, 30, -60);
    ctx.bezierCurveTo(46, -46, rx + 8, -28, rx + 2, -4);
    ctx.quadraticCurveTo(rx - 8, -24, 14, -28);
    ctx.quadraticCurveTo(-8, -32, -26, -18);
    ctx.quadraticCurveTo(-36, -10, -rx - 2, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (quality === 'cinematic') {
      ctx.strokeStyle = pal.hairHighlight;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(-22, -44);
      ctx.quadraticCurveTo(0, -54, 22, -42);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    // Sweeping center/side parted brown bangs + face-framing strands (Vet & Female Owner!)
    ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', 0, -28, 48, pal.hair, pal.hairShadow, pal.hairHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.moveTo(-rx - 4, 4);
    ctx.bezierCurveTo(-rx - 8, -36, -18, -54, 4, -50);
    ctx.bezierCurveTo(28, -52, rx + 8, -34, rx + 4, 4);
    ctx.quadraticCurveTo(rx - 4, -20, 12, -30);
    ctx.quadraticCurveTo(-4, -36, -18, -16);
    ctx.quadraticCurveTo(-30, 0, -rx - 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Signature curved cheek-framing strands with subtle secondary motion sway!
    if (!isRear34) {
      drawFaceFramingStrand(ctx, -rx + 2, -2, -1, isOwnerF ? 42 : 34, pal.hair, pal.hairHighlight, quality, pose.hairSway, scale);
      if (!isSide) {
        drawFaceFramingStrand(ctx, rx - 2, -4, 1, isOwnerF ? 40 : 32, pal.hair, pal.hairHighlight, quality, pose.hairSway, scale);
      }
    }
  }

  drawRimHighlightArc(ctx, quality, -10, -32, 28, 16, 0.24);
  ctx.restore();
}

function drawSneaker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: 1 | -1,
  stripeColor: string | null,
  doubleStripe: boolean,
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  ctx.fillStyle = '#FFFFFF';
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.moveTo(-16, -10);
  ctx.lineTo(10, -10);
  ctx.bezierCurveTo(28, -10, 32, -2, 30, 4);
  ctx.lineTo(-16, 4);
  ctx.quadraticCurveTo(-20, 4, -16, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sole line
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(-16, 0, 45, 4);

  // Reference sheet teal/petrol sneaker stripe(s)!
  if (stripeColor) {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(6, 0);
    if (doubleStripe) {
      ctx.moveTo(8, -8);
      ctx.lineTo(14, 0);
    }
    ctx.stroke();
  }

  // Laces
  ctx.strokeStyle = '#0B2F3A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -9);
  ctx.lineTo(14, -7);
  ctx.moveTo(13, -6);
  ctx.lineTo(19, -4);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders full-body articulated VETNOT_VET_FEMALE_01, VETNOT_OWNER_FEMALE_01, or VETNOT_OWNER_MALE_01
 * anchored at (x, groundY) and returns exact world-space anchors.
 */
export function drawVetNotHumanV361(
  ctx: CanvasRenderingContext2D,
  params: HumanRenderParams
): HumanWorldAnchors {
  const id = params.id;
  const pal = CHARACTER_REGISTRY[id].colorPalette;
  const isMale = id === 'VETNOT_OWNER_MALE_01';
  const isVet = id === 'VETNOT_VET_FEMALE_01';
  const isOwnerF = id === 'VETNOT_OWNER_FEMALE_01';

  const scale = params.scale ?? 1;
  const view: CharacterView = params.view ?? 'frontThreeQuarter';
  const quality: CharacterQuality = params.quality ?? 'cinematic';
  const t = params.t ?? 0;
  const pose =
    params.poseOverride ??
    evaluateHumanActing(params.animation ?? 'idle', params.expression ?? 'friendly', t, {
      lookX: params.lookX,
      lookY: params.lookY,
    });

  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isSide = view === 'sideLeft' || view === 'sideRight';
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;

  const shoulderW = isSide ? 18 : isMale ? 44 : 34;
  const hipW = isSide ? 16 : isMale ? 34 : 32;
  const hipY = (pose.posture === 'kneel' ? -86 : pose.posture === 'sit' ? -108 : -148) + pose.bodyOffsetY * 0.45;
  const torsoH = isMale ? 114 : 106;
  const shoulderY = hipY - torsoH;
  const neckY = shoulderY - 12;
  const headY = neckY - 46 + pose.headNodY;
  const headX = pose.torsoLean * 46 * (isSide ? facing : 1);

  ctx.save();
  drawCharacterGroundShadow(
    ctx,
    params.x,
    params.groundY,
    (isMale ? 56 : 50) * scale,
    12 * scale,
    quality
  );
  ctx.translate(params.x, params.groundY);
  ctx.scale(scale, scale);

  // 1. Legs & Sneakers
  const pantsColor = isVet ? pal.scrubs : isOwnerF ? pal.jeans : pal.cargo;
  const pantsShade = isVet ? pal.scrubsShadow : isOwnerF ? pal.jeansShadow : pal.cargoShadow;
  const legW = isMale ? 28 : 24;
  const drawLeg = (lx: number, hipAngle: number, footDir: 1 | -1, isFar: boolean) => {
    ctx.save();
    ctx.translate(lx, hipY);
    if (pose.posture === 'kneel') {
      // Natural kneeling pose (matches vet reference sheet "Hayvanla İlgileniyor"!)
      ctx.fillStyle = isFar ? pantsShade : pantsColor;
      setCharacterStroke(ctx, 'outer', scale);
      ctx.beginPath();
      ctx.roundRect(-legW * 0.5, 0, legW, 64, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-legW * 0.5 - 24, 52, 56, 26, 12);
      ctx.fill();
      ctx.stroke();
      drawSneaker(ctx, -28, 78, footDir, isVet ? null : pal.shoeStripe, isMale, scale);
    } else {
      ctx.rotate(hipAngle);
      const len = Math.max(82, -hipY - 8);
      ctx.fillStyle = isFar
        ? pantsShade
        : createMaterialFill(ctx, quality, 'fabric', 0, len * 0.4, len * 0.6, pantsColor, pantsShade);
      setCharacterStroke(ctx, 'outer', scale);
      ctx.beginPath();
      ctx.roundRect(-legW * 0.5, -4, legW, len, 11);
      ctx.fill();
      ctx.stroke();

      // Male Owner signature cargo thigh flap pocket!
      if (isMale && !isFar) {
        ctx.fillStyle = pal.cargo;
        setCharacterStroke(ctx, 'inner', scale);
        ctx.beginPath();
        ctx.roundRect(lx >= 0 ? 4 : -18, len * 0.28, 14, 28, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Rolled-up denim / cargo cuff
      if (isOwnerF || isMale) {
        ctx.fillStyle = isOwnerF ? pal.jeansCuff : pal.cargoCuff;
        setCharacterStroke(ctx, 'inner', scale);
        ctx.beginPath();
        ctx.roundRect(-legW * 0.5 - 1.5, len - 14, legW + 3, 12, 4);
        ctx.fill();
        ctx.stroke();
      }

      drawSneaker(ctx, 2, len + 2, footDir, isVet ? null : pal.shoeStripe, isMale, scale);
    }
    ctx.restore();
  };

  if (isSide) {
    drawLeg(-4 * facing, pose.rightLegHip, facing, true);
    drawLeg(4 * facing, pose.leftLegHip, facing, false);
  } else {
    drawLeg(-hipW * 0.52, pose.leftLegHip, -1, false);
    drawLeg(hipW * 0.52, pose.rightLegHip, 1, false);
  }

  // 2. Torso + Outfit Geometry (distinct per character!)
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(pose.torsoLean * (isSide ? facing : 1));

  if (isVet) {
    // Teal clinic scrub top underneath
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fabric', 0, -torsoH * 0.5, 62, pal.scrubs, pal.scrubsShadow);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.roundRect(-shoulderW, -torsoH, shoulderW * 2, torsoH + 14, 16);
    ctx.fill();
    ctx.stroke();

    // Crisp White Lab Coat (open front with V-neck scrub reveal, rounded pockets, teal sleeve paw!)
    const traceCoat = () => {
      ctx.beginPath();
      ctx.moveTo(-shoulderW - 4, -torsoH + 2);
      ctx.lineTo(shoulderW + 4, -torsoH + 2);
      ctx.bezierCurveTo(shoulderW + 10, -torsoH * 0.4, hipW + 14, 18, hipW + 12, 54);
      ctx.lineTo(-hipW - 12, 54);
      ctx.bezierCurveTo(-hipW - 14, 18, -shoulderW - 10, -torsoH * 0.4, -shoulderW - 4, -torsoH + 2);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fabric', 0, -28, 86, pal.coat, pal.coatShadow, '#FFFFFF');
    traceCoat();
    ctx.fill();
    ctx.stroke();

    if (!isBack && !isRear34 && !isSide) {
      // Open front panel showing teal scrubs V-neck!
      ctx.fillStyle = pal.scrubs;
      ctx.beginPath();
      ctx.moveTo(-14, -torsoH + 2);
      ctx.lineTo(14, -torsoH + 2);
      ctx.lineTo(16, 54);
      ctx.lineTo(-16, 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // V-neck skin reveal
      ctx.fillStyle = pal.skin;
      ctx.beginPath();
      ctx.moveTo(-11, -torsoH + 1);
      ctx.lineTo(0, -torsoH + 24);
      ctx.lineTo(11, -torsoH + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Two rounded lab coat pockets
      setCharacterStroke(ctx, 'inner', scale);
      ctx.fillStyle = pal.coatShadow;
      ctx.beginPath();
      ctx.roundRect(-hipW - 4, 8, 22, 26, 6);
      ctx.roundRect(hipW - 18, 8, 22, 26, 6);
      ctx.fill();
      ctx.stroke();

      // Signature dark petrol Stethoscope draped around neck + silver chestpiece!
      ctx.strokeStyle = pal.stethoscope;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(-16, -torsoH + 2);
      ctx.bezierCurveTo(-24, -torsoH + 34, -22, -torsoH + 54, -14, -torsoH + 62);
      ctx.moveTo(16, -torsoH + 2);
      ctx.bezierCurveTo(24, -torsoH + 34, 24, -torsoH + 54, 18, -torsoH + 62);
      ctx.stroke();
      // Metallic silver chestpiece
      ctx.fillStyle = createMaterialFill(ctx, quality, 'metal', 18, -torsoH + 66, 9, pal.metal, '#64748B', '#FFFFFF');
      setCharacterStroke(ctx, 'fine', scale);
      ctx.beginPath();
      ctx.arc(18, -torsoH + 66, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawMetallicHighlight(ctx, quality, 18, -torsoH + 66, 7.5);
    }
  } else if (isOwnerF) {
    // Cream & Dark Petrol Horizontal Striped Sweater!
    const traceSweater = () => {
      ctx.beginPath();
      ctx.roundRect(-shoulderW, -torsoH, shoulderW * 2, torsoH + 2, 16);
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fabric', 0, -torsoH * 0.5, 58, pal.sweaterCream, pal.sweaterShadow, '#FFFDF7');
    traceSweater();
    ctx.fill();

    ctx.save();
    traceSweater();
    ctx.clip();
    ctx.fillStyle = pal.sweaterStripe;
    for (let sy = -torsoH + 22; sy < 0; sy += 24) {
      ctx.fillRect(-shoulderW - 6, sy, shoulderW * 2 + 12, 10);
    }
    // Ribbed petrol neckline
    ctx.fillRect(-shoulderW, -torsoH - 2, shoulderW * 2, 12);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceSweater();
    ctx.stroke();

    // Brown leather belt + gold rectangular buckle (#FBBF24)
    ctx.fillStyle = pal.beltLeather;
    setCharacterStroke(ctx, 'inner', scale);
    ctx.beginPath();
    ctx.roundRect(-hipW, -4, hipW * 2, 11, 3);
    ctx.fill();
    ctx.stroke();
    if (!isBack && !isRear34) {
      ctx.fillStyle = pal.buckleGold;
      ctx.beginPath();
      ctx.roundRect(-8, -5.5, 16, 14, 3);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Male Owner: Open Dark Petrol Hoodie over Crisp White T-Shirt!
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fabric', 0, -torsoH * 0.5, 68, pal.hoodie, pal.hoodieShadow, pal.hoodieHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.roundRect(-shoulderW, -torsoH, shoulderW * 2, torsoH + 14, 18);
    ctx.fill();
    ctx.stroke();

    if (!isBack && !isRear34 && !isSide) {
      // White t-shirt visible through open hoodie zip
      ctx.fillStyle = pal.tshirt;
      ctx.beginPath();
      ctx.roundRect(-16, -torsoH + 2, 32, torsoH + 12, 4);
      ctx.fill();
      ctx.stroke();

      // White hoodie drawstrings
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-12, -torsoH + 8);
      ctx.lineTo(-14, -torsoH + 46);
      ctx.moveTo(12, -torsoH + 8);
      ctx.lineTo(14, -torsoH + 46);
      ctx.stroke();
    } else if (isBack) {
      // Draped hood on back
      ctx.fillStyle = pal.hoodieHighlight;
      setCharacterStroke(ctx, 'inner', scale);
      ctx.beginPath();
      ctx.ellipse(0, -torsoH + 18, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Articulated Arms + Hands (+ Vet paw emblem on side sleeve, Male smartwatch!)
  const sleeveColor = isVet ? pal.coat : isOwnerF ? pal.sweaterCream : pal.hoodie;
  const armW = isMale ? 22 : 18;
  const upperLen = isMale ? 50 : 45;
  const foreLen = isMale ? 46 : 42;

  let leftHandLocal = { x: -shoulderW - 10, y: -torsoH + 86 };
  let rightHandLocal = { x: shoulderW + 10, y: -torsoH + 86 };

  const drawArm = (
    sx: number,
    sy: number,
    shAng: number,
    elAng: number,
    isRight: boolean,
    isCrossed: boolean
  ) => {
    if (isCrossed && !isSide && !isBack) {
      // Natural reassuring crossed arms pose (matches vet & male owner reference sheets!)
      ctx.fillStyle = sleeveColor;
      setCharacterStroke(ctx, 'outer', scale);
      ctx.beginPath();
      ctx.roundRect(-shoulderW - 4, -torsoH + 34, shoulderW * 2 + 8, 22, 11);
      ctx.fill();
      ctx.stroke();
      if (isMale && isRight) {
        // Signature dark smartwatch on wrist!
        ctx.fillStyle = pal.watch;
        ctx.beginPath();
        ctx.roundRect(6, -torsoH + 31, 14, 16, 4);
        ctx.fill();
        ctx.stroke();
      }
      return;
    }

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(shAng);

    // Upper sleeve
    ctx.fillStyle = sleeveColor;
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.roundRect(-armW * 0.5, -4, armW, upperLen + 4, armW * 0.45);
    ctx.fill();
    ctx.stroke();

    // Vet side sleeve teal paw emblem!
    if (isVet && isRight) {
      ctx.fillStyle = pal.scrubs;
      ctx.beginPath();
      ctx.arc(0, 18, 4.2, 0, Math.PI * 2);
      ctx.arc(-4, 12, 1.8, 0, Math.PI * 2);
      ctx.arc(0, 10.5, 1.8, 0, Math.PI * 2);
      ctx.arc(4, 12, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Female owner sweater stripe on sleeve
    if (isOwnerF) {
      ctx.fillStyle = pal.sweaterStripe;
      ctx.fillRect(-armW * 0.48, 12, armW * 0.96, 8);
      ctx.fillRect(-armW * 0.48, 28, armW * 0.96, 8);
    }

    // Forearm from elbow
    ctx.translate(0, upperLen);
    ctx.rotate(elAng);
    ctx.fillStyle = isOwnerF || isMale ? pal.skin : sleeveColor;
    ctx.beginPath();
    ctx.roundRect(-armW * 0.44, -2, armW * 0.88, foreLen, armW * 0.4);
    ctx.fill();
    ctx.stroke();

    // Male smartwatch on left wrist
    if (isMale && !isRight) {
      ctx.fillStyle = pal.watch;
      ctx.beginPath();
      ctx.roundRect(-armW * 0.48, foreLen - 16, armW * 0.96, 10, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Soft rounded cartoon hand
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(0, foreLen + 5, 10.5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Optional clipboard / tablet prop
    if (!isRight && pose.prop === 'clipboard') {
      ctx.fillStyle = '#1E4E68';
      setCharacterStroke(ctx, 'inner', scale);
      ctx.beginPath();
      ctx.roundRect(-14, foreLen - 26, 36, 44, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-9, foreLen - 18, 26, 30);
    }

    ctx.restore();

    // Approximate world-relative hand coordinate inside torso frame
    const ex = sx - Math.sin(shAng) * upperLen;
    const ey = sy + Math.cos(shAng) * upperLen;
    const hx = ex - Math.sin(shAng + elAng) * (foreLen + 5);
    const hy = ey + Math.cos(shAng + elAng) * (foreLen + 5);
    if (isRight) rightHandLocal = { x: hx, y: hy };
    else leftHandLocal = { x: hx, y: hy };
  };

  if (pose.leftGesture === 'crossed' && pose.rightGesture === 'crossed' && !isSide && !isBack) {
    drawArm(-shoulderW, -torsoH + 14, 0, 0, false, true);
    drawArm(shoulderW, -torsoH + 14, 0, 0, true, true);
  } else if (isSide) {
    drawArm(0, -torsoH + 14, pose.rightShoulder * facing, pose.rightElbow * facing, true, false);
  } else {
    drawArm(-shoulderW, -torsoH + 14, pose.leftShoulder, pose.leftElbow, false, false);

    // Optional direct 2-segment aim toward `rightHandWorldTarget` (for exact petting / stethoscope auscultation!)
    if (params.rightHandWorldTarget) {
      const tx = (params.rightHandWorldTarget.x - params.x) / scale - shoulderW;
      const ty = (params.rightHandWorldTarget.y - params.groundY) / scale - (hipY - torsoH + 14);
      const aimAngle = Math.atan2(-tx, ty);
      drawArm(shoulderW, -torsoH + 14, aimAngle * 0.85, aimAngle * 0.15, true, false);
    } else {
      drawArm(shoulderW, -torsoH + 14, pose.rightShoulder, pose.rightElbow, true, false);
    }
  }

  // 4. Neck
  ctx.fillStyle = pal.skin;
  setCharacterStroke(ctx, 'inner', scale);
  ctx.beginPath();
  ctx.roundRect(-11, -torsoH - 18, 22, 24, 8);
  ctx.fill();
  ctx.stroke();

  ctx.restore(); // end torso lean transform

  // 5. Head
  drawHumanHead(ctx, id, headX, headY, view, pose, quality, scale);

  // Optional stethoscope exam tube reaching smoothly to animal chest when auscultating!
  if (isVet && pose.prop === 'stethoscopeExam' && params.rightHandWorldTarget) {
    const tx = (params.rightHandWorldTarget.x - params.x) / scale;
    const ty = (params.rightHandWorldTarget.y - params.groundY) / scale;
    ctx.strokeStyle = pal.stethoscope;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(headX + 12, neckY + 14);
    ctx.quadraticCurveTo((headX + tx) * 0.5, Math.max(neckY + 50, ty + 20), tx, ty);
    ctx.stroke();
    ctx.fillStyle = pal.metal;
    setCharacterStroke(ctx, 'fine', scale);
    ctx.beginPath();
    ctx.arc(tx, ty, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  const a = (lx: number, ly: number) => transformAnchor(params.x, params.groundY, scale, 1, lx, ly);
  return {
    head: a(headX, headY),
    neck: a(headX * 0.5, neckY),
    shoulderLeft: a(-shoulderW, shoulderY + 14),
    shoulderRight: a(shoulderW, shoulderY + 14),
    elbowLeft: a(-shoulderW - 6, shoulderY + 54),
    elbowRight: a(shoulderW + 6, shoulderY + 54),
    handLeft: a(leftHandLocal.x, hipY + leftHandLocal.y),
    handRight: params.rightHandWorldTarget ?? a(rightHandLocal.x, hipY + rightHandLocal.y),
    hip: a(0, hipY),
    kneeLeft: a(-hipW * 0.5, hipY * 0.5),
    kneeRight: a(hipW * 0.5, hipY * 0.5),
    footLeft: a(-hipW * 0.5, -4),
    footRight: a(hipW * 0.5, -4),
  };
}

/** Draws a zoomed head portrait for the expression grid sheet. */
export function drawHumanHeadPortrait(
  ctx: CanvasRenderingContext2D,
  id: HumanCharacterId,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic'
): void {
  const pose = evaluateHumanActing('idle', expression, 0.2);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Small neck base
  const pal = CHARACTER_REGISTRY[id].colorPalette;
  ctx.fillStyle = pal.skin;
  setCharacterStroke(ctx, 'inner', scale);
  ctx.beginPath();
  ctx.roundRect(-11, 36, 22, 18, 6);
  ctx.fill();
  ctx.stroke();
  drawHumanHead(ctx, id, 0, 0, 'frontThreeQuarter', pose, quality, scale);
  ctx.restore();
}

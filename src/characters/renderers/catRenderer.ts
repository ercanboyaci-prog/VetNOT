import { evaluateAnimalActing, type AnimalActingPose } from '../animations/actingEngine';
import type { ExpressionChannelValues } from '../expressions/expressionSystem';
import { transformAnchor, type AnimalWorldAnchors } from '../interactions/characterAnchors';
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
import { drawCatForeheadStripes, drawTabbyStripe } from './hairAndFurRenderer';

const CAT = CHARACTER_REGISTRY.VETNOT_CAT_01.colorPalette;

import type { CanonicalCharacterDirection } from '../direction/characterDirectionContract';

export interface CatRenderParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: CharacterView;
  /** Optional M2 canonical 8-direction body orientation (takes precedence only when passed). */
  bodyDirection?: CanonicalCharacterDirection;
  /** Optional M2 head orientation (validated externally by characterDirectionContract). */
  headDirection?: CanonicalCharacterDirection;
  /** Optional horizontal mirror for symmetric left/right 3/4 and side pairs (never substitutes rear!). */
  mirrorX?: boolean;
  animation?: string;
  expression?: string;
  t?: number;
  quality?: CharacterQuality;
  lookX?: number;
  lookY?: number;
  poseOverride?: AnimalActingPose;
}

function drawCatEar(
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
  ctx.rotate(rot);
  ctx.scale(side * widthScale, 1);

  ctx.fillStyle = createMaterialFill(
    ctx,
    quality,
    'fur',
    0,
    -16,
    28,
    CAT.furPrimary,
    CAT.furShadow,
    CAT.furHighlight
  );
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.bezierCurveTo(-18, -14, -8, -32, 2, -38);
  ctx.bezierCurveTo(13, -32, 18, -12, 16, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (showInner) {
    ctx.fillStyle = createMaterialFill(
      ctx,
      quality,
      'skin',
      1,
      -12,
      16,
      CAT.pink,
      CAT.pinkDeep,
      '#FFD2D9'
    );
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.bezierCurveTo(-8, -10, -2, -22, 2, -26);
    ctx.bezierCurveTo(8, -20, 10, -8, 8, 3);
    ctx.closePath();
    ctx.fill();

    // Soft white ear tuft at inner base
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.moveTo(-9, 3);
    ctx.quadraticCurveTo(-2, -4, 3, 2);
    ctx.quadraticCurveTo(-3, 5, -9, 3);
    ctx.fill();
  } else {
    // Subtle dark tabby tip shading on back of ear
    ctx.fillStyle = CAT.furStripe;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.ellipse(2, -22, 7, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawCatMouth(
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

  if (expr.mouth === 'catOpenHappy' || expr.mouth === 'openSmile') {
    // Signature joyful open cat mouth with tiny fangs & pink tongue!
    ctx.fillStyle = '#7A232E';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.quadraticCurveTo(0, 4, 12, 0);
    ctx.bezierCurveTo(12, 18, -12, 18, -12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute pink tongue
    ctx.fillStyle = CAT.pink;
    ctx.beginPath();
    ctx.ellipse(0, 10, 6.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny white upper fangs (reference sheet mouth detail!)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-4, 2);
    ctx.moveTo(4, 2);
    ctx.lineTo(6, 6);
    ctx.lineTo(8, 2);
    ctx.fill();

    // Upper 'w' lip curve
    ctx.beginPath();
    ctx.moveTo(-15, -1);
    ctx.quadraticCurveTo(-7, 5, 0, -2);
    ctx.quadraticCurveTo(7, 5, 15, -1);
    ctx.stroke();
  } else if (expr.mouth === 'openSurprised' || expr.mouth === 'felineMeow') {
    ctx.fillStyle = '#7A232E';
    ctx.beginPath();
    ctx.ellipse(0, 7, expr.mouth === 'felineMeow' ? 10 : 6.5, expr.mouth === 'felineMeow' ? 9 : 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CAT.pink;
    ctx.beginPath();
    ctx.ellipse(0, 11, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr.mouth === 'tenseClosed' || expr.mouth === 'slightFrown') {
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 1);
    ctx.moveTo(-9, 4);
    ctx.quadraticCurveTo(0, -1, 9, 4);
    ctx.stroke();
  } else {
    // Classic warm feline "w" smile
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 0);
    ctx.moveTo(-12, 1);
    ctx.quadraticCurveTo(-6, 6.5, 0, 0);
    ctx.quadraticCurveTo(6, 6.5, 12, 1);
    ctx.stroke();
  }

  if (tongueOut > 0.15 && expr.mouth !== 'catOpenHappy') {
    ctx.fillStyle = CAT.pink;
    ctx.beginPath();
    ctx.roundRect(-4.5, 2, 9, 10 * tongueOut, 4.5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws VETNOT_CAT_01's head across all 6 distinct views.
 * Also reused directly by the expression grid generator (`drawCatHeadPortrait`).
 */
export function drawCatHead(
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

  // Far/Back ears first
  if (isBack) {
    drawCatEar(ctx, -26, -26, -1, -0.18 - pose.earLeftRot, false, quality, scale);
    drawCatEar(ctx, 26, -26, 1, 0.18 + pose.earRightRot, false, quality, scale);
  } else if (isRear34) {
    drawCatEar(ctx, 18, -26, 1, 0.24 + pose.earRightRot, false, quality, scale, 0.8);
    drawCatEar(ctx, -22, -26, -1, -0.22 - pose.earLeftRot, false, quality, scale, 1.0);
  } else if (isSide) {
    drawCatEar(ctx, 6, -28, 1, 0.14 + pose.earRightRot, true, quality, scale, 0.72);
  } else if (isFront34) {
    drawCatEar(ctx, 22, -26, 1, 0.24 + pose.earRightRot, true, quality, scale, 0.88);
    drawCatEar(ctx, -26, -26, -1, -0.22 - pose.earLeftRot, true, quality, scale, 1.0);
  } else {
    drawCatEar(ctx, -28, -26, -1, -0.2 - pose.earLeftRot, true, quality, scale);
    drawCatEar(ctx, 28, -26, 1, 0.2 + pose.earRightRot, true, quality, scale);
  }

  // Head silhouette with soft rounded feline cheek tufts (Bézier!)
  const rx = isSide ? 42 : isFront34 ? 46 : isRear34 ? 46 : 48;
  const ry = 41;
  const traceSkull = () => {
    ctx.beginPath();
    if (isSide) {
      ctx.moveTo(-40, 2);
      ctx.bezierCurveTo(-42, -28, -14, -44, 14, -40);
      ctx.bezierCurveTo(36, -36, 44, -14, 42, 4);
      // Protruding cute feline profile snout!
      ctx.quadraticCurveTo(54, 8, 52, 18);
      ctx.quadraticCurveTo(48, 28, 32, 32);
      ctx.bezierCurveTo(10, 42, -28, 38, -38, 18);
      ctx.quadraticCurveTo(-48, 12, -40, 2);
    } else if (isFront34) {
      // Subtle 3/4 skull rotation: far right cheek slightly tucked with gentle muzzle contour
      ctx.moveTo(-47, 2);
      ctx.bezierCurveTo(-47, -28, -22, -42, 4, -42);
      ctx.bezierCurveTo(28, -42, 44, -27, 44, 2);
      ctx.quadraticCurveTo(51, 9, 47, 17);
      ctx.quadraticCurveTo(47, 24, 38, 28);
      ctx.bezierCurveTo(24, 40, -24, 40, -40, 26);
      ctx.quadraticCurveTo(-51, 22, -47, 16);
      ctx.quadraticCurveTo(-55, 10, -47, 2);
    } else if (isRear34) {
      // Cohesive rear 3/4 skull: broad occiput on near left curving cleanly into subtle far muzzle contour
      ctx.moveTo(-47, 4);
      ctx.bezierCurveTo(-48, -28, -24, -42, 2, -42);
      ctx.bezierCurveTo(26, -42, 44, -26, 43, 2);
      // Integrated subtle far cheek/snout contour (replaces floating white circle!)
      ctx.quadraticCurveTo(51, 10, 48, 19);
      ctx.quadraticCurveTo(44, 28, 30, 32);
      ctx.bezierCurveTo(12, 40, -26, 40, -40, 26);
      ctx.quadraticCurveTo(-50, 20, -47, 13);
      ctx.quadraticCurveTo(-52, 8, -47, 4);
    } else {
      ctx.moveTo(-46, 2);
      ctx.bezierCurveTo(-46, -28, -24, -42, 0, -42);
      ctx.bezierCurveTo(24, -42, 46, -28, 46, 2);
      // Right cheek fur tuft
      ctx.quadraticCurveTo(54, 10, 46, 16);
      ctx.quadraticCurveTo(50, 22, 40, 26);
      // Soft chin curve
      ctx.bezierCurveTo(26, 40, -26, 40, -40, 26);
      // Left cheek fur tuft
      ctx.quadraticCurveTo(-50, 22, -46, 16);
      ctx.quadraticCurveTo(-54, 10, -46, 2);
    }
    ctx.closePath();
  };

  ctx.fillStyle = createMaterialFill(
    ctx,
    quality,
    'fur',
    0,
    -4,
    52,
    CAT.furPrimary,
    CAT.furShadow,
    CAT.furHighlight
  );
  traceSkull();
  ctx.fill();

  // Clip interior for tabby stripes, white blaze & muzzle mask, soft rim light
  ctx.save();
  traceSkull();
  ctx.clip();

  if (isBack) {
    drawTabbyStripe(ctx, -18, -42, -14, -14, -10, 6, 8, CAT.furStripe);
    drawTabbyStripe(ctx, 0, -42, 0, -10, 0, 12, 9, CAT.furStripe);
    drawTabbyStripe(ctx, 18, -42, 14, -14, 10, 6, 8, CAT.furStripe);
    drawTabbyStripe(ctx, -46, 4, -26, 10, -12, 12, 6, CAT.furStripe, 0.75);
    drawTabbyStripe(ctx, 46, 4, 26, 10, 12, 12, 6, CAT.furStripe, 0.75);
  } else if (isRear34) {
    // Occipital dorsal tabby markings wrapping naturally around the back of the skull
    drawTabbyStripe(ctx, -18, -42, -12, -14, -8, 10, 8, CAT.furStripe);
    drawTabbyStripe(ctx, 2, -42, 8, -14, 12, 8, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, 20, -39, 25, -18, 28, -2, 6, CAT.furStripe, 0.72);
    drawTabbyStripe(ctx, -47, 5, -24, 13, -4, 16, 6, CAT.furStripe, 0.8);
    drawTabbyStripe(ctx, -44, 18, -24, 24, -8, 26, 5.2, CAT.furStripe, 0.65);
    // Soft cheek/muzzle fur tint naturally nested inside the far-side cheek contour
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.moveTo(32, 33);
    ctx.quadraticCurveTo(45, 29, 49, 19);
    ctx.quadraticCurveTo(47, 11, 38, 12);
    ctx.quadraticCurveTo(32, 18, 32, 33);
    ctx.closePath();
    ctx.fill();
  } else if (isSide) {
    // White lower muzzle & chin mask
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(34, 20, 24, 18, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Side forehead & cheek tabby stripes
    drawTabbyStripe(ctx, 2, -40, 8, -22, 14, -12, 6.5, CAT.furStripe);
    drawTabbyStripe(ctx, -14, -38, -8, -18, -2, -8, 6.5, CAT.furStripe);
    drawTabbyStripe(ctx, -40, 2, -20, 4, -6, 8, 6, CAT.furStripe);
    drawTabbyStripe(ctx, -38, 16, -20, 18, -8, 20, 5.5, CAT.furStripe);
  } else {
    // Front or Front 3/4
    const shiftX = isFront34 ? 14 : 0;
    // White blaze running up between the eyes + wide white muzzle & chin (exact reference detail!)
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(shiftX, 20, 34, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(shiftX - 14, 12);
    ctx.quadraticCurveTo(shiftX - 5, -16, shiftX, -28);
    ctx.quadraticCurveTo(shiftX + 5, -16, shiftX + 14, 12);
    ctx.closePath();
    ctx.fill();

    // Forehead "M" tabby stripes
    drawCatForeheadStripes(ctx, shiftX, -41, CAT.furStripe, 1.18);

    // Side cheek stripes
    drawTabbyStripe(ctx, -48, 0, -32, 3, -24, 5, 5.5, CAT.furStripe);
    drawTabbyStripe(ctx, -46, 12, -32, 14, -24, 15, 4.8, CAT.furStripe);
    drawTabbyStripe(ctx, 48, 0, 34 + shiftX * 0.2, 3, 28 + shiftX * 0.2, 5, 5.5, CAT.furStripe);
    drawTabbyStripe(ctx, 46, 12, 34 + shiftX * 0.2, 14, 28 + shiftX * 0.2, 15, 4.8, CAT.furStripe);
  }

  drawRimHighlightArc(ctx, quality, -4, -4, rx, ry, 0.34);
  ctx.restore(); // end skull clip

  // Crisp skull outline
  setCharacterStroke(ctx, 'outer', scale);
  traceSkull();
  ctx.stroke();

  // Near ear drawn in front for side profile
  if (isSide) {
    drawCatEar(ctx, -8, -26, -1, -0.14 - pose.earLeftRot, true, quality, scale, 0.96);
  }

  // Facial features (omitted for pure back and rear 3/4 views)
  if (!isBack && !isRear34) {
    const shiftX = isFront34 ? 14 : isSide ? 24 : 0;

    // Soft pink cheek blush
    if (expr.blush > 0.05 && quality !== 'preview') {
      ctx.fillStyle = `rgba(249, 168, 180, ${(0.34 * expr.blush).toFixed(2)})`;
      if (isSide) {
        ctx.beginPath();
        ctx.ellipse(18, 14, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(shiftX - 24, 15, 9, 5, 0, 0, Math.PI * 2);
        ctx.ellipse(shiftX + 24, 15, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 10-layer Premium Yellow-Green Feline Eyes (#A3D977)
    const eyeOpen = Math.min(pose.blinkOpen, expr.eyeOpen);
    if (isSide) {
      drawPremiumEye(ctx, {
        cx: 21,
        cy: -4,
        rx: 10.5,
        ry: 13.5,
        species: 'feline',
        irisColor: CAT.eyeIris,
        irisInnerColor: CAT.eyeIrisInner,
        irisRimColor: CAT.eyeIrisRim,
        lookX: Math.max(0.15, pose.lookX),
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
      const leftRx = isFront34 ? 12.6 : 12.2;
      const rightRx = isFront34 ? 9.4 : 12.2;
      const leftCx = shiftX - (isFront34 ? 20 : 18);
      const rightCx = shiftX + (isFront34 ? 13 : 18);

      drawPremiumEye(ctx, {
        cx: leftCx,
        cy: -4,
        rx: leftRx,
        ry: 13.8,
        species: 'feline',
        irisColor: CAT.eyeIris,
        irisInnerColor: CAT.eyeIrisInner,
        irisRimColor: CAT.eyeIrisRim,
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
        cx: rightCx,
        cy: -4,
        rx: rightRx,
        ry: 13.5,
        species: 'feline',
        irisColor: CAT.eyeIris,
        irisInnerColor: CAT.eyeIrisInner,
        irisRimColor: CAT.eyeIrisRim,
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

      // Expressive subtle feline brows (only strong in alert/worry/fear/surprise)
      if (Math.abs(expr.browTilt) > 0.1 || Math.abs(expr.browLift) > 0.35) {
        ctx.strokeStyle = CAT.outline;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        const by = -22 - expr.browLift * 4;
        ctx.beginPath();
        ctx.moveTo(leftCx - 9, by - expr.browTilt * 10);
        ctx.lineTo(leftCx + 9, by + expr.browTilt * 10);
        ctx.moveTo(rightCx - 9, by + expr.browTilt * 10);
        ctx.lineTo(rightCx + 9, by - expr.browTilt * 10);
        ctx.stroke();
      }
    }

    // Soft pink triangle nose (#F9A8B4) with sniff pulse
    const noseX = isSide ? 48 : shiftX;
    const noseY = 9 - pose.sniffPulse * 1.4;
    ctx.fillStyle = CAT.pink;
    setCharacterStroke(ctx, 'fine', scale);
    ctx.beginPath();
    ctx.moveTo(noseX - (isSide ? 4 : 6.5), noseY - 2.5);
    ctx.quadraticCurveTo(noseX, noseY - 5, noseX + (isSide ? 4 : 6.5), noseY - 2.5);
    ctx.quadraticCurveTo(noseX + 2, noseY + 4, noseX, noseY + 4.5);
    ctx.quadraticCurveTo(noseX - 2, noseY + 4, noseX - (isSide ? 4 : 6.5), noseY - 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mouth
    if (isSide) {
      ctx.beginPath();
      ctx.moveTo(46, 17);
      ctx.quadraticCurveTo(38, 22, 31, 17);
      ctx.stroke();
    } else {
      drawCatMouth(ctx, shiftX, 17, expr, pose.tongueOut, scale);
    }

    // Prominent curved whiskers (reacting to Feline Grimace Scale whiskerTension!)
    const wt = expr.whiskerTension; // +1 = tense straight/forward, -1 = pulled back
    ctx.strokeStyle = CAT.outline;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    const drawWhiskerSet = (wx: number, wy: number, dir: 1 | -1, lenScale = 1) => {
      for (let i = -1; i <= 1; i++) {
        const baseY = wy + i * 4.5;
        const curve = (1 - Math.abs(wt) * 0.75) * (i * 2.8 + 2.5);
        const len = (24 + (i === 0 ? 5 : 0)) * lenScale;
        ctx.beginPath();
        ctx.moveTo(wx, baseY);
        ctx.quadraticCurveTo(
          wx + dir * len * 0.52,
          baseY - curve * 0.35 + i * 1.2,
          wx + dir * len,
          baseY + i * (5.2 - wt * 2.2) + (wt < -0.3 ? 4 : 0)
        );
        ctx.stroke();
      }
    };
    if (isSide) {
      drawWhiskerSet(34, 15, -1, 0.9);
      drawWhiskerSet(46, 15, 1, 0.45);
    } else {
      drawWhiskerSet(shiftX - 22, 14, -1, 1.0);
      drawWhiskerSet(shiftX + (isFront34 ? 19 : 20), 14, 1, isFront34 ? 0.62 : 1.0);
    }
  } else if (isRear34) {
    // Subtle tapered whiskers emerging smoothly from the integrated far-cheek contour
    ctx.strokeStyle = CAT.outline;
    ctx.lineWidth = 1.45;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(45, 16);
    ctx.quadraticCurveTo(51, 14, 57, 13);
    ctx.moveTo(46, 20);
    ctx.quadraticCurveTo(52, 20, 56, 22);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCatTail(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  angle: number,
  tipCurve: number,
  quality: CharacterQuality,
  scale: number,
  dir: 1 | -1 = -1,
  openBase = false
) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(dir, 1);
  ctx.rotate(angle);

  const traceTail = (closed = true) => {
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(28, 8, 52, -16, 46 + tipCurve * 14, -56);
    ctx.bezierCurveTo(44 + tipCurve * 14, -74, 24 + tipCurve * 10, -76, 22 + tipCurve * 8, -56);
    ctx.bezierCurveTo(26, -26, 14, -8, -4, -7);
    if (closed) ctx.closePath();
  };

  ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 24, -30, 46, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
  traceTail(true);
  ctx.fill();

  ctx.save();
  traceTail(true);
  ctx.clip();
  // Dark tabby tail rings
  drawTabbyStripe(ctx, 4, -8, 12, 2, 22, 10, 7.5, CAT.furStripe);
  drawTabbyStripe(ctx, 16, -26, 28, -20, 44, -14, 7.5, CAT.furStripe);
  drawTabbyStripe(ctx, 20, -44, 34, -42, 50, -38, 7.5, CAT.furStripe);
  // Signature fluffy white tail tip!
  ctx.fillStyle = CAT.furLight;
  ctx.beginPath();
  ctx.arc(34 + tipCurve * 10, -64, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  setCharacterStroke(ctx, 'outer', scale);
  traceTail(!openBase);
  ctx.stroke();
  ctx.restore();
}

function drawCatCollar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  showMedallion: boolean,
  medallionOffsetX: number,
  quality: CharacterQuality,
  scale: number,
  curve = 0,
  tilt = 0
) {
  ctx.save();
  ctx.translate(x, y);
  if (tilt !== 0) ctx.rotate(tilt);

  // Turquoise collar (#0F766E) — curve=0 preserves exact front-seated reference geometry
  ctx.fillStyle = createMaterialFill(
    ctx,
    quality,
    'fabric',
    0,
    0,
    rx,
    CAT.collar,
    '#084C47',
    CAT.collarHighlight
  );
  setCharacterStroke(ctx, 'inner', scale);
  ctx.beginPath();
  if (Math.abs(curve) < 0.01) {
    ctx.roundRect(-rx, -6, rx * 2, 12, 6);
  } else {
    ctx.moveTo(-rx, -5.5);
    ctx.quadraticCurveTo(0, -5.5 + curve, rx, -5.5);
    ctx.quadraticCurveTo(rx + 4, 0, rx, 5.5);
    ctx.quadraticCurveTo(0, 5.5 + curve, -rx, 5.5);
    ctx.quadraticCurveTo(-rx - 4, 0, -rx, -5.5);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  if (showMedallion) {
    // Gold circular paw medallion (#FBBF24) attached to the curved front edge
    const mx = medallionOffsetX;
    const tNorm = Math.max(-1, Math.min(1, mx / Math.max(1, rx)));
    const curveDrop = curve > 0 ? curve * (1 - tNorm * tNorm) * 0.72 : 0;
    const my = 12 + curveDrop;
    ctx.fillStyle = createMaterialFill(
      ctx,
      quality,
      'metal',
      mx,
      my,
      11,
      CAT.medallion,
      CAT.medallionRim,
      '#FEF08A'
    );
    ctx.beginPath();
    ctx.arc(mx, my, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tiny embossed paw inside medallion
    ctx.fillStyle = CAT.medallionRim;
    ctx.beginPath();
    ctx.arc(mx, my + 2, 3, 0, Math.PI * 2);
    ctx.arc(mx - 3.2, my - 2, 1.3, 0, Math.PI * 2);
    ctx.arc(mx, my - 3.2, 1.3, 0, Math.PI * 2);
    ctx.arc(mx + 3.2, my - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    drawMetallicHighlight(ctx, quality, mx, my, 9.5);
  }
  ctx.restore();
}

function drawCatLeg(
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

  const traceLeg = () => {
    ctx.beginPath();
    ctx.roundRect(-w * 0.5, -4, w, len, w * 0.45);
  };
  ctx.fillStyle = isFar
    ? CAT.furShadow
    : createMaterialFill(ctx, quality, 'fur', 0, len * 0.4, len * 0.6, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
  traceLeg();
  ctx.fill();

  ctx.save();
  traceLeg();
  ctx.clip();
  drawTabbyStripe(ctx, -w, len * 0.28, 0, len * 0.34, w, len * 0.28, 5.5, CAT.furStripe);
  drawTabbyStripe(ctx, -w, len * 0.56, 0, len * 0.62, w, len * 0.56, 5, CAT.furStripe);
  ctx.restore();

  setCharacterStroke(ctx, 'outer', scale);
  traceLeg();
  ctx.stroke();

  // Soft rounded white paw (#F5F7FA) with delicate toe lines
  ctx.fillStyle = CAT.furLight;
  ctx.beginPath();
  ctx.ellipse(2, len - 2, w * 0.66, w * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  setCharacterStroke(ctx, 'fine', scale);
  ctx.beginPath();
  ctx.moveTo(0, len - 2);
  ctx.lineTo(0, len + w * 0.28);
  ctx.moveTo(5, len - 2);
  ctx.lineTo(5.5, len + w * 0.25);
  ctx.stroke();

  ctx.restore();
}

/**
 * Stylized anatomical feline forelimb:
 * tapered shoulder/upper arm -> soft elbow contour -> slender forearm -> grounded white paw.
 */
function drawForelimbQuadruped(
  ctx: CanvasRenderingContext2D,
  shoulderX: number,
  shoulderY: number,
  groundY: number,
  opts: {
    topWidth?: number;
    wristWidth?: number;
    elbowOffsetX?: number;
    pawShiftX?: number;
    pawWidth?: number;
    facingDir?: 1 | -1;
    isFar?: boolean;
    quality: CharacterQuality;
    scale: number;
    hipTilt?: number;
    showStripes?: boolean;
    toeCount?: 1 | 2;
    openTopStroke?: boolean;
  }
) {
  const {
    topWidth = 20,
    wristWidth = 11.5,
    elbowOffsetX = -3,
    pawShiftX = 2,
    pawWidth = 16.5,
    facingDir = 1,
    isFar = false,
    quality,
    scale,
    hipTilt = 0,
    showStripes = true,
    toeCount = 2,
    openTopStroke = false,
  } = opts;
  const h = Math.max(18, groundY - shoulderY);
  const pawY = h - 3.5;

  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  if (hipTilt !== 0) ctx.rotate(hipTilt);

  const traceLimb = (closed = true) => {
    ctx.beginPath();
    ctx.moveTo(-topWidth * 0.5, -2);
    // Back edge (shoulder -> slightly tucked elbow -> wrist)
    ctx.bezierCurveTo(
      -topWidth * 0.55 + elbowOffsetX * 0.4,
      h * 0.34,
      -wristWidth * 0.65 + elbowOffsetX,
      h * 0.66,
      -wristWidth * 0.52 + pawShiftX * 0.4,
      pawY
    );
    ctx.lineTo(wristWidth * 0.52 + pawShiftX * 0.4, pawY);
    // Front edge (chest-shoulder taper -> sleek forearm)
    ctx.bezierCurveTo(
      wristWidth * 0.58 + pawShiftX * 0.15,
      h * 0.64,
      topWidth * 0.48,
      h * 0.32,
      topWidth * 0.5,
      -2
    );
    if (closed) ctx.closePath();
  };

  ctx.fillStyle = isFar
    ? CAT.furShadow
    : createMaterialFill(ctx, quality, 'fur', 0, h * 0.38, h * 0.6, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
  traceLimb(true);
  ctx.fill();

  if (showStripes) {
    ctx.save();
    traceLimb(true);
    ctx.clip();
    drawTabbyStripe(ctx, -topWidth, h * 0.28, elbowOffsetX * 0.5, h * 0.33, topWidth, h * 0.28, 4.6, CAT.furStripe, isFar ? 0.7 : 0.9);
    drawTabbyStripe(ctx, -topWidth, h * 0.56, elbowOffsetX * 0.5, h * 0.6, topWidth, h * 0.56, 4.4, CAT.furStripe, isFar ? 0.65 : 0.85);
    ctx.restore();
  }

  setCharacterStroke(ctx, 'outer', scale);
  traceLimb(!openTopStroke);
  ctx.stroke();

  // Flat-bottomed grounded feline paw
  const px = pawShiftX * 0.55 + facingDir * 2.2;
  ctx.fillStyle = isFar ? '#DDE3EC' : CAT.furLight;
  ctx.beginPath();
  ctx.ellipse(px, pawY + 1.5, pawWidth * 0.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  setCharacterStroke(ctx, 'fine', scale);
  ctx.beginPath();
  if (toeCount === 2) {
    ctx.moveTo(px - 2.2, pawY + 0.5);
    ctx.lineTo(px - 2.4, pawY + 5.8);
    ctx.moveTo(px + 2.8, pawY + 0.5);
    ctx.lineTo(px + 3.2, pawY + 5.6);
  } else {
    ctx.moveTo(px + facingDir * 1.2, pawY + 0.5);
    ctx.lineTo(px + facingDir * 1.5, pawY + 5.6);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Stylized anatomical feline hindlimb:
 * rounded pelvic thigh -> forward stifle/knee -> angled rear hock -> slender metatarsus -> grounded rear paw.
 */
function drawHindlimbQuadruped(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  groundY: number,
  opts: {
    thighWidth?: number;
    hockOffsetX?: number;
    hockWidth?: number;
    pawShiftX?: number;
    pawWidth?: number;
    facingDir?: 1 | -1;
    isFar?: boolean;
    quality: CharacterQuality;
    scale: number;
    showStripes?: boolean;
    rearViewMode?: boolean;
    openTopStroke?: boolean;
  }
) {
  const {
    thighWidth = 26,
    hockOffsetX = -10,
    hockWidth = 11.5,
    pawShiftX = -1,
    pawWidth = 16.5,
    facingDir = 1,
    isFar = false,
    quality,
    scale,
    showStripes = true,
    rearViewMode = false,
    openTopStroke = false,
  } = opts;
  const h = Math.max(20, groundY - hipY);
  const pawY = h - 3.5;

  ctx.save();
  ctx.translate(hipX, hipY);

  const traceHind = (closed = true) => {
    ctx.beginPath();
    if (rearViewMode) {
      // Rear/back view: broad curved upper thigh tapering gracefully inward toward hock & lower ankle
      ctx.moveTo(-thighWidth * 0.52, -4);
      ctx.bezierCurveTo(-thighWidth * 0.68, h * 0.3, -hockWidth * 0.85, h * 0.56, -hockWidth * 0.56 + pawShiftX, h * 0.68);
      ctx.quadraticCurveTo(-hockWidth * 0.5 + pawShiftX, h * 0.86, -hockWidth * 0.48 + pawShiftX, pawY);
      ctx.lineTo(hockWidth * 0.48 + pawShiftX, pawY);
      ctx.quadraticCurveTo(hockWidth * 0.5 + pawShiftX, h * 0.86, hockWidth * 0.56 + pawShiftX, h * 0.68);
      ctx.bezierCurveTo(hockWidth * 0.85, h * 0.56, thighWidth * 0.62, h * 0.3, thighWidth * 0.46, -4);
    } else {
      // Side / 3/4 view: authentic feline Z-angle (rounded thigh -> forward knee -> backward hock -> vertical metatarsus)
      const dir = facingDir;
      ctx.moveTo(-thighWidth * 0.42 * dir, -6);
      // Caudal rump -> thigh -> hock peak!
      ctx.bezierCurveTo(
        -thighWidth * 0.72 * dir,
        h * 0.24,
        (hockOffsetX - 3) * dir,
        h * 0.48,
        hockOffsetX * dir,
        h * 0.62
      );
      // Metatarsus down to heel/paw
      ctx.quadraticCurveTo((hockOffsetX + 2) * dir, h * 0.82, (pawShiftX - hockWidth * 0.45) * dir, pawY);
      ctx.lineTo((pawShiftX + hockWidth * 0.52) * dir, pawY);
      // Front edge: ankle -> gentle concave Achilles -> rounded forward stifle/knee -> hip front
      ctx.quadraticCurveTo((hockOffsetX + hockWidth * 0.95) * dir, h * 0.78, (hockOffsetX + hockWidth * 0.85) * dir, h * 0.58);
      ctx.bezierCurveTo(
        thighWidth * 0.52 * dir,
        h * 0.38,
        thighWidth * 0.58 * dir,
        h * 0.14,
        thighWidth * 0.42 * dir,
        -6
      );
    }
    if (closed) ctx.closePath();
  };

  ctx.fillStyle = isFar
    ? CAT.furShadow
    : createMaterialFill(ctx, quality, 'fur', 0, h * 0.34, h * 0.65, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
  traceHind(true);
  ctx.fill();

  if (showStripes) {
    ctx.save();
    traceHind(true);
    ctx.clip();
    drawTabbyStripe(ctx, -thighWidth, h * 0.22, 0, h * 0.28, thighWidth, h * 0.22, 5, CAT.furStripe, isFar ? 0.65 : 0.88);
    drawTabbyStripe(ctx, -thighWidth, h * 0.5, 0, h * 0.54, thighWidth, h * 0.5, 4.6, CAT.furStripe, isFar ? 0.6 : 0.82);
    ctx.restore();
  }

  setCharacterStroke(ctx, 'outer', scale);
  traceHind(!openTopStroke);
  ctx.stroke();

  // Rear paw planted cleanly on groundY
  const px = rearViewMode ? pawShiftX : pawShiftX * facingDir + facingDir * 3;
  ctx.fillStyle = isFar ? '#DDE3EC' : CAT.furLight;
  ctx.beginPath();
  ctx.ellipse(px, pawY + 1.5, pawWidth * 0.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  setCharacterStroke(ctx, 'fine', scale);
  ctx.beginPath();
  ctx.moveTo(px - 2, pawY + 0.5);
  ctx.lineTo(px - 2.2, pawY + 5.7);
  ctx.moveTo(px + 2.8, pawY + 0.5);
  ctx.lineTo(px + 3, pawY + 5.5);
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders full-body articulated VETNOT_CAT_01 anchored at (x, groundY) and returns world-space interaction anchors.
 */
export function drawVetNotCatV361(
  ctx: CanvasRenderingContext2D,
  params: CatRenderParams
): AnimalWorldAnchors {
  const scale = params.scale ?? 1;
  const view: CharacterView = params.view ?? 'frontThreeQuarter';
  const quality: CharacterQuality = params.quality ?? 'cinematic';
  const t = params.t ?? 0;
  const mirrorX = Boolean(params.mirrorX);
  const mirrorSign: 1 | -1 = mirrorX ? -1 : 1;
  const isSide = view === 'sideLeft' || view === 'sideRight';
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isFront = view === 'front';
  const isFront34 = view === 'frontThreeQuarter';
  const effectiveLookX = isBack || isRear34 ? 0 : params.lookX;
  const effectiveLookY = isBack || isRear34 ? 0 : params.lookY;
  const rawPose =
    params.poseOverride ??
    evaluateAnimalActing('feline', params.animation ?? 'sit', params.expression ?? 'curiosity', t, {
      lookX: effectiveLookX,
      lookY: effectiveLookY,
    });
  const pose: AnimalActingPose =
    !params.poseOverride && params.animation === 'stand'
      ? { ...rawPose, posture: 'stand' }
      : rawPose;
  // Strictly enforce zero eye gaze/blink data on rear views even if a poseOverride was passed.
  const safePose: AnimalActingPose =
    isBack || isRear34
      ? {
          ...pose,
          lookX: 0,
          lookY: 0,
          blinkOpen: 1,
          expression: {
            ...pose.expression,
            eyeOpen: 0,
          },
        }
      : pose;

  let headLx = 0;
  let headLy = -114;
  let neckLx = 0;
  let neckLy = -78;
  let backLx = 0;
  let backLy = -58;
  let tailBaseLx = -24;
  let tailBaseLy = -18;

  ctx.save();
  drawCharacterGroundShadow(
    ctx,
    params.x,
    params.groundY,
    ((safePose.posture === 'stand' || safePose.posture === 'lie') && isSide ? 68 : safePose.posture === 'stand' ? 54 : 48) * scale,
    11 * scale,
    quality
  );

  ctx.translate(params.x, params.groundY);
  ctx.scale(scale * mirrorSign, scale);

  if (pose.posture === 'lie') {
    // Cozy curled / relaxed lying down pose
    const f = isSide ? facing : 1;
    ctx.save();
    ctx.scale(f, 1);
    drawCatTail(ctx, -44, -14, 0.72 + pose.tailBaseAngle * 0.4, pose.tailTipCurve, quality, scale, -1);

    const traceBody = () => {
      ctx.beginPath();
      ctx.ellipse(-6, -24 + pose.bodyOffsetY, 52, 24, 0, 0, Math.PI * 2);
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -6, -26, 52, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceBody();
    ctx.fill();
    ctx.save();
    traceBody();
    ctx.clip();
    drawTabbyStripe(ctx, -28, -50, -24, -26, -18, -4, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -6, -50, -2, -26, 2, -4, 8, CAT.furStripe);
    drawTabbyStripe(ctx, 16, -50, 18, -26, 20, -4, 7, CAT.furStripe);
    ctx.restore();
    setCharacterStroke(ctx, 'outer', scale);
    traceBody();
    ctx.stroke();

    // Tucked white front paws
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(26, -7, 15, 7, 0, 0, Math.PI * 2);
    ctx.ellipse(42, -6, 14, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCatCollar(ctx, 26, -40, 21, !isBack, 6, quality, scale);
    ctx.restore();

    headLx = f * 30;
    headLy = -66 + safePose.headLiftY;
    neckLx = f * 26;
    neckLy = -40;
    backLx = f * -8;
    backLy = -44;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if ((safePose.posture === 'stand' || safePose.posture === 'stretch') && isSide) {
    // P0: Anatomically plausible cute quadrupedal side standing profile
    const f = view === 'sideLeft' ? -1 : 1;
    ctx.save();
    ctx.scale(f, 1);

    const by = -62 + safePose.bodyOffsetY;
    // Natural tail root emerging from caudal sacrum curve
    drawCatTail(ctx, -47, by - 4, safePose.tailBaseAngle - 0.1, safePose.tailTipCurve, quality, scale, -1);

    // Far hind & front limbs (depth-shaded, realistic elbow/hock bend, staggered stance)
    drawHindlimbQuadruped(ctx, -35, by + 2, 0, {
      thighWidth: 22,
      hockOffsetX: -12,
      hockWidth: 10.5,
      pawShiftX: -3,
      pawWidth: 15.5,
      facingDir: 1,
      isFar: true,
      quality,
      scale,
    });
    drawForelimbQuadruped(ctx, 27, by + 6, 0, {
      topWidth: 17,
      wristWidth: 10.5,
      elbowOffsetX: -4,
      pawShiftX: -2,
      pawWidth: 15.5,
      facingDir: 1,
      isFar: true,
      quality,
      scale,
      hipTilt: safePose.frontRightHip * 0.25,
    });

    // Organic feline torso: broad rounded chest -> slight waist tuck -> raised rounded pelvic rump
    ctx.save();
    ctx.translate(0, by);
    ctx.rotate(safePose.bodyPitch);
    const traceTorso = () => {
      ctx.beginPath();
      ctx.moveTo(-49, -6);
      // Caudal rump up into gentle arched dorsal spine
      ctx.bezierCurveTo(-48, -24, -22, -26, 2, -24);
      // Withers / shoulder hump -> neck root
      ctx.bezierCurveTo(24, -23, 46, -24, 49, -4);
      // Full rounded front chest -> tucked feline belly/flank
      ctx.bezierCurveTo(50, 14, 34, 21, 10, 18);
      ctx.bezierCurveTo(-14, 15, -34, 20, -45, 10);
      ctx.quadraticCurveTo(-51, 3, -49, -6);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -4, 54, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceTorso();
    ctx.fill();

    ctx.save();
    traceTorso();
    ctx.clip();
    // White chest bib & soft lower belly contour
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(20, 17, 30, 12, -0.16, 0, Math.PI * 2);
    ctx.fill();
    // Wrapping dorsal tabby stripes
    drawTabbyStripe(ctx, -31, -26, -25, -5, -18, 12, 7.2, CAT.furStripe);
    drawTabbyStripe(ctx, -10, -26, -4, -3, 1, 13, 7.8, CAT.furStripe);
    drawTabbyStripe(ctx, 12, -26, 15, -5, 19, 10, 7.2, CAT.furStripe);
    drawRimHighlightArc(ctx, quality, -4, -10, 44, 14, 0.3);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceTorso();
    ctx.stroke();
    ctx.restore();

    // Near hindlimb (thigh, knee, angled hock, flat rear paw)
    drawHindlimbQuadruped(ctx, -27, by + 1, 0, {
      thighWidth: 26,
      hockOffsetX: -11,
      hockWidth: 11.5,
      pawShiftX: -3,
      pawWidth: 17,
      facingDir: 1,
      isFar: false,
      quality,
      scale,
      openTopStroke: true,
    });
    // Near forelimb (tapered shoulder -> elbow -> forearm -> white paw)
    drawForelimbQuadruped(ctx, 33, by + 5, 0, {
      topWidth: 19,
      wristWidth: 11.5,
      elbowOffsetX: -3,
      pawShiftX: 4,
      pawWidth: 17,
      facingDir: 1,
      isFar: false,
      quality,
      scale,
      hipTilt: safePose.frontLeftHip * 0.25,
      openTopStroke: true,
    });

    // Side-slanted collar wrapping neck curve
    drawCatCollar(ctx, 39, by - 14, 21, !isBack && !isRear34, 11, quality, scale, 4, 0.22);
    ctx.restore();

    headLx = f * (46 + safePose.headExtendX);
    headLy = by - 46 + safePose.headLiftY;
    neckLx = f * 39;
    neckLy = by - 14;
    backLx = 0;
    backLy = by - 22;
    tailBaseLx = f * -47;
    tailBaseLy = by - 4;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if (safePose.posture === 'stand') {
    // P0: Anatomically plausible stylized quadrupedal standing views across front, 3/4 front, 3/4 rear, and back
    const by = -62 + safePose.bodyOffsetY;
    const isRearLike = isBack || isRear34;

    if (isFront) {
      // Tail rises gently behind left pelvic hip
      drawCatTail(ctx, -25, by - 2, safePose.tailBaseAngle * 0.65 - 0.15, safePose.tailTipCurve, quality, scale, -1);

      // Far hind thighs & paws peeking slightly wider & higher for real foreshortened quadrupedal depth!
      drawHindlimbQuadruped(ctx, -29, by + 4, -4, {
        thighWidth: 22,
        hockWidth: 10.5,
        pawShiftX: -3,
        pawWidth: 15,
        isFar: true,
        rearViewMode: true,
        quality,
        scale,
      });
      drawHindlimbQuadruped(ctx, 29, by + 4, -4, {
        thighWidth: 22,
        hockWidth: 10.5,
        pawShiftX: 3,
        pawWidth: 15,
        isFar: true,
        rearViewMode: true,
        quality,
        scale,
      });

      // Soft wider rear-body depth behind the chest so cat reads as 4-legged (not humanoid torso)
      ctx.fillStyle = CAT.furShadow;
      setCharacterStroke(ctx, 'outer', scale);
      ctx.beginPath();
      ctx.ellipse(0, by - 5, 36, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Foreground deep feline chest & shoulders
      const traceChest = () => {
        ctx.beginPath();
        ctx.moveTo(-29, by + 13);
        ctx.bezierCurveTo(-36, by - 8, -26, by - 27, 0, by - 28);
        ctx.bezierCurveTo(26, by - 27, 36, by - 8, 29, by + 13);
        ctx.quadraticCurveTo(0, by + 23, -29, by + 13);
        ctx.closePath();
      };
      ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, by - 4, 38, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
      traceChest();
      ctx.fill();
      ctx.save();
      traceChest();
      ctx.clip();
      ctx.fillStyle = CAT.furLight;
      ctx.beginPath();
      ctx.ellipse(0, by + 1, 17, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      drawTabbyStripe(ctx, -36, by - 12, -20, by - 8, -12, by - 10, 6, CAT.furStripe);
      drawTabbyStripe(ctx, 36, by - 12, 20, by - 8, 12, by - 10, 6, CAT.furStripe);
      drawTabbyStripe(ctx, -36, by + 3, -20, by + 6, -13, by + 5, 5.5, CAT.furStripe);
      drawTabbyStripe(ctx, 36, by + 3, 20, by + 6, 13, by + 5, 5.5, CAT.furStripe);
      drawRimHighlightArc(ctx, quality, -4, by - 8, 28, 16, 0.28);
      ctx.restore();
      setCharacterStroke(ctx, 'outer', scale);
      traceChest();
      ctx.stroke();

      // Foreground tapered shoulder-to-paw forelimbs
      drawForelimbQuadruped(ctx, -17, by + 4, 0, {
        topWidth: 19,
        wristWidth: 11.5,
        elbowOffsetX: 1,
        pawShiftX: -2,
        pawWidth: 17,
        facingDir: -1,
        quality,
        scale,
        openTopStroke: true,
      });
      drawForelimbQuadruped(ctx, 17, by + 4, 0, {
        topWidth: 19,
        wristWidth: 11.5,
        elbowOffsetX: -1,
        pawShiftX: 2,
        pawWidth: 17,
        facingDir: 1,
        quality,
        scale,
        openTopStroke: true,
      });

      drawCatCollar(ctx, 0, by - 27, 23, true, 0, quality, scale, 4.5, 0);
      headLx = 0;
      headLy = by - 64 + safePose.headLiftY;
      neckLx = 0;
      neckLy = by - 27;
      backLx = 0;
      backLy = by - 10;
      tailBaseLx = -25;
      tailBaseLy = by - 2;
    } else if (isFront34) {
      // TRUE diagonal 3/4 quadrupedal body: foreground-right chest extending back-left into hindquarters!
      drawCatTail(ctx, -40, by - 8, safePose.tailBaseAngle * 0.55 - 0.12, safePose.tailTipCurve, quality, scale, -1);

      // Far hindlimb (depth-shaded back-left, tucked slightly higher for ground-plane depth)
      drawHindlimbQuadruped(ctx, -20, by + 2, -5, {
        thighWidth: 21,
        hockOffsetX: -9,
        hockWidth: 10,
        pawShiftX: -2,
        pawWidth: 15,
        facingDir: 1,
        isFar: true,
        quality,
        scale,
      });
      // Far forelimb (slightly forward-right behind chest)
      drawForelimbQuadruped(ctx, 25, by + 6, -3, {
        topWidth: 17,
        wristWidth: 10.5,
        elbowOffsetX: -3,
        pawShiftX: 1,
        pawWidth: 15,
        facingDir: 1,
        isFar: true,
        quality,
        scale,
      });

      // Diagonal 3/4 torso connecting hind rump (-42) to foreground chest (+36)
      const trace3QTorso = () => {
        ctx.beginPath();
        ctx.moveTo(-42, by - 8);
        ctx.bezierCurveTo(-40, by - 25, -16, by - 27, 8, by - 25);
        ctx.bezierCurveTo(28, by - 23, 41, by - 12, 39, by + 5);
        ctx.bezierCurveTo(37, by + 19, 20, by + 23, -2, by + 18);
        ctx.bezierCurveTo(-22, by + 14, -39, by + 16, -42, by - 8);
        ctx.closePath();
      };
      ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, by - 4, 48, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
      trace3QTorso();
      ctx.fill();
      ctx.save();
      trace3QTorso();
      ctx.clip();
      // White chest bib shifted toward foreground-right front
      ctx.fillStyle = CAT.furLight;
      ctx.beginPath();
      ctx.ellipse(23, by + 6, 17, 19, -0.18, 0, Math.PI * 2);
      ctx.fill();
      // Wrapping dorsal tabby stripes
      drawTabbyStripe(ctx, -28, by - 27, -23, by - 6, -18, by + 12, 6.8, CAT.furStripe);
      drawTabbyStripe(ctx, -9, by - 27, -4, by - 5, 1, by + 12, 7.2, CAT.furStripe);
      drawTabbyStripe(ctx, 10, by - 26, 14, by - 10, 17, by - 1, 6.2, CAT.furStripe);
      drawRimHighlightArc(ctx, quality, -4, by - 9, 36, 14, 0.3);
      ctx.restore();
      setCharacterStroke(ctx, 'outer', scale);
      trace3QTorso();
      ctx.stroke();

      // Near hindlimb (organic thigh, knee, angled hock!)
      drawHindlimbQuadruped(ctx, -31, by + 1, 0, {
        thighWidth: 25,
        hockOffsetX: -9,
        hockWidth: 11,
        pawShiftX: -2,
        pawWidth: 16.5,
        facingDir: 1,
        isFar: false,
        quality,
        scale,
        openTopStroke: true,
      });
      // Near forelimb descending smoothly from foreground shoulder
      drawForelimbQuadruped(ctx, 13, by + 6, 0, {
        topWidth: 19,
        wristWidth: 11.5,
        elbowOffsetX: -3,
        pawShiftX: 3,
        pawWidth: 17,
        facingDir: 1,
        isFar: false,
        quality,
        scale,
        openTopStroke: true,
      });

      drawCatCollar(ctx, 20, by - 25, 22, true, 8, quality, scale, 5, 0.12);
      headLx = 22;
      headLy = by - 60 + safePose.headLiftY;
      neckLx = 20;
      neckLy = by - 25;
      backLx = -10;
      backLy = by - 18;
      tailBaseLx = -40;
      tailBaseLy = by - 8;
    } else if (isRear34) {
      // P0: TRUE 3/4 rear quadrupedal body: foreground-left rounded pelvic rump tapering forward-right to shoulders!
      // Far front paw peeking naturally forward-right on the ground plane
      drawForelimbQuadruped(ctx, 30, by + 4, -5, {
        topWidth: 16,
        wristWidth: 10,
        elbowOffsetX: -2,
        pawShiftX: 2,
        pawWidth: 14,
        facingDir: 1,
        isFar: true,
        quality,
        scale,
      });
      // Far hindlimb slightly behind pelvis
      drawHindlimbQuadruped(ctx, 6, by + 3, -3, {
        thighWidth: 22,
        hockOffsetX: -6,
        hockWidth: 10.5,
        pawShiftX: 2,
        pawWidth: 15,
        facingDir: 1,
        isFar: true,
        quality,
        scale,
      });

      // Torso curving smoothly from broad left pelvic rump forward-right toward narrower shoulder/neck
      const traceRear3QTorso = () => {
        ctx.beginPath();
        ctx.moveTo(-40, by + 4);
        ctx.bezierCurveTo(-44, by - 18, -26, by - 28, -2, by - 25);
        ctx.bezierCurveTo(18, by - 23, 35, by - 19, 37, by - 3);
        ctx.bezierCurveTo(38, by + 11, 22, by + 17, 2, by + 16);
        ctx.bezierCurveTo(-18, by + 16, -36, by + 18, -40, by + 4);
        ctx.closePath();
      };
      ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -4, by - 4, 48, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
      traceRear3QTorso();
      ctx.fill();
      ctx.save();
      traceRear3QTorso();
      ctx.clip();
      // Full dorsal tabby stripes wrapping cleanly over back & rump (NO white chest bib!)
      drawTabbyStripe(ctx, -38, by - 12, -12, by - 8, 22, by - 15, 7, CAT.furStripe);
      drawTabbyStripe(ctx, -40, by + 2, -12, by + 6, 26, by - 2, 7.2, CAT.furStripe);
      drawTabbyStripe(ctx, -34, by + 15, -10, by + 17, 20, by + 12, 6, CAT.furStripe);
      drawRimHighlightArc(ctx, quality, -6, by - 9, 36, 15, 0.28);
      ctx.restore();
      setCharacterStroke(ctx, 'outer', scale);
      traceRear3QTorso();
      ctx.stroke();

      // Near foreground hindlimb with rounded thigh & natural hock contour
      drawHindlimbQuadruped(ctx, -20, by + 2, 0, {
        thighWidth: 26,
        hockOffsetX: -8,
        hockWidth: 11.5,
        pawShiftX: -2,
        pawWidth: 17,
        facingDir: 1,
        isFar: false,
        quality,
        scale,
        openTopStroke: true,
      });

      // Integrated caudal tail emerging cleanly from the rump curve (open base avoids seam bar!)
      drawCatTail(ctx, -34, by - 4, safePose.tailBaseAngle * 0.45 - 0.14, safePose.tailTipCurve, quality, scale, -1, true);

      // Curved rear nape collar (strictly NO medallion!)
      drawCatCollar(ctx, 18, by - 24, 21, false, 0, quality, scale, -4, 0.08);
      headLx = 18;
      headLy = by - 58 + safePose.headLiftY;
      neckLx = 18;
      neckLy = by - 24;
      backLx = -8;
      backLy = by - 16;
      tailBaseLx = -34;
      tailBaseLy = by - 4;
    } else {
      // Full BACK (180°) quadrupedal standing: broad pelvic rump tapering forward to shoulders, contoured hindlimbs & integrated caudal tail
      // Far front paw peaks softly past outer flanks for genuine 3D quadrupedal depth
      drawForelimbQuadruped(ctx, -28, by + 3, -5, {
        topWidth: 15,
        wristWidth: 9.5,
        elbowOffsetX: 0,
        pawShiftX: -2,
        pawWidth: 13.5,
        facingDir: -1,
        isFar: true,
        showStripes: false,
        toeCount: 1,
        quality,
        scale,
      });
      drawForelimbQuadruped(ctx, 28, by + 3, -5, {
        topWidth: 15,
        wristWidth: 9.5,
        elbowOffsetX: 0,
        pawShiftX: 2,
        pawWidth: 13.5,
        facingDir: 1,
        isFar: true,
        showStripes: false,
        toeCount: 1,
        quality,
        scale,
      });

      // Contoured rear hindlimbs planted solidly on groundY
      drawHindlimbQuadruped(ctx, -18, by + 4, 0, {
        thighWidth: 25,
        hockOffsetX: 0,
        hockWidth: 11.5,
        pawShiftX: -2,
        pawWidth: 16.5,
        rearViewMode: true,
        quality,
        scale,
      });
      drawHindlimbQuadruped(ctx, 18, by + 4, 0, {
        thighWidth: 25,
        hockOffsetX: 0,
        hockWidth: 11.5,
        pawShiftX: 2,
        pawWidth: 16.5,
        rearViewMode: true,
        quality,
        scale,
      });

      // Broad rounded pelvic rump tapering smoothly upward along dorsal spine toward narrower shoulders
      const traceBackRump = () => {
        ctx.beginPath();
        ctx.moveTo(-34, by + 13);
        ctx.bezierCurveTo(-40, by - 4, -30, by - 28, 0, by - 29);
        ctx.bezierCurveTo(30, by - 28, 40, by - 4, 34, by + 13);
        ctx.quadraticCurveTo(0, by + 24, -34, by + 13);
        ctx.closePath();
      };
      ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, by - 2, 42, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
      traceBackRump();
      ctx.fill();
      ctx.save();
      traceBackRump();
      ctx.clip();
      drawTabbyStripe(ctx, -40, by - 14, 0, by - 19, 40, by - 14, 6.8, CAT.furStripe);
      drawTabbyStripe(ctx, -42, by + 1, 0, by - 4, 42, by + 1, 7.2, CAT.furStripe);
      drawTabbyStripe(ctx, -38, by + 14, 0, by + 10, 38, by + 14, 6.5, CAT.furStripe);
      drawRimHighlightArc(ctx, quality, -4, by - 8, 32, 16, 0.26);
      ctx.restore();
      setCharacterStroke(ctx, 'outer', scale);
      traceBackRump();
      ctx.stroke();

      // Integrated caudal tail emerging cleanly from the center sacrum (open base — no smudged fur patch!)
      drawCatTail(ctx, 2, by + 8, safePose.tailBaseAngle * 0.42, safePose.tailTipCurve, quality, scale, 1, true);

      // Curved rear nape collar (strictly NO medallion!)
      drawCatCollar(ctx, 0, by - 28, 22, false, 0, quality, scale, -4.5, 0);
      headLx = 0;
      headLy = by - 64 + safePose.headLiftY;
      neckLx = 0;
      neckLy = by - 28;
      backLx = 0;
      backLy = by - 6;
      tailBaseLx = 2;
      tailBaseLy = by + 8;
    }

    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if (isFront) {
    // ===== LOCKED APPROVED FRONT SEATED IDENTITY (100% PIXEL-IDENTICAL TO M2 BASELINE!) =====
    const tailDir: 1 | -1 = -1;
    drawCatTail(ctx, tailDir * 24, -18, pose.tailBaseAngle, pose.tailTipCurve, quality, scale, tailDir);

    const traceSitBody = () => {
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.bezierCurveTo(-44, -38, -28, -74, 0, -78);
      ctx.bezierCurveTo(28, -74, 44, -38, 36, -6);
      ctx.quadraticCurveTo(0, 4, -36, -6);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -40, 48, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceSitBody();
    ctx.fill();

    ctx.save();
    traceSitBody();
    ctx.clip();
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(0, -40, 18, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    drawTabbyStripe(ctx, -40, -54, -18, -48, -10, -52, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -42, -34, -16, -28, -12, -32, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -40, -16, -14, -12, -10, -16, 7, CAT.furStripe);
    drawTabbyStripe(ctx, 40, -50, 26, -46, 16, -48, 6.5, CAT.furStripe);
    drawTabbyStripe(ctx, 42, -30, 26, -26, 16, -28, 6.5, CAT.furStripe);
    drawRimHighlightArc(ctx, quality, -6, -42, 34, 32, 0.28);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceSitBody();
    ctx.stroke();

    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(-28, -6, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.ellipse(28, -6, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCatLeg(ctx, -12, -46, 42, 16, pose.frontLeftHip, false, quality, scale);
    drawCatLeg(ctx, 12, -46, 42, 16, pose.frontRightHip, false, quality, scale);

    drawCatCollar(ctx, 0, -76 + pose.bodyOffsetY * 0.5, 25, true, 0, quality, scale);

    headLx = 0;
    headLy = -114 + safePose.bodyOffsetY + safePose.headLiftY;
    neckLx = 0;
    neckLy = -76;
    backLx = -12;
    backLy = -50;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if (isSide) {
    // P0: Coherent SIDE-FACING SEATED silhouette (no longer a front-facing torso with a sideways head!)
    const f = facing;
    ctx.save();
    ctx.scale(f, 1);

    // Tail emerging cleanly behind the seated rump
    drawCatTail(ctx, -35, -14, pose.tailBaseAngle - 0.1, pose.tailTipCurve, quality, scale, -1);

    // Seated side-profile torso: generous curved spine -> rounded haunch on left -> soft puffed white chest on right
    const traceSideSit = () => {
      ctx.beginPath();
      ctx.moveTo(-34, -8);
      // Graceful curved feline back from rump up to nape
      ctx.bezierCurveTo(-40, -34, -22, -62, 0, -77);
      // Neck front down to proud rounded white chest & upright belly
      ctx.bezierCurveTo(20, -75, 31, -56, 26, -34);
      ctx.quadraticCurveTo(24, -18, 12, -8);
      ctx.quadraticCurveTo(-12, -2, -34, -8);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -4, -42, 46, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceSideSit();
    ctx.fill();

    ctx.save();
    traceSideSit();
    ctx.clip();
    // Soft side-oriented white chest curve along front edge
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(24, -46, 15, 25, -0.14, 0, Math.PI * 2);
    ctx.fill();
    // Tabby side stripes curving across the flank
    drawTabbyStripe(ctx, -34, -56, -12, -52, 4, -50, 7.2, CAT.furStripe);
    drawTabbyStripe(ctx, -40, -38, -14, -34, 6, -32, 7.6, CAT.furStripe);
    drawTabbyStripe(ctx, -38, -20, -16, -18, 0, -16, 6.8, CAT.furStripe);
    drawRimHighlightArc(ctx, quality, -10, -48, 28, 28, 0.28);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceSideSit();
    ctx.stroke();

    // Sculpted folded seated hindquarter (natural thigh curve + tucked knee + horizontal rear paw)
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -14, -22, 24, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.bezierCurveTo(-36, -24, -22, -40, -6, -36);
    ctx.bezierCurveTo(6, -32, 10, -18, 4, -8);
    ctx.quadraticCurveTo(-14, -2, -30, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Flat tucked rear white paw resting forward under the haunch
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(-2, -5.5, 13.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Perspective-layered seated forelimbs: far slightly ahead & depth-shaded, near descending from shoulder
    drawForelimbQuadruped(ctx, 22, -42, 0, {
      topWidth: 15,
      wristWidth: 10,
      elbowOffsetX: -2,
      pawShiftX: 4,
      pawWidth: 15,
      facingDir: 1,
      isFar: true,
      quality,
      scale,
      hipTilt: pose.frontRightHip * 0.25,
      toeCount: 1,
    });
    drawForelimbQuadruped(ctx, 13, -44, 0, {
      topWidth: 18,
      wristWidth: 11,
      elbowOffsetX: -3,
      pawShiftX: 4,
      pawWidth: 16.5,
      facingDir: 1,
      isFar: false,
      quality,
      scale,
      hipTilt: pose.frontLeftHip * 0.25,
      toeCount: 2,
      openTopStroke: true,
    });

    // Side-slanted collar curving from nape to throat with medallion hanging at throat edge
    drawCatCollar(ctx, 9, -75 + pose.bodyOffsetY * 0.5, 22, true, 12, quality, scale, 4, 0.2);
    ctx.restore();

    headLx = f * 12;
    headLy = -112 + safePose.bodyOffsetY + safePose.headLiftY;
    neckLx = f * 9;
    neckLy = -75;
    backLx = f * -18;
    backLy = -48;
    tailBaseLx = f * -35;
    tailBaseLy = -14;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if (isRear34) {
    // P0: Refined REAR THREE-QUARTER SEATED silhouette (bridges side & full back cleanly, NO artificial circle hip!)
    // Subtle peeking far front paw tip resting slightly back on ground plane
    ctx.fillStyle = '#DDE3EC';
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.ellipse(24, -6, 10.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Organic asymmetric 3/4 rear torso: full near-left haunch curving up to angled shoulder/neck
    const traceRear3QSit = () => {
      ctx.beginPath();
      ctx.moveTo(-36, -7);
      ctx.bezierCurveTo(-46, -34, -30, -68, -2, -77);
      ctx.bezierCurveTo(22, -78, 36, -54, 30, -24);
      ctx.quadraticCurveTo(27, -10, 14, -6);
      ctx.quadraticCurveTo(-12, 0, -36, -7);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -6, -42, 48, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceRear3QSit();
    ctx.fill();

    ctx.save();
    traceRear3QSit();
    ctx.clip();
    // Full dorsal tabby stripes wrapping cleanly across the back toward the far side
    drawTabbyStripe(ctx, -40, -56, -10, -51, 30, -58, 7.2, CAT.furStripe);
    drawTabbyStripe(ctx, -45, -37, -12, -32, 34, -40, 7.6, CAT.furStripe);
    drawTabbyStripe(ctx, -44, -19, -12, -15, 32, -23, 7, CAT.furStripe);
    // Subtle organic thigh crease shading (integrated smoothly — NOT a pasted circle!)
    ctx.fillStyle = CAT.furShadow;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.ellipse(-18, -21, 20, 19, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawRimHighlightArc(ctx, quality, -8, -46, 30, 28, 0.26);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceRear3QSit();
    ctx.stroke();

    // Subtle integrated haunch fold line suggesting tucked hindlimb naturally
    setCharacterStroke(ctx, 'inner', scale);
    ctx.beginPath();
    ctx.moveTo(-28, -9);
    ctx.bezierCurveTo(-24, -27, -8, -36, 4, -28);
    ctx.quadraticCurveTo(10, -21, 6, -12);
    ctx.stroke();

    // Grounded tucked rear white paw under near haunch
    ctx.fillStyle = CAT.furLight;
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.ellipse(-10, -5.5, 13.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Natural caudal tail root emerging smoothly from the lower-left rump base (open base — no smudged patch!)
    drawCatTail(ctx, -29, -12, pose.tailBaseAngle - 0.14, pose.tailTipCurve, quality, scale, -1, true);

    // Curved rear nape collar (strictly NO medallion!)
    drawCatCollar(ctx, 2, -75 + pose.bodyOffsetY * 0.5, 24, false, 0, quality, scale, -3.5, 0.06);

    headLx = 3;
    headLy = -113 + safePose.bodyOffsetY + safePose.headLiftY;
    neckLx = 2;
    neckLy = -75;
    backLx = -10;
    backLy = -48;
    tailBaseLx = -29;
    tailBaseLy = -12;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else if (isBack) {
    // Refined FULL BACK (180°) seated silhouette: sculpted haunches, outer tucked hind paws & integrated caudal tail root
    // Subtle outer hind paw hints peeking slightly at base of hips
    ctx.fillStyle = CAT.furLight;
    setCharacterStroke(ctx, 'outer', scale);
    ctx.beginPath();
    ctx.ellipse(-30, -6.5, 10.5, 5.2, -0.15, 0, Math.PI * 2);
    ctx.ellipse(30, -6.5, 10.5, 5.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Broad seated hindquarter curving smoothly upward along dorsal spine into narrower shoulders
    const traceBackSit = () => {
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.bezierCurveTo(-48, -32, -32, -60, -20, -76);
      ctx.quadraticCurveTo(0, -80, 20, -76);
      ctx.bezierCurveTo(32, -60, 48, -32, 36, -6);
      ctx.quadraticCurveTo(0, 4, -36, -6);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -40, 50, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceBackSit();
    ctx.fill();

    ctx.save();
    traceBackSit();
    ctx.clip();
    // Wrapping dorsal tabby stripes curving naturally with 3D spine contour
    drawTabbyStripe(ctx, -40, -56, 0, -60, 40, -56, 7.2, CAT.furStripe);
    drawTabbyStripe(ctx, -46, -36, 0, -41, 46, -36, 7.6, CAT.furStripe);
    drawTabbyStripe(ctx, -42, -16, 0, -21, 42, -16, 7, CAT.furStripe);
    // Soft lateral hip shading defining seated haunches without harsh circles
    ctx.fillStyle = CAT.furShadow;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.ellipse(-26, -18, 16, 18, 0.2, 0, Math.PI * 2);
    ctx.ellipse(26, -18, 16, 18, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    drawRimHighlightArc(ctx, quality, -6, -44, 34, 30, 0.26);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceBackSit();
    ctx.stroke();

    // Subtle integrated hip contour arcs framing the seated hindquarters
    setCharacterStroke(ctx, 'inner', scale);
    ctx.beginPath();
    ctx.moveTo(-31, -8);
    ctx.quadraticCurveTo(-30, -24, -18, -30);
    ctx.moveTo(31, -8);
    ctx.quadraticCurveTo(30, -24, 18, -30);
    ctx.stroke();

    // Integrated caudal tail root emerging seamlessly from lower sacrum (open base — no smudged patch!)
    drawCatTail(ctx, 2, -10, pose.tailBaseAngle * 0.45, pose.tailTipCurve, quality, scale, 1, true);

    // Curved rear nape collar (strictly NO medallion!)
    drawCatCollar(ctx, 0, -76 + pose.bodyOffsetY * 0.5, 24, false, 0, quality, scale, -4.5, 0);

    headLx = 0;
    headLy = -114 + safePose.bodyOffsetY + safePose.headLiftY;
    neckLx = 0;
    neckLy = -76;
    backLx = 0;
    backLy = -50;
    tailBaseLx = 2;
    tailBaseLy = -10;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  } else {
    // Refined FRONT THREE-QUARTER seated silhouette bridging front and side cleanly while keeping approved identity
    drawCatTail(ctx, -26, -16, pose.tailBaseAngle, pose.tailTipCurve, quality, scale, -1);

    const traceFront3QSit = () => {
      ctx.beginPath();
      ctx.moveTo(-37, -6);
      // Fuller near left haunch sweeping up to slightly angled shoulder
      ctx.bezierCurveTo(-45, -36, -26, -73, 4, -78);
      // Slightly foreshortened far right chest edge
      ctx.bezierCurveTo(28, -75, 41, -40, 33, -6);
      ctx.quadraticCurveTo(0, 4, -37, -6);
      ctx.closePath();
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', -2, -40, 48, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceFront3QSit();
    ctx.fill();

    ctx.save();
    traceFront3QSit();
    ctx.clip();
    // White chest bib shifted softly right matching 3/4 chest orientation
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(12, -41, 18, 29, -0.06, 0, Math.PI * 2);
    ctx.fill();
    drawTabbyStripe(ctx, -42, -54, -18, -48, -6, -51, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -44, -34, -18, -28, -6, -32, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -40, -16, -15, -12, -5, -15, 7, CAT.furStripe);
    drawTabbyStripe(ctx, 40, -50, 29, -47, 22, -49, 5.8, CAT.furStripe);
    drawTabbyStripe(ctx, 38, -30, 28, -27, 22, -29, 5.6, CAT.furStripe);
    drawRimHighlightArc(ctx, quality, -8, -42, 34, 30, 0.28);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceFront3QSit();
    ctx.stroke();

    // Tucked near hind paw (prominent left) & recessed far hind edge (smaller right)
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(-28, -6, 12.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DDE3EC';
    ctx.beginPath();
    ctx.ellipse(27, -7, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Perspective-layered seated forelimbs: far slightly narrower & recessed, near full & grounded
    drawForelimbQuadruped(ctx, 18, -45, -1, {
      topWidth: 16,
      wristWidth: 10.5,
      elbowOffsetX: -1,
      pawShiftX: 2,
      pawWidth: 15,
      facingDir: 1,
      isFar: true,
      quality,
      scale,
      hipTilt: pose.frontRightHip * 0.2,
    });
    drawForelimbQuadruped(ctx, -4, -46, 0, {
      topWidth: 18,
      wristWidth: 11.5,
      elbowOffsetX: -1,
      pawShiftX: 2,
      pawWidth: 16.5,
      facingDir: 1,
      isFar: false,
      quality,
      scale,
      hipTilt: pose.frontLeftHip * 0.2,
      openTopStroke: true,
    });

    // Curved front 3/4 collar with gold medallion shifted gently right
    drawCatCollar(ctx, 3, -76 + pose.bodyOffsetY * 0.5, 24, true, 9, quality, scale, 4, 0.06);

    headLx = 3;
    headLy = -114 + safePose.bodyOffsetY + safePose.headLiftY;
    neckLx = 3;
    neckLy = -76;
    backLx = -14;
    backLy = -50;
    tailBaseLx = -26;
    tailBaseLy = -16;
    drawCatHead(ctx, headLx, headLy, view, safePose, quality, scale);
  }

  ctx.restore();

  const a = (lx: number, ly: number) => transformAnchor(params.x, params.groundY, scale, mirrorSign, lx, ly);
  return {
    head: a(headLx, headLy),
    mouth: a(headLx + (isSide ? facing * 34 : 0), headLy + 17),
    nose: a(headLx + (isSide ? facing * 44 : 0), headLy + 9),
    earLeft: a(headLx - 24, headLy - 46),
    earRight: a(headLx + 24, headLy - 46),
    neck: a(neckLx, neckLy),
    chest: a(neckLx + (isSide ? facing * 10 : 0), neckLy + 22),
    back: a(backLx, backLy),
    abdomen: a(backLx, backLy + 22),
    frontPawLeft: a(isSide ? facing * 38 : -12, -4),
    frontPawRight: a(isSide ? facing * 30 : 12, -4),
    rearPawLeft: a(isSide ? facing * -26 : -28, -4),
    rearPawRight: a(isSide ? facing * -34 : 28, -4),
    tailBase: a(tailBaseLx, tailBaseLy),
    tailTip: a(tailBaseLx - 38, tailBaseLy - 56),
  };
}

/** Draws a zoomed head portrait for the Studio expression sheet. */
export function drawCatHeadPortrait(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  expression: string,
  quality: CharacterQuality = 'cinematic'
): void {
  const pose = evaluateAnimalActing('feline', 'idle', expression, 0.25);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawCatCollar(ctx, 0, 38, 22, true, 5, quality, scale);
  drawCatHead(ctx, 0, 0, 'frontThreeQuarter', pose, quality, scale);
  ctx.restore();
}

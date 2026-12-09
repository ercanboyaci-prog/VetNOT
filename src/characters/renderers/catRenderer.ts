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

export interface CatRenderParams {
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
  const rx = isSide ? 42 : 48;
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
    drawTabbyStripe(ctx, -14, -42, -8, -16, -4, 6, 8, CAT.furStripe);
    drawTabbyStripe(ctx, 6, -40, 12, -16, 16, 4, 7, CAT.furStripe);
    drawTabbyStripe(ctx, -44, 6, -22, 14, -6, 16, 6, CAT.furStripe, 0.8);
    // Tiny glimpse of white cheek edge on the far side
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(42, 22, 12, 14, 0, 0, Math.PI * 2);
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
    const shiftX = isFront34 ? 11 : 0;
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

  // Facial features (omitted for pure back view)
  if (!isBack && !isRear34) {
    const shiftX = isFront34 ? 11 : isSide ? 24 : 0;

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
      const leftRx = isFront34 ? 12.8 : 12.2;
      const rightRx = isFront34 ? 10.8 : 12.2;
      const leftCx = shiftX - (isFront34 ? 19 : 18);
      const rightCx = shiftX + (isFront34 ? 15 : 18);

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
      drawWhiskerSet(shiftX + 20, 14, 1, isFront34 ? 0.78 : 1.0);
    }
  } else if (isRear34) {
    // Subtle whiskers peeking from far cheek
    ctx.strokeStyle = CAT.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(42, 14);
    ctx.lineTo(56, 12);
    ctx.moveTo(42, 19);
    ctx.lineTo(55, 21);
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
  dir: 1 | -1 = -1
) {
  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(dir, 1);
  ctx.rotate(angle);

  const traceTail = () => {
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(28, 8, 52, -16, 46 + tipCurve * 14, -56);
    ctx.bezierCurveTo(44 + tipCurve * 14, -74, 24 + tipCurve * 10, -76, 22 + tipCurve * 8, -56);
    ctx.bezierCurveTo(26, -26, 14, -8, -4, -7);
    ctx.closePath();
  };

  ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 24, -30, 46, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
  traceTail();
  ctx.fill();

  ctx.save();
  traceTail();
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
  traceTail();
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
  scale: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Turquoise collar (#0F766E)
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
  ctx.roundRect(-rx, -6, rx * 2, 12, 6);
  ctx.fill();
  ctx.stroke();

  if (showMedallion) {
    // Gold circular paw medallion (#FBBF24)
    const mx = medallionOffsetX;
    const my = 12;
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
  const pose =
    params.poseOverride ??
    evaluateAnimalActing('feline', params.animation ?? 'sit', params.expression ?? 'curiosity', t, {
      lookX: params.lookX,
      lookY: params.lookY,
    });

  const isSide = view === 'sideLeft' || view === 'sideRight';
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isBack = view === 'back';
  const isRear34 = view === 'rearThreeQuarter';
  const isFront = view === 'front';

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
    (pose.posture === 'stand' || pose.posture === 'lie' ? 68 : 48) * scale,
    11 * scale,
    quality
  );

  ctx.translate(params.x, params.groundY);
  ctx.scale(scale, scale);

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
    headLy = -66 + pose.headLiftY;
    neckLx = f * 26;
    neckLy = -40;
    backLx = f * -8;
    backLy = -44;
    drawCatHead(ctx, headLx, headLy, view, pose, quality, scale);
  } else if (pose.posture === 'stand' || pose.posture === 'stretch') {
    // True natural quadruped walking / running / sniffing / drinking / stretching!
    const f = view === 'sideLeft' ? -1 : 1;
    ctx.save();
    ctx.scale(f, 1);

    const by = -62 + pose.bodyOffsetY;
    drawCatTail(ctx, -46, by - 4, pose.tailBaseAngle, pose.tailTipCurve, quality, scale, -1);

    // Far legs
    drawCatLeg(ctx, -34, by + 12, 48, 17, pose.rearRightHip, true, quality, scale);
    drawCatLeg(ctx, 30, by + 12, 48, 16, pose.frontRightHip, true, quality, scale);

    // Horizontal Bézier tabby torso
    ctx.save();
    ctx.translate(0, by);
    ctx.rotate(pose.bodyPitch);
    const traceTorso = () => {
      ctx.beginPath();
      ctx.roundRect(-52, -26, 102, 48, 24);
    };
    ctx.fillStyle = createMaterialFill(ctx, quality, 'fur', 0, -4, 54, CAT.furPrimary, CAT.furShadow, CAT.furHighlight);
    traceTorso();
    ctx.fill();

    ctx.save();
    traceTorso();
    ctx.clip();
    // White chest & belly
    ctx.fillStyle = CAT.furLight;
    ctx.beginPath();
    ctx.ellipse(14, 20, 36, 14, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Tabby back stripes
    drawTabbyStripe(ctx, -28, -28, -24, -6, -18, 10, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -8, -28, -4, -4, 0, 12, 8, CAT.furStripe);
    drawTabbyStripe(ctx, 12, -28, 14, -6, 18, 10, 7.5, CAT.furStripe);
    drawRimHighlightArc(ctx, quality, -4, -8, 46, 16, 0.32);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceTorso();
    ctx.stroke();
    ctx.restore();

    // Near legs
    drawCatLeg(ctx, -26, by + 12, 48, 18, pose.rearLeftHip, false, quality, scale);
    drawCatLeg(ctx, 38, by + 12, 48, 17, pose.frontLeftHip, false, quality, scale);

    // Collar at neck
    drawCatCollar(ctx, 40, by - 14, 21, !isBack && !isRear34, 8, quality, scale);
    ctx.restore();

    headLx = f * (46 + pose.headExtendX);
    headLy = by - 46 + pose.headLiftY;
    neckLx = f * 40;
    neckLy = by - 14;
    backLx = 0;
    backLy = by - 22;
    tailBaseLx = f * -46;
    tailBaseLy = by - 4;
    drawCatHead(ctx, headLx, headLy, view, pose, quality, scale);
  } else {
    // Signature seated pose matching the cat reference sheet turnaround!
    const tailDir: 1 | -1 = isFront || view === 'frontThreeQuarter' || isRear34 ? -1 : facing === 1 ? -1 : 1;
    if (!isBack) {
      drawCatTail(ctx, tailDir * 24, -18, pose.tailBaseAngle, pose.tailTipCurve, quality, scale, tailDir);
    }

    // Seated torso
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
    if (!isBack && !isRear34) {
      // Soft white chest bib
      ctx.fillStyle = CAT.furLight;
      ctx.beginPath();
      ctx.ellipse(isFront ? 0 : facing * 10, -40, 18, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tabby side/back stripes
    drawTabbyStripe(ctx, -40, -54, -18, -48, isBack ? 40 : -10, -52, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -42, -34, -16, -28, isBack ? 42 : -12, -32, 7.5, CAT.furStripe);
    drawTabbyStripe(ctx, -40, -16, -14, -12, isBack ? 40 : -10, -16, 7, CAT.furStripe);
    if (!isBack) {
      drawTabbyStripe(ctx, 40, -50, 26, -46, 16, -48, 6.5, CAT.furStripe);
      drawTabbyStripe(ctx, 42, -30, 26, -26, 16, -28, 6.5, CAT.furStripe);
    }
    drawRimHighlightArc(ctx, quality, -6, -42, 34, 32, 0.28);
    ctx.restore();

    setCharacterStroke(ctx, 'outer', scale);
    traceSitBody();
    ctx.stroke();

    // Folded hind paw edges for front/3/4/side
    if (!isBack) {
      ctx.fillStyle = CAT.furLight;
      ctx.beginPath();
      ctx.ellipse(-28, -6, 12, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(28, -6, 12, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Front seated legs (left supports pawReach wave!)
      const pawShift = isFront ? 0 : facing * 6;
      drawCatLeg(ctx, -12 + pawShift, -46, 42, 16, pose.frontLeftHip, false, quality, scale);
      drawCatLeg(ctx, 12 + pawShift, -46, 42, 16, pose.frontRightHip, false, quality, scale);
    } else {
      // Back view: curled tail overlaps lower back just like reference sheet!
      drawCatTail(ctx, 2, -10, pose.tailBaseAngle * 0.5, pose.tailTipCurve, quality, scale, 1);
    }

    // Collar + gold paw medallion
    drawCatCollar(
      ctx,
      0,
      -76 + pose.bodyOffsetY * 0.5,
      25,
      !isBack && !isRear34,
      isFront ? 0 : facing * 7,
      quality,
      scale
    );

    headLx = isSide ? facing * 4 : 0;
    headLy = -114 + pose.bodyOffsetY + pose.headLiftY;
    neckLx = 0;
    neckLy = -76;
    backLx = -12;
    backLy = -50;
    drawCatHead(ctx, headLx, headLy, view, pose, quality, scale);
  }

  ctx.restore();

  const a = (lx: number, ly: number) => transformAnchor(params.x, params.groundY, scale, 1, lx, ly);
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

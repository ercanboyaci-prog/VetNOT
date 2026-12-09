/**
 * Vet Not V3.6.2 — Organic Limb, Sleeve, Sneaker & 9-Pose Stylized Hand Renderer
 *
 * Replaces uniform fixed-width stick limbs and circle hands with smooth tapered
 * Bézier envelopes, joint-angle-aware inner bend creases, clothing cuffs/folds,
 * warped contour stripes, sculpted sneakers, and 9 anatomical cartoon hand poses.
 */

import {
  applyContourStyle,
  clamp,
  fillClippedRimLight,
  fillVolumetricGradient,
  lerpPt,
  normVec,
  rightNormal,
  traceSmoothClosedContour,
  type Pt,
} from './characterGeometryEngine';

export type HumanHandPose =
  | 'relaxed'
  | 'openPalm'
  | 'pointing'
  | 'gripping'
  | 'doorHandleGrip'
  | 'petting'
  | 'holdingClipboard'
  | 'holdingStethoscope'
  | 'supportingAnimal';

export interface LimbProfile {
  rootLeft: number;
  rootRight: number;
  upperBellyLeft: number;
  upperBellyRight: number;
  midLeft: number;
  midRight: number;
  lowerBellyLeft: number;
  lowerBellyRight: number;
  endLeft: number;
  endRight: number;
}

export interface OrganicLimbStyle {
  highlight: string;
  base: string;
  shadow: string;
  contourTier?: 'outer' | 'mid';
  /** Optional horizontal stripes that bend smoothly along the limb spine (e.g. female owner sweater). */
  stripes?: {
    color: string;
    fractions: readonly number[];
    bandWidth: number;
  };
  /** Optional rolled or ribbed cuff near end joint. */
  cuff?: {
    color: string;
    shadow: string;
    height: number;
    flare: number;
  };
  /** Optional cargo thigh pocket on outer upper segment. */
  cargoPocket?: {
    side: 'left' | 'right';
    color: string;
    shadow: string;
  };
  /** Optional subtle inner skin crease or fabric bend fold at elbow/knee. */
  drawJointCrease?: boolean;
  /** Optional paw logo badge on outer upper sleeve (female vet coat). */
  pawBadgeColor?: string;
  /** Optional rolled-up bare forearm skin section starting at fraction of lower limb [0..1]. */
  forearmSkin?: {
    startFrac: number;
    highlight: string;
    base: string;
    shadow: string;
  };
  /** Optional smartwatch near wrist (male owner left wrist). */
  watch?: {
    bandColor: string;
    screenColor: string;
  };
}

/**
 * Compute continuous tapered two-segment limb outline points with joint-angle-aware
 * inner crease compression and outer joint cap smoothness.
 */
export function buildTaperedLimbOutline(
  root: Pt,
  mid: Pt,
  end: Pt,
  profile: LimbProfile
): {
  pts: Pt[];
  bendAngle: number;
  creaseStart: Pt;
  creaseEnd: Pt;
} {
  const uVec = normVec(mid.x - root.x, mid.y - root.y);
  const lVec = normVec(end.x - mid.x, end.y - mid.y);
  const uNrm = rightNormal(uVec.x, uVec.y);
  const lNrm = rightNormal(lVec.x, lVec.y);

  // Average miter normal at elbow/knee
  const avgTan = normVec(uVec.x + lVec.x, uVec.y + lVec.y);
  const mNrm = rightNormal(avgTan.x, avgTan.y);

  // Signed bend angle via 2D cross product
  const cross = uVec.x * lVec.y - uVec.y * lVec.x;
  const dot = clamp(uVec.x * lVec.x + uVec.y * lVec.y, -1, 1);
  const bendAngle = Math.atan2(cross, dot);
  const bendMag = clamp(Math.abs(bendAngle) / 1.8, 0, 1);

  // Compress inner side subtly and round outer side when joint bends
  const leftIsInner = bendAngle < 0;
  const midL = profile.midLeft * (leftIsInner ? 1 - bendMag * 0.24 : 1 + bendMag * 0.14);
  const midR = profile.midRight * (!leftIsInner ? 1 - bendMag * 0.24 : 1 + bendMag * 0.14);

  const u35 = lerpPt(root, mid, 0.36);
  const u74 = lerpPt(root, mid, 0.74);
  const l28 = lerpPt(mid, end, 0.28);
  const l68 = lerpPt(mid, end, 0.68);

  const capTop: Pt = {
    x: root.x - uVec.x * Math.max(profile.rootLeft, profile.rootRight) * 0.52,
    y: root.y - uVec.y * Math.max(profile.rootLeft, profile.rootRight) * 0.52,
  };
  const capBot: Pt = {
    x: end.x + lVec.x * Math.max(profile.endLeft, profile.endRight) * 0.28,
    y: end.y + lVec.y * Math.max(profile.endLeft, profile.endRight) * 0.28,
  };

  const leftPts: Pt[] = [
    { x: root.x - uNrm.x * profile.rootLeft, y: root.y - uNrm.y * profile.rootLeft },
    { x: u35.x - uNrm.x * profile.upperBellyLeft, y: u35.y - uNrm.y * profile.upperBellyLeft },
    {
      x: u74.x - uNrm.x * ((profile.upperBellyLeft + midL) * 0.5),
      y: u74.y - uNrm.y * ((profile.upperBellyLeft + midL) * 0.5),
    },
    { x: mid.x - mNrm.x * midL, y: mid.y - mNrm.y * midL },
    { x: l28.x - lNrm.x * profile.lowerBellyLeft, y: l28.y - lNrm.y * profile.lowerBellyLeft },
    {
      x: l68.x - lNrm.x * ((profile.lowerBellyLeft * 0.58 + profile.endLeft * 0.42)),
      y: l68.y - lNrm.y * ((profile.lowerBellyLeft * 0.58 + profile.endLeft * 0.42)),
    },
    { x: end.x - lNrm.x * profile.endLeft, y: end.y - lNrm.y * profile.endLeft },
  ];

  const rightPts: Pt[] = [
    { x: root.x + uNrm.x * profile.rootRight, y: root.y + uNrm.y * profile.rootRight },
    { x: u35.x + uNrm.x * profile.upperBellyRight, y: u35.y + uNrm.y * profile.upperBellyRight },
    {
      x: u74.x + uNrm.x * ((profile.upperBellyRight + midR) * 0.5),
      y: u74.y + uNrm.y * ((profile.upperBellyRight + midR) * 0.5),
    },
    { x: mid.x + mNrm.x * midR, y: mid.y + mNrm.y * midR },
    { x: l28.x + lNrm.x * profile.lowerBellyRight, y: l28.y + lNrm.y * profile.lowerBellyRight },
    {
      x: l68.x + lNrm.x * ((profile.lowerBellyRight * 0.58 + profile.endRight * 0.42)),
      y: l68.y + lNrm.y * ((profile.lowerBellyRight * 0.58 + profile.endRight * 0.42)),
    },
    { x: end.x + lNrm.x * profile.endRight, y: end.y + lNrm.y * profile.endRight },
  ];

  const innerSign = leftIsInner ? -1 : 1;
  const innerWidth = leftIsInner ? midL : midR;
  const creaseStart: Pt = {
    x: mid.x + mNrm.x * innerSign * innerWidth * 0.86,
    y: mid.y + mNrm.y * innerSign * innerWidth * 0.86,
  };
  const creaseEnd: Pt = {
    x: mid.x + mNrm.x * innerSign * innerWidth * (0.05 - bendMag * 0.18),
    y: mid.y + mNrm.y * innerSign * innerWidth * (0.05 - bendMag * 0.18),
  };

  return {
    pts: [capTop, ...leftPts, capBot, ...rightPts.reverse()],
    bendAngle,
    creaseStart,
    creaseEnd,
  };
}

/**
 * Draw a complete sculpted 2-segment organic limb with volumetric shading, rim light,
 * optional bent stripes, cuffs, paw badge, cargo pocket, rolled forearm skin, and watch.
 */
export function drawTaperedLimbEnvelope(
  ctx: CanvasRenderingContext2D,
  root: Pt,
  mid: Pt,
  end: Pt,
  profile: LimbProfile,
  style: OrganicLimbStyle
): void {
  const { pts, bendAngle, creaseStart, creaseEnd } = buildTaperedLimbOutline(
    root,
    mid,
    end,
    profile
  );

  // Bounding box for top-left lit volumetric gradient
  const minX = Math.min(root.x, mid.x, end.x) - 22;
  const maxX = Math.max(root.x, mid.x, end.x) + 22;
  const minY = Math.min(root.y, mid.y, end.y) - 18;
  const maxY = Math.max(root.y, mid.y, end.y) + 18;

  ctx.save();
  traceSmoothClosedContour(ctx, pts, 0.44);
  fillVolumetricGradient(ctx, minX, minY, maxX, maxY, style.highlight, style.base, style.shadow);

  // Clipped details inside the exact deformed limb silhouette
  ctx.save();
  ctx.clip();

  // Bent horizontal sleeve stripes (warps with elbow angle!)
  if (style.stripes) {
    ctx.strokeStyle = style.stripes.color;
    ctx.lineWidth = style.stripes.bandWidth;
    ctx.lineCap = 'butt';
    for (const frac of style.stripes.fractions) {
      const inUpper = frac < 0.5;
      const localT = inUpper ? frac * 2 : (frac - 0.5) * 2;
      const c = inUpper ? lerpPt(root, mid, localT) : lerpPt(mid, end, localT);
      const tan = inUpper
        ? normVec(mid.x - root.x, mid.y - root.y)
        : normVec(end.x - mid.x, end.y - mid.y);
      const nrm = rightNormal(tan.x, tan.y);
      ctx.beginPath();
      ctx.moveTo(c.x - nrm.x * 28, c.y - nrm.y * 28);
      ctx.quadraticCurveTo(c.x + tan.x * 2.5, c.y + tan.y * 2.5, c.x + nrm.x * 28, c.y + nrm.y * 28);
      ctx.stroke();
    }
  }

  // Optional bare forearm skin when sleeve is pushed up
  if (style.forearmSkin) {
    const startP = lerpPt(mid, end, style.forearmSkin.startFrac);
    const lVec = normVec(end.x - mid.x, end.y - mid.y);
    const lNrm = rightNormal(lVec.x, lVec.y);
    ctx.beginPath();
    ctx.moveTo(startP.x - lNrm.x * 26, startP.y - lNrm.y * 26);
    ctx.lineTo(end.x + lVec.x * 14 - lNrm.x * 26, end.y + lVec.y * 14 - lNrm.y * 26);
    ctx.lineTo(end.x + lVec.x * 14 + lNrm.x * 26, end.y + lVec.y * 14 + lNrm.y * 26);
    ctx.lineTo(startP.x + lNrm.x * 26, startP.y + lNrm.y * 26);
    ctx.closePath();
    fillVolumetricGradient(
      ctx,
      startP.x - 12,
      startP.y,
      end.x + 12,
      end.y,
      style.forearmSkin.highlight,
      style.forearmSkin.base,
      style.forearmSkin.shadow
    );
  }

  // Soft directional shadow along bottom-right edge
  ctx.fillStyle = 'rgba(11, 47, 58, 0.08)';
  ctx.translate(4, 3);
  traceSmoothClosedContour(ctx, pts, 0.44);
  ctx.restore();

  // Top-left rim light
  traceSmoothClosedContour(ctx, pts, 0.44);
  fillClippedRimLight(ctx, 2.2, 1.8, 'rgba(255, 252, 244, 0.34)', 2.4);

  // Outer refined silhouette stroke
  traceSmoothClosedContour(ctx, pts, 0.44);
  applyContourStyle(ctx, style.contourTier ?? 'outer');
  ctx.stroke();

  // Dynamic joint bend crease when elbow or knee bends meaningfully
  if (style.drawJointCrease !== false && Math.abs(bendAngle) > 0.16) {
    applyContourStyle(ctx, 'crease');
    ctx.beginPath();
    ctx.moveTo(creaseStart.x, creaseStart.y);
    ctx.lineTo(creaseEnd.x, creaseEnd.y);
    ctx.stroke();
  }

  // Optional paw emblem on outer upper sleeve (female veterinarian coat)
  if (style.pawBadgeColor) {
    const bp = lerpPt(root, mid, 0.34);
    ctx.save();
    ctx.translate(bp.x, bp.y);
    ctx.fillStyle = style.pawBadgeColor;
    ctx.beginPath();
    ctx.ellipse(0, 1.8, 3.6, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [tx, ty] of [
      [-3.1, -2.1],
      [-1.0, -3.5],
      [1.3, -3.5],
      [3.3, -2.0],
    ]) {
      ctx.beginPath();
      ctx.arc(tx, ty, 1.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Optional 3D cargo thigh pocket (male owner cargo pants)
  if (style.cargoPocket) {
    const uVec = normVec(mid.x - root.x, mid.y - root.y);
    const uNrm = rightNormal(uVec.x, uVec.y);
    const sideSign = style.cargoPocket.side === 'right' ? 1 : -1;
    const pc = lerpPt(root, mid, 0.56);
    const ang = Math.atan2(uVec.y, uVec.x) - Math.PI * 0.5;
    const edgeOff =
      sideSign === 1 ? profile.upperBellyRight * 0.72 : -profile.upperBellyLeft * 0.72;
    ctx.save();
    ctx.translate(pc.x + uNrm.x * edgeOff, pc.y + uNrm.y * edgeOff);
    ctx.rotate(ang);
    ctx.fillStyle = style.cargoPocket.color;
    ctx.beginPath();
    ctx.roundRect(-5.8, -11, 11.6, 22, 3.5);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();
    // Pocket flap
    ctx.fillStyle = style.cargoPocket.shadow;
    ctx.beginPath();
    ctx.roundRect(-6.2, -11.4, 12.4, 6.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Optional rolled or ribbed cuff
  if (style.cuff) {
    const lVec = normVec(end.x - mid.x, end.y - mid.y);
    const cuffCenter = style.forearmSkin
      ? lerpPt(mid, end, style.forearmSkin.startFrac)
      : {
          x: end.x - lVec.x * (style.cuff.height * 0.45),
          y: end.y - lVec.y * (style.cuff.height * 0.45),
        };
    const ang = Math.atan2(lVec.y, lVec.x) - Math.PI * 0.5;
    const halfW =
      (style.forearmSkin
        ? (profile.lowerBellyLeft + profile.lowerBellyRight) * 0.46
        : (profile.endLeft + profile.endRight) * 0.5) + style.cuff.flare;
    ctx.save();
    ctx.translate(cuffCenter.x, cuffCenter.y);
    ctx.rotate(ang);
    const cg = ctx.createLinearGradient(-halfW, 0, halfW, 0);
    cg.addColorStop(0, style.cuff.color);
    cg.addColorStop(1, style.cuff.shadow);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(-halfW, -style.cuff.height * 0.5, halfW * 2, style.cuff.height, 4.2);
    ctx.fill();
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
    ctx.restore();
  }

  // Optional dark smartwatch near wrist (male owner left wrist)
  if (style.watch) {
    const lVec = normVec(end.x - mid.x, end.y - mid.y);
    const wc = { x: end.x - lVec.x * 7, y: end.y - lVec.y * 7 };
    const ang = Math.atan2(lVec.y, lVec.x) - Math.PI * 0.5;
    const wHalf = (profile.endLeft + profile.endRight) * 0.52 + 1.2;
    ctx.save();
    ctx.translate(wc.x, wc.y);
    ctx.rotate(ang);
    ctx.fillStyle = style.watch.bandColor;
    ctx.beginPath();
    ctx.roundRect(-wHalf, -3.2, wHalf * 2, 6.4, 2);
    ctx.fill();
    ctx.fillStyle = style.watch.screenColor;
    ctx.beginPath();
    ctx.roundRect(-4.6, -4.4, 9.2, 8.8, 2.4);
    ctx.fill();
    applyContourStyle(ctx, 'inner');
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Stylized anatomical cartoon human hand — NEVER a plain circle!
 * Supports all 9 V3.6.2 required poses with palm, opposable thumb & finger silhouettes.
 */
export function drawOrganicHand(
  ctx: CanvasRenderingContext2D,
  wrist: Pt,
  angleRad: number,
  scale: number,
  pose: HumanHandPose,
  skin: { highlight: string; base: string; shadow: string },
  flipThumb: 1 | -1 = 1
): void {
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale * flipThumb);

  const fillSkin = () => {
    fillVolumetricGradient(ctx, -4, -9, 14, 10, skin.highlight, skin.base, skin.shadow);
    applyContourStyle(ctx, 'mid');
    ctx.stroke();
  };

  if (pose === 'openPalm') {
    // Expressive welcoming / presenting open hand (matches reference sheets!)
    ctx.beginPath();
    ctx.moveTo(-2, -5.5);
    // Thumb angled up-outward
    ctx.bezierCurveTo(2, -9.5, 6.5, -14.5, 9.8, -13.2);
    ctx.bezierCurveTo(11.8, -12.2, 9.2, -7.8, 7.6, -5.8);
    // Index finger
    ctx.bezierCurveTo(12.5, -7.4, 19.6, -7.8, 20.6, -5.4);
    ctx.bezierCurveTo(21.2, -3.6, 15.8, -2.5, 13.0, -2.1);
    // Middle finger
    ctx.bezierCurveTo(17.5, -2.2, 22.8, -1.6, 22.8, 0.7);
    ctx.bezierCurveTo(22.6, 2.6, 16.5, 2.5, 13.2, 2.2);
    // Ring finger
    ctx.bezierCurveTo(17.0, 2.8, 20.8, 3.8, 20.2, 5.8);
    ctx.bezierCurveTo(19.4, 7.4, 14.5, 6.4, 11.4, 5.5);
    // Pinky finger
    ctx.bezierCurveTo(14.0, 6.4, 16.6, 7.8, 15.5, 9.3);
    ctx.bezierCurveTo(14.0, 10.6, 9.2, 8.8, 5.5, 7.5);
    // Heel of palm back to wrist
    ctx.bezierCurveTo(1.2, 6.8, -1.8, 5.8, -2.2, 3.8);
    ctx.closePath();
    fillSkin();

    // Subtle palm line
    applyContourStyle(ctx, 'crease', 'rgba(130, 74, 46, 0.35)');
    ctx.beginPath();
    ctx.moveTo(4.2, -2.5);
    ctx.quadraticCurveTo(8.2, 0.2, 7.2, 4.4);
    ctx.stroke();
  } else if (pose === 'pointing') {
    // Extended index finger + tucked remaining fingers + thumb bracing side
    ctx.beginPath();
    ctx.moveTo(-2, -5.2);
    ctx.bezierCurveTo(2.2, -7.8, 7.5, -9.8, 10.2, -8.2);
    ctx.bezierCurveTo(11.4, -7.0, 9.2, -4.8, 8.2, -4.4);
    // Extended index finger
    ctx.bezierCurveTo(14.0, -5.0, 21.8, -5.0, 22.4, -2.6);
    ctx.bezierCurveTo(22.8, -0.4, 15.2, 0.0, 11.6, 0.1);
    // Curled middle/ring/pinky cluster
    ctx.bezierCurveTo(13.8, 1.4, 13.4, 5.0, 10.5, 6.8);
    ctx.bezierCurveTo(7.4, 8.4, 2.2, 7.8, -2.0, 4.6);
    ctx.closePath();
    fillSkin();

    applyContourStyle(ctx, 'inner');
    ctx.beginPath();
    ctx.moveTo(8.2, 2.2);
    ctx.quadraticCurveTo(11.2, 2.2, 11.0, 4.4);
    ctx.moveTo(7.0, 4.8);
    ctx.quadraticCurveTo(9.8, 5.0, 9.6, 6.6);
    ctx.stroke();
  } else if (pose === 'petting' || pose === 'supportingAnimal') {
    // Gently cupped soft palm + curved soothing fingers wrapping over fur
    const cup = pose === 'supportingAnimal' ? 1.15 : 1.0;
    ctx.beginPath();
    ctx.moveTo(-2, -4.8);
    // Soft thumb along upper side
    ctx.bezierCurveTo(3.5, -7.6, 9.0, -8.6 * cup, 11.8, -6.4);
    ctx.bezierCurveTo(12.6, -4.8, 9.6, -3.5, 8.4, -3.0);
    // Gently draped arched fingers
    ctx.bezierCurveTo(14.5, -3.2, 19.8, -0.6, 20.4, 2.8 * cup);
    ctx.bezierCurveTo(20.6, 5.6 * cup, 16.4, 7.4 * cup, 12.2, 6.8 * cup);
    ctx.bezierCurveTo(8.0, 6.2, 3.0, 5.4, -2.0, 4.2);
    ctx.closePath();
    fillSkin();

    // Subtle finger separation grooves
    applyContourStyle(ctx, 'crease', 'rgba(130, 74, 46, 0.42)');
    ctx.beginPath();
    ctx.moveTo(12.8, -0.4);
    ctx.quadraticCurveTo(16.6, 0.8, 18.6, 3.0);
    ctx.moveTo(11.4, 2.2);
    ctx.quadraticCurveTo(15.0, 3.4, 16.6, 5.2);
    ctx.stroke();
  } else if (
    pose === 'gripping' ||
    pose === 'doorHandleGrip' ||
    pose === 'holdingClipboard' ||
    pose === 'holdingStethoscope'
  ) {
    // Rounded closed grip fist with visible wrapped thumb & 3 curved knuckles
    ctx.beginPath();
    ctx.moveTo(-2, -5.0);
    ctx.bezierCurveTo(2.4, -7.6, 10.6, -7.4, 13.6, -3.4);
    ctx.bezierCurveTo(15.8, -0.2, 15.2, 5.6, 11.2, 7.6);
    ctx.bezierCurveTo(6.8, 9.2, 1.4, 7.8, -2.0, 4.6);
    ctx.closePath();
    fillSkin();

    // Wrapped thumb bar across front
    ctx.beginPath();
    ctx.ellipse(7.2, -3.4, 4.8, 2.7, 0.25, 0, Math.PI * 2);
    fillVolumetricGradient(ctx, 2, -6, 12, 0, skin.highlight, skin.base, skin.shadow);
    applyContourStyle(ctx, 'inner');
    ctx.stroke();

    // Finger crease arcs
    applyContourStyle(ctx, 'crease', 'rgba(130, 74, 46, 0.45)');
    ctx.beginPath();
    ctx.moveTo(8.5, 0.6);
    ctx.lineTo(13.8, 0.8);
    ctx.moveTo(8.0, 3.6);
    ctx.lineTo(13.0, 3.8);
    ctx.stroke();

    // Optional silver stethoscope chestpiece held right between fingers!
    if (pose === 'holdingStethoscope') {
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.arc(13.8, 2.2, 6.2, 0, Math.PI * 2);
      ctx.fill();
      applyContourStyle(ctx, 'mid');
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(13.8, 2.2, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Relaxed natural cartoon hand (tapered palm, tucked thumb, soft curved finger tips)
    ctx.beginPath();
    ctx.moveTo(-2, -5.0);
    ctx.bezierCurveTo(2.4, -7.8, 7.8, -9.2, 9.8, -7.0);
    ctx.bezierCurveTo(11.0, -5.6, 8.8, -3.8, 8.2, -3.2);
    ctx.bezierCurveTo(12.6, -3.6, 16.8, -1.8, 17.4, 1.4);
    ctx.bezierCurveTo(17.8, 4.6, 14.6, 7.4, 10.6, 7.6);
    ctx.bezierCurveTo(5.8, 7.8, 1.2, 6.8, -2.0, 4.4);
    ctx.closePath();
    fillSkin();

    applyContourStyle(ctx, 'crease', 'rgba(130, 74, 46, 0.42)');
    ctx.beginPath();
    ctx.moveTo(10.8, -0.4);
    ctx.quadraticCurveTo(14.0, 0.4, 15.8, 2.2);
    ctx.moveTo(10.2, 2.6);
    ctx.quadraticCurveTo(13.2, 3.2, 14.2, 4.8);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Chunky stylized animated-film sneaker with curved rubber midsole, toe cap,
 * ankle collar, laces, and optional single/double petrol brand stripe.
 */
export function drawSculptedSneaker(
  ctx: CanvasRenderingContext2D,
  ankle: Pt,
  mode: 'front' | 'threeQuarter' | 'side' | 'back',
  facing: 1 | -1,
  stripeColor?: string,
  doubleStripe = false,
  scale = 1
): void {
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.scale(facing * scale, scale);

  if (mode === 'front' || mode === 'back') {
    // Rounded chunky front-facing sneaker grounded at y = +12
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.bezierCurveTo(-15, 2, -16.5, 9, -14.5, 12.5);
    ctx.quadraticCurveTo(0, 15.2, 14.5, 12.5);
    ctx.bezierCurveTo(16.5, 9, 15, 2, 12, -2);
    ctx.quadraticCurveTo(0, -4.8, -12, -2);
    ctx.closePath();
    fillVolumetricGradient(ctx, -14, -4, 14, 14, '#FFFFFF', '#F8FAFC', '#CBD5E1');
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Rubber midsole curve
    ctx.beginPath();
    ctx.moveTo(-14.6, 8.8);
    ctx.quadraticCurveTo(0, 11.4, 14.6, 8.8);
    applyContourStyle(ctx, 'inner');
    ctx.stroke();

    if (mode === 'front') {
      // Laces
      applyContourStyle(ctx, 'inner', 'rgba(19, 42, 53, 0.58)');
      for (const ly of [-0.5, 2.6, 5.4]) {
        ctx.beginPath();
        ctx.moveTo(-5.5, ly);
        ctx.quadraticCurveTo(0, ly + 1.1, 5.5, ly);
        ctx.stroke();
      }
    }
  } else {
    // Sculpted 3/4 or true side profile sneaker (generous toe box & curved heel)
    const len = mode === 'side' ? 30 : 26;
    ctx.beginPath();
    ctx.moveTo(-13, -3.5);
    ctx.bezierCurveTo(-15.5, 1, -15.5, 8.5, -13.5, 12.2);
    ctx.quadraticCurveTo(len * 0.35, 14.2, len, 12.0);
    ctx.bezierCurveTo(len + 3.5, 9.2, len + 2.5, 3.2, len - 6.5, 1.0);
    ctx.bezierCurveTo(len - 13, -0.5, 4, -5.5, -1, -6.0);
    ctx.quadraticCurveTo(-8, -5.6, -13, -3.5);
    ctx.closePath();
    fillVolumetricGradient(ctx, -12, -6, len, 13, '#FFFFFF', '#F8FAFC', '#CBD5E1');
    applyContourStyle(ctx, 'outer');
    ctx.stroke();

    // Brand petrol stripe(s) on quarter panel
    if (stripeColor) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = stripeColor;
      ctx.beginPath();
      ctx.moveTo(-2.5, -2);
      ctx.lineTo(3.2, -2);
      ctx.lineTo(0.2, 10.2);
      ctx.lineTo(-5.4, 10.2);
      ctx.closePath();
      ctx.fill();
      if (doubleStripe) {
        ctx.beginPath();
        ctx.moveTo(5.6, -1);
        ctx.lineTo(10.6, -1);
        ctx.lineTo(7.8, 10.2);
        ctx.lineTo(2.8, 10.2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Re-stroke cleanly over stripe edge
      applyContourStyle(ctx, 'outer');
      ctx.stroke();
    }

    // Thick rubber midsole rim
    ctx.beginPath();
    ctx.moveTo(-14.2, 8.2);
    ctx.quadraticCurveTo(len * 0.35, 10.2, len + 1.2, 8.0);
    applyContourStyle(ctx, 'inner');
    ctx.stroke();

    // Laces along instep
    applyContourStyle(ctx, 'inner', 'rgba(19, 42, 53, 0.58)');
    for (let i = 0; i < 3; i++) {
      const lx = 3 + i * 4.8;
      const ly = -3.2 + i * 1.9;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + 3.2, ly - 1.6);
      ctx.stroke();
    }
  }

  ctx.restore();
}

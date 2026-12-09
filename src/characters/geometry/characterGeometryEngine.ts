/**
 * Vet Not V3.6.2 — Organic Character Geometry Engine
 *
 * Canvas 2D stylized 2.5D vector anatomy engine built on smooth cubic Bézier
 * envelopes, Catmull-Rom spline paths, deformable spine curves, joint-angle-aware
 * silhouette interpolation, and hierarchical contour line weights.
 *
 * NOTE: Strictly Canvas 2D vector geometry (Path2D / Bézier / layered gradients).
 * NOT a real 3D polygon mesh renderer.
 */

export interface Pt {
  x: number;
  y: number;
}

export interface SpineSample {
  x: number;
  y: number;
  tx: number; // unit tangent x (pointing up / forward along spine)
  ty: number; // unit tangent y
  nx: number; // unit right normal x
  ny: number; // unit right normal y
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
}

export function distPt(a: Pt, b: Pt): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function normVec(dx: number, dy: number): Pt {
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

/**
 * Right-hand perpendicular normal to tangent (tx, ty) in screen space (y down).
 */
export function rightNormal(tx: number, ty: number): Pt {
  return { x: -ty, y: tx };
}

/**
 * Evaluate a cubic Bézier curve and its analytic unit tangent & normal at parameter t in [0, 1].
 */
export function sampleCubicSpine(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): SpineSample {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  const x = uu * u * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + tt * t * p3.x;
  const y = uu * u * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + tt * t * p3.y;

  const dxdt =
    3 * uu * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * tt * (p3.x - p2.x);
  const dydt =
    3 * uu * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * tt * (p3.y - p2.y);

  const tan = normVec(dxdt, dydt);
  const nrm = rightNormal(tan.x, tan.y);
  return { x, y, tx: tan.x, ty: tan.y, nx: nrm.x, ny: nrm.y };
}

/**
 * Trace a closed smooth Catmull-Rom spline converted to cubic Bézier segments.
 * Tension = 0.5 produces classic smooth centripetal-like organic cartoon silhouettes.
 */
export function traceSmoothClosedContour(
  ctx: CanvasRenderingContext2D,
  pts: readonly Pt[],
  tension = 0.45
): void {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];

    const cp1x = p1.x + ((p2.x - p0.x) * tension) / 3;
    const cp1y = p1.y + ((p2.y - p0.y) * tension) / 3;
    const cp2x = p2.x - ((p3.x - p1.x) * tension) / 3;
    const cp2y = p2.y - ((p3.y - p1.y) * tension) / 3;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
  ctx.closePath();
}

/**
 * Trace an open smooth Catmull-Rom curve (for hair locks, tabby stripes, fold creases, tails).
 */
export function traceSmoothOpenCurve(
  ctx: CanvasRenderingContext2D,
  pts: readonly Pt[],
  tension = 0.5
): void {
  const n = pts.length;
  if (n < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (n === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
    return;
  }
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];

    const cp1x = p1.x + ((p2.x - p0.x) * tension) / 3;
    const cp1y = p1.y + ((p2.y - p0.y) * tension) / 3;
    const cp2x = p2.x - ((p3.x - p1.x) * tension) / 3;
    const cp2y = p2.y - ((p3.y - p1.y) * tension) / 3;

    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
  }
}

export interface EnvelopeSection {
  t: number; // position along spine [0..1]
  left: number; // offset in -normal direction (px)
  right: number; // offset in +normal direction (px)
}

/**
 * Build an organic closed envelope around a cubic Bézier spine with variable
 * left & right anatomical widths (used for torsos, ribcages, necks, tails, coat panels).
 */
export function buildSpineEnvelopePoints(
  p0: Pt,
  p1: Pt,
  p2: Pt,
  p3: Pt,
  sections: readonly EnvelopeSection[],
  capStartRound = 0,
  capEndRound = 0
): Pt[] {
  const leftSide: Pt[] = [];
  const rightSide: Pt[] = [];

  for (const s of sections) {
    const sp = sampleCubicSpine(p0, p1, p2, p3, clamp(s.t, 0, 1));
    leftSide.push({ x: sp.x - sp.nx * s.left, y: sp.y - sp.ny * s.left });
    rightSide.push({ x: sp.x + sp.nx * s.right, y: sp.y + sp.ny * s.right });
  }

  const pts: Pt[] = [];
  if (capStartRound > 0) {
    const s0 = sampleCubicSpine(p0, p1, p2, p3, sections[0].t);
    pts.push({ x: s0.x - s0.tx * capStartRound, y: s0.y - s0.ty * capStartRound });
  }
  for (const p of leftSide) pts.push(p);
  if (capEndRound > 0) {
    const s1 = sampleCubicSpine(p0, p1, p2, p3, sections[sections.length - 1].t);
    pts.push({ x: s1.x + s1.tx * capEndRound, y: s1.y + s1.ty * capEndRound });
  }
  for (let i = rightSide.length - 1; i >= 0; i--) pts.push(rightSide[i]);
  return pts;
}

/**
 * Draw a tapered organic ribbon along an open polyline (ideal for fluffy curved tails,
 * hair locks, stethoscope tubing, scarf/collar curves, and muscle-wrapped stripes).
 */
export function traceTaperedRibbon(
  ctx: CanvasRenderingContext2D,
  centerPts: readonly Pt[],
  widths: readonly number[],
  roundTip = true
): void {
  const n = centerPts.length;
  if (n < 2) return;
  const left: Pt[] = [];
  const right: Pt[] = [];

  for (let i = 0; i < n; i++) {
    const prev = centerPts[Math.max(0, i - 1)];
    const next = centerPts[Math.min(n - 1, i + 1)];
    const tan = normVec(next.x - prev.x, next.y - prev.y);
    const nrm = rightNormal(tan.x, tan.y);
    const w = widths[i] ?? widths[widths.length - 1];
    left.push({ x: centerPts[i].x - nrm.x * w, y: centerPts[i].y - nrm.y * w });
    right.push({ x: centerPts[i].x + nrm.x * w, y: centerPts[i].y + nrm.y * w });
  }

  const all: Pt[] = [...left];
  if (roundTip) {
    const last = centerPts[n - 1];
    const prev = centerPts[n - 2];
    const tan = normVec(last.x - prev.x, last.y - prev.y);
    const wTip = widths[n - 1] ?? 4;
    all.push({ x: last.x + tan.x * wTip * 0.95, y: last.y + tan.y * wTip * 0.95 });
  }
  for (let i = right.length - 1; i >= 0; i--) all.push(right[i]);
  if (roundTip) {
    const first = centerPts[0];
    const next = centerPts[1];
    const tan = normVec(next.x - first.x, next.y - first.y);
    const wBase = widths[0] ?? 4;
    all.push({ x: first.x - tan.x * wBase * 0.55, y: first.y - tan.y * wBase * 0.55 });
  }

  traceSmoothClosedContour(ctx, all, 0.5);
}

/**
 * Hierarchical contour styles — prevents heavy uniform "clipart" outlines.
 * Outer silhouette uses refined dark brand ink (#0E2B36 / #162934);
 * secondary interior lines use thinner, softer semi-transparent contours.
 */
export const CONTOUR_INK = '#132A35';

export function applyContourStyle(
  ctx: CanvasRenderingContext2D,
  tier: 'outer' | 'mid' | 'inner' | 'crease' | 'hairStrand',
  tintColor?: string
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (tier) {
    case 'outer':
      ctx.strokeStyle = tintColor ?? CONTOUR_INK;
      ctx.lineWidth = 2.65;
      break;
    case 'mid':
      ctx.strokeStyle = tintColor ?? CONTOUR_INK;
      ctx.lineWidth = 2.05;
      break;
    case 'inner':
      ctx.strokeStyle = tintColor ?? 'rgba(19, 42, 53, 0.72)';
      ctx.lineWidth = 1.45;
      break;
    case 'crease':
      ctx.strokeStyle = tintColor ?? 'rgba(19, 42, 53, 0.36)';
      ctx.lineWidth = 1.15;
      break;
    case 'hairStrand':
      ctx.strokeStyle = tintColor ?? 'rgba(42, 21, 10, 0.42)';
      ctx.lineWidth = 1.25;
      break;
  }
}

/**
 * Fill current path with a directional 3-stop volumetric linear gradient
 * lit from top-left (~-38 deg), matching warm animated film key lighting.
 */
export function fillVolumetricGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  highlight: string,
  base: string,
  shadow: string
): void {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, highlight);
  g.addColorStop(0.42, base);
  g.addColorStop(1, shadow);
  ctx.fillStyle = g;
  ctx.fill();
}

/**
 * Add a soft ambient-occlusion contact shadow or directional rim highlight clipped
 * inside the currently defined path.
 */
export function fillClippedRimLight(
  ctx: CanvasRenderingContext2D,
  offsetX: number,
  offsetY: number,
  color = 'rgba(255, 252, 240, 0.34)',
  lineWidth = 3.2
): void {
  ctx.save();
  ctx.clip();
  ctx.translate(offsetX, offsetY);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * Exact 2-bone analytic IK solver with soft-reach clamping to avoid knee/elbow snapping
 * or impossible hyperextension.
 */
export function solveOrganicTwoBoneIK(
  root: Pt,
  target: Pt,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): { mid: Pt; end: Pt; reached: boolean } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const maxReach = (len1 + len2) * 0.992;
  const minReach = Math.abs(len1 - len2) + 2;
  const d = clamp(rawDist, minReach, maxReach);

  const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
  const baseAng = Math.atan2(dy, dx);
  const ang1 = baseAng + bendSign * Math.acos(cosA);

  const mid: Pt = {
    x: root.x + Math.cos(ang1) * len1,
    y: root.y + Math.sin(ang1) * len1,
  };
  const end: Pt =
    rawDist <= maxReach
      ? { x: target.x, y: target.y }
      : {
          x: root.x + (dx / rawDist) * maxReach,
          y: root.y + (dy / rawDist) * maxReach,
        };
  return { mid, end, reached: rawDist <= maxReach };
}

/**
 * Soft dual-layer grounded contact shadow so feet/paws always anchor firmly to the floor.
 */
export function drawOrganicGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha = 0.22
): void {
  ctx.save();
  const outer = ctx.createRadialGradient(x, y, rx * 0.12, x, y, rx);
  outer.addColorStop(0, `rgba(19, 42, 53, ${alpha})`);
  outer.addColorStop(0.62, `rgba(19, 42, 53, ${alpha * 0.48})`);
  outer.addColorStop(1, 'rgba(19, 42, 53, 0)');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp inner core AO right beneath soles/paws
  ctx.fillStyle = `rgba(19, 42, 53, ${alpha * 0.55})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.68, ry * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

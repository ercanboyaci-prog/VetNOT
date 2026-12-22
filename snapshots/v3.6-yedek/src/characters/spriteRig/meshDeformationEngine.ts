/**
 * Vet Not V3.6.3 — Canvas 2D Triangle-Based Affine Texture Mapping & Mesh Deformation Engine
 *
 * Reduces rigid "paper cutout" puppet feel by subdividing sprite regions into
 * triangle meshes and applying smooth organic deformation functions (Linear Blend
 * Skinning + spine S-curve bend + joint knee/elbow flex + breathing expansion +
 * secondary tail/hair wave).
 *
 * Uses exact 3x3 affine transform matrices per triangle with subtle outward edge
 * expansion (+0.65 px) to prevent sub-pixel Canvas 2D seam lines, AND reports
 * quantitative mesh health metrics (maxStretchRatio, flippedTriangles).
 */

import type { MeshDiagnostics, SpriteRegion, Vec2D } from './types';

export type AtlasImageSource = CanvasImageSource & { width: number; height: number };

export type VertexDeformFn = (
  u: number,
  v: number,
  restX: number,
  restY: number
) => Vec2D;

export interface MeshRenderOptions {
  /** Number of grid columns (e.g. 2–6) */
  cols: number;
  /** Number of grid rows (e.g. 2–8) */
  rows: number;
  /** Render width in current coordinate space */
  width: number;
  /** Render height in current coordinate space */
  height: number;
  /** Normalized pivot [0..1] */
  pivotX: number;
  pivotY: number;
  /** Deformation function returning deformed local (x, y) */
  deform: VertexDeformFn;
  /** Edge bleed in local units to eliminate hairline gaps between adjacent triangles */
  edgeBleed?: number;
  /** Optional subtle darken/tint via globalAlpha shadow pass */
  darkenAlpha?: number;
  /** Diagnostics accumulator */
  stats?: MeshDiagnostics;
}

/**
 * Draw one textured triangle from `img` (UV pixel coords) to destination
 * (x0,y0)-(x1,y1)-(x2,y2) inside the current ctx transform using exact affine mapping.
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: AtlasImageSource,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  bleed: number
): { flipped: boolean; stretch: number } {
  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const detUV = du1 * dv2 - du2 * dv1;
  if (Math.abs(detUV) < 1e-6) {
    return { flipped: false, stretch: 1 };
  }

  const dx1 = x1 - x0;
  const dy1 = y1 - y0;
  const dx2 = x2 - x0;
  const dy2 = y2 - y0;
  const detXY = dx1 * dy2 - dx2 * dy1;
  const flipped = detXY * detUV < 0;

  // Approximate linear stretch ratio vs UV area (normalized later by caller scale)
  const areaRatio = Math.sqrt(Math.abs(detXY) / Math.abs(detUV));

  // Expand clip triangle slightly outward from centroid to eliminate sub-pixel seams
  const cx = (x0 + x1 + x2) / 3;
  const cy = (y0 + y1 + y2) / 3;
  const expand = (px: number, py: number): [number, number] => {
    const vx = px - cx;
    const vy = py - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [px + (vx / len) * bleed, py + (vy / len) * bleed];
  };
  const [ex0, ey0] = expand(x0, y0);
  const [ex1, ey1] = expand(x1, y1);
  const [ex2, ey2] = expand(x2, y2);

  // Solve affine transform: [x; y] = [a c e; b d f] * [u; v; 1]
  const invDet = 1 / detUV;
  const a = (dx1 * dv2 - dx2 * dv1) * invDet;
  const b = (dy1 * dv2 - dy2 * dv1) * invDet;
  const c = (dx2 * du1 - dx1 * du2) * invDet;
  const d = (dy2 * du1 - dy1 * du2) * invDet;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ex0, ey0);
  ctx.lineTo(ex1, ey1);
  ctx.lineTo(ex2, ey2);
  ctx.closePath();
  ctx.clip();

  ctx.transform(a, b, c, d, e, f);
  // Draw tight source sub-rect covering triangle's UV bounds (much faster than full atlas!)
  const minU = Math.max(0, Math.floor(Math.min(u0, u1, u2) - 2));
  const minV = Math.max(0, Math.floor(Math.min(v0, v1, v2) - 2));
  const maxU = Math.min(img.width, Math.ceil(Math.max(u0, u1, u2) + 2));
  const maxV = Math.min(img.height, Math.ceil(Math.max(v0, v1, v2) + 2));
  const sw = Math.max(1, maxU - minU);
  const sh = Math.max(1, maxV - minV);
  ctx.drawImage(img, minU, minV, sw, sh, minU, minV, sw, sh);
  ctx.restore();

  return { flipped, stretch: areaRatio };
}

/**
 * Render a sprite region using a subdivided, smoothly deformed triangle mesh.
 */
export function drawDeformedSpriteMesh(
  ctx: CanvasRenderingContext2D,
  atlas: AtlasImageSource,
  region: SpriteRegion,
  opts: MeshRenderOptions
): void {
  const { cols, rows, width, height, pivotX, pivotY, deform, stats } = opts;
  const bleed = opts.edgeBleed ?? 0.65;

  // Fast rigid path if 1x1 non-deformable grid
  if (cols <= 1 && rows <= 1) {
    ctx.drawImage(
      atlas,
      region.x,
      region.y,
      region.w,
      region.h,
      -pivotX * width,
      -pivotY * height,
      width,
      height
    );
    if (stats) {
      stats.partsRendered += 1;
      stats.trianglesRendered += 2;
    }
    return;
  }

  // Evaluate deformed vertex grid
  const stride = cols + 1;
  const posX = new Float32Array((rows + 1) * stride);
  const posY = new Float32Array((rows + 1) * stride);
  const uvX = new Float32Array((rows + 1) * stride);
  const uvY = new Float32Array((rows + 1) * stride);

  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const ry = (v - pivotY) * height;
    const sv = region.y + v * region.h;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const rx = (u - pivotX) * width;
      const su = region.x + u * region.w;
      const p = deform(u, v, rx, ry);
      const idx = r * stride + c;
      posX[idx] = p.x;
      posY[idx] = p.y;
      uvX[idx] = su;
      uvY[idx] = sv;
    }
  }

  const baseScale = Math.sqrt((width * height) / Math.max(1, region.w * region.h));
  let triCount = 0;
  let flippedCount = 0;
  let maxStretch = 1.0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i00 = r * stride + c;
      const i10 = i00 + 1;
      const i01 = i00 + stride;
      const i11 = i01 + 1;

      const t1 = drawTexturedTriangle(
        ctx,
        atlas,
        uvX[i00],
        uvY[i00],
        uvX[i10],
        uvY[i10],
        uvX[i11],
        uvY[i11],
        posX[i00],
        posY[i00],
        posX[i10],
        posY[i10],
        posX[i11],
        posY[i11],
        bleed
      );
      const t2 = drawTexturedTriangle(
        ctx,
        atlas,
        uvX[i00],
        uvY[i00],
        uvX[i11],
        uvY[i11],
        uvX[i01],
        uvY[i01],
        posX[i00],
        posY[i00],
        posX[i11],
        posY[i11],
        posX[i01],
        posY[i01],
        bleed
      );

      triCount += 2;
      if (t1.flipped) flippedCount++;
      if (t2.flipped) flippedCount++;

      const s1 = baseScale > 1e-4 ? Math.max(t1.stretch / baseScale, baseScale / Math.max(1e-4, t1.stretch)) : 1;
      const s2 = baseScale > 1e-4 ? Math.max(t2.stretch / baseScale, baseScale / Math.max(1e-4, t2.stretch)) : 1;
      if (s1 > maxStretch && Number.isFinite(s1)) maxStretch = s1;
      if (s2 > maxStretch && Number.isFinite(s2)) maxStretch = s2;
    }
  }

  if (stats) {
    stats.partsRendered += 1;
    stats.trianglesRendered += triCount;
    stats.flippedTriangles += flippedCount;
    if (maxStretch > stats.maxStretchRatio) {
      stats.maxStretchRatio = Number(maxStretch.toFixed(3));
    }
  }
}

/**
 * Helper: Smooth 2-segment vertical bend deformer (ideal for knees, elbows, torso waist!).
 * Upper half bends smoothly around pivot (v=0), lower half curves starting at `jointV`
 * with angle `bendRad` using soft C1 Hermite blending across `blendHalf` width so the
 * joint never kinks or breaks!
 */
export function makeJointBendDeformer(
  jointV: number,
  bendRad: number,
  height: number,
  pivotY: number,
  opts: {
    blendHalf?: number;
    breathX?: number;
    swayX?: number;
    bulgeAtJoint?: number;
  } = {}
): VertexDeformFn {
  const blendHalf = opts.blendHalf ?? 0.22;
  const breathX = opts.breathX ?? 0;
  const swayX = opts.swayX ?? 0;
  const bulge = opts.bulgeAtJoint ?? 0;
  const jointY = (jointV - pivotY) * height;

  return (_u: number, v: number, rx: number, ry: number): Vec2D => {
    // Smoothstep C1 weight across joint region
    const tRaw = (v - (jointV - blendHalf)) / Math.max(0.001, blendHalf * 2);
    const t = Math.max(0, Math.min(1, tRaw));
    const w = t * t * (3 - 2 * t);

    // Subtle muscle/cloth volume bulge at joint on bend side
    const jointBell = Math.sin(t * Math.PI);
    const xScaled = rx * (1 + breathX * Math.sin(v * Math.PI) + bulge * jointBell * Math.abs(bendRad));

    if (Math.abs(bendRad) < 1e-4 && Math.abs(swayX) < 1e-4) {
      return { x: xScaled, y: ry };
    }

    const ang = bendRad * w;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const ly = ry - jointY;
    const bx = xScaled * ca - ly * sa;
    const by = jointY + xScaled * sa + ly * ca;

    // Preserve vertical length smoothly
    return {
      x: bx + swayX * v * v,
      y: by,
    };
  };
}

/**
 * Helper: Horizontal spine arch/breathing deformer for quadruped cat/dog torsos.
 */
export function makeSpineArchDeformer(
  archPx: number,
  breathScaleY: number,
  shearY: number
): VertexDeformFn {
  return (u: number, _v: number, rx: number, ry: number): Vec2D => {
    const midBell = Math.sin(u * Math.PI);
    const dyArch = -archPx * midBell;
    const dyShear = (u - 0.5) * shearY;
    const sy = 1 + breathScaleY * Math.sin(u * Math.PI);
    return {
      x: rx,
      y: ry * sy + dyArch + dyShear,
    };
  };
}

/**
 * Helper: Flowing tail / wavy hair secondary motion deformer.
 */
export function makeFlowWaveDeformer(
  ampX: number,
  ampY: number,
  phase: number,
  anchorV = 0.75
): VertexDeformFn {
  return (_u: number, v: number, rx: number, ry: number): Vec2D => {
    const dist = Math.abs(v - anchorV);
    const w = Math.min(1, dist * 1.35);
    const w2 = w * w;
    return {
      x: rx + Math.sin(phase + v * 3.1) * ampX * w2,
      y: ry + Math.cos(phase + v * 2.6) * ampY * w2,
    };
  };
}

export function createEmptyMeshDiagnostics(): MeshDiagnostics {
  return {
    trianglesRendered: 0,
    maxStretchRatio: 1.0,
    flippedTriangles: 0,
    partsRendered: 0,
    partsCulled: 0,
  };
}

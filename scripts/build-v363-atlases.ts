/**
 * Vet Not V3.6.3 — Smart Transparent Sprite Atlas Packer & Rig Manifest Builder
 *
 * Extracts crisp, anti-aliased transparent sprite regions from:
 * - Approved original reference sheet: assets/character-references/cat-01.png
 * - High-fidelity reference-locked cutout sheets generated in V3.6.3
 *
 * Uses edge-seeded BFS flood-fill on pure #FFFFFF backgrounds so closed #0B2F3A
 * ink outlines preserve 100% of interior white eyes, teeth, fur, sweater stripes,
 * and sneakers!
 *
 * Outputs:
 * - public/v363-cat-sprite-atlas.png
 * - public/v363-owner-sprite-atlas.png
 * - public/v363-cat-rig.json
 * - public/v363-owner-rig.json
 * - public/v363-missing-assets.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, type Canvas, type Image } from '@napi-rs/canvas';
import type {
  BoneDef,
  BoneWeight,
  CharacterRigSpec,
  MeshVertex,
  MissingAssetsReport,
  SpritePartDef,
  SpriteRegion,
} from '../src/characters/spriteRig/types';

const ROOT = process.cwd();
const PUB = path.join(ROOT, 'public');

const SRC_CAT_REF = path.join(ROOT, 'assets/character-references/cat-01.png');
const SRC_CAT_PARTS = path.join(ROOT, 'src/assets/images/v363_cat_parts_1796571292429.jpg');
const SRC_OWNER_TURN = path.join(ROOT, 'src/assets/images/v363_owner_turnaround_1796571283346.jpg');
const SRC_OWNER_PARTS = path.join(ROOT, 'src/assets/images/v363_owner_parts_1796571286184.jpg');
const SRC_OWNER_EXPR = path.join(ROOT, 'src/assets/images/v363_owner_expressions_1796571289903.jpg');

interface ExtractedSprite {
  assetId: string;
  sourceFile: string;
  canvas: Canvas;
  pivotX: number;
  pivotY: number;
  canonicalH: number;
  category: SpriteRegion['category'];
  view: SpriteRegion['view'];
  expressionKey?: string;
}

/**
 * Edge-seeded BFS flood-fill to remove flat white/cream-white background cleanly
 * while stopping strictly at dark #0B2F3A vector outlines (preserving interior whites!).
 */
function cropAndRemoveBg(
  img: Image,
  rx0: number,
  ry0: number,
  rx1: number,
  ry1: number,
  opts: {
    lumThreshold?: number;
    satThreshold?: number;
    removeInteriorHoles?: Array<{ nx: number; ny: number }>;
    maskBottomRects?: Array<{ nx0: number; ny0: number; nx1: number; ny1: number }>;
    maxDim?: number;
    pad?: number;
    trimAlpha?: number;
    bgColor?: [number, number, number];
    bgDist?: number;
  } = {}
): Canvas {
  const sx = Math.max(0, Math.floor(rx0 * img.width));
  const sy = Math.max(0, Math.floor(ry0 * img.height));
  const sw = Math.max(1, Math.min(img.width - sx, Math.ceil((rx1 - rx0) * img.width)));
  const sh = Math.max(1, Math.min(img.height - sy, Math.ceil((ry1 - ry0) * img.height)));

  const c = createCanvas(sw, sh);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;

  const lumThr = opts.lumThreshold ?? 238;
  const satThr = opts.satThreshold ?? 24;
  const bg = opts.bgColor;
  const bgDist = opts.bgDist ?? 26;

  const isBgPixel = (idx: number): boolean => {
    const r = d[idx];
    const g = d[idx + 1];
    const b = d[idx + 2];
    if (bg) {
      const dr = r - bg[0];
      const dg = g - bg[1];
      const db = b - bg[2];
      return Math.sqrt(dr * dr + dg * dg + db * db) <= bgDist;
    }
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum >= lumThr && maxC - minC <= satThr;
  };

  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let qHead = 0;
  let qTail = 0;

  const pushSeed = (x: number, y: number) => {
    if (x < 0 || x >= sw || y < 0 || y >= sh) return;
    const p = y * sw + x;
    if (visited[p]) return;
    if (!isBgPixel(p * 4)) return;
    visited[p] = 1;
    queue[qTail++] = p;
  };

  // Seed all 4 borders
  for (let x = 0; x < sw; x++) {
    pushSeed(x, 0);
    pushSeed(x, sh - 1);
  }
  for (let y = 0; y < sh; y++) {
    pushSeed(0, y);
    pushSeed(sw - 1, y);
  }

  // Optional explicit interior background holes (e.g., loop between arm & hip or legs)
  if (opts.removeInteriorHoles) {
    for (const h of opts.removeInteriorHoles) {
      const hx = Math.floor(h.nx * sw);
      const hy = Math.floor(h.ny * sh);
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          pushSeed(hx + dx, hy + dy);
        }
      }
    }
  }

  // BFS 4-connected
  while (qHead < qTail) {
    const p = queue[qHead++];
    const x = p % sw;
    const y = (p - x) / sw;
    if (x > 0) pushSeed(x - 1, y);
    if (x + 1 < sw) pushSeed(x + 1, y);
    if (y > 0) pushSeed(x, y - 1);
    if (y + 1 < sh) pushSeed(x, y + 1);
  }

  // Clear background pixels
  for (let p = 0; p < sw * sh; p++) {
    if (visited[p]) {
      d[p * 4 + 3] = 0;
    }
  }

  // Soft 1px anti-alias de-fringe on bright white halo pixels immediately touching transparent bg
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x;
      if (visited[p]) continue;
      const touchesBg =
        visited[p - 1] || visited[p + 1] || visited[p - sw] || visited[p + sw];
      if (!touchesBg) continue;
      const idx = p * 4;
      const r = d[idx];
      const g = d[idx + 1];
      const b = d[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 180 && sat < 36) {
        const a = Math.max(0, Math.min(255, Math.round(((245 - lum) / 70) * 255)));
        d[idx + 3] = a;
        // Darken fringe slightly toward #0B2F3A ink tone to kill white halo
        d[idx] = Math.round(r * 0.45 + 11 * 0.55);
        d[idx + 1] = Math.round(g * 0.45 + 47 * 0.55);
        d[idx + 2] = Math.round(b * 0.45 + 58 * 0.55);
      }
    }
  }

  // Optional rectangular erase masks (e.g., to remove small neighboring artifacts)
  if (opts.maskBottomRects) {
    for (const m of opts.maskBottomRects) {
      const x0 = Math.max(0, Math.floor(m.nx0 * sw));
      const y0 = Math.max(0, Math.floor(m.ny0 * sh));
      const x1 = Math.min(sw, Math.ceil(m.nx1 * sw));
      const y1 = Math.min(sh, Math.ceil(m.ny1 * sh));
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          d[(y * sw + x) * 4 + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tight bounding box trim
  const trimA = opts.trimAlpha ?? 18;
  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (d[(y * sw + x) * 4 + 3] > trimA) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return createCanvas(4, 4);
  }

  const pad = opts.pad ?? 4;
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  let scale = 1;
  const maxDim = opts.maxDim ?? 420;
  if (Math.max(tw, th) > maxDim) {
    scale = maxDim / Math.max(tw, th);
  }
  const ow = Math.max(4, Math.round(tw * scale) + pad * 2);
  const oh = Math.max(4, Math.round(th * scale) + pad * 2);
  const out = createCanvas(ow, oh);
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(c, minX, minY, tw, th, pad, pad, ow - pad * 2, oh - pad * 2);
  return out;
}

/**
 * Create a clean legless feline torso sprite from the extracted quadruped cat body
 * so independent digitigrade front & hind leg sprites animate cleanly in front/behind!
 */
function buildLeglessCatTorso(fullBody: Canvas): Canvas {
  const w = fullBody.width;
  const h = fullBody.height;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  // Soft curved torso belly clip keeping pelvis curve, dorsal tabby stripes, ribcage & teal collar
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.45);
  ctx.bezierCurveTo(w * 0.14, h * 0.02, w * 0.72, h * -0.02, w * 0.90, h * 0.18);
  ctx.bezierCurveTo(w * 0.94, h * 0.42, w * 0.86, h * 0.62, w * 0.72, h * 0.64);
  ctx.bezierCurveTo(w * 0.56, h * 0.65, w * 0.48, h * 0.52, w * 0.34, h * 0.55);
  ctx.bezierCurveTo(w * 0.22, h * 0.58, w * 0.12, h * 0.60, w * 0.08, h * 0.45);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(fullBody, 0, 0);
  ctx.restore();

  // Re-trim vertically to tight non-empty bounds
  const id = ctx.getImageData(0, 0, w, h).data;
  let minX = w,
    minY = h,
    maxX = 0,
    maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (id[(y * w + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const pad = 4;
  const out = createCanvas(maxX - minX + 1 + pad * 2, maxY - minY + 1 + pad * 2);
  out.getContext('2d').drawImage(c, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad, maxX - minX + 1, maxY - minY + 1);
  return out;
}

/**
 * Simple deterministic shelf packer creating a compact transparent PNG sprite atlas.
 */
function packAtlas(
  sprites: ExtractedSprite[],
  maxWidth = 1536,
  gap = 10
): { canvas: Canvas; regions: Record<string, SpriteRegion> } {
  const sorted = [...sprites].sort((a, b) => b.canvas.height - a.canvas.height);
  let curX = gap;
  let curY = gap;
  let rowH = 0;
  let usedW = 0;

  const placements: Array<{ sp: ExtractedSprite; x: number; y: number }> = [];
  for (const sp of sorted) {
    if (curX + sp.canvas.width + gap > maxWidth) {
      curX = gap;
      curY += rowH + gap;
      rowH = 0;
    }
    placements.push({ sp, x: curX, y: curY });
    curX += sp.canvas.width + gap;
    if (curX > usedW) usedW = curX;
    if (sp.canvas.height > rowH) rowH = sp.canvas.height;
  }

  const atlasW = Math.max(256, Math.ceil(usedW / 16) * 16);
  const atlasH = Math.max(256, Math.ceil((curY + rowH + gap) / 16) * 16);
  const atlas = createCanvas(atlasW, atlasH);
  const ctx = atlas.getContext('2d');
  ctx.clearRect(0, 0, atlasW, atlasH);

  const regions: Record<string, SpriteRegion> = {};
  for (const pl of placements) {
    ctx.drawImage(pl.sp.canvas, pl.x, pl.y);
    regions[pl.sp.assetId] = {
      assetId: pl.sp.assetId,
      sourceFile: pl.sp.sourceFile,
      x: pl.x,
      y: pl.y,
      w: pl.sp.canvas.width,
      h: pl.sp.canvas.height,
      pivotX: pl.sp.pivotX,
      pivotY: pl.sp.pivotY,
      canonicalH: pl.sp.canonicalH,
      category: pl.sp.category,
      view: pl.sp.view,
      expressionKey: pl.sp.expressionKey,
    };
  }
  return { canvas: atlas, regions };
}

function buildGridVertices(
  cols: number,
  rows: number,
  w: number,
  h: number,
  pivotX: number,
  pivotY: number,
  primaryBone: string,
  secondaryBone?: string,
  axis: 'y' | 'x' = 'y'
): MeshVertex[] {
  const verts: MeshVertex[] = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      const t = axis === 'y' ? v : u;
      const weights: BoneWeight[] = secondaryBone
        ? [
            { boneId: primaryBone, weight: Number((1 - t).toFixed(3)) },
            { boneId: secondaryBone, weight: Number(t.toFixed(3)) },
          ]
        : [{ boneId: primaryBone, weight: 1.0 }];
      verts.push({
        u: Number(u.toFixed(4)),
        v: Number(v.toFixed(4)),
        restX: Number(((u - pivotX) * w).toFixed(2)),
        restY: Number(((v - pivotY) * h).toFixed(2)),
        weights,
      });
    }
  }
  return verts;
}

async function main() {
  console.log('Loading approved reference & V3.6.3 sprite sheets...');
  const [catRef, catParts, ownerTurn, ownerParts, ownerExpr] = await Promise.all([
    loadImage(SRC_CAT_REF),
    loadImage(SRC_CAT_PARTS),
    loadImage(SRC_OWNER_TURN),
    loadImage(SRC_OWNER_PARTS),
    loadImage(SRC_OWNER_EXPR),
  ]);

  // =========================================================================
  // 1. PACK VETNOT_CAT_01 SPRITE ATLAS (combining modular parts + cat-01.png!)
  // =========================================================================
  const catSprites: ExtractedSprite[] = [];

  // A) Modular cutout parts from v363_cat_parts (1024x768-ish 4:3 pure #FFFFFF)
  const catQuadFull = cropAndRemoveBg(catParts, 0.0, 0.12, 0.47, 0.54, { maxDim: 420 });
  const catQuadTorso = buildLeglessCatTorso(catQuadFull);

  catSprites.push(
    {
      assetId: 'cat_side_body_full',
      sourceFile: 'v363_cat_parts',
      canvas: catQuadFull,
      pivotX: 0.48,
      pivotY: 0.56,
      canonicalH: 102,
      category: 'pose',
      view: 'side',
    },
    {
      assetId: 'cat_side_torso',
      sourceFile: 'v363_cat_parts',
      canvas: catQuadTorso,
      pivotX: 0.48,
      pivotY: 0.55,
      canonicalH: 68,
      category: 'torso',
      view: 'side',
    },
    {
      assetId: 'cat_head_side_happy',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.49, 0.01, 0.72, 0.31, { maxDim: 340 }),
      pivotX: 0.46,
      pivotY: 0.76,
      canonicalH: 94,
      category: 'head',
      view: 'side',
      expressionKey: 'happy',
    },
    {
      assetId: 'cat_head_34_happy',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.495, 0.305, 0.728, 0.585, { maxDim: 340 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 96,
      category: 'head',
      view: 'frontThreeQuarter',
      expressionKey: 'happy',
    },
    {
      assetId: 'cat_seated_body_34',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.72, 0.14, 0.99, 0.56, { maxDim: 360 }),
      pivotX: 0.52,
      pivotY: 0.96,
      canonicalH: 92,
      category: 'torso',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'cat_tail_fluffy',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.02, 0.57, 0.29, 0.97, {
        maxDim: 300,
        removeInteriorHoles: [{ nx: 0.55, ny: 0.50 }],
      }),
      pivotX: 0.76,
      pivotY: 0.42,
      canonicalH: 92,
      category: 'tail',
      view: 'any',
    },
    {
      assetId: 'cat_leg_front_side',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.31, 0.57, 0.50, 0.97, { maxDim: 280 }),
      pivotX: 0.50,
      pivotY: 0.12,
      canonicalH: 66,
      category: 'leg',
      view: 'side',
    },
    {
      assetId: 'cat_leg_hind_side',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.52, 0.57, 0.72, 0.97, { maxDim: 280 }),
      pivotX: 0.44,
      pivotY: 0.18,
      canonicalH: 68,
      category: 'leg',
      view: 'side',
    },
    {
      assetId: 'cat_head_34_relaxed',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.73, 0.62, 0.99, 0.96, { maxDim: 340 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 94,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'relaxed',
    }
  );

  // B) Direct high-res turnaround & original expression heads from approved cat-01.png!
  // Sample cat-01.png card background color (warm off-white ~ #F9F5F0)
  const catBg: [number, number, number] = [250, 246, 241];
  catSprites.push(
    {
      assetId: 'cat_turn_front',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.318, 0.042, 0.456, 0.214, { bgColor: catBg, bgDist: 28, maxDim: 340 }),
      pivotX: 0.46,
      pivotY: 0.98,
      canonicalH: 158,
      category: 'fullTurnaround',
      view: 'front',
    },
    {
      assetId: 'cat_turn_rear34',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.724, 0.036, 0.858, 0.214, { bgColor: catBg, bgDist: 28, maxDim: 340 }),
      pivotX: 0.46,
      pivotY: 0.98,
      canonicalH: 158,
      category: 'fullTurnaround',
      view: 'rearThreeQuarter',
    },
    {
      assetId: 'cat_turn_back',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.860, 0.036, 0.972, 0.214, { bgColor: catBg, bgDist: 28, maxDim: 340 }),
      pivotX: 0.50,
      pivotY: 0.98,
      canonicalH: 158,
      category: 'fullTurnaround',
      view: 'back',
    },
    {
      assetId: 'cat_expr_curious',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.334, 0.289, 0.478, 0.398, { bgColor: catBg, bgDist: 26, maxDim: 260 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 94,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'curiosity',
    },
    {
      assetId: 'cat_expr_surprised',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.494, 0.289, 0.610, 0.398, { bgColor: catBg, bgDist: 26, maxDim: 260 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 94,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'surprise',
    },
    {
      assetId: 'cat_expr_worried',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.338, 0.422, 0.478, 0.548, { bgColor: catBg, bgDist: 26, maxDim: 260 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 94,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'worried',
    },
    {
      assetId: 'cat_expr_discomfort',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.822, 0.422, 0.952, 0.548, { bgColor: catBg, bgDist: 26, maxDim: 260 }),
      pivotX: 0.50,
      pivotY: 0.80,
      canonicalH: 94,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'discomfort',
    },
    {
      assetId: 'cat_pose_stretch',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.165, 0.790, 0.348, 0.922, { bgColor: catBg, bgDist: 28, maxDim: 320 }),
      pivotX: 0.50,
      pivotY: 0.96,
      canonicalH: 118,
      category: 'pose',
      view: 'side',
    },
    {
      assetId: 'cat_pose_drink',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.492, 0.818, 0.642, 0.938, { bgColor: catBg, bgDist: 28, maxDim: 320 }),
      pivotX: 0.50,
      pivotY: 0.97,
      canonicalH: 108,
      category: 'pose',
      view: 'side',
    }
  );

  const catAtlas = packAtlas(catSprites, 1536, 12);
  const catAtlasPath = path.join(PUB, 'v363-cat-sprite-atlas.png');
  const catAtlasBuf = catAtlas.canvas.toBuffer('image/png');
  fs.writeFileSync(catAtlasPath, catAtlasBuf);

  // =========================================================================
  // 2. PACK VETNOT_OWNER_FEMALE_01 SPRITE ATLAS
  // =========================================================================
  const ownerSprites: ExtractedSprite[] = [
    // Turnaround full figures (Front, 3/4 Front, Side Right)
    {
      assetId: 'owner_turn_front',
      sourceFile: 'v363_owner_turnaround',
      canvas: cropAndRemoveBg(ownerTurn, 0.01, 0.01, 0.30, 0.99, {
        maxDim: 520,
        removeInteriorHoles: [
          { nx: 0.50, ny: 0.72 }, // between legs
        ],
      }),
      pivotX: 0.50,
      pivotY: 0.985,
      canonicalH: 342,
      category: 'fullTurnaround',
      view: 'front',
    },
    {
      assetId: 'owner_turn_34',
      sourceFile: 'v363_owner_turnaround',
      canvas: cropAndRemoveBg(ownerTurn, 0.38, 0.01, 0.69, 0.99, {
        maxDim: 520,
        removeInteriorHoles: [
          { nx: 0.32, ny: 0.44 }, // inside left elbow akimbo loop
          { nx: 0.52, ny: 0.76 }, // between legs
        ],
      }),
      pivotX: 0.48,
      pivotY: 0.985,
      canonicalH: 342,
      category: 'fullTurnaround',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'owner_turn_side',
      sourceFile: 'v363_owner_turnaround',
      canvas: cropAndRemoveBg(ownerTurn, 0.73, 0.01, 0.98, 0.99, { maxDim: 520 }),
      pivotX: 0.54,
      pivotY: 0.985,
      canonicalH: 342,
      category: 'fullTurnaround',
      view: 'side',
    },
    // Modular cutout body parts from v363_owner_parts
    {
      assetId: 'owner_head_34',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.00, 0.01, 0.27, 0.45, { maxDim: 340 }),
      pivotX: 0.56,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'head',
      view: 'frontThreeQuarter',
      expressionKey: 'happy',
    },
    {
      assetId: 'owner_head_side',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.274, 0.01, 0.52, 0.45, { maxDim: 340 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'head',
      view: 'side',
      expressionKey: 'happy',
    },
    {
      assetId: 'owner_torso_34',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.52, 0.04, 0.76, 0.46, { maxDim: 360 }),
      pivotX: 0.52,
      pivotY: 0.78,
      canonicalH: 118,
      category: 'torso',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'owner_torso_side',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.78, 0.04, 0.98, 0.49, { maxDim: 360 }),
      pivotX: 0.46,
      pivotY: 0.76,
      canonicalH: 122,
      category: 'torso',
      view: 'side',
    },
    {
      assetId: 'owner_arm_straight',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.04, 0.50, 0.22, 0.96, { maxDim: 320 }),
      pivotX: 0.52,
      pivotY: 0.09,
      canonicalH: 114,
      category: 'arm',
      view: 'any',
    },
    {
      assetId: 'owner_arm_petting',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.26, 0.52, 0.49, 0.90, { maxDim: 320 }),
      pivotX: 0.46,
      pivotY: 0.14,
      canonicalH: 98,
      category: 'arm',
      view: 'any',
    },
    {
      assetId: 'owner_legs_34',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.52, 0.50, 0.79, 0.99, {
        maxDim: 400,
        removeInteriorHoles: [{ nx: 0.50, ny: 0.55 }],
      }),
      pivotX: 0.50,
      pivotY: 0.06,
      canonicalH: 162,
      category: 'leg',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'owner_leg_side',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.81, 0.50, 0.98, 0.99, { maxDim: 400 }),
      pivotX: 0.44,
      pivotY: 0.08,
      canonicalH: 162,
      category: 'leg',
      view: 'side',
    },
    // 6 expression heads from v363_owner_expressions (3x2 grid)
    {
      assetId: 'owner_expr_happy',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.00, 0.00, 0.33, 0.49, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'happy',
    },
    {
      assetId: 'owner_expr_curious',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.33, 0.00, 0.66, 0.49, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'curious',
    },
    {
      assetId: 'owner_expr_surprised',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.66, 0.00, 1.00, 0.49, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'surprised',
    },
    {
      assetId: 'owner_expr_worried',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.00, 0.50, 0.33, 1.00, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'worried',
    },
    {
      assetId: 'owner_expr_relaxed',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.33, 0.50, 0.66, 1.00, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'relaxed',
    },
    {
      assetId: 'owner_expr_serious',
      sourceFile: 'v363_owner_expressions',
      canvas: cropAndRemoveBg(ownerExpr, 0.66, 0.50, 1.00, 1.00, { maxDim: 320 }),
      pivotX: 0.58,
      pivotY: 0.88,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: 'serious',
    },
  ];

  const ownerAtlas = packAtlas(ownerSprites, 1600, 12);
  const ownerAtlasPath = path.join(PUB, 'v363-owner-sprite-atlas.png');
  const ownerAtlasBuf = ownerAtlas.canvas.toBuffer('image/png');
  fs.writeFileSync(ownerAtlasPath, ownerAtlasBuf);

  // =========================================================================
  // 3. BUILD FORMAL RIG JSON MANIFESTS (§4: bones, pivots, limits, mesh, weights, occlusion, anchors)
  // =========================================================================
  const nowIso = new Date().toISOString();

  const catBones: BoneDef[] = [
    { id: 'root', parentId: null, localX: 0, localY: 0, length: 0, restRot: 0, rotLimits: [-0.2, 0.2], scaleLimits: [0.8, 1.2] },
    { id: 'pelvis', parentId: 'root', localX: -32, localY: -56, length: 34, restRot: 0, rotLimits: [-0.45, 0.45], scaleLimits: [0.9, 1.1] },
    { id: 'spine', parentId: 'pelvis', localX: 34, localY: -2, length: 36, restRot: 0, rotLimits: [-0.55, 0.55], scaleLimits: [0.92, 1.08] },
    { id: 'chest', parentId: 'spine', localX: 34, localY: -2, length: 24, restRot: 0, rotLimits: [-0.4, 0.4], scaleLimits: [0.92, 1.08] },
    { id: 'neck', parentId: 'chest', localX: 12, localY: -12, length: 14, restRot: 0, rotLimits: [-0.6, 0.7], scaleLimits: [0.95, 1.05] },
    { id: 'head', parentId: 'neck', localX: 8, localY: -8, length: 48, restRot: 0, rotLimits: [-0.65, 0.75], scaleLimits: [0.95, 1.05] },
    { id: 'tail_base', parentId: 'pelvis', localX: -12, localY: -6, length: 36, restRot: -0.2, rotLimits: [-0.9, 0.9], scaleLimits: [0.95, 1.05] },
    { id: 'tail_tip', parentId: 'tail_base', localX: -26, localY: -34, length: 34, restRot: 0, rotLimits: [-0.8, 0.8], scaleLimits: [0.95, 1.05] },
    { id: 'hind_leg_far', parentId: 'pelvis', localX: -2, localY: 4, length: 58, restRot: 0, rotLimits: [-0.75, 0.75], scaleLimits: [0.95, 1.05] },
    { id: 'hind_leg_near', parentId: 'pelvis', localX: 4, localY: 4, length: 58, restRot: 0, rotLimits: [-0.75, 0.75], scaleLimits: [0.95, 1.05] },
    { id: 'front_leg_far', parentId: 'chest', localX: -2, localY: 6, length: 56, restRot: 0, rotLimits: [-0.85, 0.85], scaleLimits: [0.95, 1.05] },
    { id: 'front_leg_near', parentId: 'chest', localX: 4, localY: 6, length: 56, restRot: 0, rotLimits: [-0.85, 0.85], scaleLimits: [0.95, 1.05] },
  ];

  const mkPart = (
    assetId: string,
    regionId: string,
    parentBone: string,
    zIndex: number,
    cols: number,
    rows: number,
    regions: Record<string, SpriteRegion>,
    secondaryBone?: string,
    axis: 'x' | 'y' = 'y',
    occlusionMode: SpritePartDef['occlusionMask']['mode'] = 'socketBlend'
  ): SpritePartDef => {
    const r = regions[regionId];
    const aspect = r.w / Math.max(1, r.h);
    const ch = r.canonicalH;
    const cw = ch * aspect;
    return {
      assetId,
      regionId,
      parentBone,
      pivot: { x: r.pivotX, y: r.pivotY },
      localPosition: { x: 0, y: 0 },
      rotationLimits: [-0.75, 0.75],
      scaleLimits: [0.9, 1.12],
      zIndex,
      meshGrid: { cols, rows, deformable: cols > 1 || rows > 1 },
      meshVertices: buildGridVertices(cols, rows, cw, ch, r.pivotX, r.pivotY, parentBone, secondaryBone, axis),
      boneWeights: secondaryBone
        ? [
            { boneId: parentBone, weight: 0.6 },
            { boneId: secondaryBone, weight: 0.4 },
          ]
        : [{ boneId: parentBone, weight: 1.0 }],
      occlusionMask: { mode: occlusionMode, overlapPx: 8 },
      interactionAnchors: [],
    };
  };

  const catRig: CharacterRigSpec = {
    characterId: 'VETNOT_CAT_01',
    displayName: 'Tekir Kedi (VETNOT_CAT_01)',
    version: '3.6.3',
    generatedAt: nowIso,
    renderArchitecture: 'hybrid_sprite_rig_2d_mesh_deformation',
    atlasPath: '/v363-cat-sprite-atlas.png',
    atlasWidth: catAtlas.canvas.width,
    atlasHeight: catAtlas.canvas.height,
    atlasBytes: catAtlasBuf.byteLength,
    consistencyLock: {
      locked: true,
      version: '3.6.3',
      primaryReference: 'assets/character-references/cat-01.png',
      referenceShaNote: 'Locked to approved Vet Not tabby cat reference sheet + matched V3.6.3 cutout sheet.',
      lockedTraits: {
        faceGeometry: 'Wide plush cheeks with twin fluffy cheek tufts, domed brow, inverted pink triangle nose.',
        eyeColor: '#A3D977 yellow-green iris with warm specular highlights.',
        hairOrFurPattern: 'Cool grey tabby (#8A94A6) with dark charcoal dorsal/forehead M-stripes and white blaze/bib/paws (#F5F7FA).',
        bodyProportions: 'Compact expressive cartoon feline, ~1.8 head heights seated, digitigrade quadruped legs.',
        outfit: 'None (natural fur).',
        accessories: 'Teal collar (#0F766E) with gold engraved paw medallion (#FBBF24).',
        inkOutlineHex: '#0B2F3A',
        basePalette: ['#8A94A6', '#F5F7FA', '#0B2F3A', '#F9A8B4', '#A3D977', '#0F766E', '#FBBF24'],
      },
    },
    views: [
      { view: 'front', status: 'READY', mode: 'deformable_turnaround', note: 'Direct crop from approved cat-01.png with mesh breathing/head tilt.' },
      { view: 'frontThreeQuarter', status: 'READY', mode: 'modular_rig', note: 'Separated head (6+ expressions), seated body, fluffy mesh-deformed tail.' },
      { view: 'side', status: 'READY', mode: 'modular_rig', note: 'Separated legless S-curve torso, 4 independent digitigrade legs, side head, mesh-deformed tail, plus stretch & drink reference poses.' },
      { view: 'rearThreeQuarter', status: 'READY', mode: 'deformable_turnaround', note: 'Direct crop from approved cat-01.png with mesh deformation.' },
      { view: 'back', status: 'READY', mode: 'deformable_turnaround', note: 'Direct crop from approved cat-01.png with mesh deformation.' },
    ],
    supportedExpressions: ['happy', 'curiosity', 'surprise', 'relaxed', 'worried', 'discomfort', 'sleepy', 'neutral'],
    supportedAnimations: ['sit', 'idle', 'walk', 'run', 'stretch', 'drink', 'headTilt', 'lieDown'],
    bones: catBones,
    regions: catAtlas.regions,
    parts: [
      mkPart('cat_tail', 'cat_tail_fluffy', 'tail_base', 10, 4, 6, catAtlas.regions, 'tail_tip', 'y', 'behindTorso'),
      mkPart('cat_hind_far', 'cat_leg_hind_side', 'hind_leg_far', 15, 2, 5, catAtlas.regions, undefined, 'y', 'behindTorso'),
      mkPart('cat_front_far', 'cat_leg_front_side', 'front_leg_far', 18, 2, 5, catAtlas.regions, undefined, 'y', 'behindTorso'),
      mkPart('cat_torso_side', 'cat_side_torso', 'pelvis', 30, 6, 4, catAtlas.regions, 'chest', 'x', 'socketBlend'),
      mkPart('cat_torso_34', 'cat_seated_body_34', 'pelvis', 30, 4, 5, catAtlas.regions, 'chest', 'y', 'collarOverlap'),
      mkPart('cat_hind_near', 'cat_leg_hind_side', 'hind_leg_near', 42, 2, 5, catAtlas.regions, undefined, 'y', 'inFrontOfTorso'),
      mkPart('cat_front_near', 'cat_leg_front_side', 'front_leg_near', 45, 2, 5, catAtlas.regions, undefined, 'y', 'inFrontOfTorso'),
      mkPart('cat_head_side', 'cat_head_side_happy', 'head', 60, 4, 4, catAtlas.regions, 'neck', 'y', 'collarOverlap'),
      mkPart('cat_head_34', 'cat_head_34_happy', 'head', 60, 4, 4, catAtlas.regions, 'neck', 'y', 'collarOverlap'),
    ],
    interactionAnchors: [
      { name: 'catHead', boneId: 'head', localOffsetX: 0, localOffsetY: -22 },
      { name: 'catForehead', boneId: 'head', localOffsetX: 6, localOffsetY: -32 },
      { name: 'catBack', boneId: 'spine', localOffsetX: 0, localOffsetY: -24 },
      { name: 'catNeck', boneId: 'neck', localOffsetX: 0, localOffsetY: 0 },
      { name: 'catPawFront', boneId: 'front_leg_near', localOffsetX: 6, localOffsetY: 56 },
      { name: 'catTailTip', boneId: 'tail_tip', localOffsetX: -12, localOffsetY: -20 },
      { name: 'floorContact', boneId: 'root', localOffsetX: 0, localOffsetY: 0 },
    ],
  };

  fs.writeFileSync(path.join(PUB, 'v363-cat-rig.json'), JSON.stringify(catRig, null, 2));

  // Owner Female Rig Manifest
  const ownerBones: BoneDef[] = [
    { id: 'root', parentId: null, localX: 0, localY: 0, length: 0, restRot: 0, rotLimits: [-0.2, 0.2], scaleLimits: [0.85, 1.15] },
    { id: 'pelvis', parentId: 'root', localX: 0, localY: -158, length: 28, restRot: 0, rotLimits: [-0.35, 0.55], scaleLimits: [0.95, 1.05] },
    { id: 'waist', parentId: 'pelvis', localX: 0, localY: -24, length: 34, restRot: 0, rotLimits: [-0.45, 0.65], scaleLimits: [0.95, 1.05] },
    { id: 'chest', parentId: 'waist', localX: 0, localY: -34, length: 42, restRot: 0, rotLimits: [-0.35, 0.45], scaleLimits: [0.95, 1.06] },
    { id: 'neck', parentId: 'chest', localX: 2, localY: -36, length: 14, restRot: 0, rotLimits: [-0.4, 0.45], scaleLimits: [0.95, 1.05] },
    { id: 'head', parentId: 'neck', localX: 0, localY: -10, length: 78, restRot: 0, rotLimits: [-0.55, 0.65], scaleLimits: [0.96, 1.04] },
    { id: 'shoulder_far', parentId: 'chest', localX: -6, localY: -24, length: 50, restRot: 0, rotLimits: [-1.4, 1.4], scaleLimits: [0.95, 1.05] },
    { id: 'forearm_far', parentId: 'shoulder_far', localX: 0, localY: 50, length: 48, restRot: 0, rotLimits: [-1.6, 1.6], scaleLimits: [0.95, 1.05] },
    { id: 'shoulder_near', parentId: 'chest', localX: 4, localY: -24, length: 50, restRot: 0, rotLimits: [-1.6, 1.6], scaleLimits: [0.95, 1.05] },
    { id: 'forearm_near', parentId: 'shoulder_near', localX: 0, localY: 50, length: 48, restRot: 0, rotLimits: [-1.7, 1.7], scaleLimits: [0.95, 1.05] },
    { id: 'thigh_far', parentId: 'pelvis', localX: -4, localY: 4, length: 78, restRot: 0, rotLimits: [-1.1, 1.1], scaleLimits: [0.95, 1.05] },
    { id: 'shin_far', parentId: 'thigh_far', localX: 0, localY: 78, length: 76, restRot: 0, rotLimits: [-1.3, 0.15], scaleLimits: [0.95, 1.05] },
    { id: 'thigh_near', parentId: 'pelvis', localX: 4, localY: 4, length: 78, restRot: 0, rotLimits: [-1.1, 1.1], scaleLimits: [0.95, 1.05] },
    { id: 'shin_near', parentId: 'thigh_near', localX: 0, localY: 78, length: 76, restRot: 0, rotLimits: [-1.3, 0.15], scaleLimits: [0.95, 1.05] },
  ];

  const ownerRig: CharacterRigSpec = {
    characterId: 'VETNOT_OWNER_FEMALE_01',
    displayName: 'Kadın Evcil Hayvan Sahibi (VETNOT_OWNER_FEMALE_01)',
    version: '3.6.3',
    generatedAt: nowIso,
    renderArchitecture: 'hybrid_sprite_rig_2d_mesh_deformation',
    atlasPath: '/v363-owner-sprite-atlas.png',
    atlasWidth: ownerAtlas.canvas.width,
    atlasHeight: ownerAtlas.canvas.height,
    atlasBytes: ownerAtlasBuf.byteLength,
    consistencyLock: {
      locked: true,
      version: '3.6.3',
      primaryReference: 'assets/character-references/pet-owners-01.png',
      referenceShaNote: 'Locked to approved Vet Not female pet owner reference + matched V3.6.3 turnaround, cutout parts & 6 expression heads.',
      lockedTraits: {
        faceGeometry: 'Warm oval cartoon face with soft apple cheeks, tapered chin, subtle upturned nose.',
        eyeColor: 'Warm chestnut brown (#633519) with large bright catchlights and curved feminine lashes.',
        hairOrFurPattern: 'Rich brown (#784422) high messy swirled bun + loose wavy back hair tuft + parted wavy face-framing bangs.',
        bodyProportions: '~4.5 stylized animated-film head heights, natural hip/waist taper, full anatomical side depth.',
        outfit: 'Cream sweater with dark petrol teal horizontal stripes (#155D75), brown leather belt + gold buckle, cuffed blue jeans (#5F87B8), white sneakers with petrol stripe.',
        accessories: 'Small gold hoop earrings (#FBBF24).',
        inkOutlineHex: '#0B2F3A',
        basePalette: ['#784422', '#FAD3B3', '#FBF4E4', '#155D75', '#5F87B8', '#7A4824', '#FBBF24', '#0B2F3A'],
      },
    },
    views: [
      { view: 'front', status: 'READY', mode: 'deformable_turnaround', note: 'Dedicated straight front sprite from V3.6.3 turnaround with breathing/sway mesh.' },
      { view: 'frontThreeQuarter', status: 'READY', mode: 'modular_rig', note: 'Separated head (6 expression sprites), torso, arms (mesh-deformed elbow), and legs.' },
      { view: 'side', status: 'READY', mode: 'modular_rig', note: 'Dedicated TRUE side profile head, full-depth torso, 2 independent mesh-deformed legs (hip/knee bend), 2 independent arms (straight & petting).' },
      { view: 'rearThreeQuarter', status: 'NOT_READY', mode: 'none', note: 'Rear 3/4 view not present in original pet-owners-01.png; NOT faked via horizontal flip/squish. Prompt documented in v363-missing-assets.json.' },
      { view: 'back', status: 'NOT_READY', mode: 'none', note: 'Back view not present in original pet-owners-01.png; NOT faked. Prompt documented in v363-missing-assets.json.' },
    ],
    supportedExpressions: ['happy', 'curious', 'surprised', 'worried', 'relaxed', 'serious', 'neutral'],
    supportedAnimations: ['idle', 'explain', 'walk', 'bendDown', 'petCat', 'openDoor', 'closeDoor', 'point'],
    bones: ownerBones,
    regions: ownerAtlas.regions,
    parts: [
      mkPart('owner_arm_far', 'owner_arm_straight', 'shoulder_far', 10, 2, 6, ownerAtlas.regions, 'forearm_far', 'y', 'behindTorso'),
      mkPart('owner_leg_far', 'owner_leg_side', 'thigh_far', 16, 3, 7, ownerAtlas.regions, 'shin_far', 'y', 'behindTorso'),
      mkPart('owner_leg_near', 'owner_leg_side', 'thigh_near', 24, 3, 7, ownerAtlas.regions, 'shin_near', 'y', 'socketBlend'),
      mkPart('owner_torso_side', 'owner_torso_side', 'pelvis', 35, 4, 6, ownerAtlas.regions, 'chest', 'y', 'socketBlend'),
      mkPart('owner_torso_34', 'owner_torso_34', 'pelvis', 35, 4, 6, ownerAtlas.regions, 'chest', 'y', 'socketBlend'),
      mkPart('owner_head_side', 'owner_head_side', 'head', 50, 4, 4, ownerAtlas.regions, 'neck', 'y', 'collarOverlap'),
      mkPart('owner_head_34', 'owner_head_34', 'head', 50, 4, 4, ownerAtlas.regions, 'neck', 'y', 'collarOverlap'),
      mkPart('owner_arm_near', 'owner_arm_straight', 'shoulder_near', 65, 2, 6, ownerAtlas.regions, 'forearm_near', 'y', 'inFrontOfTorso'),
      mkPart('owner_arm_pet', 'owner_arm_petting', 'shoulder_near', 65, 3, 6, ownerAtlas.regions, 'forearm_near', 'y', 'inFrontOfTorso'),
    ],
    interactionAnchors: [
      { name: 'ownerHandRight', boneId: 'forearm_near', localOffsetX: 0, localOffsetY: 46 },
      { name: 'ownerHandLeft', boneId: 'forearm_far', localOffsetX: 0, localOffsetY: 46 },
      { name: 'ownerHead', boneId: 'head', localOffsetX: 0, localOffsetY: -38 },
      { name: 'ownerShoulderNear', boneId: 'shoulder_near', localOffsetX: 0, localOffsetY: 0 },
      { name: 'floorContact', boneId: 'root', localOffsetX: 0, localOffsetY: 0 },
    ],
  };

  fs.writeFileSync(path.join(PUB, 'v363-owner-rig.json'), JSON.stringify(ownerRig, null, 2));

  // =========================================================================
  // 4. HONEST MISSING ASSETS MANIFEST (§3, §7, §14, §16)
  // =========================================================================
  const missingReport: MissingAssetsReport = {
    version: '3.6.3',
    generatedAt: nowIso,
    prototypeCharacters: ['VETNOT_CAT_01', 'VETNOT_OWNER_FEMALE_01'],
    deferredCharacters: ['VETNOT_DOG_01', 'VETNOT_VET_FEMALE_01', 'VETNOT_OWNER_MALE_01'],
    summary: {
      totalChecked: 19,
      ready: 8,
      notReady: 5,
      deferred: 6,
    },
    missingAssets: [
      {
        characterId: 'VETNOT_OWNER_FEMALE_01',
        assetKey: 'owner_rear_three_quarter',
        category: 'viewAngle',
        status: 'NOT_READY',
        reason: 'Orijinal pet-owners-01.png yalnızca ön/3-4 açı içerir; arka 3/4 açı yatay sıkıştırma ile taklit edilmedi.',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '3:4',
        generationPrompt: 'Rear three-quarter standing view of ONLY the female pet owner from pet-owners-01.png, showing back of messy brown bun and wavy lower hair tuft, cream-and-petrol striped sweater, brown belt, cuffed blue jeans back pockets, white sneakers, thick #0B2F3A outline on pure #FFFFFF white background, no text.',
      },
      {
        characterId: 'VETNOT_OWNER_FEMALE_01',
        assetKey: 'owner_back_view',
        category: 'viewAngle',
        status: 'NOT_READY',
        reason: 'Orijinal referansta arka görünüm yok; ayrı sprite üretimi gerekiyor.',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '3:4',
        generationPrompt: 'Straight back view of ONLY the female pet owner from pet-owners-01.png, full back hair bun & wavy tuft, striped sweater, cuffed blue jeans, white sneakers, #0B2F3A outline on pure #FFFFFF white background, no text.',
      },
      {
        characterId: 'VETNOT_OWNER_FEMALE_01',
        assetKey: 'owner_side_expressions',
        category: 'expression',
        status: 'NOT_READY',
        reason: '6 ifade başı şu an 3/4 ön açıdadır; yan profilde yalnızca mutlu ifade + prosedürel göz kırpma mevcuttur.',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: '3x2 grid of 6 side-profile heads facing right of the female pet owner from pet-owners-01.png (happy, curious, surprised, worried, relaxed closed-eyes, serious) on pure #FFFFFF white, no text.',
      },
      {
        characterId: 'VETNOT_OWNER_FEMALE_01',
        assetKey: 'owner_dedicated_hand_set',
        category: 'bodyPart',
        status: 'NOT_READY',
        reason: 'Şu an 2 kol+el spriteı (düz açık el ve okşama eli) mevcuttur; kapı kolu kavrama, işaret etme ve taşıma için ayrı el sprite seti üretilebilir.',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: 'Isolated 2D cartoon hand pose sprite sheet matching the female pet owner skin tone and #0B2F3A ink outline: openPalm, pointing, doorHandleGrip, gripping, petting, relaxed, on pure #FFFFFF white background.',
      },
      {
        characterId: 'VETNOT_CAT_01',
        assetKey: 'cat_detached_ears_and_eyes',
        category: 'bodyPart',
        status: 'NOT_READY',
        reason: 'Kedi başları yüksek sadakatli ifade sprite’ları olarak hazır; ayrı kulak düzleştirme (Feline Grimace) ve bağımsız göz bebeği katmanları için ek başsız/kulaksız katman ayrımı önerilir.',
        referenceImage: 'assets/character-references/cat-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: 'Isolated cat facial rig layers matching cat-01.png: earless tabby head base, left ear, right ear, open eye sclera, yellow-green iris, closed eyelid, open happy mouth, pink nose, on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_DOG_01',
        assetKey: 'dog_quadruped_turnaround_and_parts',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13 ve §16 uyarınca ilk aşama yalnızca VETNOT_CAT_01 ve VETNOT_OWNER_FEMALE_01 prototipi ile sınırlandırıldı; kullanıcı onayı sonrası üretilecek.',
        referenceImage: 'assets/character-references/dog-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: '2D cutout animation sprite parts of the grey-blue dog from dog-01.png in natural quadruped mode (long floppy ears with coral inner cups, cream muzzle, legless torso, digitigrade front/hind legs, fluffy tail) on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_DOG_01',
        assetKey: 'dog_mascot_parts',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13/§16 prototip kapsamı dışında (onay sonrası üretilecek).',
        referenceImage: 'assets/character-references/dog-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: 'Isolated cutout puppet parts of the mascot dog from dog-01.png (green sweater with lightbulb emblem, orange-green checkered shorts, brown satchel, floppy ears, heads, arms, legs) on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_VET_FEMALE_01',
        assetKey: 'vet_turnaround_and_parts',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13/§16 prototip kapsamı dışında (onay sonrası üretilecek).',
        referenceImage: 'assets/character-references/veterinarian-female-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: '2D cutout animation sprite sheet of the female veterinarian from veterinarian-female-01.png (3/4 & side heads, white lab coat torso with teal scrubs & stethoscope, paw-emblem sleeves, teal pants legs, white sneakers) on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_VET_FEMALE_01',
        assetKey: 'vet_clipboard_and_stethoscope_hands',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13/§16 prototip kapsamı dışında (onay sonrası üretilecek).',
        referenceImage: 'assets/character-references/veterinarian-female-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: 'Isolated hands & props matching veterinarian-female-01.png: holding blue clipboard, holding stethoscope diaphragm, pointing, open palm, gentle petting, on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_OWNER_MALE_01',
        assetKey: 'male_owner_turnaround_side_back',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13/§16 prototip kapsamı dışında; ayrıca orijinal pet-owners-01.png yalnızca ön açı içerdiğinden yan/arka turnaround üretilmesi gerekir.',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '16:9',
        generationPrompt: '3-view turnaround (front, 3/4, true side profile) of ONLY the male pet owner on the right side of pet-owners-01.png (tousled brown hair, light beard stubble, open dark petrol zip hoodie, white tee, smartwatch, beige cargo pants, white sneakers) on pure #FFFFFF white.',
      },
      {
        characterId: 'VETNOT_OWNER_MALE_01',
        assetKey: 'male_owner_parts_and_expressions',
        category: 'fullCharacterPrototype',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: '§13/§16 prototip kapsamı dışında (onay sonrası üretilecek).',
        referenceImage: 'assets/character-references/pet-owners-01.png',
        recommendedAspectRatio: '4:3',
        generationPrompt: '2D cutout sprite sheet + 6 facial expression heads of ONLY the male pet owner from pet-owners-01.png on pure #FFFFFF white, no text.',
      },
    ],
  };

  fs.writeFileSync(path.join(PUB, 'v363-missing-assets.json'), JSON.stringify(missingReport, null, 2));

  console.log(
    `Packed CAT atlas: ${catAtlas.canvas.width}x${catAtlas.canvas.height} (${(catAtlasBuf.byteLength / 1024).toFixed(1)} KB, ${Object.keys(catAtlas.regions).length} regions)`
  );
  console.log(
    `Packed OWNER atlas: ${ownerAtlas.canvas.width}x${ownerAtlas.canvas.height} (${(ownerAtlasBuf.byteLength / 1024).toFixed(1)} KB, ${Object.keys(ownerAtlas.regions).length} regions)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

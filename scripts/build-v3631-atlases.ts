/**
 * Vet Not V3.6.3.1 — Seamless Joint Sprite Atlas Packer
 *
 * Preserves V3.6.3 atlases untouched for apples-to-apples comparison, and creates
 * enhanced seamless-joint transparent PNG atlases:
 * - public/v3631-cat-sprite-atlas.png  (includes independent facial rig layers + socket-feathered legs + collarless torso)
 * - public/v3631-owner-sprite-atlas.png (includes all 8 hand pose sprites + neck-trimmed heads + sleeve-only seamless arms)
 * - public/v3631-cat-rig.json
 * - public/v3631-owner-rig.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage, type Canvas, type Image } from '@napi-rs/canvas';
import type { CharacterRigSpec, SpriteRegion } from '../src/characters/spriteRig/types';

const ROOT = process.cwd();
const PUB = path.join(ROOT, 'public');

const SRC_CAT_REF = path.join(ROOT, 'assets/character-references/cat-01.png');
const SRC_CAT_PARTS = path.join(ROOT, 'src/assets/images/v363_cat_parts_1796571292429.jpg');
const SRC_CAT_FACIAL = path.join(ROOT, 'src/assets/images/v3631_cat_facial_layers_1796573046374.jpg');
const SRC_OWNER_TURN = path.join(ROOT, 'src/assets/images/v363_owner_turnaround_1796571283346.jpg');
const SRC_OWNER_PARTS = path.join(ROOT, 'src/assets/images/v363_owner_parts_1796571286184.jpg');
const SRC_OWNER_EXPR = path.join(ROOT, 'src/assets/images/v363_owner_expressions_1796571289903.jpg');
const SRC_OWNER_HANDS = path.join(ROOT, 'src/assets/images/v3631_owner_hands_1796573045304.jpg');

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
    maxDim?: number;
    pad?: number;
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

  const isBg = (idx: number): boolean => {
    const r = d[idx],
      g = d[idx + 1],
      b = d[idx + 2];
    if (bg) {
      return Math.hypot(r - bg[0], g - bg[1], b - bg[2]) <= bgDist;
    }
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return 0.299 * r + 0.587 * g + 0.114 * b >= lumThr && maxC - minC <= satThr;
  };

  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let qh = 0,
    qt = 0;

  const push = (x: number, y: number) => {
    if (x < 0 || x >= sw || y < 0 || y >= sh) return;
    const p = y * sw + x;
    if (visited[p] || !isBg(p * 4)) return;
    visited[p] = 1;
    queue[qt++] = p;
  };

  for (let x = 0; x < sw; x++) {
    push(x, 0);
    push(x, sh - 1);
  }
  for (let y = 0; y < sh; y++) {
    push(0, y);
    push(sw - 1, y);
  }
  for (const h of opts.removeInteriorHoles ?? []) {
    const hx = Math.floor(h.nx * sw);
    const hy = Math.floor(h.ny * sh);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) push(hx + dx, hy + dy);
    }
  }

  while (qh < qt) {
    const p = queue[qh++];
    const x = p % sw;
    const y = (p - x) / sw;
    if (x > 0) push(x - 1, y);
    if (x + 1 < sw) push(x + 1, y);
    if (y > 0) push(x, y - 1);
    if (y + 1 < sh) push(x, y + 1);
  }

  for (let p = 0; p < sw * sh; p++) {
    if (visited[p]) d[p * 4 + 3] = 0;
  }

  // Crisp 1px anti-alias de-fringe (preserves razor-sharp #0B2F3A ink lines)
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x;
      if (visited[p]) continue;
      if (!(visited[p - 1] || visited[p + 1] || visited[p - sw] || visited[p + sw])) continue;
      const idx = p * 4;
      const r = d[idx],
        g = d[idx + 1],
        b = d[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 180 && sat < 36) {
        d[idx + 3] = Math.max(0, Math.min(255, Math.round(((245 - lum) / 70) * 255)));
        d[idx] = Math.round(r * 0.45 + 11 * 0.55);
        d[idx + 1] = Math.round(g * 0.45 + 47 * 0.55);
        d[idx + 2] = Math.round(b * 0.45 + 58 * 0.55);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  let minX = sw,
    minY = sh,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (d[(y * sw + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return createCanvas(4, 4);

  const pad = opts.pad ?? 4;
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const maxDim = opts.maxDim ?? 400;
  const scale = Math.max(tw, th) > maxDim ? maxDim / Math.max(tw, th) : 1;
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
 * Apply a crisp directional alpha-feather ONLY inside the joint socket overlap zone
 * (does NOT blur the sprite — keeps 100% outer ink sharpness while eliminating flat cut seams!).
 */
function applyTopSocketFade(src: Canvas, fadeEndFrac: number, preserveDarkOutline = false): Canvas {
  const w = src.width,
    h = src.height;
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const endY = Math.max(1, Math.floor(h * fadeEndFrac));

  for (let y = 0; y < endY; y++) {
    const t = y / endY;
    const smooth = t * t * (3 - 2 * t);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      if (d[idx + 3] === 0) continue;
      if (preserveDarkOutline) {
        const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
        if (lum < 68 && t > 0.35) continue;
      }
      d[idx + 3] = Math.round(d[idx + 3] * smooth);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Trim lower neck stump softly on human expression heads so the chin sits seamlessly
 * on top of the torso's neck at exact reference length (eliminating double-neck seam!).
 */
function applyBottomNeckBlend(src: Canvas, keepFrac: number, fadeSpanFrac = 0.08): Canvas {
  const w = src.width,
    h = src.height;
  const out = createCanvas(w, h);
  const ctx = out.getContext('2d');
  ctx.drawImage(src, 0, 0);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const startY = Math.floor(h * (keepFrac - fadeSpanFrac));
  const endY = Math.floor(h * keepFrac);

  for (let y = startY; y < h; y++) {
    const t = y >= endY ? 0 : 1 - (y - startY) / Math.max(1, endY - startY);
    const smooth = t * t * (3 - 2 * t);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      // Preserve dark brown wavy hair tips on the left/right edges! Only trim center neck skin
      const nx = x / w;
      if (nx < 0.36 || nx > 0.78) continue;
      d[idx + 3] = Math.round(d[idx + 3] * smooth);
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return out;
}

/**
 * Build a clean collarless, legless feline quadruped torso so ONE live articulated
 * teal collar + gold medallion follows the neck bone and 4 independent seamless legs attach cleanly!
 */
function buildCollarlessLeglessCatTorso(fullBody: Canvas): Canvas {
  const w = fullBody.width,
    h = fullBody.height;
  const c = createCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h * 0.44);
  ctx.bezierCurveTo(w * 0.14, h * 0.02, w * 0.62, h * 0.01, w * 0.78, h * 0.16);
  // Clip slightly before the angled baked teal collar on the right so our live collar sits cleanly
  ctx.bezierCurveTo(w * 0.85, h * 0.28, w * 0.87, h * 0.56, w * 0.72, h * 0.62);
  ctx.bezierCurveTo(w * 0.55, h * 0.64, w * 0.48, h * 0.52, w * 0.34, h * 0.54);
  ctx.bezierCurveTo(w * 0.22, h * 0.56, w * 0.12, h * 0.58, w * 0.08, h * 0.44);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(fullBody, 0, 0);
  ctx.restore();

  // Also erase any remaining teal collar pixels (high G+B saturation teal near top-right)
  const id = ctx.getImageData(0, 0, w, h);
  const d = id.data;
  for (let y = 0; y < Math.floor(h * 0.52); y++) {
    for (let x = Math.floor(w * 0.66); x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = d[idx],
        g = d[idx + 1],
        b = d[idx + 2];
      // Teal collar range (#0F766E ~ r:15..80, g:95..155, b:90..150)
      if (g > r + 26 && b > r + 20) {
        d[idx + 3] = 0;
      }
    }
  }
  ctx.putImageData(id, 0, 0);

  let minX = w,
    minY = h,
    maxX = 0,
    maxY = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 20) {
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
 * Trim the attached hand off `owner_arm_straight` right below the petrol teal cuff
 * so ANY of the 8 high-resolution hand pose sprites attaches seamlessly at the wrist!
 */
function buildSleeveOnlyArm(fullArm: Canvas, cuffCutoffFrac = 0.66): Canvas {
  const w = fullArm.width,
    h = fullArm.height;
  const cutY = Math.floor(h * cuffCutoffFrac);
  const out = createCanvas(w, cutY + 4);
  const ctx = out.getContext('2d');
  ctx.drawImage(fullArm, 0, 0, w, cutY, 0, 0, w, cutY);
  // Also softly blend the top 16% interior shoulder cap for seamless sweater stripe continuity
  return applyTopSocketFade(out, 0.16, false);
}

function packAtlas(
  sprites: ExtractedSprite[],
  maxWidth = 1792,
  gap = 10
): { canvas: Canvas; regions: Record<string, SpriteRegion> } {
  const sorted = [...sprites].sort((a, b) => b.canvas.height - a.canvas.height);
  let curX = gap,
    curY = gap,
    rowH = 0,
    usedW = 0;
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

async function main() {
  console.log('Packing V3.6.3.1 seamless-joint sprite atlases...');
  const [catRef, catParts, catFacial, ownerTurn, ownerParts, ownerExpr, ownerHands] =
    await Promise.all([
      loadImage(SRC_CAT_REF),
      loadImage(SRC_CAT_PARTS),
      loadImage(SRC_CAT_FACIAL),
      loadImage(SRC_OWNER_TURN),
      loadImage(SRC_OWNER_PARTS),
      loadImage(SRC_OWNER_EXPR),
      loadImage(SRC_OWNER_HANDS),
    ]);

  const catBg: [number, number, number] = [250, 246, 241];

  // =========================================================================
  // 1. VETNOT_CAT_01 V3.6.3.1 ATLAS (with independent facial rig + seamless legs!)
  // =========================================================================
  const catQuadFull = cropAndRemoveBg(catParts, 0.0, 0.12, 0.47, 0.54, { maxDim: 420 });
  const catFrontLegRaw = cropAndRemoveBg(catParts, 0.31, 0.57, 0.50, 0.97, { maxDim: 280 });
  const catHindLegRaw = cropAndRemoveBg(catParts, 0.52, 0.57, 0.72, 0.97, { maxDim: 280 });

  const catSprites: ExtractedSprite[] = [
    {
      assetId: 'cat_side_torso_seamless',
      sourceFile: 'v363_cat_parts',
      canvas: buildCollarlessLeglessCatTorso(catQuadFull),
      pivotX: 0.48,
      pivotY: 0.54,
      canonicalH: 66,
      category: 'torso',
      view: 'side',
    },
    {
      assetId: 'cat_leg_front_seamless',
      sourceFile: 'v363_cat_parts',
      canvas: applyTopSocketFade(catFrontLegRaw, 0.22, false),
      pivotX: 0.50,
      pivotY: 0.14,
      canonicalH: 70,
      category: 'leg',
      view: 'side',
    },
    {
      assetId: 'cat_leg_hind_seamless',
      sourceFile: 'v363_cat_parts',
      canvas: applyTopSocketFade(catHindLegRaw, 0.24, false),
      pivotX: 0.44,
      pivotY: 0.18,
      canonicalH: 72,
      category: 'leg',
      view: 'side',
    },
    {
      assetId: 'cat_seated_body_34',
      sourceFile: 'v363_cat_parts',
      canvas: cropAndRemoveBg(catParts, 0.72, 0.14, 0.99, 0.56, { maxDim: 360 }),
      pivotX: 0.52,
      pivotY: 0.96,
      canonicalH: 102,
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
      pivotX: 0.84,
      pivotY: 0.62,
      canonicalH: 88,
      category: 'tail',
      view: 'any',
    },
    // INDEPENDENT CAT FACIAL RIG LAYERS (§7)
    {
      assetId: 'cat_rig_head_34_blank',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.02, 0.04, 0.47, 0.50, { maxDim: 360 }),
      pivotX: 0.52,
      pivotY: 0.78,
      canonicalH: 78,
      category: 'head',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'cat_rig_ear_left',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.49, 0.06, 0.72, 0.46, { maxDim: 220 }),
      pivotX: 0.55,
      pivotY: 0.88,
      canonicalH: 44,
      category: 'ear',
      view: 'any',
    },
    {
      assetId: 'cat_rig_ear_right',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.73, 0.06, 0.96, 0.46, { maxDim: 220 }),
      pivotX: 0.45,
      pivotY: 0.88,
      canonicalH: 44,
      category: 'ear',
      view: 'any',
    },
    {
      assetId: 'cat_rig_head_side_blank',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.03, 0.50, 0.47, 0.96, { maxDim: 360 }),
      pivotX: 0.48,
      pivotY: 0.76,
      canonicalH: 76,
      category: 'head',
      view: 'side',
    },
    {
      assetId: 'cat_rig_nose',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.52, 0.65, 0.70, 0.84, { maxDim: 120 }),
      pivotX: 0.50,
      pivotY: 0.50,
      canonicalH: 13,
      category: 'expression',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'cat_rig_mouth_happy',
      sourceFile: 'v3631_cat_facial_layers',
      canvas: cropAndRemoveBg(catFacial, 0.72, 0.63, 0.96, 0.88, { maxDim: 180 }),
      pivotX: 0.50,
      pivotY: 0.25,
      canonicalH: 23,
      category: 'expression',
      view: 'frontThreeQuarter',
    },
    // Preserved reference turnaround & poses
    {
      assetId: 'cat_turn_front',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.318, 0.042, 0.456, 0.214, { bgColor: catBg, bgDist: 28, maxDim: 320 }),
      pivotX: 0.46,
      pivotY: 0.98,
      canonicalH: 170,
      category: 'fullTurnaround',
      view: 'front',
    },
    {
      assetId: 'cat_pose_stretch',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.165, 0.790, 0.348, 0.922, { bgColor: catBg, bgDist: 28, maxDim: 320 }),
      pivotX: 0.50,
      pivotY: 0.96,
      canonicalH: 126,
      category: 'pose',
      view: 'side',
    },
    {
      assetId: 'cat_pose_drink',
      sourceFile: 'cat-01.png',
      canvas: cropAndRemoveBg(catRef, 0.492, 0.818, 0.642, 0.938, { bgColor: catBg, bgDist: 28, maxDim: 320 }),
      pivotX: 0.50,
      pivotY: 0.97,
      canonicalH: 116,
      category: 'pose',
      view: 'side',
    },
  ];

  const catAtlas = packAtlas(catSprites, 1600, 12);
  const catBuf = catAtlas.canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(PUB, 'v3631-cat-sprite-atlas.png'), catBuf);

  // =========================================================================
  // 2. VETNOT_OWNER_FEMALE_01 V3.6.3.1 ATLAS (neck-trimmed heads + sleeve-only + 8 hands!)
  // =========================================================================
  const rawStraightArm = cropAndRemoveBg(ownerParts, 0.04, 0.50, 0.22, 0.96, { maxDim: 320 });
  const rawPetArm = cropAndRemoveBg(ownerParts, 0.26, 0.52, 0.49, 0.90, { maxDim: 320 });
  const rawHeadSide = cropAndRemoveBg(ownerParts, 0.274, 0.01, 0.52, 0.45, { maxDim: 340 });

  const ownerSprites: ExtractedSprite[] = [
    {
      assetId: 'owner_turn_front',
      sourceFile: 'v363_owner_turnaround',
      canvas: cropAndRemoveBg(ownerTurn, 0.01, 0.01, 0.30, 0.99, {
        maxDim: 500,
        removeInteriorHoles: [{ nx: 0.50, ny: 0.72 }],
      }),
      pivotX: 0.50,
      pivotY: 0.985,
      canonicalH: 344,
      category: 'fullTurnaround',
      view: 'front',
    },
    {
      assetId: 'owner_head_side_seamless',
      sourceFile: 'v363_owner_parts',
      canvas: applyBottomNeckBlend(rawHeadSide, 0.88, 0.09),
      pivotX: 0.58,
      pivotY: 0.80,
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
      canonicalH: 124,
      category: 'torso',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'owner_torso_side',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.78, 0.04, 0.98, 0.49, { maxDim: 360 }),
      pivotX: 0.46,
      pivotY: 0.76,
      canonicalH: 128,
      category: 'torso',
      view: 'side',
    },
    {
      assetId: 'owner_sleeve_seamless',
      sourceFile: 'v363_owner_parts',
      canvas: buildSleeveOnlyArm(rawStraightArm, 0.675),
      pivotX: 0.52,
      pivotY: 0.14,
      canonicalH: 82,
      category: 'arm',
      view: 'any',
    },
    {
      assetId: 'owner_arm_straight_seamless',
      sourceFile: 'v363_owner_parts',
      canvas: applyTopSocketFade(rawStraightArm, 0.18, false),
      pivotX: 0.52,
      pivotY: 0.12,
      canonicalH: 120,
      category: 'arm',
      view: 'any',
    },
    {
      assetId: 'owner_arm_petting_seamless',
      sourceFile: 'v363_owner_parts',
      canvas: applyTopSocketFade(rawPetArm, 0.18, false),
      pivotX: 0.46,
      pivotY: 0.16,
      canonicalH: 108,
      category: 'arm',
      view: 'any',
    },
    {
      assetId: 'owner_legs_34',
      sourceFile: 'v363_owner_parts',
      canvas: cropAndRemoveBg(ownerParts, 0.52, 0.50, 0.79, 0.99, {
        maxDim: 380,
        removeInteriorHoles: [{ nx: 0.50, ny: 0.55 }],
      }),
      pivotX: 0.50,
      pivotY: 0.06,
      canonicalH: 166,
      category: 'leg',
      view: 'frontThreeQuarter',
    },
    {
      assetId: 'owner_leg_side_seamless',
      sourceFile: 'v363_owner_parts',
      canvas: applyTopSocketFade(
        cropAndRemoveBg(ownerParts, 0.81, 0.50, 0.98, 0.99, { maxDim: 380 }),
        0.10,
        true
      ),
      pivotX: 0.44,
      pivotY: 0.08,
      canonicalH: 166,
      category: 'leg',
      view: 'side',
    },
  ];

  // 6 neck-blended 3/4 expression heads (NO double-neck giraffe seam!)
  const exprDefs: Array<[string, string, number, number, number, number]> = [
    ['owner_expr_happy', 'happy', 0.00, 0.00, 0.33, 0.49],
    ['owner_expr_curious', 'curious', 0.33, 0.00, 0.66, 0.49],
    ['owner_expr_surprised', 'surprised', 0.66, 0.00, 1.00, 0.49],
    ['owner_expr_worried', 'worried', 0.00, 0.50, 0.33, 1.00],
    ['owner_expr_relaxed', 'relaxed', 0.33, 0.50, 0.66, 1.00],
    ['owner_expr_serious', 'serious', 0.66, 0.50, 1.00, 1.00],
  ];
  for (const [id, key, x0, y0, x1, y1] of exprDefs) {
    const raw = cropAndRemoveBg(ownerExpr, x0, y0, x1, y1, { maxDim: 310 });
    ownerSprites.push({
      assetId: id,
      sourceFile: 'v363_owner_expressions',
      canvas: applyBottomNeckBlend(raw, 0.86, 0.09),
      pivotX: 0.58,
      pivotY: 0.78,
      canonicalH: 112,
      category: 'expression',
      view: 'frontThreeQuarter',
      expressionKey: key,
    });
  }

  // ALL 8 HIGH-FIDELITY ISOLATED HAND POSES (§10)
  const handDefs: Array<[string, number, number, number, number, number, number]> = [
    ['owner_hand_relaxed', 0.00, 0.04, 0.25, 0.44, 0.12, 0.72],
    ['owner_hand_openPalm', 0.25, 0.04, 0.50, 0.44, 0.12, 0.72],
    ['owner_hand_pointing', 0.50, 0.04, 0.75, 0.44, 0.12, 0.62],
    ['owner_hand_doorHandleGrip', 0.75, 0.04, 1.00, 0.44, 0.12, 0.72],
    ['owner_hand_petting', 0.00, 0.52, 0.25, 0.94, 0.10, 0.28],
    ['owner_hand_holdingBowl', 0.25, 0.52, 0.50, 0.94, 0.12, 0.72],
    ['owner_hand_holdingAnimal', 0.50, 0.52, 0.75, 0.94, 0.12, 0.72],
    ['owner_hand_holdingObject', 0.75, 0.52, 1.00, 0.94, 0.12, 0.62],
  ];
  for (const [id, x0, y0, x1, y1, px, py] of handDefs) {
    ownerSprites.push({
      assetId: id,
      sourceFile: 'v3631_owner_hands',
      canvas: cropAndRemoveBg(ownerHands, x0, y0, x1, y1, { maxDim: 220 }),
      pivotX: px,
      pivotY: py,
      canonicalH: 30,
      category: 'arm',
      view: 'any',
    });
  }

  const ownerAtlas = packAtlas(ownerSprites, 1664, 12);
  const ownerBuf = ownerAtlas.canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(PUB, 'v3631-owner-sprite-atlas.png'), ownerBuf);

  // Update lightweight V3.6.3.1 rig specs referencing the new seamless atlases
  const baseCatRig = JSON.parse(fs.readFileSync(path.join(PUB, 'v363-cat-rig.json'), 'utf8')) as CharacterRigSpec;
  const baseOwnerRig = JSON.parse(fs.readFileSync(path.join(PUB, 'v363-owner-rig.json'), 'utf8')) as CharacterRigSpec;

  const v3631CatRig = {
    ...baseCatRig,
    version: '3.6.3' as const,
    generatedAt: new Date().toISOString(),
    atlasPath: '/v3631-cat-sprite-atlas.png',
    atlasWidth: catAtlas.canvas.width,
    atlasHeight: catAtlas.canvas.height,
    atlasBytes: catBuf.byteLength,
    regions: catAtlas.regions,
  };
  const v3631OwnerRig = {
    ...baseOwnerRig,
    version: '3.6.3' as const,
    generatedAt: new Date().toISOString(),
    atlasPath: '/v3631-owner-sprite-atlas.png',
    atlasWidth: ownerAtlas.canvas.width,
    atlasHeight: ownerAtlas.canvas.height,
    atlasBytes: ownerBuf.byteLength,
    regions: ownerAtlas.regions,
  };

  fs.writeFileSync(path.join(PUB, 'v3631-cat-rig.json'), JSON.stringify(v3631CatRig, null, 2));
  fs.writeFileSync(path.join(PUB, 'v3631-owner-rig.json'), JSON.stringify(v3631OwnerRig, null, 2));

  console.log(
    `V3.6.3.1 CAT atlas: ${catAtlas.canvas.width}x${catAtlas.canvas.height} (${(catBuf.byteLength / 1024).toFixed(1)} KB, ${Object.keys(catAtlas.regions).length} regions)`
  );
  console.log(
    `V3.6.3.1 OWNER atlas: ${ownerAtlas.canvas.width}x${ownerAtlas.canvas.height} (${(ownerBuf.byteLength / 1024).toFixed(1)} KB, ${Object.keys(ownerAtlas.regions).length} regions)`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

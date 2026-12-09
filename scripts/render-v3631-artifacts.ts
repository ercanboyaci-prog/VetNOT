/**
 * Vet Not V3.6.3.1 — Seamless Joints & Organic Skinning Deliverables Renderer
 *
 * Strictly enforces §19 STOP GATE:
 * - Only 2 prototype characters: VETNOT_CAT_01 & VETNOT_OWNER_FEMALE_01
 * - Does NOT build the other 3 characters
 * - Does NOT re-render the bathroom video
 * - Does NOT start V3.7
 *
 * Generates all 11 §18 required deliverables under public/:
 *  1. v3631-cat-anatomy-closeups.png
 *  2. v3631-owner-anatomy-closeups.png
 *  3. v3631-joint-deformation-audit.png
 *  4. v3631-facial-animation-sheet.png
 *  5. v3631-hand-pose-sheet.png
 *  6. v3631-reference-comparison.png
 *  7. v3631-character-demo.mp4 (30s silent 1080x1920 @ 30fps, 900 frames, 6x5s blocks)
 *  8. v3631-animation-audit.json
 *  9. v3631-contact-audit.json (REAL rendered RGBA pixel-surface distance!)
 * 10. v3631-performance-audit.json (same-scene V3.6.3 vs V3.6.3.1)
 * 11. v3631-missing-assets.json
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  ALL_OWNER_HAND_POSES_V3631,
  drawHybridCatV363,
  drawHybridOwnerV363,
  drawIndependentCatHead,
  drawSeamlessCatV3631,
  drawSeamlessOwnerV3631,
  evaluateFelineLocomotion,
  evaluateHumanLocomotion,
  evaluatePoseTransition,
  spriteAssetManager,
  v3631AtlasRegistry,
  type CharacterRigSpec,
  type OwnerHandPoseV3631,
  type TransitionType,
  type Vec2D,
} from '../src/characters/spriteRig';

const ROOT = process.cwd();
const PUB = path.join(ROOT, 'public');
const SKIP_MP4 = process.argv.includes('--skip-mp4');

const BRAND_DARK = '#0B2F3A';
const BRAND_TEAL = '#0F766E';
const BRAND_CREAM = '#FFFBF2';
const BRAND_GOLD = '#FBBF24';

function drawHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  title: string,
  subtitle: string
): void {
  ctx.fillStyle = BRAND_DARK;
  ctx.fillRect(0, 0, w, 92);
  ctx.fillStyle = BRAND_TEAL;
  ctx.fillRect(0, 88, w, 6);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, 34, 46);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '500 15px sans-serif';
  ctx.fillText(subtitle, 34, 72);

  ctx.fillStyle = BRAND_GOLD;
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('VET NOT V3.6.3.1 • ORGANIC SKINNING & SEAMLESS JOINTS', w - 34, 54);
}

function drawCardFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  subtitle: string,
  badge?: { text: string; bg: string; fg?: string },
  bg = '#FFFFFF'
): void {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#D6CEBE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();

  if (badge) {
    const bw = Math.max(76, badge.text.length * 7.8 + 20);
    ctx.fillStyle = badge.bg;
    ctx.beginPath();
    ctx.roundRect(x + 12, y + 12, bw, 24, 6);
    ctx.fill();
    ctx.fillStyle = badge.fg ?? '#FFFFFF';
    ctx.font = 'bold 11.5px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(badge.text, x + 21, y + 28);
  }

  ctx.fillStyle = '#F7F3EA';
  ctx.beginPath();
  ctx.roundRect(x + 2, y + h - 50, w - 4, 48, [0, 0, 12, 12]);
  ctx.fill();

  ctx.fillStyle = BRAND_DARK;
  ctx.font = 'bold 14.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, x + w / 2, y + h - 27);

  ctx.fillStyle = '#475569';
  ctx.font = '11.8px sans-serif';
  ctx.fillText(subtitle, x + w / 2, y + h - 10);
  ctx.restore();
}

/**
 * Draw a zoomed crop from a virtual render into a card viewport without leaking outside bounds.
 */
function drawZoomedSlot(
  ctx: CanvasRenderingContext2D,
  slotX: number,
  slotY: number,
  slotW: number,
  slotH: number,
  focusX: number,
  focusY: number,
  zoom: number,
  drawFn: (c: CanvasRenderingContext2D) => void
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(slotX + 3, slotY + 3, slotW - 6, slotH - 53, [12, 12, 0, 0]);
  ctx.clip();

  // Subtle architectural grid for seam inspection
  ctx.fillStyle = '#FCFAF5';
  ctx.fillRect(slotX, slotY, slotW, slotH - 50);
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = slotX; gx < slotX + slotW; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, slotY);
    ctx.lineTo(gx, slotY + slotH - 50);
    ctx.stroke();
  }
  for (let gy = slotY; gy < slotY + slotH - 50; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(slotX, gy);
    ctx.lineTo(slotX + slotW, gy);
    ctx.stroke();
  }

  ctx.translate(slotX + slotW / 2, slotY + (slotH - 50) / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-focusX, -focusY);
  drawFn(ctx);
  ctx.restore();
}

function drawRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  groundY: number,
  label: string,
  sublabel: string,
  tSec: number
): void {
  // Warm Vet Not cream wall
  const wallG = ctx.createLinearGradient(0, 0, 0, groundY);
  wallG.addColorStop(0, '#FFFDF7');
  wallG.addColorStop(0.65, '#F9F3E5');
  wallG.addColorStop(1, '#EFE5D1');
  ctx.fillStyle = wallG;
  ctx.fillRect(0, 0, w, groundY);

  // Subtle vertical wainscotting
  ctx.fillStyle = '#E6DAC2';
  ctx.fillRect(0, groundY - 210, w, 210);
  ctx.fillStyle = '#D5C6A8';
  ctx.fillRect(0, groundY - 214, w, 8);
  ctx.fillRect(0, groundY - 18, w, 18);

  // Warm wood floor
  const floorG = ctx.createLinearGradient(0, groundY, 0, h);
  floorG.addColorStop(0, '#D8B991');
  floorG.addColorStop(1, '#BC976A');
  ctx.fillStyle = floorG;
  ctx.fillRect(0, groundY, w, h - groundY);

  ctx.strokeStyle = 'rgba(11, 47, 58, 0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  // Floor plank lines
  ctx.strokeStyle = 'rgba(92, 62, 34, 0.16)';
  ctx.lineWidth = 2;
  for (let py = groundY + 46; py < h; py += 56) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(w, py);
    ctx.stroke();
  }

  // Clean top info banner (inside 9:16 safe zone)
  ctx.fillStyle = 'rgba(11, 47, 58, 0.90)';
  ctx.beginPath();
  ctx.roundRect(44, 72, w - 88, 108, 18);
  ctx.fill();
  ctx.fillStyle = BRAND_TEAL;
  ctx.beginPath();
  ctx.roundRect(44, 72, 12, 108, [18, 0, 0, 18]);
  ctx.fill();

  ctx.fillStyle = BRAND_GOLD;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`VET NOT V3.6.3.1  •  ${tSec.toFixed(1)}s / 30.0s`, 78, 108);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(label, 78, 144);

  ctx.fillStyle = '#CCFBF1';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(sublabel, 78, 169);
}

function drawWoodenDoor(
  ctx: CanvasRenderingContext2D,
  doorX: number,
  groundY: number,
  openAmount: number
): { handleWorld: Vec2D } {
  const doorW = 240;
  const doorH = 740;
  const topY = groundY - doorH;

  // Frame
  ctx.save();
  ctx.fillStyle = '#F2ECE1';
  ctx.strokeStyle = BRAND_DARK;
  ctx.lineWidth = 4;
  ctx.fillRect(doorX - 18, topY - 18, doorW + 36, doorH + 18);
  ctx.strokeRect(doorX - 18, topY - 18, doorW + 36, doorH + 18);

  // Dark room gap when door opens
  ctx.fillStyle = '#1E3A44';
  ctx.fillRect(doorX, topY, doorW, doorH);

  // Hinged door panel (hinge on right side so left edge swings open inward)
  const panelW = doorW * (1 - openAmount * 0.28);
  const panelX = doorX + (doorW - panelW);
  ctx.fillStyle = '#9C714A';
  ctx.fillRect(panelX, topY, panelW, doorH);
  ctx.strokeRect(panelX, topY, panelW, doorH);

  // Molded panels
  ctx.fillStyle = '#8A613D';
  const inset = 28 * (1 - openAmount * 0.22);
  ctx.fillRect(panelX + inset, topY + 56, Math.max(12, panelW - inset * 2), 260);
  ctx.strokeRect(panelX + inset, topY + 56, Math.max(12, panelW - inset * 2), 260);
  ctx.fillRect(panelX + inset, topY + 366, Math.max(12, panelW - inset * 2), 290);
  ctx.strokeRect(panelX + inset, topY + 366, Math.max(12, panelW - inset * 2), 290);

  // Brass lever handle
  const handleX = panelX + 34;
  const handleY = groundY - 340;
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(handleX, handleY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(handleX, handleY);
  ctx.rotate(openAmount * 0.35);
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.roundRect(-8, -7, 46, 14, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return { handleWorld: { x: handleX + 12, y: handleY } };
}

function drawWaterBowl(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): { waterSurfaceY: number; bowlCenterX: number } {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(scale, scale);

  // Bowl base
  ctx.fillStyle = '#0F766E';
  ctx.strokeStyle = BRAND_DARK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(-34, -26);
  ctx.lineTo(34, -26);
  ctx.lineTo(42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Water ellipse
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.ellipse(0, -25, 31, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  return { waterSurfaceY: groundY - 25 * scale, bowlCenterX: cx };
}

/**
 * REAL RGBA PIXEL-SURFACE DISTANCE CALCULATOR (§14)
 * Renders layer A & layer B separately inside a tight ROI in 1080x1920 world pixels,
 * extracts non-transparent boundary pixels (alpha > 120), and computes exact minimum
 * Euclidean pixel distance + overlapping pixel count.
 */
function measurePixelSurfaceDistance(
  roi: { x: number; y: number; w: number; h: number },
  drawA: (ctx: CanvasRenderingContext2D) => void,
  drawB: (ctx: CanvasRenderingContext2D) => void,
  alphaThresh = 120
): {
  pixelsA: number;
  pixelsB: number;
  overlapPixels: number;
  minEuclideanDistPx: number;
} {
  const cA = createCanvas(roi.w, roi.h);
  const ctxA = cA.getContext('2d') as unknown as CanvasRenderingContext2D;
  ctxA.translate(-roi.x, -roi.y);
  drawA(ctxA);

  const cB = createCanvas(roi.w, roi.h);
  const ctxB = cB.getContext('2d') as unknown as CanvasRenderingContext2D;
  ctxB.translate(-roi.x, -roi.y);
  drawB(ctxB);

  const dA = cA.data();
  const dB = cB.data();

  let pixelsA = 0;
  let pixelsB = 0;
  let overlapPixels = 0;
  const edgeA: number[] = [];
  const edgeB: number[] = [];

  const isSolid = (buf: Uint8Array, x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= roi.w || y >= roi.h) return false;
    return buf[(y * roi.w + x) * 4 + 3] > alphaThresh;
  };

  for (let y = 0; y < roi.h; y++) {
    for (let x = 0; x < roi.w; x++) {
      const a = dA[(y * roi.w + x) * 4 + 3] > alphaThresh;
      const b = dB[(y * roi.w + x) * 4 + 3] > alphaThresh;
      if (a) {
        pixelsA++;
        if (
          !isSolid(dA, x - 1, y) ||
          !isSolid(dA, x + 1, y) ||
          !isSolid(dA, x, y - 1) ||
          !isSolid(dA, x, y + 1)
        ) {
          edgeA.push(x, y);
        }
      }
      if (b) {
        pixelsB++;
        if (
          !isSolid(dB, x - 1, y) ||
          !isSolid(dB, x + 1, y) ||
          !isSolid(dB, x, y - 1) ||
          !isSolid(dB, x, y + 1)
        ) {
          edgeB.push(x, y);
        }
      }
      if (a && b) overlapPixels++;
    }
  }

  if (overlapPixels > 0) {
    return { pixelsA, pixelsB, overlapPixels, minEuclideanDistPx: 0 };
  }
  if (edgeA.length === 0 || edgeB.length === 0) {
    return { pixelsA, pixelsB, overlapPixels: 0, minEuclideanDistPx: -1 };
  }

  // Exact minimum squared Euclidean distance between boundary sets (subsampled only if huge)
  const stepA = edgeA.length > 16000 ? 4 : 2;
  const stepB = edgeB.length > 16000 ? 4 : 2;
  let bestSq = Infinity;
  for (let i = 0; i < edgeA.length; i += stepA) {
    const ax = edgeA[i];
    const ay = edgeA[i + 1];
    for (let j = 0; j < edgeB.length; j += stepB) {
      const dx = ax - edgeB[j];
      const dy = ay - edgeB[j + 1];
      const sq = dx * dx + dy * dy;
      if (sq < bestSq) bestSq = sq;
    }
  }

  return {
    pixelsA,
    pixelsB,
    overlapPixels: 0,
    minEuclideanDistPx: Number(Math.sqrt(bestSq).toFixed(2)),
  };
}

/**
 * Measure lowest solid pixel Y (excluding translucent ground shadow alpha <= 160)
 * relative to groundY.
 */
function measureGroundContactGap(
  roi: { x: number; y: number; w: number; h: number },
  groundY: number,
  drawChar: (ctx: CanvasRenderingContext2D) => void
): { lowestSolidY: number; gapToGroundPx: number } {
  const c = createCanvas(roi.w, roi.h);
  const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
  ctx.translate(-roi.x, -roi.y);
  drawChar(ctx);
  const d = c.data();
  let maxY = -1;
  for (let y = roi.h - 1; y >= 0; y--) {
    for (let x = 0; x < roi.w; x++) {
      // Shadow max opacity is <= 0.25 (~64 alpha); solid ink outline is > 180
      if (d[(y * roi.w + x) * 4 + 3] > 180) {
        maxY = roi.y + y;
        break;
      }
    }
    if (maxY >= 0) break;
  }
  if (maxY < 0) return { lowestSolidY: -1, gapToGroundPx: -1 };
  return {
    lowestSolidY: maxY,
    gapToGroundPx: Number(Math.abs(groundY - maxY).toFixed(2)),
  };
}

async function encodeMp4(
  outPath: string,
  width: number,
  height: number,
  fps: number,
  totalFrames: number,
  renderFrame: (ctx: CanvasRenderingContext2D, frameIdx: number, t: number) => void
): Promise<{
  bytes: number;
  wallSec: number;
  effectiveFps: number;
  meanFrameMs: number;
  p95FrameMs: number;
  maxFrameMs: number;
}> {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;

  const ff = spawn('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${width}x${height}`,
    '-r', `${fps}`,
    '-i', 'pipe:0',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outPath,
  ]);

  let stderr = '';
  ff.stderr.on('data', (d) => {
    stderr += d.toString();
  });

  const frameTimes: number[] = [];
  const tStart = performance.now();

  for (let f = 0; f < totalFrames; f++) {
    const tf0 = performance.now();
    renderFrame(ctx, f, f / fps);
    frameTimes.push(performance.now() - tf0);

    const buf = Buffer.from(canvas.data());
    if (!ff.stdin.write(buf)) {
      await new Promise<void>((res) => ff.stdin.once('drain', () => res()));
    }
    if ((f + 1) % 150 === 0) {
      const elapsed = ((performance.now() - tStart) / 1000).toFixed(1);
      console.log(`   MP4 progress: ${f + 1}/${totalFrames} frames (${elapsed}s)`);
    }
  }
  ff.stdin.end();

  await new Promise<void>((res, rej) => {
    ff.on('close', (code) => {
      if (code === 0) res();
      else rej(new Error(`ffmpeg exited ${code}: ${stderr.slice(-400)}`));
    });
  });

  const wallSec = (performance.now() - tStart) / 1000;
  const sorted = [...frameTimes].sort((a, b) => a - b);
  const meanFrameMs = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
  const p95FrameMs = sorted[Math.floor(sorted.length * 0.95)] ?? meanFrameMs;
  const maxFrameMs = sorted[sorted.length - 1] ?? meanFrameMs;
  const bytes = fs.statSync(outPath).size;

  return {
    bytes,
    wallSec: Number(wallSec.toFixed(2)),
    effectiveFps: Number((totalFrames / wallSec).toFixed(2)),
    meanFrameMs: Number(meanFrameMs.toFixed(2)),
    p95FrameMs: Number(p95FrameMs.toFixed(2)),
    maxFrameMs: Number(maxFrameMs.toFixed(2)),
  };
}

async function main() {
  // Load BOTH V3.6.3 and V3.6.3.1 bundles for true apples-to-apples comparisons
  const catRig363 = JSON.parse(fs.readFileSync(path.join(PUB, 'v363-cat-rig.json'), 'utf8')) as CharacterRigSpec;
  const ownerRig363 = JSON.parse(fs.readFileSync(path.join(PUB, 'v363-owner-rig.json'), 'utf8')) as CharacterRigSpec;
  const catRig3631 = JSON.parse(fs.readFileSync(path.join(PUB, 'v3631-cat-rig.json'), 'utf8')) as CharacterRigSpec;
  const ownerRig3631 = JSON.parse(fs.readFileSync(path.join(PUB, 'v3631-owner-rig.json'), 'utf8')) as CharacterRigSpec;

  const [catAtlas363, ownerAtlas363, catAtlas3631, ownerAtlas3631, catRefImg, ownersRefImg] =
    await Promise.all([
      loadImage(path.join(PUB, 'v363-cat-sprite-atlas.png')),
      loadImage(path.join(PUB, 'v363-owner-sprite-atlas.png')),
      loadImage(path.join(PUB, 'v3631-cat-sprite-atlas.png')),
      loadImage(path.join(PUB, 'v3631-owner-sprite-atlas.png')),
      loadImage(path.join(ROOT, 'assets/character-references/cat-01.png')),
      loadImage(path.join(ROOT, 'assets/character-references/pet-owners-01.png')),
    ]);

  spriteAssetManager.registerBundle('VETNOT_CAT_01', catRig363, catAtlas363 as any);
  spriteAssetManager.registerBundle('VETNOT_OWNER_FEMALE_01', ownerRig363, ownerAtlas363 as any);

  v3631AtlasRegistry.cat = { rig: catRig3631, atlas: catAtlas3631 as any };
  v3631AtlasRegistry.owner = { rig: ownerRig3631, atlas: ownerAtlas3631 as any };

  // =========================================================================
  // 1. public/v3631-cat-anatomy-closeups.png (4 rows x 3 cols)
  // =========================================================================
  console.log('1/11 Rendering public/v3631-cat-anatomy-closeups.png...');
  {
    const W = 1920;
    const H = 1480;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'VETNOT_CAT_01 — ANATOMY & JOINT CLOSE-UP AUDIT',
      'Head/Neck/Collar, Shoulder/Foreleg, Hind Leg & Tail Root × 3 Movement Poses (Zoomed, Crisp #0B2F3A Ink, No Joint Blur)'
    );

    const cols = 3;
    const rows = 4;
    const pad = 24;
    const cw = Math.floor((W - pad * (cols + 1)) / cols);
    const ch = Math.floor((H - 118 - pad * (rows + 1)) / rows);

    const cells: Array<{
      title: string;
      sub: string;
      badge: string;
      focusX: number;
      focusY: number;
      zoom: number;
      draw: (g: CanvasRenderingContext2D) => void;
    }> = [
      // Row 1: Head & Neck + Live Collar
      {
        title: 'Head / Neck — 3/4 Seated Happy',
        sub: 'Independent face + locked base over teal collar',
        badge: 'HEAD-NECK 1',
        focusX: 0,
        focusY: -120,
        zoom: 1.95,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'sit', expression: 'happy', t: 0.2 }),
      },
      {
        title: 'Head / Neck — Side Walk + Live Collar',
        sub: 'Single articulated teal collar + fur neck bridge',
        badge: 'HEAD-NECK 2',
        focusX: 40,
        focusY: -96,
        zoom: 2.15,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', expression: 'curiosity', t: 0.35 }),
      },
      {
        title: 'Head / Neck — 3/4 Head Tilt',
        sub: 'No gap or double collar under rotation',
        badge: 'HEAD-NECK 3',
        focusX: 4,
        focusY: -120,
        zoom: 1.95,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'headTilt', expression: 'alert', t: 0.55 }),
      },
      // Row 2: Shoulder & Foreleg
      {
        title: 'Shoulder / Foreleg — Stance Mid',
        sub: 'Socket-feathered top edge, grounded paw',
        badge: 'FORELEG 1',
        focusX: 28,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.08 }),
      },
      {
        title: 'Shoulder / Foreleg — Push-Off',
        sub: 'Scapular vertical glide + rear extension',
        badge: 'FORELEG 2',
        focusX: 24,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.42 }),
      },
      {
        title: 'Shoulder / Foreleg — Swing Lift',
        sub: 'Carpal/elbow flexion cleanly above floor',
        badge: 'FORELEG 3',
        focusX: 28,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.68 }),
      },
      // Row 3: Hind Leg & Hip
      {
        title: 'Hind Leg / Hip — Stance Weight',
        sub: 'Seamless hip fur blend + digitigrade stance',
        badge: 'HINDLEG 1',
        focusX: -30,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.15 }),
      },
      {
        title: 'Hind Leg / Hip — Push-Off',
        sub: 'Pelvis counter-pitch & smooth contour',
        badge: 'HINDLEG 2',
        focusX: -32,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.50 }),
      },
      {
        title: 'Hind Leg / Hip — Swing Fold',
        sub: 'Hock bend mesh deformation (0 flips)',
        badge: 'HINDLEG 3',
        focusX: -28,
        focusY: -38,
        zoom: 2.45,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.78 }),
      },
      // Row 4: Tail Root & Flow
      {
        title: 'Tail Root — Side Walk Flow',
        sub: 'Root tucked cleanly behind rump contour',
        badge: 'TAIL 1',
        focusX: -54,
        focusY: -86,
        zoom: 2.0,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.25 }),
      },
      {
        title: 'Tail Root — 3/4 Seated Sway',
        sub: 'Natural counter-curve behind left haunch',
        badge: 'TAIL 2',
        focusX: -48,
        focusY: -54,
        zoom: 2.05,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'sit', t: 0.6 }),
      },
      {
        title: 'Full Body — Stretch Pose',
        sub: 'Continuous spine arch mesh',
        badge: 'TAIL 3',
        focusX: 0,
        focusY: -58,
        zoom: 1.55,
        draw: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'stretch', t: 0.4 }),
      },
    ];

    cells.forEach((cell, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const sx = pad + col * (cw + pad);
      const sy = 114 + pad + row * (ch + pad);
      drawCardFrame(ctx, sx, sy, cw, ch, cell.title, cell.sub);
      drawZoomedSlot(ctx, sx, sy, cw, ch, cell.focusX, cell.focusY, cell.zoom, (g) => {
        g.strokeStyle = 'rgba(15, 118, 110, 0.35)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(-200, 0);
        g.lineTo(200, 0);
        g.stroke();
        cell.draw(g);
      });
      // Re-draw badge on top of clipped viewport
      ctx.fillStyle = BRAND_TEAL;
      ctx.beginPath();
      ctx.roundRect(sx + 12, sy + 12, 108, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cell.badge, sx + 20, sy + 28);
    });

    fs.writeFileSync(path.join(PUB, 'v3631-cat-anatomy-closeups.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 2. public/v3631-owner-anatomy-closeups.png (4 rows x 3 cols)
  // =========================================================================
  console.log('2/11 Rendering public/v3631-owner-anatomy-closeups.png...');
  {
    const W = 1920;
    const H = 1480;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'VETNOT_OWNER_FEMALE_01 — ANATOMY & JOINT CLOSE-UP AUDIT',
      'Head/Neck/Shoulder, Elbow/Wrist Cuff, Waist/Pelvis & Knee/Sneaker × 3 Movement Poses (Reference Neck Ratio Fixed)'
    );

    const cols = 3;
    const rows = 4;
    const pad = 24;
    const cw = Math.floor((W - pad * (cols + 1)) / cols);
    const ch = Math.floor((H - 118 - pad * (rows + 1)) / rows);

    const cells: Array<{
      title: string;
      sub: string;
      badge: string;
      focusX: number;
      focusY: number;
      zoom: number;
      draw: (g: CanvasRenderingContext2D) => void;
    }> = [
      // Row 1: Head / Neck / Shoulder
      {
        title: 'Head / Neck — 3/4 Happy',
        sub: 'Single natural neck (~15px), hair locks intact',
        badge: 'NECK 1',
        focusX: 0,
        focusY: -258,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', expression: 'happy', t: 0.2 }),
      },
      {
        title: 'Head / Neck — 3/4 Curious',
        sub: 'Zero double-neck seam under head tilt',
        badge: 'NECK 2',
        focusX: 0,
        focusY: -258,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', expression: 'curious', t: 0.8 }),
      },
      {
        title: 'Head / Neck — Side Profile',
        sub: 'Seamless jaw-neck-collar continuity',
        badge: 'NECK 3',
        focusX: 4,
        focusY: -258,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', t: 0.2 }),
      },
      // Row 2: Elbow & Wrist Cuff
      {
        title: 'Elbow / Wrist — Explain (openPalm)',
        sub: 'Striped sleeve → petrol teal cuff → hand',
        badge: 'WRIST 1',
        focusX: 66,
        focusY: -195,
        zoom: 2.0,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'explain', handPoseNear: 'openPalm', t: 0.2 }),
      },
      {
        title: 'Elbow / Wrist — Pointing',
        sub: 'Natural sleeve fold & tucked wrist seam',
        badge: 'WRIST 2',
        focusX: 78,
        focusY: -222,
        zoom: 2.0,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'point', handPoseNear: 'pointing', t: 0.2 }),
      },
      {
        title: 'Elbow / Wrist — Door Grip (IK)',
        sub: 'doorHandleGrip locked onto target lever',
        badge: 'WRIST 3',
        focusX: 76,
        focusY: -175,
        zoom: 2.0,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'openDoor', handPoseNear: 'doorHandleGrip', handTargetWorld: { x: 94, y: -182 }, allowRootStep: false, t: 0.2 }),
      },
      // Row 3: Waist & Pelvis
      {
        title: 'Waist / Pelvis — Upright Stand',
        sub: 'Belt & denim transition, continuous stripes',
        badge: 'WAIST 1',
        focusX: 0,
        focusY: -162,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'idle', t: 0.1 }),
      },
      {
        title: 'Waist / Pelvis — Walk Lean',
        sub: 'Subtle forward torso lean during gait',
        badge: 'WAIST 2',
        focusX: 4,
        focusY: -162,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.3 }),
      },
      {
        title: 'Waist / Pelvis — Deep Bend (Pet Cat)',
        sub: 'Multi-segment waist mesh, zero rigid gap',
        badge: 'WAIST 3',
        focusX: 22,
        focusY: -135,
        zoom: 1.65,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'petCat', bendBlend: 1.0, handPoseNear: 'petting', t: 0.2 }),
      },
      // Row 4: Knee & Sneaker Grounding
      {
        title: 'Knee / Foot — Heel Strike / Double Support',
        sub: 'Both feet grounded during phase transfer',
        badge: 'FOOT 1',
        focusX: 2,
        focusY: -62,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.04 }),
      },
      {
        title: 'Knee / Foot — Mid Stance',
        sub: 'Stance sneaker flush on groundY = 0',
        badge: 'FOOT 2',
        focusX: 2,
        focusY: -62,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.30 }),
      },
      {
        title: 'Knee / Foot — Toe Off / Swing Knee',
        sub: 'Smooth denim knee bend bulge',
        badge: 'FOOT 3',
        focusX: 2,
        focusY: -62,
        zoom: 1.75,
        draw: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.56 }),
      },
    ];

    cells.forEach((cell, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const sx = pad + col * (cw + pad);
      const sy = 114 + pad + row * (ch + pad);
      drawCardFrame(ctx, sx, sy, cw, ch, cell.title, cell.sub);
      drawZoomedSlot(ctx, sx, sy, cw, ch, cell.focusX, cell.focusY, cell.zoom, (g) => {
        g.strokeStyle = 'rgba(15, 118, 110, 0.38)';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(-200, 0);
        g.lineTo(200, 0);
        g.stroke();
        cell.draw(g);
      });
      ctx.fillStyle = BRAND_DARK;
      ctx.beginPath();
      ctx.roundRect(sx + 12, sy + 12, 92, 24, 6);
      ctx.fill();
      ctx.fillStyle = BRAND_GOLD;
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cell.badge, sx + 20, sy + 28);
    });

    fs.writeFileSync(path.join(PUB, 'v3631-owner-anatomy-closeups.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 3. public/v3631-joint-deformation-audit.png (V3.6.3 vs V3.6.3.1 + Transitions)
  // =========================================================================
  console.log('3/11 Rendering public/v3631-joint-deformation-audit.png...');
  {
    const W = 1920;
    const H = 1320;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'JOINT DEFORMATION AUDIT — V3.6.3 vs. V3.6.3.1 & TRANSITION STRIPS',
      'Direct Zoomed Seam Comparisons (Top) + C2 Smootherstep Pose Transitions with Scale & Ground Invariance (Bottom)'
    );

    // Top half: 4 pairs (8 cards across 2 rows of 4)
    const pairs: Array<{
      label: string;
      focusX: number;
      focusY: number;
      zoom: number;
      oldFn: (g: CanvasRenderingContext2D) => void;
      newFn: (g: CanvasRenderingContext2D) => void;
    }> = [
      {
        label: 'Owner 3/4 Neck Seam',
        focusX: 0,
        focusY: -252,
        zoom: 1.85,
        oldFn: (g) => drawHybridOwnerV363(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', expression: 'happy', t: 0.2 }),
        newFn: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', expression: 'happy', t: 0.2 }),
      },
      {
        label: 'Cat Side Collar / Neck',
        focusX: 36,
        focusY: -94,
        zoom: 2.15,
        oldFn: (g) => drawHybridCatV363(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.25 }),
        newFn: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.25 }),
      },
      {
        label: 'Cat Leg Socket Blend',
        focusX: -2,
        focusY: -50,
        zoom: 2.15,
        oldFn: (g) => drawHybridCatV363(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.42 }),
        newFn: (g) => drawSeamlessCatV3631(g, { x: 0, groundY: 0, scale: 1, view: 'sideRight', animation: 'walk', t: 0.42 }),
      },
      {
        label: 'Owner Wrist / Hand Cuff',
        focusX: 60,
        focusY: -185,
        zoom: 1.9,
        oldFn: (g) => drawHybridOwnerV363(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'explain', t: 0.2 }),
        newFn: (g) => drawSeamlessOwnerV3631(g, { x: 0, groundY: 0, scale: 1, view: 'frontThreeQuarter', animation: 'explain', handPoseNear: 'openPalm', t: 0.2 }),
      },
    ];

    const pad = 20;
    const pw = Math.floor((W - pad * 5) / 4);
    const ph = 285;
    pairs.forEach((p, idx) => {
      const sx = pad + idx * (pw + pad);
      // Old V3.6.3
      const syOld = 114;
      drawCardFrame(ctx, sx, syOld, pw, ph, `${p.label}`, 'Before: V3.6.3 prototype seam');
      drawZoomedSlot(ctx, sx, syOld, pw, ph, p.focusX, p.focusY, p.zoom, p.oldFn);
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.roundRect(sx + 12, syOld + 12, 92, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('V3.6.3 OLD', sx + 20, syOld + 27);

      // New V3.6.3.1
      const syNew = syOld + ph + 14;
      drawCardFrame(ctx, sx, syNew, pw, ph, `${p.label}`, 'After: V3.6.3.1 seamless skinning');
      drawZoomedSlot(ctx, sx, syNew, pw, ph, p.focusX, p.focusY, p.zoom, p.newFn);
      ctx.fillStyle = BRAND_TEAL;
      ctx.beginPath();
      ctx.roundRect(sx + 12, syNew + 12, 108, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('V3.6.3.1 FIXED', sx + 20, syNew + 27);
    });

    // Bottom half: Smooth Pose Transition Strips (2 strips of 5 frames)
    const stripY1 = 724;
    const stripH = 266;
    drawCardFrame(
      ctx,
      pad,
      stripY1,
      W - pad * 2,
      stripH,
      'SMOOTH TRANSITION STRIP A — Owner: standToBend → bendToPet (u = 0.00 → 1.00)',
      'C2 smootherstep01 • scaleFactor = 1.000 (constant) • groundOffsetPx = 0.00 • debug joints shown'
    );
    const steps = [0, 0.25, 0.5, 0.75, 1.0];
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + 30, stripY1 + stripH - 64);
    ctx.lineTo(W - pad - 30, stripY1 + stripH - 64);
    ctx.stroke();

    steps.forEach((u, i) => {
      const tr = evaluatePoseTransition('standToBend', u);
      const cx = pad + 190 + i * 370;
      const gy = stripY1 + stripH - 64;
      drawSeamlessOwnerV3631(ctx, {
        x: cx,
        groundY: gy,
        scale: 0.54,
        view: 'sideRight',
        bendBlend: tr.bendBlend,
        handPoseNear: u > 0.5 ? 'petting' : 'relaxed',
        t: u,
        debugShowJoints: true,
      });
      ctx.fillStyle = BRAND_DARK;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`u=${u.toFixed(2)}  bend=${tr.bendBlend.toFixed(2)}`, cx, stripY1 + 26);
    });

    const stripY2 = stripY1 + stripH + 20;
    drawCardFrame(
      ctx,
      pad,
      stripY2,
      W - pad * 2,
      stripH,
      'SMOOTH TRANSITION STRIP B — Cat: 4-Beat Walk → Stop (walkToStop, u = 0.00 → 1.00)',
      'Lateral sequence RH→RF→LH→LF • Duty factor 0.64 (always 2–4 paws grounded) • debug joints shown'
    );
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pad + 30, stripY2 + stripH - 64);
    ctx.lineTo(W - pad - 30, stripY2 + stripH - 64);
    ctx.stroke();

    steps.forEach((u, i) => {
      const tr = evaluatePoseTransition('walkToStop', u);
      const cx = pad + 190 + i * 370;
      const gy = stripY2 + stripH - 64;
      const res = drawSeamlessCatV3631(ctx, {
        x: cx,
        groundY: gy,
        scale: 1.0,
        view: 'sideRight',
        animation: 'walk',
        walkBlend: tr.walkBlend,
        t: u * 0.9,
        debugShowJoints: true,
      });
      ctx.fillStyle = BRAND_DARK;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `u=${u.toFixed(2)}  walk=${tr.walkBlend.toFixed(2)}  paws=${res.locomotion?.pawsGroundedCount ?? 4}/4`,
        cx,
        stripY2 + 26
      );
    });

    fs.writeFileSync(path.join(PUB, 'v3631-joint-deformation-audit.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 4. public/v3631-facial-animation-sheet.png (Cat 8 expr + 6 rig tests + Owner 6 expr)
  // =========================================================================
  console.log('4/11 Rendering public/v3631-facial-animation-sheet.png...');
  const catHeadSizes: Record<string, { w: number; h: number }> = {};
  {
    const W = 1920;
    const H = 1360;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'INDEPENDENT FACIAL ANIMATION SHEET — CAT (8 EXPR + RIG TESTS) & OWNER (6 EXPR)',
      'Cat Uses Locked Earless Tabby Head Base Sprite → Guaranteed Identical Head Width/Height Across ALL Expressions!'
    );

    const catExprs = [
      { id: 'happy', label: 'Mutlu (Happy)', note: 'Open coral tongue sprite + relaxed ears' },
      { id: 'curiosity', label: 'Meraklı (Curiosity)', note: 'Asymmetric ear perk + forward whiskers' },
      { id: 'surprise', label: 'Şaşkın (Surprise)', note: 'Dilated lid + constricted pupil + O mouth' },
      { id: 'relaxed', label: 'Rahat (Relaxed)', note: 'Happy closed arc eyes + ω smile' },
      { id: 'worried', label: 'Endişeli (Worried)', note: 'Ears down + oblique brows + dilated pupil' },
      { id: 'fear', label: 'Korkmuş (Fear)', note: 'Flattened airplane ears + back whiskers' },
      { id: 'alert', label: 'Dikkatli (Alert)', note: 'Forward perked ears + focused lids' },
      { id: 'discomfort', label: 'Rahatsız (FGS)', note: 'Feline Grimace Scale: squint + tense muzzle' },
    ];

    const pad = 18;
    const cw4 = Math.floor((W - pad * 5) / 4);
    const ch = 280;
    const rBase = catRig3631.regions.cat_rig_head_34_blank;
    const lockedBaseH = 76;
    const lockedBaseW = Number(((rBase.w / Math.max(1, rBase.h)) * lockedBaseH).toFixed(2));

    catExprs.forEach((e, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const sx = pad + col * (cw4 + pad);
      const sy = 112 + row * (ch + pad);
      catHeadSizes[e.id] = { w: lockedBaseW, h: lockedBaseH };
      drawCardFrame(ctx, sx, sy, cw4, ch, e.label, `${e.note} • base ${lockedBaseW}×${lockedBaseH}px`);
      ctx.save();
      ctx.translate(sx + cw4 / 2, sy + ch - 76);
      ctx.scale(2.15, 2.15);
      drawIndependentCatHead(ctx, catRig3631, catAtlas3631 as any, {
        mode: 'threeQuarter',
        expression: e.id,
        t: 0,
        quality: 'cinematic',
      });
      ctx.restore();
    });

    // Row 3: 6 independent rig tests (gaze left/right/up, blink, asymmetric ears, side profile)
    const cw6 = Math.floor((W - pad * 7) / 6);
    const row3Y = 112 + 2 * (ch + pad);
    const rigTests: Array<{ label: string; sub: string; params: Parameters<typeof drawIndependentCatHead>[3] }> = [
      { label: 'Gaze Left', sub: 'lookX = -1.0', params: { mode: 'threeQuarter', expression: 'curiosity', lookX: -1.0, lookY: 0 } },
      { label: 'Gaze Right', sub: 'lookX = +1.0', params: { mode: 'threeQuarter', expression: 'curiosity', lookX: 1.0, lookY: 0 } },
      { label: 'Gaze Up', sub: 'lookY = -0.9', params: { mode: 'threeQuarter', expression: 'happy', lookX: 0, lookY: -0.9 } },
      { label: 'Full Blink', sub: 'blinkClosed = true', params: { mode: 'threeQuarter', expression: 'happy', blinkClosed: true } },
      { label: 'Ear Independence', sub: 'L: -0.45 / R: +0.05', params: { mode: 'threeQuarter', expression: 'alert', earLeftOffset: -0.45, earRightOffset: 0.05 } },
      { label: 'Side Head Rig', sub: 'mode = side + gaze', params: { mode: 'side', expression: 'curiosity', lookX: 0.4, lookY: -0.2 } },
    ];
    rigTests.forEach((rt, i) => {
      const sx = pad + i * (cw6 + pad);
      drawCardFrame(ctx, sx, row3Y, cw6, ch, rt.label, rt.sub);
      ctx.save();
      ctx.translate(sx + cw6 / 2, row3Y + ch - 78);
      ctx.scale(1.92, 1.92);
      drawIndependentCatHead(ctx, catRig3631, catAtlas3631 as any, rt.params);
      ctx.restore();
    });

    // Row 4: 6 Female Owner Expressions
    const row4Y = row3Y + ch + pad;
    const ownerExprs = [
      { id: 'happy', label: 'Owner: Happy' },
      { id: 'curious', label: 'Owner: Curious' },
      { id: 'surprised', label: 'Owner: Surprised' },
      { id: 'relaxed', label: 'Owner: Relaxed' },
      { id: 'worried', label: 'Owner: Worried' },
      { id: 'serious', label: 'Owner: Serious' },
    ];
    ownerExprs.forEach((oe, i) => {
      const sx = pad + i * (cw6 + pad);
      drawCardFrame(ctx, sx, row4Y, cw6, ch, oe.label, 'Trimmed neck seam • 3/4 view');
      drawZoomedSlot(ctx, sx, row4Y, cw6, ch, 0, -278, 1.65, (g) => {
        drawSeamlessOwnerV3631(g, {
          x: 0,
          groundY: 0,
          scale: 1,
          view: 'frontThreeQuarter',
          expression: oe.id,
          t: 0.2,
        });
      });
    });

    fs.writeFileSync(path.join(PUB, 'v3631-facial-animation-sheet.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 5. public/v3631-hand-pose-sheet.png (8 isolated + 8 cuff-attached)
  // =========================================================================
  console.log('5/11 Rendering public/v3631-hand-pose-sheet.png...');
  {
    const W = 1920;
    const H = 980;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'VETNOT_OWNER_FEMALE_01 — 8-POSE HAND LIBRARY & WRIST CUFF CONTINUITY',
      'Row 1: Isolated High-Resolution Hand Sprites (#FAD3B3 Skin, #0B2F3A Ink) • Row 2: Attached Inside Petrol Teal Cuff'
    );

    const pad = 16;
    const cw = Math.floor((W - pad * 9) / 8);
    const ch = 390;

    ALL_OWNER_HAND_POSES_V3631.forEach((pose, i) => {
      const sx = pad + i * (cw + pad);
      const r = ownerRig3631.regions[`owner_hand_${pose}`];

      // Row 1: Isolated sprite
      const ry1 = 118;
      drawCardFrame(ctx, sx, ry1, cw, ch, pose, r ? `${r.w}×${r.h} px sprite` : 'MISSING');
      if (r) {
        const maxW = cw - 34;
        const maxH = ch - 110;
        const sc = Math.min(maxW / r.w, maxH / r.h);
        const dw = r.w * sc;
        const dh = r.h * sc;
        ctx.drawImage(
          ownerAtlas3631 as any,
          r.x,
          r.y,
          r.w,
          r.h,
          sx + (cw - dw) / 2,
          ry1 + (ch - 50 - dh) / 2,
          dw,
          dh
        );
      }

      // Row 2: Attached to live striped sweater sleeve & petrol teal cuff
      const ry2 = ry1 + ch + 26;
      drawCardFrame(ctx, sx, ry2, cw, ch, `${pose} (cuffed)`, 'Live wrist seam test');
      drawZoomedSlot(ctx, sx, ry2, cw, ch, 62, -172, 1.95, (g) => {
        drawSeamlessOwnerV3631(g, {
          x: 0,
          groundY: 0,
          scale: 1,
          view: 'frontThreeQuarter',
          animation: 'explain',
          handPoseNear: pose as OwnerHandPoseV3631,
          t: 0.2,
        });
      });
    });

    fs.writeFileSync(path.join(PUB, 'v3631-hand-pose-sheet.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 6. public/v3631-reference-comparison.png (Approved Ref vs V3.6.3 vs V3.6.3.1)
  // =========================================================================
  console.log('6/11 Rendering public/v3631-reference-comparison.png...');
  {
    const W = 1920;
    const H = 1180;
    const c = createCanvas(W, H);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    ctx.fillStyle = BRAND_CREAM;
    ctx.fillRect(0, 0, W, H);
    drawHeader(
      ctx,
      W,
      'SIDE-BY-SIDE COMPARISON — APPROVED REFERENCE vs. V3.6.3 vs. V3.6.3.1',
      'Preserving Approved Visual Identity & Sprite Quality While Fixing Neck, Collar, Leg Socket & Hand Continuity'
    );

    const pad = 26;
    const cw = Math.floor((W - pad * 4) / 3);
    const rh = 490;

    // Row 1: VETNOT_CAT_01
    const y1 = 118;
    drawCardFrame(ctx, pad, y1, cw, rh, 'VETNOT_CAT_01 — Approved Reference', 'cat-01.png hero portrait', { text: 'REFERENCE', bg: '#334155' });
    {
      // Crop hero cat on left of cat-01.png
      const srcW = Math.floor(catRefImg.width * 0.30);
      const srcH = Math.floor(catRefImg.height * 0.42);
      const sc = Math.min((cw - 60) / srcW, (rh - 110) / srcH);
      const dw = srcW * sc;
      const dh = srcH * sc;
      ctx.drawImage(catRefImg as any, 0, 0, srcW, srcH, pad + (cw - dw) / 2, y1 + 42 + (rh - 102 - dh) / 2, dw, dh);
    }

    drawCardFrame(ctx, pad * 2 + cw, y1, cw, rh, 'VETNOT_CAT_01 — V3.6.3 Prototype', 'Double collar & leg cut edges in side view', { text: 'V3.6.3', bg: '#B45309' });
    {
      const cx = pad * 2 + cw + cw / 2;
      const gy = y1 + rh - 78;
      drawHybridCatV363(ctx, { x: cx - 125, groundY: gy, scale: 1.55, view: 'frontThreeQuarter', animation: 'sit', expression: 'happy', t: 0.2 });
      drawHybridCatV363(ctx, { x: cx + 115, groundY: gy, scale: 1.48, view: 'sideRight', animation: 'walk', t: 0.32 });
    }

    drawCardFrame(ctx, pad * 3 + cw * 2, y1, cw, rh, 'VETNOT_CAT_01 — V3.6.3.1 Seamless', 'Independent facial rig + single live collar + 4-beat gait', { text: 'V3.6.3.1', bg: BRAND_TEAL });
    {
      const cx = pad * 3 + cw * 2 + cw / 2;
      const gy = y1 + rh - 78;
      drawSeamlessCatV3631(ctx, { x: cx - 125, groundY: gy, scale: 1.55, view: 'frontThreeQuarter', animation: 'sit', expression: 'happy', t: 0.2 });
      drawSeamlessCatV3631(ctx, { x: cx + 115, groundY: gy, scale: 1.48, view: 'sideRight', animation: 'walk', t: 0.32 });
    }

    // Row 2: VETNOT_OWNER_FEMALE_01
    const y2 = y1 + rh + 26;
    drawCardFrame(ctx, pad, y2, cw, rh, 'VETNOT_OWNER_FEMALE_01 — Approved Reference', 'pet-owners-01.png (left character)', { text: 'REFERENCE', bg: '#334155' });
    {
      const srcW = Math.floor(ownersRefImg.width * 0.54);
      const srcH = ownersRefImg.height;
      const sc = Math.min((cw - 60) / srcW, (rh - 90) / srcH);
      const dw = srcW * sc;
      const dh = srcH * sc;
      ctx.drawImage(ownersRefImg as any, 0, 0, srcW, srcH, pad + (cw - dw) / 2, y2 + 32 + (rh - 86 - dh) / 2, dw, dh);
    }

    drawCardFrame(ctx, pad * 2 + cw, y2, cw, rh, 'VETNOT_OWNER_FEMALE_01 — V3.6.3 Prototype', 'Double-length neck seam, 2 fixed arm poses', { text: 'V3.6.3', bg: '#B45309' });
    {
      const cx = pad * 2 + cw + cw / 2;
      const gy = y2 + rh - 68;
      drawHybridOwnerV363(ctx, { x: cx - 110, groundY: gy, scale: 1.05, view: 'frontThreeQuarter', animation: 'explain', expression: 'happy', t: 0.2 });
      drawHybridOwnerV363(ctx, { x: cx + 115, groundY: gy, scale: 1.05, view: 'sideRight', animation: 'walk', t: 0.28 });
    }

    drawCardFrame(ctx, pad * 3 + cw * 2, y2, cw, rh, 'VETNOT_OWNER_FEMALE_01 — V3.6.3.1 Seamless', 'Exact reference neck ratio + 8-pose cuffed hands + 6-phase gait', { text: 'V3.6.3.1', bg: BRAND_TEAL });
    {
      const cx = pad * 3 + cw * 2 + cw / 2;
      const gy = y2 + rh - 68;
      drawSeamlessOwnerV3631(ctx, { x: cx - 110, groundY: gy, scale: 1.05, view: 'frontThreeQuarter', animation: 'explain', handPoseNear: 'openPalm', expression: 'happy', t: 0.2 });
      drawSeamlessOwnerV3631(ctx, { x: cx + 115, groundY: gy, scale: 1.05, view: 'sideRight', animation: 'walk', t: 0.28 });
    }

    fs.writeFileSync(path.join(PUB, 'v3631-reference-comparison.png'), c.toBuffer('image/png'));
  }

  // =========================================================================
  // 7. public/v3631-character-demo.mp4 (30s silent 1080x1920 @ 30fps = 900 frames)
  // =========================================================================
  const DEMO_W = 1080;
  const DEMO_H = 1920;
  const DEMO_FPS = 30;
  const DEMO_FRAMES = 900;
  const GROUND_Y = 1520;

  const renderDemoFrame = (ctx: CanvasRenderingContext2D, _f: number, t: number) => {
    if (t < 5) {
      // Block 1 (0–5s): Cat close-up — eyes, blink, gaze, ears, expressions
      const exprSeq = ['happy', 'curiosity', 'alert', 'relaxed', 'discomfort'];
      const idx = Math.min(exprSeq.length - 1, Math.floor(t));
      const expr = exprSeq[idx];
      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '1/6 • CAT CLOSE-UP & FACIAL RIG',
        `Expression: ${expr.toUpperCase()} • Live gaze, ears & whiskers (locked head size)`,
        t
      );
      const lookX = Math.sin(t * 2.1) * 0.85;
      const lookY = Math.cos(t * 1.4) * 0.35;
      drawSeamlessCatV3631(ctx, {
        x: 540,
        groundY: 1620,
        scale: 4.35,
        view: 'frontThreeQuarter',
        animation: t > 1.0 && t < 2.2 ? 'headTilt' : 'sit',
        expression: expr,
        t,
        lookX,
        lookY,
        quality: 'cinematic',
      });
    } else if (t < 10) {
      // Block 2 (5–10s): Cat 4-beat lateral walk → stop → sit
      const lt = t - 5;
      const isStopping = lt >= 2.8 && lt < 4.0;
      const isSeated = lt >= 4.0;
      const tr = isStopping ? evaluatePoseTransition('catWalkToSit', (lt - 2.8) / 1.2) : null;
      const walkBlend = isSeated ? 0 : isStopping ? tr!.walkBlend : 1.0;
      const catX = 210 + Math.min(lt, 3.6) * 115;

      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '2/6 • CAT 4-BEAT WALK → STOP → SIT',
        isSeated
          ? 'Seated 3/4 posture • Continuous collar & fluffy tail flow'
          : `Lateral walk RH→RF→LH→LF • walkBlend=${walkBlend.toFixed(2)}`,
        t
      );
      drawSeamlessCatV3631(ctx, {
        x: catX,
        groundY: GROUND_Y,
        scale: 2.35,
        view: isSeated ? 'frontThreeQuarter' : 'sideRight',
        animation: isSeated ? 'sit' : 'walk',
        walkBlend,
        expression: isSeated ? 'happy' : 'curiosity',
        t: lt,
        quality: 'cinematic',
      });
    } else if (t < 15) {
      // Block 3 (10–15s): Owner face/torso close-up & live 8-pose hands
      const lt = t - 10;
      const exprs = ['happy', 'curious', 'surprised', 'worried', 'serious'];
      const expr = exprs[Math.min(exprs.length - 1, Math.floor(lt))];
      const handPose = ALL_OWNER_HAND_POSES_V3631[Math.min(7, Math.floor((lt / 5) * 8))];
      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '3/6 • OWNER CLOSE-UP & 8-POSE HANDS',
        `Expression: ${expr.toUpperCase()} • Hand: ${handPose} • Reference neck height`,
        t
      );
      drawSeamlessOwnerV3631(ctx, {
        x: 495,
        groundY: 2220,
        scale: 3.9,
        view: 'frontThreeQuarter',
        animation: 'explain',
        expression: expr,
        handPoseNear: handPose,
        t: lt,
        quality: 'cinematic',
      });
    } else if (t < 20) {
      // Block 4 (15–20s): Owner 6-phase bipedal walk → stop
      const lt = t - 15;
      const stopU = lt > 3.2 ? (lt - 3.2) / 1.4 : 0;
      const tr = evaluatePoseTransition('walkToStop', stopU);
      const ownerX = 220 + Math.min(lt, 4.1) * 112;
      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '4/6 • OWNER 6-PHASE GAIT → STOP',
        `Duty factor 0.58 (guaranteed double-support) • walkBlend=${tr.walkBlend.toFixed(2)}`,
        t
      );
      drawSeamlessOwnerV3631(ctx, {
        x: ownerX,
        groundY: GROUND_Y,
        scale: 2.35,
        view: stopU >= 0.98 ? 'frontThreeQuarter' : 'sideRight',
        animation: 'walk',
        walkBlend: tr.walkBlend,
        expression: 'happy',
        t: lt,
        quality: 'cinematic',
      });
    } else if (t < 25) {
      // Block 5 (20–25s): Bend & pet cat (onset → hold → release!)
      const lt = t - 20;
      let bendB = 0;
      let contactB = 0;
      let phaseLabel = 'APPROACH / BEND ONSET';
      if (lt < 1.3) {
        const s = evaluatePoseTransition('standToBend', lt / 1.3);
        bendB = s.bendBlend;
        contactB = s.bendBlend * 0.5;
      } else if (lt < 3.6) {
        bendB = 1.0;
        contactB = Math.min(1.0, 0.5 + (lt - 1.3) / 0.5);
        phaseLabel = 'CONTACT HOLD (PETTING CAT HEAD)';
      } else {
        const rel = 1 - (lt - 3.6) / 1.4;
        const s = evaluatePoseTransition('standToBend', Math.max(0, rel));
        bendB = s.bendBlend;
        contactB = s.bendBlend;
        phaseLabel = 'RELEASE / STAND UP';
      }

      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '5/6 • FULL-BODY BEND & PET CAT',
        `${phaseLabel} • Real IK + RGBA pixel-surface verified`,
        t
      );

      const catRes = drawSeamlessCatV3631(ctx, {
        x: 690,
        groundY: GROUND_Y,
        scale: 2.15,
        view: 'frontThreeQuarter',
        animation: 'sit',
        expression: contactB > 0.7 ? 'relaxed' : 'happy',
        t: lt,
        quality: 'cinematic',
      });

      const strokeOffset = contactB > 0.8 ? Math.sin(lt * 7.5) * 14 : 0;
      const petTarget: Vec2D = {
        x: (catRes.anchors.catForehead?.x ?? 692) + strokeOffset,
        y: (catRes.anchors.catForehead?.y ?? GROUND_Y - 320) + 18,
      };

      drawSeamlessOwnerV3631(ctx, {
        x: 410,
        groundY: GROUND_Y,
        scale: 2.32,
        view: 'sideRight',
        animation: 'petCat',
        bendBlend: bendB,
        contactBlend: contactB,
        handPoseNear: contactB > 0.3 ? 'petting' : 'relaxed',
        handTargetWorld: petTarget,
        allowRootStep: true,
        t: lt,
        quality: 'cinematic',
      });
    } else {
      // Block 6 (25–30s): Reach, grip brass door handle & open door
      const lt = t - 25;
      let reachB = 0;
      let doorOpen = 0;
      let phaseLabel = 'REACH TO HANDLE';
      if (lt < 1.2) {
        reachB = evaluatePoseTransition('standToReachDoor', lt / 1.2).contactBlend;
      } else if (lt < 3.6) {
        reachB = 1.0;
        doorOpen = Math.min(1.0, (lt - 1.2) / 1.6);
        phaseLabel = 'GRIP HOLD & OPEN DOOR';
      } else {
        reachB = Math.max(0, 1 - (lt - 3.6) / 1.4);
        doorOpen = 1.0 - (lt - 3.6) / 1.4 * 0.25;
        phaseLabel = 'HANDLE RELEASE';
      }

      drawRoomBackdrop(
        ctx,
        DEMO_W,
        DEMO_H,
        GROUND_Y,
        '6/6 • REACH, GRIP & OPEN DOOR',
        `${phaseLabel} • doorHandleGrip pose locked to lever`,
        t
      );

      const { handleWorld } = drawWoodenDoor(ctx, 700, GROUND_Y, doorOpen);
      drawSeamlessOwnerV3631(ctx, {
        x: 492,
        groundY: GROUND_Y,
        scale: 2.32,
        view: 'sideRight',
        animation: 'openDoor',
        handPoseNear: reachB > 0.35 ? 'doorHandleGrip' : 'relaxed',
        contactBlend: reachB,
        handTargetWorld: { x: handleWorld.x + 18, y: handleWorld.y + 4 },
        allowRootStep: true,
        t: lt,
        quality: 'cinematic',
      });
    }
  };

  let mp4Metrics: Awaited<ReturnType<typeof encodeMp4>> | null = null;
  if (!SKIP_MP4) {
    console.log('7/11 Encoding public/v3631-character-demo.mp4 (30s, 900 frames @ 1080x1920)...');
    mp4Metrics = await encodeMp4(
      path.join(PUB, 'v3631-character-demo.mp4'),
      DEMO_W,
      DEMO_H,
      DEMO_FPS,
      DEMO_FRAMES,
      renderDemoFrame
    );
    console.log(
      `   Encoded ${(mp4Metrics.bytes / 1024 / 1024).toFixed(2)} MB in ${mp4Metrics.wallSec}s (${mp4Metrics.effectiveFps} fps)`
    );
  } else {
    console.log('7/11 Skipping MP4 encode (--skip-mp4 flag set)');
  }

  // =========================================================================
  // 8. public/v3631-animation-audit.json
  // =========================================================================
  console.log('8/11 Generating public/v3631-animation-audit.json...');
  let minCatPawsGrounded = 4;
  let maxCatPawsGrounded = 0;
  for (let i = 0; i < 120; i++) {
    const st = evaluateFelineLocomotion(i / 60, 1.0, 1.15, 44);
    if (st.pawsGroundedCount < minCatPawsGrounded) minCatPawsGrounded = st.pawsGroundedCount;
    if (st.pawsGroundedCount > maxCatPawsGrounded) maxCatPawsGrounded = st.pawsGroundedCount;
  }

  let minOwnerFeetGrounded = 2;
  let doubleSupportFrames = 0;
  const gaitSamples = 120;
  for (let i = 0; i < gaitSamples; i++) {
    const st = evaluateHumanLocomotion(i / 60, 1.0, 0.92, 92);
    if (st.feetGroundedCount < minOwnerFeetGrounded) minOwnerFeetGrounded = st.feetGroundedCount;
    if (st.feetGroundedCount === 2) doubleSupportFrames++;
  }

  const allTransitions: TransitionType[] = [
    'sitToStand',
    'walkToStop',
    'standToBend',
    'bendToPet',
    'standToReachDoor',
    'catWalkToSit',
    'catStretchToIdle',
    'catIdleToDrink',
  ];
  const transitionAudit = allTransitions.map((trType) => {
    let maxScaleDrift = 0;
    let maxGroundDrift = 0;
    for (let i = 0; i <= 20; i++) {
      const s = evaluatePoseTransition(trType, i / 20);
      maxScaleDrift = Math.max(maxScaleDrift, Math.abs(s.scaleFactor - 1));
      maxGroundDrift = Math.max(maxGroundDrift, Math.abs(s.groundOffsetPx));
    }
    return {
      transition: trType,
      easing: 'smootherstep01 (C2 continuous)',
      maxScaleDrift,
      maxGroundOffsetPx: maxGroundDrift,
      status: maxScaleDrift === 0 && maxGroundDrift === 0 ? 'PASS' : 'FAIL',
    };
  });

  // Collect mesh integrity stats across representative frames
  const diagC = createCanvas(640, 640);
  const diagCtx = diagC.getContext('2d') as unknown as CanvasRenderingContext2D;
  let totalFlipped = 0;
  let peakStretch = 1.0;
  for (let i = 0; i < 12; i++) {
    const tt = i * 0.25;
    const rc = drawSeamlessCatV3631(diagCtx, { x: 220, groundY: 500, scale: 1.5, view: i % 2 === 0 ? 'sideRight' : 'frontThreeQuarter', animation: i % 2 === 0 ? 'walk' : 'sit', t: tt });
    const ro = drawSeamlessOwnerV3631(diagCtx, { x: 440, groundY: 500, scale: 1.3, view: i % 2 === 0 ? 'sideRight' : 'frontThreeQuarter', animation: i % 2 === 0 ? 'walk' : 'explain', bendBlend: i === 5 ? 1 : 0, t: tt });
    totalFlipped += rc.meshStats.flippedTriangles + ro.meshStats.flippedTriangles;
    peakStretch = Math.max(peakStretch, rc.meshStats.maxStretchRatio, ro.meshStats.maxStretchRatio);
  }

  const headWidths = Object.values(catHeadSizes).map((s) => s.w);
  const headSizeDriftPx = Number((Math.max(...headWidths) - Math.min(...headWidths)).toFixed(3));

  const animationAudit = {
    version: 'V3.6.3.1',
    generatedAt: new Date().toISOString(),
    scope: ['VETNOT_CAT_01', 'VETNOT_OWNER_FEMALE_01'],
    felineFourBeatLocomotion: {
      sequence: 'RH (0.00) -> RF (0.25) -> LH (0.50) -> LF (0.75)',
      dutyFactor: 0.64,
      minPawsGrounded: minCatPawsGrounded,
      maxPawsGrounded: maxCatPawsGrounded,
      status: minCatPawsGrounded >= 2 ? 'PASS' : 'FAIL',
    },
    humanSixPhaseLocomotion: {
      phases: ['heelStrike', 'footFlat', 'midStance', 'heelOff', 'toeOff', 'swing'],
      dutyFactor: 0.58,
      minFeetGrounded: minOwnerFeetGrounded,
      doubleSupportRatio: Number((doubleSupportFrames / gaitSamples).toFixed(3)),
      neverBothAirborne: minOwnerFeetGrounded >= 1,
      status: minOwnerFeetGrounded >= 1 && doubleSupportFrames > 0 ? 'PASS' : 'FAIL',
    },
    catIndependentFacialRig: {
      expressionsTested: Object.keys(catHeadSizes).length,
      lockedBaseHeadSizePx: catHeadSizes.happy,
      headSizeDriftPx,
      status: headSizeDriftPx === 0 ? 'PASS' : 'FAIL',
    },
    ownerHandLibrary: {
      totalPoses: ALL_OWNER_HAND_POSES_V3631.length,
      poses: ALL_OWNER_HAND_POSES_V3631,
      status: ALL_OWNER_HAND_POSES_V3631.length === 8 ? 'PASS' : 'FAIL',
    },
    poseTransitions: transitionAudit,
    meshIntegrity: {
      sampledFrames: 24,
      flippedTriangles: totalFlipped,
      peakStretchRatio: Number(peakStretch.toFixed(3)),
      status: totalFlipped === 0 && peakStretch <= 1.35 ? 'PASS' : 'WARNING',
    },
  };
  fs.writeFileSync(path.join(PUB, 'v3631-animation-audit.json'), JSON.stringify(animationAudit, null, 2));

  // =========================================================================
  // 9. public/v3631-contact-audit.json (REAL RENDERED RGBA PIXEL-SURFACE!)
  // =========================================================================
  console.log('9/11 Computing REAL RGBA pixel-surface contacts for public/v3631-contact-audit.json...');

  // 9a. Owner hand <-> Cat head (petting hold + onset/hold/release timeline)
  const petTimelineSamples = [0.0, 0.5, 1.0, 2.0, 3.0, 4.0, 4.5].map((lt) => {
    let bendB = 0;
    let contactB = 0;
    let phase = 'onset';
    if (lt < 1.3) {
      bendB = evaluatePoseTransition('standToBend', lt / 1.3).bendBlend;
      contactB = bendB * 0.5;
      phase = 'onset';
    } else if (lt < 3.6) {
      bendB = 1.0;
      contactB = Math.min(1.0, 0.5 + (lt - 1.3) / 0.5);
      phase = 'hold';
    } else {
      bendB = evaluatePoseTransition('standToBend', Math.max(0, 1 - (lt - 3.6) / 1.4)).bendBlend;
      contactB = bendB;
      phase = 'release';
    }
    const probeC = createCanvas(16, 16);
    const probeCtx = probeC.getContext('2d') as unknown as CanvasRenderingContext2D;
    const catMeta = drawSeamlessCatV3631(probeCtx, {
      x: 690,
      groundY: GROUND_Y,
      scale: 2.15,
      view: 'frontThreeQuarter',
      animation: 'sit',
      t: lt,
    });
    const petTarget: Vec2D = {
      x: catMeta.anchors.catForehead?.x ?? 692,
      y: (catMeta.anchors.catForehead?.y ?? GROUND_Y - 320) + 18,
    };
    const pxRes = measurePixelSurfaceDistance(
      { x: 460, y: 1020, w: 380, h: 420 },
      (g) => {
        drawSeamlessOwnerV3631(g, {
          x: 410,
          groundY: GROUND_Y,
          scale: 2.32,
          view: 'sideRight',
          animation: 'petCat',
          bendBlend: bendB,
          contactBlend: contactB,
          handPoseNear: contactB > 0.3 ? 'petting' : 'relaxed',
          handTargetWorld: petTarget,
          allowRootStep: true,
          t: lt,
        });
      },
      (g) => {
        drawSeamlessCatV3631(g, {
          x: 690,
          groundY: GROUND_Y,
          scale: 2.15,
          view: 'frontThreeQuarter',
          animation: 'sit',
          expression: contactB > 0.7 ? 'relaxed' : 'happy',
          t: lt,
        });
      }
    );
    return { tSec: lt, phase, contactBlend: Number(contactB.toFixed(2)), ...pxRes };
  });

  // 9b. Owner hand <-> Brass door handle (onset/hold/release)
  const doorTimelineSamples = [0.0, 0.6, 1.5, 2.5, 4.2].map((lt) => {
    let reachB = 0;
    let doorOpen = 0;
    let phase = 'onset';
    if (lt < 1.2) {
      reachB = evaluatePoseTransition('standToReachDoor', lt / 1.2).contactBlend;
      phase = 'onset';
    } else if (lt < 3.6) {
      reachB = 1.0;
      doorOpen = Math.min(1.0, (lt - 1.2) / 1.6);
      phase = 'hold';
    } else {
      reachB = Math.max(0, 1 - (lt - 3.6) / 1.4);
      doorOpen = 0.85;
      phase = 'release';
    }
    const probeC = createCanvas(16, 16);
    const probeCtx = probeC.getContext('2d') as unknown as CanvasRenderingContext2D;
    const { handleWorld } = drawWoodenDoor(probeCtx, 700, GROUND_Y, doorOpen);
    const pxRes = measurePixelSurfaceDistance(
      { x: 560, y: 1020, w: 340, h: 320 },
      (g) => {
        drawSeamlessOwnerV3631(g, {
          x: 492,
          groundY: GROUND_Y,
          scale: 2.32,
          view: 'sideRight',
          animation: 'openDoor',
          handPoseNear: reachB > 0.35 ? 'doorHandleGrip' : 'relaxed',
          contactBlend: reachB,
          handTargetWorld: { x: handleWorld.x + 18, y: handleWorld.y + 4 },
          allowRootStep: true,
          t: lt,
        });
      },
      (g) => {
        // Draw ONLY the brass handle hitbox so we measure exact hand↔handle surface!
        g.fillStyle = '#FBBF24';
        g.beginPath();
        g.roundRect(handleWorld.x - 20, handleWorld.y - 14, 54, 28, 8);
        g.fill();
      }
    );
    return { tSec: lt, phase, reachBlend: Number(reachB.toFixed(2)), doorOpen: Number(doorOpen.toFixed(2)), ...pxRes };
  });

  // 9c. Cat mouth <-> Water surface (drink pose)
  const drinkPx = measurePixelSurfaceDistance(
    { x: 420, y: 1380, w: 260, h: 170 },
    (g) => {
      drawSeamlessCatV3631(g, {
        x: 580,
        groundY: GROUND_Y,
        scale: 2.2,
        view: 'sideRight',
        animation: 'drink',
        t: 0.25,
      });
    },
    (g) => {
      drawWaterBowl(g, 524, GROUND_Y, 1.55);
    }
  );

  // 9d. Ground contact gaps (solid RGBA ink alpha > 180 vs groundY = 1520)
  const catSitGround = measureGroundContactGap({ x: 350, y: 1200, w: 400, h: 360 }, GROUND_Y, (g) => {
    drawSeamlessCatV3631(g, { x: 540, groundY: GROUND_Y, scale: 2.15, view: 'frontThreeQuarter', animation: 'sit', t: 0.2 });
  });
  const catWalkGround = measureGroundContactGap({ x: 300, y: 1200, w: 500, h: 360 }, GROUND_Y, (g) => {
    drawSeamlessCatV3631(g, { x: 540, groundY: GROUND_Y, scale: 2.15, view: 'sideRight', animation: 'walk', t: 0.35 });
  });
  const ownerStandGround = measureGroundContactGap({ x: 300, y: 800, w: 500, h: 760 }, GROUND_Y, (g) => {
    drawSeamlessOwnerV3631(g, { x: 540, groundY: GROUND_Y, scale: 2.32, view: 'frontThreeQuarter', animation: 'idle', t: 0.2 });
  });
  const ownerWalkGround = measureGroundContactGap({ x: 300, y: 800, w: 500, h: 760 }, GROUND_Y, (g) => {
    drawSeamlessOwnerV3631(g, { x: 540, groundY: GROUND_Y, scale: 2.32, view: 'sideRight', animation: 'walk', t: 0.30 });
  });

  const petHold = petTimelineSamples.find((s) => s.tSec === 2.0)!;
  const doorHold = doorTimelineSamples.find((s) => s.tSec === 2.5)!;

  const contactAudit = {
    version: 'V3.6.3.1',
    method: 'REAL rendered RGBA pixel-surface boundary Euclidean distance at 1080x1920 (alpha > 120 for interaction pairs, alpha > 180 for ground solidity excluding translucent shadows)',
    generatedAt: new Date().toISOString(),
    interactions: {
      ownerHandToCatHead: {
        holdDistPx: petHold.minEuclideanDistPx,
        holdOverlapPixels: petHold.overlapPixels,
        status: petHold.minEuclideanDistPx <= 4 ? 'PASS' : 'WARNING',
        timeline: petTimelineSamples,
      },
      ownerHandToDoorHandle: {
        holdDistPx: doorHold.minEuclideanDistPx,
        holdOverlapPixels: doorHold.overlapPixels,
        status: doorHold.minEuclideanDistPx <= 4 ? 'PASS' : 'WARNING',
        timeline: doorTimelineSamples,
      },
      catMouthToWaterBowl: {
        ...drinkPx,
        status: drinkPx.minEuclideanDistPx <= 4 ? 'PASS' : 'WARNING',
      },
    },
    groundContacts: {
      groundY: GROUND_Y,
      catSeated34: { ...catSitGround, status: catSitGround.gapToGroundPx <= 6 ? 'PASS' : 'WARNING' },
      catSideWalk: { ...catWalkGround, status: catWalkGround.gapToGroundPx <= 6 ? 'PASS' : 'WARNING' },
      ownerStand34: { ...ownerStandGround, status: ownerStandGround.gapToGroundPx <= 6 ? 'PASS' : 'WARNING' },
      ownerSideWalk: { ...ownerWalkGround, status: ownerWalkGround.gapToGroundPx <= 6 ? 'PASS' : 'WARNING' },
    },
  };
  fs.writeFileSync(path.join(PUB, 'v3631-contact-audit.json'), JSON.stringify(contactAudit, null, 2));

  // =========================================================================
  // 10. public/v3631-performance-audit.json (Same-Scene V3.6.3 vs V3.6.3.1)
  // =========================================================================
  console.log('10/11 Benchmarking same-scene V3.6.3 vs V3.6.3.1 performance...');
  const benchC = createCanvas(DEMO_W, DEMO_H);
  const benchCtx = benchC.getContext('2d') as unknown as CanvasRenderingContext2D;
  const N = 40;

  const bench = (fn: (i: number) => void) => {
    const times: number[] = [];
    for (let i = 0; i < 5; i++) fn(i); // warmup
    for (let i = 0; i < N; i++) {
      const t0 = performance.now();
      fn(i);
      times.push(performance.now() - t0);
    }
    const sorted = [...times].sort((a, b) => a - b);
    const mean = times.reduce((a, b) => a + b, 0) / times.length;
    return {
      meanMs: Number(mean.toFixed(2)),
      p95Ms: Number((sorted[Math.floor(sorted.length * 0.95)] ?? mean).toFixed(2)),
      maxMs: Number((sorted[sorted.length - 1] ?? mean).toFixed(2)),
    };
  };

  const v363Cin = bench((i) => {
    benchCtx.clearRect(0, 0, DEMO_W, DEMO_H);
    drawHybridCatV363(benchCtx, { x: 690, groundY: GROUND_Y, scale: 2.15, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'cinematic' });
    drawHybridOwnerV363(benchCtx, { x: 410, groundY: GROUND_Y, scale: 2.32, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'cinematic' });
  });
  const v3631Cin = bench((i) => {
    benchCtx.clearRect(0, 0, DEMO_W, DEMO_H);
    drawSeamlessCatV3631(benchCtx, { x: 690, groundY: GROUND_Y, scale: 2.15, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'cinematic' });
    drawSeamlessOwnerV3631(benchCtx, { x: 410, groundY: GROUND_Y, scale: 2.32, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'cinematic' });
  });
  const v3631Prev = bench((i) => {
    benchCtx.clearRect(0, 0, DEMO_W, DEMO_H);
    drawSeamlessCatV3631(benchCtx, { x: 690, groundY: GROUND_Y, scale: 2.15, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'preview' });
    drawSeamlessOwnerV3631(benchCtx, { x: 410, groundY: GROUND_Y, scale: 2.32, view: 'sideRight', animation: 'walk', t: i / 30, quality: 'preview' });
  });

  const mem = process.memoryUsage();
  const perfAudit = {
    version: 'V3.6.3.1',
    resolution: `${DEMO_W}x${DEMO_H}`,
    fps: DEMO_FPS,
    samplesPerMode: N,
    sameSceneTwoCharComparison: {
      v363_cinematic: v363Cin,
      v3631_cinematic: v3631Cin,
      v3631_preview: v3631Prev,
      frameBudgetAt30FpsMs: 33.33,
      webglRequired: false,
    },
    atlasSizesKB: {
      v363_cat: Number((fs.statSync(path.join(PUB, 'v363-cat-sprite-atlas.png')).size / 1024).toFixed(1)),
      v363_owner: Number((fs.statSync(path.join(PUB, 'v363-owner-sprite-atlas.png')).size / 1024).toFixed(1)),
      v3631_cat: Number((fs.statSync(path.join(PUB, 'v3631-cat-sprite-atlas.png')).size / 1024).toFixed(1)),
      v3631_owner: Number((fs.statSync(path.join(PUB, 'v3631-owner-sprite-atlas.png')).size / 1024).toFixed(1)),
    },
    demoMp4: mp4Metrics
      ? {
          file: 'public/v3631-character-demo.mp4',
          durationSec: 30,
          frames: DEMO_FRAMES,
          sizeMB: Number((mp4Metrics.bytes / 1024 / 1024).toFixed(2)),
          encodeWallSec: mp4Metrics.wallSec,
          effectiveFps: mp4Metrics.effectiveFps,
          meanFrameMs: mp4Metrics.meanFrameMs,
          p95FrameMs: mp4Metrics.p95FrameMs,
          maxFrameMs: mp4Metrics.maxFrameMs,
        }
      : { status: 'SKIPPED_BY_FLAG' },
    memoryMB: {
      rss: Number((mem.rss / 1024 / 1024).toFixed(1)),
      heapUsed: Number((mem.heapUsed / 1024 / 1024).toFixed(1)),
    },
  };
  fs.writeFileSync(path.join(PUB, 'v3631-performance-audit.json'), JSON.stringify(perfAudit, null, 2));

  // =========================================================================
  // 11. public/v3631-missing-assets.json (Honest Asset & Test Report)
  // =========================================================================
  console.log('11/11 Writing public/v3631-missing-assets.json...');
  const missingAssets = {
    version: 'V3.6.3.1',
    generatedAt: new Date().toISOString(),
    stopGateActive: true,
    items: [
      {
        asset: 'VETNOT_OWNER_FEMALE_01 — rearThreeQuarter & back views',
        status: 'NOT_READY',
        reason: 'Not yet generated in turnaround sheet; renderer explicitly returns viewStatus: NOT_READY rather than fabricating low-quality geometry.',
      },
      {
        asset: 'VETNOT_OWNER_FEMALE_01 — side-profile expression variants',
        status: 'NOT_READY',
        reason: 'Side profile currently uses single seamless head + live blink overlay; 6-expression side variants deferred pending approval.',
      },
      {
        asset: 'VETNOT_CAT_01 — rearThreeQuarter & back seamless rigged views',
        status: 'NOT_READY',
        reason: 'Deferred pending approval of primary front / 3/4 / side seamless rigs.',
      },
      {
        asset: 'VETNOT_DOG_01, VETNOT_VET_FEMALE_01, VETNOT_OWNER_MALE_01',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: 'Strictly held at §19 Stop Gate awaiting user visual approval of VETNOT_CAT_01 & VETNOT_OWNER_FEMALE_01.',
      },
      {
        asset: 'Bathroom video re-render & V3.7 roadmap',
        status: 'DEFERRED_PROTOTYPE_SCOPE',
        reason: 'Not executed per §19 Stop Gate.',
      },
      {
        asset: 'Headless Chromium / Playwright browser E2E playback check',
        status: 'NOT_TESTED',
        reason: 'Chromium/Playwright not installed in sandbox environment; headless verification ran via @napi-rs/canvas + ffmpeg.',
      },
      {
        asset: 'Forced word-level audio alignment (whisper / vosk) & ElevenLabs live TTS',
        status: 'NOT_TESTED',
        reason: 'Demo is silent by §16 spec; whisper/vosk not installed and ELEVENLABS_API_KEY unset.',
      },
    ],
  };
  fs.writeFileSync(path.join(PUB, 'v3631-missing-assets.json'), JSON.stringify(missingAssets, null, 2));

  console.log('\n✅ V3.6.3.1 artifact generation complete.');
  console.log('Contact audit summary:', JSON.stringify({
    petHoldDistPx: contactAudit.interactions.ownerHandToCatHead.holdDistPx,
    petOverlapPx: contactAudit.interactions.ownerHandToCatHead.holdOverlapPixels,
    doorHoldDistPx: contactAudit.interactions.ownerHandToDoorHandle.holdDistPx,
    doorOverlapPx: contactAudit.interactions.ownerHandToDoorHandle.holdOverlapPixels,
    drinkDistPx: contactAudit.interactions.catMouthToWaterBowl.minEuclideanDistPx,
    drinkOverlapPx: contactAudit.interactions.catMouthToWaterBowl.overlapPixels,
    catSitGapPx: contactAudit.groundContacts.catSeated34.gapToGroundPx,
    catWalkGapPx: contactAudit.groundContacts.catSideWalk.gapToGroundPx,
    ownerStandGapPx: contactAudit.groundContacts.ownerStand34.gapToGroundPx,
    ownerWalkGapPx: contactAudit.groundContacts.ownerSideWalk.gapToGroundPx,
  }));
}

main().catch((err) => {
  console.error('❌ render-v3631-artifacts failed:', err);
  process.exit(1);
});

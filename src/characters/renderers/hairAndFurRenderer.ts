import { createMaterialFill, setCharacterStroke } from '../materials/materialSystem';
import type { CharacterQuality } from '../registry/characterRegistry';

/**
 * Vet Not v3.6.1 — Shared Stylized Hair & Fur Renderer
 *
 * Uses cached-style compact Bézier strand & fur clusters (NEVER thousands of single hairs)
 * so both Skia MP4 rendering and browser live preview stay crisp and fast.
 */

/**
 * Draws a voluminous swirled hair bun with optional teal hair tie (vet) or loose wavy ponytail tuft (female owner).
 */
export function drawHighHairBun(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  hairColor: string,
  hairShadow: string,
  hairHighlight: string,
  quality: CharacterQuality,
  options?: {
    tieColor?: string;
    looseWave?: boolean;
    swayRad?: number;
    entityScale?: number;
  }
): void {
  const sc = options?.entityScale ?? 1;
  ctx.save();
  ctx.translate(cx, cy);
  if (options?.swayRad) ctx.rotate(options.swayRad);

  // Optional loose wavy lower tuft (signature detail of VETNOT_OWNER_FEMALE_01!)
  if (options?.looseWave) {
    ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', -rx * 0.5, ry * 1.1, rx * 1.2, hairColor, hairShadow, hairHighlight);
    setCharacterStroke(ctx, 'outer', sc);
    ctx.beginPath();
    ctx.moveTo(-rx * 0.25, ry * 0.45);
    ctx.bezierCurveTo(-rx * 0.95, ry * 0.85, -rx * 1.15, ry * 1.65, -rx * 0.62, ry * 2.15);
    ctx.quadraticCurveTo(-rx * 0.42, ry * 1.82, -rx * 0.34, ry * 1.98);
    ctx.bezierCurveTo(rx * 0.08, ry * 1.72, rx * 0.16, ry * 1.05, rx * 0.18, ry * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main bun volume
  ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', 0, 0, Math.max(rx, ry), hairColor, hairShadow, hairHighlight);
  setCharacterStroke(ctx, 'outer', sc);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Secondary upper coil lobe for natural layered silhouette
  ctx.fillStyle = createMaterialFill(ctx, quality, 'hair', rx * 0.12, -ry * 0.28, rx * 0.72, hairColor, hairShadow, hairHighlight);
  ctx.beginPath();
  ctx.ellipse(rx * 0.1, -ry * 0.24, rx * 0.76, ry * 0.56, -0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Internal strand flow lines & specular hair sheen
  if (quality !== 'preview') {
    ctx.strokeStyle = hairShadow;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, ry * 0.12);
    ctx.quadraticCurveTo(0, -ry * 0.28, rx * 0.62, -ry * 0.04);
    ctx.moveTo(-rx * 0.42, ry * 0.42);
    ctx.quadraticCurveTo(rx * 0.12, ry * 0.12, rx * 0.52, ry * 0.26);
    ctx.stroke();

    if (quality === 'cinematic') {
      ctx.strokeStyle = hairHighlight;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.46, -ry * 0.36);
      ctx.quadraticCurveTo(-rx * 0.06, -ry * 0.62, rx * 0.32, -ry * 0.44);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Optional hair tie band (signature teal hair tie of VETNOT_VET_FEMALE_01!)
  if (options?.tieColor) {
    ctx.fillStyle = options.tieColor;
    setCharacterStroke(ctx, 'inner', sc);
    ctx.beginPath();
    ctx.ellipse(rx * 0.22, ry * 0.72, rx * 0.62, 6.5, -0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a curved face-framing hair strand (subtle secondary motion sway supported).
 */
export function drawFaceFramingStrand(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  dir: 1 | -1,
  length: number,
  hairColor: string,
  hairHighlight: string,
  quality: CharacterQuality,
  sway = 0,
  entityScale = 1
): void {
  ctx.save();
  ctx.translate(startX, startY);
  ctx.rotate(sway * dir);
  ctx.fillStyle = hairColor;
  setCharacterStroke(ctx, 'inner', entityScale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(
    dir * 16,
    length * 0.25,
    dir * 20,
    length * 0.65,
    dir * 8,
    length
  );
  ctx.bezierCurveTo(
    dir * 10,
    length * 0.68,
    dir * 4,
    length * 0.34,
    -dir * 5,
    length * 0.14
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (quality === 'cinematic') {
    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(dir * 3, length * 0.12);
    ctx.quadraticCurveTo(dir * 13, length * 0.45, dir * 10, length * 0.72);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/**
 * Draws a tapered grey tabby stripe patch inside an already-clipped fur silhouette.
 */
export function drawTabbyStripe(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  width: number,
  color: string,
  alpha = 0.92
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(cx, cy, x2, y2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws the cat's signature forehead "M" / 3-stripe tabby mark.
 */
export function drawCatForeheadStripes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  stripeColor: string,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, topY);
  ctx.scale(scale, scale);
  ctx.fillStyle = stripeColor;
  // Center teardrop stripe
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(0, 20, 4, -2);
  ctx.closePath();
  ctx.fill();
  // Left angled stripe
  ctx.beginPath();
  ctx.moveTo(-14, 1);
  ctx.quadraticCurveTo(-10, 17, -7, 1);
  ctx.closePath();
  ctx.fill();
  // Right angled stripe
  ctx.beginPath();
  ctx.moveTo(7, 1);
  ctx.quadraticCurveTo(10, 17, 14, 1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws stylized soft forehead fur tuft (signature detail of VETNOT_DOG_01).
 */
export function drawFurTuftCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  furColor: string,
  furHighlight: string,
  quality: CharacterQuality,
  sway = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.scale(scale, scale);
  ctx.fillStyle = furColor;
  setCharacterStroke(ctx, 'outer', scale);
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.quadraticCurveTo(-18, -14, -6, -20);
  ctx.quadraticCurveTo(-4, -10, 0, -10);
  ctx.quadraticCurveTo(2, -24, 12, -26);
  ctx.quadraticCurveTo(10, -12, 12, -8);
  ctx.quadraticCurveTo(19, -15, 22, -10);
  ctx.quadraticCurveTo(16, 2, 10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (quality === 'cinematic') {
    ctx.strokeStyle = furHighlight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -14);
    ctx.lineTo(-3, -4);
    ctx.moveTo(9, -19);
    ctx.lineTo(7, -5);
    ctx.stroke();
  }
  ctx.restore();
}

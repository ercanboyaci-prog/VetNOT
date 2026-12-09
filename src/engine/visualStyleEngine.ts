import { VET_NOT_PALETTE as P } from './brandPalette';

/**
 * Vet Not v3.4 — Premium Visual Style, Central Stroke, Soft Lighting & Render Cache Engine
 *
 * Preserves the flat-vector cartoon Vet Not identity (zero photorealism, zero neon/3D clutter)
 * while adding consistent #0B2F3A strokes, top-left soft ambient/directional lighting,
 * controlled contact shadows, subtle highlights, and reusable static layer / Path2D caching.
 */

export const STROKE_COLOR = P.ink; // #0B2F3A

/** Default global key light direction (normalized top-left vector). */
export const DEFAULT_LIGHT_DIR = { x: -0.65, y: -0.76 } as const;

export type StrokeTier = 'outer' | 'inner' | 'facial' | 'background' | 'icon' | 'graphic';

export interface StrokeSpec {
  tier: StrokeTier;
  /** Entity local scale (e.g. cat scale 1.88, door 1.0). Default 1. */
  entityScale?: number;
  /** Active virtual camera zoom (e.g. 1.0..1.45). Default 1. */
  cameraZoom?: number;
  /** Optional explicit color override (defaults to #0B2F3A). */
  color?: string;
}

/**
 * Reference stroke widths at 1080×1920, entityScale=1, cameraZoom=1:
 * - outer (main silhouette): 6–8 px (base 6.8)
 * - inner (clothing folds, panels, limbs): 3–4 px (base 3.6)
 * - facial (eyes, brows, mouth, whiskers): 2–3 px (base 2.6)
 * - background (distant wall props, frames, tiles): 2–4 px (base 3.0)
 * - icon (brand icons): 3.6 px
 * - graphic (scientific overlays): 4.2 px
 */
const BASE_STROKE_PX: Record<StrokeTier, number> = {
  outer: 6.8,
  inner: 3.6,
  facial: 2.6,
  background: 3.0,
  icon: 3.6,
  graphic: 4.2,
};

function clamp(v: number, mn: number, mx: number): number {
  return Math.max(mn, Math.min(mx, v));
}

/**
 * Computes a visually uniform local stroke width so outlines never look
 * excessively thick during close-up zooms or hairline-thin when scaled down.
 */
export function resolveStrokeWidth(
  tier: StrokeTier,
  entityScale = 1,
  cameraZoom = 1
): number {
  const base = BASE_STROKE_PX[tier];
  const safeScale = Math.max(0.35, entityScale);
  const safeZoom = Math.max(0.75, cameraZoom);
  // Dampened compensation preserves cartoon chunkiness while preventing bloat on zoom-ins
  const compensation = 1 / (Math.pow(safeScale, 0.72) * Math.pow(safeZoom, 0.42));
  const raw = base * compensation;
  const minW = tier === 'facial' ? 1.6 : tier === 'background' ? 1.8 : 2.4;
  const maxW = tier === 'outer' ? 8.2 : 5.4;
  return Number(clamp(raw, minW, maxW).toFixed(2));
}

/** Applies the Vet Not Central Stroke Standard to a 2D context. */
export function applyCentralStroke(ctx: CanvasRenderingContext2D, spec: StrokeSpec): void {
  ctx.strokeStyle = spec.color ?? STROKE_COLOR;
  ctx.lineWidth = resolveStrokeWidth(spec.tier, spec.entityScale ?? 1, spec.cameraZoom ?? 1);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

/** Executes a drawing callback inside a guaranteed ctx.save()/ctx.restore() guard. */
export function withSafeContext(
  ctx: CanvasRenderingContext2D,
  fn: (c: CanvasRenderingContext2D) => void
): void {
  ctx.save();
  try {
    fn(ctx);
  } finally {
    ctx.restore();
  }
}

/** Shared rounded-rectangle path helper compatible with every Canvas 2D backend. */
export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

// ============================================================================
// SOFT LIGHTING ENGINE (Default light direction: top-left)
// ============================================================================

export type LightKind =
  | 'ambientLight'
  | 'windowLight'
  | 'softDirectionalLight'
  | 'contactShadow'
  | 'softCastShadow'
  | 'subtleHighlight';

/**
 * 1. ambientLight — Gentle atmospheric room tint (warm top-left → cool subtle right-bottom).
 * Never alters core brand hues; keeps Vet Not cream & tile rooms feeling airy and dimensional.
 */
export function renderAmbientLight(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  mood: 'warmHome' | 'coolBathroom' | 'clinic' | 'alert' = 'warmHome',
  intensity = 1
): void {
  withSafeContext(ctx, (c) => {
    const grad = c.createLinearGradient(0, 0, width * 0.88, height * 0.92);
    if (mood === 'coolBathroom') {
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.22 * intensity).toFixed(3)})`);
      grad.addColorStop(0.55, 'rgba(167, 243, 208, 0.04)');
      grad.addColorStop(1, `rgba(11, 47, 58, ${(0.055 * intensity).toFixed(3)})`);
    } else if (mood === 'clinic') {
      grad.addColorStop(0, `rgba(255, 255, 255, ${(0.26 * intensity).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(167, 243, 208, ${(0.06 * intensity).toFixed(3)})`);
      grad.addColorStop(1, `rgba(15, 118, 110, ${(0.05 * intensity).toFixed(3)})`);
    } else if (mood === 'alert') {
      grad.addColorStop(0, `rgba(251, 191, 36, ${(0.09 * intensity).toFixed(3)})`);
      grad.addColorStop(0.6, 'rgba(255, 248, 230, 0)');
      grad.addColorStop(1, `rgba(11, 47, 58, ${(0.07 * intensity).toFixed(3)})`);
    } else {
      grad.addColorStop(0, `rgba(251, 191, 36, ${(0.1 * intensity).toFixed(3)})`);
      grad.addColorStop(0.5, 'rgba(255, 248, 230, 0)');
      grad.addColorStop(1, `rgba(11, 47, 58, ${(0.05 * intensity).toFixed(3)})`);
    }
    c.fillStyle = grad;
    c.fillRect(-200, -100, width + 400, height + 200);
  });
}

/**
 * 2. windowLight — Soft angled sunlight shaft falling from top-left across wall and floor.
 */
export function renderWindowLight(
  ctx: CanvasRenderingContext2D,
  topX: number,
  topY: number,
  topWidth: number,
  bottomY: number,
  skewX = 280,
  alpha = 0.14,
  tint: 'gold' | 'cool' = 'gold'
): void {
  withSafeContext(ctx, (c) => {
    const grad = c.createLinearGradient(topX, topY, topX + skewX * 0.7, bottomY);
    const rgb = tint === 'gold' ? '251, 191, 36' : '224, 242, 254';
    grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.65, `rgba(${rgb}, ${(alpha * 0.48).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(topX, topY);
    c.lineTo(topX + topWidth, topY);
    c.lineTo(topX + topWidth + skewX * 1.25, bottomY);
    c.lineTo(topX + skewX * 0.68, bottomY);
    c.closePath();
    c.fill();
  });
}

/**
 * 3. softDirectionalLight — Top-left soft floor/wall focus pool behind the scene hero.
 */
export function renderSoftDirectionalLight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  innerColor = 'rgba(251, 191, 36, 0.22)',
  midColor = 'rgba(167, 243, 208, 0.12)'
): void {
  withSafeContext(ctx, (c) => {
    const g = c.createRadialGradient(cx - radius * 0.12, cy - radius * 0.14, radius * 0.08, cx, cy, radius);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.55, midColor);
    g.addColorStop(1, 'rgba(255, 248, 230, 0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, radius, 0, Math.PI * 2);
    c.fill();
  });
}

/**
 * 4. contactShadow — Crisp, grounded dual-layer occlusion shadow right under paws/shoes/furniture.
 */
export function renderContactShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  rx: number,
  ry = 12,
  opacity = 0.2
): void {
  withSafeContext(ctx, (c) => {
    // Soft outer penumbra shifted slightly right-down (opposite top-left light)
    c.fillStyle = `rgba(11, 47, 58, ${(opacity * 0.45).toFixed(3)})`;
    c.beginPath();
    c.ellipse(cx + rx * 0.1, groundY + 3, rx * 1.12, ry * 1.25, 0, 0, Math.PI * 2);
    c.fill();
    // Tight core ambient occlusion directly beneath contact
    c.fillStyle = `rgba(11, 47, 58, ${opacity.toFixed(3)})`;
    c.beginPath();
    c.ellipse(cx, groundY + 1, rx * 0.86, ry * 0.72, 0, 0, Math.PI * 2);
    c.fill();
  });
}

/**
 * 5. softCastShadow — Angled directional floor shadow cast to the bottom-right from furniture/doors.
 */
export function renderSoftCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  width: number,
  length = 42,
  skewX = 28,
  opacity = 0.12
): void {
  withSafeContext(ctx, (c) => {
    const grad = c.createLinearGradient(x, groundY, x + skewX, groundY + length);
    grad.addColorStop(0, `rgba(11, 47, 58, ${opacity.toFixed(3)})`);
    grad.addColorStop(1, 'rgba(11, 47, 58, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(x, groundY);
    c.lineTo(x + width, groundY);
    c.lineTo(x + width + skewX, groundY + length);
    c.lineTo(x + skewX * 0.5, groundY + length);
    c.closePath();
    c.fill();
  });
}

/**
 * 6. subtleHighlight — Clean cartoon specular crescent placed on top-left lit surfaces.
 */
export function renderSubtleHighlight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotation = -0.35,
  alpha = 0.24
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(rotation);
    c.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  });
}

/** Soft cel-shade lower crescent clipped inside an ellipse or rounded form (flat cartoon depth). */
export function renderCelShadeArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.14
): void {
  withSafeContext(ctx, (c) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = `rgba(11, 47, 58, ${alpha.toFixed(3)})`;
    c.beginPath();
    c.ellipse(cx + rx * 0.18, cy + ry * 0.36, rx * 1.05, ry * 0.92, 0, 0, Math.PI * 2);
    c.fill();
    // Carve back the top-left lit zone using destination-out? No — avoid destination-out on main canvas!
    // Instead draw a clean crescent via evenodd rule directly.
  });
}

/** Draws a safe non-destructive bottom-right cel-shadow crescent inside an ellipse (works on any Canvas 2D). */
export function renderEllipseShadowCrescent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color = 'rgba(11, 47, 58, 0.11)'
): void {
  withSafeContext(ctx, (c) => {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
    c.ellipse(cx - rx * 0.16, cy - ry * 0.22, rx * 0.95, ry * 0.92, 0, 0, Math.PI * 2, true);
    c.fill('evenodd');
  });
}

// ============================================================================
// PERFORMANCE OPTIMIZATION — LIGHTWEIGHT PATH / GRADIENT / LAYER CACHE
// ============================================================================

export interface CachedRenderStats {
  pathHits: number;
  pathMisses: number;
  staticLayerHits: number;
  staticLayerMisses: number;
}

const stats: CachedRenderStats = {
  pathHits: 0,
  pathMisses: 0,
  staticLayerHits: 0,
  staticLayerMisses: 0,
};

const pathCache = new Map<string, Path2D>();

/** Caches reusable Path2D vector shapes when Path2D is available in the runtime. */
export function getCachedPath(key: string, build: (p: Path2D) => void): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  const hit = pathCache.get(key);
  if (hit) {
    stats.pathHits++;
    return hit;
  }
  const p = new Path2D();
  build(p);
  if (pathCache.size < 256) pathCache.set(key, p);
  stats.pathMisses++;
  return p;
}

type OffscreenSurface = HTMLCanvasElement | OffscreenCanvas;
const staticLayerCache = new Map<string, OffscreenSurface>();

function tryCreateOffscreen(w: number, h: number): OffscreenSurface | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    try {
      return new OffscreenCanvas(w, h);
    } catch {
      // fall through
    }
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }
  return null;
}

/**
 * Renders a static background/prop layer once into an offscreen surface when supported
 * (browser HTMLCanvasElement / OffscreenCanvas), falling back seamlessly to direct draw
 * in headless Node/Skia contexts for bit-consistent offline parity.
 */
export function drawCachedStaticLayer(
  ctx: CanvasRenderingContext2D,
  key: string,
  width: number,
  height: number,
  drawFn: (targetCtx: CanvasRenderingContext2D) => void,
  destX = 0,
  destY = 0
): void {
  const existing = staticLayerCache.get(key);
  if (existing) {
    stats.staticLayerHits++;
    ctx.drawImage(existing as unknown as CanvasImageSource, destX, destY);
    return;
  }
  const surface = tryCreateOffscreen(width, height);
  if (!surface) {
    stats.staticLayerMisses++;
    drawFn(ctx);
    return;
  }
  const octx = surface.getContext('2d') as unknown as CanvasRenderingContext2D | null;
  if (!octx) {
    stats.staticLayerMisses++;
    drawFn(ctx);
    return;
  }
  drawFn(octx);
  if (staticLayerCache.size < 24) {
    staticLayerCache.set(key, surface);
  }
  stats.staticLayerMisses++;
  ctx.drawImage(surface as unknown as CanvasImageSource, destX, destY);
}

export function getVisualCacheStats(): CachedRenderStats {
  return { ...stats };
}

export function resetVisualCacheStats(): void {
  stats.pathHits = 0;
  stats.pathMisses = 0;
  stats.staticLayerHits = 0;
  stats.staticLayerMisses = 0;
}

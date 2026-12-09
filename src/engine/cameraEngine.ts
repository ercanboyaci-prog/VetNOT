import { CANVAS_HEIGHT, CANVAS_WIDTH } from './sceneCompositionEngine';
import type { SceneTransitionType } from './types';

/**
 * Vet Not v3.3 — Smart Camera Director & Scene Transition Helpers
 * Deterministic timeline-driven virtual camera applied ONLY to environment
 * and character layers. Watermarks, subtitles, and fixed UI overlays stay unaffected.
 *
 * Supported shot types:
 * wide, medium, closeUp, extremeCloseUp, followCharacter, pushIn, pullOut, pan, focusZoom
 * (plus v3.0 backwards-compatible aliases: zoomIn, zoomOut, parallax, subtleShake).
 */

export type CameraMoveType =
  | 'wide'
  | 'medium'
  | 'closeUp'
  | 'extremeCloseUp'
  | 'followCharacter'
  | 'pushIn'
  | 'pullOut'
  | 'pan'
  | 'focusZoom'
  // v3.4 Cinematic Composition Presets
  | 'centerFocus'
  | 'ruleOfThirds'
  | 'overTheShoulder'
  | 'lowAngle'
  | 'eyeLevel'
  | 'objectDetail'
  // Backwards-compatible v3.0 aliases
  | 'zoomIn'
  | 'zoomOut'
  | 'parallax'
  | 'subtleShake';

export interface CameraShotSpec {
  type: CameraMoveType;
  fromZoom?: number;
  toZoom?: number;
  focusX?: number;
  focusY?: number;
  fromPanX?: number;
  toPanX?: number;
  fromPanY?: number;
  toPanY?: number;
  shakeAmp?: number;
  parallaxFactor?: number;
}

export interface CameraState {
  zoom: number;
  panX: number;
  panY: number;
  focusX: number;
  focusY: number;
  shakeX: number;
  shakeY: number;
  parallaxOffsetX: number;
  parallaxOffsetY: number;
  moveType: CameraMoveType;
}

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Evaluates a deterministic 2D camera state from normalized scene progress [0..1]
 * and absolute timeline time (seconds). Never uses Math.random().
 */
export function evaluateCamera(spec: CameraShotSpec, progress: number, absTime: number): CameraState {
  const p = clamp(progress, 0, 1);
  const e = easeInOutCubic(p);
  const eo = easeOutCubic(p);

  const focusX = spec.focusX ?? CANVAS_WIDTH / 2;
  const focusY = spec.focusY ?? CANVAS_HEIGHT * 0.48;

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let shakeX = 0;
  let shakeY = 0;

  switch (spec.type) {
    case 'wide':
      zoom = lerp(spec.fromZoom ?? 1.0, spec.toZoom ?? 1.03, e);
      panX = lerp(spec.fromPanX ?? -16, spec.toPanX ?? 16, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? 0, e);
      break;

    case 'medium':
    case 'eyeLevel':
      zoom = lerp(spec.fromZoom ?? 1.06, spec.toZoom ?? 1.12, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? -8, e);
      break;

    case 'centerFocus':
      zoom = lerp(spec.fromZoom ?? 1.08, spec.toZoom ?? 1.16, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? -6, e);
      break;

    case 'ruleOfThirds':
      zoom = lerp(spec.fromZoom ?? 1.06, spec.toZoom ?? 1.14, e);
      panX = lerp(spec.fromPanX ?? -22, spec.toPanX ?? 18, e);
      panY = lerp(spec.fromPanY ?? -6, spec.toPanY ?? 6, e);
      break;

    case 'overTheShoulder':
      zoom = lerp(spec.fromZoom ?? 1.12, spec.toZoom ?? 1.2, eo);
      panX = lerp(spec.fromPanX ?? -18, spec.toPanX ?? 12, e);
      panY = lerp(spec.fromPanY ?? 6, spec.toPanY ?? -10, e);
      break;

    case 'lowAngle':
      zoom = lerp(spec.fromZoom ?? 1.08, spec.toZoom ?? 1.22, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 14, spec.toPanY ?? -12, e);
      break;

    case 'objectDetail':
      zoom = lerp(spec.fromZoom ?? 1.16, spec.toZoom ?? 1.28, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? -4, spec.toPanY ?? 4, e);
      break;

    case 'pushIn':
    case 'zoomIn':
      zoom = lerp(spec.fromZoom ?? 1.02, spec.toZoom ?? 1.14, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? 0, e);
      break;

    case 'pullOut':
    case 'zoomOut':
      zoom = lerp(spec.fromZoom ?? 1.16, spec.toZoom ?? 1.01, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? 0, e);
      break;

    case 'pan':
      zoom = lerp(spec.fromZoom ?? 1.06, spec.toZoom ?? 1.08, e);
      panX = lerp(spec.fromPanX ?? -34, spec.toPanX ?? 34, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? 0, e);
      break;

    case 'closeUp':
      zoom = lerp(spec.fromZoom ?? 1.12, spec.toZoom ?? 1.28, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? -14, e);
      break;

    case 'extremeCloseUp':
      zoom = lerp(spec.fromZoom ?? 1.24, spec.toZoom ?? 1.46, eo);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? -10, e);
      break;

    case 'followCharacter':
      zoom = lerp(spec.fromZoom ?? 1.08, spec.toZoom ?? 1.16, e);
      panX = lerp(spec.fromPanX ?? 44, spec.toPanX ?? -44, e);
      panY = lerp(spec.fromPanY ?? 4, spec.toPanY ?? -8, e);
      break;

    case 'focusZoom': {
      const pulse = Math.sin(p * Math.PI);
      const baseZ = spec.fromZoom ?? 1.03;
      const peakZ = spec.toZoom ?? 1.22;
      zoom = baseZ + (peakZ - baseZ) * Math.pow(pulse, 0.72);
      panX = lerp(spec.fromPanX ?? 0, spec.toPanX ?? 0, e);
      panY = lerp(spec.fromPanY ?? 0, spec.toPanY ?? 0, e);
      break;
    }

    case 'parallax':
      zoom = lerp(spec.fromZoom ?? 1.05, spec.toZoom ?? 1.12, e);
      panX = lerp(spec.fromPanX ?? -30, spec.toPanX ?? 30, e);
      panY = lerp(spec.fromPanY ?? -6, spec.toPanY ?? 6, e);
      break;

    case 'subtleShake': {
      zoom = lerp(spec.fromZoom ?? 1.04, spec.toZoom ?? 1.1, eo);
      const amp = clamp(spec.shakeAmp ?? 2.8, 0, 7);
      const env = Math.sin(p * Math.PI);
      shakeX = (Math.sin(absTime * 21.5) * 0.65 + Math.cos(absTime * 34.0) * 0.35) * amp * env;
      shakeY = (Math.cos(absTime * 19.0) * 0.6 + Math.sin(absTime * 29.0) * 0.4) * amp * 0.7 * env;
      break;
    }
  }

  zoom = clamp(zoom, 1.0, 1.48);
  const pf = spec.parallaxFactor ?? 0.42;

  return {
    zoom,
    panX,
    panY,
    focusX,
    focusY,
    shakeX,
    shakeY,
    parallaxOffsetX: panX * pf,
    parallaxOffsetY: panY * pf,
    moveType: spec.type,
  };
}

/**
 * Applies camera transform with differential multi-layer depth scaling:
 * - Background layer: `depthScale = 0.45` (subtle parallax lag)
 * - Midground (characters & action): `depthScale = 1.0`
 * - Foreground props: `depthScale = 1.28` (moves slightly faster for true 2D cartoon depth)
 */
export function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  cam: CameraState,
  depthScale = 1.0
): void {
  const z = 1 + (cam.zoom - 1) * depthScale;
  const tx = (cam.panX + cam.shakeX) * depthScale;
  const ty = (cam.panY + cam.shakeY) * depthScale;
  ctx.translate(cam.focusX + tx, cam.focusY + ty);
  ctx.scale(z, z);
  ctx.translate(-cam.focusX, -cam.focusY);
}

/**
 * Story-driven non-blank scene entry transition overlay/transform helper (v3.4 Signature Transitions).
 * Always keeps the canvas fully painted (zero black or empty frames).
 */
export function renderEntryTransition(
  ctx: CanvasRenderingContext2D,
  type: SceneTransitionType,
  sceneProgress: number,
  color = '#93C5FD',
  durationRatio = 0.14
): void {
  if (type === 'cleanCut' || type === 'matchCut' || type === 'cameraContinuation') return;
  if (sceneProgress >= durationRatio) return;
  const tp = easeOutCubic(clamp(sceneProgress / durationRatio));

  ctx.save();
  if (type === 'doorWipe') {
    const edgeX = lerp(0, CANVAS_WIDTH + 40, tp);
    ctx.fillStyle = color;
    ctx.fillRect(edgeX, 0, CANVAS_WIDTH - edgeX + 40, CANVAS_HEIGHT);
    ctx.fillStyle = '#0B2F3A';
    ctx.fillRect(edgeX - 10, 0, 12, CANVAS_HEIGHT);
  } else if (type === 'objectWipe') {
    const sx = lerp(-120, CANVAS_WIDTH + 220, tp);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 180, 0);
    ctx.lineTo(sx + 40, CANVAS_HEIGHT);
    ctx.lineTo(sx - 140, CANVAS_HEIGHT);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'maskReveal' || type === 'softMask' || type === 'anatomicalReveal') {
    const maxR = 1280;
    const r = lerp(type === 'anatomicalReveal' ? 280 : 380, maxR, tp);
    ctx.globalAlpha = (1 - tp) * (type === 'softMask' ? 0.52 : 0.72);
    ctx.strokeStyle = type === 'anatomicalReveal' ? color : '#FFF8E6';
    ctx.lineWidth = Math.max(1, (maxR - r) * 0.65);
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.5, r + (maxR - r) * 0.32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'pawReveal') {
    const sc = lerp(0.5, 5.2, tp);
    ctx.globalAlpha = (1 - tp) * 0.42;
    ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.5);
    ctx.scale(sc, sc);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 28, 52, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [tx, ty] of [[-52, -16], [-18, -44], [18, -44], [52, -16]]) {
      ctx.beginPath();
      ctx.arc(tx, ty, 19, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'scientificFocusZoom') {
    const r = lerp(240, 860, tp);
    ctx.globalAlpha = (1 - tp) * 0.55;
    ctx.strokeStyle = color;
    ctx.lineWidth = 8 * (1 - tp * 0.5);
    ctx.beginPath();
    ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'focusTransition' || type === 'cameraPush') {
    ctx.globalAlpha = (1 - tp) * 0.22;
    ctx.fillStyle = '#FFF8E6';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
  ctx.restore();
}

import { VET_NOT_PALETTE as P } from './brandPalette';
import type { RenderLayer } from './interactionPhysics';
import { applyCentralStroke, roundedRectPath, withSafeContext } from './visualStyleEngine';

/**
 * Vet Not v3.4 — Scientific Motion Graphics, Anatomical Visualization & Visual Metaphor Engine
 *
 * Provides:
 * - 15 reusable scientific motion graphics with unified deterministic config
 *   (startTime, endTime, x, y, scale, color, easing, opacity, target, cameraSpace, layer)
 * - 10 simplified, scientifically accurate anatomical vector diagrams (clearly distinguished
 *   from everyday visual metaphors!)
 * - Clean visual metaphors: Territory Floorplan Map, Scent Particles, Sound Waves, Thermal Map
 */

export type MotionGraphicType =
  | 'anatomicalReveal'
  | 'organHighlight'
  | 'neuralSignal'
  | 'bloodFlow'
  | 'hormoneSignal'
  | 'soundWave'
  | 'scentParticles'
  | 'temperatureMap'
  | 'magnifier'
  | 'xrayReveal'
  | 'scientificArrow'
  | 'animatedTimeline'
  | 'comparison'
  | 'particleFlow'
  | 'warningPulse';

export const ALL_MOTION_GRAPHICS: readonly MotionGraphicType[] = [
  'anatomicalReveal',
  'organHighlight',
  'neuralSignal',
  'bloodFlow',
  'hormoneSignal',
  'soundWave',
  'scentParticles',
  'temperatureMap',
  'magnifier',
  'xrayReveal',
  'scientificArrow',
  'animatedTimeline',
  'comparison',
  'particleFlow',
  'warningPulse',
] as const;

export type AnatomyStructure =
  | 'brain'
  | 'nervousSystem'
  | 'heart'
  | 'lungs'
  | 'stomach'
  | 'intestines'
  | 'kidney'
  | 'bladder'
  | 'larynx'
  | 'skeleton';

export const ALL_ANATOMY_STRUCTURES: readonly AnatomyStructure[] = [
  'brain',
  'nervousSystem',
  'heart',
  'lungs',
  'stomach',
  'intestines',
  'kidney',
  'bladder',
  'larynx',
  'skeleton',
] as const;

export type EasingName = 'linear' | 'easeOut' | 'easeInOut' | 'pulse';

export interface MotionGraphicConfig {
  type: MotionGraphicType;
  startTime: number;
  endTime: number;
  x: number;
  y: number;
  scale?: number;
  color?: string;
  secondaryColor?: string;
  easing?: EasingName;
  opacity?: number;
  /** Optional world-space visual target (used by scientificArrow, neuralSignal, bloodFlow, particleFlow). */
  target?: { x: number; y: number };
  /** Whether graphic tracks camera world space or sits in screen UI space. */
  cameraSpace?: 'world' | 'screen';
  /** Target z-order layer in DynamicLayerQueue. */
  layer?: RenderLayer;
  /** Optional organ selector for anatomicalReveal / organHighlight / xrayReveal. */
  organ?: AnatomyStructure;
  /** Optional angle (radians) for directional soundWave. */
  angle?: number;
  /** Optional compact labels for comparison / animatedTimeline / temperatureMap. */
  label?: string;
  labelRight?: string;
}

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function evalEasing(t: number, mode: EasingName = 'easeOut'): number {
  const x = clamp(t);
  switch (mode) {
    case 'linear':
      return x;
    case 'easeInOut':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'pulse':
      return Math.sin(x * Math.PI);
    case 'easeOut':
    default:
      return 1 - Math.pow(1 - x, 3);
  }
}

// ============================================================================
// 1. SIMPLIFIED SCIENTIFICALLY ACCURATE ANATOMICAL VECTOR SYSTEM (10 Structures)
// ============================================================================

export function drawAnatomicalStructure(
  ctx: CanvasRenderingContext2D,
  structure: AnatomyStructure,
  cx: number,
  cy: number,
  scale = 1,
  color?: string,
  t = 0
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);
    applyCentralStroke(c, { tier: 'graphic', entityScale: scale });

    switch (structure) {
      case 'brain': {
        // Cerebrum + cerebellum + brainstem (simplified feline/mammalian lateral view)
        c.fillStyle = color ?? '#FDBA9B';
        c.beginPath();
        c.ellipse(-4, -6, 34, 24, -0.08, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Cerebellum (caudal, dorsal to brainstem)
        c.fillStyle = '#F7A583';
        c.beginPath();
        c.ellipse(24, 12, 14, 11, 0.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        // Brainstem
        c.fillStyle = '#FDBA9B';
        roundedRectPath(c, 8, 12, 12, 22, 5);
        c.fill();
        c.stroke();
        // Cortical gyri lines
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(-22, -10);
        c.quadraticCurveTo(-8, -18, 4, -8);
        c.moveTo(-16, 4);
        c.quadraticCurveTo(0, -4, 14, 2);
        c.stroke();
        break;
      }

      case 'nervousSystem': {
        // Brain node + spinal cord + radiating peripheral branches
        c.strokeStyle = color ?? P.gold;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-42, 0);
        c.lineTo(42, 0);
        c.stroke();
        c.lineWidth = 3;
        for (const nx of [-24, -6, 12, 28]) {
          c.beginPath();
          c.moveTo(nx, 0);
          c.lineTo(nx + 6, -18);
          c.moveTo(nx, 0);
          c.lineTo(nx + 6, 18);
          c.stroke();
        }
        c.fillStyle = P.gold;
        c.strokeStyle = P.ink;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(-44, 0, 12, 9, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        break;
      }

      case 'heart': {
        // 4-chambered conical heart silhouette with aortic arch & cranial vena cava
        const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 6.2)), 4) * 0.08;
        c.scale(beat, beat);
        c.strokeStyle = P.ink;
        c.fillStyle = color ?? '#EF4444';
        // Aorta arch
        c.beginPath();
        c.moveTo(-4, -18);
        c.quadraticCurveTo(-2, -38, 14, -34);
        c.lineTo(14, -18);
        c.closePath();
        c.fill();
        c.stroke();
        // Ventricles/atria
        c.beginPath();
        c.moveTo(0, 28);
        c.bezierCurveTo(-28, 12, -28, -22, -6, -22);
        c.bezierCurveTo(6, -24, 28, -16, 22, 8);
        c.quadraticCurveTo(14, 22, 0, 28);
        c.closePath();
        c.fill();
        c.stroke();
        // Septum cue
        c.strokeStyle = 'rgba(255,255,255,0.45)';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(0, -14);
        c.lineTo(0, 18);
        c.stroke();
        break;
      }

      case 'lungs': {
        // Trachea + left & right lobed lungs
        c.fillStyle = '#CBD5E1';
        roundedRectPath(c, -6, -34, 12, 24, 4);
        c.fill();
        c.stroke();
        c.fillStyle = color ?? '#FBCFE8';
        c.beginPath();
        c.ellipse(-19, 4, 15, 24, 0.16, 0, Math.PI * 2);
        c.ellipse(19, 4, 15, 24, -0.16, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        break;
      }

      case 'stomach': {
        // J-shaped monogastric stomach (fundus, body, pylorus)
        c.fillStyle = color ?? '#FDBA9B';
        c.beginPath();
        c.moveTo(-12, -26);
        c.bezierCurveTo(-36, -18, -32, 24, 2, 24);
        c.bezierCurveTo(24, 24, 32, 4, 22, -8);
        c.bezierCurveTo(14, -16, 6, 4, -2, -2);
        c.quadraticCurveTo(-6, -14, -4, -26);
        c.closePath();
        c.fill();
        c.stroke();
        break;
      }

      case 'intestines': {
        // Coiled small intestine loops framed by colon arc
        c.strokeStyle = P.ink;
        c.lineWidth = 14;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        const trace = () => {
          c.beginPath();
          c.moveTo(-24, -18);
          c.lineTo(20, -18);
          c.arc(20, -6, 12, -Math.PI / 2, Math.PI / 2);
          c.lineTo(-20, 6);
          c.arc(-20, 16, 10, -Math.PI / 2, Math.PI / 2, true);
          c.lineTo(24, 26);
        };
        trace();
        c.stroke();
        c.strokeStyle = color ?? '#FDBA9B';
        c.lineWidth = 8;
        trace();
        c.stroke();
        break;
      }

      case 'kidney': {
        // Bean-shaped retroperitoneal kidney with renal hilus
        c.fillStyle = color ?? '#B45309';
        c.beginPath();
        c.moveTo(-4, -26);
        c.bezierCurveTo(-28, -26, -30, 26, -4, 26);
        c.bezierCurveTo(18, 26, 22, 10, 8, 4);
        c.bezierCurveTo(2, 0, 2, 0, 8, -4);
        c.bezierCurveTo(22, -10, 18, -26, -4, -26);
        c.closePath();
        c.fill();
        c.stroke();
        // Ureter line
        c.strokeStyle = P.sky;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(8, 2);
        c.quadraticCurveTo(22, 8, 24, 28);
        c.stroke();
        break;
      }

      case 'bladder': {
        // Pear-shaped urinary bladder + bilateral ureters + urethra
        c.strokeStyle = P.ink;
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-20, -32);
        c.lineTo(-8, -14);
        c.moveTo(20, -32);
        c.lineTo(8, -14);
        c.stroke();
        c.fillStyle = color ?? P.bladderFill;
        c.beginPath();
        c.moveTo(0, 22);
        c.bezierCurveTo(-26, 12, -26, -22, 0, -24);
        c.bezierCurveTo(26, -22, 26, 12, 0, 22);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = color ?? P.bladderFill;
        roundedRectPath(c, -5, 19, 10, 18, 4);
        c.fill();
        c.stroke();
        break;
      }

      case 'larynx': {
        // Cartilaginous laryngeal box + tracheal rings (vocal fold origin)
        c.fillStyle = color ?? '#E2E8F0';
        roundedRectPath(c, -16, -28, 32, 24, 8);
        c.fill();
        c.stroke();
        roundedRectPath(c, -10, -4, 20, 32, 6);
        c.fill();
        c.stroke();
        c.lineWidth = 2.4;
        for (const ry of [4, 12, 20]) {
          c.beginPath();
          c.moveTo(-9, ry);
          c.lineTo(9, ry);
          c.stroke();
        }
        break;
      }

      case 'skeleton': {
        // Simplified vertebral column + ribcage + skull/pelvis landmarks
        c.strokeStyle = color ?? P.white;
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(-36, -6);
        c.quadraticCurveTo(0, -14, 38, -2);
        c.stroke();
        c.lineWidth = 3.5;
        for (const rx of [-14, -4, 6, 16]) {
          c.beginPath();
          c.moveTo(rx, -10);
          c.quadraticCurveTo(rx - 3, 10, rx + 2, 18);
          c.stroke();
        }
        c.fillStyle = color ?? P.white;
        c.strokeStyle = P.ink;
        c.lineWidth = 2.5;
        c.beginPath();
        c.ellipse(-40, -10, 12, 9, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        break;
      }
    }
  });
}

// ============================================================================
// 2. 15 REUSABLE SCIENTIFIC MOTION GRAPHICS
// ============================================================================

/**
 * Renders any of the 15 Vet Not scientific motion graphics deterministically at timeline time `t`.
 * Automatically respects `[startTime, endTime]`, easing curve, opacity, scale, and brand palette.
 */
export function renderScientificGraphic(
  ctx: CanvasRenderingContext2D,
  cfg: MotionGraphicConfig,
  t: number
): void {
  if (t < cfg.startTime || t > cfg.endTime) return;
  const dur = Math.max(0.001, cfg.endTime - cfg.startTime);
  const rawP = clamp((t - cfg.startTime) / dur);
  const ep = evalEasing(rawP, cfg.easing ?? 'easeOut');
  const sc = cfg.scale ?? 1;
  const baseAlpha = cfg.opacity ?? 1;
  const fadeEdge = Math.min(1, rawP / 0.12) * Math.min(1, (1 - rawP) / 0.12);
  const alpha = baseAlpha * clamp(fadeEdge, 0, 1);
  if (alpha <= 0.01) return;

  const primary = cfg.color ?? P.teal;
  const secondary = cfg.secondaryColor ?? P.gold;

  withSafeContext(ctx, (c) => {
    c.globalAlpha *= alpha;

    switch (cfg.type) {
      case 'anatomicalReveal': {
        const r = 64 * sc * (0.35 + 0.65 * ep);
        c.fillStyle = 'rgba(255, 248, 230, 0.94)';
        applyCentralStroke(c, { tier: 'graphic', color: primary });
        c.beginPath();
        c.arc(cfg.x, cfg.y, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.save();
        c.beginPath();
        c.arc(cfg.x, cfg.y, Math.max(2, r - 4), 0, Math.PI * 2);
        c.clip();
        drawAnatomicalStructure(c, cfg.organ ?? 'brain', cfg.x, cfg.y, sc * 0.92, undefined, t);
        c.restore();
        break;
      }

      case 'organHighlight': {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
        c.fillStyle = `rgba(251, 191, 36, ${(0.18 + pulse * 0.16).toFixed(3)})`;
        c.beginPath();
        c.arc(cfg.x, cfg.y, (54 + pulse * 10) * sc, 0, Math.PI * 2);
        c.fill();
        drawAnatomicalStructure(c, cfg.organ ?? 'heart', cfg.x, cfg.y, sc, primary, t);
        break;
      }

      case 'neuralSignal': {
        const tx = cfg.target?.x ?? cfg.x + 180 * sc;
        const ty = cfg.target?.y ?? cfg.y - 40 * sc;
        const mx = (cfg.x + tx) * 0.5;
        const my = (cfg.y + ty) * 0.5 - 38 * sc;
        c.strokeStyle = 'rgba(15, 118, 110, 0.35)';
        c.lineWidth = 4 * sc;
        c.setLineDash([8 * sc, 8 * sc]);
        c.beginPath();
        c.moveTo(cfg.x, cfg.y);
        c.quadraticCurveTo(mx, my, tx, ty);
        c.stroke();
        c.setLineDash([]);
        // Traveling action-potential pulse dot
        for (let i = 0; i < 2; i++) {
          const u = (t * 1.6 + i * 0.5) % 1;
          const px = (1 - u) * (1 - u) * cfg.x + 2 * (1 - u) * u * mx + u * u * tx;
          const py = (1 - u) * (1 - u) * cfg.y + 2 * (1 - u) * u * my + u * u * ty;
          c.fillStyle = secondary;
          c.beginPath();
          c.arc(px, py, 7.5 * sc, 0, Math.PI * 2);
          c.fill();
        }
        break;
      }

      case 'bloodFlow': {
        const tx = cfg.target?.x ?? cfg.x + 170 * sc;
        const ty = cfg.target?.y ?? cfg.y;
        c.strokeStyle = 'rgba(239, 68, 68, 0.32)';
        c.lineWidth = 14 * sc;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cfg.x, cfg.y);
        c.lineTo(tx, ty);
        c.stroke();
        c.fillStyle = P.red;
        for (let i = 0; i < 4; i++) {
          const u = (t * 1.1 + i * 0.25) % 1;
          const px = cfg.x + (tx - cfg.x) * u;
          const py = cfg.y + (ty - cfg.y) * u + Math.sin(u * Math.PI * 4 + i) * 2.5;
          c.beginPath();
          c.ellipse(px, py, 7 * sc, 4.5 * sc, 0, 0, Math.PI * 2);
          c.fill();
        }
        break;
      }

      case 'hormoneSignal': {
        for (let i = 0; i < 5; i++) {
          const u = (t * 0.65 + i * 0.2) % 1;
          const ang = i * 1.25 + u * 0.8;
          const dist = (18 + u * 54) * sc;
          const px = cfg.x + Math.cos(ang) * dist;
          const py = cfg.y + Math.sin(ang) * dist;
          c.globalAlpha = alpha * Math.sin(u * Math.PI);
          c.fillStyle = i % 2 === 0 ? P.mint : secondary;
          c.strokeStyle = P.ink;
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(px, py, 6.5 * sc, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        }
        break;
      }

      case 'soundWave': {
        const ang = cfg.angle ?? 0;
        c.translate(cfg.x, cfg.y);
        c.rotate(ang);
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const wp = (t * 2.1 + i * 0.33) % 1;
          c.strokeStyle = i % 2 === 0 ? primary : secondary;
          c.globalAlpha = alpha * (1 - wp) * 0.88;
          c.lineWidth = (5.2 - wp * 1.8) * sc;
          c.beginPath();
          c.arc(0, 0, (20 + wp * 62) * sc, -0.56, 0.56);
          c.stroke();
        }
        break;
      }

      case 'scentParticles': {
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const sp = (t * 0.9 + i * 0.33) % 1;
          const ox = (i - 1) * 24 * sc;
          const oy = -sp * 56 * sc;
          c.globalAlpha = alpha * Math.sin(sp * Math.PI) * 0.85;
          c.strokeStyle = i === 1 ? primary : secondary;
          c.lineWidth = 3.8 * sc;
          c.beginPath();
          c.moveTo(cfg.x + ox, cfg.y + oy + 20 * sc);
          c.quadraticCurveTo(
            cfg.x + ox + 14 * sc * Math.sin(t * 4 + i),
            cfg.y + oy,
            cfg.x + ox - 4 * sc,
            cfg.y + oy - 18 * sc
          );
          c.stroke();
          // Tiny floating odor molecule dot
          c.fillStyle = secondary;
          c.beginPath();
          c.arc(cfg.x + ox + 8 * sc, cfg.y + oy - 12 * sc, 4 * sc, 0, Math.PI * 2);
          c.fill();
        }
        break;
      }

      case 'temperatureMap': {
        // Minimal flat-vector cool vs warm thermal zone indicator (no messy neon heatmap!)
        const rx = 185 * sc;
        const ry = 42 * sc;
        const g = c.createRadialGradient(cfg.x, cfg.y, rx * 0.1, cfg.x, cfg.y, rx);
        g.addColorStop(0, 'rgba(147, 197, 253, 0.42)');
        g.addColorStop(0.6, 'rgba(167, 243, 208, 0.24)');
        g.addColorStop(1, 'rgba(147, 197, 253, 0)');
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(cfg.x, cfg.y, rx, ry, 0, 0, Math.PI * 2);
        c.fill();

        // Gentle concentric cool isotherm rings
        for (let i = 0; i < 2; i++) {
          const rp = (t * 0.7 + i * 0.5) % 1;
          c.strokeStyle = `rgba(15, 118, 110, ${((1 - rp) * 0.34).toFixed(3)})`;
          c.lineWidth = 3;
          c.setLineDash([12, 10]);
          c.beginPath();
          c.ellipse(cfg.x, cfg.y, rx * (0.45 + rp * 0.55), ry * (0.45 + rp * 0.55), 0, 0, Math.PI * 2);
          c.stroke();
          c.setLineDash([]);
        }
        break;
      }

      case 'magnifier': {
        const r = 48 * sc * (0.6 + 0.4 * ep);
        c.strokeStyle = P.ink;
        c.lineWidth = 10 * sc;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cfg.x + r * 0.7, cfg.y + r * 0.7);
        c.lineTo(cfg.x + r * 1.45, cfg.y + r * 1.45);
        c.stroke();
        c.fillStyle = 'rgba(224, 242, 254, 0.5)';
        c.lineWidth = 5 * sc;
        c.beginPath();
        c.arc(cfg.x, cfg.y, r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.85)';
        c.lineWidth = 4 * sc;
        c.beginPath();
        c.arc(cfg.x, cfg.y, r * 0.72, Math.PI * 1.1, Math.PI * 1.48);
        c.stroke();
        break;
      }

      case 'xrayReveal': {
        const w = 136 * sc;
        const h = 92 * sc;
        c.fillStyle = 'rgba(11, 47, 58, 0.9)';
        roundedRectPath(c, cfg.x - w / 2, cfg.y - h / 2, w, h, 18 * sc);
        c.fill();
        c.strokeStyle = P.sky;
        c.lineWidth = 3.5;
        c.stroke();
        drawAnatomicalStructure(c, cfg.organ ?? 'skeleton', cfg.x, cfg.y, sc * 0.85, '#E0F2FE', t);
        break;
      }

      case 'scientificArrow': {
        const tx = cfg.target?.x ?? cfg.x + 120 * sc;
        const ty = cfg.target?.y ?? cfg.y;
        const ex = cfg.x + (tx - cfg.x) * ep;
        const ey = cfg.y + (ty - cfg.y) * ep;
        const ang = Math.atan2(ty - cfg.y, tx - cfg.x);
        c.strokeStyle = primary;
        c.lineWidth = 5 * sc;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(cfg.x, cfg.y);
        c.lineTo(ex, ey);
        c.stroke();
        if (ep > 0.25) {
          c.fillStyle = primary;
          c.beginPath();
          c.moveTo(ex, ey);
          c.lineTo(ex - Math.cos(ang - 0.52) * 16 * sc, ey - Math.sin(ang - 0.52) * 16 * sc);
          c.lineTo(ex - Math.cos(ang + 0.52) * 16 * sc, ey - Math.sin(ang + 0.52) * 16 * sc);
          c.closePath();
          c.fill();
        }
        break;
      }

      case 'animatedTimeline': {
        const w = 320 * sc;
        c.fillStyle = 'rgba(11, 47, 58, 0.16)';
        roundedRectPath(c, cfg.x - w / 2, cfg.y - 6, w, 12, 6);
        c.fill();
        c.fillStyle = primary;
        roundedRectPath(c, cfg.x - w / 2, cfg.y - 6, w * ep, 12, 6);
        c.fill();
        c.fillStyle = secondary;
        c.strokeStyle = P.ink;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(cfg.x - w / 2 + w * ep, cfg.y, 11 * sc, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        break;
      }

      case 'comparison': {
        const w = 240 * sc;
        const h = 58 * sc;
        c.fillStyle = P.mint;
        roundedRectPath(c, cfg.x - w / 2, cfg.y - h / 2, w / 2 - 4, h, 14);
        c.fill();
        applyCentralStroke(c, { tier: 'background' });
        c.stroke();
        c.fillStyle = '#FEE2E2';
        roundedRectPath(c, cfg.x + 4, cfg.y - h / 2, w / 2 - 4, h, 14);
        c.fill();
        c.stroke();
        break;
      }

      case 'particleFlow': {
        const tx = cfg.target?.x ?? cfg.x + 150 * sc;
        const ty = cfg.target?.y ?? cfg.y - 40 * sc;
        for (let i = 0; i < 6; i++) {
          const u = (t * 1.2 + i / 6) % 1;
          const px = cfg.x + (tx - cfg.x) * u;
          const py = cfg.y + (ty - cfg.y) * u + Math.sin(u * Math.PI * 3 + i) * 12 * sc;
          c.globalAlpha = alpha * Math.sin(u * Math.PI);
          c.fillStyle = i % 2 === 0 ? primary : secondary;
          c.beginPath();
          c.arc(px, py, (4 + (i % 2) * 2) * sc, 0, Math.PI * 2);
          c.fill();
        }
        break;
      }

      case 'warningPulse': {
        for (let i = 0; i < 2; i++) {
          const wp = (t * 1.55 + i * 0.5) % 1;
          c.strokeStyle = primary;
          c.globalAlpha = alpha * (1 - wp) * 0.72;
          c.lineWidth = (5 - wp * 2.5) * sc;
          c.beginPath();
          c.arc(cfg.x, cfg.y, (34 + wp * 58) * sc, 0, Math.PI * 2);
          c.stroke();
        }
        break;
      }
    }
  });
}

// ============================================================================
// 3. VISUAL METAPHOR: MINIMALIST ANIMATED TERRITORY FLOORPLAN MAP (Used in T3)
// ============================================================================

/**
 * Clean minimalist home territory mini-map metaphor showing how a cat patrols
 * connected rooms and notices the closed bathroom zone (no clutter, brand colors only).
 */
export function drawTerritoryMapOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  progress: number,
  t: number,
  font: string
): void {
  const p = clamp(progress);
  const enter = evalEasing(clamp(p / 0.18), 'easeOut');

  withSafeContext(ctx, (c) => {
    c.translate(x + w / 2, y + h / 2);
    c.scale(0.88 + 0.12 * enter, 0.88 + 0.12 * enter);
    c.translate(-w / 2, -h / 2);

    // Soft floating card shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.18)';
    roundedRectPath(c, 5, 7, w, h, 20);
    c.fill();

    // Card background
    c.fillStyle = 'rgba(255, 248, 230, 0.96)';
    roundedRectPath(c, 0, 0, w, h, 20);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();

    // Small header strip
    c.fillStyle = P.navy;
    roundedRectPath(c, 0, 0, w, 34, 20);
    c.fill();
    c.fillRect(0, 18, w, 16);
    c.fillStyle = P.mint;
    c.font = `800 15px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('EV BÖLGE HARİTASI', w / 2, 18);

    // 3 connected flat floorplan rooms: Salon | Koridor | WC (locked/highlighted)
    const pad = 16;
    const ry = 46;
    const rh = h - 62;
    const salonW = (w - pad * 2) * 0.44;
    const hallW = (w - pad * 2) * 0.28;
    const wcW = (w - pad * 2) * 0.28;

    // Salon (warm mint patrol zone)
    c.fillStyle = 'rgba(167, 243, 208, 0.55)';
    roundedRectPath(c, pad, ry, salonW - 4, rh, 10);
    c.fill();
    c.strokeStyle = P.teal;
    c.lineWidth = 2.6;
    c.stroke();

    // Koridor
    const hx = pad + salonW;
    c.fillStyle = 'rgba(246, 222, 192, 0.65)';
    roundedRectPath(c, hx, ry + 14, hallW - 4, rh - 28, 8);
    c.fill();
    c.stroke();

    // Banyo / WC (pulsing gold attention when cat reaches door!)
    const wx = hx + hallW;
    const wcPulse = p > 0.62 ? 0.45 + 0.35 * Math.sin(t * 7) : 0.35;
    c.fillStyle = p > 0.62 ? `rgba(251, 191, 36, ${wcPulse.toFixed(2)})` : 'rgba(147, 197, 253, 0.55)';
    roundedRectPath(c, wx, ry, wcW, rh, 10);
    c.fill();
    c.strokeStyle = p > 0.62 ? P.amberDeep : P.ink;
    c.lineWidth = 3;
    c.stroke();

    // Closed door bar between corridor and WC
    c.strokeStyle = P.red;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(wx - 2, ry + 20);
    c.lineTo(wx - 2, ry + rh - 20);
    c.stroke();

    // Micro room labels
    c.fillStyle = P.ink;
    c.font = `800 13px ${font}`;
    c.fillText('SALON', pad + (salonW - 4) / 2, ry + rh - 14);
    c.fillText('WC', wx + wcW / 2, ry + rh / 2 + 1);

    // Animated golden patrol dot moving from Salon -> Koridor -> closed WC door
    const dotP = clamp(p / 0.72);
    const dx = pad + 26 + (wx - 14 - (pad + 26)) * evalEasing(dotP, 'easeInOut');
    const dy = ry + rh * 0.46 + Math.sin(dotP * Math.PI * 2) * 8;

    c.strokeStyle = P.gold;
    c.lineWidth = 3.5;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.moveTo(pad + 26, ry + rh * 0.46);
    c.lineTo(dx, dy);
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = P.amberCat;
    c.strokeStyle = P.ink;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(dx, dy, 8.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

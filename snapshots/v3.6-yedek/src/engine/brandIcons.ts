import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCentralStroke, roundedRectPath, withSafeContext } from './visualStyleEngine';

/**
 * Vet Not v3.4 — Brand Icon Library (15 uniform rounded vector icons)
 *
 * Every icon shares the exact #0B2F3A rounded stroke standard and stays visually
 * balanced so icons always support — never overpower — main characters.
 */

export type BrandIconName =
  | 'paw'
  | 'heart'
  | 'brain'
  | 'ear'
  | 'eye'
  | 'nose'
  | 'waterDrop'
  | 'foodBowl'
  | 'thermometer'
  | 'stethoscope'
  | 'warning'
  | 'check'
  | 'scientificSource'
  | 'question'
  | 'magnifier';

export const ALL_BRAND_ICONS: readonly BrandIconName[] = [
  'paw',
  'heart',
  'brain',
  'ear',
  'eye',
  'nose',
  'waterDrop',
  'foodBowl',
  'thermometer',
  'stethoscope',
  'warning',
  'check',
  'scientificSource',
  'question',
  'magnifier',
] as const;

export interface BrandIconOptions {
  fill?: string;
  accent?: string;
  stroke?: string;
  strokeWidth?: number;
  alpha?: number;
  withBadge?: boolean;
  badgeFill?: string;
}

/**
 * Draws any of the 15 Vet Not brand icons centered at (cx, cy) with logical diameter `size`.
 */
export function drawBrandIcon(
  ctx: CanvasRenderingContext2D,
  name: BrandIconName,
  cx: number,
  cy: number,
  size: number,
  opts: BrandIconOptions = {}
): void {
  const sc = size / 48;
  withSafeContext(ctx, (c) => {
    c.globalAlpha *= opts.alpha ?? 1;
    c.translate(cx, cy);

    if (opts.withBadge) {
      const r = size * 0.7;
      c.fillStyle = 'rgba(11, 47, 58, 0.16)';
      c.beginPath();
      c.arc(3, 5, r, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = opts.badgeFill ?? P.white;
      applyCentralStroke(c, { tier: 'icon', color: opts.stroke ?? P.ink });
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    c.scale(sc, sc);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = opts.stroke ?? P.ink;
    c.lineWidth = opts.strokeWidth ?? 3.4;

    switch (name) {
      case 'paw': {
        c.fillStyle = opts.fill ?? P.teal;
        c.beginPath();
        c.ellipse(0, 8, 12, 9.5, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        const toes: Array<[number, number, number]> = [
          [-13, -4, -0.32],
          [-4.8, -11.5, -0.1],
          [4.8, -11.5, 0.1],
          [13, -4, 0.32],
        ];
        for (const [tx, ty, rot] of toes) {
          c.save();
          c.translate(tx, ty);
          c.rotate(rot);
          c.beginPath();
          c.ellipse(0, 0, 4.4, 6, 0, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.restore();
        }
        break;
      }

      case 'heart': {
        c.fillStyle = opts.fill ?? P.gold;
        c.beginPath();
        c.moveTo(0, 15);
        c.bezierCurveTo(-22, -1, -21, -18, -8, -18);
        c.bezierCurveTo(-2, -18, 0, -12, 0, -12);
        c.bezierCurveTo(0, -12, 2, -18, 8, -18);
        c.bezierCurveTo(21, -18, 22, -1, 0, 15);
        c.closePath();
        c.fill();
        c.stroke();
        // Tiny top-left highlight
        c.fillStyle = 'rgba(255,255,255,0.45)';
        c.beginPath();
        c.ellipse(-8.5, -9, 3.5, 2.1, -0.55, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'brain': {
        c.fillStyle = opts.fill ?? '#FDBA9B';
        c.beginPath();
        c.ellipse(-6, 0, 11, 14, -0.1, 0, Math.PI * 2);
        c.ellipse(6, 0, 11, 14, 0.1, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(0, -13);
        c.lineTo(0, 13);
        c.moveTo(-11, -4);
        c.quadraticCurveTo(-5, -1, -7, 5);
        c.moveTo(11, -4);
        c.quadraticCurveTo(5, -1, 7, 5);
        c.stroke();
        break;
      }

      case 'ear': {
        c.fillStyle = opts.fill ?? P.amberCat;
        c.beginPath();
        c.moveTo(-13, 14);
        c.quadraticCurveTo(-15, -12, 2, -18);
        c.quadraticCurveTo(15, -4, 13, 14);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = opts.accent ?? '#FBCFE8';
        c.beginPath();
        c.moveTo(-6, 10);
        c.quadraticCurveTo(-7, -4, 1, -10);
        c.quadraticCurveTo(7, -1, 6, 10);
        c.closePath();
        c.fill();
        break;
      }

      case 'eye': {
        c.fillStyle = P.white;
        c.beginPath();
        c.moveTo(-19, 0);
        c.quadraticCurveTo(0, -15, 19, 0);
        c.quadraticCurveTo(0, 15, -19, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = opts.fill ?? P.teal;
        c.beginPath();
        c.arc(0, 0, 7.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = P.ink;
        c.beginPath();
        c.ellipse(0, 0, 2.8, 5.4, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = P.white;
        c.beginPath();
        c.arc(-2.4, -2.6, 1.8, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'nose': {
        c.fillStyle = opts.fill ?? '#FB7185';
        c.beginPath();
        c.moveTo(-13, -7);
        c.quadraticCurveTo(0, -12, 13, -7);
        c.quadraticCurveTo(15, 2, 0, 11);
        c.quadraticCurveTo(-15, 2, -13, -7);
        c.closePath();
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(0, 11);
        c.lineTo(0, 16);
        c.stroke();
        break;
      }

      case 'waterDrop': {
        c.fillStyle = opts.fill ?? P.sky;
        c.beginPath();
        c.moveTo(0, -18);
        c.bezierCurveTo(14, -2, 15, 16, 0, 17);
        c.bezierCurveTo(-15, 16, -14, -2, 0, -18);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.65)';
        c.beginPath();
        c.ellipse(-4.5, 3, 2.6, 5.5, -0.25, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'foodBowl': {
        c.fillStyle = opts.accent ?? P.amberDeep;
        c.beginPath();
        c.ellipse(0, -3, 12, 6, 0, Math.PI, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = opts.fill ?? P.teal;
        c.beginPath();
        c.moveTo(-16, -2);
        c.lineTo(16, -2);
        c.lineTo(20, 14);
        c.lineTo(-20, 14);
        c.closePath();
        c.fill();
        c.stroke();
        break;
      }

      case 'thermometer': {
        c.fillStyle = P.white;
        roundedRectPath(c, -6, -19, 12, 26, 6);
        c.fill();
        c.stroke();
        c.fillStyle = opts.fill ?? P.sky;
        c.beginPath();
        c.arc(0, 10, 9.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillRect(-3, -6, 6, 14);
        c.lineWidth = 2.2;
        for (const ty of [-12, -6, 0]) {
          c.beginPath();
          c.moveTo(7, ty);
          c.lineTo(12, ty);
          c.stroke();
        }
        break;
      }

      case 'stethoscope': {
        c.beginPath();
        c.moveTo(-11, -16);
        c.lineTo(-11, -4);
        c.arc(0, -4, 11, Math.PI, 0, true);
        c.lineTo(11, -16);
        c.moveTo(0, 7);
        c.quadraticCurveTo(0, 17, 11, 15);
        c.quadraticCurveTo(17, 14, 17, 7);
        c.stroke();
        c.fillStyle = opts.fill ?? P.mint;
        c.beginPath();
        c.arc(17, 5, 5.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        break;
      }

      case 'warning': {
        c.fillStyle = opts.fill ?? P.red;
        c.beginPath();
        c.moveTo(0, -17);
        c.lineTo(18, 15);
        c.lineTo(-18, 15);
        c.closePath();
        c.fill();
        c.stroke();
        c.strokeStyle = P.white;
        c.lineWidth = 3.8;
        c.beginPath();
        c.moveTo(0, -6);
        c.lineTo(0, 4);
        c.stroke();
        c.fillStyle = P.white;
        c.beginPath();
        c.arc(0, 10, 2.3, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'check': {
        c.fillStyle = opts.fill ?? P.mint;
        c.beginPath();
        c.arc(0, 0, 17, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = P.teal;
        c.lineWidth = 4.4;
        c.beginPath();
        c.moveTo(-8, 1);
        c.lineTo(-2, 7);
        c.lineTo(9, -6);
        c.stroke();
        break;
      }

      case 'scientificSource': {
        c.fillStyle = opts.fill ?? P.white;
        roundedRectPath(c, -14, -17, 28, 34, 5);
        c.fill();
        c.stroke();
        c.strokeStyle = opts.accent ?? P.teal;
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(-8, -8);
        c.lineTo(8, -8);
        c.moveTo(-8, 0);
        c.lineTo(8, 0);
        c.moveTo(-8, 8);
        c.lineTo(3, 8);
        c.stroke();
        break;
      }

      case 'question': {
        c.fillStyle = opts.fill ?? P.gold;
        c.beginPath();
        c.arc(0, 0, 18, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = P.ink;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, -4, 6.2, Math.PI * 0.95, Math.PI * 2.15);
        c.quadraticCurveTo(5, 3, 0, 5);
        c.stroke();
        c.fillStyle = P.ink;
        c.beginPath();
        c.arc(0, 11, 2.5, 0, Math.PI * 2);
        c.fill();
        break;
      }

      case 'magnifier': {
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(6, 6);
        c.lineTo(17, 17);
        c.stroke();
        c.fillStyle = opts.fill ?? 'rgba(147, 197, 253, 0.45)';
        c.lineWidth = 3.6;
        c.beginPath();
        c.arc(-3, -3, 12.5, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.85)';
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(-3, -3, 8, Math.PI * 1.08, Math.PI * 1.48);
        c.stroke();
        break;
      }
    }
  });
}

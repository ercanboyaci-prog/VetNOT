import type { Vec2 } from '../../engine/interactionPhysics';

/**
 * Vet Not v3.6.1 — Physical Interaction Anchor System Integration
 *
 * Exposes exact world-space anchor coordinates matching the new v3.6.1
 * character proportions so hand-to-head petting, stethoscope-to-chest
 * auscultation, paw-to-floor grounding, and mouth-to-water contact stay locked.
 */

export interface HumanWorldAnchors {
  head: Vec2;
  neck: Vec2;
  shoulderLeft: Vec2;
  shoulderRight: Vec2;
  elbowLeft: Vec2;
  elbowRight: Vec2;
  handLeft: Vec2;
  handRight: Vec2;
  hip: Vec2;
  kneeLeft: Vec2;
  kneeRight: Vec2;
  footLeft: Vec2;
  footRight: Vec2;
}

export interface AnimalWorldAnchors {
  head: Vec2;
  mouth: Vec2;
  nose: Vec2;
  earLeft: Vec2;
  earRight: Vec2;
  neck: Vec2;
  chest: Vec2;
  back: Vec2;
  abdomen: Vec2;
  frontPawLeft: Vec2;
  frontPawRight: Vec2;
  rearPawLeft: Vec2;
  rearPawRight: Vec2;
  tailBase: Vec2;
  tailTip: Vec2;
}

export function transformAnchor(
  originX: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  lx: number,
  ly: number
): Vec2 {
  return {
    x: Number((originX + facing * lx * scale).toFixed(2)),
    y: Number((groundY + ly * scale).toFixed(2)),
  };
}

export function computeHumanContactDistance(a: Vec2, b: Vec2): number {
  return Number(Math.hypot(a.x - b.x, a.y - b.y).toFixed(2));
}

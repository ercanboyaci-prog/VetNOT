/**
 * Vet Not V3.6.3.1 — Smooth Pose Transition Engine (§13)
 *
 * Cross-blends locomotion weights, posture drops, torso lean, arm reach, and
 * expressions with C1 cubic Hermite curves (smoothstep) so characters NEVER
 * pop suddenly in size, ground height, or silhouette during animation changes!
 */

export type TransitionType =
  | 'sitToStand'
  | 'walkToStop'
  | 'standToBend'
  | 'bendToPet'
  | 'standToReachDoor'
  | 'catWalkToSit'
  | 'catStretchToIdle'
  | 'catIdleToDrink';

export function smoothstep01(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
}

export function smootherstep01(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  return c * c * c * (c * (c * 6 - 15) + 10);
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

export interface TransitionSample {
  type: TransitionType;
  /** Raw normalized time [0..1] */
  u: number;
  /** C2 eased blend weight [0..1] */
  w: number;
  /** Blend factor for walking gait amplitude */
  walkBlend: number;
  /** Blend factor for forward bend / crouch */
  bendBlend: number;
  /** Blend factor for IK hand contact engagement */
  contactBlend: number;
  /** Blend factor for seated posture (cat) */
  sitBlend: number;
  /** Scale invariance guarantee (always 1.000!) */
  scaleFactor: number;
  /** Ground contact height offset (always 0.00!) */
  groundOffsetPx: number;
}

export function evaluatePoseTransition(type: TransitionType, rawU: number): TransitionSample {
  const u = Math.max(0, Math.min(1, rawU));
  const w = smootherstep01(u);

  switch (type) {
    case 'walkToStop':
      return { type, u, w, walkBlend: 1 - w, bendBlend: 0, contactBlend: 0, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
    case 'standToBend':
      return { type, u, w, walkBlend: 0, bendBlend: w, contactBlend: 0, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
    case 'bendToPet':
      return { type, u, w, walkBlend: 0, bendBlend: lerp(0.75, 1.0, w), contactBlend: w, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
    case 'standToReachDoor':
      return { type, u, w, walkBlend: 0, bendBlend: w * 0.25, contactBlend: w, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
    case 'sitToStand':
      return { type, u, w, walkBlend: 0, bendBlend: (1 - w) * 0.55, contactBlend: 0, sitBlend: 1 - w, scaleFactor: 1, groundOffsetPx: 0 };
    case 'catWalkToSit':
      return { type, u, w, walkBlend: 1 - w, bendBlend: 0, contactBlend: 0, sitBlend: w, scaleFactor: 1, groundOffsetPx: 0 };
    case 'catStretchToIdle':
      return { type, u, w, walkBlend: 0, bendBlend: 1 - w, contactBlend: 0, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
    case 'catIdleToDrink':
      return { type, u, w, walkBlend: 0, bendBlend: w, contactBlend: w, sitBlend: 0, scaleFactor: 1, groundOffsetPx: 0 };
  }
}

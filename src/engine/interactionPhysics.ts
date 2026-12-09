import { VET_NOT_PALETTE as P } from './brandPalette';
import type { CatMotionPose, HumanMotionPose } from './motionEngine';

/**
 * Vet Not v3.3.1 — Reusable Interaction Physics, Anchors, Dynamic Layers,
 * Outline Consistency, Smart Framing & Dynamic Safe Zone Engine.
 *
 * Shared across all Vet Not Shorts (cats, dogs, humans, veterinarians) so
 * object-character contacts are always solved in world coordinates.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export type AnchorKind =
  | 'doorHandle'
  | 'doorBottom'
  | 'faucetOutlet'
  | 'waterStream'
  | 'catHead'
  | 'catBack'
  | 'catMouth'
  | 'catPaw'
  | 'ownerHand'
  | 'foodBowl'
  | 'waterBowl'
  | 'examinationTable'
  | 'floorContact';

export interface WorldAnchor extends Vec2 {
  kind: AnchorKind;
}

export type InteractionPhase = 'approach' | 'reach' | 'contact' | 'hold' | 'release';

export interface InteractionPhaseState {
  phase: InteractionPhase;
  /** 0..1 blend weight for IK arm/limb tracking the target anchor */
  ikWeight: number;
  /** 0..1 progress of the driven object motion (e.g. door swinging ONLY after contact) */
  objectActionProgress: number;
}

export type RenderLayer =
  | 'background'
  | 'rearLimbs'
  | 'characterBody'
  | 'frontLimbs'
  | 'interactionObjects'
  | 'foregroundInteractionLimbs'
  | 'foregroundEnvironment'
  | 'overlayUI';

const LAYER_ORDER: RenderLayer[] = [
  'background',
  'rearLimbs',
  'characterBody',
  'frontLimbs',
  'interactionObjects',
  'foregroundInteractionLimbs',
  'foregroundEnvironment',
  'overlayUI',
];

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
}

// ============================================================================
// 1. OUTLINE CONSISTENCY SYSTEM
// ============================================================================

export const BRAND_OUTLINE_HEX = P.ink; // #0B2F3A

export type OutlineRole = 'primary' | 'limb' | 'paw' | 'detail' | 'prop';

/**
 * Computes consistent local outline stroke widths calibrated to character scale
 * so every pose (walk, sit, stretch, lieDown, petCat, closeDoor) shares identical ink weight.
 */
export function getConsistentOutlineWidth(role: OutlineRole = 'primary', baseScale = 1): number {
  const scaleFactor = clamp(1 / Math.max(0.65, Math.pow(baseScale, 0.18)), 0.82, 1.15);
  switch (role) {
    case 'primary':
      return Number((4.8 * scaleFactor).toFixed(2));
    case 'limb':
      return Number((4.5 * scaleFactor).toFixed(2));
    case 'paw':
      return Number((4.2 * scaleFactor).toFixed(2));
    case 'detail':
      return Number((3.4 * scaleFactor).toFixed(2));
    case 'prop':
      return Number((5.2 * scaleFactor).toFixed(2));
  }
}

export function applyBrandStroke(
  ctx: CanvasRenderingContext2D,
  role: OutlineRole = 'primary',
  baseScale = 1
): void {
  ctx.strokeStyle = BRAND_OUTLINE_HEX;
  ctx.lineWidth = getConsistentOutlineWidth(role, baseScale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

// ============================================================================
// 2. INTERACTION ANCHOR SYSTEM (World Coordinates)
// ============================================================================

export interface DoorAnchorSet {
  doorHandle: WorldAnchor;
  doorBottom: WorldAnchor;
  doorWidth: number;
  floorContact: WorldAnchor;
}

/** Exact world-space anchors matching `drawBathroomDoorway`. */
export function computeDoorAnchors(
  frameX: number,
  frameY: number,
  frameW: number,
  frameH: number,
  openRatio: number
): DoorAnchorSet {
  const closedW = frameW - 28;
  const doorWidth = lerp(closedW, closedW * 0.45, clamp(openRatio));
  const handleX = frameX + 14 + doorWidth - 26;
  const handleY = frameY + frameH * 0.53;
  return {
    doorHandle: { kind: 'doorHandle', x: handleX, y: handleY },
    doorBottom: { kind: 'doorBottom', x: frameX + frameW * 0.5, y: frameY + frameH - 4 },
    floorContact: { kind: 'floorContact', x: frameX + frameW * 0.5, y: frameY + frameH },
    doorWidth,
  };
}

export interface FaucetAnchorSet {
  faucetOutlet: WorldAnchor;
  waterStreamAtY: (worldY: number) => WorldAnchor;
  waterImpact: WorldAnchor;
}

/** Exact world-space anchors for a running bathroom faucet & gently undulating water stream. */
export function computeFaucetAnchors(
  spoutX: number,
  spoutY: number,
  basinY: number,
  t: number
): FaucetAnchorSet {
  return {
    faucetOutlet: { kind: 'faucetOutlet', x: spoutX, y: spoutY },
    waterStreamAtY(worldY: number): WorldAnchor {
      const frac = clamp((worldY - spoutY) / Math.max(1, basinY - spoutY));
      // Subtle sinusoidal wave matching rendered stream centerline
      const sway = Math.sin(t * 11) * 2.5 * Math.sin(frac * Math.PI);
      return { kind: 'waterStream', x: spoutX + sway, y: worldY };
    },
    waterImpact: { kind: 'waterStream', x: spoutX, y: basinY },
  };
}

/** Generic world-space bowl anchor helper (reusable for waterBowl / foodBowl videos). */
export function computeBowlAnchor(
  cx: number,
  groundY: number,
  rimHeight: number,
  kind: 'foodBowl' | 'waterBowl' = 'waterBowl'
): WorldAnchor {
  return { kind, x: cx, y: groundY - rimHeight };
}

/** Generic world-space examination table surface anchor (reusable for clinic scenes). */
export function computeExamTableAnchor(cx: number, tableTopY: number): WorldAnchor {
  return { kind: 'examinationTable', x: cx, y: tableTopY };
}

export interface CatAnchorSet {
  catHead: WorldAnchor;
  catBack: WorldAnchor;
  catMouth: WorldAnchor;
  catPaw: WorldAnchor;
  floorContact: WorldAnchor;
}

/**
 * Computes exact world-space anchors for `drawAnimatedVetNotCat` from its current pose,
 * position, scale, and facing direction.
 */
export function computeCatAnchors(
  x: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  pose: CatMotionPose
): CatAnchorSet {
  let headLx = 10 + pose.headOffsetX;
  let headLy = -128 + pose.headOffsetY + pose.breathOffsetY + pose.bodyArchY + pose.torsoOffsetY;
  let backLx = -10;
  let backLy = -82 + pose.breathOffsetY;

  if (pose.posture === 'lying') {
    headLx = 56 + pose.headOffsetX * 0.4;
    headLy = -66 + pose.headOffsetY;
    backLx = -4;
    backLy = -60 + pose.breathOffsetY * 0.6;
  } else if (pose.posture === 'stretching') {
    headLx = 54 + pose.headOffsetX * 0.4;
    headLy = -58 + pose.headOffsetY;
    backLx = -8;
    backLy = -82 + pose.bodyArchY * 0.4;
  } else if (pose.posture === 'quadruped' || pose.posture === 'airborne') {
    headLx = 52 + pose.headOffsetX;
    headLy = -109 + pose.headOffsetY + pose.breathOffsetY + pose.torsoOffsetY + pose.bodyArchY * 0.5;
    backLx = -6;
    backLy = -92 + pose.breathOffsetY + pose.torsoOffsetY;
  }

  const toWorld = (lx: number, ly: number): Vec2 => ({
    x: x + (pose.torsoOffsetX + lx * pose.squashX) * scale * facing,
    y: groundY + (pose.jumpArcY + ly * pose.squashY) * scale,
  });

  // Crown of cat's head (between ears, ideal petting contact surface so hand never buries into eyes)
  const headCrown = toWorld(headLx - 2, headLy - 34);
  const backPt = toWorld(backLx, backLy);
  // Muzzle / tongue tip in local head coords (nose/mouth sits near +18..+24 forward, +14..+22 down)
  const mouthPt = toWorld(headLx + 22, headLy + 18);
  const pawPt = toWorld(
    pose.pawReachAmount > 0.05 ? 24 + pose.pawReachAmount * 56 : 26,
    pose.pawReachAmount > 0.05 ? -52 - pose.frontRightPawLift : -6
  );

  return {
    catHead: { kind: 'catHead', ...headCrown },
    catBack: { kind: 'catBack', ...backPt },
    catMouth: { kind: 'catMouth', ...mouthPt },
    catPaw: { kind: 'catPaw', ...pawPt },
    floorContact: { kind: 'floorContact', x, y: groundY },
  };
}

// ============================================================================
// 3. CONTACT CONSTRAINT & 2-BONE INVERSE KINEMATICS SYSTEM
// ============================================================================

export interface InteractionWindow {
  approachEnd: number;
  reachEnd: number;
  contactEnd: number;
  releaseStart: number;
}

/**
 * Evaluates the 5-stage interaction cycle: Approach -> Reach -> Contact -> Hold -> Release.
 * Guarantees driven object motion (e.g. door closing) does NOT begin until hand contact is established.
 */
export function evaluateInteractionPhase(
  p: number,
  win: InteractionWindow = {
    approachEnd: 0.08,
    reachEnd: 0.22,
    contactEnd: 0.72,
    releaseStart: 0.84,
  }
): InteractionPhaseState {
  const t = clamp(p);
  if (t < win.approachEnd) {
    return { phase: 'approach', ikWeight: 0, objectActionProgress: 0 };
  }
  if (t < win.reachEnd) {
    const r = smoothstep((t - win.approachEnd) / Math.max(0.001, win.reachEnd - win.approachEnd));
    return { phase: 'reach', ikWeight: r, objectActionProgress: 0 };
  }
  if (t < win.contactEnd) {
    const c = smoothstep((t - win.reachEnd) / Math.max(0.001, win.contactEnd - win.reachEnd));
    return { phase: 'contact', ikWeight: 1, objectActionProgress: c };
  }
  if (t < win.releaseStart) {
    return { phase: 'hold', ikWeight: 1, objectActionProgress: 1 };
  }
  const rel = smoothstep((t - win.releaseStart) / Math.max(0.001, 1 - win.releaseStart));
  return { phase: 'release', ikWeight: 1 - rel, objectActionProgress: 1 };
}

/**
 * Selects the anatomically appropriate human arm ('near' | 'far') for a world-space target
 * regardless of the character's facing direction.
 */
export function chooseHumanArmForWorldTarget(
  ownerX: number,
  targetX: number,
  facing: 1 | -1
): 'near' | 'far' {
  const isInFront = (targetX - ownerX) * facing >= 0;
  return isInFront ? 'near' : 'far';
}

export interface TwoBoneIKResult {
  elbow: Vec2;
  hand: Vec2;
  clamped: boolean;
  distance: number;
}

/**
 * Exact Law-of-Cosines 2-bone IK solver with anatomical reach clamping
 * (`maxReach = 0.96 * (upperLen + foreLen)` — never stretches limbs unnaturally).
 */
export function solveTwoBoneIK(
  shoulder: Vec2,
  target: Vec2,
  upperLen: number,
  foreLen: number,
  bendSign: 1 | -1 = 1
): TwoBoneIKResult {
  const dx = target.x - shoulder.x;
  const dy = target.y - shoulder.y;
  const rawDist = Math.hypot(dx, dy);
  const minDist = Math.max(4, Math.abs(upperLen - foreLen) + 4);
  const maxDist = (upperLen + foreLen) * 0.985;
  const clamped = rawDist > maxDist;
  const d = clamp(rawDist, minDist, maxDist);

  const dirX = rawDist > 1e-4 ? dx / rawDist : 1;
  const dirY = rawDist > 1e-4 ? dy / rawDist : 0;

  // Law of cosines for shoulder angle offset
  const cosA = clamp((upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA)) * bendSign;

  const ex = shoulder.x + (dirX * cosA - dirY * sinA) * upperLen;
  const ey = shoulder.y + (dirX * sinA + dirY * cosA) * upperLen;
  const hx = shoulder.x + dirX * d;
  const hy = shoulder.y + dirY * d;

  return {
    elbow: { x: ex, y: ey },
    hand: { x: hx, y: hy },
    clamped,
    distance: rawDist,
  };
}

/** Converts a world-space point into the local torso space of `drawAnimatedVetNotHuman`. */
export function worldToHumanTorsoLocal(
  worldPt: Vec2,
  ownerX: number,
  ownerGroundY: number,
  scale: number,
  facing: 1 | -1,
  pose: HumanMotionPose
): Vec2 {
  const hipY = -126 + pose.torsoDropY;
  const lx0 = (worldPt.x - ownerX) / (scale * facing);
  const ly0 = (worldPt.y - ownerGroundY) / scale - (hipY + pose.breathOffsetY);
  const c = Math.cos(-pose.torsoLeanRad);
  const s = Math.sin(-pose.torsoLeanRad);
  return {
    x: lx0 * c - ly0 * s,
    y: lx0 * s + ly0 * c,
  };
}

// ============================================================================
// 4. DYNAMIC LAYER SYSTEM (Z-Order Queue)
// ============================================================================

export class DynamicLayerQueue {
  private buckets = new Map<RenderLayer, Array<() => void>>();

  constructor() {
    for (const layer of LAYER_ORDER) {
      this.buckets.set(layer, []);
    }
  }

  add(layer: RenderLayer, drawFn: () => void): void {
    this.buckets.get(layer)?.push(drawFn);
  }

  flush(): void {
    for (const layer of LAYER_ORDER) {
      const fns = this.buckets.get(layer);
      if (!fns) continue;
      for (const fn of fns) fn();
    }
  }
}

// ============================================================================
// 5. DYNAMIC SAFE ZONE SYSTEM
// ============================================================================

export interface SafeZoneRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DynamicSafeZones {
  watermark: SafeZoneRect;
  topBanner: SafeZoneRect;
  subtitleBand: SafeZoneRect;
  disclaimerBand: SafeZoneRect | null;
  /** Maximum recommended character `groundY` so feet never touch the subtitle box */
  maxCharacterGroundY: number;
}

export function computeDynamicSafeZones(hasClosingDisclaimer = false): DynamicSafeZones {
  const subtitleTop = hasClosingDisclaimer ? 1296 : 1388;
  return {
    watermark: { x: 40, y: 40, w: 280, h: 74 },
    topBanner: { x: 100, y: 140, w: 880, h: 96 },
    subtitleBand: { x: 64, y: subtitleTop, w: 952, h: hasClosingDisclaimer ? 186 : 196 },
    disclaimerBand: hasClosingDisclaimer ? { x: 86, y: 1510, w: 908, h: 86 } : null,
    maxCharacterGroundY: hasClosingDisclaimer ? 1226 : 1326,
  };
}

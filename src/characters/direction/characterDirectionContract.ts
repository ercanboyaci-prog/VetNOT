/**
 * Vet Not Studio V3.7 — M2 Canonical Multi-Directional Character Contract
 *
 * Single source of truth for:
 * - 8 canonical character directions and 0..315 degree coordinate convention
 * - Explicit separation of body direction, head direction, eye gaze, and mirrorX
 * - Honest mapping to the 5 canonical drawn views + 3 mirrored variants of VETNOT_CAT_01
 * - Explicit validation errors (never silent front-view fallback for unsupported rear/pose requests)
 * - Capability status model shared with characterRegistry.ts
 */

import type { CharacterView, VetNotCharacterId } from '../registry/characterRegistry';

export type CapabilityStatus =
  | 'SUPPORTED'
  | 'PARTIALLY_SUPPORTED'
  | 'UNSUPPORTED'
  | 'NOT_VERIFIED';

export type CanonicalCharacterDirection =
  | 'front'
  | 'frontThreeQuarterRight'
  | 'rightSide'
  | 'rearThreeQuarterRight'
  | 'back'
  | 'rearThreeQuarterLeft'
  | 'leftSide'
  | 'frontThreeQuarterLeft';

export const ALL_CANONICAL_DIRECTIONS: readonly CanonicalCharacterDirection[] = [
  'front',
  'frontThreeQuarterRight',
  'rightSide',
  'rearThreeQuarterRight',
  'back',
  'rearThreeQuarterLeft',
  'leftSide',
  'frontThreeQuarterLeft',
] as const;

export const CANONICAL_DIRECTION_LABELS_TR: Record<CanonicalCharacterDirection, string> = {
  front: 'Ön (0°)',
  frontThreeQuarterRight: 'Sağ 3/4 Ön (45°)',
  rightSide: 'Sağ Yan (90°)',
  rearThreeQuarterRight: 'Sağ 3/4 Arka (135°)',
  back: 'Arka (180°)',
  rearThreeQuarterLeft: 'Sol 3/4 Arka (225°)',
  leftSide: 'Sol Yan (270°)',
  frontThreeQuarterLeft: 'Sol 3/4 Ön (315°)',
};

/**
 * Coordinate convention (top-down clockwise yaw):
 *   0°   = front (facing viewer)
 *   45°  = frontThreeQuarterRight
 *   90°  = rightSide (facing viewer's right)
 *   135° = rearThreeQuarterRight
 *   180° = back (facing away from viewer)
 *   225° = rearThreeQuarterLeft
 *   270° = leftSide (facing viewer's left)
 *   315° = frontThreeQuarterLeft
 */
export const CANONICAL_DIRECTION_ANGLES: Record<CanonicalCharacterDirection, number> = {
  front: 0,
  frontThreeQuarterRight: 45,
  rightSide: 90,
  rearThreeQuarterRight: 135,
  back: 180,
  rearThreeQuarterLeft: 225,
  leftSide: 270,
  frontThreeQuarterLeft: 315,
};

export type CatDirectionPose =
  | 'sit'
  | 'stand'
  | 'idle'
  | 'relaxedSit'
  | 'lieDown'
  | 'sleep'
  | 'walk'
  | 'run'
  | 'stretch'
  | 'sniff';

export const CAT_M2_REQUIRED_POSES = ['sit', 'stand', 'idle', 'relaxedSit'] as const;

export type DirectionDiagnosticCode =
  | 'invalid_direction_input'
  | 'invalid_angle'
  | 'unsupported_character_direction'
  | 'unsupported_pose'
  | 'unsupported_direction_pose_combination'
  | 'invalid_body_head_combination'
  | 'mirror_cannot_substitute_rear';

export class CharacterDirectionError extends Error {
  public readonly code: DirectionDiagnosticCode;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: DirectionDiagnosticCode,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'CharacterDirectionError';
    this.code = code;
    this.details = details;
  }
}

export type ViewVariantSource = 'canonical_drawn' | 'mirrored_variant';

export interface ResolvedCatRenderPlan {
  characterId: 'VETNOT_CAT_01';
  bodyDirection: CanonicalCharacterDirection;
  headDirection: CanonicalCharacterDirection;
  bodyAngleDeg: number;
  headAngleDeg: number;
  /** Legacy 6-view enum consumed by existing drawVetNotCatV361. */
  baseView: CharacterView;
  /** Horizontal flip used strictly for left/right symmetric pairs, NEVER front->back! */
  mirrorX: boolean;
  /** Distinguishes the 5 canonically drawn views from the 3 horizontally mirrored variants. */
  viewVariantSource: ViewVariantSource;
  /** Whether front/side facial features (eyes, nose, mouth, brows, whiskers) may render. */
  allowFacialOverlays: boolean;
  /** Whether periodic eyelid blink overlay may render (strictly false on rear views). */
  allowBlinkOverlay: boolean;
  /** Whether eye gaze tracking offsets apply (strictly false on rear views). */
  allowsEyeGaze: boolean;
  pose: string;
  poseCapability: CapabilityStatus;
  /** Sanitized eye gaze offsets (0 when eyes are not visible). */
  effectiveLookX: number;
  effectiveLookY: number;
}

const DIRECTION_ALIASES: Record<string, CanonicalCharacterDirection> = {
  front: 'front',
  frontThreeQuarter: 'frontThreeQuarterRight',
  frontThreeQuarterRight: 'frontThreeQuarterRight',
  front_3q_right: 'frontThreeQuarterRight',
  rightSide: 'rightSide',
  sideRight: 'rightSide',
  side_right: 'rightSide',
  rearThreeQuarter: 'rearThreeQuarterRight',
  rearThreeQuarterRight: 'rearThreeQuarterRight',
  rear_3q_right: 'rearThreeQuarterRight',
  back: 'back',
  rear: 'back',
  rearThreeQuarterLeft: 'rearThreeQuarterLeft',
  rear_3q_left: 'rearThreeQuarterLeft',
  leftSide: 'leftSide',
  sideLeft: 'leftSide',
  side_left: 'leftSide',
  frontThreeQuarterLeft: 'frontThreeQuarterLeft',
  front_3q_left: 'frontThreeQuarterLeft',
};

/**
 * Normalizes any finite yaw angle in degrees to [0, 360).
 * Throws CharacterDirectionError on NaN or Infinity.
 */
export function normalizeDirectionAngle(angleDeg: number): number {
  if (typeof angleDeg !== 'number' || !Number.isFinite(angleDeg)) {
    throw new CharacterDirectionError(
      'invalid_angle',
      `Direction angle must be a finite number; received ${String(angleDeg)}.`,
      { angleDeg }
    );
  }
  const mod = angleDeg % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Resolves the nearest canonical 8-direction sector from a finite yaw angle in degrees.
 */
export function resolveCanonicalDirectionFromAngle(angleDeg: number): CanonicalCharacterDirection {
  const norm = normalizeDirectionAngle(angleDeg);
  const sector = Math.round(norm / 45) % 8;
  return ALL_CANONICAL_DIRECTIONS[sector];
}

/**
 * Resolves a canonical direction from an 8-direction name, legacy CharacterView alias,
 * or numeric yaw angle in degrees. Rejects unknown/invalid inputs explicitly.
 */
export function resolveCanonicalDirection(
  input: CanonicalCharacterDirection | CharacterView | number | string
): CanonicalCharacterDirection {
  if (typeof input === 'number') {
    return resolveCanonicalDirectionFromAngle(input);
  }
  if (typeof input === 'string') {
    const mapped = DIRECTION_ALIASES[input];
    if (mapped) return mapped;
  }
  throw new CharacterDirectionError(
    'invalid_direction_input',
    `Invalid or unsupported character direction: "${String(input)}".`,
    { input }
  );
}

export function isRearDirection(direction: CanonicalCharacterDirection): boolean {
  return (
    direction === 'rearThreeQuarterRight' ||
    direction === 'back' ||
    direction === 'rearThreeQuarterLeft'
  );
}

export function angularDistanceDeg(aDeg: number, bDeg: number): number {
  const diff = Math.abs(normalizeDirectionAngle(aDeg) - normalizeDirectionAngle(bDeg));
  return Math.min(diff, 360 - diff);
}

/**
 * Maps a canonical direction into the actual VETNOT_CAT_01 drawVetNotCatV361 baseView + mirrorX.
 * Explicitly documents 5 canonical drawn views vs 3 horizontally mirrored variants.
 */
export function getCatBaseViewMapping(direction: CanonicalCharacterDirection): {
  baseView: CharacterView;
  mirrorX: boolean;
  viewVariantSource: ViewVariantSource;
} {
  switch (direction) {
    case 'front':
      return { baseView: 'front', mirrorX: false, viewVariantSource: 'canonical_drawn' };
    case 'frontThreeQuarterRight':
      return { baseView: 'frontThreeQuarter', mirrorX: false, viewVariantSource: 'canonical_drawn' };
    case 'rightSide':
      return { baseView: 'sideRight', mirrorX: false, viewVariantSource: 'canonical_drawn' };
    case 'rearThreeQuarterRight':
      return { baseView: 'rearThreeQuarter', mirrorX: false, viewVariantSource: 'canonical_drawn' };
    case 'back':
      return { baseView: 'back', mirrorX: false, viewVariantSource: 'canonical_drawn' };
    case 'rearThreeQuarterLeft':
      return { baseView: 'rearThreeQuarter', mirrorX: true, viewVariantSource: 'mirrored_variant' };
    case 'leftSide':
      return { baseView: 'sideRight', mirrorX: true, viewVariantSource: 'mirrored_variant' };
    case 'frontThreeQuarterLeft':
      return { baseView: 'frontThreeQuarter', mirrorX: true, viewVariantSource: 'mirrored_variant' };
  }
}

/**
 * Prevents impossible static body/head yaw combinations (e.g., back-facing torso + front-facing face).
 * Max static head-to-body yaw delta allowed in M2 is 90 degrees; full over-the-shoulder animation belongs to M3.
 */
export function validateBodyHeadCompatibility(
  bodyDirection: CanonicalCharacterDirection,
  headDirection: CanonicalCharacterDirection
): void {
  const bodyAngle = CANONICAL_DIRECTION_ANGLES[bodyDirection];
  const headAngle = CANONICAL_DIRECTION_ANGLES[headDirection];
  const delta = angularDistanceDeg(bodyAngle, headAngle);
  if (delta > 90) {
    throw new CharacterDirectionError(
      'invalid_body_head_combination',
      `Incompatible body (${bodyDirection}) and head (${headDirection}) directions: yaw delta ${delta}° exceeds static M2 limit (90°).`,
      { bodyDirection, headDirection, yawDeltaDeg: delta }
    );
  }
  if (isRearDirection(bodyDirection) && !isRearDirection(headDirection)) {
    throw new CharacterDirectionError(
      'invalid_body_head_combination',
      `Cannot render visible front/side head (${headDirection}) on a rear-facing body (${bodyDirection}) in M2 (full over-the-shoulder rig belongs to M3).`,
      { bodyDirection, headDirection }
    );
  }
}

const CAT_POSE_MATRIX: Record<
  string,
  Partial<Record<CanonicalCharacterDirection, CapabilityStatus>>
> = {
  sit: {
    front: 'SUPPORTED',
    frontThreeQuarterRight: 'SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'SUPPORTED',
    back: 'SUPPORTED',
    rearThreeQuarterLeft: 'SUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'SUPPORTED',
  },
  stand: {
    front: 'SUPPORTED',
    frontThreeQuarterRight: 'SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'SUPPORTED',
    back: 'SUPPORTED',
    rearThreeQuarterLeft: 'SUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'SUPPORTED',
  },
  idle: {
    front: 'SUPPORTED',
    frontThreeQuarterRight: 'SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'SUPPORTED',
    back: 'SUPPORTED',
    rearThreeQuarterLeft: 'SUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'SUPPORTED',
  },
  relaxedSit: {
    front: 'SUPPORTED',
    frontThreeQuarterRight: 'SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'SUPPORTED',
    back: 'SUPPORTED',
    rearThreeQuarterLeft: 'SUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'SUPPORTED',
  },
  lieDown: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'PARTIALLY_SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'PARTIALLY_SUPPORTED',
  },
  sleep: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'PARTIALLY_SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'PARTIALLY_SUPPORTED',
  },
  walk: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'UNSUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'UNSUPPORTED',
  },
  run: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'UNSUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'UNSUPPORTED',
  },
  sniff: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'PARTIALLY_SUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'PARTIALLY_SUPPORTED',
  },
  stretch: {
    front: 'UNSUPPORTED',
    frontThreeQuarterRight: 'UNSUPPORTED',
    rightSide: 'SUPPORTED',
    rearThreeQuarterRight: 'UNSUPPORTED',
    back: 'UNSUPPORTED',
    rearThreeQuarterLeft: 'UNSUPPORTED',
    leftSide: 'SUPPORTED',
    frontThreeQuarterLeft: 'UNSUPPORTED',
  },
};

export function getCatPoseDirectionCapability(
  direction: CanonicalCharacterDirection,
  pose: string
): CapabilityStatus {
  const row = CAT_POSE_MATRIX[pose];
  if (!row) return 'UNSUPPORTED';
  return row[direction] ?? 'UNSUPPORTED';
}

export function getFullCatPoseCapabilityMatrix(): Record<
  string,
  Record<CanonicalCharacterDirection, CapabilityStatus>
> {
  const out: Record<string, Record<CanonicalCharacterDirection, CapabilityStatus>> = {};
  for (const pose of Object.keys(CAT_POSE_MATRIX)) {
    out[pose] = {} as Record<CanonicalCharacterDirection, CapabilityStatus>;
    for (const dir of ALL_CANONICAL_DIRECTIONS) {
      out[pose][dir] = getCatPoseDirectionCapability(dir, pose);
    }
  }
  return out;
}

export function assertCharacterDirectionSupported(
  characterId: VetNotCharacterId,
  bodyDirection: CanonicalCharacterDirection
): void {
  if (characterId !== 'VETNOT_CAT_01' && isRearDirection(bodyDirection)) {
    throw new CharacterDirectionError(
      'unsupported_character_direction',
      `Character "${characterId}" does not have validated rear-view support in M2 (only VETNOT_CAT_01 is integrated).`,
      { characterId, bodyDirection }
    );
  }
}

export function resolveCatDirectionalRenderPlan(params: {
  characterId?: VetNotCharacterId;
  bodyDirection: CanonicalCharacterDirection | CharacterView | number | string;
  headDirection?: CanonicalCharacterDirection | CharacterView | number | string;
  pose?: string;
  lookX?: number;
  lookY?: number;
}): ResolvedCatRenderPlan {
  const characterId = params.characterId ?? 'VETNOT_CAT_01';
  const bodyDirection = resolveCanonicalDirection(params.bodyDirection);
  assertCharacterDirectionSupported(characterId, bodyDirection);
  if (characterId !== 'VETNOT_CAT_01') {
    throw new CharacterDirectionError(
      'unsupported_character_direction',
      `resolveCatDirectionalRenderPlan only supports VETNOT_CAT_01; received "${characterId}".`,
      { characterId }
    );
  }

  const headDirection =
    params.headDirection !== undefined
      ? resolveCanonicalDirection(params.headDirection)
      : bodyDirection;
  validateBodyHeadCompatibility(bodyDirection, headDirection);

  const pose = params.pose ?? 'sit';
  const poseCapability = getCatPoseDirectionCapability(bodyDirection, pose);
  if (poseCapability === 'UNSUPPORTED') {
    const knownPose = Object.prototype.hasOwnProperty.call(CAT_POSE_MATRIX, pose);
    throw new CharacterDirectionError(
      knownPose ? 'unsupported_direction_pose_combination' : 'unsupported_pose',
      knownPose
        ? `Pose "${pose}" is UNSUPPORTED for direction "${bodyDirection}" on VETNOT_CAT_01.`
        : `Pose "${pose}" is not supported by M2 directional cat renderer.`,
      { characterId, bodyDirection, pose, poseCapability }
    );
  }

  const mapping = getCatBaseViewMapping(bodyDirection);
  const headIsRear = isRearDirection(headDirection);
  const rawLookX = params.lookX ?? 0;
  const rawLookY = params.lookY ?? 0;
  const safeLookX = Number.isFinite(rawLookX) ? Math.max(-1, Math.min(1, rawLookX)) : 0;
  const safeLookY = Number.isFinite(rawLookY) ? Math.max(-1, Math.min(1, rawLookY)) : 0;

  return {
    characterId: 'VETNOT_CAT_01',
    bodyDirection,
    headDirection,
    bodyAngleDeg: CANONICAL_DIRECTION_ANGLES[bodyDirection],
    headAngleDeg: CANONICAL_DIRECTION_ANGLES[headDirection],
    baseView: mapping.baseView,
    mirrorX: mapping.mirrorX,
    viewVariantSource: mapping.viewVariantSource,
    allowFacialOverlays: !headIsRear,
    allowBlinkOverlay: !headIsRear,
    allowsEyeGaze: !headIsRear,
    pose,
    poseCapability,
    effectiveLookX: headIsRear ? 0 : safeLookX,
    effectiveLookY: headIsRear ? 0 : safeLookY,
  };
}

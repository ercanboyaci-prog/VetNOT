/**
 * Vet Not V3.6.3 — Hybrid Sprite Rig & 2D Mesh Deformation Types
 *
 * Defines data structures for all 12 V3.6.3 architectural layers:
 * - Character Asset Manager
 * - Sprite Atlas Manager
 * - Skeletal Rig Engine
 * - Mesh Deformation Engine
 * - Skin Weight System
 * - Facial Expression Engine
 * - Multi-View Character System
 * - IK Integration
 * - Contact Constraint Solver
 * - Dynamic Occlusion System
 * - Character Lighting System
 * - Character Consistency Lock
 */

export type CharacterIdV363 =
  | 'VETNOT_CAT_01'
  | 'VETNOT_DOG_01'
  | 'VETNOT_VET_FEMALE_01'
  | 'VETNOT_OWNER_FEMALE_01'
  | 'VETNOT_OWNER_MALE_01';

export type SpriteRigView =
  | 'front'
  | 'frontThreeQuarter'
  | 'sideRight'
  | 'sideLeft'
  | 'rearThreeQuarter'
  | 'back';

export type AssetReadinessStatus = 'READY' | 'PARTIAL' | 'NOT_READY' | 'DEFERRED_PROTOTYPE_SCOPE';

export interface Vec2D {
  x: number;
  y: number;
}

export interface SpriteRegion {
  /** Unique sprite asset identifier within the atlas */
  assetId: string;
  /** Source file from which this region was extracted */
  sourceFile: string;
  /** Atlas pixel rectangle (top-left x, y, width, height) */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Normalized pivot [0..1] within the sprite region */
  pivotX: number;
  pivotY: number;
  /** Canonical logical render height in character local units (for scale lock) */
  canonicalH: number;
  /** Semantic category */
  category:
    | 'head'
    | 'expression'
    | 'torso'
    | 'arm'
    | 'leg'
    | 'tail'
    | 'ear'
    | 'fullTurnaround'
    | 'pose';
  /** View angle this sprite belongs to */
  view: 'front' | 'frontThreeQuarter' | 'side' | 'rearThreeQuarter' | 'back' | 'any';
  /** Optional expression key */
  expressionKey?: string;
}

export interface BoneDef {
  id: string;
  parentId: string | null;
  /** Rest offset from parent bone in local character space (Y-down, groundY = 0) */
  localX: number;
  localY: number;
  /** Rest length (for IK and skin weight falloff) */
  length: number;
  /** Default local rotation in radians */
  restRot: number;
  /** Safe anatomical rotation bounds in radians */
  rotLimits: [number, number];
  /** Safe scale bounds [min, max] */
  scaleLimits: [number, number];
}

export interface BonePoseInput {
  rot?: number;
  dx?: number;
  dy?: number;
  scaleX?: number;
  scaleY?: number;
}

export interface BoneWorldState {
  id: string;
  x: number;
  y: number;
  rot: number;
  scaleX: number;
  scaleY: number;
  tipX: number;
  tipY: number;
}

export interface BoneWeight {
  boneId: string;
  weight: number;
}

export interface MeshVertex {
  /** Local normalized coordinates [0..1] in sprite space */
  u: number;
  v: number;
  /** Rest position in part local space (centered at pivot) */
  restX: number;
  restY: number;
  /** Linear Blend Skinning bone weights (normalized sum = 1.0) */
  weights: BoneWeight[];
}

export interface OcclusionMaskSpec {
  mode: 'none' | 'collarOverlap' | 'socketBlend' | 'behindTorso' | 'inFrontOfTorso';
  overlapPx: number;
  occludesParts?: string[];
}

export interface InteractionAnchorDef {
  name: string;
  boneId: string;
  localOffsetX: number;
  localOffsetY: number;
}

export interface SpritePartDef {
  assetId: string;
  regionId: string;
  parentBone: string;
  pivot: Vec2D;
  localPosition: Vec2D;
  rotationLimits: [number, number];
  scaleLimits: [number, number];
  zIndex: number;
  meshGrid: { cols: number; rows: number; deformable: boolean };
  meshVertices: MeshVertex[];
  boneWeights: BoneWeight[];
  occlusionMask: OcclusionMaskSpec;
  interactionAnchors: InteractionAnchorDef[];
}

export interface CharacterConsistencyLock {
  locked: true;
  version: '3.6.3';
  primaryReference: string;
  referenceShaNote: string;
  lockedTraits: {
    faceGeometry: string;
    eyeColor: string;
    hairOrFurPattern: string;
    bodyProportions: string;
    outfit: string;
    accessories: string;
    inkOutlineHex: string;
    basePalette: string[];
  };
}

export interface MultiViewEntry {
  view: 'front' | 'frontThreeQuarter' | 'side' | 'rearThreeQuarter' | 'back';
  status: AssetReadinessStatus;
  mode: 'modular_rig' | 'deformable_turnaround' | 'none';
  note: string;
}

export interface CharacterRigSpec {
  characterId: CharacterIdV363;
  displayName: string;
  version: '3.6.3';
  generatedAt: string;
  renderArchitecture: 'hybrid_sprite_rig_2d_mesh_deformation';
  atlasPath: string;
  atlasWidth: number;
  atlasHeight: number;
  atlasBytes: number;
  consistencyLock: CharacterConsistencyLock;
  views: MultiViewEntry[];
  supportedExpressions: string[];
  supportedAnimations: string[];
  bones: BoneDef[];
  regions: Record<string, SpriteRegion>;
  parts: SpritePartDef[];
  interactionAnchors: InteractionAnchorDef[];
}

export interface LightingParams {
  /** Key light direction angle (radians, default top-left ~ -2.35 rad) */
  keyAngleRad?: number;
  /** Ambient warmth tint [0..1] */
  warmth?: number;
  /** Rim highlight opacity [0..1] */
  rimIntensity?: number;
  /** Ground contact shadow opacity [0..1] */
  shadowOpacity?: number;
  /** Scene brightness multiplier (e.g. 0.92 for bathroom evening) */
  exposure?: number;
}

export interface MeshDiagnostics {
  trianglesRendered: number;
  maxStretchRatio: number;
  flippedTriangles: number;
  partsRendered: number;
  partsCulled: number;
}

export interface ContactSolveResult {
  solvedRootDx: number;
  pelvisDropY: number;
  torsoLeanRad: number;
  shoulderShiftX: number;
  shoulderShiftY: number;
  achievedHandWorld: Vec2D;
  targetWorld: Vec2D;
  errorPx: number;
  withinCloseUpTolerance: boolean;
  withinWideTolerance: boolean;
  iterations: number;
  note: string;
}

export interface HybridRenderResult {
  characterId: CharacterIdV363;
  view: SpriteRigView;
  viewStatus: AssetReadinessStatus;
  anchors: Record<string, Vec2D>;
  meshStats: MeshDiagnostics;
  contactSolve?: ContactSolveResult;
}

export interface MissingAssetEntry {
  characterId: CharacterIdV363;
  assetKey: string;
  category: 'viewAngle' | 'bodyPart' | 'expression' | 'fullCharacterPrototype';
  status: AssetReadinessStatus;
  reason: string;
  generationPrompt: string;
  referenceImage: string;
  recommendedAspectRatio: '1:1' | '3:4' | '4:3' | '16:9';
}

export interface MissingAssetsReport {
  version: '3.6.3';
  generatedAt: string;
  prototypeCharacters: CharacterIdV363[];
  deferredCharacters: CharacterIdV363[];
  summary: {
    totalChecked: number;
    ready: number;
    notReady: number;
    deferred: number;
  };
  missingAssets: MissingAssetEntry[];
}

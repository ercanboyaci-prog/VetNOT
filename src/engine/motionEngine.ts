import { drawVetNotCatV361 } from '../characters/renderers/catRenderer';
import { drawVetNotHumanV361 } from '../characters/renderers/humanRenderers';
import type { CharacterView, VetNotCharacterId } from '../characters/registry/characterRegistry';
import {
  resolveCatDirectionalRenderPlan,
  type CanonicalCharacterDirection,
  type ResolvedCatRenderPlan,
} from '../characters/direction/characterDirectionContract';
import { VET_NOT_PALETTE as P } from './brandPalette';
import {
  applyBrandStroke,
  solveTwoBoneIK,
  worldToHumanTorsoLocal,
  type Vec2,
} from './interactionPhysics';
import type { CharacterDirectionMode, FacialExpression } from './types';
import {
  renderContactShadow,
  renderEllipseShadowCrescent,
  renderSubtleHighlight,
} from './visualStyleEngine';

/**
 * Opt-in global flag enabling Vet Not v3.6.1 reference-based characters
 * in existing scenes (e.g. bathroom-v361-final.mp4 regression render).
 * Defaults to `false` so all legacy videos remain 100% unchanged.
 */
let _useV361Characters = false;
let _v361RenderTime = 0;
let _characterDirectionMode: CharacterDirectionMode = 'v36_legacy';

export interface CatDirectionRenderOptions {
  characterId?: VetNotCharacterId;
  bodyDirection: CanonicalCharacterDirection | CharacterView | number | string;
  headDirection?: CanonicalCharacterDirection | CharacterView | number | string;
  pose?: string;
  lookX?: number;
  lookY?: number;
  /** Optional physical animation time override (falls back to frame globalTime). */
  renderTime?: number;
}

export function setUseV361Characters(enabled: boolean): void {
  _useV361Characters = enabled;
}

export function getUseV361Characters(): boolean {
  return _useV361Characters;
}

export function setCharacterDirectionMode(mode: CharacterDirectionMode): void {
  _characterDirectionMode = mode;
}

export function getCharacterDirectionMode(): CharacterDirectionMode {
  return _characterDirectionMode;
}

export function setV361RenderTime(t: number): void {
  _v361RenderTime = t;
}

export function resolveMotionEngineCatRenderPlan(
  pose: CatMotionPose,
  directionOptions: CatDirectionRenderOptions
): ResolvedCatRenderPlan {
  const mappedAnim = mapLegacyCatAnimToV361(pose);
  const resolvedPose =
    directionOptions.pose ??
    (mappedAnim === 'walk' || mappedAnim === 'run' || mappedAnim === 'sniff' || mappedAnim === 'stretch' || mappedAnim === 'lieDown'
      ? mappedAnim
      : pose.posture === 'seated'
        ? 'sit'
        : pose.posture === 'quadruped'
          ? 'stand'
          : 'idle');
  return resolveCatDirectionalRenderPlan({
    characterId: directionOptions.characterId ?? 'VETNOT_CAT_01',
    bodyDirection: directionOptions.bodyDirection,
    headDirection: directionOptions.headDirection,
    pose: resolvedPose,
    lookX: directionOptions.lookX,
    lookY: directionOptions.lookY,
  });
}

function mapLegacyCatAnimToV361(pose: CatMotionPose): string {
  switch (pose.primary) {
    case 'walkCycle':
      return 'walk';
    case 'runCycle':
      return 'run';
    case 'jump':
      return 'jump';
    case 'land':
      return 'land';
    case 'sit':
      return 'sit';
    case 'lieDown':
      return 'lieDown';
    case 'stretch':
      return 'stretch';
    case 'pawReach':
      return 'pawReach';
    case 'doorScratch':
      return 'scratch';
    case 'legRub':
      return 'legRub';
    case 'drinkWater':
      return 'drink';
    case 'sniff':
      return 'sniff';
    case 'headTilt':
      return 'headTilt';
    case 'earTwitch':
      return 'earTwitch';
    case 'tailSway':
      return 'tailFlick';
    case 'blink':
      return 'blink';
    case 'grooming':
      return 'groom';
    default:
      if (pose.posture === 'lying') return 'lieDown';
      if (pose.posture === 'stretching') return 'stretch';
      if (pose.posture === 'seated') return 'sit';
      return 'idle';
  }
}

function mapLegacyHumanAnimToV361(anim: HumanAnimationName): string {
  switch (anim) {
    case 'walk':
      return 'walk';
    case 'openDoor':
      return 'openDoor';
    case 'closeDoor':
      return 'closeDoor';
    case 'bendDown':
      return 'bendDown';
    case 'petCat':
      return 'petCat';
    case 'pointing':
      return 'point';
    case 'surprised':
      return 'surprise';
    case 'thinking':
      return 'think';
    case 'lookAtCat':
      return 'lookAtPet';
    case 'blink':
      return 'blink';
    default:
      return 'idle';
  }
}

function mapLegacyExpressionToOwnerV361(expr: FacialExpression): string {
  switch (expr) {
    case 'curiosity':
      return 'curious';
    case 'surprise':
      return 'surprised';
    case 'happiness':
      return 'happy';
    case 'relaxed':
      return 'smiling';
    case 'worry':
      return 'worried';
    case 'fear':
    case 'discomfort':
      return 'concerned';
    case 'alert':
      return 'curious';
    default:
      return 'friendly';
  }
}

/**
 * Vet Not v3.3 — Joint-Based Character Rigging, Animation Physics & Facial Expression System
 *
 * Independent articulated parts:
 * - Cat: head, torso, upper/lower front legs, upper/lower hind legs, paws, 3-segment tail
 *   (with overlapping follow-through lag), left/right ears (with lag), eyes, pupils, mouth, whiskers.
 * - Human: head, torso, upper arms, forearms, hands, upper legs, lower legs, feet/sneakers,
 *   eyes, eyebrows, mouth.
 *
 * Physics principles implemented deterministically:
 * - Anticipation, follow-through, overlapping action (time-lagged tail & ears),
 *   ease-in / ease-out, secondary action (whisker & collar/breathing motion), natural motion arcs,
 *   and non-sliding grounded paws (+cos lift synced to sin horizontal velocity).
 */

export type CatAnimationName =
  | 'idleBreathing'
  | 'blink'
  | 'tailSway'
  | 'earTwitch'
  | 'headTilt'
  | 'walkCycle'
  | 'runCycle'
  | 'jump'
  | 'land'
  | 'sit'
  | 'lieDown'
  | 'stretch'
  | 'pawReach'
  | 'doorScratch'
  | 'legRub'
  | 'sniff'
  | 'drinkWater'
  // Backwards-compatible v3.0 aliases mapped to expressions/poses
  | 'curiousLook'
  | 'surprised'
  | 'relaxed'
  | 'grooming';

export type HumanAnimationName =
  | 'idleBreathing'
  | 'blink'
  | 'walk'
  | 'openDoor'
  | 'closeDoor'
  | 'bendDown'
  | 'petCat'
  | 'pointing'
  | 'surprised'
  | 'thinking'
  | 'lookAtCat';

export const SUPPORTED_CAT_ANIMATIONS: readonly CatAnimationName[] = [
  'walkCycle',
  'runCycle',
  'jump',
  'land',
  'sit',
  'lieDown',
  'stretch',
  'pawReach',
  'doorScratch',
  'legRub',
  'drinkWater',
  'sniff',
  'headTilt',
  'earTwitch',
  'tailSway',
  'blink',
  'idleBreathing',
  'curiousLook',
  'surprised',
  'relaxed',
  'grooming',
] as const;

export const SUPPORTED_HUMAN_ANIMATIONS: readonly HumanAnimationName[] = [
  'walk',
  'openDoor',
  'closeDoor',
  'bendDown',
  'petCat',
  'pointing',
  'surprised',
  'thinking',
  'lookAtCat',
  'idleBreathing',
  'blink',
] as const;

export const SUPPORTED_EXPRESSIONS: readonly FacialExpression[] = [
  'curiosity',
  'surprise',
  'happiness',
  'relaxed',
  'worry',
  'fear',
  'alert',
  'discomfort',
] as const;

export interface CatMotionPose {
  primary: CatAnimationName;
  expression: FacialExpression;
  posture: 'quadruped' | 'seated' | 'lying' | 'stretching' | 'airborne';
  breathScaleX: number;
  breathScaleY: number;
  breathOffsetY: number;
  squashX: number;
  squashY: number;
  jumpArcY: number;
  torsoPitchRad: number;
  torsoOffsetX: number;
  torsoOffsetY: number;
  bodyArchY: number;
  blinkOpen: number; // 0 = closed, 1 = open
  /** 3-segment overlapping tail angles (base -> mid -> tip with phase lag) */
  tailAngle: number;
  tailMidAngle: number;
  tailTipAngle: number;
  tailTipCurl: number;
  /** Independent ears with secondary follow-through lag */
  earLeftAngle: number;
  earRightAngle: number;
  earLeftTwitch: number;
  earRightTwitch: number;
  headTiltRad: number;
  headOffsetX: number;
  headOffsetY: number;
  stridePhase: number;
  isMoving: boolean;
  isRunning: boolean;
  frontLeftPawLift: number;
  frontRightPawLift: number;
  pawReachAmount: number;
  pawReachUnderDoor: boolean;
  scratchOffsetY: number;
  sniffBobY: number;
  eyeScale: number;
  pupilScale: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  browTilt: number; // -1 worried/fear, 0 neutral, +1 alert
  whiskerAngle: number;
  mouthMode: 'smile' | 'open' | 'curious' | 'lick' | 'drink' | 'flat' | 'meow';
  groomLickPhase: number;
  legRubPhase: number;
  anatomy: {
    hasAllLegs: true;
    hasHindHaunch: true;
    hasWhitePaws: true;
    hasGroundShadow: true;
    groundContactOffsetY: 0;
  };
}

export interface HumanMotionPose {
  primary: HumanAnimationName;
  expression: FacialExpression;
  breathOffsetY: number;
  blinkOpen: number;
  walkPhase: number;
  isWalking: boolean;
  /** Torso forward bend angle (rad, positive leans in facing direction) */
  torsoLeanRad: number;
  torsoDropY: number;
  headTiltRad: number;
  headLookDown: number;
  /** Articulated 2-segment arms (upper arm + forearm angles in rad) */
  leftUpperArmRad: number;
  leftForearmRad: number;
  rightUpperArmRad: number;
  rightForearmRad: number;
  /** Articulated 2-segment legs (upper thigh + lower shin offsets) */
  leftHipRad: number;
  leftKneeRad: number;
  rightHipRad: number;
  rightKneeRad: number;
  browRaise: number;
  browTilt: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  eyeScale: number;
  mouthMode: 'smile' | 'curious' | 'surprised' | 'gentle' | 'worried';
  doorActionProgress: number;
  petStrokeOffset: number;
  /** Backwards-compat properties */
  armLeftAngle: number;
  armRightAngle: number;
  handReachX: number;
  handReachY: number;
  anatomy: {
    hasBothLegs: true;
    hasShoes: true;
    hasGroundShadow: true;
    groundContactOffsetY: 0;
  };
}

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

/** Natural two-segment IK-style limb drawer (no detached body parts ever). */
function drawTwoSegmentLimb(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  fill: string,
  outline = P.ink,
  outlineExtra = 9
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = thickness + outlineExtra;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = thickness;
  ctx.stroke();
  ctx.restore();
}

/** Solves a smooth 2-bone knee/elbow joint position between root (x0,y0) and end (x2,y2). */
function solveBendJoint(
  x0: number,
  y0: number,
  x2: number,
  y2: number,
  bendAmount: number,
  bendSign: 1 | -1
): [number, number] {
  const mx = (x0 + x2) * 0.5;
  const my = (y0 + y2) * 0.5;
  const dx = x2 - x0;
  const dy = y2 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * bendSign;
  const ny = (dx / len) * bendSign;
  return [mx + nx * bendAmount, my + ny * bendAmount];
}

/** Deterministic blink curve (1 = open, dips cleanly to 0). */
export function deterministicBlink(t: number, periodSec = 3.5, offsetSec = 0.7): number {
  const phase = ((t + offsetSec) % periodSec + periodSec) % periodSec;
  if (phase > 0.16) return 1;
  return Math.abs(phase - 0.08) / 0.08;
}

/** Deterministic ear twitch pulse with crisp snap & smooth return. */
export function deterministicEarTwitch(t: number, periodSec = 2.8, offsetSec = 0.35): number {
  const phase = ((t + offsetSec) % periodSec + periodSec) % periodSec;
  if (phase > 0.24) return 0;
  return Math.sin((phase / 0.24) * Math.PI * 2) * 0.24;
}

/**
 * Evaluates a layered, deterministic cat pose with overlapping follow-through
 * and full 8-expression facial/body language support.
 */
export function evaluateCatMotion(
  primary: CatAnimationName,
  t: number,
  extras: CatAnimationName[] = [],
  options?: {
    expression?: FacialExpression;
    phase?: number; // optional normalized 0..1 action progress (for jump/land/stretch)
    gazeX?: number; // -1..1
    gazeY?: number; // -1..1
    underDoor?: boolean;
  }
): CatMotionPose {
  const active = new Set<CatAnimationName>([primary, ...extras]);
  const breathWave = Math.sin(t * 2.5);
  const breathScaleY = 1 + breathWave * 0.024;
  const breathScaleX = 1 - breathWave * 0.012; // volume conservation
  const breathOffsetY = breathWave * 2.1;

  // Overlapping lag waves for secondary action (tail segments & ears follow behind torso)
  const lag1 = t - 0.14;
  const lag2 = t - 0.28;

  // Infer default expression from primary animation if not explicitly overridden
  let expression: FacialExpression = options?.expression ?? 'curiosity';
  if (!options?.expression) {
    if (primary === 'surprised') expression = 'surprise';
    else if (primary === 'relaxed' || primary === 'lieDown' || primary === 'grooming') expression = 'relaxed';
    else if (primary === 'legRub') expression = 'happiness';
    else if (primary === 'doorScratch' || primary === 'sniff' || primary === 'drinkWater') expression = 'curiosity';
    else if (primary === 'jump' || primary === 'runCycle') expression = 'alert';
    else if (primary === 'sit' || primary === 'stretch') expression = 'relaxed';
  }

  let posture: CatMotionPose['posture'] = 'seated';
  let squashX = 1;
  let squashY = 1;
  let jumpArcY = 0;
  let torsoPitchRad = 0;
  let torsoOffsetX = 0;
  let torsoOffsetY = 0;
  let bodyArchY = 0;

  let blinkOpen = deterministicBlink(t, expression === 'relaxed' ? 2.2 : 3.5, 0.8);
  let tailAngle = Math.sin(t * 2.5) * 0.28;
  let tailMidAngle = Math.sin(lag1 * 2.5) * 0.34;
  let tailTipAngle = Math.sin(lag2 * 2.5) * 0.42;
  let tailTipCurl = Math.cos(lag2 * 2.5) * 0.24;

  let earLeftAngle = 0;
  let earRightAngle = 0;
  let earLeftTwitch = active.has('earTwitch')
    ? deterministicEarTwitch(lag1, 2.2, 0.2)
    : deterministicEarTwitch(lag1, 4.5, 0.9);
  let earRightTwitch = active.has('earTwitch')
    ? deterministicEarTwitch(lag2, 2.6, 1.35)
    : 0;

  let headTiltRad = active.has('headTilt') ? Math.sin(t * 2.0) * 0.16 : Math.sin(t * 1.1) * 0.03;
  let headOffsetX = 0;
  let headOffsetY = 0;
  let stridePhase = 0;
  let isMoving = false;
  let isRunning = false;
  let frontLeftPawLift = 0;
  let frontRightPawLift = 0;
  let pawReachAmount = 0;
  let scratchOffsetY = 0;
  let sniffBobY = 0;
  let eyeScale = 1;
  let pupilScale = 1;
  let pupilOffsetX = (options?.gazeX ?? 0) * 3.6;
  let pupilOffsetY = (options?.gazeY ?? 0) * 3.0;
  let browTilt = 0;
  let whiskerAngle = Math.sin(t * 2.2) * 0.04;
  let mouthMode: CatMotionPose['mouthMode'] = 'smile';
  let groomLickPhase = 0;
  let legRubPhase = 0;

  if (active.has('tailSway')) {
    tailAngle = Math.sin(t * 3.2) * 0.4;
    tailMidAngle = Math.sin(lag1 * 3.2) * 0.48;
    tailTipAngle = Math.sin(lag2 * 3.2) * 0.56;
  }

  if (active.has('walkCycle')) {
    posture = 'quadruped';
    isMoving = true;
    stridePhase = t * 6.8;
    const bounce = Math.abs(Math.sin(stridePhase));
    torsoOffsetY = -bounce * 4.5;
    torsoPitchRad = Math.cos(stridePhase) * 0.04;
    headOffsetY = -Math.abs(Math.sin(stridePhase - 0.5)) * 4.2; // overlapping head bob
    tailAngle = -0.15 + Math.sin(t * 4.2) * 0.26;
    tailMidAngle = Math.sin(lag1 * 4.2) * 0.36;
    tailTipAngle = Math.sin(lag2 * 4.2) * 0.45;
  }

  if (active.has('runCycle')) {
    posture = 'quadruped';
    isMoving = true;
    isRunning = true;
    stridePhase = t * 11.4;
    const gallop = Math.sin(stridePhase);
    torsoOffsetY = gallop * -7.5;
    torsoPitchRad = -0.09 + Math.cos(stridePhase) * 0.09;
    squashX = 1 + Math.abs(gallop) * 0.06;
    squashY = 1 - Math.abs(gallop) * 0.05;
    headOffsetY = Math.sin(stridePhase - 0.6) * -6.0;
    headOffsetX = 7;
    tailAngle = -0.42 + Math.sin(t * 8.2) * 0.22;
    tailMidAngle = Math.sin(lag1 * 8.2) * 0.32;
    tailTipAngle = Math.sin(lag2 * 8.2) * 0.42;
  }

  if (active.has('jump')) {
    const jp = clamp(options?.phase ?? ((t * 0.9) % 1));
    posture = jp < 0.2 ? 'seated' : 'airborne';
    if (jp < 0.2) {
      // Anticipation crouch before leap
      const c = jp / 0.2;
      squashX = 1 + c * 0.14;
      squashY = 1 - c * 0.16;
      torsoOffsetY = c * 10;
      earLeftAngle = -0.18 * c;
      earRightAngle = 0.18 * c;
    } else {
      const airP = (jp - 0.2) / 0.8;
      jumpArcY = -Math.sin(airP * Math.PI) * 115;
      torsoPitchRad = (0.5 - airP) * 0.42;
      squashX = 1 - Math.sin(airP * Math.PI) * 0.08;
      squashY = 1 + Math.sin(airP * Math.PI) * 0.1;
      tailAngle = -0.55 - Math.cos(airP * Math.PI) * 0.25;
    }
  }

  if (active.has('land')) {
    const lp = clamp(options?.phase ?? easeOutCubic((t * 1.4) % 1));
    posture = 'seated';
    const impact = Math.sin(lp * Math.PI);
    squashX = 1 + impact * 0.16;
    squashY = 1 - impact * 0.15;
    torsoOffsetY = impact * 8;
    tailAngle = 0.35 * impact + Math.sin(lag1 * 5) * 0.2;
    earLeftAngle = -0.15 * impact;
    earRightAngle = 0.15 * impact;
  }

  if (active.has('lieDown')) {
    posture = 'lying';
    headOffsetY = Math.sin(t * 1.6) * 2;
    tailAngle = Math.sin(t * 1.5) * 0.18;
    tailMidAngle = Math.sin(lag1 * 1.5) * 0.26;
    tailTipAngle = Math.sin(lag2 * 1.5) * 0.38;
  }

  if (active.has('stretch')) {
    posture = 'stretching';
    const sp = Math.sin(clamp(options?.phase ?? (0.5 + 0.5 * Math.sin(t * 1.4))) * Math.PI);
    squashX = 1 + sp * 0.12;
    bodyArchY = sp * 14;
    tailAngle = 0.45 + sp * 0.3;
    headOffsetY = 12 * sp;
  }

  if (active.has('legRub')) {
    posture = 'quadruped';
    isMoving = false;
    legRubPhase = Math.sin(t * 2.8);
    torsoOffsetX = legRubPhase * 18;
    bodyArchY = -10 - Math.abs(legRubPhase) * 6;
    headTiltRad = -0.22 + legRubPhase * 0.16;
    headOffsetX = 6 + legRubPhase * 10;
    headOffsetY = -4;
    // Classic happy question-mark upright tail wrapping near owner's leg
    tailAngle = 0.52 + Math.sin(t * 2.8 - 0.4) * 0.2;
    tailMidAngle = 0.35 + Math.sin(lag1 * 2.8) * 0.25;
    tailTipAngle = -0.45 + Math.sin(lag2 * 2.8) * 0.22;
  }

  if (active.has('pawReach')) {
    posture = 'seated';
    // Natural ease-out reach with subtle searching arc
    pawReachAmount = 0.7 + 0.3 * Math.sin(t * 4.4);
    frontRightPawLift = options?.underDoor ? 6 : 36 * pawReachAmount;
    torsoPitchRad = 0.08 * pawReachAmount;
    headTiltRad = -0.1 + Math.sin(t * 2.2) * 0.06;
    headOffsetX = 8 * pawReachAmount;
  }

  if (active.has('doorScratch')) {
    posture = 'seated';
    pawReachAmount = 0.96;
    const sc = Math.sin(t * 9.8);
    frontRightPawLift = 48 + sc * 15;
    scratchOffsetY = sc * 15;
    torsoPitchRad = 0.11;
    earLeftTwitch = deterministicEarTwitch(lag1, 1.5, 0.1);
    tailAngle = Math.sin(t * 5.2) * 0.44;
    tailMidAngle = Math.sin(lag1 * 5.2) * 0.52;
  }

  if (active.has('sniff')) {
    sniffBobY = Math.sin(t * 8.6) * 3.8;
    headOffsetX = 14;
    headOffsetY = 14 + sniffBobY;
    headTiltRad = 0.18;
    whiskerAngle = 0.14 + Math.sin(t * 12) * 0.08;
  }

  if (active.has('grooming')) {
    posture = 'seated';
    groomLickPhase = 0.5 + 0.5 * Math.sin(t * 4.8);
    frontLeftPawLift = 28 + groomLickPhase * 9;
    headOffsetY = 11 + groomLickPhase * 6;
    headTiltRad = -0.2 - groomLickPhase * 0.08;
    mouthMode = 'lick';
  }

  if (active.has('drinkWater')) {
    posture = 'seated';
    const lap = 0.5 + 0.5 * Math.sin(t * 7.2);
    headOffsetX = 18;
    headOffsetY = 24 + lap * 5;
    headTiltRad = 0.28;
    mouthMode = 'drink';
  }

  // Apply 8-expression facial & body-language overlay (biologically grounded feline cues)
  switch (expression) {
    case 'curiosity':
      eyeScale = 1.12;
      pupilScale = 1.08;
      earLeftAngle += 0.08;
      earRightAngle -= 0.08; // ears perked slightly forward
      whiskerAngle += 0.08;
      if (mouthMode === 'smile') mouthMode = 'curious';
      break;
    case 'surprise':
      eyeScale = 1.28;
      pupilScale = 1.22;
      blinkOpen = 1;
      earLeftAngle -= 0.14;
      earRightAngle += 0.14;
      bodyArchY -= 6;
      whiskerAngle += 0.16;
      mouthMode = 'open';
      break;
    case 'happiness':
      blinkOpen = Math.min(blinkOpen, 0.32 + 0.14 * Math.sin(t * 1.5)); // slow affectionate blink
      eyeScale = 1.04;
      whiskerAngle = -0.04;
      mouthMode = 'smile';
      break;
    case 'relaxed':
      blinkOpen = Math.min(blinkOpen, 0.4 + 0.22 * Math.sin(t * 1.3));
      eyeScale = 0.98;
      pupilScale = 0.85;
      earLeftAngle -= 0.05;
      earRightAngle += 0.05;
      if (mouthMode !== 'lick' && mouthMode !== 'drink') mouthMode = 'smile';
      break;
    case 'worry':
      eyeScale = 1.1;
      pupilScale = 1.15;
      browTilt = -0.8;
      earLeftAngle -= 0.24;
      earRightAngle += 0.24; // slight airplane ears
      whiskerAngle = -0.14;
      mouthMode = 'flat';
      break;
    case 'fear':
      eyeScale = 1.3;
      pupilScale = 1.34;
      blinkOpen = 1;
      browTilt = -1.0;
      earLeftAngle -= 0.42;
      earRightAngle += 0.42; // flattened ears
      bodyArchY -= 9;
      whiskerAngle = -0.22;
      mouthMode = 'open';
      break;
    case 'alert':
      eyeScale = 1.16;
      pupilScale = 1.05;
      browTilt = 0.45;
      earLeftAngle += 0.12;
      earRightAngle -= 0.12;
      whiskerAngle += 0.12;
      if (mouthMode === 'smile') mouthMode = 'curious';
      break;
    case 'discomfort':
      // Grounded in Feline Grimace Scale: squinted eyes, rotated ears, tense whiskers, vocalizing
      eyeScale = 0.92;
      blinkOpen = Math.min(blinkOpen, 0.56);
      browTilt = -0.65;
      earLeftAngle -= 0.34;
      earRightAngle += 0.34;
      whiskerAngle = -0.16;
      mouthMode = 'meow';
      break;
  }

  return {
    primary,
    expression,
    posture,
    breathScaleX,
    breathScaleY,
    breathOffsetY,
    squashX,
    squashY,
    jumpArcY,
    torsoPitchRad,
    torsoOffsetX,
    torsoOffsetY,
    bodyArchY,
    blinkOpen: clamp(blinkOpen, 0, 1),
    tailAngle,
    tailMidAngle,
    tailTipAngle,
    tailTipCurl,
    earLeftAngle,
    earRightAngle,
    earLeftTwitch,
    earRightTwitch,
    headTiltRad,
    headOffsetX,
    headOffsetY,
    stridePhase,
    isMoving,
    isRunning,
    frontLeftPawLift,
    frontRightPawLift,
    pawReachAmount,
    pawReachUnderDoor: Boolean(options?.underDoor),
    scratchOffsetY,
    sniffBobY,
    eyeScale,
    pupilScale,
    pupilOffsetX,
    pupilOffsetY,
    browTilt,
    whiskerAngle,
    mouthMode,
    groomLickPhase,
    legRubPhase,
    anatomy: {
      hasAllLegs: true,
      hasHindHaunch: true,
      hasWhitePaws: true,
      hasGroundShadow: true,
      groundContactOffsetY: 0,
    },
  };
}

/** Evaluates a layered, deterministic, articulated 2-bone human owner pose. */
export function evaluateHumanMotion(
  primary: HumanAnimationName,
  t: number,
  extras: HumanAnimationName[] = [],
  actionProgress = 0.5,
  expressionOverride?: FacialExpression
): HumanMotionPose {
  const active = new Set<HumanAnimationName>([primary, ...extras]);
  const breathOffsetY = Math.sin(t * 2.1) * 2.2;
  let blinkOpen = deterministicBlink(t, 3.8, 0.5);

  let expression: FacialExpression = expressionOverride ?? 'curiosity';
  if (!expressionOverride) {
    if (primary === 'surprised') expression = 'surprise';
    else if (primary === 'petCat') expression = 'happiness';
    else if (primary === 'lookAtCat' || primary === 'bendDown') expression = 'relaxed';
    else if (primary === 'thinking') expression = 'curiosity';
  }

  let walkPhase = 0;
  let isWalking = false;
  let torsoLeanRad = 0;
  let torsoDropY = 0;
  let headTiltRad = Math.sin(t * 1.1) * 0.025;
  let headLookDown = 0;

  // Arms hang naturally by default
  let leftUpperArmRad = 0.14;
  let leftForearmRad = 0.1;
  let rightUpperArmRad = -0.14;
  let rightForearmRad = -0.1;

  let leftHipRad = 0;
  let leftKneeRad = 0;
  let rightHipRad = 0;
  let rightKneeRad = 0;

  let browRaise = 0;
  let browTilt = 0;
  let pupilOffsetX = 2;
  let pupilOffsetY = 0;
  let eyeScale = 1;
  let mouthMode: HumanMotionPose['mouthMode'] = 'smile';
  let doorActionProgress = clamp(actionProgress, 0, 1);
  let petStrokeOffset = 0;

  if (active.has('walk')) {
    isWalking = true;
    walkPhase = t * 5.8;
    const sw = Math.sin(walkPhase);
    torsoDropY = -Math.abs(sw) * 5;
    torsoLeanRad = 0.05;
    leftHipRad = sw * 0.38;
    leftKneeRad = Math.max(0, Math.cos(walkPhase)) * 0.42;
    rightHipRad = -sw * 0.38;
    rightKneeRad = Math.max(0, -Math.cos(walkPhase)) * 0.42;
    leftUpperArmRad = -sw * 0.34;
    leftForearmRad = -0.18 - Math.max(0, -sw) * 0.25;
    rightUpperArmRad = sw * 0.34;
    rightForearmRad = -0.18 - Math.max(0, sw) * 0.25;
  }

  if (active.has('openDoor')) {
    doorActionProgress = clamp(actionProgress, 0, 1);
    torsoLeanRad = 0.08 * doorActionProgress;
    rightUpperArmRad = -0.62 - doorActionProgress * 0.42;
    rightForearmRad = -0.35 + doorActionProgress * 0.18;
    mouthMode = 'gentle';
  }

  if (active.has('closeDoor')) {
    doorActionProgress = 1 - clamp(actionProgress, 0, 1);
    torsoLeanRad = 0.1 * (1 - doorActionProgress);
    rightUpperArmRad = -1.05 + (1 - doorActionProgress) * 0.42;
    rightForearmRad = -0.25;
    mouthMode = 'curious';
  }

  if (active.has('bendDown')) {
    torsoLeanRad = 0.24;
    torsoDropY = 14;
    headLookDown = 1;
    headTiltRad = 0.14;
    leftKneeRad = 0.16;
    rightKneeRad = 0.16;
  }

  if (active.has('lookAtCat')) {
    headLookDown = 1;
    headTiltRad = 0.16;
    pupilOffsetY = 3.2;
    pupilOffsetX = 3.0;
  }

  if (active.has('surprised')) {
    browRaise = 6;
    eyeScale = 1.2;
    headTiltRad = -0.09;
    leftUpperArmRad = 0.65;
    leftForearmRad = 0.7;
    rightUpperArmRad = -0.75;
    rightForearmRad = -0.65;
    mouthMode = 'surprised';
  }

  if (active.has('thinking')) {
    headTiltRad = -0.1 + Math.sin(t * 1.4) * 0.04;
    rightUpperArmRad = -0.85;
    rightForearmRad = -1.35; // hand rises near chin
    browRaise = 2.5;
    mouthMode = 'curious';
  }

  if (active.has('pointing')) {
    rightUpperArmRad = -1.18;
    rightForearmRad = -0.08;
    mouthMode = 'smile';
  }

  if (active.has('petCat')) {
    torsoLeanRad = 0.22;
    torsoDropY = 12;
    headLookDown = 1;
    headTiltRad = 0.18;
    pupilOffsetY = 3.2;
    petStrokeOffset = Math.sin(t * 3.8) * 14;
    rightUpperArmRad = -0.52 + Math.sin(t * 3.8) * 0.12;
    rightForearmRad = -0.32 + Math.cos(t * 3.8) * 0.16;
    mouthMode = 'smile';
  }

  // Facial expression overrides
  switch (expression) {
    case 'happiness':
      mouthMode = 'smile';
      browRaise = Math.max(browRaise, 1.5);
      break;
    case 'relaxed':
      mouthMode = 'gentle';
      blinkOpen = Math.min(blinkOpen, 0.78);
      break;
    case 'worry':
    case 'discomfort':
      mouthMode = 'worried';
      browTilt = -1;
      browRaise = 2;
      break;
    case 'fear':
      mouthMode = 'surprised';
      browTilt = -1;
      browRaise = 6;
      eyeScale = 1.22;
      break;
    case 'surprise':
      mouthMode = 'surprised';
      browRaise = 6;
      eyeScale = 1.2;
      break;
    case 'alert':
      browTilt = 0.5;
      eyeScale = 1.1;
      break;
    case 'curiosity':
    default:
      if (mouthMode === 'smile' && !active.has('petCat')) mouthMode = 'curious';
      break;
  }

  return {
    primary,
    expression,
    breathOffsetY,
    blinkOpen: clamp(blinkOpen, 0, 1),
    walkPhase,
    isWalking,
    torsoLeanRad,
    torsoDropY,
    headTiltRad,
    headLookDown,
    leftUpperArmRad,
    leftForearmRad,
    rightUpperArmRad,
    rightForearmRad,
    leftHipRad,
    leftKneeRad,
    rightHipRad,
    rightKneeRad,
    browRaise,
    browTilt,
    pupilOffsetX,
    pupilOffsetY,
    eyeScale,
    mouthMode,
    doorActionProgress,
    petStrokeOffset,
    armLeftAngle: leftUpperArmRad,
    armRightAngle: rightUpperArmRad,
    handReachX: Math.sin(-rightUpperArmRad) * 42,
    handReachY: Math.cos(rightUpperArmRad) * 42,
    anatomy: {
      hasBothLegs: true,
      hasShoes: true,
      hasGroundShadow: true,
      groundContactOffsetY: 0,
    },
  };
}

/** Articulated 3-segment tail with natural follow-through curve. */
function drawArticulatedCatTail(
  ctx: CanvasRenderingContext2D,
  rootX: number,
  rootY: number,
  pose: CatMotionPose,
  fur: string,
  ink: string
): void {
  ctx.save();
  ctx.translate(rootX, rootY);
  const segLen = 34;
  const a1 = -Math.PI * 0.72 + pose.tailAngle;
  const x1 = Math.cos(a1) * segLen;
  const y1 = Math.sin(a1) * segLen;

  const a2 = a1 + 0.35 + pose.tailMidAngle * 0.7;
  const x2 = x1 + Math.cos(a2) * segLen;
  const y2 = y1 + Math.sin(a2) * segLen;

  const a3 = a2 + 0.35 + pose.tailTipAngle * 0.8;
  const x3 = x2 + Math.cos(a3) * (segLen * 0.9);
  const y3 = y2 + Math.sin(a3) * (segLen * 0.9);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(x1, y1, (x1 + x2) * 0.5, (y1 + y2) * 0.5);
  ctx.quadraticCurveTo(x2, y2, x3, y3);
  ctx.stroke();

  ctx.strokeStyle = fur;
  ctx.lineWidth = 13;
  ctx.stroke();

  // Cream tail tip accent
  ctx.fillStyle = P.cream;
  ctx.beginPath();
  ctx.arc(x3, y3, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Jointed Vet Not Amber Tabby Cat Rig (v3.3).
 * Grounded directly at (x, groundY) so paws & ground shadow NEVER disconnect or vanish.
 */
export function drawAnimatedVetNotCat(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  pose: CatMotionPose,
  directionOptions?: CatDirectionRenderOptions
): void {
  // M2 opt-in V3.7 multi-directional path: routes directly to drawVetNotCatV361 with validated direction plan.
  if (directionOptions && (_characterDirectionMode === 'v37_directional' || directionOptions.bodyDirection !== undefined)) {
    const plan = resolveMotionEngineCatRenderPlan(pose, directionOptions);
    const anim =
      directionOptions.pose === 'stand'
        ? 'walk'
        : directionOptions.pose === 'relaxedSit'
          ? 'sit'
          : directionOptions.pose === 'idle'
            ? 'idle'
            : directionOptions.pose === 'sit'
              ? 'sit'
              : mapLegacyCatAnimToV361(pose);
    const effectiveAnim = directionOptions.pose === 'stand' ? 'stand' : anim;
    const renderTime = directionOptions.renderTime ?? _v361RenderTime;
    const effectiveExpr = directionOptions.pose === 'relaxedSit' ? 'relaxed' : pose.expression;
    const safeOffset =
      plan.baseView === 'back' || plan.baseView === 'front'
        ? 0
        : pose.torsoOffsetX * scale * (plan.mirrorX ? -1 : 1) * 0.4;

    ctx.save();
    drawVetNotCatV361(ctx, {
      x: x + safeOffset,
      groundY: groundY + pose.jumpArcY * scale,
      scale: scale * 0.88,
      view: plan.baseView,
      bodyDirection: plan.bodyDirection,
      headDirection: plan.headDirection,
      mirrorX: plan.mirrorX,
      animation: effectiveAnim,
      expression: effectiveExpr,
      t: renderTime,
      quality: 'cinematic',
      lookX: plan.effectiveLookX,
      lookY: plan.effectiveLookY,
    });
    ctx.restore();
    return;
  }

  if (_useV361Characters) {
    const anim = mapLegacyCatAnimToV361(pose);
    const isSeatedLike =
      pose.posture === 'seated' &&
      anim !== 'walk' &&
      anim !== 'run' &&
      anim !== 'pawReach' &&
      anim !== 'scratch' &&
      anim !== 'drink';
    const view: CharacterView = isSeatedLike
      ? 'frontThreeQuarter'
      : facing === 1
        ? 'sideRight'
        : 'sideLeft';

    ctx.save();
    if (isSeatedLike && facing === -1) {
      ctx.translate(x, groundY);
      ctx.scale(-1, 1);
      drawVetNotCatV361(ctx, {
        x: pose.torsoOffsetX * scale * 0.4,
        groundY: pose.jumpArcY * scale,
        scale: scale * 0.88,
        view,
        animation: anim,
        expression: pose.expression,
        t: _v361RenderTime,
        quality: 'cinematic',
      });
    } else {
      drawVetNotCatV361(ctx, {
        x: x + pose.torsoOffsetX * scale * facing * 0.4,
        groundY: groundY + pose.jumpArcY * scale,
        scale: scale * 0.88,
        view,
        animation: anim,
        expression: pose.expression,
        t: _v361RenderTime,
        quality: 'cinematic',
      });
    }
    ctx.restore();
    return;
  }

  const fur = P.amberCat;
  const furDark = P.amberDeep;
  const ink = P.ink;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // 1. Dynamic dual-layer ground contact shadow (scales subtly when airborne during jump)
  const airFactor = clamp(1 + pose.jumpArcY / 260, 0.45, 1.08);
  const shadowRx =
    pose.posture === 'lying'
      ? 86
      : pose.posture === 'stretching'
        ? 92
        : pose.posture === 'quadruped'
          ? 76
          : 64;
  renderContactShadow(ctx, pose.torsoOffsetX * 0.4, 2, shadowRx * airFactor, 13 * airFactor, 0.21 * airFactor);

  ctx.scale(facing, 1);
  ctx.translate(pose.torsoOffsetX, pose.jumpArcY);
  ctx.scale(pose.squashX, pose.squashY);

  if (pose.posture === 'lying') {
    // Relaxed cool-tile lying posture (all paws clearly visible on tiles!)
    drawArticulatedCatTail(ctx, -64, -22, pose, fur, ink);

    // Rear extended white paw tucked slightly back
    ctx.fillStyle = P.white;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(-60, -7, 17, 9, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Long cozy lying torso
    ctx.save();
    ctx.translate(-2, -32 + pose.breathOffsetY * 0.6);
    ctx.scale(pose.breathScaleX, pose.breathScaleY);
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 31, -0.03, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft cream belly edge + v3.4 subtle cel-shading & top-left highlight
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(26, 10, 32, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    renderEllipseShadowCrescent(ctx, 0, 0, 74, 31, 'rgba(180, 83, 9, 0.14)');
    renderSubtleHighlight(ctx, -18, -16, 26, 6.5, -0.08, 0.24);

    // Tabby stripes
    ctx.strokeStyle = furDark;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const sx of [-32, -12, 8, 26]) {
      ctx.beginPath();
      ctx.moveTo(sx, -27);
      ctx.quadraticCurveTo(sx - 4, -12, sx + 2, -2);
      ctx.stroke();
    }
    // Re-stroke torso outline cleanly on top of shade/stripes
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 74, 31, -0.03, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hind haunch + rear near paw
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(-44, -26, 26, 22, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.white;
    ctx.beginPath();
    ctx.ellipse(-28, -6, 16, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Both front paws stretched forward happily on cool tiles (consistent #0B2F3A outline)
    drawTwoSegmentLimb(ctx, 42, -26, 62, -14, 78, -7, 13, furDark, ink, 8);
    ctx.fillStyle = P.white;
    applyBrandStroke(ctx, 'paw');
    ctx.beginPath();
    ctx.ellipse(84, -6, 15, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawTwoSegmentLimb(ctx, 34, -22, 54, -11, 68, -6, 13, fur, ink, 8);
    ctx.fillStyle = P.white;
    applyBrandStroke(ctx, 'paw');
    ctx.beginPath();
    ctx.ellipse(74, -5, 15, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCatHead(ctx, 56 + pose.headOffsetX * 0.4, -66 + pose.headOffsetY, pose, fur, furDark, ink);
  } else if (pose.posture === 'stretching') {
    // Classic feline front-down bow stretch (hips high, chest low, front paws extended)
    drawArticulatedCatTail(ctx, -56, -86, pose, fur, ink);

    // Tall rear legs planted firmly
    const drawRear = (hx: number, fx: number, darker: boolean) => {
      const [kx, ky] = solveBendJoint(hx, -72, fx, -7, 12, -1);
      drawTwoSegmentLimb(ctx, hx, -72, kx, ky, fx, -7, 13, darker ? furDark : fur, ink, 9);
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(fx + 5, -5, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    drawRear(-44, -52, true);

    // Sloped stretching torso
    ctx.save();
    ctx.translate(0, -58 + pose.bodyArchY * 0.4);
    ctx.rotate(0.32);
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawRear(-38, -42, false);

    // Extended front stretching legs
    drawTwoSegmentLimb(ctx, 36, -34, 62, -18, 86, -6, 12.5, furDark, ink, 8.5);
    drawTwoSegmentLimb(ctx, 30, -30, 56, -16, 78, -6, 12.5, fur, ink, 8.5);
    ctx.fillStyle = P.white;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(90, -5, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(80, -5, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCatHead(ctx, 56, -72 + pose.headOffsetY, pose, fur, furDark, ink);
  } else if (pose.posture === 'quadruped' || pose.posture === 'airborne') {
    // Articulated 2-bone walking / running / airborne / leg-rubbing side profile
    const ph = pose.stridePhase;
    const amp = pose.isRunning ? 26 : pose.isMoving ? 17 : 0;
    const lift = pose.isRunning ? 16 : pose.isMoving ? 9 : 0;

    // Non-sliding ground-contact math: velocity of sin(ph) is +cos(ph), so lift on +cos(ph)!
    const fl = pose.posture === 'airborne' ? 24 : Math.sin(ph) * amp;
    const fr = pose.posture === 'airborne' ? 16 : Math.sin(ph + Math.PI) * amp;
    const bl = pose.posture === 'airborne' ? -24 : Math.sin(ph + Math.PI * 0.85) * amp;
    const br = pose.posture === 'airborne' ? -16 : Math.sin(ph - Math.PI * 0.15) * amp;

    const flY = pose.posture === 'airborne' ? 18 : Math.max(0, Math.cos(ph)) * lift;
    const frY = pose.posture === 'airborne' ? 12 : Math.max(0, Math.cos(ph + Math.PI)) * lift;
    const blY = pose.posture === 'airborne' ? 16 : Math.max(0, Math.cos(ph + Math.PI * 0.85)) * lift;
    const brY = pose.posture === 'airborne' ? 10 : Math.max(0, Math.cos(ph - Math.PI * 0.15)) * lift;

    drawArticulatedCatTail(ctx, -50, -76 + pose.breathOffsetY + pose.torsoOffsetY, pose, fur, ink);

    const drawJointedLeg = (
      hipX: number,
      hipY: number,
      footX: number,
      footLift: number,
      isHind: boolean,
      darker: boolean
    ) => {
      const fy = -footLift - 6;
      const bend = isHind ? 10 : 7;
      const sign: 1 | -1 = isHind ? -1 : 1;
      const [jx, jy] = solveBendJoint(hipX, hipY, footX, fy, bend + footLift * 0.35, sign);
      drawTwoSegmentLimb(ctx, hipX, hipY, jx, jy, footX, fy, 13, darker ? furDark : fur, ink, 9);

      // Grounded white paw
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(footX + 4, fy + 1, 13.5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    // Far legs behind torso
    drawJointedLeg(-34, -56 + pose.torsoOffsetY, -36 + br, brY, true, true);
    drawJointedLeg(30, -56 + pose.torsoOffsetY, 32 + fr, frY, false, true);

    // Articulated torso with pitch & volume-preserving breathing
    ctx.save();
    ctx.translate(0, -69 + pose.breathOffsetY + pose.bodyArchY + pose.torsoOffsetY);
    ctx.rotate(pose.torsoPitchRad);
    ctx.scale(pose.breathScaleX, pose.breathScaleY);
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 57, 33, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft v3.4 cel-shading & top-left rim highlight
    renderEllipseShadowCrescent(ctx, 0, 0, 57, 33, 'rgba(180, 83, 9, 0.14)');
    renderSubtleHighlight(ctx, -12, -16, 20, 6, -0.12, 0.22);

    // Tabby back stripes
    ctx.strokeStyle = furDark;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (const sx of [-24, -5, 14]) {
      ctx.beginPath();
      ctx.moveTo(sx, -28);
      ctx.quadraticCurveTo(sx - 3, -12, sx + 2, -2);
      ctx.stroke();
    }

    // Soft cream chest puff
    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(42, 6, 15, 18, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer silhouette stroke on top
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 57, 33, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hind haunch + near legs
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.ellipse(-34, -56 + pose.breathOffsetY + pose.torsoOffsetY, 22, 24, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawJointedLeg(-34, -46 + pose.torsoOffsetY, -34 + bl, blY, true, false);
    drawJointedLeg(32, -52 + pose.torsoOffsetY, 34 + fl, flY, false, false);

    drawCatHead(
      ctx,
      52 + pose.headOffsetX,
      -109 + pose.headOffsetY + pose.breathOffsetY + pose.torsoOffsetY + pose.bodyArchY * 0.5,
      pose,
      fur,
      furDark,
      ink
    );
  } else {
    // Seated / attentive / pawReach / doorScratch / grooming / drinkWater / land
    drawArticulatedCatTail(ctx, -40, -24, pose, fur, ink);

    // Torso
    ctx.save();
    ctx.translate(0, -64 + pose.breathOffsetY + pose.bodyArchY + pose.torsoOffsetY);
    ctx.rotate(pose.torsoPitchRad);
    ctx.scale(pose.breathScaleX, pose.breathScaleY);
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = P.cream;
    ctx.beginPath();
    ctx.ellipse(13, -10, 20, 30, 0.12, 0, Math.PI * 2);
    ctx.fill();
    renderEllipseShadowCrescent(ctx, 0, 0, 44, 54, 'rgba(180, 83, 9, 0.13)');
    renderSubtleHighlight(ctx, -16, -24, 12, 18, 0.28, 0.18);

    ctx.strokeStyle = furDark;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    for (const sy of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(-36, sy);
      ctx.quadraticCurveTo(-22, sy + 2, -14, sy + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 54, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hind haunch + grounded rear white paw (NEVER missing)
    ctx.fillStyle = fur;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(-28, -32 + pose.breathOffsetY * 0.4, 26, 29, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = P.white;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.ellipse(-26, -6, 18, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front left articulated leg
    if (pose.frontLeftPawLift > 4) {
      const ly = -38 - pose.frontLeftPawLift * 0.8;
      const [ex, ey] = solveBendJoint(-4, -56, 20, ly, 12, 1);
      drawTwoSegmentLimb(ctx, -4, -56, ex, ey, 20, ly, 13, fur, ink, 9);
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(22, ly, 12, 9, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      drawTwoSegmentLimb(ctx, -1, -54, 0, -30, 0, -8, 13, fur, ink, 9);
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(3, -6, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Front right articulated leg (reaches forward/up on pawReach / doorScratch / underDoor)
    if (pose.pawReachAmount > 0.05) {
      const rx = pose.pawReachUnderDoor
        ? 30 + pose.pawReachAmount * 68
        : 24 + pose.pawReachAmount * 56;
      const ry = pose.pawReachUnderDoor
        ? -10 - Math.abs(Math.sin(pose.pawReachAmount * 6)) * 4
        : -52 - pose.frontRightPawLift + pose.scratchOffsetY * 0.3;
      const [ex, ey] = solveBendJoint(22, -60, rx, ry, 11, pose.pawReachUnderDoor ? 1 : -1);
      drawTwoSegmentLimb(ctx, 22, -60, ex, ey, rx, ry, 13, fur, ink, 9);

      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(rx + 6, ry, 14.5, 10, pose.pawReachUnderDoor ? 0.05 : -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      drawTwoSegmentLimb(ctx, 22, -54, 23, -30, 23, -8, 13, fur, ink, 9);
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(26, -6, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawCatHead(
      ctx,
      10 + pose.headOffsetX,
      -128 + pose.headOffsetY + pose.breathOffsetY + pose.bodyArchY + pose.torsoOffsetY,
      pose,
      fur,
      furDark,
      ink
    );
  }

  ctx.restore();
}

function drawCatHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  pose: CatMotionPose,
  fur: string,
  furDark: string,
  ink: string
): void {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(pose.headTiltRad);

  // Left ear (expression rotation + follow-through twitch)
  ctx.save();
  ctx.translate(-22, -28);
  ctx.rotate(pose.earLeftAngle + pose.earLeftTwitch);
  ctx.fillStyle = fur;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(-14, 10);
  ctx.lineTo(-18, -29);
  ctx.lineTo(14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FBCFE8';
  ctx.beginPath();
  ctx.moveTo(-9, 3);
  ctx.lineTo(-12, -17);
  ctx.lineTo(6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Right ear
  ctx.save();
  ctx.translate(22, -28);
  ctx.rotate(pose.earRightAngle + pose.earRightTwitch);
  ctx.fillStyle = fur;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.moveTo(14, 10);
  ctx.lineTo(18, -29);
  ctx.lineTo(-14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FBCFE8';
  ctx.beginPath();
  ctx.moveTo(9, 3);
  ctx.lineTo(12, -17);
  ctx.lineTo(-6, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head oval with subtle v3.4 soft cel-shading & top-left crown highlight
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  renderEllipseShadowCrescent(ctx, 0, 0, 42, 36, 'rgba(180, 83, 9, 0.13)');
  renderSubtleHighlight(ctx, -16, -18, 14, 6.5, -0.45, 0.25);

  // Subtle side cheek fur tufts
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.moveTo(-40, 2);
  ctx.lineTo(-47, 8);
  ctx.lineTo(-39, 13);
  ctx.moveTo(40, 2);
  ctx.lineTo(47, 8);
  ctx.lineTo(39, 13);
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 36, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Forehead M-stripes + soft side temple dashes
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  for (const fx of [-10, 0, 10]) {
    ctx.beginPath();
    ctx.moveTo(fx, -31);
    ctx.lineTo(fx, -18);
    ctx.stroke();
  }
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-36, -6);
  ctx.lineTo(-28, -4);
  ctx.moveTo(36, -6);
  ctx.lineTo(28, -4);
  ctx.stroke();

  // Muzzle puff (dual soft whisker pads)
  ctx.fillStyle = P.cream;
  ctx.beginPath();
  ctx.ellipse(-4, 13, 12.5, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(10, 13, 12.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft warm cheeks on happiness/relaxed
  if (pose.expression === 'happiness' || pose.expression === 'relaxed') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-22, 10, 8, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(27, 10, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes (with blink, subtle warm teal iris ring, pupil scale & dual catchlight sparks)
  const eyePositions = [-12, 16];
  for (let i = 0; i < eyePositions.length; i++) {
    const ex = eyePositions[i];
    if (pose.blinkOpen < 0.28) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(ex, -2, 7.8, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      const r = 8.4 * pose.eyeScale;
      const ry = Math.max(2.6, r * pose.blinkOpen);
      ctx.fillStyle = P.white;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(ex, -3, r, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle teal-emerald iris ring (brand harmonized)
      const ir = r * 0.78;
      ctx.fillStyle = '#5EEAD4';
      ctx.beginPath();
      ctx.ellipse(
        ex + pose.pupilOffsetX * 0.75,
        -3 + pose.pupilOffsetY * 0.75,
        Math.min(r * 0.88, ir),
        Math.min(ry * 0.88, ir),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      const pr = r * 0.56 * pose.pupilScale;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(
        ex + pose.pupilOffsetX,
        -3 + pose.pupilOffsetY,
        Math.min(r * 0.82, pr),
        Math.min(ry * 0.84, pr * 1.04),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Dual catchlight sparks for expressive cartoon life
      ctx.fillStyle = P.white;
      ctx.beginPath();
      ctx.arc(ex + pose.pupilOffsetX - 2.3, -5.6 + pose.pupilOffsetY, 2.4, 0, Math.PI * 2);
      ctx.arc(ex + pose.pupilOffsetX + 2.0, -1.2 + pose.pupilOffsetY, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle expressive brow line for worry/fear/discomfort/alert
    if (Math.abs(pose.browTilt) > 0.2) {
      const dir = i === 0 ? 1 : -1;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - 7, -14 - pose.browTilt * dir * 3.5);
      ctx.lineTo(ex + 7, -14 + pose.browTilt * dir * 3.5);
      ctx.stroke();
    }
  }

  // Pink nose
  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.moveTo(-2, 7);
  ctx.lineTo(8, 7);
  ctx.lineTo(3, 13);
  ctx.closePath();
  ctx.fill();

  // Mouth expression
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  if (pose.mouthMode === 'open' || pose.mouthMode === 'meow') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(3, 19, pose.mouthMode === 'meow' ? 7.5 : 6.2, pose.mouthMode === 'meow' ? 8.2 : 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose.mouthMode === 'lick' || pose.mouthMode === 'drink') {
    ctx.beginPath();
    ctx.moveTo(3, 13);
    ctx.quadraticCurveTo(-2, 18, -6, 16);
    ctx.moveTo(3, 13);
    ctx.quadraticCurveTo(8, 18, 12, 16);
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(3, 21, 4.6, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose.mouthMode === 'curious') {
    ctx.beginPath();
    ctx.arc(3, 17, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pose.mouthMode === 'flat') {
    ctx.beginPath();
    ctx.moveTo(-5, 17);
    ctx.quadraticCurveTo(3, 14, 11, 17);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(3, 13);
    ctx.quadraticCurveTo(-2, 20, -8, 16);
    ctx.moveTo(3, 13);
    ctx.quadraticCurveTo(8, 20, 14, 16);
    ctx.stroke();
  }

  // Independent animated whiskers (v3.4 fix: stroke BOTH left & right fans cleanly)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.save();
  ctx.translate(-22, 10);
  ctx.rotate(-pose.whiskerAngle);
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(-22, -7);
  ctx.moveTo(0, 1);
  ctx.lineTo(-23, 1);
  ctx.moveTo(0, 4);
  ctx.lineTo(-20, 8);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(26, 10);
  ctx.rotate(pose.whiskerAngle);
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(22, -7);
  ctx.moveTo(0, 1);
  ctx.lineTo(23, 1);
  ctx.moveTo(0, 4);
  ctx.lineTo(20, 8);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Jointed Vet Not Human Owner Rig (v3.3).
 * Preserves core brand identity: #159A8C teal sweater with white paw emblem,
 * #0B2F3A navy trousers, white sneakers, warm #FCD5B5 skin, #2D221D hair.
 * Fully articulated: head, torso, upper arms, forearms, hands, upper legs, lower legs, feet, eyes, brows, mouth.
 */
export interface HumanArmIKTarget {
  worldTarget: Vec2;
  /** 0..1 blend between procedural pose angle and IK contact point */
  weight: number;
  bendSign?: 1 | -1;
}

export interface HumanRenderOptions {
  farArmIK?: HumanArmIKTarget;
  nearArmIK?: HumanArmIKTarget;
  /** Skip near arm so it can be drawn later on `foregroundInteractionLimbs` layer */
  skipNearArm?: boolean;
  /** Skip far arm so it can be drawn later on a custom layer */
  skipFarArm?: boolean;
}

function drawResolvedHumanArm(
  ctx: CanvasRenderingContext2D,
  shX: number,
  shY: number,
  upperRad: number,
  foreRad: number,
  sleeveColor: string,
  ikLocal: { target: Vec2; weight: number; bendSign: 1 | -1 } | null
): void {
  const uLen = 50;
  const fLen = 46;
  const fkEx = shX + Math.sin(-upperRad) * uLen;
  const fkEy = shY + Math.cos(upperRad) * uLen;
  const fkHx = fkEx + Math.sin(-(upperRad + foreRad)) * fLen;
  const fkHy = fkEy + Math.cos(upperRad + foreRad) * fLen;

  let ex = fkEx;
  let ey = fkEy;
  let hx = fkHx;
  let hy = fkHy;

  if (ikLocal && ikLocal.weight > 0.005) {
    const solved = solveTwoBoneIK(
      { x: shX, y: shY },
      ikLocal.target,
      uLen,
      fLen,
      ikLocal.bendSign
    );
    const w = clamp(ikLocal.weight);
    ex = fkEx + (solved.elbow.x - fkEx) * w;
    ey = fkEy + (solved.elbow.y - fkEy) * w;
    hx = fkHx + (solved.hand.x - fkHx) * w;
    hy = fkHy + (solved.hand.y - fkHy) * w;
  }

  drawTwoSegmentLimb(ctx, shX, shY, ex, ey, hx, hy, 16, sleeveColor, P.ink, 8);

  // Subtle sweater cuff ring right before wrist
  const wristAng = Math.atan2(hy - ey, hx - ex);
  ctx.save();
  ctx.translate(hx - Math.cos(wristAng) * 8, hy - Math.sin(wristAng) * 8);
  ctx.rotate(wristAng);
  ctx.fillStyle = P.teal;
  ctx.strokeStyle = P.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-4, -9.5, 8, 19, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Polished cartoon hand with subtle thumb contour
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(wristAng);
  ctx.fillStyle = P.skin;
  applyBrandStroke(ctx, 'paw');
  ctx.beginPath();
  ctx.ellipse(2, 0, 12.2, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Thumb pad
  ctx.beginPath();
  ctx.ellipse(1, -8.5, 5.2, 3.6, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws a single articulated human arm on a separate foreground interaction layer
 * (e.g., petting a cat's head, veterinary exam, gripping a door handle in front).
 */
export function drawHumanForegroundArmIK(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  pose: HumanMotionPose,
  armSide: 'near' | 'far',
  ikTarget?: HumanArmIKTarget
): void {
  // In v3.6.1 mode, drawVetNotHumanV361 renders its own striped sweater arm aimed at rightHandWorldTarget.
  if (_useV361Characters) return;

  const hipY = -126 + pose.torsoDropY;
  const isNear = armSide === 'near';
  const shX = isNear ? 18 : -20;
  const shY = isNear ? -94 : -96;
  const upperRad = isNear ? pose.rightUpperArmRad : pose.leftUpperArmRad;
  const foreRad = isNear ? pose.rightForearmRad : pose.leftForearmRad;
  const sleeve = isNear ? P.tealBright : P.teal;

  const ikLocal =
    ikTarget && ikTarget.weight > 0.005
      ? {
          target: worldToHumanTorsoLocal(ikTarget.worldTarget, x, groundY, scale, facing, pose),
          weight: ikTarget.weight,
          bendSign: ikTarget.bendSign ?? (isNear ? (1 as const) : (-1 as const)),
        }
      : null;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);
  ctx.translate(0, hipY + pose.breathOffsetY);
  ctx.rotate(pose.torsoLeanRad);
  drawResolvedHumanArm(ctx, shX, shY, upperRad, foreRad, sleeve, ikLocal);
  ctx.restore();
}

export function drawAnimatedVetNotHuman(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  pose: HumanMotionPose,
  options?: HumanRenderOptions
): void {
  if (_useV361Characters) {
    const anim = mapLegacyHumanAnimToV361(pose.primary);
    const expr = mapLegacyExpressionToOwnerV361(pose.expression);
    const view: CharacterView = pose.isWalking
      ? facing === 1
        ? 'sideRight'
        : 'sideLeft'
      : 'frontThreeQuarter';
    const hasNearIk = options?.nearArmIK && options.nearArmIK.weight > 0.25;
    const rawTarget = hasNearIk ? options?.nearArmIK?.worldTarget : undefined;

    if (view === 'frontThreeQuarter' && facing === -1) {
      ctx.save();
      ctx.translate(x, groundY);
      ctx.scale(-1, 1);
      const mirroredTarget = rawTarget
        ? { x: -(rawTarget.x - x), y: rawTarget.y - groundY }
        : undefined;
      drawVetNotHumanV361(ctx, {
        id: 'VETNOT_OWNER_FEMALE_01',
        x: 0,
        groundY: 0,
        scale: scale * 0.96,
        view,
        animation: anim,
        expression: expr,
        t: _v361RenderTime,
        quality: 'cinematic',
        rightHandWorldTarget: mirroredTarget,
      });
      ctx.restore();
    } else {
      drawVetNotHumanV361(ctx, {
        id: 'VETNOT_OWNER_FEMALE_01',
        x,
        groundY,
        scale: scale * 0.96,
        view,
        animation: anim,
        expression: expr,
        t: _v361RenderTime,
        quality: 'cinematic',
        rightHandWorldTarget: rawTarget,
      });
    }
    return;
  }

  const ink = P.ink;
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  // Dual-layer grounded contact shadow
  renderContactShadow(ctx, 0, 2, pose.isWalking ? 64 : 52, 12, 0.2);

  ctx.scale(facing, 1);

  const hipY = -126 + pose.torsoDropY;

  // Articulated 2-segment leg helper
  const drawHumanLeg = (hipX: number, hipRad: number, kneeRad: number, darker: boolean) => {
    const thighLen = 60;
    const shinLen = 58;
    const kx = hipX + Math.sin(hipRad) * thighLen;
    const ky = hipY + Math.cos(hipRad) * thighLen;
    const ax = kx + Math.sin(hipRad - kneeRad) * shinLen;
    const ay = Math.min(-7, ky + Math.cos(hipRad - kneeRad) * shinLen);

    drawTwoSegmentLimb(
      ctx,
      hipX,
      hipY,
      kx,
      ky,
      ax,
      ay,
      20,
      darker ? '#07222B' : P.navy,
      ink,
      8
    );

    // White brand sneaker
    ctx.fillStyle = P.white;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(ax - 12, ay - 6, 36, 15, 7);
    ctx.fill();
    ctx.stroke();
    // Subtle teal sneaker stripe
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ax - 2, ay + 2);
    ctx.lineTo(ax + 14, ay + 2);
    ctx.stroke();
  };

  // Articulated 2-segment arm helper with optional world-space IK override
  const drawHumanArm = (
    shX: number,
    shY: number,
    upperRad: number,
    foreRad: number,
    sleeveColor: string,
    ikOpt?: HumanArmIKTarget,
    defaultBend: 1 | -1 = 1
  ) => {
    const ikLocal =
      ikOpt && ikOpt.weight > 0.005
        ? {
            target: worldToHumanTorsoLocal(ikOpt.worldTarget, x, groundY, scale, facing, pose),
            weight: ikOpt.weight,
            bendSign: ikOpt.bendSign ?? defaultBend,
          }
        : null;
    drawResolvedHumanArm(ctx, shX, shY, upperRad, foreRad, sleeveColor, ikLocal);
  };

  // Far leg
  drawHumanLeg(-10, pose.leftHipRad, pose.leftKneeRad, true);
  // Near leg
  drawHumanLeg(12, pose.rightHipRad, pose.rightKneeRad, false);

  // Pivoting torso (leans naturally during walk, bendDown, petCat, openDoor)
  ctx.save();
  ctx.translate(0, hipY + pose.breathOffsetY);
  ctx.rotate(pose.torsoLeanRad);

  // Far arm behind torso (unless delegated to another dynamic layer)
  if (!options?.skipFarArm) {
    drawHumanArm(-20, -96, pose.leftUpperArmRad, pose.leftForearmRad, P.teal, options?.farArmIK, -1);
  }

  // Sweater torso (#159A8C CharacterTeal) with soft shading, ribbed collar & hem
  ctx.fillStyle = P.tealBright;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.roundRect(-36, -112, 72, 118, 24);
  ctx.fill();

  // Subtle top-left lit edge & right-side fold shadow
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-36, -112, 72, 118, 24);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(-36, -112, 18, 118);
  ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
  ctx.fillRect(20, -112, 18, 118);
  // Ribbed waist hem band
  ctx.fillStyle = P.teal;
  ctx.fillRect(-36, -10, 72, 18);
  ctx.restore();

  // Re-stroke sweater outline cleanly
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.roundRect(-36, -112, 72, 118, 24);
  ctx.stroke();

  // Controlled subtle fabric crease lines
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.22)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.quadraticCurveTo(-8, -22, 2, -26);
  ctx.moveTo(-26, -78);
  ctx.quadraticCurveTo(-18, -72, -12, -74);
  ctx.stroke();

  // Signature white paw emblem on sweater chest
  ctx.fillStyle = P.white;
  ctx.beginPath();
  ctx.ellipse(10, -56, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [tx, ty] of [
    [1, -66],
    [7, -70],
    [13, -70],
    [19, -66],
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ribbed crew-neck collar ring
  ctx.fillStyle = P.teal;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, -108, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Neck with subtle under-chin shadow
  ctx.fillStyle = P.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(-11, -128, 22, 22, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(180, 83, 9, 0.16)';
  ctx.fillRect(-10, -126, 20, 7);
  ctx.stroke();

  // Head (independent tilt + expressive eyes/brows/mouth)
  ctx.save();
  ctx.translate(0, -158);
  ctx.rotate(pose.headTiltRad);

  // Hair back cap
  ctx.fillStyle = P.hair;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(-4, -6, 39, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face oval
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.ellipse(4, 2, 33, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle back ear contour
  ctx.fillStyle = P.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(-28, 4, 6.5, 9, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair front swoop with clean cartoon specular shine arc
  ctx.fillStyle = P.hair;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, -12, 35, Math.PI * 0.96, Math.PI * 1.98);
  ctx.quadraticCurveTo(18, -16, -24, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-2, -16, 26, Math.PI * 1.15, Math.PI * 1.52);
  ctx.stroke();

  // Eyes (facing right by default)
  const eXs = [-3, 18];
  for (let i = 0; i < eXs.length; i++) {
    const ex = eXs[i];
    if (pose.blinkOpen < 0.28) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(ex - 5, 1);
      ctx.lineTo(ex + 5, 1);
      ctx.stroke();
    } else {
      const r = 4.6 * pose.eyeScale;
      ctx.fillStyle = P.white;
      ctx.beginPath();
      ctx.ellipse(ex, 0, r * 1.15, r * pose.blinkOpen * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex + pose.pupilOffsetX * 0.55, pose.pupilOffsetY * 0.55, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    // Expressive eyebrow
    const dir = i === 0 ? 1 : -1;
    ctx.strokeStyle = P.hair;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 6, -11 - pose.browRaise * 0.6 - pose.browTilt * dir * 2.5);
    ctx.lineTo(ex + 6, -11 - pose.browRaise * 0.6 + pose.browTilt * dir * 2.5);
    ctx.stroke();
  }

  // Subtle nose
  ctx.strokeStyle = '#C99672';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(10, 3);
  ctx.lineTo(13, 10);
  ctx.lineTo(9, 11);
  ctx.stroke();

  // Soft blush when happy
  if (pose.expression === 'happiness') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
    ctx.beginPath();
    ctx.ellipse(-9, 11, 6, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(24, 11, 5.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mouth
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  if (pose.mouthMode === 'surprised') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(9, 20, 5.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose.mouthMode === 'worried') {
    ctx.beginPath();
    ctx.arc(9, 24, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (pose.mouthMode === 'curious') {
    ctx.beginPath();
    ctx.moveTo(3, 19);
    ctx.quadraticCurveTo(9, 17, 15, 19);
    ctx.stroke();
  } else if (pose.mouthMode === 'gentle') {
    ctx.beginPath();
    ctx.arc(9, 16, 7, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(9, 15, 9, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  ctx.restore(); // end head

  // Near arm in front of torso (unless drawn on `foregroundInteractionLimbs` layer)
  if (!options?.skipNearArm) {
    drawHumanArm(18, -94, pose.rightUpperArmRad, pose.rightForearmRad, P.tealBright, options?.nearArmIK, 1);
  }

  ctx.restore(); // end torso
  ctx.restore(); // end root
}

/**
 * Polished Vet Not Veterinarian Rig (v3.4).
 * Crisp white lab coat lapels, #0F766E scrub V-neck, Vet Not paw badge, chest pocket + pen,
 * realistic 2D stethoscope tubing with chestpiece, blinking eyes, hair bun & soft shading.
 */
export function drawAnimatedVetNotVet(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  t: number
): void {
  if (_useV361Characters) {
    drawVetNotHumanV361(ctx, {
      id: 'VETNOT_VET_FEMALE_01',
      x,
      groundY,
      scale: scale * 0.96,
      view: 'frontThreeQuarter',
      animation: 'reassure',
      expression: 'reassuring',
      t,
      quality: 'cinematic',
    });
    return;
  }

  const bob = Math.sin(t * 2.6) * 2.4;
  const blinkOpen = deterministicBlink(t, 4.1, 1.2);
  const ink = P.ink;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  renderContactShadow(ctx, 0, 2, 56, 12, 0.2);

  // Navy clinic trousers
  ctx.fillStyle = P.navy;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.roundRect(-32, -122, 26, 112, 8);
  ctx.roundRect(6, -122, 26, 112, 8);
  ctx.fill();
  ctx.stroke();

  // Clean white clinical sneakers with teal stripe
  for (const sx of [-38, 2]) {
    ctx.fillStyle = P.white;
    ctx.beginPath();
    ctx.roundRect(sx, -15, 36, 17, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(sx + 8, -4);
    ctx.lineTo(sx + 26, -4);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.6;
  }

  // Softly resting arms in white coat sleeves
  const waveAng = Math.sin(t * 2.1) * 0.05;
  ctx.save();
  ctx.translate(-46, -236 + bob);
  ctx.rotate(0.14 + waveAng);
  ctx.fillStyle = P.white;
  ctx.beginPath();
  ctx.roundRect(-12, 0, 24, 96, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.arc(0, 100, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(46, -236 + bob);
  ctx.rotate(-0.18 - waveAng);
  ctx.fillStyle = '#F1F5F9';
  ctx.beginPath();
  ctx.roundRect(-12, 0, 24, 96, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.arc(0, 100, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // White lab coat torso with subtle right-side shade
  ctx.fillStyle = P.white;
  ctx.beginPath();
  ctx.roundRect(-49, -254 + bob, 98, 152, 22);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-49, -254 + bob, 98, 152, 22);
  ctx.clip();
  ctx.fillStyle = 'rgba(11, 47, 58, 0.07)';
  ctx.fillRect(24, -254 + bob, 26, 152);
  ctx.restore();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.8;
  ctx.beginPath();
  ctx.roundRect(-49, -254 + bob, 98, 152, 22);
  ctx.stroke();

  // Coat center seam & subtle buttons
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.25)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -210 + bob);
  ctx.lineTo(0, -104 + bob);
  ctx.stroke();
  ctx.fillStyle = '#CBD5E1';
  for (const by of [-182, -150, -120]) {
    ctx.beginPath();
    ctx.arc(7, by + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Teal scrub V-neck underneath
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.moveTo(-24, -254 + bob);
  ctx.lineTo(0, -210 + bob);
  ctx.lineTo(24, -254 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Crisp coat lapels
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(-24, -254 + bob);
  ctx.lineTo(-34, -220 + bob);
  ctx.lineTo(-4, -212 + bob);
  ctx.closePath();
  ctx.moveTo(24, -254 + bob);
  ctx.lineTo(34, -220 + bob);
  ctx.lineTo(4, -212 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest pocket with pen & mini teal paw pin
  ctx.fillStyle = '#F1F5F9';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(14, -198 + bob, 24, 24, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = P.teal;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(22, -198 + bob);
  ctx.lineTo(20, -210 + bob);
  ctx.stroke();

  // Mini brand paw pin on left lapel
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.arc(-26, -190 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.white;
  ctx.beginPath();
  ctx.arc(-26, -189 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Detailed 2D Stethoscope tubing + metallic diaphragm chestpiece
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -250 + bob);
  ctx.quadraticCurveTo(-26, -188 + bob, 0, -176 + bob);
  ctx.quadraticCurveTo(26, -188 + bob, 22, -250 + bob);
  ctx.stroke();
  ctx.strokeStyle = P.sky;
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Chestpiece diaphragm hanging gently on left
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-16, -186 + bob);
  ctx.quadraticCurveTo(-24, -162 + bob, -18, -148 + bob);
  ctx.stroke();
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(-18, -144 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = P.mint;
  ctx.beginPath();
  ctx.arc(-18, -144 + bob, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Neck
  ctx.fillStyle = P.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.roundRect(-11, -268 + bob, 22, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Hair bun behind head
  ctx.fillStyle = P.hair;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(-42, -330 + bob, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Teal hair tie band
  ctx.fillStyle = P.teal;
  ctx.beginPath();
  ctx.ellipse(-30, -322 + bob, 6, 11, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = P.skin;
  ctx.beginPath();
  ctx.arc(0, -306 + bob, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair cap with soft shine arc
  ctx.fillStyle = P.hair;
  ctx.beginPath();
  ctx.arc(-2, -314 + bob, 48, Math.PI * 0.92, Math.PI * 2.06);
  ctx.quadraticCurveTo(16, -324 + bob, -38, -308 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-4, -318 + bob, 34, Math.PI * 1.15, Math.PI * 1.5);
  ctx.stroke();

  // Warm eyes looking gently toward the cat on the right
  for (const ex of [2, 22]) {
    if (blinkOpen < 0.28) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(ex - 5, -302 + bob);
      ctx.lineTo(ex + 5, -302 + bob);
      ctx.stroke();
    } else {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(ex, -302 + bob, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = P.white;
      ctx.beginPath();
      ctx.arc(ex - 1.5, -303.8 + bob, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = P.hair;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ex - 6, -314 + bob);
    ctx.quadraticCurveTo(ex, -317 + bob, ex + 6, -314 + bob);
    ctx.stroke();
  }

  // Subtle cheeks & warm smile
  ctx.fillStyle = 'rgba(251, 113, 133, 0.24)';
  ctx.beginPath();
  ctx.ellipse(-6, -291 + bob, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(29, -291 + bob, 5.5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(12, -286 + bob, 9, 0.15, Math.PI - 0.15);
  ctx.stroke();

  ctx.restore();
}

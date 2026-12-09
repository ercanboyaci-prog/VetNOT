/**
 * Vet Not V3.6.3.1 — Seamless Joint & Organic Skinning Character Renderer
 *
 * Resolves ALL V3.6.3 anatomical joint issues WITHOUT redesigning the characters:
 * - §3 & §4: Seamless socket-blended joints (no double contours, no hard cut edges, no blur)
 * - §5: Continuous feline head-neck-chest connection + ONE live articulated teal collar + gold medallion
 * - §6: True 4-beat lateral feline locomotion with ground-pinned paws & scapular glide
 * - §7: Independent cat facial rig (ears, eyes, lids, pupils, gaze, whiskers, nose, mouth)
 * - §8: Human head-neck-shoulder at EXACT reference proportions (zero double-neck giraffe seam!)
 * - §9: Human sleeve-shoulder & sweater-stripe continuity + smooth elbow fold mesh
 * - §10: All 8 high-resolution isolated female owner hand pose sprites attached cleanly at wrist cuff
 * - §11: Human 6-phase bipedal gait with guaranteed double-support (never both feet airborne!)
 * - §12: Subtle natural secondary acting (breathing, blink, hair/ear/tail flow, gaze)
 * - §13: Smooth pose transition weights (`walkBlend`, `bendBlend`, `contactBlend`, `sitBlend`)
 */

import { drawIndependentCatHead } from './catFacialRig';
import {
  evaluateFelineLocomotion,
  evaluateHumanLocomotion,
  type FelineLocomotionState,
  type HumanLocomotionState,
} from './locomotionEngine';
import {
  createEmptyMeshDiagnostics,
  drawDeformedSpriteMesh,
  makeFlowWaveDeformer,
  makeJointBendDeformer,
  makeSpineArchDeformer,
  type AtlasImageSource,
} from './meshDeformationEngine';
import { solveFullBodyContactConstraint } from './skeletalRigEngine';
import type {
  CharacterRigSpec,
  HybridRenderResult,
  LightingParams,
  SpriteRegion,
  SpriteRigView,
  Vec2D,
} from './types';

export type OwnerHandPoseV3631 =
  | 'relaxed'
  | 'openPalm'
  | 'pointing'
  | 'doorHandleGrip'
  | 'petting'
  | 'holdingBowl'
  | 'holdingAnimal'
  | 'holdingObject';

export const ALL_OWNER_HAND_POSES_V3631: OwnerHandPoseV3631[] = [
  'relaxed',
  'openPalm',
  'pointing',
  'doorHandleGrip',
  'petting',
  'holdingBowl',
  'holdingAnimal',
  'holdingObject',
];

export interface V3631AtlasRegistry {
  cat?: { rig: CharacterRigSpec; atlas: AtlasImageSource };
  owner?: { rig: CharacterRigSpec; atlas: AtlasImageSource };
}

export const v3631AtlasRegistry: V3631AtlasRegistry = {};

export interface DrawSeamlessCatParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: SpriteRigView;
  animation?: string;
  expression?: string;
  t?: number;
  /** Smooth gait blend [0 = standing/stopped, 1 = full 4-beat walk] */
  walkBlend?: number;
  lookX?: number;
  lookY?: number;
  earLeftOffset?: number;
  earRightOffset?: number;
  blinkClosed?: boolean;
  quality?: 'preview' | 'cinematic';
  lighting?: LightingParams;
  /** Draw subtle mesh wireframe grid overlay for §15 audit */
  debugShowJoints?: boolean;
}

export interface DrawSeamlessOwnerParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: SpriteRigView;
  animation?: string;
  expression?: string;
  handPoseNear?: OwnerHandPoseV3631;
  handPoseFar?: OwnerHandPoseV3631;
  t?: number;
  /** Smooth gait blend [0 = stopped, 1 = full 6-phase walk] */
  walkBlend?: number;
  /** Smooth forward bend blend [0 = upright, 1 = full bend] */
  bendBlend?: number;
  /** Smooth IK hand contact blend [0 = free, 1 = locked to target] */
  contactBlend?: number;
  handTargetWorld?: Vec2D;
  allowRootStep?: boolean;
  quality?: 'preview' | 'cinematic';
  lighting?: LightingParams;
  debugShowJoints?: boolean;
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  opacity: number
): void {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, rx * 0.12, cx, cy, rx);
  g.addColorStop(0, `rgba(11, 47, 58, ${opacity.toFixed(3)})`);
  g.addColorStop(0.68, `rgba(11, 47, 58, ${(opacity * 0.42).toFixed(3)})`);
  g.addColorStop(1, 'rgba(11, 47, 58, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function regionSize(r: SpriteRegion, h = r.canonicalH): { w: number; h: number } {
  return { w: (r.w / Math.max(1, r.h)) * h, h };
}

function isPeriodicBlink(t: number, period = 3.6, offset = 0.6): boolean {
  const cyc = (t + offset) % period;
  return cyc > period - 0.14;
}

/**
 * Draw ONE unified live articulated teal collar + swinging gold paw medallion
 * following the feline neck bone cleanly (eliminates V3.6.3 double-collar artifact!).
 */
function drawLiveCatCollar(
  ctx: CanvasRenderingContext2D,
  nx: number,
  ny: number,
  rot: number,
  rx: number,
  medShiftX: number,
  swingRad: number
): void {
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(rot);

  // Curved teal leather strap
  const grad = ctx.createLinearGradient(-rx, -6, rx, 6);
  grad.addColorStop(0, '#0B5953');
  grad.addColorStop(0.45, '#139086');
  grad.addColorStop(1, '#0D6A62');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0B2F3A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Swinging gold paw medallion hanging under gravity
  ctx.save();
  ctx.translate(medShiftX, 5.5);
  ctx.rotate(-rot + swingRad);
  // Small gold ring
  ctx.strokeStyle = '#0B2F3A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 1.5, 2.4, 0, Math.PI * 2);
  ctx.stroke();

  const mg = ctx.createRadialGradient(-2, 8, 1, 0, 11, 9);
  mg.addColorStop(0, '#FEF08A');
  mg.addColorStop(0.55, '#FBBF24');
  mg.addColorStop(1, '#D97706');
  ctx.fillStyle = mg;
  ctx.strokeStyle = '#0B2F3A';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(0, 11.5, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Engraved tiny paw print
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.ellipse(0, 13.0, 2.8, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [px, py] of [
    [-2.5, 10.0],
    [0, 9.0],
    [2.5, 10.0],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Draw VETNOT_CAT_01 with V3.6.3.1 Seamless Joints, Independent Facial Rig & 4-Beat Locomotion.
 */
export function drawSeamlessCatV3631(
  ctx: CanvasRenderingContext2D,
  params: DrawSeamlessCatParams
): HybridRenderResult & { locomotion?: FelineLocomotionState } {
  const {
    x,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'sit',
    expression = 'happy',
    t = 0,
    walkBlend: walkBlendOverride,
    lookX = 0,
    lookY = 0,
    earLeftOffset = 0,
    earRightOffset = 0,
    blinkClosed,
    quality = 'cinematic',
    lighting,
    debugShowJoints = false,
  } = params;

  const stats = createEmptyMeshDiagnostics();
  const entry = v3631AtlasRegistry.cat;
  if (!entry) {
    return {
      characterId: 'VETNOT_CAT_01',
      view,
      viewStatus: 'NOT_READY',
      anchors: { floorContact: { x, y: groundY } },
      meshStats: stats,
    };
  }

  const { rig, atlas } = entry;
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isSide = view === 'sideRight' || view === 'sideLeft';
  const isCin = quality === 'cinematic';
  const shadowOp = lighting?.shadowOpacity ?? 0.24;
  const blink = blinkClosed ?? (animation === 'sleep' ? true : isPeriodicBlink(t, 3.5, 0.9));
  const breath = Math.sin(t * 2.5) * 0.022;

  const toWorld = (lx: number, ly: number): Vec2D => ({
    x: Number((x + lx * scale * facing).toFixed(2)),
    y: Number((groundY + ly * scale).toFixed(2)),
  });

  let catHeadLocal: Vec2D = { x: 4, y: -124 };
  let catForeheadLocal: Vec2D = { x: 6, y: -150 };
  let catBackLocal: Vec2D = { x: -6, y: -74 };
  let catMouthLocal: Vec2D = { x: 10, y: -102 };
  let locoOut: FelineLocomotionState | undefined;

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = isCin ? 'high' : 'medium';

  if (animation === 'stretch') {
    drawGroundShadow(ctx, 0, 2, 74, 11, shadowOp);
    const r = rig.regions.cat_pose_stretch;
    const sz = regionSize(r, 128);
    const pulse = Math.sin(t * 2.4) * 0.035;
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 5 : 3,
      rows: isCin ? 4 : 2,
      width: sz.w * (1 + pulse),
      height: sz.h * (1 - pulse * 0.4),
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: makeSpineArchDeformer(-Math.sin(t * 2.4) * 4.5, breath, 0),
      stats,
    });
    catHeadLocal = { x: 48, y: -62 };
    catForeheadLocal = { x: 46, y: -78 };
    catBackLocal = { x: -4, y: -64 };
  } else if (animation === 'drink') {
    drawGroundShadow(ctx, 0, 2, 64, 10, shadowOp);
    const r = rig.regions.cat_pose_drink;
    const sz = regionSize(r, 116);
    const lapBob = Math.sin(t * 6.4) * 2.2;
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 4 : 2,
      width: sz.w,
      height: sz.h,
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: (u, v, rx, ry) => ({
        x: rx,
        y: ry + (u < 0.48 ? lapBob * (1 - v * 0.35) : Math.sin(t * 2.5) * 1.2 * (1 - v)),
      }),
      stats,
    });
    catHeadLocal = { x: -24, y: -62 + lapBob };
    catForeheadLocal = { x: -24, y: -78 + lapBob };
    catMouthLocal = { x: -25, y: -18 + lapBob * 0.4 };
    catBackLocal = { x: 18, y: -68 };
  } else if (view === 'front' && animation !== 'walk' && animation !== 'run') {
    drawGroundShadow(ctx, 0, 2, 52, 10, shadowOp);
    const r = rig.regions.cat_turn_front;
    const sz = regionSize(r, 174);
    const sway = Math.sin(t * 2.1) * 2.6;
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: sz.w,
      height: sz.h,
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: (_u, v, rx, ry) => {
        const up = Math.max(0, 1 - v);
        return {
          x: rx * (1 + breath * 1.2 * Math.sin(v * Math.PI)) + sway * up * up,
          y: ry * (1 + breath * 0.45),
        };
      },
      stats,
    });
    catHeadLocal = { x: sway * 0.5, y: -124 };
    catForeheadLocal = { x: sway * 0.7, y: -152 };
  } else if (isSide || animation === 'walk' || animation === 'run') {
    // =========================================================================
    // SEAMLESS 4-BEAT QUADRUPED FELINE RIG (§5 & §6)
    // =========================================================================
    const isRun = animation === 'run';
    const wBlend = walkBlendOverride ?? (animation === 'walk' || isRun ? 1.0 : 0.0);
    const loco = evaluateFelineLocomotion(t, wBlend, isRun ? 1.75 : 1.15, isRun ? 58 : 44);
    locoOut = loco;

    drawGroundShadow(ctx, -4, 2, 74, 11, shadowOp);

    const rTorso = rig.regions.cat_side_torso_seamless;
    const rFrontLeg = rig.regions.cat_leg_front_seamless;
    const rHindLeg = rig.regions.cat_leg_hind_seamless;
    const rTail = rig.regions.cat_tail_fluffy;

    const torsoSz = regionSize(rTorso, 68);
    const fLegSz = regionSize(rFrontLeg, 70);
    const hLegSz = regionSize(rHindLeg, 72);
    const tailSz = regionSize(rTail, 86);

    const bodyY = -72 + (loco.pelvisDy + loco.scapulaDy) * 0.5;

    // 1. Balanced curved fluffy tail (root tucked seamlessly behind rump!)
    ctx.save();
    ctx.translate(-32, bodyY + 12 + loco.pelvisDy * 0.6);
    ctx.rotate(loco.tailBaseRot);
    drawDeformedSpriteMesh(ctx, atlas, rTail, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: tailSz.w,
      height: tailSz.h,
      pivotX: rTail.pivotX,
      pivotY: rTail.pivotY,
      deform: makeFlowWaveDeformer(7.0, 3.2, loco.tailWavePhase, 0.72),
      stats,
    });
    ctx.restore();

    // Helper: socket-feathered digitigrade leg pinned cleanly to groundY=0 in stance!
    const drawCatLeg = (
      reg: SpriteRegion,
      sz: { w: number; h: number },
      hipX: number,
      hipY: number,
      legState: FelineLocomotionState['frontNear'],
      isFar: boolean
    ) => {
      const targetPawY = -legState.pawLiftPx;
      const effY = hipY + legState.socketDy;
      // Fit height subtly during stance so paw sole kisses groundY = 0 with zero hovering!
      const stanceH = legState.inStance
        ? Math.max(sz.h * 0.90, Math.min(sz.h * 1.04, (targetPawY - effY) / Math.max(0.75, 1 - reg.pivotY) + 2))
        : sz.h * 0.94;
      ctx.save();
      ctx.translate(hipX, effY);
      ctx.rotate(legState.swingRad);
      if (isFar) {
        ctx.filter = 'brightness(0.84)';
      }
      drawDeformedSpriteMesh(ctx, atlas, reg, {
        cols: isCin ? 2 : 1,
        rows: isCin ? 5 : 3,
        width: sz.w,
        height: stanceH,
        pivotX: reg.pivotX,
        pivotY: reg.pivotY,
        deform: makeJointBendDeformer(0.50, legState.jointBendRad, stanceH, reg.pivotY, {
          blendHalf: 0.25,
        }),
        stats,
      });
      ctx.restore();
    };

    // 2. Far legs (depth-occluded behind torso)
    drawCatLeg(rHindLeg, hLegSz, -38, bodyY + 12, loco.hindFar, true);
    drawCatLeg(rFrontLeg, fLegSz, 20, bodyY + 11, loco.frontFar, true);

    // 3. Collarless S-curve quadruped torso with scapular/pelvis pitch & spine wave!
    ctx.save();
    ctx.translate(-4, bodyY);
    ctx.rotate(loco.torsoPitchRad);
    drawDeformedSpriteMesh(ctx, atlas, rTorso, {
      cols: isCin ? 6 : 3,
      rows: isCin ? 4 : 2,
      width: torsoSz.w,
      height: torsoSz.h,
      pivotX: rTorso.pivotX,
      pivotY: rTorso.pivotY,
      deform: makeSpineArchDeformer(loco.spineArchPx, breath * 1.35, (loco.scapulaDy - loco.pelvisDy) * 0.9),
      stats,
    });
    ctx.restore();

    // 4. Seamless organic fur neck bridge linking dorsal back & white chest smoothly into skull!
    const neckX = 34;
    const neckY = bodyY - 9 + loco.scapulaDy * 0.7;
    const headX = 43;
    const headY = neckY - 4 + loco.headBobY;
    ctx.save();
    // Dorsal grey fur bridge
    ctx.fillStyle = '#8A94A6';
    ctx.beginPath();
    ctx.moveTo(14, bodyY - 22);
    ctx.quadraticCurveTo(28, neckY - 14, headX - 6, headY - 16);
    ctx.lineTo(headX + 4, headY + 6);
    ctx.quadraticCurveTo(32, bodyY + 14, 16, bodyY + 16);
    ctx.closePath();
    ctx.fill();
    // Upper dark dorsal ink line connecting smoothly from back to rear skull
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, bodyY - 22);
    ctx.quadraticCurveTo(28, neckY - 14, headX - 10, headY - 14);
    ctx.stroke();
    // White throat/chest fur continuity patch
    ctx.fillStyle = '#F5F7FA';
    ctx.beginPath();
    ctx.ellipse(36, bodyY + 6, 13, 15, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. Near legs (socket-feathered smoothly into grey torso fur — ZERO cut seams!)
    drawCatLeg(rHindLeg, hLegSz, -30, bodyY + 12, loco.hindNear, false);
    drawCatLeg(rFrontLeg, fLegSz, 28, bodyY + 11, loco.frontNear, false);

    // 6. ONE live articulated teal collar + swinging gold medallion (follows neck bone!)
    drawLiveCatCollar(
      ctx,
      neckX + 4,
      neckY - 2,
      0.40 + loco.headPitchRad * 0.5,
      20.5,
      11,
      Math.sin(t * 5.2) * 0.16 * wBlend
    );

    // 7. Independent modular side-profile cat head (ears + eye + gaze + blink + whiskers!)
    ctx.save();
    ctx.translate(headX, headY + 4);
    ctx.rotate(loco.headPitchRad + (animation === 'headTilt' ? 0.14 : 0));
    drawIndependentCatHead(ctx, rig, atlas, {
      mode: 'side',
      expression,
      t,
      lookX,
      lookY,
      earLeftOffset,
      earRightOffset,
      blinkClosed: blink,
      quality,
      stats,
    });
    ctx.restore();

    if (debugShowJoints) {
      ctx.save();
      ctx.fillStyle = '#10B981';
      for (const [jx, jy] of [
        [-30, bodyY + 12],
        [28, bodyY + 11],
        [neckX + 4, neckY + 5],
        [headX, headY - 18],
      ]) {
        ctx.beginPath();
        ctx.arc(jx, jy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    catHeadLocal = { x: headX + 4, y: headY - 28 };
    catForeheadLocal = { x: headX + 2, y: headY - 52 };
    catMouthLocal = { x: headX + 34, y: headY - 10 };
    catBackLocal = { x: -4, y: bodyY - 28 };
  } else {
    // =========================================================================
    // SEAMLESS 3/4 FRONT SEATED CAT RIG + INDEPENDENT FACIAL RIG (§7)
    // =========================================================================
    drawGroundShadow(ctx, -4, 2, 56, 11, shadowOp);

    const rBody = rig.regions.cat_seated_body_34;
    const rTail = rig.regions.cat_tail_fluffy;
    const bodySz = regionSize(rBody, 102);
    const tailSz = regionSize(rTail, 86);
    const tailWave = t * 2.8;

    // 1. Balanced tail curving behind left haunch
    ctx.save();
    ctx.translate(-30, -24);
    ctx.rotate(-0.18 + Math.sin(tailWave) * 0.14);
    drawDeformedSpriteMesh(ctx, atlas, rTail, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: tailSz.w,
      height: tailSz.h,
      pivotX: 0.78,
      pivotY: 0.72,
      deform: makeFlowWaveDeformer(7.2, 2.8, tailWave, 0.76),
      stats,
    });
    ctx.restore();

    // 2. Seated pear-shaped body with subtle breathing ribcage mesh & original teal collar + gold medallion
    drawDeformedSpriteMesh(ctx, atlas, rBody, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 4 : 2,
      width: bodySz.w,
      height: bodySz.h,
      pivotX: rBody.pivotX,
      pivotY: rBody.pivotY,
      deform: (_u, v, rx, ry) => ({
        x: rx * (1 + breath * 1.35 * Math.sin(v * Math.PI)),
        y: ry * (1 + breath * 0.5),
      }),
      stats,
    });

    // 3. Independent modular 3/4 head seated right into the collar (gold medallion 100% visible!)
    const headTilt =
      animation === 'headTilt'
        ? Math.sin(t * 2.4) * 0.20 + 0.08
        : Math.sin(t * 1.9) * 0.04;
    const hx = 4;
    const hy = -96 - breath * 14;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headTilt);
    drawIndependentCatHead(ctx, rig, atlas, {
      mode: 'threeQuarter',
      expression,
      t,
      lookX,
      lookY,
      earLeftOffset,
      earRightOffset,
      blinkClosed: blink,
      quality,
      stats,
    });
    ctx.restore();

    catHeadLocal = { x: hx, y: hy - 28 };
    catForeheadLocal = { x: hx + 2, y: hy - 54 };
    catMouthLocal = { x: hx + 6, y: hy - 8 };
    catBackLocal = { x: -16, y: -56 };
  }

  ctx.restore();

  return {
    characterId: 'VETNOT_CAT_01',
    view,
    viewStatus: 'READY',
    anchors: {
      catHead: toWorld(catHeadLocal.x, catHeadLocal.y),
      catForehead: toWorld(catForeheadLocal.x, catForeheadLocal.y),
      catBack: toWorld(catBackLocal.x, catBackLocal.y),
      catMouth: toWorld(catMouthLocal.x, catMouthLocal.y),
      floorContact: { x, y: groundY },
    },
    meshStats: stats,
    locomotion: locoOut,
  };
}

function resolveOwnerExprKey(expression: string, blink: boolean): string {
  if (blink || expression === 'relaxed' || expression === 'sleepy') return 'owner_expr_relaxed';
  switch (expression) {
    case 'curious':
    case 'curiosity':
      return 'owner_expr_curious';
    case 'surprised':
    case 'surprise':
      return 'owner_expr_surprised';
    case 'worried':
    case 'fear':
    case 'concerned':
      return 'owner_expr_worried';
    case 'serious':
    case 'alert':
    case 'clinical':
      return 'owner_expr_serious';
    default:
      return 'owner_expr_happy';
  }
}

function inferOwnerHandPose(animation: string, hasTarget: boolean): OwnerHandPoseV3631 {
  switch (animation) {
    case 'explain':
    case 'greet':
      return 'openPalm';
    case 'point':
      return 'pointing';
    case 'petCat':
    case 'bendDown':
      return 'petting';
    case 'openDoor':
    case 'closeDoor':
      return 'doorHandleGrip';
    case 'holdBowl':
      return 'holdingBowl';
    case 'holdAnimal':
      return 'holdingAnimal';
    case 'holdObject':
      return 'holdingObject';
    default:
      return hasTarget ? 'petting' : 'relaxed';
  }
}

/**
 * Draw VETNOT_OWNER_FEMALE_01 with V3.6.3.1 Seamless Head-Neck-Shoulder,
 * Sleeve-to-Hand 8-Pose Library, 6-Phase Gait & Grounded Sneakers!
 */
export function drawSeamlessOwnerV3631(
  ctx: CanvasRenderingContext2D,
  params: DrawSeamlessOwnerParams
): HybridRenderResult & { locomotion?: HumanLocomotionState } {
  const {
    x: nominalX,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'idle',
    expression = 'happy',
    handPoseNear,
    handPoseFar = 'relaxed',
    t = 0,
    walkBlend: walkBlendOverride,
    bendBlend: bendBlendOverride,
    contactBlend = 1.0,
    handTargetWorld,
    allowRootStep = true,
    quality = 'cinematic',
    lighting,
    debugShowJoints = false,
  } = params;

  const stats = createEmptyMeshDiagnostics();
  const entry = v3631AtlasRegistry.owner;

  if (view === 'rearThreeQuarter' || view === 'back' || !entry) {
    return {
      characterId: 'VETNOT_OWNER_FEMALE_01',
      view,
      viewStatus: 'NOT_READY',
      anchors: { floorContact: { x: nominalX, y: groundY } },
      meshStats: stats,
    };
  }

  const { rig, atlas } = entry;
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isSide = view === 'sideRight' || view === 'sideLeft';
  const isCin = quality === 'cinematic';
  const shadowOp = lighting?.shadowOpacity ?? 0.23;
  const blink = isPeriodicBlink(t, 3.8, 0.4);
  const breath = Math.sin(t * 2.3) * 0.017;

  // Straight front idle uses dedicated turnaround sprite with breathing mesh
  if (
    view === 'front' &&
    !handTargetWorld &&
    (walkBlendOverride ?? (animation === 'walk' ? 1 : 0)) < 0.05 &&
    (bendBlendOverride ?? 0) < 0.05
  ) {
    const r = rig.regions.owner_turn_front;
    const sz = regionSize(r, 344);
    const sway = Math.sin(t * 1.9) * 2.5;
    ctx.save();
    ctx.translate(nominalX, groundY);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = isCin ? 'high' : 'medium';
    drawGroundShadow(ctx, 0, 2, 58, 12, shadowOp);
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 7 : 3,
      width: sz.w,
      height: sz.h,
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: (_u, v, rx, ry) => {
        const up = Math.max(0, 1 - v);
        const chest = Math.exp(-Math.pow((v - 0.42) / 0.14, 2));
        return {
          x: rx * (1 + breath * 1.2 * chest) + sway * up * up,
          y: ry * (1 + breath * 0.35),
        };
      },
      stats,
    });
    ctx.restore();
    return {
      characterId: 'VETNOT_OWNER_FEMALE_01',
      view,
      viewStatus: 'READY',
      anchors: {
        ownerHead: { x: nominalX, y: groundY - 284 * scale },
        ownerHandRight: { x: nominalX + 68 * scale, y: groundY - 122 * scale },
        floorContact: { x: nominalX, y: groundY },
      },
      meshStats: stats,
    };
  }

  const wBlend = walkBlendOverride ?? (animation === 'walk' ? 1.0 : 0.0);
  const bBlend =
    bendBlendOverride ?? (animation === 'bendDown' || animation === 'petCat' ? 1.0 : 0.0);
  const loco = evaluateHumanLocomotion(t, wBlend, 0.92, 92);

  // Sleeve-only + modular 8-pose hand assembly (§9 & §10)
  const rSleeve = rig.regions.owner_sleeve_seamless;
  const sleeveSz = regionSize(rSleeve, 78);
  const sleeveLenToCuff = (0.94 - rSleeve.pivotY) * sleeveSz.h; // ~62 px
  const handReachLen = 38; // cuff wrist -> fingertip surface
  const totalNaturalArmReach = sleeveLenToCuff + handReachLen; // ~100 px (matches reference!)

  const activeHandPoseNear = handPoseNear ?? inferOwnerHandPose(animation, Boolean(handTargetWorld));
  const rHandNear = rig.regions[`owner_hand_${activeHandPoseNear}`] ?? rig.regions.owner_hand_relaxed;
  const rHandFar = rig.regions[`owner_hand_${handPoseFar}`] ?? rig.regions.owner_hand_relaxed;

  const pelvisBaseY = -156;
  const spineToShoulder = 82;

  let drawX = nominalX;
  let pelvisDrop = bBlend * 28;
  let torsoLean = loco.torsoLeanRad + bBlend * 0.42;
  let shShiftX = loco.shoulderCounterShiftX;
  let shShiftY = 0;
  let contactReport: HybridRenderResult['contactSolve'];

  const effContact = handTargetWorld ? Math.max(0, Math.min(1, contactBlend)) : 0;
  if (handTargetWorld && effContact > 0.01) {
    const solved = solveFullBodyContactConstraint({
      nominalRootX: nominalX,
      groundY,
      scale,
      facing,
      targetWorld: handTargetWorld,
      pelvisY: pelvisBaseY,
      spineToShoulderLen: isSide ? 60 : 58,
      shoulderLocalX: isSide ? 0 : 25,
      armReachMax: totalNaturalArmReach,
      allowRootStep,
      maxLeanRad: 0.72,
      maxPelvisDrop: 56,
      preferredReachRatio: 0.91,
    });
    drawX = nominalX + (solved.rootX - nominalX) * effContact;
    pelvisDrop = pelvisDrop + (solved.pelvisDropY - pelvisDrop) * effContact;
    torsoLean = torsoLean + (solved.torsoLeanRad - torsoLean) * effContact;
    shShiftX = shShiftX + (solved.shoulderShiftX - shShiftX) * effContact;
    shShiftY = shShiftY + (solved.shoulderShiftY - shShiftY) * effContact;
    contactReport = solved.report;
  }

  const toWorld = (lx: number, ly: number): Vec2D => ({
    x: Number((drawX + lx * scale * facing).toFixed(2)),
    y: Number((groundY + ly * scale).toFixed(2)),
  });

  const pelvisPos: Vec2D = { x: 0, y: pelvisBaseY + pelvisDrop + loco.pelvisDy };
  const spineToArm = isSide ? 60 : 58;
  const shoulderNearPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * spineToArm + (isSide ? 0 : 25) + shShiftX,
    y: pelvisPos.y - Math.cos(torsoLean) * spineToArm + shShiftY,
  };
  const shoulderFarPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * spineToArm + (isSide ? 4 : -24) - shShiftX * 0.5,
    y: pelvisPos.y - Math.cos(torsoLean) * spineToArm + 2,
  };
  const neckPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * (spineToShoulder + 12) + (isSide ? 3 : 1),
    y: pelvisPos.y - Math.cos(torsoLean) * (spineToShoulder + 12),
  };

  /**
   * Helper: Render a continuous sleeve + wrist-attached high-res hand pose sprite!
   */
  const drawModularArm = (
    shPos: Vec2D,
    armRot: number,
    elbowBend: number,
    handReg: SpriteRegion,
    handPoseKey: OwnerHandPoseV3631,
    compress: number,
    isFar: boolean
  ): Vec2D => {
    const effSleeveLen = sleeveLenToCuff * compress;
    ctx.save();
    ctx.translate(shPos.x, shPos.y);
    ctx.rotate(armRot);
    if (isFar) {
      ctx.filter = 'brightness(0.86)';
    }

    // 1. Deformable striped sweater sleeve (socket-feathered smoothly into shoulder cap!)
    drawDeformedSpriteMesh(ctx, atlas, rSleeve, {
      cols: isCin ? 3 : 2,
      rows: isCin ? 5 : 3,
      width: sleeveSz.w,
      height: sleeveSz.h,
      pivotX: rSleeve.pivotX,
      pivotY: rSleeve.pivotY,
      deform: (u, v, rx, ry) => {
        const midBell = Math.sin(v * Math.PI);
        const bendShiftX = elbowBend * 14 * midBell + (1 - compress) * 24 * midBell;
        return {
          x: rx + bendShiftX,
          y: ry * (0.14 + 0.86 * compress) + (u - 0.5) * elbowBend * 2.5,
        };
      },
      stats,
    });

    // 2. High-resolution isolated hand pose attached directly inside petrol teal cuff!
    const wristX = 0;
    const wristY = effSleeveLen - 2;
    const handW = handPoseKey === 'pointing' || handPoseKey === 'openPalm' ? 40 : 38;
    const handH = (handReg.h / Math.max(1, handReg.w)) * handW;

    ctx.save();
    ctx.translate(wristX, wristY);
    // All 8 hand sprites point RIGHT (+x) from wrist on LEFT -> rotate +PI/2 to align down arm (+y)!
    const wristTilt =
      handPoseKey === 'petting'
        ? -0.25
        : handPoseKey === 'doorHandleGrip'
          ? -0.10
          : handPoseKey === 'holdingBowl' || handPoseKey === 'holdingAnimal'
            ? -0.35
            : 0.0;
    ctx.rotate(Math.PI / 2 + wristTilt + elbowBend * 0.22);
    ctx.drawImage(
      atlas,
      handReg.x,
      handReg.y,
      handReg.w,
      handReg.h,
      -handReg.pivotX * handW - 2,
      -handReg.pivotY * handH,
      handW,
      handH
    );
    ctx.restore();

    // Subtle crisp teal cuff overlap ring so wrist looks tucked naturally *inside* the sleeve!
    ctx.fillStyle = '#155D75';
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-sleeveSz.w * 0.34, effSleeveLen - 9, sleeveSz.w * 0.68, 8.5, 3);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Compute exact world-local fingertip anchor
    const tipDist = effSleeveLen + handReachLen * 0.92;
    return {
      x: shPos.x - Math.sin(armRot) * tipDist,
      y: shPos.y + Math.cos(armRot) * tipDist,
    };
  };

  ctx.save();
  ctx.translate(drawX, groundY);
  ctx.scale(scale * facing, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = isCin ? 'high' : 'medium';

  drawGroundShadow(ctx, isSide ? 4 : 0, 2, isSide ? 48 : 58, 11, shadowOp);

  // 1. FAR ARM (depth-occluded behind torso)
  const farArmRot = wBlend > 0.05 ? loco.armFarSwingRad : bBlend > 0.1 ? 0.22 * bBlend : 0.16 + Math.sin(t * 2.0) * 0.04;
  drawModularArm(shoulderFarPos, farArmRot, loco.armFarElbowRad, rHandFar, handPoseFar, 0.98, true);

  // 2. LEGS — 6-phase bipedal gait or grounded squat/stand (§11: NEVER both feet airborne!)
  const squatKnee = Math.min(0.66, pelvisDrop * 0.014);
  if (isSide || wBlend > 0.05 || bBlend > 0.05 || pelvisDrop > 4) {
    const rLeg = rig.regions.owner_leg_side_seamless;
    const baseW = regionSize(rLeg, 166).w;

    const drawGroundedLeg = (
      hipDx: number,
      legSt: HumanLocomotionState['legNear'],
      isFar: boolean
    ) => {
      const hipY = pelvisPos.y + 4;
      const targetFootY = -legSt.footLiftPx;
      // Fit leg height during stance so white sneakers stay 100% flush with groundY = 0!
      const spanH = legSt.inStance
        ? Math.max(114, Math.min(176, (targetFootY - hipY) / Math.max(0.76, 1 - rLeg.pivotY) + 5.5))
        : 162;
      ctx.save();
      ctx.translate(pelvisPos.x + hipDx, hipY);
      ctx.rotate(legSt.hipSwingRad - squatKnee * 0.34);
      if (isFar) {
        ctx.filter = 'brightness(0.85)';
      }
      drawDeformedSpriteMesh(ctx, atlas, rLeg, {
        cols: isCin ? 3 : 2,
        rows: isCin ? 6 : 3,
        width: baseW,
        height: spanH,
        pivotX: rLeg.pivotX,
        pivotY: rLeg.pivotY,
        deform: makeJointBendDeformer(
          0.47,
          legSt.kneeBendRad + squatKnee * 0.72,
          spanH,
          rLeg.pivotY,
          { blendHalf: 0.22, bulgeAtJoint: 0.07 }
        ),
        stats,
      });
      ctx.restore();
    };

    drawGroundedLeg(isSide ? 4 : -10, loco.legFar, true);
    drawGroundedLeg(isSide ? -2 : 8, loco.legNear, false);
  } else {
    const rLegs34 = rig.regions.owner_legs_34;
    const lSz = regionSize(rLegs34, 166);
    ctx.save();
    ctx.translate(pelvisPos.x, pelvisPos.y + 2);
    drawDeformedSpriteMesh(ctx, atlas, rLegs34, {
      cols: isCin ? 3 : 2,
      rows: isCin ? 5 : 3,
      width: lSz.w,
      height: lSz.h,
      pivotX: rLegs34.pivotX,
      pivotY: rLegs34.pivotY,
      deform: (_u, v, rx, ry) => ({
        x: rx + Math.sin(t * 1.8) * 1.8 * (1 - v),
        y: ry,
      }),
      stats,
    });
    ctx.restore();
  }

  // 3. TORSO (multi-segment waist bend + ribcage breathing mesh!)
  const rTorso = isSide ? rig.regions.owner_torso_side : rig.regions.owner_torso_34;
  const torsoSz = regionSize(rTorso, isSide ? 128 : 124);
  ctx.save();
  ctx.translate(pelvisPos.x, pelvisPos.y + 12);
  ctx.rotate(torsoLean);
  drawDeformedSpriteMesh(ctx, atlas, rTorso, {
    cols: isCin ? 4 : 2,
    rows: isCin ? 6 : 3,
    width: torsoSz.w,
    height: torsoSz.h,
    pivotX: rTorso.pivotX,
    pivotY: rTorso.pivotY,
    deform: makeJointBendDeformer(0.58, -torsoLean * 0.22, torsoSz.h, rTorso.pivotY, {
      blendHalf: 0.28,
      breathX: breath * 1.35,
    }),
    stats,
  });
  ctx.restore();

  // 4. HEAD — FIXED REFERENCE-PROPORTION NECK HEIGHT (ZERO DOUBLE-NECK GIRAFFE SEAM! §8)
  const headKey = isSide ? 'owner_head_side_seamless' : resolveOwnerExprKey(expression, blink);
  const rHead = rig.regions[headKey] ?? rig.regions.owner_expr_happy;
  const headSz = regionSize(rHead, 114);
  const headRot =
    handTargetWorld && effContact > 0.2
      ? Math.max(
          -0.25,
          Math.min(
            0.38,
            Math.atan2(
              (handTargetWorld.y - groundY) / scale - (neckPos.y - 32),
              ((handTargetWorld.x - drawX) / scale) * facing - neckPos.x
            ) * 0.30
          )
        )
      : torsoLean * 0.22 + Math.sin(t * 2.0) * 0.032;

  ctx.save();
  // Seated LOWER directly over the torso's neck so exposed neck matches approved pet-owners-01.png (~15px)!
  ctx.translate(neckPos.x + (isSide ? 1 : 0), neckPos.y + (isSide ? 16 : 14));
  ctx.rotate(headRot);
  drawDeformedSpriteMesh(ctx, atlas, rHead, {
    cols: isCin ? 4 : 2,
    rows: isCin ? 4 : 2,
    width: headSz.w,
    height: headSz.h,
    pivotX: rHead.pivotX,
    pivotY: rHead.pivotY,
    deform: (u, v, rx, ry) => {
      const hairW = u < 0.44 ? (0.44 - u) / 0.44 : 0;
      return {
        x: rx + Math.sin(t * 2.7 + v * 1.8) * 2.4 * hairW,
        y: ry + Math.cos(t * 2.7) * 0.9 * hairW,
      };
    },
    stats,
  });
  if (isSide && blink) {
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(20, -40, 7.2, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  ctx.restore();

  // 5. NEAR ARM (seamless sleeve socket + exact 8-pose modular hand sprite!)
  let handNearLocal: Vec2D;
  if (handTargetWorld && effContact > 0.01) {
    const tgtL: Vec2D = {
      x: ((handTargetWorld.x - drawX) / scale) * facing,
      y: (handTargetWorld.y - groundY) / scale,
    };
    const dx = tgtL.x - shoulderNearPos.x;
    const dy = tgtL.y - shoulderNearPos.y;
    const dist = Math.hypot(dx, dy);
    // Vector angle for downward rest arm (+y): x = -sin(rot), y = cos(rot) -> rot = atan2(-dx, dy)
    const targetRot = Math.atan2(-dx, dy);
    const restRot = -0.15;
    const armRot = restRot + (targetRot - restRot) * effContact;
    const reachRatio = Math.max(0.76, Math.min(1.0, dist / Math.max(1, totalNaturalArmReach)));
    const compress = 1 - (1 - reachRatio) * effContact;
    const elbowBend = -(1 - compress) * 1.15;

    handNearLocal = drawModularArm(
      shoulderNearPos,
      armRot,
      elbowBend,
      rHandNear,
      activeHandPoseNear,
      compress,
      false
    );
  } else {
    const freeRot =
      wBlend > 0.05
        ? loco.armNearSwingRad
        : animation === 'explain'
          ? -0.82 + Math.sin(t * 2.4) * 0.07
          : animation === 'point'
            ? -1.25
            : animation === 'holdBowl' || animation === 'holdAnimal'
              ? -0.62
              : bBlend > 0.05
                ? -0.20 * bBlend
                : -0.12 + Math.sin(t * 1.9) * 0.04;
    const elbowBend =
      animation === 'explain' ? -0.32 : animation === 'point' ? -0.14 : loco.armNearElbowRad;
    handNearLocal = drawModularArm(
      shoulderNearPos,
      freeRot,
      elbowBend,
      rHandNear,
      activeHandPoseNear,
      0.98,
      false
    );
  }

  if (debugShowJoints) {
    ctx.save();
    ctx.fillStyle = '#0EA5E9';
    for (const p of [pelvisPos, neckPos, shoulderNearPos, handNearLocal]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  return {
    characterId: 'VETNOT_OWNER_FEMALE_01',
    view,
    viewStatus: 'READY',
    anchors: {
      ownerHead: toWorld(neckPos.x, neckPos.y - 36),
      ownerShoulderNear: toWorld(shoulderNearPos.x, shoulderNearPos.y),
      ownerHandRight: toWorld(handNearLocal.x, handNearLocal.y),
      floorContact: { x: drawX, y: groundY },
    },
    meshStats: stats,
    contactSolve: contactReport,
    locomotion: loco,
  };
}

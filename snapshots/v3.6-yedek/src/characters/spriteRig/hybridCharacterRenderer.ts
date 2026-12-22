/**
 * Vet Not V3.6.3 — Hybrid Sprite Rig & 2D Mesh Deformation Character Renderer
 *
 * Implements:
 * - Facial Expression Engine (high-fidelity expression sprites + natural blink)
 * - Multi-View Character System (honest NOT_READY handling — never squishes front to fake side/back!)
 * - Dynamic Occlusion System (depth-sorted far/near limbs with subtle atmospheric depth shade)
 * - Character Lighting System (ground contact shadow + directional key warmth + exposure)
 * - Full-Body Contact Constraint Integration (§9 sub-5px close-up / sub-10px wide-shot accuracy)
 * - Preview vs. Cinematic quality modes (§11)
 */

import {
  createEmptyMeshDiagnostics,
  drawDeformedSpriteMesh,
  makeFlowWaveDeformer,
  makeJointBendDeformer,
  makeSpineArchDeformer,
} from './meshDeformationEngine';
import { solveFullBodyContactConstraint } from './skeletalRigEngine';
import { spriteAssetManager } from './spriteAssetManager';
import type {
  AssetReadinessStatus,
  CharacterRigSpec,
  HybridRenderResult,
  LightingParams,
  SpriteRegion,
  SpriteRigView,
  Vec2D,
} from './types';

export type HybridQualityMode = 'preview' | 'cinematic';

export interface DrawHybridCatParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: SpriteRigView;
  animation?: string;
  expression?: string;
  t?: number;
  quality?: HybridQualityMode;
  lighting?: LightingParams;
}

export interface DrawHybridOwnerParams {
  x: number;
  groundY: number;
  scale?: number;
  view?: SpriteRigView;
  animation?: string;
  expression?: string;
  t?: number;
  quality?: HybridQualityMode;
  lighting?: LightingParams;
  /** Optional world-space target for near hand (1080x1920 coords) — activates §9 full-body contact solver */
  handTargetWorld?: Vec2D;
  /** Allow automatic root horizontal step if target is out of natural leaning reach */
  allowRootStep?: boolean;
  /** Explicit arm sprite choice */
  armMode?: 'auto' | 'straight' | 'petting';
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
  const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
  g.addColorStop(0, `rgba(11, 47, 58, ${opacity.toFixed(3)})`);
  g.addColorStop(0.68, `rgba(11, 47, 58, ${(opacity * 0.45).toFixed(3)})`);
  g.addColorStop(1, 'rgba(11, 47, 58, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function resolveCatExpressionRegion(
  rig: CharacterRigSpec,
  expression: string,
  isSide: boolean,
  isBlinking: boolean
): SpriteRegion {
  if (isSide) {
    if (expression === 'relaxed' || expression === 'sleepy' || isBlinking) {
      return rig.regions.cat_head_side_happy; // blink lid drawn softly when blinking
    }
    return rig.regions.cat_head_side_happy;
  }
  if (isBlinking || expression === 'relaxed' || expression === 'sleepy') {
    return rig.regions.cat_head_34_relaxed ?? rig.regions.cat_head_34_happy;
  }
  switch (expression) {
    case 'curious':
    case 'curiosity':
      return rig.regions.cat_expr_curious ?? rig.regions.cat_head_34_happy;
    case 'surprise':
    case 'surprised':
      return rig.regions.cat_expr_surprised ?? rig.regions.cat_head_34_happy;
    case 'worried':
    case 'fear':
    case 'anxious':
      return rig.regions.cat_expr_worried ?? rig.regions.cat_head_34_happy;
    case 'discomfort':
    case 'pain':
    case 'serious':
      return rig.regions.cat_expr_discomfort ?? rig.regions.cat_head_34_happy;
    default:
      return rig.regions.cat_head_34_happy;
  }
}

function resolveOwnerExpressionRegion(
  rig: CharacterRigSpec,
  expression: string,
  isSide: boolean,
  isBlinking: boolean
): SpriteRegion {
  if (isSide) {
    return rig.regions.owner_head_side;
  }
  if (isBlinking || expression === 'relaxed' || expression === 'sleepy') {
    return rig.regions.owner_expr_relaxed ?? rig.regions.owner_head_34;
  }
  switch (expression) {
    case 'curious':
    case 'curiosity':
      return rig.regions.owner_expr_curious ?? rig.regions.owner_head_34;
    case 'surprised':
    case 'surprise':
      return rig.regions.owner_expr_surprised ?? rig.regions.owner_head_34;
    case 'worried':
    case 'fear':
    case 'concerned':
      return rig.regions.owner_expr_worried ?? rig.regions.owner_head_34;
    case 'serious':
    case 'alert':
    case 'clinical':
      return rig.regions.owner_expr_serious ?? rig.regions.owner_head_34;
    case 'happy':
    case 'friendly':
    default:
      return rig.regions.owner_expr_happy ?? rig.regions.owner_head_34;
  }
}

function regionSize(r: SpriteRegion, targetH = r.canonicalH): { w: number; h: number } {
  return { w: (r.w / Math.max(1, r.h)) * targetH, h: targetH };
}

function isPeriodicBlink(t: number, period = 3.6, offset = 0.7): boolean {
  const cyc = (t + offset) % period;
  return cyc > period - 0.14;
}

/**
 * Render an honest NOT_READY view indicator (strictly per §3 & §7:
 * never fake missing views with squished front sprites or low-quality geometry!).
 */
function drawNotReadyPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  label: string,
  sublabel: string
): void {
  ctx.save();
  ctx.translate(x, groundY - 140 * scale);
  const w = 180 * scale;
  const h = 210 * scale;
  ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = Math.max(1.5, 2 * scale);
  ctx.setLineDash([8 * scale, 6 * scale]);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14 * scale);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#B45309';
  ctx.font = `bold ${Math.round(16 * scale)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('NOT_READY', 0, -14 * scale);

  ctx.fillStyle = '#334155';
  ctx.font = `600 ${Math.round(12 * scale)}px sans-serif`;
  ctx.fillText(label, 0, 10 * scale);

  ctx.fillStyle = '#64748B';
  ctx.font = `${Math.round(10 * scale)}px sans-serif`;
  ctx.fillText(sublabel, 0, 30 * scale);
  ctx.restore();
}

/**
 * Draw VETNOT_CAT_01 using the V3.6.3 Hybrid Sprite Rig + 2D Mesh Deformation Engine.
 */
export function drawHybridCatV363(
  ctx: CanvasRenderingContext2D,
  params: DrawHybridCatParams
): HybridRenderResult {
  const {
    x,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'sit',
    expression = 'happy',
    t = 0,
    quality = 'cinematic',
    lighting,
  } = params;

  const stats = createEmptyMeshDiagnostics();
  const bundle = spriteAssetManager.getBundle('VETNOT_CAT_01');
  if (!bundle) {
    drawNotReadyPlaceholder(ctx, x, groundY, scale, 'VETNOT_CAT_01', 'Atlas yüklenmedi');
    return {
      characterId: 'VETNOT_CAT_01',
      view,
      viewStatus: 'NOT_READY',
      anchors: { floorContact: { x, y: groundY } },
      meshStats: stats,
    };
  }

  const { rig, atlas } = bundle;
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isSide = view === 'sideRight' || view === 'sideLeft';
  const isCin = quality === 'cinematic';
  const shadowOp = lighting?.shadowOpacity ?? 0.24;
  const blink = animation === 'sleep' || animation === 'lieDown' ? true : isPeriodicBlink(t, 3.4, 1.1);
  const breath = Math.sin(t * 2.6) * 0.025;
  const tailWave = t * 3.1;

  const toWorld = (lx: number, ly: number): Vec2D => ({
    x: Number((x + lx * scale * facing).toFixed(2)),
    y: Number((groundY + ly * scale).toFixed(2)),
  });

  let catHeadLocal: Vec2D = { x: 4, y: -124 };
  let catForeheadLocal: Vec2D = { x: 6, y: -144 };
  let catBackLocal: Vec2D = { x: -10, y: -66 };
  let catNeckLocal: Vec2D = { x: 2, y: -86 };

  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale * facing, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = isCin ? 'high' : 'medium';

  if (lighting?.exposure && lighting.exposure !== 1) {
    ctx.filter = `brightness(${lighting.exposure.toFixed(2)})`;
  }

  // Dedicated high-fidelity stretch & drink reference poses with live mesh breathing!
  if (animation === 'stretch') {
    drawGroundShadow(ctx, 0, 2, 74, 11, shadowOp);
    const r = rig.regions.cat_pose_stretch;
    const sz = regionSize(r, 128);
    const stretchPulse = Math.sin(t * 2.4) * 0.04;
    ctx.save();
    ctx.translate(0, 0);
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 5 : 3,
      rows: isCin ? 4 : 2,
      width: sz.w * (1 + stretchPulse),
      height: sz.h * (1 - stretchPulse * 0.45),
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: makeSpineArchDeformer(-Math.sin(t * 2.4) * 5, breath, 0),
      stats,
    });
    ctx.restore();
    catHeadLocal = { x: 48, y: -62 };
    catForeheadLocal = { x: 46, y: -78 };
    catBackLocal = { x: -4, y: -64 };
    catNeckLocal = { x: 26, y: -48 };
  } else if (animation === 'drink') {
    drawGroundShadow(ctx, 0, 2, 64, 10, shadowOp);
    const r = rig.regions.cat_pose_drink;
    const sz = regionSize(r, 116);
    const lapBob = Math.sin(t * 6.8) * 2.4;
    ctx.save();
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 4 : 2,
      width: sz.w,
      height: sz.h,
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: (u, v, rx, ry) => ({
        x: rx,
        y: ry + (u < 0.48 ? lapBob * (1 - v * 0.35) : Math.sin(t * 2.5) * 1.4 * (1 - v)),
      }),
      stats,
    });
    ctx.restore();
    catHeadLocal = { x: -24, y: -66 + lapBob };
    catForeheadLocal = { x: -24, y: -82 + lapBob };
    catBackLocal = { x: 18, y: -68 };
    catNeckLocal = { x: 0, y: -56 };
  } else if (
    (view === 'front' || view === 'rearThreeQuarter' || view === 'back') &&
    animation !== 'walk' &&
    animation !== 'run'
  ) {
    // High-fidelity direct turnaround with organic breathing & head micro-sway mesh
    drawGroundShadow(ctx, 0, 2, 52, 10, shadowOp);
    const regKey =
      view === 'front'
        ? 'cat_turn_front'
        : view === 'rearThreeQuarter'
          ? 'cat_turn_rear34'
          : 'cat_turn_back';
    const r = rig.regions[regKey];
    const sz = regionSize(r, 174);
    const sway = Math.sin(t * 2.2) * 3.0;
    const headTiltSway = animation === 'headTilt' ? Math.sin(t * 2.8) * 10 : sway;
    drawDeformedSpriteMesh(ctx, atlas, r, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: sz.w,
      height: sz.h,
      pivotX: r.pivotX,
      pivotY: r.pivotY,
      deform: (u, v, rx, ry) => {
        const topW = Math.max(0, 1 - v);
        const breathExpand = Math.sin(v * Math.PI) * breath * rx * 1.3;
        return {
          x: rx + breathExpand + headTiltSway * topW * topW,
          y: ry * (1 + breath * 0.55),
        };
      },
      stats,
    });
    catHeadLocal = { x: headTiltSway * 0.6, y: -124 };
    catForeheadLocal = { x: headTiltSway * 0.8, y: -152 };
    catBackLocal = { x: 0, y: -68 };
    catNeckLocal = { x: 0, y: -84 };
  } else if (isSide || animation === 'walk' || animation === 'run') {
    // =========================================================================
    // FULL MODULAR DIGITIGRADE QUADRUPED CAT RIG (independent legs + torso + tail + head!)
    // =========================================================================
    const isRun = animation === 'run';
    const isMove = animation === 'walk' || isRun;
    const freq = isRun ? 10.5 : 5.8;
    const ph = t * freq;
    const stride = isRun ? 0.56 : isMove ? 0.38 : 0;
    const bounce = isMove ? Math.abs(Math.sin(ph)) * (isRun ? 9.5 : 4.2) : 0;
    const arch = isRun ? Math.sin(ph) * 6.5 : isMove ? Math.sin(ph * 2) * 2.2 : Math.sin(t * 2.4) * 1.6;

    drawGroundShadow(ctx, -2, 2, 74 - bounce * 0.8, 11, shadowOp * (1 - bounce * 0.025));

    const rTorso = rig.regions.cat_side_torso;
    const rFrontLeg = rig.regions.cat_leg_front_side;
    const rHindLeg = rig.regions.cat_leg_hind_side;
    const rTail = rig.regions.cat_tail_fluffy;
    const rHead = resolveCatExpressionRegion(rig, expression, true, blink);

    const torsoSz = regionSize(rTorso, 68);
    const fLegSz = regionSize(rFrontLeg, 70);
    const hLegSz = regionSize(rHindLeg, 72);
    const tailSz = regionSize(rTail, 88);
    const headSz = regionSize(rHead, 92);

    const bodyY = -74 - bounce;

    // 1. Flowing mesh-deformed fluffy tail (behind pelvis, root tucked cleanly inside rump)
    ctx.save();
    ctx.translate(-34, bodyY + 12);
    ctx.rotate(-0.22 + Math.sin(tailWave) * 0.14);
    drawDeformedSpriteMesh(ctx, atlas, rTail, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: tailSz.w,
      height: tailSz.h,
      pivotX: 0.84,
      pivotY: 0.62,
      deform: makeFlowWaveDeformer(7.5, 3.5, tailWave, 0.72),
      stats,
    });
    ctx.restore();

    // Helper for independent digitigrade leg with smooth knee/hock mesh bend
    const drawCatLeg = (
      reg: SpriteRegion,
      sz: { w: number; h: number },
      hipX: number,
      hipY: number,
      swingAng: number,
      bendAng: number,
      isFar: boolean
    ) => {
      ctx.save();
      ctx.translate(hipX, hipY);
      ctx.rotate(swingAng);
      if (isFar) {
        ctx.filter = `brightness(${((lighting?.exposure ?? 1) * 0.84).toFixed(2)})`;
      }
      drawDeformedSpriteMesh(ctx, atlas, reg, {
        cols: isCin ? 2 : 1,
        rows: isCin ? 5 : 3,
        width: sz.w,
        height: sz.h,
        pivotX: reg.pivotX,
        pivotY: reg.pivotY,
        deform: makeJointBendDeformer(0.52, bendAng, sz.h, reg.pivotY, { blendHalf: 0.24 }),
        stats,
      });
      ctx.restore();
    };

    const hFarSwing = Math.sin(ph + Math.PI) * stride;
    const hNearSwing = Math.sin(ph) * stride;
    const fFarSwing = Math.sin(ph) * stride;
    const fNearSwing = Math.sin(ph + Math.PI) * stride;

    const liftBend = (p: number) => (isMove ? Math.max(0, Math.cos(p)) * (isRun ? 0.44 : 0.26) : 0);

    // 2. Far legs (behind torso, subtly shaded for depth occlusion)
    drawCatLeg(rHindLeg, hLegSz, -42, bodyY + 14, hFarSwing, liftBend(ph + Math.PI), true);
    drawCatLeg(rFrontLeg, fLegSz, 26, bodyY + 14, fFarSwing, -liftBend(ph) * 0.85, true);

    // 3. Sculpted S-curve feline torso with live spine arch & ribcage breathing mesh
    ctx.save();
    ctx.translate(-2, bodyY);
    ctx.rotate(isMove ? Math.cos(ph) * 0.04 : 0);
    drawDeformedSpriteMesh(ctx, atlas, rTorso, {
      cols: isCin ? 6 : 3,
      rows: isCin ? 4 : 2,
      width: torsoSz.w,
      height: torsoSz.h,
      pivotX: rTorso.pivotX,
      pivotY: rTorso.pivotY,
      deform: makeSpineArchDeformer(arch, breath * 1.4, isMove ? Math.sin(ph) * 3.5 : 0),
      stats,
    });
    ctx.restore();

    // 4. Near legs (overlapping torso socket cleanly — zero gaps!)
    drawCatLeg(rHindLeg, hLegSz, -34, bodyY + 14, hNearSwing, liftBend(ph), false);
    drawCatLeg(rFrontLeg, fLegSz, 34, bodyY + 14, fNearSwing, -liftBend(ph + Math.PI) * 0.85, false);

    // 5. Expressive side-profile head seated directly over teal collar (zero detached neck!)
    const headBob = isMove ? Math.sin(ph * 2 - 0.6) * 2.5 : Math.sin(t * 2.4) * 1.5;
    const hx = 48;
    const hy = bodyY - 12 + headBob;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(Math.sin(t * 2.1) * 0.04 + (animation === 'headTilt' ? 0.16 : 0));
    drawDeformedSpriteMesh(ctx, atlas, rHead, {
      cols: isCin ? 3 : 1,
      rows: isCin ? 3 : 1,
      width: headSz.w,
      height: headSz.h,
      pivotX: rHead.pivotX,
      pivotY: rHead.pivotY,
      deform: (u, v, rx, ry) => ({
        x: rx + (v < 0.35 ? Math.sin(t * 3.2 + u) * 1.1 : 0), // subtle ear perk micro-motion
        y: ry,
      }),
      stats,
    });
    // Subtle natural blink eyelid on side profile
    if (blink) {
      ctx.strokeStyle = '#0B2F3A';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(10, -28, 8.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.restore();

    catHeadLocal = { x: hx + 4, y: hy - 34 };
    catForeheadLocal = { x: hx + 2, y: hy - 56 };
    catBackLocal = { x: -4, y: bodyY - 26 };
    catNeckLocal = { x: 40, y: bodyY - 10 };
  } else {
    // =========================================================================
    // FULL MODULAR 3/4 FRONT SEATED CAT RIG (body + flowing tail + 6+ expression heads!)
    // =========================================================================
    drawGroundShadow(ctx, -4, 2, 56, 11, shadowOp);

    const rBody = rig.regions.cat_seated_body_34;
    const rTail = rig.regions.cat_tail_fluffy;
    const rHead = resolveCatExpressionRegion(rig, expression, false, blink);

    const bodySz = regionSize(rBody, 102);
    const tailSz = regionSize(rTail, 86);
    const headSz = regionSize(rHead, 98);

    // 1. Flowing mesh-deformed tail curving behind left haunch
    ctx.save();
    ctx.translate(-32, -26);
    ctx.rotate(-0.18 + Math.sin(tailWave) * 0.16);
    drawDeformedSpriteMesh(ctx, atlas, rTail, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 5 : 3,
      width: tailSz.w,
      height: tailSz.h,
      pivotX: 0.78,
      pivotY: 0.74,
      deform: makeFlowWaveDeformer(8.0, 3.0, tailWave, 0.78),
      stats,
    });
    ctx.restore();

    // 2. Seated pear-shaped body with breathing ribcage mesh & gold medallion
    ctx.save();
    ctx.translate(0, 0);
    drawDeformedSpriteMesh(ctx, atlas, rBody, {
      cols: isCin ? 4 : 2,
      rows: isCin ? 4 : 2,
      width: bodySz.w,
      height: bodySz.h,
      pivotX: rBody.pivotX,
      pivotY: rBody.pivotY,
      deform: (_u, v, rx, ry) => ({
        x: rx * (1 + breath * 1.4 * Math.sin(v * Math.PI)),
        y: ry * (1 + breath * 0.6),
      }),
      stats,
    });
    ctx.restore();

    // 3. Expressive 3/4 head seated right into the teal collar rim (gold medallion clearly visible!)
    const headTilt =
      animation === 'headTilt'
        ? Math.sin(t * 2.5) * 0.22 + 0.08
        : Math.sin(t * 2.0) * 0.045;
    const hx = 4;
    const hy = -89 - breath * 16;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headTilt);
    drawDeformedSpriteMesh(ctx, atlas, rHead, {
      cols: isCin ? 3 : 1,
      rows: isCin ? 3 : 1,
      width: headSz.w,
      height: headSz.h,
      pivotX: rHead.pivotX,
      pivotY: rHead.pivotY,
      deform: (u, v, rx, ry) => ({
        x: rx + (v < 0.30 ? Math.sin(t * 3.0 + u * 2) * 1.2 : 0),
        y: ry,
      }),
      stats,
    });
    ctx.restore();

    catHeadLocal = { x: hx, y: hy - 34 };
    catForeheadLocal = { x: hx + 2, y: hy - 58 };
    catBackLocal = { x: -16, y: -56 };
    catNeckLocal = { x: hx, y: -84 };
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
      catNeck: toWorld(catNeckLocal.x, catNeckLocal.y),
      floorContact: { x, y: groundY },
    },
    meshStats: stats,
  };
}

/**
 * Draw VETNOT_OWNER_FEMALE_01 using the V3.6.3 Hybrid Sprite Rig + 2D Mesh Deformation Engine
 * with integrated §9 Full-Body Contact Constraint Solver (sub-5px accuracy!).
 */
export function drawHybridOwnerV363(
  ctx: CanvasRenderingContext2D,
  params: DrawHybridOwnerParams
): HybridRenderResult {
  const {
    x: nominalX,
    groundY,
    scale = 1,
    view = 'frontThreeQuarter',
    animation = 'idle',
    expression = 'happy',
    t = 0,
    quality = 'cinematic',
    lighting,
    handTargetWorld,
    allowRootStep = true,
    armMode = 'auto',
  } = params;

  const stats = createEmptyMeshDiagnostics();

  // Honest §3 & §7 Multi-View check: NEVER fake rearThreeQuarter or back views!
  if (view === 'rearThreeQuarter' || view === 'back') {
    const viewStatus: AssetReadinessStatus = 'NOT_READY';
    drawNotReadyPlaceholder(
      ctx,
      nominalX,
      groundY,
      scale,
      view === 'back' ? 'Arka Görünüm' : '3/4 Arka Görünüm',
      'v363-missing-assets.json'
    );
    return {
      characterId: 'VETNOT_OWNER_FEMALE_01',
      view,
      viewStatus,
      anchors: { floorContact: { x: nominalX, y: groundY } },
      meshStats: stats,
    };
  }

  const bundle = spriteAssetManager.getBundle('VETNOT_OWNER_FEMALE_01');
  if (!bundle) {
    drawNotReadyPlaceholder(ctx, nominalX, groundY, scale, 'VETNOT_OWNER_FEMALE_01', 'Atlas yüklenmedi');
    return {
      characterId: 'VETNOT_OWNER_FEMALE_01',
      view,
      viewStatus: 'NOT_READY',
      anchors: { floorContact: { x: nominalX, y: groundY } },
      meshStats: stats,
    };
  }

  const { rig, atlas } = bundle;
  const facing: 1 | -1 = view === 'sideLeft' ? -1 : 1;
  const isSide = view === 'sideRight' || view === 'sideLeft';
  const isCin = quality === 'cinematic';
  const shadowOp = lighting?.shadowOpacity ?? 0.23;
  const blink = isPeriodicBlink(t, 3.8, 0.4);
  const breath = Math.sin(t * 2.4) * 0.018;

  // Use dedicated deformable straight-front turnaround when viewing idle front
  if (view === 'front' && !handTargetWorld && animation !== 'walk' && animation !== 'bendDown' && animation !== 'petCat') {
    const r = rig.regions.owner_turn_front;
    const sz = regionSize(r, 344);
    const sway = Math.sin(t * 1.9) * 3.0;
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
        const upW = Math.max(0, 1 - v);
        const chestBand = Math.exp(-Math.pow((v - 0.42) / 0.14, 2));
        return {
          x: rx * (1 + breath * 1.2 * chestBand) + sway * upW * upW,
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
        ownerHandLeft: { x: nominalX - 68 * scale, y: groundY - 122 * scale },
        floorContact: { x: nominalX, y: groundY },
      },
      meshStats: stats,
    };
  }

  // Decide arm sprite & natural anatomical reach length (NEVER stretched!)
  const usePetArm =
    armMode === 'petting' ||
    (armMode === 'auto' && (animation === 'petCat' || animation === 'bendDown'));
  const rArmNear = usePetArm ? rig.regions.owner_arm_petting : rig.regions.owner_arm_straight;
  const rArmFar = rig.regions.owner_arm_straight;
  const nearArmSz = regionSize(rArmNear, usePetArm ? 108 : 120);
  const farArmSz = regionSize(rArmFar, 118);

  // Exact local vector from pivot -> visible fingertips in each arm sprite
  const nearTipRest: Vec2D = usePetArm
    ? {
        x: (0.86 - rArmNear.pivotX) * nearArmSz.w,
        y: (0.84 - rArmNear.pivotY) * nearArmSz.h,
      }
    : {
        x: (0.48 - rArmNear.pivotX) * nearArmSz.w,
        y: (0.93 - rArmNear.pivotY) * nearArmSz.h,
      };
  const naturalArmReach = Math.hypot(nearTipRest.x, nearTipRest.y);
  const nearTipRestAngle = Math.atan2(nearTipRest.y, nearTipRest.x);

  // Determine posture parameters (with optional §9 Full-Body Contact Constraint Solver!)
  const isWalk = animation === 'walk';
  const isBend = animation === 'bendDown' || animation === 'petCat';
  const walkPh = t * 5.6;
  const walkBounce = isWalk ? Math.abs(Math.sin(walkPh)) * 6.5 : 0;

  let drawX = nominalX;
  let pelvisDrop = isBend ? 28 + Math.sin(t * 2.2) * 3 : 0;
  let torsoLean = isBend ? 0.44 + Math.sin(t * 2.2) * 0.04 : isWalk ? 0.06 : Math.sin(t * 1.8) * 0.018;
  let shShiftX = 0;
  let shShiftY = 0;
  let contactReport: HybridRenderResult['contactSolve'];

  const pelvisBaseY = -156;
  const spineToShoulder = 88;
  const shBaseOffsetX = isSide ? -2 : 24;

  if (handTargetWorld) {
    const solved = solveFullBodyContactConstraint({
      nominalRootX: nominalX,
      groundY,
      scale,
      facing,
      targetWorld: handTargetWorld,
      pelvisY: pelvisBaseY,
      spineToShoulderLen: spineToShoulder,
      shoulderLocalX: shBaseOffsetX,
      armReachMax: naturalArmReach,
      allowRootStep,
      maxLeanRad: 0.72,
      maxPelvisDrop: 58,
      preferredReachRatio: 0.90,
    });
    drawX = solved.rootX;
    pelvisDrop = solved.pelvisDropY;
    torsoLean = solved.torsoLeanRad;
    shShiftX = solved.shoulderShiftX;
    shShiftY = solved.shoulderShiftY;
    contactReport = solved.report;
  }

  const toWorld = (lx: number, ly: number): Vec2D => ({
    x: Number((drawX + lx * scale * facing).toFixed(2)),
    y: Number((groundY + ly * scale).toFixed(2)),
  });

  const pelvisPos: Vec2D = { x: 0, y: pelvisBaseY + pelvisDrop - walkBounce };
  const shoulderNearPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * spineToShoulder + shBaseOffsetX + shShiftX,
    y: pelvisPos.y - Math.cos(torsoLean) * spineToShoulder + shShiftY,
  };
  const shoulderFarPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * spineToShoulder + (isSide ? 4 : -26),
    y: pelvisPos.y - Math.cos(torsoLean) * spineToShoulder + 2,
  };
  const neckPos: Vec2D = {
    x: pelvisPos.x + Math.sin(torsoLean) * (spineToShoulder + 12) + (isSide ? 2 : 0),
    y: pelvisPos.y - Math.cos(torsoLean) * (spineToShoulder + 12),
  };

  ctx.save();
  ctx.translate(drawX, groundY);
  ctx.scale(scale * facing, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = isCin ? 'high' : 'medium';

  if (lighting?.exposure && lighting.exposure !== 1) {
    ctx.filter = `brightness(${lighting.exposure.toFixed(2)})`;
  }

  // Ground shadow anchored to feet
  drawGroundShadow(ctx, isSide ? 4 : 0, 2, isSide ? 48 : 58, 11, shadowOp * (1 - walkBounce * 0.02));

  // =========================================================================
  // 1. FAR ARM (depth-occluded behind torso)
  // =========================================================================
  const farSwing = isWalk
    ? Math.sin(walkPh + Math.PI) * 0.42
    : isBend
      ? -0.22
      : -0.14 + Math.sin(t * 2.0) * 0.04;
  ctx.save();
  ctx.translate(shoulderFarPos.x, shoulderFarPos.y);
  ctx.rotate(farSwing);
  ctx.filter = `brightness(${((lighting?.exposure ?? 1) * 0.86).toFixed(2)})`;
  drawDeformedSpriteMesh(ctx, atlas, rArmFar, {
    cols: isCin ? 2 : 1,
    rows: isCin ? 5 : 3,
    width: farArmSz.w,
    height: farArmSz.h,
    pivotX: rArmFar.pivotX,
    pivotY: rArmFar.pivotY,
    deform: makeJointBendDeformer(0.50, isWalk ? -0.18 : -0.10, farArmSz.h, rArmFar.pivotY),
    stats,
  });
  ctx.restore();

  // =========================================================================
  // 2. LEGS (with organic hip & knee mesh bend when walking or crouching/bending!)
  // =========================================================================
  const squatKneeBend = Math.min(0.68, pelvisDrop * 0.014);
  if (isSide || isWalk || isBend) {
    const rLeg = rig.regions.owner_leg_side;
    // Dynamically fit vertical span from dropped pelvis to floor so sneakers stay planted on groundY!
    const groundedSpanH = isWalk
      ? 166
      : Math.max(114, Math.min(166, (-pelvisPos.y) / Math.max(0.76, 1 - rLeg.pivotY)));
    const legSz = { w: regionSize(rLeg, 166).w, h: groundedSpanH };

    const drawSideLeg = (hipDx: number, swing: number, kneeBend: number, isFar: boolean) => {
      ctx.save();
      ctx.translate(pelvisPos.x + hipDx, pelvisPos.y + 4);
      // Slight counter-rotation so feet stay planted smoothly on groundY during squat!
      ctx.rotate(swing - squatKneeBend * 0.36);
      if (isFar) {
        ctx.filter = `brightness(${((lighting?.exposure ?? 1) * 0.85).toFixed(2)})`;
      }
      drawDeformedSpriteMesh(ctx, atlas, rLeg, {
        cols: isCin ? 3 : 2,
        rows: isCin ? 6 : 3,
        width: legSz.w,
        height: legSz.h,
        pivotX: rLeg.pivotX,
        pivotY: rLeg.pivotY,
        deform: makeJointBendDeformer(0.47, kneeBend + squatKneeBend * 0.72, legSz.h, rLeg.pivotY, {
          blendHalf: 0.22,
          bulgeAtJoint: 0.08,
        }),
        stats,
      });
      ctx.restore();
    };

    const farLegSwing = isWalk ? Math.sin(walkPh) * 0.38 : -0.06;
    const nearLegSwing = isWalk ? Math.sin(walkPh + Math.PI) * 0.38 : 0.06;
    const farKnee = isWalk ? Math.max(0, Math.cos(walkPh)) * 0.42 : 0.04;
    const nearKnee = isWalk ? Math.max(0, Math.cos(walkPh + Math.PI)) * 0.42 : 0.04;

    drawSideLeg(isSide ? 4 : -10, farLegSwing, farKnee, true);
    drawSideLeg(isSide ? -2 : 8, nearLegSwing, nearKnee, false);
  } else {
    // 3/4 standing legs with subtle weight shift mesh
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
        x: rx + Math.sin(t * 1.8) * 2.0 * (1 - v),
        y: ry,
      }),
      stats,
    });
    ctx.restore();
  }

  // =========================================================================
  // 3. TORSO (multi-segment waist bend + ribcage breathing mesh!)
  // =========================================================================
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

  // =========================================================================
  // 4. HEAD (high-fidelity expression sprite + overlapping neck collar + hair flow!)
  // =========================================================================
  const rHead = resolveOwnerExpressionRegion(rig, expression, isSide, blink);
  const headSz = regionSize(rHead, 114);
  // Natural head counter-pitch so she looks warmly at the cat when bending down!
  const headRot = handTargetWorld
    ? Math.max(-0.28, Math.min(0.42, Math.atan2(
        (handTargetWorld.y - groundY) / scale - (neckPos.y - 36),
        ((handTargetWorld.x - drawX) / scale) * facing - neckPos.x
      ) * 0.32))
    : torsoLean * 0.25 + Math.sin(t * 2.1) * 0.035;

  ctx.save();
  ctx.translate(neckPos.x, neckPos.y + 10);
  ctx.rotate(headRot);
  drawDeformedSpriteMesh(ctx, atlas, rHead, {
    cols: isCin ? 4 : 2,
    rows: isCin ? 4 : 2,
    width: headSz.w,
    height: headSz.h,
    pivotX: rHead.pivotX,
    pivotY: rHead.pivotY,
    deform: (u, v, rx, ry) => {
      // Subtle secondary hair bun/ponytail sway on back half of head (u < 0.42)
      const hairWeight = u < 0.44 ? (0.44 - u) / 0.44 : 0;
      const sway = Math.sin(t * 2.8 + v * 1.8) * 2.6 * hairWeight;
      return { x: rx + sway, y: ry + Math.cos(t * 2.8) * 1.0 * hairWeight };
    },
    stats,
  });
  // Soft eyelid arc during periodic blink on side profile
  if (isSide && blink) {
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(20, -48, 7.5, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  ctx.restore();

  // =========================================================================
  // 5. NEAR ARM (exact target alignment with organic elbow mesh bend — ZERO stretch!)
  // =========================================================================
  let armRot = 0;
  let elbowBend = 0;
  let handNearLocal: Vec2D;

  if (handTargetWorld) {
    const tgtL: Vec2D = {
      x: ((handTargetWorld.x - drawX) / scale) * facing,
      y: (handTargetWorld.y - groundY) / scale,
    };
    const dx = tgtL.x - shoulderNearPos.x;
    const dy = tgtL.y - shoulderNearPos.y;
    const dist = Math.hypot(dx, dy);
    const desiredAng = Math.atan2(dy, dx);
    armRot = desiredAng - nearTipRestAngle;

    // Gentle petting oscillation only when NOT frozen for static measurement (handled via small wave)
    const reachRatio = Math.min(1, dist / Math.max(1, naturalArmReach));
    // Bend elbow smoothly inward when target is slightly closer than full arm reach
    elbowBend = (1 - reachRatio) * (usePetArm ? -0.35 : -0.58);

    // Subtle uniform placement shift ONLY within true reach so fingertips kiss the exact target pixel
    const achievedDist = Math.min(dist, naturalArmReach);
    const tipOffset = achievedDist - naturalArmReach;
    const ux = dist > 1e-4 ? dx / dist : 1;
    const uy = dist > 1e-4 ? dy / dist : 0;

    ctx.save();
    ctx.translate(shoulderNearPos.x + ux * tipOffset * 0.12, shoulderNearPos.y + uy * tipOffset * 0.12);
    ctx.rotate(armRot);
    // Keep exact aspect & natural scale (no stretching!)
    const compress = Math.max(0.86, Math.min(1.0, achievedDist / Math.max(1, naturalArmReach)));
    drawDeformedSpriteMesh(ctx, atlas, rArmNear, {
      cols: isCin ? 3 : 2,
      rows: isCin ? 6 : 3,
      width: nearArmSz.w,
      height: nearArmSz.h,
      pivotX: rArmNear.pivotX,
      pivotY: rArmNear.pivotY,
      deform: (u, v, rx, ry) => {
        // Compute subtle natural elbow tuck without changing total bone length visually
        const midBell = Math.sin(v * Math.PI);
        const tuck = (1 - compress) * naturalArmReach * 0.55 * midBell;
        return {
          x: rx - tuck * (usePetArm ? 0.5 : 1.0) + Math.sin(v * Math.PI) * elbowBend * -6,
          y: ry * (0.12 + 0.88 * compress) + (u - 0.5) * elbowBend * 2,
        };
      },
      stats,
    });
    ctx.restore();

    handNearLocal = {
      x: shoulderNearPos.x + ux * achievedDist,
      y: shoulderNearPos.y + uy * achievedDist,
    };
  } else {
    armRot = isWalk
      ? Math.sin(walkPh) * 0.42
      : animation === 'explain'
        ? -0.78 + Math.sin(t * 2.5) * 0.08
        : animation === 'point'
          ? -1.15
          : isBend
            ? 0.08 + Math.sin(t * 2.6) * 0.06
            : -0.10 + Math.sin(t * 2.0) * 0.04;
    elbowBend = animation === 'explain' ? -0.32 : isWalk ? -0.16 : -0.06;

    ctx.save();
    ctx.translate(shoulderNearPos.x, shoulderNearPos.y);
    ctx.rotate(armRot);
    drawDeformedSpriteMesh(ctx, atlas, rArmNear, {
      cols: isCin ? 3 : 2,
      rows: isCin ? 6 : 3,
      width: nearArmSz.w,
      height: nearArmSz.h,
      pivotX: rArmNear.pivotX,
      pivotY: rArmNear.pivotY,
      deform: makeJointBendDeformer(0.48, elbowBend, nearArmSz.h, rArmNear.pivotY),
      stats,
    });
    ctx.restore();

    const ca = Math.cos(armRot);
    const sa = Math.sin(armRot);
    handNearLocal = {
      x: shoulderNearPos.x + nearTipRest.x * ca - nearTipRest.y * sa,
      y: shoulderNearPos.y + nearTipRest.x * sa + nearTipRest.y * ca,
    };
  }

  ctx.restore();

  return {
    characterId: 'VETNOT_OWNER_FEMALE_01',
    view,
    viewStatus: 'READY',
    anchors: {
      ownerHead: toWorld(neckPos.x, neckPos.y - 46),
      ownerShoulderNear: toWorld(shoulderNearPos.x, shoulderNearPos.y),
      ownerHandRight: toWorld(handNearLocal.x, handNearLocal.y),
      ownerHandLeft: toWorld(shoulderFarPos.x, shoulderFarPos.y + 92),
      floorContact: { x: drawX, y: groundY },
    },
    meshStats: stats,
    contactSolve: contactReport,
  };
}

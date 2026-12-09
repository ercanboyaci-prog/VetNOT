/**
 * Vet Not V3.6.3.1 — Independent Cat Facial Rig (§7)
 *
 * Uses the LOCKED earless/blank high-resolution tabby head sprite bases
 * (`cat_rig_head_34_blank`, `cat_rig_head_side_blank`) combined with independent:
 * - Left & right cupped ear sprites (`cat_rig_ear_left`, `cat_rig_ear_right`)
 * - Left & right 10-layer expressive yellow-green eyes with live gaze tracking,
 *   eyelid blink/droop/squint, and pupil dilation
 * - Animated curved whiskers (subtle twitch + curiosity forward / fear back pull)
 * - Pink nose sprite (`cat_rig_nose`)
 * - Articulated mouth (`cat_rig_mouth_happy` sprite + closed ω, surprised O, worried, grimace)
 *
 * Because all expressions share the EXACT same locked head base sprite,
 * head size, face ratios, and tabby M-stripes NEVER shift between expressions!
 */

import { drawPremiumEye } from '../renderers/eyeRenderer';
import {
  drawDeformedSpriteMesh,
  type AtlasImageSource,
} from './meshDeformationEngine';
import type { CharacterRigSpec, MeshDiagnostics } from './types';

export type CatFacialExpression =
  | 'happy'
  | 'curiosity'
  | 'surprise'
  | 'relaxed'
  | 'worried'
  | 'fear'
  | 'alert'
  | 'discomfort'
  | 'sleepy'
  | 'neutral';

export interface CatFacialParams {
  mode: 'threeQuarter' | 'side';
  expression: string;
  t?: number;
  lookX?: number;
  lookY?: number;
  /** Optional override for left ear rotation offset (rad, negative = outward/flat) */
  earLeftOffset?: number;
  /** Optional override for right ear rotation offset (rad, positive = outward/flat) */
  earRightOffset?: number;
  /** Force blink state [0 = open, 1 = closed] */
  blinkClosed?: boolean;
  /** Render quality */
  quality?: 'preview' | 'cinematic';
  stats?: MeshDiagnostics;
}

interface ResolvedCatFaceState {
  earLRot: number;
  earRRot: number;
  earLDropY: number;
  earRDropY: number;
  eyeOpen: number;
  upperDroop: number;
  upperTilt: number;
  lowerLift: number;
  pupilScale: number;
  closedMode: 'happyArch' | 'relaxedCurve' | 'tightSquint';
  browTilt: number;
  browLift: number;
  whiskerPull: number; // +forward, -back
  mouthMode: 'happyOpen' | 'smileW' | 'surprisedO' | 'worried' | 'fearOpen' | 'grimace';
}

export function resolveCatFacialState(expr: string): ResolvedCatFaceState {
  switch (expr) {
    case 'curious':
    case 'curiosity':
      return {
        earLRot: -0.06,
        earRRot: 0.16, // signature asymmetric curious ear perk!
        earLDropY: -1.5,
        earRDropY: 1.5,
        eyeOpen: 1.08,
        upperDroop: 0,
        upperTilt: -0.08,
        lowerLift: 0,
        pupilScale: 1.15,
        closedMode: 'relaxedCurve',
        browTilt: -0.18,
        browLift: 0.55,
        whiskerPull: 0.35, // whiskers perked forward!
        mouthMode: 'smileW',
      };
    case 'surprise':
    case 'surprised':
      return {
        earLRot: -0.02,
        earRRot: 0.02,
        earLDropY: -3.0,
        earRDropY: -3.0,
        eyeOpen: 1.15,
        upperDroop: 0,
        upperTilt: 0,
        lowerLift: 0,
        pupilScale: 0.72,
        closedMode: 'relaxedCurve',
        browTilt: 0,
        browLift: 0.9,
        whiskerPull: 0.45,
        mouthMode: 'surprisedO',
      };
    case 'relaxed':
      return {
        earLRot: -0.18,
        earRRot: 0.18,
        earLDropY: 1.5,
        earRDropY: 1.5,
        eyeOpen: 0.0,
        upperDroop: 0,
        upperTilt: 0,
        lowerLift: 0,
        pupilScale: 0.9,
        closedMode: 'happyArch',
        browTilt: 0,
        browLift: 0.1,
        whiskerPull: 0.0,
        mouthMode: 'smileW',
      };
    case 'sleepy':
      return {
        earLRot: -0.24,
        earRRot: 0.24,
        earLDropY: 2.5,
        earRDropY: 2.5,
        eyeOpen: 0.30,
        upperDroop: 0.65,
        upperTilt: 0,
        lowerLift: 0.18,
        pupilScale: 0.85,
        closedMode: 'relaxedCurve',
        browTilt: 0,
        browLift: -0.2,
        whiskerPull: -0.1,
        mouthMode: 'smileW',
      };
    case 'worried':
      return {
        earLRot: -0.34,
        earRRot: 0.34,
        earLDropY: 4.0,
        earRDropY: 4.0,
        eyeOpen: 0.96,
        upperDroop: 0.12,
        upperTilt: -0.35,
        lowerLift: 0.1,
        pupilScale: 1.22,
        closedMode: 'relaxedCurve',
        browTilt: -0.58,
        browLift: 0.35,
        whiskerPull: -0.32,
        mouthMode: 'worried',
      };
    case 'fear':
    case 'scared':
      return {
        earLRot: -0.62, // flattened airplane ears!
        earRRot: 0.62,
        earLDropY: 8.5,
        earRDropY: 8.5,
        eyeOpen: 1.12,
        upperDroop: 0,
        upperTilt: -0.22,
        lowerLift: 0.08,
        pupilScale: 1.38, // dilated feline fear pupils!
        closedMode: 'tightSquint',
        browTilt: -0.65,
        browLift: 0.6,
        whiskerPull: -0.65, // pulled tightly back against cheeks
        mouthMode: 'fearOpen',
      };
    case 'alert':
    case 'focused':
      return {
        earLRot: 0.06,
        earRRot: -0.06,
        earLDropY: -2.5,
        earRDropY: -2.5,
        eyeOpen: 0.88,
        upperDroop: 0.18,
        upperTilt: 0.32,
        lowerLift: 0.15,
        pupilScale: 0.78,
        closedMode: 'relaxedCurve',
        browTilt: 0.55,
        browLift: -0.25,
        whiskerPull: 0.25,
        mouthMode: 'smileW',
      };
    case 'discomfort':
    case 'pain':
      // Authentic Feline Grimace Scale (FGS): ears rotated outward/flattened, orbital tightening (squint), straight tense whiskers!
      return {
        earLRot: -0.48,
        earRRot: 0.48,
        earLDropY: 6.5,
        earRDropY: 6.5,
        eyeOpen: 0.34,
        upperDroop: 0.55,
        upperTilt: 0.18,
        lowerLift: 0.42,
        pupilScale: 1.05,
        closedMode: 'tightSquint',
        browTilt: 0.42,
        browLift: -0.3,
        whiskerPull: 0.52, // FGS straight forward tense muzzle whiskers
        mouthMode: 'grimace',
      };
    case 'happy':
    default:
      return {
        earLRot: -0.06,
        earRRot: 0.06,
        earLDropY: 0,
        earRDropY: 0,
        eyeOpen: 1.0,
        upperDroop: 0,
        upperTilt: 0,
        lowerLift: 0.06,
        pupilScale: 1.0,
        closedMode: 'happyArch',
        browTilt: 0,
        browLift: 0.2,
        whiskerPull: 0.12,
        mouthMode: 'happyOpen',
      };
  }
}

/**
 * Draw the independent modular cat head rig in local head coordinates (origin = neck socket).
 * Guaranteed identical outer head dimensions across ALL expressions!
 */
export function drawIndependentCatHead(
  ctx: CanvasRenderingContext2D,
  rig: CharacterRigSpec,
  atlas: AtlasImageSource,
  params: CatFacialParams
): void {
  const {
    mode,
    expression,
    t = 0,
    lookX = 0,
    lookY = 0,
    earLeftOffset = 0,
    earRightOffset = 0,
    blinkClosed = false,
    quality = 'cinematic',
    stats,
  } = params;

  const st = resolveCatFacialState(expression);
  const isCin = quality === 'cinematic';
  const earTwitchL = Math.sin(t * 2.9) * 0.035 + (Math.sin(t * 7.3) > 0.96 ? -0.14 : 0);
  const earTwitchR = Math.sin(t * 2.6 + 1.1) * 0.035;
  const eyeOpen = blinkClosed ? 0 : st.eyeOpen;

  const rEarL = rig.regions.cat_rig_ear_left;
  const rEarR = rig.regions.cat_rig_ear_right;
  const earH = 44;
  const earW = (rEarL.w / Math.max(1, rEarL.h)) * earH;

  if (mode === 'side') {
    const rBase = rig.regions.cat_rig_head_side_blank;
    const baseH = 74;
    const baseW = (rBase.w / Math.max(1, rBase.h)) * baseH;

    // 1. Far ear (seated snugly on rounded skull crown!)
    ctx.save();
    ctx.translate(6, -39 + st.earRDropY * 0.6);
    ctx.rotate(0.18 + st.earRRot * 0.45 + earRightOffset + earTwitchR);
    ctx.filter = 'brightness(0.90)';
    ctx.drawImage(atlas, rEarR.x, rEarR.y, rEarR.w, rEarR.h, -earW * 0.48, -earH * 0.80, earW * 0.90, earH * 0.90);
    ctx.restore();

    // 2. Locked collarless, earless side head base with subtle cheek breathing mesh
    drawDeformedSpriteMesh(ctx, atlas, rBase, {
      cols: isCin ? 3 : 1,
      rows: isCin ? 3 : 1,
      width: baseW,
      height: baseH,
      pivotX: rBase.pivotX,
      pivotY: rBase.pivotY,
      deform: (_u, v, rx, ry) => ({
        x: rx,
        y: ry * (1 + Math.sin(t * 2.5) * 0.012 * (1 - v)),
      }),
      stats,
    });

    // 3. Independent near ear (hugging curved crown tightly!)
    ctx.save();
    ctx.translate(-10, -37 + st.earLDropY * 0.7);
    ctx.rotate(-0.18 + st.earLRot * 0.55 + earLeftOffset + earTwitchL);
    ctx.drawImage(atlas, rEarL.x, rEarL.y, rEarL.w, rEarL.h, -earW * 0.52, -earH * 0.78, earW * 1.02, earH * 1.02);
    ctx.restore();

    // 4. Independent 10-layer yellow-green side eye (with live gaze & blink!)
    drawPremiumEye(ctx, {
      cx: 15,
      cy: -27,
      rx: 10.6,
      ry: 12.6,
      irisColor: '#B5DF4F',
      irisInnerColor: '#E4F7A0',
      species: 'feline',
      openAmount: eyeOpen,
      upperLidDroop: st.upperDroop,
      upperLidTilt: st.upperTilt,
      lowerLidLift: st.lowerLift,
      closedMode: st.closedMode,
      pupilScale: st.pupilScale * 1.12,
      lookX: Math.max(-0.2, Math.min(0.45, 0.25 + lookX * 0.3)),
      lookY: Math.max(-0.35, Math.min(0.35, lookY * 0.3)),
      quality: isCin ? 'cinematic' : 'preview',
    });

    // Subtle expressive dark tabby brow arc
    if (Math.abs(st.browTilt) > 0.05 || Math.abs(st.browLift) > 0.15) {
      ctx.save();
      ctx.strokeStyle = '#323B48';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      const by = -42 - st.browLift * 2.8;
      ctx.beginPath();
      ctx.moveTo(6, by - st.browTilt * 3.5);
      ctx.quadraticCurveTo(15, by - 2.6, 24, by + st.browTilt * 3.5);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Animated side whiskers
    ctx.save();
    ctx.strokeStyle = 'rgba(11, 47, 58, 0.72)';
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    const wTwitch = Math.sin(t * 4.4) * 1.4;
    for (const [wy, ang] of [
      [-15, -0.14],
      [-12, 0.02],
      [-9, 0.16],
    ]) {
      ctx.beginPath();
      ctx.moveTo(27, wy);
      ctx.quadraticCurveTo(40, wy + ang * 16 + wTwitch * 0.4, 52 + st.whiskerPull * 5, wy + ang * 34 + wTwitch);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // =========================================================================
  // 3/4 FRONT INDEPENDENT MODULAR CAT FACIAL RIG
  // =========================================================================
  const rBase = rig.regions.cat_rig_head_34_blank;
  const baseH = 76;
  const baseW = (rBase.w / Math.max(1, rBase.h)) * baseH;

  // 1. Independent LEFT & RIGHT cupped ears (seated snugly behind skull crown — ZERO gap!)
  ctx.save();
  ctx.translate(-22, -35 + st.earLDropY);
  ctx.rotate(-0.14 + st.earLRot + earLeftOffset + earTwitchL);
  ctx.drawImage(atlas, rEarL.x, rEarL.y, rEarL.w, rEarL.h, -earW * 0.54, -earH * 0.78, earW * 1.04, earH * 1.04);
  ctx.restore();

  ctx.save();
  ctx.translate(22, -36 + st.earRDropY);
  ctx.rotate(0.12 + st.earRRot + earRightOffset + earTwitchR);
  ctx.drawImage(atlas, rEarR.x, rEarR.y, rEarR.w, rEarR.h, -earW * 0.46, -earH * 0.78, earW * 0.98, earH * 0.98);
  ctx.restore();

  // 2. Locked 3/4 blank tabby head base (IDENTICAL size & stripes across all expressions!)
  drawDeformedSpriteMesh(ctx, atlas, rBase, {
    cols: isCin ? 3 : 1,
    rows: isCin ? 3 : 1,
    width: baseW,
    height: baseH,
    pivotX: rBase.pivotX,
    pivotY: rBase.pivotY,
    deform: (_u, v, rx, ry) => ({
      x: rx * (1 + Math.sin(t * 2.5) * 0.01),
      y: ry * (1 + Math.sin(t * 2.5) * 0.01 * (1 - v)),
    }),
    stats,
  });

  // 3. Independent LEFT & RIGHT 10-layer yellow-green eyes with live gaze tracking!
  const lx = -11.5;
  const rx = 18.2;
  const ey = -28;
  drawPremiumEye(ctx, {
    cx: lx,
    cy: ey,
    rx: 11.0,
    ry: 12.6,
    irisColor: '#B5DF4F',
    irisInnerColor: '#E4F7A0',
    species: 'feline',
    openAmount: eyeOpen,
    upperLidDroop: st.upperDroop,
    upperLidTilt: st.upperTilt,
    lowerLidLift: st.lowerLift,
    closedMode: st.closedMode,
    pupilScale: st.pupilScale * 1.12,
    lookX: Math.max(-0.45, Math.min(0.45, 0.10 + lookX * 0.38)),
    lookY: Math.max(-0.38, Math.min(0.38, lookY * 0.35)),
    quality: isCin ? 'cinematic' : 'preview',
  });
  drawPremiumEye(ctx, {
    cx: rx,
    cy: ey,
    rx: 9.8,
    ry: 12.1,
    irisColor: '#B5DF4F',
    irisInnerColor: '#E4F7A0',
    species: 'feline',
    openAmount: eyeOpen,
    upperLidDroop: st.upperDroop,
    upperLidTilt: st.upperTilt,
    lowerLidLift: st.lowerLift,
    closedMode: st.closedMode,
    pupilScale: st.pupilScale * 1.12,
    lookX: Math.max(-0.45, Math.min(0.45, 0.10 + lookX * 0.38)),
    lookY: Math.max(-0.38, Math.min(0.38, lookY * 0.35)),
    quality: isCin ? 'cinematic' : 'preview',
  });

  // 4. Expressive dark brow arcs
  ctx.save();
  ctx.strokeStyle = '#323B48';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const by = ey - 14.5 - st.browLift * 2.8;
  const bt = st.browTilt * 5.2;
  ctx.beginPath();
  ctx.moveTo(lx - 7.5, by - bt);
  ctx.quadraticCurveTo(lx, by - 2.6, lx + 7.2, by + bt);
  ctx.moveTo(rx - 6.8, by + bt);
  ctx.quadraticCurveTo(rx, by - 2.6, rx + 7.0, by - bt);
  ctx.stroke();
  ctx.restore();

  // 5. Independent mouth layer (uses studio sprite for happyOpen, crisp ink curves for other modes!)
  const mx = 5.5;
  const my = -13.5;
  if (st.mouthMode === 'happyOpen' && rig.regions.cat_rig_mouth_happy) {
    const rm = rig.regions.cat_rig_mouth_happy;
    const mh = 20;
    const mw = (rm.w / Math.max(1, rm.h)) * mh;
    ctx.drawImage(atlas, rm.x, rm.y, rm.w, rm.h, mx - mw * 0.5, my - 2, mw, mh);
  } else if (st.mouthMode === 'surprisedO') {
    ctx.save();
    ctx.fillStyle = '#5E1A22';
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(mx, my + 7.5, 6.2, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F27D8F';
    ctx.beginPath();
    ctx.ellipse(mx, my + 11.2, 4.0, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (st.mouthMode === 'fearOpen') {
    ctx.save();
    ctx.fillStyle = '#5E1A22';
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mx - 11, my + 12);
    ctx.quadraticCurveTo(mx, my + 1, mx + 11, my + 12);
    ctx.quadraticCurveTo(mx, my + 16, mx - 11, my + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F27D8F';
    ctx.beginPath();
    ctx.ellipse(mx, my + 11.5, 6.2, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (st.mouthMode === 'worried' || st.mouthMode === 'grimace') {
    ctx.save();
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx, my - 2);
    ctx.lineTo(mx, my + 4.5);
    ctx.moveTo(mx - 10, my + 8.5);
    ctx.quadraticCurveTo(mx, my + (st.mouthMode === 'grimace' ? 4.2 : 1.5), mx + 10, my + 8.5);
    ctx.stroke();
    ctx.restore();
  } else {
    // Classic warm feline ω smile
    ctx.save();
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx, my - 2.5);
    ctx.lineTo(mx, my + 2.5);
    ctx.moveTo(mx - 11.5, my + 1.5);
    ctx.quadraticCurveTo(mx - 5.5, my + 8.0, mx, my + 2.5);
    ctx.quadraticCurveTo(mx + 5.5, my + 8.0, mx + 11.5, my + 1.5);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Independent pink triangle nose sprite
  if (rig.regions.cat_rig_nose) {
    const rn = rig.regions.cat_rig_nose;
    const nh = 10.5;
    const nw = (rn.w / Math.max(1, rn.h)) * nh;
    ctx.drawImage(atlas, rn.x, rn.y, rn.w, rn.h, mx - nw * 0.5, my - 9.5, nw, nh);
  }

  // 7. Animated twin curved whiskers (respond to emotion + subtle live twitch!)
  ctx.save();
  ctx.strokeStyle = 'rgba(11, 47, 58, 0.68)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  const tw = Math.sin(t * 4.2) * 1.2;
  for (const dir of [-1, 1]) {
    const baseX = dir < 0 ? -18 : 26;
    for (const [dy, tilt] of [
      [-2.5, -0.14],
      [1.2, 0.02],
      [5.0, 0.16],
    ]) {
      const sy = my + dy;
      const pullY = -st.whiskerPull * 3.5;
      ctx.beginPath();
      ctx.moveTo(baseX, sy);
      ctx.quadraticCurveTo(
        baseX + dir * 13,
        sy + tilt * 14 + pullY * 0.4,
        baseX + dir * (24 + st.whiskerPull * 4),
        sy + tilt * 28 + pullY + tw
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

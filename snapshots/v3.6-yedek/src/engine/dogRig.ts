import { VET_NOT_PALETTE as P } from './brandPalette';
import { deterministicBlink } from './motionEngine';
import type { FacialExpression } from './types';
import { applyCentralStroke, renderContactShadow, withSafeContext } from './visualStyleEngine';

/**
 * Vet Not v3.6 — Articulated 2D Dog Character Rig (Golden Retriever / Warm Companion Style)
 *
 * Follows the official Vet Not flat-vector cartoon standard:
 * - Consistent #0B2F3A central strokes
 * - Warm biscuit/golden coat harmonized with Vet Not Cream, Teal, Mint & Gold palette
 * - Independent articulated parts: tail, hind/front 2-segment legs, torso, collar+tag,
 *   neck/head, floppy ears, muzzle, sniffing nose, mouth, blinking eyes, pupils, eyebrows.
 */

export type DogAnimationName =
  | 'walkApproach'
  | 'chinRest'
  | 'headTilt'
  | 'sniffDeep'
  | 'alertSit'
  | 'watchTrack'
  | 'happyWag'
  | 'sitCalm';

export interface DogMotionPose {
  animation: DogAnimationName;
  expression: FacialExpression;
  /** True when the dog is seated (folded hind legs, angled upright torso). */
  sitting: boolean;
  /** Vertical body bounce / breathing offset (local px, + is down). */
  bodyOffsetY: number;
  /** Subtle body lean angle (radians, + tilts head down when facing right). */
  bodyPitch: number;
  /** Breathing scale modulation around 1.0. */
  breathScale: number;
  /** Head tilt roll (radians, visual 3/4 tilt). */
  headTilt: number;
  /** Head forward extension (local px). */
  headExtendX: number;
  /** Head vertical lift (local px, negative = up). */
  headLiftY: number;
  /** Ear perk angle offset (radians, negative lifts ears outward/up). */
  earPerk: number;
  /** Tail wag angle (radians). */
  tailAngle: number;
  /** Nose sniff dilation/twitch phase (0..1). */
  sniffPulse: number;
  /** 0 = closed, 1 = open. */
  blinkOpen: number;
  /** Normalized pupil offset (-1..1). */
  lookX: number;
  lookY: number;
  /** Front-near leg rotation (radians, negative = forward/up). */
  frontNearHip: number;
  frontNearKnee: number;
  /** Front-far leg rotation. */
  frontFarHip: number;
  frontFarKnee: number;
  /** Hind-near leg rotation (used when standing/walking). */
  hindNearHip: number;
  hindNearKnee: number;
  /** Hind-far leg rotation. */
  hindFarHip: number;
  hindFarKnee: number;
  /** Optional gentle pant tongue visibility (0..1). */
  tongueOut: number;
  /** Optional service/training vest for diabetic-alert & research scenes. */
  serviceVest?: boolean;
}

const DOG_COAT = {
  base: '#E8A857', // Warm golden biscuit
  shade: '#CF8A35', // Soft lower-body/far-limb shading
  ear: '#C47B2B', // Slightly deeper golden-amber floppy ears
  cream: '#FAE5BE', // Warm chest ruff, belly, muzzle highlight & tail tip
  highlight: 'rgba(255, 248, 230, 0.42)', // Top-left directional highlight
  nose: '#1C2B33', // Deep ink-charcoal wet nose
  noseShine: 'rgba(255, 255, 255, 0.65)',
  tongue: '#F28482',
  collar: P.teal,
  tag: P.gold,
  vest: P.teal,
  vestTrim: P.mint,
} as const;

export function evaluateDogMotion(
  animation: DogAnimationName,
  t: number,
  expression: FacialExpression = 'curiosity',
  options?: { lookX?: number; lookY?: number; serviceVest?: boolean }
): DogMotionPose {
  const breath = Math.sin(t * 2.5);
  const blinkOpen = deterministicBlink(t, 3.4, 0.5);
  const lookX = options?.lookX ?? 0.2;
  const lookY = options?.lookY ?? 0;
  const serviceVest = options?.serviceVest ?? false;

  const base: DogMotionPose = {
    animation,
    expression,
    sitting: false,
    bodyOffsetY: breath * 1.4,
    bodyPitch: 0,
    breathScale: 1 + breath * 0.012,
    headTilt: 0,
    headExtendX: 0,
    headLiftY: 0,
    earPerk: 0,
    tailAngle: Math.sin(t * 4.2) * 0.22,
    sniffPulse: 0,
    blinkOpen,
    lookX,
    lookY,
    frontNearHip: 0,
    frontNearKnee: 0,
    frontFarHip: 0,
    frontFarKnee: 0,
    hindNearHip: 0,
    hindNearKnee: 0,
    hindFarHip: 0,
    hindFarKnee: 0,
    tongueOut: 0,
    serviceVest,
  };

  switch (animation) {
    case 'walkApproach': {
      const cycle = t * 6.8;
      const fn = Math.sin(cycle);
      const ff = Math.sin(cycle + Math.PI);
      const hn = Math.sin(cycle + Math.PI * 0.85);
      const hf = Math.sin(cycle - Math.PI * 0.15);
      return {
        ...base,
        bodyOffsetY: Math.abs(Math.cos(cycle)) * -5.5,
        bodyPitch: Math.sin(cycle * 2) * 0.025,
        headExtendX: 6 + Math.sin(cycle) * 2.2,
        headLiftY: -4 + Math.cos(cycle * 2) * 2.0,
        earPerk: -0.08 + Math.sin(cycle * 2) * 0.04,
        tailAngle: Math.sin(t * 7.5) * 0.34,
        sniffPulse: 0.35 + 0.35 * Math.sin(t * 9),
        frontNearHip: fn * 0.42,
        frontNearKnee: Math.max(0, -Math.cos(cycle)) * 0.46,
        frontFarHip: ff * 0.42,
        frontFarKnee: Math.max(0, -Math.cos(cycle + Math.PI)) * 0.46,
        hindNearHip: hn * 0.38,
        hindNearKnee: Math.max(0, Math.cos(cycle + Math.PI * 0.85)) * 0.36,
        hindFarHip: hf * 0.38,
        hindFarKnee: Math.max(0, Math.cos(cycle - Math.PI * 0.15)) * 0.36,
      };
    }

    case 'chinRest': {
      const sniff = 0.5 + 0.5 * Math.sin(t * 8.5);
      return {
        ...base,
        sitting: true,
        bodyOffsetY: breath * 1.6,
        bodyPitch: -0.06,
        headExtendX: 16,
        headLiftY: -12 + Math.sin(t * 2.4) * 2.2,
        headTilt: Math.sin(t * 1.7) * 0.06,
        earPerk: -0.05,
        tailAngle: Math.sin(t * 5.0) * 0.28,
        sniffPulse: sniff,
        frontNearHip: -0.18,
        frontNearKnee: 0.14,
        frontFarHip: -0.1,
      };
    }

    case 'headTilt': {
      const tiltWave = Math.sin(t * 2.1);
      return {
        ...base,
        sitting: true,
        headTilt: 0.22 * Math.sin(Math.min(1, t * 0.8) * Math.PI * 0.5) + tiltWave * 0.09,
        headLiftY: -4,
        earPerk: -0.18 + Math.sin(t * 3.1) * 0.05,
        tailAngle: Math.sin(t * 4.8) * 0.25,
      };
    }

    case 'sniffDeep': {
      const sniffCycle = t * 9.5;
      const sniff = 0.5 + 0.5 * Math.sin(sniffCycle);
      return {
        ...base,
        sitting: false,
        bodyOffsetY: breath * 2.0 + 3,
        bodyPitch: 0.14,
        headExtendX: 20 + Math.sin(sniffCycle) * 2.5,
        headLiftY: -10 + Math.sin(sniffCycle * 0.5) * 4.5,
        headTilt: Math.sin(t * 2.2) * 0.04,
        earPerk: -0.22,
        tailAngle: 0.12 + Math.sin(t * 3.2) * 0.12,
        sniffPulse: sniff,
        frontNearHip: -0.12,
        frontFarHip: 0.08,
        hindNearHip: 0.08,
        hindFarHip: -0.06,
      };
    }

    case 'alertSit': {
      // Gentle paw-tap wave alerting the owner
      const tapWave = Math.max(0, Math.sin(t * 3.4));
      return {
        ...base,
        sitting: true,
        bodyOffsetY: breath * 1.1,
        headExtendX: 6,
        headLiftY: -8,
        earPerk: -0.26,
        tailAngle: Math.sin(t * 5.5) * 0.18,
        sniffPulse: 0.25 + 0.25 * Math.sin(t * 6),
        frontNearHip: -0.95 * tapWave - 0.12,
        frontNearKnee: 0.55 * tapWave,
        frontFarHip: 0.03,
      };
    }

    case 'watchTrack': {
      return {
        ...base,
        sitting: true,
        headTilt: Math.sin(t * 1.9) * 0.1,
        headLiftY: -6,
        earPerk: -0.24 + Math.sin(t * 4.2) * 0.04,
        tailAngle: Math.sin(t * 3.6) * 0.18,
      };
    }

    case 'happyWag': {
      return {
        ...base,
        sitting: true,
        bodyOffsetY: Math.sin(t * 4.5) * 2.2,
        headTilt: Math.sin(t * 2.6) * 0.08,
        headLiftY: -6,
        earPerk: -0.06,
        tailAngle: Math.sin(t * 11.5) * 0.52,
        tongueOut: 0.85,
      };
    }

    case 'sitCalm':
    default: {
      return {
        ...base,
        sitting: true,
        bodyOffsetY: breath * 1.2,
        headTilt: Math.sin(t * 1.2) * 0.03,
        headLiftY: -2,
        earPerk: -0.08,
        tailAngle: Math.sin(t * 3.0) * 0.14,
      };
    }
  }
}

function drawTwoSegmentLeg(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hipY: number,
  upperLen: number,
  lowerLen: number,
  thickness: number,
  hipAngle: number,
  kneeAngle: number,
  fill: string,
  pawFill: string,
  scale: number
) {
  withSafeContext(ctx, (c) => {
    c.translate(hipX, hipY);
    c.rotate(hipAngle);

    // Upper segment
    c.fillStyle = fill;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.roundRect(-thickness * 0.5, -thickness * 0.25, thickness, upperLen + thickness * 0.35, thickness * 0.45);
    c.fill();
    c.stroke();

    // Lower segment from knee
    c.translate(0, upperLen);
    c.rotate(kneeAngle);
    const lowW = thickness * 0.84;
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(-lowW * 0.5, -lowW * 0.25, lowW, lowerLen + lowW * 0.2, lowW * 0.42);
    c.fill();
    c.stroke();

    // Rounded paw extending slightly forward (+x)
    c.fillStyle = pawFill;
    c.beginPath();
    c.ellipse(lowW * 0.26, lowerLen, lowW * 0.68, lowW * 0.38, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Subtle toe line
    applyCentralStroke(c, { tier: 'facial', entityScale: scale });
    c.beginPath();
    c.moveTo(lowW * 0.48, lowerLen - 2);
    c.lineTo(lowW * 0.54, lowerLen + lowW * 0.26);
    c.stroke();
  });
}

/**
 * Draws the articulated Vet Not 2D companion dog anchored at (x, groundY) where paws touch groundY.
 * facing = 1 means facing right (+x), facing = -1 means facing left (-x).
 */
export function drawAnimatedVetNotDog(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  facing: 1 | -1,
  pose: DogMotionPose
): { noseWorld: { x: number; y: number }; headWorld: { x: number; y: number }; pawWorld: { x: number; y: number } } {
  // Approximate local anchor coords before transform so callers can attach scent particles / paw ripples
  const sitting = pose.sitting;
  const bodyY = (sitting ? -92 : -106) + pose.bodyOffsetY;
  const headLocalX = (sitting ? 28 : 66) + pose.headExtendX;
  const headLocalY = (sitting ? -168 : -156) + pose.bodyOffsetY + pose.headLiftY;
  const noseLocalX = headLocalX + 52;
  const noseLocalY = headLocalY + 6;
  const pawLocalX = sitting ? 38 + Math.max(0, -pose.frontNearHip) * 44 : 50;
  const pawLocalY = sitting ? -8 - Math.max(0, -pose.frontNearHip) * 52 : -4;

  withSafeContext(ctx, (c) => {
    // Contact shadow anchored firmly on groundY
    renderContactShadow(c, x, groundY + 2, (sitting ? 72 : 96) * scale, 14 * scale, 0.17);

    c.translate(x, groundY);
    c.scale(facing * scale, scale);

    // 1. Articulated Wagging Tail (behind torso)
    withSafeContext(c, (tc) => {
      const tailX = sitting ? -52 : -76;
      const tailY = (sitting ? -50 : -112) + pose.bodyOffsetY;
      tc.translate(tailX, tailY);
      tc.rotate(pose.tailAngle);

      tc.fillStyle = DOG_COAT.base;
      applyCentralStroke(tc, { tier: 'outer', entityScale: scale });
      tc.beginPath();
      tc.moveTo(0, 6);
      tc.bezierCurveTo(-34, 4, -56, -24, -46, -54);
      tc.quadraticCurveTo(-40, -68, -28, -58);
      tc.bezierCurveTo(-34, -30, -18, -10, 4, -6);
      tc.closePath();
      tc.fill();
      tc.stroke();

      // Cream feather highlight at tail tip
      tc.fillStyle = DOG_COAT.cream;
      tc.beginPath();
      tc.ellipse(-38, -52, 8, 12, -0.35, 0, Math.PI * 2);
      tc.fill();
    });

    if (sitting) {
      // 2a. Seated Far Front Leg
      drawTwoSegmentLeg(
        c,
        14,
        -76 + pose.bodyOffsetY,
        36,
        36,
        20,
        pose.frontFarHip,
        pose.frontFarKnee,
        DOG_COAT.shade,
        DOG_COAT.cream,
        scale
      );

      // 3a. Seated Upright Torso
      withSafeContext(c, (bc) => {
        bc.translate(-10, bodyY);
        bc.rotate(pose.bodyPitch);
        bc.scale(pose.breathScale, 2 - pose.breathScale);

        bc.fillStyle = DOG_COAT.base;
        applyCentralStroke(bc, { tier: 'outer', entityScale: scale });
        bc.beginPath();
        bc.moveTo(-48, 72);
        bc.bezierCurveTo(-60, 26, -34, -46, 12, -56);
        bc.bezierCurveTo(46, -62, 56, -20, 46, 26);
        bc.bezierCurveTo(38, 66, 8, 86, -28, 86);
        bc.quadraticCurveTo(-44, 86, -48, 72);
        bc.closePath();
        bc.fill();
        bc.stroke();

        // Warm cream chest ruff
        bc.fillStyle = DOG_COAT.cream;
        bc.beginPath();
        bc.ellipse(26, -12, 20, 34, 0.22, 0, Math.PI * 2);
        bc.fill();

        // Optional diabetic-alert / trained service dog vest
        if (pose.serviceVest) {
          bc.fillStyle = DOG_COAT.vest;
          applyCentralStroke(bc, { tier: 'inner', entityScale: scale });
          bc.beginPath();
          bc.moveTo(-36, 20);
          bc.quadraticCurveTo(-18, -32, 16, -34);
          bc.lineTo(30, 8);
          bc.quadraticCurveTo(2, 34, -36, 20);
          bc.closePath();
          bc.fill();
          bc.stroke();

          // Mint reflective stripe + small white medical cross badge
          bc.strokeStyle = DOG_COAT.vestTrim;
          bc.lineWidth = 4.5;
          bc.beginPath();
          bc.moveTo(-26, 10);
          bc.lineTo(18, -6);
          bc.stroke();

          bc.fillStyle = P.white;
          bc.beginPath();
          bc.arc(-2, -12, 10, 0, Math.PI * 2);
          bc.fill();
          bc.fillStyle = P.gold;
          bc.fillRect(-6, -14, 8, 4);
          bc.fillRect(-4, -16, 4, 8);
        }

        // Top-left soft directional highlight
        bc.fillStyle = DOG_COAT.highlight;
        bc.beginPath();
        bc.ellipse(-10, -24, 14, 28, 0.45, 0, Math.PI * 2);
        bc.fill();
      });

      // 4a. Seated Folded Hind Haunch + Paw firmly on floor
      withSafeContext(c, (hc) => {
        hc.fillStyle = DOG_COAT.base;
        applyCentralStroke(hc, { tier: 'outer', entityScale: scale });
        hc.beginPath();
        hc.ellipse(-34, -32 + pose.bodyOffsetY * 0.35, 32, 26, -0.18, 0, Math.PI * 2);
        hc.fill();
        hc.stroke();

        // Grounded hind paw
        hc.fillStyle = DOG_COAT.cream;
        hc.beginPath();
        hc.ellipse(-10, -7, 17, 9, 0, 0, Math.PI * 2);
        hc.fill();
        hc.stroke();
      });

      // 5a. Seated Near Front Leg (supports alert paw-tap lift!)
      drawTwoSegmentLeg(
        c,
        28,
        -76 + pose.bodyOffsetY,
        36,
        36,
        21,
        pose.frontNearHip,
        pose.frontNearKnee,
        DOG_COAT.base,
        DOG_COAT.cream,
        scale
      );
    } else {
      // 2b. Standing / Walking Far Legs
      drawTwoSegmentLeg(
        c,
        -52,
        -88 + pose.bodyOffsetY,
        42,
        42,
        22,
        pose.hindFarHip,
        pose.hindFarKnee,
        DOG_COAT.shade,
        DOG_COAT.cream,
        scale
      );
      drawTwoSegmentLeg(
        c,
        40,
        -86 + pose.bodyOffsetY,
        41,
        41,
        20,
        pose.frontFarHip,
        pose.frontFarKnee,
        DOG_COAT.shade,
        DOG_COAT.cream,
        scale
      );

      // 3b. Standing / Walking Horizontal Torso
      withSafeContext(c, (bc) => {
        bc.translate(0, bodyY);
        bc.rotate(pose.bodyPitch);
        bc.scale(pose.breathScale, 2 - pose.breathScale);

        bc.fillStyle = DOG_COAT.base;
        applyCentralStroke(bc, { tier: 'outer', entityScale: scale });
        bc.beginPath();
        bc.roundRect(-78, -36, 148, 72, 36);
        bc.fill();
        bc.stroke();

        // Warm cream belly & chest
        bc.fillStyle = DOG_COAT.cream;
        bc.beginPath();
        bc.ellipse(24, 18, 38, 16, -0.12, 0, Math.PI * 2);
        bc.fill();

        // Soft top-left highlight
        bc.fillStyle = DOG_COAT.highlight;
        bc.beginPath();
        bc.ellipse(-12, -21, 44, 9, 0, 0, Math.PI * 2);
        bc.fill();
      });

      // 4b. Near Legs
      drawTwoSegmentLeg(
        c,
        -44,
        -88 + pose.bodyOffsetY,
        42,
        42,
        23,
        pose.hindNearHip,
        pose.hindNearKnee,
        DOG_COAT.base,
        DOG_COAT.cream,
        scale
      );
      drawTwoSegmentLeg(
        c,
        48,
        -86 + pose.bodyOffsetY,
        41,
        41,
        21,
        pose.frontNearHip,
        pose.frontNearKnee,
        DOG_COAT.base,
        DOG_COAT.cream,
        scale
      );
    }

    // 6. Teal Vet Not Collar + Gold Tag
    withSafeContext(c, (cc) => {
      const colX = sitting ? 18 : 54;
      const colY = (sitting ? -128 : -124) + pose.bodyOffsetY;
      cc.translate(colX, colY);
      cc.rotate(sitting ? 0.18 : 0.42);
      cc.fillStyle = DOG_COAT.collar;
      applyCentralStroke(cc, { tier: 'inner', entityScale: scale });
      cc.beginPath();
      cc.roundRect(-24, -8, 48, 15, 7);
      cc.fill();
      cc.stroke();

      // Gold ID tag
      cc.fillStyle = DOG_COAT.tag;
      cc.beginPath();
      cc.arc(12, 13, 8.5, 0, Math.PI * 2);
      cc.fill();
      cc.stroke();
    });

    // 7. Articulated Head, Ears, Muzzle, Sniffing Nose & Facial Expressions
    withSafeContext(c, (hc) => {
      hc.translate(headLocalX, headLocalY);
      hc.rotate(pose.headTilt);

      // Far floppy ear (slightly behind skull)
      withSafeContext(hc, (ec) => {
        ec.translate(10, -28);
        ec.rotate(-0.18 + pose.earPerk * 0.7);
        ec.fillStyle = DOG_COAT.ear;
        applyCentralStroke(ec, { tier: 'outer', entityScale: scale });
        ec.beginPath();
        ec.ellipse(4, 18, 12, 22, -0.2, 0, Math.PI * 2);
        ec.fill();
        ec.stroke();
      });

      // Rounded golden skull
      hc.fillStyle = DOG_COAT.base;
      applyCentralStroke(hc, { tier: 'outer', entityScale: scale });
      hc.beginPath();
      hc.ellipse(0, 0, 38, 35, 0, 0, Math.PI * 2);
      hc.fill();
      hc.stroke();

      // Soft forehead highlight
      hc.fillStyle = DOG_COAT.highlight;
      hc.beginPath();
      hc.ellipse(-8, -18, 18, 8, -0.2, 0, Math.PI * 2);
      hc.fill();

      // Expressive snout / muzzle extending toward +x
      const sniffExpand = 1 + pose.sniffPulse * 0.06;
      hc.fillStyle = DOG_COAT.cream;
      applyCentralStroke(hc, { tier: 'outer', entityScale: scale });
      hc.beginPath();
      hc.moveTo(16, -12);
      hc.bezierCurveTo(46, -12, 56, -2, 54, 12);
      hc.bezierCurveTo(52, 24, 34, 27, 14, 22);
      hc.closePath();
      hc.fill();
      hc.stroke();

      // Happy gentle pant tongue
      if (pose.tongueOut > 0.1) {
        hc.fillStyle = DOG_COAT.tongue;
        applyCentralStroke(hc, { tier: 'facial', entityScale: scale });
        hc.beginPath();
        hc.roundRect(27, 16, 12, 14 * pose.tongueOut, 6);
        hc.fill();
        hc.stroke();
      }

      // Mouth expression
      applyCentralStroke(hc, { tier: 'facial', entityScale: scale });
      hc.beginPath();
      if (pose.expression === 'happiness' || pose.expression === 'relaxed') {
        hc.moveTo(22, 14);
        hc.quadraticCurveTo(35, 22, 46, 13);
      } else if (pose.expression === 'worry' || pose.expression === 'discomfort') {
        hc.moveTo(24, 18);
        hc.quadraticCurveTo(35, 13, 45, 17);
      } else {
        // Gentle friendly neutral/curious smile
        hc.moveTo(24, 14);
        hc.quadraticCurveTo(36, 18, 46, 12);
      }
      hc.stroke();

      // Wet shiny sniffing nose
      withSafeContext(hc, (nc) => {
        nc.translate(50, -1 - pose.sniffPulse * 2.2);
        nc.scale(sniffExpand, sniffExpand);
        nc.fillStyle = DOG_COAT.nose;
        applyCentralStroke(nc, { tier: 'inner', entityScale: scale });
        nc.beginPath();
        nc.ellipse(0, 0, 10.5, 8.2, 0.08, 0, Math.PI * 2);
        nc.fill();
        nc.stroke();

        // Nose shine highlight
        nc.fillStyle = DOG_COAT.noseShine;
        nc.beginPath();
        nc.ellipse(-3, -2.8, 3.6, 2.0, -0.3, 0, Math.PI * 2);
        nc.fill();
      });

      // Eyes (3/4 view: near eye + slightly smaller far eye)
      const drawEye = (ex: number, ey: number, r: number) => {
        if (pose.blinkOpen < 0.18 || pose.expression === 'happiness') {
          applyCentralStroke(hc, { tier: 'facial', entityScale: scale });
          hc.beginPath();
          if (pose.expression === 'happiness') {
            hc.arc(ex, ey + 2, r * 0.88, Math.PI * 1.12, Math.PI * 1.88);
          } else {
            hc.moveTo(ex - r * 0.85, ey);
            hc.lineTo(ex + r * 0.85, ey);
          }
          hc.stroke();
          return;
        }
        // Sclera/dark warm eye
        hc.fillStyle = P.white;
        applyCentralStroke(hc, { tier: 'facial', entityScale: scale });
        hc.beginPath();
        hc.ellipse(ex, ey, r, r * pose.blinkOpen, 0, 0, Math.PI * 2);
        hc.fill();
        hc.stroke();

        // Pupil tracking
        const px = ex + pose.lookX * r * 0.34;
        const py = ey + pose.lookY * r * 0.28;
        hc.fillStyle = P.ink;
        hc.beginPath();
        hc.arc(px, py, r * 0.62, 0, Math.PI * 2);
        hc.fill();

        // Catchlight
        hc.fillStyle = P.white;
        hc.beginPath();
        hc.arc(px - r * 0.2, py - r * 0.22, r * 0.24, 0, Math.PI * 2);
        hc.fill();
      };

      drawEye(20, -10, 6.2);
      drawEye(2, -9, 7.2);

      // Expressive cream eyebrows
      hc.strokeStyle = '#9C5E1A';
      hc.lineWidth = 3.2;
      hc.lineCap = 'round';
      const drawBrow = (bx: number, by: number, slope: number) => {
        hc.beginPath();
        hc.moveTo(bx - 6, by + slope);
        hc.lineTo(bx + 6, by - slope);
        hc.stroke();
      };
      if (pose.expression === 'worry' || pose.expression === 'fear') {
        drawBrow(2, -20, 3.2);
        drawBrow(20, -20, -2.4);
      } else if (pose.expression === 'alert' || pose.expression === 'curiosity') {
        drawBrow(2, -22, -1.6);
        drawBrow(20, -22, 1.4);
      } else {
        drawBrow(2, -21, 0.5);
        drawBrow(20, -21, -0.5);
      }

      // Near floppy ear (articulated on side of head)
      withSafeContext(hc, (ec) => {
        ec.translate(-18, -18);
        ec.rotate(0.18 + pose.earPerk);
        ec.fillStyle = DOG_COAT.ear;
        applyCentralStroke(ec, { tier: 'outer', entityScale: scale });
        ec.beginPath();
        ec.moveTo(0, 0);
        ec.bezierCurveTo(-18, 6, -24, 34, -12, 48);
        ec.quadraticCurveTo(0, 56, 10, 42);
        ec.bezierCurveTo(16, 26, 12, 6, 0, 0);
        ec.closePath();
        ec.fill();
        ec.stroke();

        // Subtle ear highlight
        ec.fillStyle = 'rgba(255, 248, 230, 0.18)';
        ec.beginPath();
        ec.ellipse(-4, 18, 5, 13, 0.15, 0, Math.PI * 2);
        ec.fill();
      });
    });
  });

  return {
    noseWorld: { x: x + facing * noseLocalX * scale, y: groundY + noseLocalY * scale },
    headWorld: { x: x + facing * headLocalX * scale, y: groundY + headLocalY * scale },
    pawWorld: { x: x + facing * pawLocalX * scale, y: groundY + pawLocalY * scale },
  };
}

/**
 * Stylized flat-vector close-up of a dog's snout & olfactory receptor zone
 * used in scientific close-up scenes (DD3_OLFACTION).
 */
export function drawDogNoseCloseUp(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  t: number
): void {
  const sniff = 0.5 + 0.5 * Math.sin(t * 7.2);
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(scale, scale);

    // Rounded background medallion
    c.fillStyle = P.cream;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.roundRect(-240, -130, 480, 260, 44);
    c.fill();
    c.stroke();

    c.save();
    c.beginPath();
    c.roundRect(-236, -126, 472, 252, 40);
    c.clip();

    // Soft mint scientific backdrop tint
    c.fillStyle = 'rgba(167, 243, 208, 0.25)';
    c.fillRect(-240, -130, 480, 260);

    // Dog snout coming from left edge
    c.fillStyle = DOG_COAT.base;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.moveTo(-250, -92);
    c.bezierCurveTo(-80, -90, 22, -62, 62, -26);
    c.bezierCurveTo(84, 0, 76, 48, 36, 70);
    c.bezierCurveTo(-40, 96, -140, 102, -250, 96);
    c.closePath();
    c.fill();
    c.stroke();

    // Cream lower muzzle
    c.fillStyle = DOG_COAT.cream;
    c.beginPath();
    c.ellipse(-18, 42, 74, 34, -0.08, 0, Math.PI * 2);
    c.fill();

    // Stylized transparent nasal cavity window showing glowing olfactory receptors
    c.fillStyle = 'rgba(15, 118, 110, 0.20)';
    c.strokeStyle = P.teal;
    c.lineWidth = 3.5;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.ellipse(-88, -12, 92, 46, -0.05, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.setLineDash([]);

    // Dense twinkling olfactory receptor nodes inside the cavity
    for (let i = 0; i < 28; i++) {
      const a = i * 2.39996;
      const r = Math.sqrt(i / 28);
      const rx = -88 + Math.cos(a) * r * 74;
      const ry = -12 + Math.sin(a) * r * 33;
      const pulse = 0.45 + 0.55 * Math.sin(t * 6.5 - rx * 0.05 + i);
      c.fillStyle = i % 3 === 0 ? P.gold : P.tealBright;
      c.globalAlpha = 0.45 + pulse * 0.55;
      c.beginPath();
      c.arc(rx, ry, 4.2 + pulse * 2.2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    // Large wet shiny nose tip
    c.save();
    c.translate(58, -8 - sniff * 3);
    c.scale(1 + sniff * 0.05, 1 + sniff * 0.05);
    c.fillStyle = DOG_COAT.nose;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.ellipse(0, 0, 32, 26, 0.14, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.fillStyle = DOG_COAT.noseShine;
    c.beginPath();
    c.ellipse(-10, -8, 10, 5.5, -0.35, 0, Math.PI * 2);
    c.fill();
    c.restore();

    // Incoming scent flow streamlines from the right into the nose
    for (let i = 0; i < 5; i++) {
      const phase = ((t * 0.9 + i * 0.2) % 1);
      const px = 225 - phase * 155;
      const py = -55 + i * 24 + Math.sin(phase * Math.PI * 2 + i) * 10;
      c.fillStyle = i % 2 === 0 ? P.gold : P.tealBright;
      c.globalAlpha = Math.sin(phase * Math.PI) * 0.9;
      c.beginPath();
      c.arc(px, py, 6.5 - phase * 2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;

    c.restore();
  });
}

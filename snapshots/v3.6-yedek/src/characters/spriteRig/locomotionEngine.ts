/**
 * Vet Not V3.6.3.1 — Biomechanical Feline & Human Locomotion Engines
 *
 * §6 Feline 4-Beat Lateral Sequence Walk:
 *   RH (0.00) -> RF (0.25) -> LH (0.50) -> LF (0.75)
 *   - Duty factor 0.64 (at least 2–3 paws grounded at all times)
 *   - Ground-pinned stance paws (no ice-skating!)
 *   - Scapular vertical glide (+3.8 px on front mid-stance)
 *   - Pelvis lift & counter-pitch
 *   - Elbow / carpal & hock flexion on swing lift
 *   - Spine S-wave arch & balanced tail counter-sway
 *
 * §11 Human 6-Phase Bipedal Gait Cycle:
 *   heelStrike -> footFlat -> midStance -> heelOff -> toeOff -> swing
 *   - Duty factor 0.58 (guaranteed double-support; NEVER both feet airborne!)
 *   - Synchronized travel velocity = strideLength * cycleHz
 *   - Pelvis vertical oscillation, hip shift, shoulder counter-rotation
 *   - Natural opposite arm swing with subtle elbow flex
 */

export interface FelineLegState {
  phase: number;
  inStance: boolean;
  /** Normalized progress inside stance [0..1] or swing [0..1] */
  subProgress: number;
  /** Hip/shoulder vertical glide offset (negative = up) */
  socketDy: number;
  /** Swing angle around proximal joint (rad) */
  swingRad: number;
  /** Distal elbow/hock/carpal flexion bend angle (rad) */
  jointBendRad: number;
  /** Foot vertical lift above groundY (positive = lifted px) */
  pawLiftPx: number;
  /** Horizontal offset of paw relative to rest hip projection */
  pawOffsetX: number;
}

export interface FelineLocomotionState {
  hindFar: FelineLegState;
  hindNear: FelineLegState;
  frontFar: FelineLegState;
  frontNear: FelineLegState;
  pawsGroundedCount: number;
  pelvisDy: number;
  scapulaDy: number;
  torsoPitchRad: number;
  spineArchPx: number;
  headBobY: number;
  headPitchRad: number;
  tailBaseRot: number;
  tailWavePhase: number;
  /** Ideal horizontal speed in local px/sec to match pinned paw sweep */
  syncSpeedPxPerSec: number;
}

function evalFelineLeg(
  cycle: number,
  phaseOffset: number,
  isFront: boolean,
  stridePx: number,
  amp: number,
  dutyFactor = 0.64
): FelineLegState {
  const p = (((cycle + phaseOffset) % 1) + 1) % 1;
  const inStance = p < dutyFactor;

  if (inStance) {
    const u = p / dutyFactor; // 0 = paw strike (front), 1 = paw lift (rear)
    // Linear backward sweep matches constant forward body velocity -> ZERO FOOT SLIP!
    const pawOffsetX = (0.5 - u) * stridePx * amp;
    const midBell = Math.sin(u * Math.PI);
    const legLen = isFront ? 58 : 60;
    const swingRad = -Math.asin(Math.max(-0.55, Math.min(0.55, pawOffsetX / legLen)));
    // Scapular glide: front shoulder rises gently during mid-stance weight bearing
    const socketDy = (isFront ? -3.8 : -2.6) * midBell * amp;
    // Slight compressive yield at elbow/hock on weight acceptance
    const jointBendRad = (isFront ? -0.10 : 0.14) * midBell * amp;
    return {
      phase: p,
      inStance: true,
      subProgress: u,
      socketDy,
      swingRad,
      jointBendRad,
      pawLiftPx: 0,
      pawOffsetX,
    };
  } else {
    const u = (p - dutyFactor) / (1 - dutyFactor); // 0 = push-off, 1 = next strike
    const smoothU = u * u * (3 - 2 * u);
    const pawOffsetX = (-0.5 + smoothU) * stridePx * amp;
    const liftBell = Math.sin(u * Math.PI);
    const legLen = isFront ? 58 : 60;
    const swingRad = -Math.asin(Math.max(-0.55, Math.min(0.55, pawOffsetX / legLen)));
    // Pronounced carpal/elbow or hock fold as paw swings forward cleanly above ground
    const jointBendRad = (isFront ? -0.44 : 0.48) * liftBell * amp;
    return {
      phase: p,
      inStance: false,
      subProgress: u,
      socketDy: (isFront ? 1.4 : 1.0) * liftBell * amp,
      swingRad,
      jointBendRad,
      pawLiftPx: 12.5 * liftBell * amp,
      pawOffsetX,
    };
  }
}

/**
 * Evaluate true 4-beat feline lateral sequence walk cycle (amp ∈ [0..1] supports smooth walk↔stop!).
 */
export function evaluateFelineLocomotion(
  t: number,
  walkBlend = 1.0,
  cycleHz = 1.15,
  stridePx = 44
): FelineLocomotionState {
  const amp = Math.max(0, Math.min(1, walkBlend));
  const cycle = t * cycleHz;
  const duty = 0.64;

  // True feline 4-beat lateral sequence: RH(0.00) -> RF(0.25) -> LH(0.50) -> LF(0.75)
  const hindNear = evalFelineLeg(cycle, 0.00, false, stridePx, amp, duty);
  const frontNear = evalFelineLeg(cycle, 0.25, true, stridePx, amp, duty);
  const hindFar = evalFelineLeg(cycle, 0.50, false, stridePx, amp, duty);
  const frontFar = evalFelineLeg(cycle, 0.75, true, stridePx, amp, duty);

  const pawsGroundedCount =
    (hindNear.inStance ? 1 : 0) +
    (frontNear.inStance ? 1 : 0) +
    (hindFar.inStance ? 1 : 0) +
    (frontFar.inStance ? 1 : 0);

  const pelvisDy = (hindNear.socketDy + hindFar.socketDy) * 0.55;
  const scapulaDy = (frontNear.socketDy + frontFar.socketDy) * 0.55;
  const torsoPitchRad = ((scapulaDy - pelvisDy) / 72) * 0.85;
  const spineArchPx = Math.sin(cycle * Math.PI * 4) * 2.4 * amp + Math.sin(t * 2.4) * 1.2;
  const headBobY = scapulaDy * 0.55 + Math.sin(cycle * Math.PI * 4 - 0.7) * 1.6 * amp;
  const headPitchRad = -torsoPitchRad * 0.55 + Math.sin(t * 2.1) * 0.03;

  return {
    hindFar,
    hindNear,
    frontFar,
    frontNear,
    pawsGroundedCount,
    pelvisDy,
    scapulaDy,
    torsoPitchRad,
    spineArchPx,
    headBobY,
    headPitchRad,
    tailBaseRot: -0.20 + Math.sin(cycle * Math.PI * 2 + 0.5) * 0.14 * amp + Math.sin(t * 2.3) * 0.08,
    tailWavePhase: t * (2.6 + amp * 1.4),
    syncSpeedPxPerSec: (stridePx / duty) * cycleHz * amp,
  };
}

export type HumanGaitPhase =
  | 'heelStrike'
  | 'footFlat'
  | 'midStance'
  | 'heelOff'
  | 'toeOff'
  | 'swing';

export interface HumanLegState {
  phase: number;
  gaitPhase: HumanGaitPhase;
  inStance: boolean;
  hipSwingRad: number;
  kneeBendRad: number;
  footLiftPx: number;
  footOffsetX: number;
}

export interface HumanLocomotionState {
  legFar: HumanLegState;
  legNear: HumanLegState;
  feetGroundedCount: number;
  doubleSupport: boolean;
  pelvisDy: number;
  pelvisTiltRad: number;
  torsoLeanRad: number;
  shoulderCounterShiftX: number;
  armNearSwingRad: number;
  armNearElbowRad: number;
  armFarSwingRad: number;
  armFarElbowRad: number;
  headBobY: number;
  syncSpeedPxPerSec: number;
}

function evalHumanLeg(
  cycle: number,
  offset: number,
  stridePx: number,
  amp: number,
  duty = 0.58
): HumanLegState {
  const p = (((cycle + offset) % 1) + 1) % 1;
  const legLen = 152;

  if (p < duty) {
    const u = p / duty;
    let gaitPhase: HumanGaitPhase = 'midStance';
    if (u < 0.14) gaitPhase = 'heelStrike';
    else if (u < 0.32) gaitPhase = 'footFlat';
    else if (u < 0.64) gaitPhase = 'midStance';
    else if (u < 0.84) gaitPhase = 'heelOff';
    else gaitPhase = 'toeOff';

    // Constant backward velocity during stance -> ZERO SKATING!
    const footOffsetX = (0.5 - u) * stridePx * amp;
    const hipSwingRad = -Math.asin(Math.max(-0.48, Math.min(0.48, footOffsetX / legLen)));
    // Subtle knee cushioning on loading response (u~0.18) & pre-swing toe-off (u~0.92)
    const loadFlex = Math.exp(-Math.pow((u - 0.18) / 0.14, 2)) * 0.14;
    const toeFlex = Math.max(0, (u - 0.78) / 0.22) * 0.24;
    return {
      phase: p,
      gaitPhase,
      inStance: true,
      hipSwingRad,
      kneeBendRad: (loadFlex + toeFlex) * amp,
      footLiftPx: 0,
      footOffsetX,
    };
  } else {
    const u = (p - duty) / (1 - duty);
    const smoothU = u * u * (3 - 2 * u);
    const footOffsetX = (-0.5 + smoothU) * stridePx * amp;
    const hipSwingRad = -Math.asin(Math.max(-0.48, Math.min(0.48, footOffsetX / legLen)));
    const swingBell = Math.sin(u * Math.PI);
    return {
      phase: p,
      gaitPhase: 'swing',
      inStance: false,
      hipSwingRad,
      kneeBendRad: (0.48 * swingBell) * amp,
      footLiftPx: 14 * swingBell * amp,
      footOffsetX,
    };
  }
}

/**
 * Evaluate biomechanical 6-phase bipedal walk cycle with guaranteed double-support
 * (both feet are NEVER simultaneously airborne!).
 */
export function evaluateHumanLocomotion(
  t: number,
  walkBlend = 1.0,
  cycleHz = 0.92,
  stridePx = 92
): HumanLocomotionState {
  const amp = Math.max(0, Math.min(1, walkBlend));
  const cycle = t * cycleHz;
  const duty = 0.58; // 0.58 * 2 = 1.16 -> 16% guaranteed double-support!

  const legNear = evalHumanLeg(cycle, 0.0, stridePx, amp, duty);
  const legFar = evalHumanLeg(cycle, 0.5, stridePx, amp, duty);

  const feetGroundedCount = (legNear.inStance ? 1 : 0) + (legFar.inStance ? 1 : 0);
  const doubleSupport = feetGroundedCount === 2;

  // Classic inverted-pendulum double-frequency vertical pelvis oscillation
  const pelvisDy = -Math.abs(Math.sin(cycle * Math.PI * 2)) * 5.2 * amp;
  const pelvisTiltRad = Math.sin(cycle * Math.PI * 2) * 0.03 * amp;
  const torsoLeanRad = 0.055 * amp + Math.sin(t * 1.8) * 0.015;
  const shoulderCounterShiftX = -Math.sin(cycle * Math.PI * 2) * 3.8 * amp;

  // Opposite arm swing relative to legs
  const armNearSwingRad = -legNear.hipSwingRad * 0.92;
  const armFarSwingRad = -legFar.hipSwingRad * 0.92;
  const armNearElbowRad = (-0.14 - Math.max(0, -armNearSwingRad) * 0.42) * amp - 0.06;
  const armFarElbowRad = (-0.14 - Math.max(0, -armFarSwingRad) * 0.42) * amp - 0.06;

  return {
    legFar,
    legNear,
    feetGroundedCount,
    doubleSupport,
    pelvisDy,
    pelvisTiltRad,
    torsoLeanRad,
    shoulderCounterShiftX,
    armNearSwingRad,
    armNearElbowRad,
    armFarSwingRad,
    armFarElbowRad,
    headBobY: pelvisDy * 0.65,
    syncSpeedPxPerSec: (stridePx / duty) * cycleHz * amp,
  };
}

/**
 * Vet Not v3.6.1 — Unified Facial Expression System
 *
 * Manages eye openness, eyelid droop/tilt, pupil dilation, eyebrow pose,
 * mouth shape, ear rotation, whisker tension, and cheek blush together.
 *
 * Clinical accuracy rule:
 * - For feline/canine `discomfort`, `worry`, and `fear`, uses species-appropriate
 *   signs (rotated/flattened ears, orbital tightening, tense flattened whiskers,
 *   dilated pupils) instead of exaggerated human sad cartoon faces.
 */

export type MouthShape =
  | 'neutral'
  | 'smile'
  | 'openSmile'
  | 'catW'
  | 'catOpenHappy'
  | 'openSurprised'
  | 'slightFrown'
  | 'seriousLine'
  | 'pant'
  | 'bark'
  | 'tenseClosed'
  | 'felineMeow'
  | 'reassuringSmile'
  | 'thinking';

export interface ExpressionChannelValues {
  eyeOpen: number; // 0..1.18
  upperLidDroop: number; // 0..0.7
  upperLidTilt: number; // radians (+ inner down = determined/alert/serious)
  lowerLidLift: number; // 0..0.6
  pupilScale: number; // 0.6..1.35
  closedMode: 'normal' | 'happyArch' | 'relaxedCurve' | 'tightSquint';
  /** -1 lowered .. +1 raised */
  browLift: number;
  /** radians (+ slopes inward-down for serious/alert, - slopes inward-up for worried) */
  browTilt: number;
  mouth: MouthShape;
  /** Radians ear rotation offset (animals: negative perks forward/up, positive flattens back/side). */
  earFlatten: number;
  /** -1 drooping back .. 0 natural .. +1 tense forward/flattened (Feline Grimace Scale). */
  whiskerTension: number;
  /** Head roll nuance (radians). */
  headTiltBias: number;
  /** Cheek blush intensity multiplier (0..1.4). */
  blush: number;
  /** Optional compact Turkish label for expression sheets & Studio UI. */
  labelTr: string;
}

const DEFAULT_EXPR: ExpressionChannelValues = {
  eyeOpen: 1.0,
  upperLidDroop: 0,
  upperLidTilt: 0,
  lowerLidLift: 0,
  pupilScale: 1.0,
  closedMode: 'normal',
  browLift: 0,
  browTilt: 0,
  mouth: 'smile',
  earFlatten: 0,
  whiskerTension: 0,
  headTiltBias: 0,
  blush: 0.7,
  labelTr: 'Nötr',
};

export const CAT_EXPRESSIONS: Record<string, ExpressionChannelValues> = {
  neutral: { ...DEFAULT_EXPR, mouth: 'catW', labelTr: 'Nötr' },
  curiosity: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.08,
    pupilScale: 1.18,
    browLift: 0.45,
    mouth: 'catW',
    earFlatten: -0.14,
    whiskerTension: 0.25,
    headTiltBias: 0.14,
    labelTr: 'Meraklı',
  },
  surprise: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.16,
    pupilScale: 1.28,
    browLift: 0.85,
    mouth: 'openSurprised',
    earFlatten: -0.22,
    whiskerTension: 0.4,
    labelTr: 'Şaşkın',
  },
  happiness: {
    ...DEFAULT_EXPR,
    closedMode: 'happyArch',
    browLift: 0.35,
    mouth: 'catOpenHappy',
    earFlatten: -0.06,
    blush: 1.1,
    labelTr: 'Mutlu',
  },
  relaxed: {
    ...DEFAULT_EXPR,
    closedMode: 'relaxedCurve',
    mouth: 'catW',
    earFlatten: 0.04,
    whiskerTension: -0.15,
    blush: 0.8,
    labelTr: 'Rahat',
  },
  worry: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.02,
    pupilScale: 1.22,
    browLift: 0.2,
    browTilt: -0.28,
    mouth: 'tenseClosed',
    earFlatten: 0.28,
    whiskerTension: 0.55,
    blush: 0.2,
    labelTr: 'Endişeli',
  },
  fear: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.15,
    pupilScale: 1.35,
    browLift: 0.4,
    browTilt: -0.34,
    mouth: 'felineMeow',
    earFlatten: 0.52,
    whiskerTension: -0.75,
    blush: 0,
    labelTr: 'Korkmuş',
  },
  alert: {
    ...DEFAULT_EXPR,
    eyeOpen: 0.96,
    upperLidDroop: 0.14,
    upperLidTilt: 0.16,
    pupilScale: 0.78,
    browLift: -0.25,
    browTilt: 0.32,
    mouth: 'tenseClosed',
    earFlatten: -0.2,
    whiskerTension: 0.65,
    labelTr: 'Dikkatli',
  },
  // Species-appropriate Feline Grimace Scale clinical discomfort (orbital tightening + flattened ears + straight tense whiskers)
  discomfort: {
    ...DEFAULT_EXPR,
    closedMode: 'tightSquint',
    browLift: -0.2,
    browTilt: -0.18,
    mouth: 'tenseClosed',
    earFlatten: 0.48,
    whiskerTension: 0.92,
    blush: 0,
    labelTr: 'Rahatsız (Klinik)',
  },
  sleepy: {
    ...DEFAULT_EXPR,
    eyeOpen: 0.62,
    upperLidDroop: 0.52,
    lowerLidLift: 0.22,
    pupilScale: 0.82,
    mouth: 'catW',
    earFlatten: 0.12,
    whiskerTension: -0.2,
    labelTr: 'Uykulu',
  },
  playful: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.06,
    pupilScale: 1.26,
    browLift: 0.38,
    mouth: 'catOpenHappy',
    earFlatten: -0.18,
    whiskerTension: 0.35,
    headTiltBias: -0.1,
    blush: 0.95,
    labelTr: 'Oyuncu',
  },
  affection: {
    ...DEFAULT_EXPR,
    closedMode: 'happyArch',
    browLift: 0.25,
    mouth: 'catW',
    earFlatten: -0.02,
    headTiltBias: 0.12,
    blush: 1.25,
    labelTr: 'Sevecen',
  },
};

export const DOG_EXPRESSIONS: Record<string, ExpressionChannelValues> = {
  neutral: { ...DEFAULT_EXPR, mouth: 'smile', labelTr: 'Nötr' },
  curiosity: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.06,
    pupilScale: 1.12,
    browLift: 0.55,
    browTilt: -0.12,
    mouth: 'neutral',
    earFlatten: -0.2,
    headTiltBias: 0.16,
    labelTr: 'Meraklı',
  },
  surprise: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.16,
    pupilScale: 1.18,
    browLift: 0.85,
    mouth: 'openSurprised',
    earFlatten: -0.28,
    labelTr: 'Şaşkın',
  },
  happiness: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.02,
    lowerLidLift: 0.18,
    browLift: 0.35,
    mouth: 'openSmile',
    earFlatten: -0.08,
    blush: 1.0,
    labelTr: 'Neşeli',
  },
  excited: {
    ...DEFAULT_EXPR,
    closedMode: 'happyArch',
    browLift: 0.5,
    mouth: 'pant',
    earFlatten: -0.24,
    blush: 1.15,
    labelTr: 'Heyecanlı',
  },
  thoughtful: {
    ...DEFAULT_EXPR,
    upperLidDroop: 0.16,
    browLift: 0.15,
    browTilt: -0.14,
    mouth: 'thinking',
    earFlatten: 0.08,
    headTiltBias: 0.1,
    labelTr: 'Düşünceli',
  },
  worry: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.02,
    pupilScale: 1.16,
    browLift: 0.35,
    browTilt: -0.34,
    mouth: 'slightFrown',
    earFlatten: 0.32,
    blush: 0.15,
    labelTr: 'Endişeli',
  },
  determined: {
    ...DEFAULT_EXPR,
    upperLidDroop: 0.18,
    upperLidTilt: 0.2,
    browLift: -0.25,
    browTilt: 0.38,
    mouth: 'seriousLine',
    earFlatten: -0.16,
    labelTr: 'Kararlı',
  },
  affection: {
    ...DEFAULT_EXPR,
    closedMode: 'happyArch',
    browLift: 0.2,
    mouth: 'reassuringSmile',
    earFlatten: 0.12,
    headTiltBias: 0.1,
    blush: 1.3,
    labelTr: 'Sevecen',
  },
  relaxed: {
    ...DEFAULT_EXPR,
    closedMode: 'relaxedCurve',
    mouth: 'reassuringSmile',
    earFlatten: 0.16,
    labelTr: 'Rahat',
  },
  alert: {
    ...DEFAULT_EXPR,
    eyeOpen: 1.08,
    pupilScale: 0.92,
    browLift: 0.32,
    browTilt: 0.18,
    mouth: 'tenseClosed',
    earFlatten: -0.34,
    labelTr: 'Dikkatli',
  },
  discomfort: {
    ...DEFAULT_EXPR,
    eyeOpen: 0.72,
    upperLidDroop: 0.36,
    lowerLidLift: 0.28,
    browTilt: -0.28,
    mouth: 'tenseClosed',
    earFlatten: 0.44,
    blush: 0,
    labelTr: 'Rahatsız (Klinik)',
  },
};

export const HUMAN_EXPRESSIONS: Record<string, ExpressionChannelValues> = {
  friendly: { ...DEFAULT_EXPR, mouth: 'openSmile', browLift: 0.25, blush: 0.95, labelTr: 'Samimi / Mutlu' },
  happy: { ...DEFAULT_EXPR, mouth: 'openSmile', lowerLidLift: 0.16, browLift: 0.35, blush: 1.1, labelTr: 'Mutlu' },
  neutral: { ...DEFAULT_EXPR, mouth: 'reassuringSmile', browLift: 0.05, blush: 0.65, labelTr: 'Nötr' },
  explaining: { ...DEFAULT_EXPR, eyeOpen: 1.04, mouth: 'openSmile', browLift: 0.35, blush: 0.85, labelTr: 'Açıklıyor' },
  curious: { ...DEFAULT_EXPR, eyeOpen: 1.08, browLift: 0.5, browTilt: -0.1, mouth: 'thinking', headTiltBias: 0.1, labelTr: 'Meraklı' },
  surprised: { ...DEFAULT_EXPR, eyeOpen: 1.16, pupilScale: 0.9, browLift: 0.85, mouth: 'openSurprised', blush: 0.8, labelTr: 'Şaşkın' },
  thoughtful: { ...DEFAULT_EXPR, upperLidDroop: 0.14, browLift: 0.1, browTilt: -0.12, mouth: 'thinking', headTiltBias: 0.08, labelTr: 'Düşünceli' },
  concerned: { ...DEFAULT_EXPR, browLift: 0.28, browTilt: -0.3, mouth: 'slightFrown', blush: 0.35, labelTr: 'Hafif Endişeli' },
  worried: { ...DEFAULT_EXPR, eyeOpen: 1.04, browLift: 0.36, browTilt: -0.36, mouth: 'slightFrown', blush: 0.3, labelTr: 'Endişeli' },
  serious: { ...DEFAULT_EXPR, upperLidDroop: 0.16, upperLidTilt: 0.16, browLift: -0.2, browTilt: 0.34, mouth: 'seriousLine', blush: 0.2, labelTr: 'Ciddi (Uyarı)' },
  clinicalWarning: { ...DEFAULT_EXPR, upperLidDroop: 0.14, upperLidTilt: 0.14, browLift: -0.16, browTilt: 0.3, mouth: 'seriousLine', blush: 0.2, labelTr: 'Klinik Uyarı' },
  reassuring: { ...DEFAULT_EXPR, closedMode: 'relaxedCurve', browLift: 0.15, mouth: 'reassuringSmile', blush: 0.95, labelTr: 'Güven Veren' },
  reassured: { ...DEFAULT_EXPR, closedMode: 'relaxedCurve', browLift: 0.2, mouth: 'reassuringSmile', blush: 1.0, labelTr: 'Rahatlamış' },
  smiling: { ...DEFAULT_EXPR, closedMode: 'happyArch', browLift: 0.38, mouth: 'openSmile', blush: 1.2, labelTr: 'Neşeli' },
  listening: { ...DEFAULT_EXPR, eyeOpen: 1.02, browLift: 0.18, mouth: 'reassuringSmile', headTiltBias: 0.06, blush: 0.75, labelTr: 'Dinliyor' },
};

export function resolveExpression(
  species: 'feline' | 'canine' | 'human',
  name: string
): ExpressionChannelValues {
  if (species === 'feline') {
    return CAT_EXPRESSIONS[name] ?? CAT_EXPRESSIONS.neutral;
  }
  if (species === 'canine') {
    return DOG_EXPRESSIONS[name] ?? DOG_EXPRESSIONS.neutral;
  }
  return HUMAN_EXPRESSIONS[name] ?? HUMAN_EXPRESSIONS.friendly;
}

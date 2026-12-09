import type {
  ScientificClaimRecord,
  ScientificGuardResult,
  TopicEvaluationResult,
  VetNotCategoryId,
} from './contentIntelligenceEngine';
import type { ScriptDurationEstimate } from './alignmentEngine';

/**
 * Vet Not v3.6 — Hook Generation, Storytelling, Visual Beat, Pattern Interrupt,
 * Information Density, Payoff, Loop, CTA, Metadata & Retention Editorial Score Engine.
 */

export type V36HookArchetype =
  | 'familiarBehavior'
  | 'surprisingFact'
  | 'mythVsFact'
  | 'unexpectedComparison'
  | 'curiosityQuestion'
  | 'visualEvent'
  | 'problemSolution'
  | 'scientificMystery'
  | 'clinicalWarning'
  | 'dailyLifeStory';

export const HOOK_ARCHETYPE_LABELS_TR: Record<V36HookArchetype, string> = {
  familiarBehavior: 'Tanıdık davranış',
  surprisingFact: 'Şaşırtıcı gerçek',
  mythVsFact: 'Yanlış bilinen bilgi',
  unexpectedComparison: 'Beklenmedik karşılaştırma',
  curiosityQuestion: 'Merak sorusu',
  visualEvent: 'Görsel olay',
  problemSolution: 'Problem ve çözüm',
  scientificMystery: 'Bilimsel gizem',
  clinicalWarning: 'Klinik uyarı',
  dailyLifeStory: 'Günlük hayat hikâyesi',
};

export interface HookCriteriaScores {
  firstSecondClarity: number; // 0..10
  topicRelevance: number;     // 0..10
  visualizability: number;    // 0..10
  curiosity: number;          // 0..10
  scientificAccuracy: number; // 0..10
  nonMisleading: number;      // 0..10 (10 = zero clickbait / zero false clinical claim)
  audienceFit: number;        // 0..10
}

export interface ScoredHookCandidate {
  id: string;
  archetype: V36HookArchetype;
  archetypeLabelTr: string;
  spokenText: string;
  frameZeroVisualTr: string;
  silentAttentionNoteTr: string;
  scores: HookCriteriaScores;
  totalEditorialScore: number; // 0..100
  selected: boolean;
  selectionReasonTr?: string;
}

export function scoreHookCandidate(c: HookCriteriaScores): number {
  const weighted =
    c.firstSecondClarity * 1.6 +
    c.topicRelevance * 1.4 +
    c.visualizability * 1.5 +
    c.curiosity * 1.5 +
    c.scientificAccuracy * 1.6 +
    c.nonMisleading * 1.2 +
    c.audienceFit * 1.2; // max = 100
  return Number(Math.max(0, Math.min(100, weighted)).toFixed(1));
}

export function selectBestHook(candidates: Omit<ScoredHookCandidate, 'totalEditorialScore' | 'selected'>[], preferredId?: string): {
  hooks: ScoredHookCandidate[];
  selectedHook: ScoredHookCandidate;
  rationaleTr: string;
} {
  const scored: ScoredHookCandidate[] = candidates.map((c) => ({
    ...c,
    totalEditorialScore: scoreHookCandidate(c.scores),
    selected: false,
  }));
  const sorted = [...scored].sort((a, b) => b.totalEditorialScore - a.totalEditorialScore);
  const chosenId = preferredId && scored.some((h) => h.id === preferredId) ? preferredId : sorted[0].id;
  for (const h of scored) {
    h.selected = h.id === chosenId;
  }
  const selectedHook = scored.find((h) => h.selected)!;
  const rationaleTr =
    selectedHook.selectionReasonTr ??
    `"${selectedHook.archetypeLabelTr}" açılışı ${selectedHook.totalEditorialScore}/100 editoryal puanla ilk saniyede anlaşılırlık (${selectedHook.scores.firstSecondClarity}/10), görsel canlandırılabilirlik (${selectedHook.scores.visualizability}/10) ve bilimsel doğruluk (${selectedHook.scores.scientificAccuracy}/10) dengesini en iyi sağladığı için seçildi.`;
  return { hooks: scored, selectedHook, rationaleTr };
}

// ---------------------------------------------------------------------------
// Visual Beat & Pattern Interrupt Types (§11 & §12)
// ---------------------------------------------------------------------------

export type VisualBeatType =
  | 'characterMotion'
  | 'expressionChange'
  | 'cameraZoom'
  | 'cameraDirection'
  | 'objectMotion'
  | 'physicalContact'
  | 'scientificGraphicStart'
  | 'anatomicalReveal'
  | 'visualComparison'
  | 'subtitleEmphasis'
  | 'soundEffect'
  | 'sceneTransition';

export interface VisualBeatItem {
  beatId: string;
  timeSec: number;
  sceneId: string;
  beatType: VisualBeatType;
  descriptionTr: string;
  supportsSpokenKeyword: string;
}

export type PatternInterruptType =
  | 'unexpectedCloseUp'
  | 'characterPov'
  | 'objectDetail'
  | 'anatomicalCutaway'
  | 'scientificMotionGraphic'
  | 'beforeAfterComparison'
  | 'cameraPerspectiveShift'
  | 'shortVisualMetaphor'
  | 'characterReaction';

export interface PatternInterruptItem {
  id: string;
  timeSec: number;
  sceneId: string;
  type: PatternInterruptType;
  purposeTr: string;
  restraintNoteTr: string;
}

// ---------------------------------------------------------------------------
// Storyboard, Natural Loop, CTA & Metadata (§9, §10, §14–18)
// ---------------------------------------------------------------------------

export type StoryBeatStep =
  | 'familiarEvent'
  | 'characterBehavior'
  | 'curiosityQuestion'
  | 'firstExplanation'
  | 'newScientificInfo'
  | 'mainConclusion'
  | 'clinicalWarning'
  | 'naturalClosing';

export interface StoryboardScene {
  sceneId: string;
  index: number;
  storyBeat: StoryBeatStep;
  startSec: number;
  endSec: number;
  spokenText: string;
  mainEventTr: string;
  characterGoalTr: string;
  characterMotionTr: string;
  characterReactionTr: string;
  cameraCompositionTr: string;
  environmentTr: string;
  scientificGraphic: string | null;
  semanticKeyword: string;
  soundEffect: string;
  /** Optional mapping to existing reference render timestamp for contact-sheet animatic preview. */
  previewRenderTimeSec?: number;
}

export type NaturalLoopType =
  | 'visualMotionContinuity'
  | 'objectMotion'
  | 'cameraContinuity'
  | 'storyCycle'
  | 'semanticLink'
  | 'returnToOpeningQuestion'
  | 'standardNonLoopClosing';

export type CtaType =
  | 'naturalQuestion'
  | 'experienceSharing'
  | 'shareUsefulInfo'
  | 'relatedVideoBridge'
  | 'vetReferral';

export interface YouTubeShortsMetadata {
  titles: string[];          // 5 distinct Shorts titles
  selectedTitle: string;
  alternativeOpenings: string[]; // 3 alternative opening lines
  shortDescription: string;
  hashtags: string[];
  keywords: string[];
  pinnedCommentSuggestion: string;
  frameZeroTextSuggestion: string;
  coverFrameTimestampSec: number;
}

// ---------------------------------------------------------------------------
// Retention Editorial Score (§19 — 100 pts, NOT real YouTube retention!)
// ---------------------------------------------------------------------------

export interface RetentionEditorialBreakdown {
  hookStrength: number;        // max 20
  audienceFit: number;         // max 15
  storyFlow: number;           // max 15
  visualStorytelling: number;  // max 15
  scientificClarity: number;   // max 15
  payoffSatisfaction: number;  // max 10
  shareability: number;        // max 5
  closingAndLoop: number;      // max 5
}

export interface RetentionEditorialScoreResult {
  totalScore: number; // 0..100
  breakdown: RetentionEditorialBreakdown;
  scoreDisclaimerTr: string;
  isRealYouTubeRetention: false;
  scientificSafetyGatePassed: boolean;
  publishReady: boolean;
  publishBlockersTr: string[];
}

export function computeRetentionEditorialScore(
  b: RetentionEditorialBreakdown,
  guard: ScientificGuardResult,
  voiceoverReady: boolean
): RetentionEditorialScoreResult {
  const clamped: RetentionEditorialBreakdown = {
    hookStrength: Math.max(0, Math.min(20, b.hookStrength)),
    audienceFit: Math.max(0, Math.min(15, b.audienceFit)),
    storyFlow: Math.max(0, Math.min(15, b.storyFlow)),
    visualStorytelling: Math.max(0, Math.min(15, b.visualStorytelling)),
    scientificClarity: Math.max(0, Math.min(15, b.scientificClarity)),
    payoffSatisfaction: Math.max(0, Math.min(10, b.payoffSatisfaction)),
    shareability: Math.max(0, Math.min(5, b.shareability)),
    closingAndLoop: Math.max(0, Math.min(5, b.closingAndLoop)),
  };
  const totalScore = Number(
    (
      clamped.hookStrength +
      clamped.audienceFit +
      clamped.storyFlow +
      clamped.visualStorytelling +
      clamped.scientificClarity +
      clamped.payoffSatisfaction +
      clamped.shareability +
      clamped.closingAndLoop
    ).toFixed(1)
  );

  const blockers: string[] = [];
  if (!guard.allClaimsVerified) {
    blockers.push(
      `Bilimsel kaynak doğrulaması eksik (${guard.needsVerificationCount} doğrulama bekliyor, ${guard.unverifiedCount} doğrulanmamış).`
    );
  }
  const failedGuard = guard.checks.filter((c) => c.status === 'fail');
  for (const f of failedGuard) {
    blockers.push(`Güvenlik kapısı başarısız: ${f.labelTr}`);
  }
  if (!voiceoverReady) {
    blockers.push(
      'Yeni 35–42 sn senaryo için kullanıcı onaylı ElevenLabs seslendirmesi henüz üretilmedi.'
    );
  }

  return {
    totalScore,
    breakdown: clamped,
    scoreDisclaimerTr:
      'Bu 100 puanlık skor tahmini editoryal değerlendirmedir; gerçek YouTube izleyici tutma oranı veya viral olma garantisi değildir.',
    isRealYouTubeRetention: false,
    scientificSafetyGatePassed: guard.safeToPublish,
    publishReady: guard.safeToPublish && voiceoverReady,
    publishBlockersTr: blockers,
  };
}

export interface V36ContentPlan {
  id: string;
  topicTr: string;
  primaryCategory: VetNotCategoryId;
  secondaryCategories: VetNotCategoryId[];
  targetDurationSec: readonly [number, number];
  voiceoverStatus:
    | 'awaiting_user_approval_for_new_tts'
    | 'not_recorded_draft'
    | 'recorded_and_synced';
  existingReferenceAudioNoteTr: string;
  topicEvaluation: TopicEvaluationResult;
  hooks: ScoredHookCandidate[];
  selectedHookId: string;
  hookSelectionRationaleTr: string;
  curiosityGapTr: string;
  informationDensity: {
    mainQuestionCount: number;
    coreExplanationCount: number;
    keyTakeawayCount: number;
    hasConciseClinicalWarning: boolean;
    summaryTr: string;
  };
  scriptText: string;
  scriptDurationEstimate: ScriptDurationEstimate;
  storyboard: StoryboardScene[];
  visualBeats: VisualBeatItem[];
  patternInterrupts: PatternInterruptItem[];
  payoffTr: string;
  shareabilityReasonTr: string;
  loop: {
    enabled: boolean;
    type: NaturalLoopType;
    bridgeDescriptionTr: string;
  };
  cta: {
    type: CtaType;
    textTr: string;
    clinicalPriorityNoteTr: string;
  };
  metadata: YouTubeShortsMetadata;
  claims: ScientificClaimRecord[];
  scientificGuard: ScientificGuardResult;
  editorialScore: RetentionEditorialScoreResult;
}

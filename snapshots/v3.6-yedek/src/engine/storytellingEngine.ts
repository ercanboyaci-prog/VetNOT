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
  /** v3.6.4 kart içi metin (en fazla 6 kelime, seslendirmeyi birebir tekrar etmez). */
  cardTextTr?: string;
  /** v3.6.4 ilk 3 saniyede anlamlı görsel olay mevcut mu? */
  hasFirst3SecVisualEvent?: boolean;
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
  voiceoverReady: boolean,
  options?: { targetDurationLabelTr?: string }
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
    const durLabel = options?.targetDurationLabelTr ?? '35–42 sn';
    blockers.push(
      `Yeni ${durLabel} senaryo için kullanıcı onaylı ElevenLabs seslendirmesi henüz üretilmedi.`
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
  /** v3.6.4 Kanal Verisi Optimizasyonu katmanı bayrağı (yeni projelerde true, arşivlerde false/undefined). */
  channelDataRules?: boolean;
  /** v3.6.4 seri kimliği ve bölüm numarası. */
  seriesId?: string;
  seriesIndex?: number;
  /** v3.6.4 son 2–3 sn seri bağlantısı + tek cümle abone hatırlatması. */
  seriesBridgeText?: string;
  /** v3.6.4 sabit yorumdaki tek A/B veya evet/hayır sorusu. */
  commentQuestion?: string;
  /** v3.6.4 otomatik/manuel doğrulama bekleyen iddialar. */
  claimsToVerify?: string[];
  /** v3.6.4 bilgilendirme bandı konumu ('top' yeni projelerde, 'bottom' arşivlerde). */
  disclaimerPosition?: 'top' | 'bottom';
  /** Uzun neden/sebep listesi veya >36 sn durumunda 2 parçalı seri önerisi. */
  part2SplitSuggestion?: {
    needed: boolean;
    reasonTr: string;
    part2SeriesTitleTr: string;
    part2SummaryTr: string;
  } | null;
  voiceoverStatus:
    | 'awaiting_user_approval_for_new_tts'
    | 'not_recorded_draft'
    | 'recorded_and_synced';
  /** ElevenLabs öncesi "Önce / Sonra" kontrolü için ilk taslak metin ve kullanıcı onayı. */
  draftScriptText?: string;
  ttsScriptApprovedByUser?: boolean;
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

// ---------------------------------------------------------------------------
// v3.6.4 Time Gates & Metadata Validation (Shorts Channel Data Optimization)
// ---------------------------------------------------------------------------

export interface TimeGateIssue {
  id: string;
  severity: 'pass' | 'warn';
  labelTr: string;
  detailTr: string;
}

export interface StorytellingTimeGateReport {
  enabled: boolean;
  totalDurationSec: number;
  clinicalDeadlineSec: number;
  warnings: TimeGateIssue[];
  checks: TimeGateIssue[];
}

export function evaluateStorytellingTimeGates(
  plan: Pick<
    V36ContentPlan,
    | 'channelDataRules'
    | 'topicTr'
    | 'storyboard'
    | 'scriptText'
    | 'seriesBridgeText'
    | 'part2SplitSuggestion'
    | 'cta'
  >
): StorytellingTimeGateReport {
  if (!plan.channelDataRules) {
    return {
      enabled: false,
      totalDurationSec: plan.storyboard[plan.storyboard.length - 1]?.endSec ?? 0,
      clinicalDeadlineSec: 0,
      warnings: [],
      checks: [],
    };
  }

  const scenes = plan.storyboard;
  const totalDur = scenes[scenes.length - 1]?.endSec ?? 0;
  const clinicalDeadlineSec = Number(Math.min(18, totalDur * 0.6).toFixed(2));
  const checks: TimeGateIssue[] = [];

  // 1. Duration target (22-30s, max 36s)
  if (totalDur > 36) {
    checks.push({
      id: 'duration_max_36s',
      severity: 'warn',
      labelTr: 'Süre 36 sn üst sınırını aşıyor',
      detailTr: `Plan süresi ${totalDur.toFixed(1)} sn (> 36 sn). Hızı artırmadan metni kısaltın veya 2 parçalı seri önerisini uygulayın.`,
    });
  } else if (totalDur < 22 || totalDur > 30) {
    checks.push({
      id: 'duration_target_22_30s',
      severity: 'warn',
      labelTr: 'Önerilen süre aralığı (22–30 sn)',
      detailTr: `Plan süresi ${totalDur.toFixed(1)} sn; ideal v3.6.4 hedefi 22–30 sn (üst sınır 36 sn).`,
    });
  } else {
    checks.push({
      id: 'duration_target_22_30s',
      severity: 'pass',
      labelTr: 'Süre hedefi (22–30 sn)',
      detailTr: `${totalDur.toFixed(1)} sn ile 22–30 sn aralığında.`,
    });
  }

  // 2. Hook 0-3s & symptom/behavior keyword in first 4 words
  const hookScene = scenes[0];
  const hookDur = hookScene ? hookScene.endSec - hookScene.startSec : 0;
  const first4Words = (hookScene?.spokenText ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join(' ')
    .toLocaleLowerCase('tr-TR');
  const topicKeywords = plan.topicTr
    .toLocaleLowerCase('tr-TR')
    .replace(/[?!.,:;]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['neden', 'nasıl', 'için', 'sakın', 'bunu'].includes(w));
  const symptomInFirst4 =
    topicKeywords.length === 0 || topicKeywords.some((kw) => first4Words.includes(kw.slice(0, 4)));
  const hookHasVisualEvent = hookScene?.hasFirst3SecVisualEvent !== false;
  if (!hookScene || hookDur > 3.2 || !symptomInFirst4 || !hookHasVisualEvent) {
    checks.push({
      id: 'hook_0_3s_gate',
      severity: 'warn',
      labelTr: 'Hook zaman kapısı (0–3 sn & ilk 4 kelime)',
      detailTr: `Hook ${hookDur.toFixed(1)} sn · İlk 4 kelime: "${first4Words}". Belirti/davranış ilk 4 kelimede geçmeli ve ilk 3 sn içinde anlamlı görsel olay bulunmalıdır.`,
    });
  } else {
    checks.push({
      id: 'hook_0_3s_gate',
      severity: 'pass',
      labelTr: 'Hook zaman kapısı (0–3 sn)',
      detailTr: `${hookDur.toFixed(1)} sn içinde belirti ilk 4 kelimede verildi ("${first4Words}").`,
    });
  }

  // 3. Critical clinical info ("ne zaman veteriner") <= min(18, dur * 0.60)
  const clinScene = scenes.find(
    (s) =>
      s.storyBeat === 'clinicalWarning' ||
      /veteriner|acil/i.test(s.spokenText)
  );
  if (!clinScene) {
    checks.push({
      id: 'clinical_first_half_gate',
      severity: 'warn',
      labelTr: 'Kritik klinik bilgi zaman kapısı',
      detailTr: 'Veteriner uyarısı sahnesi bulunamadı.',
    });
  } else if (clinScene.startSec > clinicalDeadlineSec) {
    checks.push({
      id: 'clinical_first_half_gate',
      severity: 'warn',
      labelTr: 'Kritik klinik bilgi geç kalıyor',
      detailTr: `Klinik uyarı ${clinScene.startSec.toFixed(1)} sn'de başlıyor; en geç ${clinicalDeadlineSec} sn içinde verilmelidir.`,
    });
  } else {
    checks.push({
      id: 'clinical_first_half_gate',
      severity: 'pass',
      labelTr: 'Kritik klinik bilgi ilk yarıda',
      detailTr: `Klinik bilgi ${clinScene.startSec.toFixed(1)}–${clinScene.endSec.toFixed(1)} sn (sınır ≤ ${clinicalDeadlineSec} sn).`,
    });
  }

  // 4. Comment CTA <= 22s
  const commentScene = scenes.find((s) => /yorum|yazın|sizde|hangisi/i.test(s.spokenText));
  if (commentScene && commentScene.startSec > 22) {
    checks.push({
      id: 'comment_cta_22s_gate',
      severity: 'warn',
      labelTr: 'Yorum çağrısı zaman kapısı (≤ 22 sn)',
      detailTr: `Yorum çağrısı ${commentScene.startSec.toFixed(1)} sn'de başlıyor; en geç 22.0 sn içinde yer almalıdır.`,
    });
  } else {
    checks.push({
      id: 'comment_cta_22s_gate',
      severity: 'pass',
      labelTr: 'Yorum çağrısı zaman kapısı (≤ 22 sn)',
      detailTr: commentScene
        ? `Yorum çağrısı ${commentScene.startSec.toFixed(1)} sn'de (≤ 22 sn).`
        : 'Video içi yorum çağrısı yok (sabit yorum sorusu tanımlı).',
    });
  }

  // 5. Scene durations (>= 1.5s hard floor; 3-6s recommended) & card max 6 words
  const tooShort = scenes.filter((s) => s.endSec - s.startSec < 1.5);
  const longCards = scenes.filter((s) => {
    if (!s.cardTextTr) return false;
    const wc = s.cardTextTr.trim().split(/\s+/).filter(Boolean).length;
    const normCard = s.cardTextTr.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
    const normSpoken = s.spokenText.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
    return wc > 6 || (normCard.length > 8 && normSpoken.includes(normCard));
  });
  checks.push({
    id: 'scene_pacing_and_cards',
    severity: tooShort.length > 0 || longCards.length > 0 ? 'warn' : 'pass',
    labelTr: 'Sahne süresi (≥ 1.5 sn) & kart metni (≤ 6 kelime)',
    detailTr:
      tooShort.length === 0 && longCards.length === 0
        ? `Tüm ${scenes.length} sahne ≥ 1.5 sn ve kart metinleri ≤ 6 kelime (tekrarsız).`
        : `${tooShort.length} kısa sahne (<1.5 sn), ${longCards.length} uzun/tekrarlı kart metni tespit edildi.`,
  });

  // 6. Final 2-3s series bridge
  const lastScene = scenes[scenes.length - 1];
  const lastDur = lastScene ? lastScene.endSec - lastScene.startSec : 0;
  const hasBridge = Boolean(plan.seriesBridgeText && plan.seriesBridgeText.trim().length > 0);
  checks.push({
    id: 'series_bridge_closing',
    severity: hasBridge && lastDur >= 1.8 && lastDur <= 4.0 ? 'pass' : 'warn',
    labelTr: 'Son 2–3 sn seri bağlantısı & abone hatırlatması',
    detailTr: hasBridge
      ? `Kapanış (${lastDur.toFixed(1)} sn): "${plan.seriesBridgeText}".`
      : 'Seri bağlantısı + tek cümle abone hatırlatması tanımlanmalıdır.',
  });

  return {
    enabled: true,
    totalDurationSec: Number(totalDur.toFixed(2)),
    clinicalDeadlineSec,
    warnings: checks.filter((c) => c.severity === 'warn'),
    checks,
  };
}

export interface MetadataValidationResult {
  passed: boolean;
  warnings: string[];
  checks: TimeGateIssue[];
}

export function validateShortsMetadataV364(
  metadata: YouTubeShortsMetadata,
  options?: {
    scriptText?: string;
    recentTitlesOrTopics?: string[];
  }
): MetadataValidationResult {
  const checks: TimeGateIssue[] = [];
  const titles = metadata.titles ?? [];

  const over60 = titles.filter((t) => t.length > 60);
  const hasExclaim = titles.some((t) => t.includes('!'));
  const hasSearchQa = titles.some(
    (t) =>
      /ne yapmal[ıi].*ne zaman.*veteriner/i.test(t) ||
      (/\?/.test(t) && /ne zaman|neden|ne yapmalı/i.test(t))
  );
  const vagueTitles = titles.filter((t) => /\b(bunu|bu belirtiyi|böyle yapmayın)\b/i.test(t));
  const titleWithManyHashtags = titles.filter((t) => (t.match(/#/g) || []).length > 1);

  checks.push({
    id: 'meta_5_titles_len',
    severity: titles.length >= 5 && over60.length === 0 ? 'pass' : 'warn',
    labelTr: '5 başlık & ≤ 60 karakter sınırı',
    detailTr:
      titles.length >= 5 && over60.length === 0
        ? `${titles.length} başlık ve tümü ≤ 60 karakter.`
        : `Başlık sayısı: ${titles.length}/5 · 60 karakteri aşan: ${over60.length}.`,
  });

  checks.push({
    id: 'meta_curiosity_and_qa',
    severity: hasExclaim && hasSearchQa ? 'pass' : 'warn',
    labelTr: 'Merak/uyarı ("!") + Arama S&C başlıkları',
    detailTr:
      hasExclaim && hasSearchQa
        ? 'Hem "!" merak/uyarı başlığı hem arama S&C başlığı mevcut.'
        : `Eksik başlık türü: ${!hasExclaim ? '"!" başlığı ' : ''}${!hasSearchQa ? 'Arama S&C başlığı' : ''}.`,
  });

  checks.push({
    id: 'meta_no_vague_words',
    severity: vagueTitles.length === 0 && titleWithManyHashtags.length === 0 ? 'pass' : 'warn',
    labelTr: 'Belirsiz ifade ("bunu/bu belirtiyi") & ≤ 1 hashtag',
    detailTr:
      vagueTitles.length === 0 && titleWithManyHashtags.length === 0
        ? 'Tüm başlıklarda belirti/davranış adı açık; başlık içi hashtag ≤ 1.'
        : `Uyarı: ${vagueTitles.length} belirsiz başlık, ${titleWithManyHashtags.length} fazla hashtag'li başlık.`,
  });

  // 3-day same-topic overlap check
  const recent = options?.recentTitlesOrTopics ?? [];
  const normSel = metadata.selectedTitle.toLocaleLowerCase('tr-TR');
  const overlapMatches = recent.filter((r) => {
    const tokens = r
      .toLocaleLowerCase('tr-TR')
      .split(/\s+/)
      .filter((w) => w.length >= 5);
    const shared = tokens.filter((tk) => normSel.includes(tk));
    return shared.length >= 2;
  });
  checks.push({
    id: 'meta_3day_overlap',
    severity: overlapMatches.length === 0 ? 'pass' : 'warn',
    labelTr: 'Son 3 gün aynı konu çakışma kontrolü',
    detailTr:
      overlapMatches.length === 0
        ? 'Son 3 gün videolarıyla aynı konu çakışması tespit edilmedi.'
        : `Olası yakın konu çakışması: ${overlapMatches.join(', ')}.`,
  });

  // Single concrete A/B or yes/no question in pinned comment
  const pin = metadata.pinnedCommentSuggestion ?? '';
  const questionMarks = (pin.match(/\?/g) || []).length;
  const isSingleQuestion = questionMarks === 1;
  checks.push({
    id: 'meta_pinned_comment_ab',
    severity: isSingleQuestion ? 'pass' : 'warn',
    labelTr: 'Sabit yorum tek somut A/B veya evet/hayır sorusu',
    detailTr: isSingleQuestion
      ? `Sabit yorum tek net soru: "${pin}"`
      : 'Sabit yorumda tek somut A/B veya evet/hayır sorusu bulunmalıdır.',
  });

  // Unverified claim absent from script check
  if (options?.scriptText) {
    const descNum = (metadata.shortDescription.match(/\b\d+\s*(saat|gün|%|ml|mg|damla)\b/gi) || []).filter(
      (tok) => !options.scriptText!.toLocaleLowerCase('tr-TR').includes(tok.toLocaleLowerCase('tr-TR'))
    );
    if (descNum.length > 0) {
      checks.push({
        id: 'meta_no_extra_claims',
        severity: 'warn',
        labelTr: 'Açıklamada videoda olmayan sayısal iddia',
        detailTr: `Açıklamada yer alıp senaryoda geçmeyen ifadeler: ${descNum.join(', ')}.`,
      });
    }
  }

  const warnings = checks.filter((c) => c.severity === 'warn').map((c) => `${c.labelTr}: ${c.detailTr}`);
  return {
    passed: warnings.length === 0,
    warnings,
    checks,
  };
}

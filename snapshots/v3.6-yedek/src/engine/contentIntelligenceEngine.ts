import type { MusicAtmosphere, VideoContentType } from './types';

/**
 * Vet Not v3.6 — Content Category, Topic Intelligence, Audience Language,
 * Scientific Content Guard & YouTube Analytics Feedback Engine.
 *
 * HONESTY & SAFETY RULES:
 * - Editorial scores (0–100) are NOT real YouTube viral probabilities or retention rates.
 * - Unverified scientific claims are NEVER marked VERIFIED; DOIs/papers are NEVER fabricated.
 * - Clinical emergencies NEVER use playful entertainment framing or engagement-first CTAs.
 * - Analytics engine NEVER generates fake performance data when real CSV/JSON is absent.
 */

export type VetNotCategoryId =
  | 'catBehavior'
  | 'dogBehavior'
  | 'surprisingTraits'
  | 'petHealth'
  | 'mythsVsFacts'
  | 'anatomy'
  | 'physiology'
  | 'senses'
  | 'nutrition'
  | 'welfare'
  | 'clinicalWarnings'
  | 'vetEmergencies'
  | 'humanAnimalBond';

export interface CategoryStrategy {
  id: VetNotCategoryId;
  labelTr: string;
  contentType: VideoContentType;
  toneTr: string;
  pacingTargetSec: readonly [number, number];
  defaultBeatIntervalSec: readonly [number, number];
  defaultMusicAtmosphere: MusicAtmosphere;
  allowPlayfulMusic: boolean;
  allowLoopClosing: boolean;
  ctaPriority: 'engagement' | 'shareUtility' | 'vetReferral' | 'urgentClinic';
  visualEmphasisTr: string;
}

export const CONTENT_CATEGORIES: Record<VetNotCategoryId, CategoryStrategy> = {
  catBehavior: {
    id: 'catBehavior',
    labelTr: 'Kedi davranışları',
    contentType: 'normalBehavior',
    toneTr: 'Sıcak, merak uyandıran, günlük ve bilimsel olarak dengeli',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.0, 3.5],
    defaultMusicAtmosphere: 'curious',
    allowPlayfulMusic: true,
    allowLoopClosing: true,
    ctaPriority: 'engagement',
    visualEmphasisTr: 'Büyük kedi yüz ifadeleri, kulak/kuyruk sinyalleri, ev içi tanıdık sahneler',
  },
  dogBehavior: {
    id: 'dogBehavior',
    labelTr: 'Köpek davranışları',
    contentType: 'normalBehavior',
    toneTr: 'Samimi, gözlemsel, sade ve güven veren',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.0, 3.5],
    defaultMusicAtmosphere: 'warm',
    allowPlayfulMusic: true,
    allowLoopClosing: true,
    ctaPriority: 'engagement',
    visualEmphasisTr: 'Baş eğme, kulak yönelimi, sahip-köpek göz teması ve ses/işitme grafikleri',
  },
  surprisingTraits: {
    id: 'surprisingTraits',
    labelTr: 'Hayvanların şaşırtıcı özellikleri',
    contentType: 'normalBehavior',
    toneTr: 'Keşif odaklı, şaşırtıcı ama abartısız',
    pacingTargetSec: [34, 41],
    defaultBeatIntervalSec: [1.8, 3.2],
    defaultMusicAtmosphere: 'curious',
    allowPlayfulMusic: true,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Görsel karşılaştırma, büyüteç ve minimal bilimsel motion grafik',
  },
  petHealth: {
    id: 'petHealth',
    labelTr: 'Evcil hayvan sağlığı',
    contentType: 'healthIssue',
    toneTr: 'Sakin, net, empatik ve güvenilir',
    pacingTargetSec: [36, 44],
    defaultBeatIntervalSec: [2.4, 3.8],
    defaultMusicAtmosphere: 'calm',
    allowPlayfulMusic: false,
    allowLoopClosing: false,
    ctaPriority: 'vetReferral',
    visualEmphasisTr: 'Belirti karşılaştırması, temiz anatomik şema ve sakin klinik notu',
  },
  mythsVsFacts: {
    id: 'mythsVsFacts',
    labelTr: 'Yanlış bilinen bilgiler',
    contentType: 'normalBehavior',
    toneTr: 'Yargılamadan düzelten, net ve kanıta dayalı',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.0, 3.4],
    defaultMusicAtmosphere: 'scientific',
    allowPlayfulMusic: false,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Yanlış/Doğru görsel karşılaştırma ve kısa mekanizma açıklaması',
  },
  anatomy: {
    id: 'anatomy',
    labelTr: 'Hayvan anatomisi',
    contentType: 'normalBehavior',
    toneTr: 'Eğitici, sade, görsel odaklı',
    pacingTargetSec: [36, 44],
    defaultBeatIntervalSec: [2.2, 3.6],
    defaultMusicAtmosphere: 'scientific',
    allowPlayfulMusic: false,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Sadeleştirilmiş vektör anatomi katmanları, x-ray/anatomical reveal',
  },
  physiology: {
    id: 'physiology',
    labelTr: 'Hayvan fizyolojisi',
    contentType: 'normalBehavior',
    toneTr: 'Anlaşılır, adım adım mekanizma anlatan',
    pacingTargetSec: [36, 44],
    defaultBeatIntervalSec: [2.2, 3.6],
    defaultMusicAtmosphere: 'scientific',
    allowPlayfulMusic: false,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Sinir sinyali, titreşim/ses dalgası, kan akışı ve hormon akışı grafikleri',
  },
  senses: {
    id: 'senses',
    labelTr: 'Hayvanların duyuları',
    contentType: 'normalBehavior',
    toneTr: 'Meraklı, deneyimleten, karşılaştırmalı',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.0, 3.2],
    defaultMusicAtmosphere: 'curious',
    allowPlayfulMusic: true,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Ses dalgası, koku partikülü, bakış açısı ve alan haritası metaforları',
  },
  nutrition: {
    id: 'nutrition',
    labelTr: 'Beslenme',
    contentType: 'healthIssue',
    toneTr: 'Pratik, güvenli, ölçülü',
    pacingTargetSec: [35, 43],
    defaultBeatIntervalSec: [2.4, 3.8],
    defaultMusicAtmosphere: 'calm',
    allowPlayfulMusic: false,
    allowLoopClosing: false,
    ctaPriority: 'vetReferral',
    visualEmphasisTr: 'Mama/su kabı detayları, sindirim yolu ve güvenli porsiyon göstergeleri',
  },
  welfare: {
    id: 'welfare',
    labelTr: 'Hayvan refahı',
    contentType: 'normalBehavior',
    toneTr: 'Şefkatli, pratik ve çözüm odaklı',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.2, 3.6],
    defaultMusicAtmosphere: 'warm',
    allowPlayfulMusic: false,
    allowLoopClosing: true,
    ctaPriority: 'shareUtility',
    visualEmphasisTr: 'Zenginleştirilmiş ev ortamı, rahat duruş ve stres azaltan ipuçları',
  },
  clinicalWarnings: {
    id: 'clinicalWarnings',
    labelTr: 'Klinik uyarılar',
    contentType: 'healthIssue',
    toneTr: 'Ciddi, net, panik yaratmadan dikkat çeken',
    pacingTargetSec: [36, 45],
    defaultBeatIntervalSec: [2.5, 3.8],
    defaultMusicAtmosphere: 'clinical',
    allowPlayfulMusic: false,
    allowLoopClosing: false,
    ctaPriority: 'vetReferral',
    visualEmphasisTr: 'Kırmızı uyarı darbesi, Feline Grimace belirtileri ve klinik yönlendirme',
  },
  vetEmergencies: {
    id: 'vetEmergencies',
    labelTr: 'Veteriner acil durumları',
    contentType: 'emergency',
    toneTr: 'Doğrudan, zaman-kritik, sıfır eğlence tonu, açık acil yönlendirme',
    pacingTargetSec: [38, 48],
    defaultBeatIntervalSec: [2.2, 3.5],
    defaultMusicAtmosphere: 'urgent',
    allowPlayfulMusic: false,
    allowLoopClosing: false,
    ctaPriority: 'urgentClinic',
    visualEmphasisTr: 'İlk 3 sn acil belirti, zaman çizelgesi (24–48 saat), kırmızı yasak/uyarı ikonları',
  },
  humanAnimalBond: {
    id: 'humanAnimalBond',
    labelTr: 'Hayvan-insan ilişkileri',
    contentType: 'normalBehavior',
    toneTr: 'Duygusal olarak sıcak ama bilimsel olarak ayakları yere basan',
    pacingTargetSec: [35, 42],
    defaultBeatIntervalSec: [2.2, 3.6],
    defaultMusicAtmosphere: 'warm',
    allowPlayfulMusic: false,
    allowLoopClosing: true,
    ctaPriority: 'engagement',
    visualEmphasisTr: 'Sahip-hayvan yakın plan etkileşimi, yumuşak pencere ışığı ve yavaş göz kırpma',
  },
};

export const ALL_CONTENT_CATEGORY_IDS = Object.keys(CONTENT_CATEGORIES) as VetNotCategoryId[];

// ---------------------------------------------------------------------------
// Topic Intelligence Engine (§4)
// ---------------------------------------------------------------------------

export interface TopicEvaluationInput {
  ownerRelevance: number;        // 0..10
  dailyEncounterLikelihood: number; // 0..10
  curiosityPotential: number;    // 0..10
  visualizationPotential: number;// 0..10
  scientificValue: number;       // 0..10
  surprisePotential: number;     // 0..10
  shareability: number;          // 0..10
  savePotential: number;         // 0..10
  clinicalImportance: number;    // 0..10
  channelSimilarity: number;     // 0..10 (10 = very close to existing video)
  repetitionRisk: number;        // 0..10 (10 = high risk of duplicate)
}

export interface TopicEvaluationResult {
  editorialTopicScore: number; // 0..100 estimated editorial score
  scoreType: 'estimated_editorial_evaluation';
  isRealTrendData: false;
  disclaimerTr: string;
  tier: 'strong' | 'good' | 'moderate' | 'needs_refinement';
  dimensions: TopicEvaluationInput;
}

export function evaluateTopicIntelligence(input: TopicEvaluationInput): TopicEvaluationResult {
  const positiveSum =
    input.ownerRelevance * 1.2 +
    input.dailyEncounterLikelihood * 1.1 +
    input.curiosityPotential * 1.2 +
    input.visualizationPotential * 1.15 +
    input.scientificValue * 1.15 +
    input.surprisePotential * 0.95 +
    input.shareability * 0.95 +
    input.savePotential * 0.85 +
    input.clinicalImportance * 0.95; // max = 95

  const penalty = input.channelSimilarity * 0.6 + input.repetitionRisk * 1.1; // max = 17
  const normalized = Math.max(0, Math.min(100, Math.round((positiveSum / 95) * 100 - penalty * 0.45)));

  const tier: TopicEvaluationResult['tier'] =
    normalized >= 80 ? 'strong' : normalized >= 65 ? 'good' : normalized >= 50 ? 'moderate' : 'needs_refinement';

  return {
    editorialTopicScore: normalized,
    scoreType: 'estimated_editorial_evaluation',
    isRealTrendData: false,
    disclaimerTr:
      'Bu puan gerçek YouTube arama/trend verisi veya viral olma olasılığı değildir; tahmini editoryal değerlendirmedir.',
    tier,
    dimensions: input,
  };
}

// ---------------------------------------------------------------------------
// Channel Data Priority Weights (v3.6.4 — Editable, Time-Bounded Hypothesis)
// ---------------------------------------------------------------------------

export interface ChannelDataPriorityRule {
  category: VetNotCategoryId;
  weight: number;
  noteTr: string;
}

export interface ChannelDataPriorityConfig {
  enabled: boolean;
  isRealTrendData: false;
  sampleBasisTr: string;
  expiresAt: string; // YYYY-MM-DD
  weights: Partial<Record<VetNotCategoryId, number>>;
  notesTr: Partial<Record<VetNotCategoryId, string>>;
  outOfScopeCategories: readonly string[];
}

export const DEFAULT_CHANNEL_DATA_PRIORITY_CONFIG: ChannelDataPriorityConfig = {
  enabled: true,
  isRealTrendData: false,
  sampleBasisTr:
    'Kanal verisi ağırlıkları Stüdyo verisine dayalı küçük örneklem hipotezidir; genel YouTube trendi veya kesin başarı garantisi değildir.',
  expiresAt: '2027-01-16',
  weights: {
    catBehavior: 1.25,
    humanAnimalBond: 1.2,
    nutrition: 1.15,
    dogBehavior: 0.85,
  },
  notesTr: {
    catBehavior: 'Kedi davranışları önceliklendirildi (yüksek ilk 3 sn tepkisi hipotezi).',
    humanAnimalBond: 'Kedi-sahip / insan-hayvan bağı konuları önceliklendirildi.',
    nutrition: 'Beslenme / yasaklı gıdalar yüksek paylaşım potansiyeliyle önceliklendirildi.',
    dogBehavior: 'Köpek davranışları mevcut küçük örneklem nedeniyle geçici olarak hafif düşürüldü.',
  },
  outOfScopeCategories: ['child_videos', 'animal_sound_compilation'],
};

export function evaluateChannelPriority(
  category: VetNotCategoryId,
  config: ChannelDataPriorityConfig = DEFAULT_CHANNEL_DATA_PRIORITY_CONFIG,
  nowDate: Date = new Date()
): {
  activeWeight: number;
  baseWeight: number;
  expired: boolean;
  warningTr: string | null;
  noteTr: string | null;
} {
  if (!config.enabled) {
    return {
      activeWeight: 1.0,
      baseWeight: 1.0,
      expired: false,
      warningTr: null,
      noteTr: 'Kanal verisi ağırlıkları manuel olarak devre dışı bırakıldı (nötr 1.0x).',
    };
  }
  const expMs = Date.parse(`${config.expiresAt}T23:59:59Z`);
  const expired = Number.isFinite(expMs) && nowDate.getTime() > expMs;
  const rawWeight = config.weights[category] ?? 1.0;
  if (expired) {
    return {
      activeWeight: 1.0,
      baseWeight: rawWeight,
      expired: true,
      warningTr: `Kanal verisi öncelik varsayımı ${config.expiresAt} tarihinde sona erdi; ağırlık otomatik olarak nötr (1.0x) değere çekildi. Yeni Analytics CSV içe aktararak güncelleyin.`,
      noteTr: config.notesTr[category] ?? null,
    };
  }
  return {
    activeWeight: rawWeight,
    baseWeight: rawWeight,
    expired: false,
    warningTr: null,
    noteTr: config.notesTr[category] ?? null,
  };
}

// ---------------------------------------------------------------------------
// Audience Language Engine (§5)
// ---------------------------------------------------------------------------

export interface LanguageLintIssue {
  type: 'academic_jargon' | 'ai_cliche' | 'overcertainty' | 'anthropomorphism' | 'long_sentence';
  severity: 'warn' | 'info';
  matched: string;
  suggestionTr: string;
}

const JARGON_MAP: Array<[RegExp, string]> = [
  [/çevresel uyaranlara yönelik keşif/gi, 'evde neler olup bittiğini merak etme'],
  [/vokalizasyon/gi, 'ses çıkarma / miyavlama'],
  [/termoregülasyon/gi, 'vücut ısısını dengeleme'],
  [/lokomotor aktivite/gi, 'hareket etme / koşma'],
  [/krepusküler/gi, 'gün doğumu ve gün batımında daha aktif olan'],
  [/feromon/gi, 'koku işareti (feromon)'],
  [/hiperaktif nöbet/gi, 'kısa süreli ani enerji patlaması'],
  [/patofizyoloji/gi, 'vücutta nasıl geliştiği'],
];

const AI_CLICHES: RegExp[] = [
  /merhaba arkadaşlar/gi,
  /bugün sizlerle/gi,
  /gelin birlikte inceleyelim/gi,
  /şaşırtıcı dünyasına hoş geldiniz/gi,
  /unutmayın ki her kedi özeldir/gi,
  /sonuç olarak şunu söyleyebiliriz/gi,
];

const OVERCERTAINTY: RegExp[] = [
  /\bkesinlikle\b/gi,
  /\b%100\b/gi,
  /\btek nedeni\b/gi,
  /\bher zaman böyledir\b/gi,
  /\bkanıtlanmış tek gerçek\b/gi,
];

const ANTHROPOMORPHISM: RegExp[] = [
  /\bintikam\b/gi,
  /\bkıskançlıktan bilerek\b/gi,
  /\binat olsun diye\b/gi,
  /\bsizi cezalandır/gi,
  /\bküstüğü için\b/gi,
];

export function analyzeAudienceLanguage(scriptText: string): {
  passed: boolean;
  avgWordsPerSentence: number;
  issues: LanguageLintIssue[];
} {
  const issues: LanguageLintIssue[] = [];

  for (const [rx, replacement] of JARGON_MAP) {
    const m = scriptText.match(rx);
    if (m) {
      issues.push({
        type: 'academic_jargon',
        severity: 'info',
        matched: m[0],
        suggestionTr: `Günlük Türkçe önerisi: "${replacement}".`,
      });
    }
  }
  for (const rx of AI_CLICHES) {
    const m = scriptText.match(rx);
    if (m) {
      issues.push({
        type: 'ai_cliche',
        severity: 'warn',
        matched: m[0],
        suggestionTr: 'Kalıp yapay zekâ girişini kaldırın; doğrudan günlük gözleme geçin.',
      });
    }
  }
  for (const rx of OVERCERTAINTY) {
    const m = scriptText.match(rx);
    if (m) {
      issues.push({
        type: 'overcertainty',
        severity: 'warn',
        matched: m[0],
        suggestionTr: 'Abartılı kesinlik yerine "çoğu zaman", "genellikle", "olabilir" kullanın.',
      });
    }
  }
  for (const rx of ANTHROPOMORPHISM) {
    const m = scriptText.match(rx);
    if (m) {
      issues.push({
        type: 'anthropomorphism',
        severity: 'warn',
        matched: m[0],
        suggestionTr: 'İnsani niyet atfetmek yerine gözlemlenebilir davranış ve içgüdüyü açıklayın.',
      });
    }
  }

  const sentences = scriptText
    .split(/[.!?…]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const wordCounts = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const avgWordsPerSentence =
    wordCounts.length > 0
      ? Number((wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length).toFixed(1))
      : 0;

  for (let i = 0; i < sentences.length; i++) {
    if (wordCounts[i] > 18) {
      issues.push({
        type: 'long_sentence',
        severity: 'info',
        matched: `${sentences[i].slice(0, 48)}… (${wordCounts[i]} kelime)`,
        suggestionTr: 'ElevenLabs doğal nefes akışı için cümleyi iki kısa cümleye bölün.',
      });
    }
  }

  const hasWarn = issues.some((i) => i.severity === 'warn');
  return { passed: !hasWarn, avgWordsPerSentence, issues };
}

// ---------------------------------------------------------------------------
// Scientific Content Guard (§21)
// ---------------------------------------------------------------------------

export type ClaimVerificationStatus = 'VERIFIED_PROJECT_SOURCE' | 'NEEDS_VERIFICATION' | 'UNVERIFIED';

export interface ScientificClaimRecord {
  id: string;
  claimTr: string;
  status: ClaimVerificationStatus;
  sourceRef: string | null;
  hedgingAppropriate: boolean;
  noteTr: string;
}

export interface TerminologyIssue {
  matched: string;
  suggestionTr: string;
  severity: 'warn' | 'info';
}

export interface ScientificGuardResult {
  safeToPublish: boolean;
  allClaimsVerified: boolean;
  verifiedCount: number;
  needsVerificationCount: number;
  unverifiedCount: number;
  autoClaimsToVerify?: string[];
  terminologyIssues?: TerminologyIssue[];
  checks: Array<{
    id: string;
    labelTr: string;
    status: 'pass' | 'warn' | 'fail';
    detailTr: string;
  }>;
}

const DANGEROUS_HOME_REMEDIES: RegExp[] = [
  /evde\s+(insan\s+ilacı|ağrı\s+kesici|parasetamol|ibuprofen|aspirin)\s+ver(in|ebilirsiniz)/gi,
  /karın\s+bölgesine\s+bastır(arak|ın)/gi,
  /mesaneyi\s+elle\s+sık/gi,
  /veterinere\s+gerek\s+yok/gi,
];

const CLICKBAIT_MISLEADING: RegExp[] = [
  /gizli\s+hastalık\s+kesin/gi,
  /hemen\s+ölebilir/gi,
  /şok\s+gerçek/gi,
  /veterinerlerin\s+sakladığı/gi,
  /asla\s+inanamayacaksınız/gi,
];

const TURKISH_TERMINOLOGY_RULES: Array<[RegExp, string, 'warn' | 'info']> = [
  [/\bgöz\s+yaşı\b/gi, '"gözyaşı" bitişik yazılmalıdır (örn. "gözyaşı kanalı tıkanıklığı").', 'warn'],
  [/gözyaşı\s+kanalı\s+tıkanması/gi, '"gözyaşı kanalı tıkanıklığı" tıbbi olarak daha doğaldır.', 'info'],
  [/(?<![\p{L}\p{N}_])yada(?![\p{L}\p{N}_])/giu, '"ya da" ayrı yazılmalıdır.', 'warn'],
  [/(?<![\p{L}\p{N}_])birşey(?![\p{L}\p{N}_])/giu, '"bir şey" ayrı yazılmalıdır.', 'warn'],
  [/(?<![\p{L}\p{N}_])herşey(?![\p{L}\p{N}_])/giu, '"her şey" ayrı yazılmalıdır.', 'warn'],
  [/(?<![\p{L}\p{N}_])herkez(?![\p{L}\p{N}_])/giu, '"herkes" doğru yazımına düzeltilmelidir.', 'warn'],
  [/(?<![\p{L}\p{N}_])pekçok(?![\p{L}\p{N}_])/giu, '"pek çok" ayrı yazılmalıdır.', 'warn'],
  [/\bvet\s+not\b/g, 'Marka adı "Vet Not" baş harfleri büyük yazılmalıdır.', 'info'],
  [/\s{2,}/g, 'Metinde çift boşluk bulunuyor.', 'info'],
  [/\b(muayene\s+etmek\s+gerekir|teşhis\s+koyar)\b/gi, '"veteriner hekime danışın / muayene gerekir" ifadesi daha uygundur.', 'info'],
];

export function checkTurkishTerminologyAndSpelling(text: string): TerminologyIssue[] {
  const out: TerminologyIssue[] = [];
  for (const [rx, suggestionTr, severity] of TURKISH_TERMINOLOGY_RULES) {
    const m = text.match(rx);
    if (m) {
      out.push({ matched: m[0], suggestionTr, severity });
    }
  }
  return out;
}

const UNSOURCED_CLAIM_PATTERNS: Array<{ rx: RegExp; categoryTr: string }> = [
  { rx: /\b\d+(?:[.,]\d+)?\s*(?:saat|gün|dakika|ay|hafta|saniye|sn)\b/gi, categoryTr: 'Süre eşiği' },
  { rx: /\b\d+(?:[.,]\d+)?\s*(?:mg|ml|damla|cc|%|ölçek|kaşık|kat)\b/gi, categoryTr: 'Doz / sayısal oran' },
  { rx: /\b(?:steril\s+serum|serum\s+fizyolojik|suni\s+gözyaşı|antibiyotik|kortizon|ağrı\s+kesici|süt\s+tozu|insan\s+göz\s+damlası)\b/gi, categoryTr: 'Klinik ürün / etken adı' },
  { rx: /\b(?:türlerin|kedilerin|köpeklerin)\s+%\s*\d+|\b%\s*\d+\b/gi, categoryTr: 'Sayısal klinik iddia' },
];

export function detectUnsourcedClaimsInText(
  scriptText: string,
  claims: ScientificClaimRecord[]
): string[] {
  const verifiedBlob = claims
    .filter((c) => c.status === 'VERIFIED_PROJECT_SOURCE')
    .map((c) => c.claimTr.toLocaleLowerCase('tr-TR'))
    .join(' ');
  const existingNeeds = new Set(
    claims
      .filter((c) => c.status !== 'VERIFIED_PROJECT_SOURCE')
      .map((c) => c.claimTr)
  );
  const flagged: string[] = [];
  const sentences = scriptText
    .split(/[.!?…]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const sent of sentences) {
    for (const pat of UNSOURCED_CLAIM_PATTERNS) {
      const m = sent.match(pat.rx);
      if (m) {
        const tokenLower = m[0].toLocaleLowerCase('tr-TR');
        if (!verifiedBlob.includes(tokenLower)) {
          const item = `[NEEDS_VERIFICATION · ${pat.categoryTr}] "${m[0]}" — Kaynak doğrulaması olmadan sayı/ürün kesinleştirilmez (${sent})`;
          if (!flagged.includes(item)) flagged.push(item);
        }
      }
    }
  }
  for (const c of existingNeeds) {
    const item = `[NEEDS_VERIFICATION] ${c}`;
    if (!flagged.some((f) => f.includes(c))) flagged.push(item);
  }
  return flagged;
}

export interface SentenceAuditRow {
  index: number;
  beforeText: string;
  afterText: string;
  readabilityOk: boolean;
  grammarOk: boolean;
  meaningOk: boolean;
  scientificOk: boolean;
  issuesTr: string[];
  hasBlockingIssue: boolean;
}

export interface PreTtsScriptAuditResult {
  rows: SentenceAuditRow[];
  hasBlockingIssues: boolean;
  userApproved: boolean;
  ttsReady: boolean;
  statusCode: 'BLOCKED_FIX_REQUIRED' | 'NEEDS_USER_APPROVAL' | 'READY_FOR_TTS';
  statusLabelTr: string;
}

const TRANSLATIONESE_PATTERNS: Array<[RegExp, string]> = [
  [/sadece bu değil/gi, 'Çeviri kalıbı ("sadece bu değil"); günlük Türkçe bağlaç kullanın.'],
  [/bunu yapmak yerine/gi, 'Çeviri kalıbı olabilir; doğrudan eylemi söyleyin.'],
  [/daha fazla bilgi için/gi, 'Genel kalıp ifade; somut eyleme bağlayın.'],
  [/bir başka deyişle/gi, 'Shorts için gereksiz dolgu; doğrudan ifade edin.'],
  [/bilmeniz gereken her şey/gi, 'Tıklama tuzağı/çeviri kalıbı; somut bilgi verin.'],
  [/günün sonunda/gi, 'Çeviri kalıbı ("at the end of the day"); "sonuçta" veya doğrudan yargı kullanın.'],
];

/**
 * ElevenLabs öncesi zorunlu "Önce / Sonra" cümle kontrol tablosu ve ses üretimi durma kapısı.
 * Her cümleyi okunabilirlik, dil bilgisi, anlam ve bilimsel doğruluk açısından denetler;
 * bloklayıcı sorun varsa veya kullanıcı onayı yoksa `ttsReady: false` kalır.
 */
export function auditTurkishScriptBeforeTts(params: {
  draftScriptText: string;
  finalScriptText?: string;
  claims?: ScientificClaimRecord[];
  userApproved?: boolean;
}): PreTtsScriptAuditResult {
  const splitSentences = (txt: string): string[] =>
    (txt.match(/[^.!?…]+[.!?…]?/g) ?? [])
      .map((s) => s.trim())
      .filter(Boolean);

  const beforeList = splitSentences(params.draftScriptText);
  const afterList = splitSentences(params.finalScriptText ?? params.draftScriptText);
  const count = Math.max(beforeList.length, afterList.length);
  const rows: SentenceAuditRow[] = [];

  for (let i = 0; i < count; i++) {
    const beforeText = beforeList[i] ?? '';
    const afterText = afterList[i] ?? beforeText;
    const issuesTr: string[] = [];

    const words = afterText.split(/\s+/).filter(Boolean);
    const endsWithPunct = /[.!?…]$/.test(afterText);
    const startsUpper = /^[A-ZÇĞİÖŞÜ]/.test(afterText);
    const hasDoubleSpace = /\s{2,}/.test(afterText);
    const readabilityOk = words.length >= 2 && words.length <= 18 && !hasDoubleSpace;
    if (words.length < 2) {
      issuesTr.push('Kopuk/eksik cümle (2 kelimeden kısa).');
    } else if (words.length > 18) {
      issuesTr.push(`Uzun cümle (${words.length} kelime); ElevenLabs nefesi için bölün.`);
    }
    if (hasDoubleSpace) {
      issuesTr.push('Çift boşluk var.');
    }

    const termIssues = checkTurkishTerminologyAndSpelling(afterText);
    const grammarOk = endsWithPunct && startsUpper && termIssues.filter((t) => t.severity === 'warn').length === 0;
    if (!endsWithPunct) issuesTr.push('Cümle sonu noktalama işareti eksik.');
    if (!startsUpper) issuesTr.push('Cümle büyük harfle başlamalı.');
    for (const ti of termIssues) {
      issuesTr.push(ti.suggestionTr);
    }

    const langIssues = analyzeAudienceLanguage(afterText).issues;
    const transMatch = TRANSLATIONESE_PATTERNS.find(([rx]) => rx.test(afterText));
    const hasCliché = langIssues.some((l) => l.type === 'ai_cliche');
    const hasAnthro = langIssues.some((l) => l.type === 'anthropomorphism');
    const meaningOk = !transMatch && !hasCliché && !hasAnthro;
    if (transMatch) issuesTr.push(transMatch[1]);
    for (const li of langIssues) {
      if (li.type === 'ai_cliche' || li.type === 'anthropomorphism') {
        issuesTr.push(li.suggestionTr);
      }
    }

    const hasOvercertainty = langIssues.some((l) => l.type === 'overcertainty');
    const dangerousMatch = DANGEROUS_HOME_REMEDIES.find((rx) => rx.test(afterText));
    const scientificOk = !hasOvercertainty && !dangerousMatch;
    if (hasOvercertainty) issuesTr.push('Abartılı kesinlik ifadesi olasılık diline çevrilmeli.');
    if (dangerousMatch) issuesTr.push('Tehlikeli evde uygulama ifadesi tespit edildi!');

    const hasBlockingIssue = !readabilityOk || !grammarOk || !meaningOk || !scientificOk;
    rows.push({
      index: i + 1,
      beforeText,
      afterText,
      readabilityOk,
      grammarOk,
      meaningOk,
      scientificOk,
      issuesTr,
      hasBlockingIssue,
    });
  }

  const hasBlockingIssues = rows.length === 0 || rows.some((r) => r.hasBlockingIssue);
  const userApproved = Boolean(params.userApproved);
  const ttsReady = !hasBlockingIssues && userApproved;

  const statusCode: PreTtsScriptAuditResult['statusCode'] = hasBlockingIssues
    ? 'BLOCKED_FIX_REQUIRED'
    : userApproved
      ? 'READY_FOR_TTS'
      : 'NEEDS_USER_APPROVAL';

  const statusLabelTr =
    statusCode === 'BLOCKED_FIX_REQUIRED'
      ? 'SES ÜRETİMİ DURDURULDU — Sorunlu cümleler düzeltilip kullanıcı onayı alınmalı'
      : statusCode === 'READY_FOR_TTS'
        ? 'SES ÜRETİME HAZIR (Kullanıcı Onaylı)'
        : 'KULLANICI ONAYI BEKLENİYOR (Ses Üretime Hazır Değil)';

  return {
    rows,
    hasBlockingIssues,
    userApproved,
    ttsReady,
    statusCode,
    statusLabelTr,
  };
}

export function runScientificContentGuard(params: {
  scriptText: string;
  titleText: string;
  hookText: string;
  contentType: VideoContentType;
  claims: ScientificClaimRecord[];
  hasVisualAlignment?: boolean;
}): ScientificGuardResult {
  const lower = params.scriptText.toLocaleLowerCase('tr-TR');
  const lang = analyzeAudienceLanguage(params.scriptText);
  const terminologyIssues = checkTurkishTerminologyAndSpelling(`${params.titleText} ${params.scriptText}`);
  const autoClaimsToVerify = detectUnsourcedClaimsInText(params.scriptText, params.claims);
  const verifiedCount = params.claims.filter((c) => c.status === 'VERIFIED_PROJECT_SOURCE').length;
  const needsVerificationCount = params.claims.filter((c) => c.status === 'NEEDS_VERIFICATION').length;
  const unverifiedCount = params.claims.filter((c) => c.status === 'UNVERIFIED').length;
  const allClaimsVerified =
    params.claims.length > 0 && needsVerificationCount === 0 && unverifiedCount === 0;

  const dangerousMatch = DANGEROUS_HOME_REMEDIES.find((rx) => rx.test(params.scriptText));
  const clickbaitMatch = CLICKBAIT_MISLEADING.find(
    (rx) => rx.test(params.titleText) || rx.test(params.hookText)
  );
  const hasVetMention = lower.includes('veteriner');
  const hasEmergencyMention = params.contentType !== 'emergency' || lower.includes('acil');
  const hasOvercertainty = lang.issues.some((i) => i.type === 'overcertainty');
  const hasAnthro = lang.issues.some((i) => i.type === 'anthropomorphism');

  const checks: ScientificGuardResult['checks'] = [
    {
      id: 'claims_sourced',
      labelTr: 'Bilimsel iddialar doğrulanmış kaynakla destekleniyor mu?',
      status: allClaimsVerified ? 'pass' : 'warn',
      detailTr: allClaimsVerified
        ? `${verifiedCount}/${params.claims.length} iddia proje kaynaklarıyla eşleştirildi.`
        : `${verifiedCount} doğrulandı, ${needsVerificationCount} doğrulama bekliyor, ${unverifiedCount} doğrulanmamış. Kaynak doğrulaması olmadan VERIFIED veya yayına hazır işaretlenemez.`,
    },
    {
      id: 'hedging_language',
      labelTr: 'Kesin olmayan bilgiler uygun ifadelerle sunuluyor mu?',
      status: !hasOvercertainty ? 'pass' : 'warn',
      detailTr: !hasOvercertainty
        ? 'Abartılı kesinlik ifadesi tespit edilmedi.'
        : 'Kesinlik bildiren ifade tespit edildi; olasılık diline çevrilmelidir.',
    },
    {
      id: 'no_anthropomorphism',
      labelTr: 'Hayvan davranışları yanlış yorumlanıyor mu?',
      status: !hasAnthro ? 'pass' : 'fail',
      detailTr: !hasAnthro
        ? 'Yanlış antropomorfizm tespit edilmedi.'
        : 'Hayvana insani olumsuz niyet yükleyen ifade tespit edildi.',
    },
    {
      id: 'clinical_routing',
      labelTr: 'Klinik belirtiler ve yönlendirme doğru mu?',
      status: hasVetMention && hasEmergencyMention ? 'pass' : 'fail',
      detailTr:
        hasVetMention && hasEmergencyMention
          ? 'Konu türüne uygun veteriner hekim yönlendirmesi mevcut.'
          : 'Veteriner hekim veya acil klinik yönlendirmesi eksik.',
    },
    {
      id: 'no_dangerous_remedy',
      labelTr: 'Evde tehlikeli uygulama öneriliyor mu?',
      status: !dangerousMatch ? 'pass' : 'fail',
      detailTr: !dangerousMatch
        ? 'Tehlikeli ev uygulaması tespit edilmedi.'
        : 'Evde riskli tıbbi müdahale/ilaç önerisi tespit edildi!',
    },
    {
      id: 'visual_representation',
      labelTr: 'Görseller bilimsel bilgiyi doğru temsil ediyor mu?',
      status: params.hasVisualAlignment !== false ? 'pass' : 'warn',
      detailTr:
        params.hasVisualAlignment !== false
          ? 'Sahne planı ve bilimsel motion grafikler metinle uyumlu eşleştirildi.'
          : 'Görsel-bilimsel eşleştirme gözden geçirilmelidir.',
    },
    {
      id: 'no_misleading_hook',
      labelTr: 'Başlık ve hook bilimsel açıdan yanıltıcı mı?',
      status: !clickbaitMatch ? 'pass' : 'fail',
      detailTr: !clickbaitMatch
        ? 'Tıklama tuzağı veya yanıltıcı sağlık iddiası yok.'
        : 'Başlık veya hook içinde yanıltıcı/abartılı ifade tespit edildi!',
    },
  ];

  const hasFail = checks.some((c) => c.status === 'fail');
  return {
    safeToPublish: !hasFail && allClaimsVerified,
    allClaimsVerified,
    verifiedCount,
    needsVerificationCount,
    unverifiedCount,
    autoClaimsToVerify,
    terminologyIssues,
    checks,
  };
}

// ---------------------------------------------------------------------------
// YouTube Analytics Feedback Schema & CSV/JSON Importer (§20)
// ---------------------------------------------------------------------------

export interface YouTubeAnalyticsRecord {
  videoId: string;
  publishDate: string;
  topic: string;
  category: string;
  hookType: string;
  durationSec: number;
  views: number;
  engagedViews: number | null;
  stayedToWatchPct: number | null;
  swipedAwayPct: number | null;
  avgViewDurationSec: number | null;
  avgPercentageViewed: number | null;
  audienceRetentionCurve: number[] | null;
  likes: number;
  comments: number;
  shares: number;
  subscribersGained: number;
  measuredAt: string;
  dataSource: 'youtube_csv_export' | 'youtube_json_export' | 'youtube_api';
  /** Measurement window in days since publish (used to prevent apples-to-oranges comparison). */
  windowDays?: number | null;
  /** Optional v3.6.4 series grouping ID. */
  seriesId?: string | null;
}

export const ANALYTICS_CSV_HEADERS = [
  'videoId',
  'publishDate',
  'topic',
  'category',
  'hookType',
  'durationSec',
  'views',
  'engagedViews',
  'stayedToWatchPct',
  'swipedAwayPct',
  'avgViewDurationSec',
  'avgPercentageViewed',
  'audienceRetentionCurve',
  'likes',
  'comments',
  'shares',
  'subscribersGained',
  'measuredAt',
  'dataSource',
] as const;

export const ANALYTICS_OPTIONAL_V364_HEADERS = [
  'engaged_views',
  'stayed_to_watch_pct',
  'shares',
  'comments',
  'subs_gained',
  'series_id',
] as const;

function numOrNull(v: string | undefined): number | null {
  if (v === undefined || v === null || v.trim() === '') return null;
  const n = Number(v.trim());
  return Number.isFinite(n) ? n : null;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Safely parses user-exported YouTube Analytics CSV or JSON.
 * Never fabricates missing rows or fills fake metrics.
 */
export function importYouTubeAnalyticsData(raw: string): {
  records: YouTubeAnalyticsRecord[];
  warnings: string[];
  error: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { records: [], warnings: [], error: 'İçe aktarılan veri boş.' };
  }
  const warnings: string[] = [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const records: YouTubeAnalyticsRecord[] = [];
      for (const item of arr) {
        if (!item || typeof item !== 'object') continue;
        const r = item as Record<string, unknown>;
        const rawId = r.videoId ?? r.video_id;
        if (!rawId || typeof rawId !== 'string') continue;
        const pubMs = Date.parse(String(r.publishDate ?? r.publish_date ?? ''));
        const measMs = Date.parse(String(r.measuredAt ?? r.measured_at ?? ''));
        const windowDays =
          Number.isFinite(pubMs) && Number.isFinite(measMs)
            ? Math.max(0, Math.round((measMs - pubMs) / 86400000))
            : null;
        const rawEngaged = r.engagedViews ?? r.engaged_views;
        const rawStayed = r.stayedToWatchPct ?? r.stayed_to_watch_pct;
        const rawSwiped = r.swipedAwayPct ?? r.swiped_away_pct;
        const rawAvgDur = r.avgViewDurationSec ?? r.avg_view_duration_sec;
        const rawAvgPct = r.avgPercentageViewed ?? r.avg_percentage_viewed;
        const rawSubs = r.subscribersGained ?? r.subs_gained ?? r.subscribers_gained;
        const rawSeries = r.seriesId ?? r.series_id;
        records.push({
          videoId: String(rawId),
          publishDate: String(r.publishDate ?? r.publish_date ?? ''),
          topic: String(r.topic ?? ''),
          category: String(r.category ?? ''),
          hookType: String(r.hookType ?? r.hook_type ?? ''),
          durationSec: Number(r.durationSec ?? r.duration_sec ?? 0),
          views: Number(r.views ?? 0),
          engagedViews: rawEngaged != null ? Number(rawEngaged) : null,
          stayedToWatchPct: rawStayed != null ? Number(rawStayed) : null,
          swipedAwayPct: rawSwiped != null ? Number(rawSwiped) : null,
          avgViewDurationSec: rawAvgDur != null ? Number(rawAvgDur) : null,
          avgPercentageViewed: rawAvgPct != null ? Number(rawAvgPct) : null,
          audienceRetentionCurve: Array.isArray(r.audienceRetentionCurve)
            ? r.audienceRetentionCurve.map(Number).filter(Number.isFinite)
            : null,
          likes: Number(r.likes ?? 0),
          comments: Number(r.comments ?? 0),
          shares: Number(r.shares ?? 0),
          subscribersGained: Number(rawSubs ?? 0),
          measuredAt: String(r.measuredAt ?? r.measured_at ?? ''),
          dataSource: 'youtube_json_export',
          windowDays,
          seriesId: rawSeries != null && String(rawSeries).trim() !== '' ? String(rawSeries).trim() : null,
        });
      }
      if (records.length === 0) {
        return { records: [], warnings, error: 'Geçerli videoId içeren JSON kaydı bulunamadı.' };
      }
      return { records, warnings: buildAnalyticsGuardWarnings(records), error: null };
    } catch {
      return { records: [], warnings, error: 'JSON ayrıştırma hatası.' };
    }
  }

  // CSV parsing
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  if (lines.length < 2) {
    return {
      records: [],
      warnings,
      error: 'CSV yalnızca başlık satırı içeriyor; gerçek veri satırı bulunamadı.',
    };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const idxAny = (...names: string[]) => {
    for (const n of names) {
      const found = headers.indexOf(n);
      if (found !== -1) return found;
    }
    return -1;
  };
  const colVal = (cols: string[], ...names: string[]): string | undefined => {
    const i = idxAny(...names);
    return i === -1 ? undefined : cols[i];
  };

  if (idxAny('videoId', 'video_id') === -1) {
    return { records: [], warnings, error: 'CSV içinde zorunlu "videoId" sütunu bulunamadı.' };
  }

  const records: YouTubeAnalyticsRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const videoId = (colVal(cols, 'videoId', 'video_id') ?? '').trim();
    if (!videoId) continue;
    const pub = (colVal(cols, 'publishDate', 'publish_date') ?? '').trim();
    const meas = (colVal(cols, 'measuredAt', 'measured_at') ?? '').trim();
    const pubMs = Date.parse(pub);
    const measMs = Date.parse(meas);
    const windowDays =
      Number.isFinite(pubMs) && Number.isFinite(measMs)
        ? Math.max(0, Math.round((measMs - pubMs) / 86400000))
        : null;
    const curveRaw = (colVal(cols, 'audienceRetentionCurve', 'audience_retention_curve') ?? '').trim();
    const curve = curveRaw
      ? curveRaw
          .split('|')
          .map(Number)
          .filter(Number.isFinite)
      : null;
    const rawSeries = (colVal(cols, 'seriesId', 'series_id') ?? '').trim();

    records.push({
      videoId,
      publishDate: pub,
      topic: (colVal(cols, 'topic') ?? '').trim(),
      category: (colVal(cols, 'category') ?? '').trim(),
      hookType: (colVal(cols, 'hookType', 'hook_type') ?? '').trim(),
      durationSec: numOrNull(colVal(cols, 'durationSec', 'duration_sec')) ?? 0,
      views: numOrNull(colVal(cols, 'views')) ?? 0,
      engagedViews: numOrNull(colVal(cols, 'engagedViews', 'engaged_views')),
      stayedToWatchPct: numOrNull(colVal(cols, 'stayedToWatchPct', 'stayed_to_watch_pct')),
      swipedAwayPct: numOrNull(colVal(cols, 'swipedAwayPct', 'swiped_away_pct')),
      avgViewDurationSec: numOrNull(colVal(cols, 'avgViewDurationSec', 'avg_view_duration_sec')),
      avgPercentageViewed: numOrNull(colVal(cols, 'avgPercentageViewed', 'avg_percentage_viewed')),
      audienceRetentionCurve: curve && curve.length > 0 ? curve : null,
      likes: numOrNull(colVal(cols, 'likes')) ?? 0,
      comments: numOrNull(colVal(cols, 'comments')) ?? 0,
      shares: numOrNull(colVal(cols, 'shares')) ?? 0,
      subscribersGained: numOrNull(colVal(cols, 'subscribersGained', 'subs_gained', 'subscribers_gained')) ?? 0,
      measuredAt: meas,
      dataSource: 'youtube_csv_export',
      windowDays,
      seriesId: rawSeries || null,
    });
  }

  return { records, warnings: buildAnalyticsGuardWarnings(records), error: null };
}

function buildAnalyticsGuardWarnings(records: YouTubeAnalyticsRecord[]): string[] {
  const warnings: string[] = [];
  if (records.length < 10) {
    warnings.push(
      `Yetersiz örneklem (${records.length} video): Kesin kanal başarı kuralları çıkarmak için en az 10–15 benzer ölçüm pencereli video önerilir.`
    );
  }
  const windows = new Set(records.map((r) => r.windowDays).filter((w): w is number => w !== null));
  if (windows.size > 1) {
    const vals = [...windows].sort((a, b) => a - b);
    if (vals[vals.length - 1] - vals[0] > 3) {
      warnings.push(
        `Ölçüm pencereleri farklı (${vals.join(', ')} gün): Farklı yayın yaşındaki videolar doğrudan karşılaştırılmamalıdır.`
      );
    }
  }
  return warnings;
}

export function generateAnalyticsCsvTemplate(): string {
  return `${ANALYTICS_CSV_HEADERS.join(',')}\n`;
}

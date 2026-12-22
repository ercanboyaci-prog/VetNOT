import type { PhraseCue, VideoProjectId } from '../engine/types';

export type TemplateMode = 'classic' | 'experimental';

export type V37RuleId =
  | 'durationTarget'
  | 'sceneRhythm'
  | 'oneIdeaMax3Words'
  | 'hookRule'
  | 'wordVisualSync'
  | 'layoutSafeArea'
  | 'ctaAndLoop'
  | 'accuracyAndSource';

export type ExperimentalRuleToggles = Record<V37RuleId, boolean>;

export const DEFAULT_EXPERIMENTAL_RULE_TOGGLES: ExperimentalRuleToggles = {
  durationTarget: true,
  sceneRhythm: true,
  oneIdeaMax3Words: true,
  hookRule: true,
  wordVisualSync: true,
  layoutSafeArea: true,
  ctaAndLoop: true,
  accuracyAndSource: true,
};

export interface ExperimentalCopyData {
  projectId: VideoProjectId;
  createdAt: string;
  updatedAt: string;
  cues: PhraseCue[];
  duration: number;
  /** Tür veya ürün adı (ör. Lilium vs Hemerocallis, ton balığı türü vb.) */
  speciesOrProductName: string;
  /** Bilimsel Kaynaklar sekmesiyle bağlı kaynak metni */
  scientificSourceRef: string;
  /** Kanca tek satır başlık boyutu (px @ 1080w; v3.7 hedef >= 110 px) */
  hookHeadlineSizePx: number;
  /** Kanca üst etiketi kapalı mı (true = üst etiket / ikinci kart yok) */
  hookNoTopTagOrSecondCard: boolean;
  /** Kart / bilgi paneli etiket boyutu (px @ 1080w; v3.7 hedef >= 48 px) */
  cardLabelSizePx: number;
  /** Tek kartta çoklu ikon yığılımı var mı */
  bundledMultiIconCardDetected: boolean;
  /** Altyazı dikey konumu (% yükseklik; v3.7 hedef %60–65) */
  subtitleYPercent: number;
  /** Ana karakter boyutu (% kare yüksekliği; v3.7 hedef >= %30) */
  characterHeightPercent: number;
  /** CTA tek sahne + soru/seri vaadi ses tarafından okunuyor mu */
  ctaCombinedInSpeech: boolean;
  /** Abone kartı süresi (0 = hiç, aksi halde >= 2.5 sn) */
  subscriberCardDurationSec: number;
  /** Son kare ilk kareyle aynı (loop seçeneği) */
  loopToFirstFrame: boolean;
}

export interface ProjectExperimentalSettings {
  rulesEnabled: ExperimentalRuleToggles;
  copy: ExperimentalCopyData | null;
}

export interface ExperimentalSettingsStore {
  version: 'v3.7-deneysel';
  modeByProject: Partial<Record<VideoProjectId, TemplateMode>>;
  experimental_settings: Partial<Record<VideoProjectId, ProjectExperimentalSettings>>;
}

export interface V37RuleEvaluation {
  id: V37RuleId;
  title: string;
  enabled: boolean;
  status: 'pass' | 'warn' | 'off';
  detail: string;
  violationTimesSec: number[];
  linkToTab?: 'sources';
}

export interface V37EvaluationReport {
  mode: TemplateMode;
  canExport: true; // Uyarı katmanı asla dışa aktarmayı engellemez
  passCount: number;
  warnCount: number;
  offCount: number;
  rules: V37RuleEvaluation[];
}

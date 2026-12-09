import type { HookType, VideoContentType, VideoProjectSpec } from './types';

/**
 * Vet Not — Hook Engine v3.0
 * Independent first-3-second visual hook system.
 * Rules: no logo intro, no black screen, motion starts <= 0.5s,
 * curiosity event happens within 0..3.0s, never reveals full answer immediately.
 */

export const HOOK_WINDOW_SEC = 3.0;
export const HOOK_FIRST_MOTION_MAX_SEC = 0.5;

export interface HookMetadata {
  type: HookType;
  labelTr: string;
  firstMotionSec: number;
  eventPeakSec: number;
  hasLogoIntro: false;
  hasBlackFrameStart: false;
  showsHeroOnFrameZero: true;
  visualEventSummary: string;
}

export interface HookRuntimeState {
  inHookWindow: boolean;
  /** Normalized progress within 0..3.0s */
  hookProgress: number;
  /** 0..1 fast-kick ramp starting immediately at t=0, peaking by 0.45s */
  initialMotionKick: number;
  /** 0..1 curiosity pulse centered around 1.2s..2.5s */
  curiosityPulse: number;
  /** True during opening 3 seconds for heightened micro-motion */
  isActiveHook: boolean;
}

const HOOK_LABELS_TR: Record<HookType, string> = {
  curiosity: 'Merak Kancası',
  relatableSituation: 'Tanıdık Durum',
  surprisingBehavior: 'Şaşırtıcı Davranış',
  mythVsFact: 'Yanlış Bilinen / Gerçek',
  visualQuestion: 'Görsel Soru',
  clinicalWarning: 'Klinik Uyarı',
};

export function inferContentType(spec: Pick<VideoProjectSpec, 'id' | 'category' | 'title' | 'contentType'>): VideoContentType {
  if (spec.contentType) return spec.contentType;
  const hay = `${spec.id} ${spec.category} ${spec.title}`.toLocaleLowerCase('tr-TR');
  if (hay.includes('acil') || hay.includes('tehlike') || hay.includes('urinary') || hay.includes('tıkan')) {
    return 'emergency';
  }
  if (hay.includes('hastalık') || hay.includes('belirti') || hay.includes('kusma') || hay.includes('ishal')) {
    return 'healthIssue';
  }
  return 'normalBehavior';
}

/** Auto-selects the most fitting v3.0 hook archetype for a project's topic. */
export function selectHookTypeForProject(
  spec: Pick<VideoProjectSpec, 'id' | 'category' | 'title' | 'hookTitle' | 'contentType' | 'hookType'>
): HookType {
  if (spec.hookType) return spec.hookType;
  const contentType = inferContentType(spec);
  if (contentType === 'emergency') return 'clinicalWarning';

  const hay = `${spec.title} ${spec.hookTitle} ${spec.category}`.toLocaleLowerCase('tr-TR');
  if (hay.includes('sanma') || hay.includes('yanlış') || hay.includes('doğru')) return 'mythVsFact';
  if (hay.includes('tuvalet') || hay.includes('kapı') || hay.includes('peş')) return 'relatableSituation';
  if (hay.includes('neden') || hay.includes('?')) return 'curiosity';
  if (contentType === 'healthIssue') return 'visualQuestion';
  return 'surprisingBehavior';
}

export interface HookAlternativeOption {
  id: string;
  titleTr: string;
  visualTr: string;
  scientificAccuracyScore: number; // 1..10
  retentionImpactScore: number; // 1..10
  selected: boolean;
}

/** 3 alternative first-3-second openings designed for the reference `bathroom` video (v3.3 §11). */
export const BATHROOM_HOOK_ALTERNATIVES: readonly HookAlternativeOption[] = [
  {
    id: 'doorCloseReaction',
    titleTr: 'Kapı Kapanırken Kedi Yakın Çekim Tepkisi (Seçilen)',
    visualTr:
      'İlk karede kediye yakın çekim; insan banyo kapısını kapatır, kedi kulaklarını dikip şaşırarak tepki verir ve hemen kapıya doğru koşar.',
    scientificAccuracyScore: 10,
    retentionImpactScore: 9.5,
    selected: true,
  },
  {
    id: 'pawUnderDoorOpening',
    titleTr: 'Kapı Altından Uzanan Pati Yakın Çekimi',
    visualTr:
      'Kapalı banyo kapısının alt aralığından aniden beyaz kedi patisi uzanır ve merakla yoklar (2. sahneye taşınarak yükselen ritim oluşturuldu).',
    scientificAccuracyScore: 9.5,
    retentionImpactScore: 9.2,
    selected: false,
  },
  {
    id: 'hallwayShadowFollow',
    titleTr: 'Koridorda Gölge Gibi Takip',
    visualTr:
      'Geniş açı koridorda insan yürürken kedinin her adımda peşinden süzülmesi (4. sahnede takip kamerası olarak kullanıldı).',
    scientificAccuracyScore: 9.5,
    retentionImpactScore: 8.4,
    selected: false,
  },
] as const;

export function getHookMetadata(spec: VideoProjectSpec): HookMetadata {
  const type = selectHookTypeForProject(spec);
  const visualEventSummary =
    spec.id === 'bathroom'
      ? 'Kediye yakın çekim: insan banyo kapısını kapatır, kedi şaşırıp tepki verir ve hemen kapıya doğru yaklaşır (3 alternatif arasından seçildi).'
      : 'Kedi kum kabında sonuçsuz ıkınır; ıslak topak yoktur, sahip şaşırır.';

  return {
    type,
    labelTr: HOOK_LABELS_TR[type],
    firstMotionSec: 0.05,
    eventPeakSec: 1.35,
    hasLogoIntro: false,
    hasBlackFrameStart: false,
    showsHeroOnFrameZero: true,
    visualEventSummary,
  };
}

export function evaluateHookState(absTime: number): HookRuntimeState {
  const t = Math.max(0, absTime);
  const inHookWindow = t <= HOOK_WINDOW_SEC;
  const hookProgress = Math.min(1, t / HOOK_WINDOW_SEC);
  // Crisp initial motion already visible at 0.05s and completing first beat by 0.45s
  const kickRaw = Math.min(1, t / 0.45);
  const initialMotionKick = 1 - Math.pow(1 - kickRaw, 3);
  // Curiosity beat peaks near 1.5s inside the 3s hook
  const curiosityPulse = inHookWindow ? Math.max(0, Math.sin(((t - 0.3) / 2.5) * Math.PI)) : 0;

  return {
    inHookWindow,
    hookProgress,
    initialMotionKick,
    curiosityPulse,
    isActiveHook: inHookWindow,
  };
}

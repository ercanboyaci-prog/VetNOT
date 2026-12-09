import type { PhraseCue, SceneId, StoryBeatRole, VideoContentType } from './types';

/**
 * Vet Not — Story Engine v3.0
 * Enforces the 9-beat narrative arc (behavior first, scientific explanation second,
 * info cards only as supporting visual accents).
 */

export const CANONICAL_STORY_BEATS: ReadonlyArray<{
  role: StoryBeatRole;
  order: number;
  labelTr: string;
  showBehaviorFirst: boolean;
}> = [
  { role: 'hook', order: 1, labelTr: '1. Hook', showBehaviorFirst: true },
  { role: 'curiosityGap', order: 2, labelTr: '2. Merak Boşluğu', showBehaviorFirst: true },
  { role: 'firstExplanation', order: 3, labelTr: '3. İlk Açıklama', showBehaviorFirst: true },
  { role: 'visualProof', order: 4, labelTr: '4. Görsel Kanıt / Canlandırma', showBehaviorFirst: true },
  { role: 'secondExplanation', order: 5, labelTr: '5. İkinci Açıklama', showBehaviorFirst: true },
  { role: 'surprisingDetail', order: 6, labelTr: '6. Şaşırtıcı Detay', showBehaviorFirst: true },
  { role: 'conclusion', order: 7, labelTr: '7. Sonuç', showBehaviorFirst: true },
  { role: 'clinicalWarning', order: 8, labelTr: '8. Klinik Uyarı', showBehaviorFirst: false },
  { role: 'loopBridge', order: 9, labelTr: '9. Loop Bağlantısı', showBehaviorFirst: true },
];

const SCENE_STORY_MAP: Record<SceneId, StoryBeatRole> = {
  // Video 2: Bathroom (9 beats mapped 1:1 with T9 carrying brief clinical note + loop bridge)
  T1_DOOR_PEEK: 'hook',
  T2_THREE_INSTINCTS: 'curiosityGap',
  T3_TERRITORY_HOME: 'firstExplanation',
  T4_CLOSED_DOOR: 'visualProof',
  T5_SOCIAL_BOND: 'secondExplanation',
  T6_BATHROOM_APPEAL: 'surprisingDetail',
  T6B_FAUCET_WATER: 'surprisingDetail',
  T7_TRUST_SUMMARY: 'conclusion',
  T8_WATCH_CHANGES: 'clinicalWarning',
  T9_VET_CLOSING: 'loopBridge',

  // Video 3: Dog disease sensing (8-scene narrative)
  DD1_HOOK: 'hook',
  DD2_CURIOSITY: 'curiosityGap',
  DD3_OLFACTION: 'firstExplanation',
  DD4_VOCS: 'visualProof',
  DD5_STUDIES: 'surprisingDetail',
  DD6_BEHAVIOR_CUES: 'secondExplanation',
  DD7_PAYOFF: 'conclusion',
  DD8_CLINICAL_NOTE: 'loopBridge',

  // Video 4: Cat night watching (8-scene narrative)
  CN1_HOOK: 'hook',
  CN2_CURIOSITY: 'curiosityGap',
  CN3_CREPUSCULAR: 'firstExplanation',
  CN4_NIGHT_VISION: 'visualProof',
  CN5_BOND_SECURITY: 'secondExplanation',
  CN6_ROUTINE: 'surprisingDetail',
  CN7_PAYOFF: 'conclusion',
  CN8_CLINICAL_NOTE: 'loopBridge',

  // Video 5: Dog watching owner while pooping (8-scene narrative)
  DP1_HOOK: 'hook',
  DP2_CURIOSITY: 'curiosityGap',
  DP3_VULNERABILITY: 'firstExplanation',
  DP4_GUARD_CHECK: 'visualProof',
  DP5_SOCIAL_REF: 'secondExplanation',
  DP6_HABIT_REWARD: 'surprisingDetail',
  DP7_PAYOFF: 'conclusion',
  DP8_CLINICAL_NOTE: 'loopBridge',

  // Video 6: Cat 3 AM zoomies (6-scene tight narrative)
  CZ1_CLOCK_HOOK: 'hook',
  CZ2_HALLWAY_ZOOM: 'curiosityGap',
  CZ3_NOT_ANGRY: 'firstExplanation',
  CZ4_BIO_CLOCK: 'visualProof',
  CZ5_ENERGY_PLAY: 'secondExplanation',
  CZ6_ROUTINE_CLOSE: 'loopBridge',

  // Video 8: Cat bite then lick behavior (6-scene tight narrative)
  CBL1_HOOK: 'hook',
  CBL2_NOT_APOLOGY: 'curiosityGap',
  CBL3_ALLOGROOMING: 'firstExplanation',
  CBL4_OVERSTIMULATION: 'visualProof',
  CBL5_WARNING_SIGNS: 'clinicalWarning',
  CBL6_CLINICAL_NOTE: 'loopBridge',

  // Video 9: Cat purr myth & self-soothing frequency (7-scene narrative)
  CPM1_HOOK: 'hook',
  CPM2_MYTH_BREAK: 'curiosityGap',
  CPM3_HAPPY_PURR: 'firstExplanation',
  CPM4_STRESS_PAIN: 'surprisingDetail',
  CPM5_FREQUENCY_SCIENCE: 'visualProof',
  CPM6_CLINICAL_WARNING: 'clinicalWarning',
  CPM7_CLINICAL_NOTE: 'loopBridge',

  // Video 1: Urinary (emergency 10-scene narrative)
  S1_LITTER_STRAIN: 'hook',
  S2_CONSTIPATION_MYTH: 'curiosityGap',
  S3_EMERGENCY_CLINIC: 'clinicalWarning',
  S4_URETHRA_BLOCKAGE: 'firstExplanation',
  S5_BLADDER_DISTENSION: 'visualProof',
  S6_TIMELINE_TOXINS: 'surprisingDetail',
  S7_SIGNS_LITTER_VOCAL: 'secondExplanation',
  S8_SIGNS_LICK_HIDE: 'visualProof',
  S9_NO_MEDS_NO_PRESSURE: 'clinicalWarning',
  S10_CARRIER_VET_END: 'conclusion',
};

export function getStoryBeatForScene(sceneId: SceneId, explicit?: StoryBeatRole): StoryBeatRole {
  return explicit ?? SCENE_STORY_MAP[sceneId] ?? 'visualProof';
}

export function getStoryBeatLabelTr(role: StoryBeatRole): string {
  return CANONICAL_STORY_BEATS.find((b) => b.role === role)?.labelTr ?? role;
}

/** Editorial closing templates differentiated by video content type (v3.0 §13). */
export function getClosingTemplate(contentType: VideoContentType): {
  badgeTr: string;
  headlineTr: string;
  disclaimerTr: string;
  requiresUrgentVetCallout: boolean;
} {
  switch (contentType) {
    case 'emergency':
      return {
        badgeTr: 'ACİL VETERİNER DEĞERLENDİRMESİ',
        headlineTr: 'Vakit Kaybetmeden Kliniğe Başvurun',
        disclaimerTr:
          'Bu içerik bilgilendirme amaçlıdır. Acil belirtilerde gecikmeden veteriner hekime başvurun.',
        requiresUrgentVetCallout: true,
      };
    case 'healthIssue':
      return {
        badgeTr: 'KLİNİK KONTROL HATIRLATMASI',
        headlineTr: 'Belirtiler Sürerse Hekime Danışın',
        disclaimerTr:
          'Bu içerik genel bilgilendirme amaçlıdır; kesin tanı ve takip için veteriner hekiminize danışın.',
        requiresUrgentVetCallout: true,
      };
    case 'normalBehavior':
    default:
      return {
        badgeTr: 'GÜVEN & MERAK İŞARETİ',
        headlineTr: 'Ani Değişimde Hekiminize Danışın',
        disclaimerTr:
          'Genel bilgilendirme amaçlıdır; ani davranış değişiminde veteriner hekime danışın.',
        requiresUrgentVetCallout: false,
      };
  }
}

export function summarizeStoryArc(cues: PhraseCue[]): {
  beats: StoryBeatRole[];
  hasHook: boolean;
  hasVisualProof: boolean;
  hasClinicalBeat: boolean;
} {
  const beats = cues.map((c) => getStoryBeatForScene(c.sceneId, c.storyBeat));
  return {
    beats,
    hasHook: beats[0] === 'hook',
    hasVisualProof: beats.includes('visualProof'),
    hasClinicalBeat: beats.includes('clinicalWarning'),
  };
}

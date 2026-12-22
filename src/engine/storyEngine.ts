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

  // Video 10: Cat head pressing (clinical emergency 5-scene narrative)
  CHP1_HOOK: 'hook',
  CHP2_NEURO_SIGN: 'firstExplanation',
  CHP3_CAUSES: 'surprisingDetail',
  CHP4_VS_BUNTING: 'visualProof',
  CHP5_URGENT_VET: 'clinicalWarning',

  // Video 11: Tabby cat myth (7-scene narrative)
  CTM1_HOOK: 'hook',
  CTM2_MYTH_BREAK: 'curiosityGap',
  CTM3_M_MARK: 'surprisingDetail',
  CTM4_BREEDS: 'firstExplanation',
  CTM5_CAMOUFLAGE: 'visualProof',
  CTM6_CLINICAL_NOTE: 'clinicalWarning',
  CTM7_INTERACTIVE_CTA: 'loopBridge',

  // Video 12: Cat leg rubbing & scent marking (8-scene narrative)
  CLR1_HOOK: 'hook',
  CLR2_MYTH_BREAK: 'curiosityGap',
  CLR3_SCENT_GLANDS: 'firstExplanation',
  CLR4_SAFE_MARKING: 'visualProof',
  CLR5_DOOR_RETURN: 'secondExplanation',
  CLR6_FAMILY_BOND: 'conclusion',
  CLR7_CLINICAL_NOTE: 'clinicalWarning',
  CLR8_INTERACTIVE_CTA: 'loopBridge',

  // Video 13: Cat post-meal regurgitation / vomiting (8-scene narrative)
  CV1_HOOK: 'hook',
  CV2_FAST_EATING: 'firstExplanation',
  CV3_REGURG_VS_VOMIT: 'visualProof',
  CV4_OTHER_CAUSES: 'secondExplanation',
  CV5_SLOW_FEEDER: 'surprisingDetail',
  CV6_GRADUAL_CALM: 'conclusion',
  CV7_CLINICAL_WARNING: 'clinicalWarning',
  CV8_INTERACTIVE_CTA: 'loopBridge',

  // Video 14: Cat adoption checklist (8-scene narrative)
  CA1_HOOK: 'hook',
  CA2_HOME_PREP: 'firstExplanation',
  CA3_HOME_HAZARDS: 'surprisingDetail',
  CA4_FIRST_VET: 'visualProof',
  CA5_GRADUAL_INTRO: 'secondExplanation',
  CA6_BUDGET_CARE: 'conclusion',
  CA7_ADOPT_NOT_SHOP: 'clinicalWarning',
  CA8_INTERACTIVE_CTA: 'loopBridge',

  // Video 15: Cat feeding best practices (8-scene narrative)
  CF1_HOOK: 'hook',
  CF2_PORTION_AGE: 'firstExplanation',
  CF3_BOWL_LOCATION: 'visualProof',
  CF4_WATER_HYGIENE: 'secondExplanation',
  CF5_GRADUAL_CHANGE: 'surprisingDetail',
  CF6_NO_HUMAN_FOOD: 'conclusion',
  CF7_CLINICAL_WARNING: 'clinicalWarning',
  CF8_INTERACTIVE_CTA: 'loopBridge',

  // Video 16: Cat love signs (8-scene narrative)
  CLS1_HOOK: 'hook',
  CLS2_SLOW_BLINK: 'firstExplanation',
  CLS3_SCENT_RUB: 'visualProof',
  CLS4_TAIL_KNEAD: 'secondExplanation',
  CLS5_SLEEP_BELLY: 'surprisingDetail',
  CLS6_GREET_FOLLOW: 'conclusion',
  CLS7_CLINICAL_WARNING: 'clinicalWarning',
  CLS8_INTERACTIVE_CTA: 'loopBridge',

  // Video 17: Dog head tilt (7-scene narrative)
  DHT1_HOOK: 'hook',
  DHT2_SOUND_LOCALIZE: 'firstExplanation',
  DHT3_VISION_ANGLE: 'visualProof',
  DHT4_WORD_ATTENTION: 'secondExplanation',
  DHT5_PAYOFF: 'conclusion',
  DHT6_CLINICAL_WARNING: 'clinicalWarning',
  DHT7_INTERACTIVE_CTA: 'loopBridge',

  // Video 18: Cat nail trimming (6-part 20s quick guide)
  CNT1_HOOK: 'hook',
  CNT2_PAW_CLIPPER: 'firstExplanation',
  CNT3_QUICK_ANATOMY: 'visualProof',
  CNT4_INTERACTIVE_CTA: 'conclusion',
  CNT5_CLINICAL_SAFETY: 'clinicalWarning',
  CNT6_LOOP: 'loopBridge',

  // Video 19: Cat fall survival & righting reflex (6-scene physics + safety guide)
  CFS1_HOOK: 'hook',
  CFS2_RIGHTING_REFLEX: 'firstExplanation',
  CFS3_PARACHUTE_DRAG: 'secondExplanation',
  CFS4_PAW_ABSORPTION: 'visualProof',
  CFS5_SAFETY_NET_CLINIC: 'clinicalWarning',
  CFS6_INTERACTIVE_CTA: 'loopBridge',

  // Video 20: Cat eye watering & drop safety (6-scene medical + hygiene guide)
  CEW1_HOOK: 'hook',
  CEW2_DROP_RISK: 'firstExplanation',
  CEW3_CAUSES: 'secondExplanation',
  CEW4_SAFE_CLEAN: 'visualProof',
  CEW5_CLINICAL_WARNING: 'clinicalWarning',
  CEW6_INTERACTIVE_CTA: 'loopBridge',

  // Video 21: Cat onion & garlic toxicity (v3.6.4 6-scene emergency & prevention guide)
  COG1_HOOK: 'hook',
  COG2_TOXIC_MECHANISM: 'firstExplanation',
  COG3_CLINICAL_EMERGENCY: 'clinicalWarning',
  COG4_SAFE_PREVENTION: 'visualProof',
  COG5_COMMENT_CTA: 'conclusion',
  COG6_SERIES_BRIDGE: 'loopBridge',

  // Video 22: Cat daily tuna feeding risks (v3.6.4 6-scene nutrition & clinical guide)
  CTN1_HOOK: 'hook',
  CTN2_NUTRITION_RISK: 'firstExplanation',
  CTN3_CLINICAL_WARNING: 'clinicalWarning',
  CTN4_SAFE_PORTION: 'visualProof',
  CTN5_COMMENT_CTA: 'conclusion',
  CTN6_SERIES_BRIDGE: 'loopBridge',

  // Video 23: Cat lily toxicity (v3.6.4 6-scene clinical & prevention guide)
  ZMB1_HOOK: 'hook',
  ZMB2_MECHANISM: 'firstExplanation',
  ZMB3_CLINICAL_WARNING: 'clinicalWarning',
  ZMB4_SAFE_ACTION: 'visualProof',
  ZMB5_COMMENT_CTA: 'conclusion',
  ZMB6_SERIES_BRIDGE: 'loopBridge',

  // Video 24: Cat door-dashing (v3.6.4 8-scene behavior & safety guide)
  CDD1_HOOK: 'hook',
  CDD2_DONT_CHASE: 'curiosityGap',
  CDD3_METHOD1_TREAT: 'firstExplanation',
  CDD4_METHOD2_PLAY: 'secondExplanation',
  CDD5_METHOD3_BARRIER: 'visualProof',
  CDD6_CLINICAL_WARNING: 'clinicalWarning',
  CDD7_COMMENT_CTA: 'conclusion',
  CDD8_SERIES_BRIDGE: 'loopBridge',

  // Video 25: Cat litter box outside (v3.6.4 8-scene behavior & urinary triage guide)
  CLO1_HOOK: 'hook',
  CLO2_NO_PUNISHMENT: 'curiosityGap',
  CLO3_CAUSES: 'firstExplanation',
  CLO4_ATTENTION_SIGNS: 'clinicalWarning',
  CLO5_CALL_VET: 'clinicalWarning',
  CLO6_EMERGENCY: 'clinicalWarning',
  CLO7_COMMENT_CTA: 'conclusion',
  CLO8_SHARE_BRIDGE: 'loopBridge',

  // Video 26: Cat low energy / lethargy (v3.6.4 8-scene behavior & triage guide)
  CLE1_HOOK: 'hook',
  CLE2_HIDE_PAIN: 'curiosityGap',
  CLE3_NORMAL_VS_WARNING: 'firstExplanation',
  CLE4_FOUR_SIGNS: 'clinicalWarning',
  CLE5_CALL_VET: 'clinicalWarning',
  CLE6_COMMENT_CTA: 'conclusion',
  CLE7_EARLY_SAVES: 'visualProof',
  CLE8_SHARE_BRIDGE: 'loopBridge',

  // Video 27: Cat knows when owner comes home (8-scene behavior & hearing guide)
  CKA1_HOOK: 'hook',
  CKA2_SECRET: 'curiosityGap',
  CKA3_HEARING: 'firstExplanation',
  CKA4_ROUTINE: 'secondExplanation',
  CKA5_THREE_SOUNDS: 'visualProof',
  CKA6_NOT_COINCIDENCE: 'conclusion',
  CKA7_COMMENT_CTA: 'surprisingDetail',
  CKA8_FOLLOW_SHARE: 'loopBridge',

  // Video 28: Cat turns back to owner (8-scene behavior & trust guide)
  CTB1_HOOK: 'hook',
  CTB2_NOT_ANGRY: 'curiosityGap',
  CTB3_SAFE_SPACE: 'firstExplanation',
  CTB4_TRUST_SIGN: 'conclusion',
  CTB5_BLIND_SPOT: 'visualProof',
  CTB6_VET_WARNING: 'clinicalWarning',
  CTB7_COMMENT_CTA: 'surprisingDetail',
  CTB8_FOLLOW_SHARE: 'loopBridge',

  // Video 29: Cat Flehmen response / open mouth after sniffing (8-scene guide)
  CFR1_HOOK: 'hook',
  CFR2_NOT_DISGUST: 'curiosityGap',
  CFR3_CURIOSITY: 'curiosityGap',
  CFR4_SCENT_ORGAN: 'visualProof',
  CFR5_FLEHMEN_NAME: 'firstExplanation',
  CFR6_VET_WARNING: 'clinicalWarning',
  CFR7_COMMENT_CTA: 'surprisingDetail',
  CFR8_FOLLOW_SHARE: 'loopBridge',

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

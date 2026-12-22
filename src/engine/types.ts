export type VideoProjectId = 'catFlehmenResponse' | 'catTurnsBack' | 'catKnowsArrival' | 'catLowEnergy' | 'catLitterOutside' | 'catDoorDash' | 'catLilyToxic' | 'catDailyTuna' | 'catOnionGarlic' | 'catEyeWatering' | 'catFallSurvival' | 'catNailTrim' | 'dogHeadTilt' | 'catLoveSigns' | 'catFeeding' | 'catAdoption' | 'catPostMealVomit' | 'catLegRubbing' | 'catTabbyMyth' | 'catHeadPressing' | 'catPurrMyth' | 'catBiteLick' | 'catZoomies' | 'dogPoopWatch' | 'catNightWatch' | 'dogDisease' | 'bathroom' | 'urinary';

export type UrinarySceneId =
  | 'S1_LITTER_STRAIN'
  | 'S2_CONSTIPATION_MYTH'
  | 'S3_EMERGENCY_CLINIC'
  | 'S4_URETHRA_BLOCKAGE'
  | 'S5_BLADDER_DISTENSION'
  | 'S6_TIMELINE_TOXINS'
  | 'S7_SIGNS_LITTER_VOCAL'
  | 'S8_SIGNS_LICK_HIDE'
  | 'S9_NO_MEDS_NO_PRESSURE'
  | 'S10_CARRIER_VET_END';

export type BathroomSceneId =
  | 'T1_DOOR_PEEK'
  | 'T2_THREE_INSTINCTS'
  | 'T3_TERRITORY_HOME'
  | 'T4_CLOSED_DOOR'
  | 'T5_SOCIAL_BOND'
  | 'T6_BATHROOM_APPEAL'
  | 'T6B_FAUCET_WATER'
  | 'T7_TRUST_SUMMARY'
  | 'T8_WATCH_CHANGES'
  | 'T9_VET_CLOSING';

export type DogDiseaseSceneId =
  | 'DD1_HOOK'
  | 'DD2_CURIOSITY'
  | 'DD3_OLFACTION'
  | 'DD4_VOCS'
  | 'DD5_STUDIES'
  | 'DD6_BEHAVIOR_CUES'
  | 'DD7_PAYOFF'
  | 'DD8_CLINICAL_NOTE';

export type CatNightWatchSceneId =
  | 'CN1_HOOK'
  | 'CN2_CURIOSITY'
  | 'CN3_CREPUSCULAR'
  | 'CN4_NIGHT_VISION'
  | 'CN5_BOND_SECURITY'
  | 'CN6_ROUTINE'
  | 'CN7_PAYOFF'
  | 'CN8_CLINICAL_NOTE';

export type DogPoopWatchSceneId =
  | 'DP1_HOOK'
  | 'DP2_CURIOSITY'
  | 'DP3_VULNERABILITY'
  | 'DP4_GUARD_CHECK'
  | 'DP5_SOCIAL_REF'
  | 'DP6_HABIT_REWARD'
  | 'DP7_PAYOFF'
  | 'DP8_CLINICAL_NOTE';

export type CatZoomiesSceneId =
  | 'CZ1_CLOCK_HOOK'
  | 'CZ2_HALLWAY_ZOOM'
  | 'CZ3_NOT_ANGRY'
  | 'CZ4_BIO_CLOCK'
  | 'CZ5_ENERGY_PLAY'
  | 'CZ6_ROUTINE_CLOSE';

export type CatBiteLickSceneId =
  | 'CBL1_HOOK'
  | 'CBL2_NOT_APOLOGY'
  | 'CBL3_ALLOGROOMING'
  | 'CBL4_OVERSTIMULATION'
  | 'CBL5_WARNING_SIGNS'
  | 'CBL6_CLINICAL_NOTE';

export type CatPurrMythSceneId =
  | 'CPM1_HOOK'
  | 'CPM2_MYTH_BREAK'
  | 'CPM3_HAPPY_PURR'
  | 'CPM4_STRESS_PAIN'
  | 'CPM5_FREQUENCY_SCIENCE'
  | 'CPM6_CLINICAL_WARNING'
  | 'CPM7_CLINICAL_NOTE';

export type CatHeadPressingSceneId =
  | 'CHP1_HOOK'
  | 'CHP2_NEURO_SIGN'
  | 'CHP3_CAUSES'
  | 'CHP4_VS_BUNTING'
  | 'CHP5_URGENT_VET';

export type CatTabbyMythSceneId =
  | 'CTM1_HOOK'
  | 'CTM2_MYTH_BREAK'
  | 'CTM3_M_MARK'
  | 'CTM4_BREEDS'
  | 'CTM5_CAMOUFLAGE'
  | 'CTM6_CLINICAL_NOTE'
  | 'CTM7_INTERACTIVE_CTA';

export type CatLegRubbingSceneId =
  | 'CLR1_HOOK'
  | 'CLR2_MYTH_BREAK'
  | 'CLR3_SCENT_GLANDS'
  | 'CLR4_SAFE_MARKING'
  | 'CLR5_DOOR_RETURN'
  | 'CLR6_FAMILY_BOND'
  | 'CLR7_CLINICAL_NOTE'
  | 'CLR8_INTERACTIVE_CTA';

export type CatPostMealVomitSceneId =
  | 'CV1_HOOK'
  | 'CV2_FAST_EATING'
  | 'CV3_REGURG_VS_VOMIT'
  | 'CV4_OTHER_CAUSES'
  | 'CV5_SLOW_FEEDER'
  | 'CV6_GRADUAL_CALM'
  | 'CV7_CLINICAL_WARNING'
  | 'CV8_INTERACTIVE_CTA';

export type CatAdoptionSceneId =
  | 'CA1_HOOK'
  | 'CA2_HOME_PREP'
  | 'CA3_HOME_HAZARDS'
  | 'CA4_FIRST_VET'
  | 'CA5_GRADUAL_INTRO'
  | 'CA6_BUDGET_CARE'
  | 'CA7_ADOPT_NOT_SHOP'
  | 'CA8_INTERACTIVE_CTA';

export type CatFeedingSceneId =
  | 'CF1_HOOK'
  | 'CF2_PORTION_AGE'
  | 'CF3_BOWL_LOCATION'
  | 'CF4_WATER_HYGIENE'
  | 'CF5_GRADUAL_CHANGE'
  | 'CF6_NO_HUMAN_FOOD'
  | 'CF7_CLINICAL_WARNING'
  | 'CF8_INTERACTIVE_CTA';

export type CatLoveSignsSceneId =
  | 'CLS1_HOOK'
  | 'CLS2_SLOW_BLINK'
  | 'CLS3_SCENT_RUB'
  | 'CLS4_TAIL_KNEAD'
  | 'CLS5_SLEEP_BELLY'
  | 'CLS6_GREET_FOLLOW'
  | 'CLS7_CLINICAL_WARNING'
  | 'CLS8_INTERACTIVE_CTA';

export type DogHeadTiltSceneId =
  | 'DHT1_HOOK'
  | 'DHT2_SOUND_LOCALIZE'
  | 'DHT3_VISION_ANGLE'
  | 'DHT4_WORD_ATTENTION'
  | 'DHT5_PAYOFF'
  | 'DHT6_CLINICAL_WARNING'
  | 'DHT7_INTERACTIVE_CTA';

export type CatNailTrimSceneId =
  | 'CNT1_HOOK'
  | 'CNT2_PAW_CLIPPER'
  | 'CNT3_QUICK_ANATOMY'
  | 'CNT4_INTERACTIVE_CTA'
  | 'CNT5_CLINICAL_SAFETY'
  | 'CNT6_LOOP';

export type CatFallSurvivalSceneId =
  | 'CFS1_HOOK'
  | 'CFS2_RIGHTING_REFLEX'
  | 'CFS3_PARACHUTE_DRAG'
  | 'CFS4_PAW_ABSORPTION'
  | 'CFS5_SAFETY_NET_CLINIC'
  | 'CFS6_INTERACTIVE_CTA';

export type CatEyeWateringSceneId =
  | 'CEW1_HOOK'
  | 'CEW2_DROP_RISK'
  | 'CEW3_CAUSES'
  | 'CEW4_SAFE_CLEAN'
  | 'CEW5_CLINICAL_WARNING'
  | 'CEW6_INTERACTIVE_CTA';

export type CatOnionGarlicSceneId =
  | 'COG1_HOOK'
  | 'COG2_TOXIC_MECHANISM'
  | 'COG3_CLINICAL_EMERGENCY'
  | 'COG4_SAFE_PREVENTION'
  | 'COG5_COMMENT_CTA'
  | 'COG6_SERIES_BRIDGE';

export type CatDailyTunaSceneId =
  | 'CTN1_HOOK'
  | 'CTN2_NUTRITION_RISK'
  | 'CTN3_CLINICAL_WARNING'
  | 'CTN4_SAFE_PORTION'
  | 'CTN5_COMMENT_CTA'
  | 'CTN6_SERIES_BRIDGE';

export type CatLilyToxicSceneId =
  | 'ZMB1_HOOK'
  | 'ZMB2_MECHANISM'
  | 'ZMB3_CLINICAL_WARNING'
  | 'ZMB4_SAFE_ACTION'
  | 'ZMB5_COMMENT_CTA'
  | 'ZMB6_SERIES_BRIDGE';

export type CatDoorDashSceneId =
  | 'CDD1_HOOK'
  | 'CDD2_DONT_CHASE'
  | 'CDD3_METHOD1_TREAT'
  | 'CDD4_METHOD2_PLAY'
  | 'CDD5_METHOD3_BARRIER'
  | 'CDD6_CLINICAL_WARNING'
  | 'CDD7_COMMENT_CTA'
  | 'CDD8_SERIES_BRIDGE';

export type CatLitterOutsideSceneId =
  | 'CLO1_HOOK'
  | 'CLO2_NO_PUNISHMENT'
  | 'CLO3_CAUSES'
  | 'CLO4_ATTENTION_SIGNS'
  | 'CLO5_CALL_VET'
  | 'CLO6_EMERGENCY'
  | 'CLO7_COMMENT_CTA'
  | 'CLO8_SHARE_BRIDGE';

export type CatLowEnergySceneId =
  | 'CLE1_HOOK'
  | 'CLE2_HIDE_PAIN'
  | 'CLE3_NORMAL_VS_WARNING'
  | 'CLE4_FOUR_SIGNS'
  | 'CLE5_CALL_VET'
  | 'CLE6_COMMENT_CTA'
  | 'CLE7_EARLY_SAVES'
  | 'CLE8_SHARE_BRIDGE';

export type CatKnowsArrivalSceneId =
  | 'CKA1_HOOK'
  | 'CKA2_SECRET'
  | 'CKA3_HEARING'
  | 'CKA4_ROUTINE'
  | 'CKA5_THREE_SOUNDS'
  | 'CKA6_NOT_COINCIDENCE'
  | 'CKA7_COMMENT_CTA'
  | 'CKA8_FOLLOW_SHARE';

export type CatTurnsBackSceneId =
  | 'CTB1_HOOK'
  | 'CTB2_NOT_ANGRY'
  | 'CTB3_SAFE_SPACE'
  | 'CTB4_TRUST_SIGN'
  | 'CTB5_BLIND_SPOT'
  | 'CTB6_VET_WARNING'
  | 'CTB7_COMMENT_CTA'
  | 'CTB8_FOLLOW_SHARE';

export type CatFlehmenResponseSceneId =
  | 'CFR1_HOOK'
  | 'CFR2_NOT_DISGUST'
  | 'CFR3_CURIOSITY'
  | 'CFR4_SCENT_ORGAN'
  | 'CFR5_FLEHMEN_NAME'
  | 'CFR6_VET_WARNING'
  | 'CFR7_COMMENT_CTA'
  | 'CFR8_FOLLOW_SHARE';

/** 8 facial expressions supported by Vet Not v3.3 Facial Expression System. */
export type FacialExpression =
  | 'curiosity'
  | 'surprise'
  | 'happiness'
  | 'relaxed'
  | 'worry'
  | 'fear'
  | 'alert'
  | 'discomfort';

/** Story-driven scene transitions supported by Vet Not v3.3 & v3.4. */
export type SceneTransitionType =
  | 'cleanCut'
  | 'matchCut'
  | 'doorWipe'
  | 'objectWipe'
  | 'cameraPush'
  | 'maskReveal'
  | 'focusTransition'
  // v3.4 Signature Transitions
  | 'pawReveal'
  | 'scientificFocusZoom'
  | 'anatomicalReveal'
  | 'softMask'
  | 'cameraContinuation';

export type SceneId =
  | UrinarySceneId
  | BathroomSceneId
  | DogDiseaseSceneId
  | CatNightWatchSceneId
  | DogPoopWatchSceneId
  | CatZoomiesSceneId
  | CatBiteLickSceneId
  | CatPurrMythSceneId
  | CatHeadPressingSceneId
  | CatTabbyMythSceneId
  | CatLegRubbingSceneId
  | CatPostMealVomitSceneId
  | CatAdoptionSceneId
  | CatFeedingSceneId
  | CatLoveSignsSceneId
  | DogHeadTiltSceneId
  | CatNailTrimSceneId
  | CatFallSurvivalSceneId
  | CatEyeWateringSceneId
  | CatOnionGarlicSceneId
  | CatDailyTunaSceneId
  | CatLilyToxicSceneId
  | CatDoorDashSceneId
  | CatLitterOutsideSceneId
  | CatLowEnergySceneId
  | CatKnowsArrivalSceneId
  | CatTurnsBackSceneId
  | CatFlehmenResponseSceneId;

export type TimingSource = 'measured' | 'estimated' | 'manual' | 'alignment';

/** Editorial classification determining closing template & clinical safety rules (v3.0). */
export type VideoContentType = 'normalBehavior' | 'healthIssue' | 'emergency';

/** First-3-second hook archetype supported by Hook Engine v3.0. */
export type HookType =
  | 'curiosity'
  | 'relatableSituation'
  | 'surprisingBehavior'
  | 'mythVsFact'
  | 'visualQuestion'
  | 'clinicalWarning';

/** Optional ElevenLabs word-level alignment timestamp (seconds, relative to video start). */
export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

/** 9-beat narrative structure roles for Story Engine v3.0. */
export type StoryBeatRole =
  | 'hook'
  | 'curiosityGap'
  | 'firstExplanation'
  | 'visualProof'
  | 'secondExplanation'
  | 'surprisingDetail'
  | 'conclusion'
  | 'clinicalWarning'
  | 'loopBridge';

export interface PhraseCue {
  id: string;
  sceneId: SceneId;
  index: number;
  start: number;
  end: number;
  text: string;
  keyword: string;
  location: string;
  cameraNote: string;
  sfxLabel: string;
  timingSource: TimingSource;
  /** Optional ElevenLabs alignment / word-level timestamps (preferred when available). */
  wordTimestamps?: WordTimestamp[];
  /** Optional explicit story beat role override. */
  storyBeat?: StoryBeatRole;
}

export interface VideoSourceRef {
  title: string;
  detail: string;
}

export interface YouTubePublishMetadata {
  title: string;
  hook: string;
  description: string;
  pinnedComment: string;
  hashtags: string[];
}

export interface VideoProjectSpec {
  id: VideoProjectId;
  shortLabel: string;
  title: string;
  hookTitle: string;
  category: string;
  audioUrl: string;
  audioFileName: string;
  duration: number;
  slug: string;
  cues: PhraseCue[];
  sources: VideoSourceRef[];
  disclaimer: string;
  /** v3.0 editorial safety classification (defaults inferred if omitted). */
  contentType?: VideoContentType;
  /** v3.0 hook archetype (auto-selected if omitted). */
  hookType?: HookType;
  /** v3.0 whether the final scene links visually/auditorily back to frame 0. */
  loopable?: boolean;
  /** Ready-to-copy YouTube Shorts publishing package shown at the end of every video. */
  youtube?: YouTubePublishMetadata;
  /** v3.6.4 Kanal Verisi Optimizasyonu kuralları (yeni projelerde true, arşiv projelerde false/undefined). */
  channelDataRules?: boolean;
  /** v3.6.4 bilgilendirme bandı konumu ('top' = üst sabit rozet, 'bottom' = arşiv alt bant). */
  disclaimerPosition?: 'top' | 'bottom';
  /** v3.6.4 seri kimliği ve bölüm numarası (örn. 'kedi-goz-sagligi', 1). */
  seriesId?: string;
  seriesIndex?: number;
}

export interface AudioAnalysisResult {
  duration: number;
  sampleRate: number;
  rmsEnvelope: number[]; // 10ms RMS windows normalized 0..1
  noiseFloor: number;
  speechThreshold: number;
  speechIntervals: Array<{ start: number; end: number }>;
}

export type VideoFontPreset =
  | 'rounded'
  | 'sans'
  | 'poppins'
  | 'montserrat'
  | 'rubik'
  | 'inter'
  | 'condensed'
  | 'serif';
export type VideoLabelStyle = 'card' | 'soft' | 'outline';
export type VideoTextCase = 'natural' | 'upper' | 'title' | 'lower';
export type SubtitleAnimationMode = 'semanticKinetic' | 'karaoke' | 'reveal' | 'static';
export type SubtitleAppearance = 'outlined' | 'capsule' | 'softBand';
export type SubtitlePosition = 'bottom' | 'middle' | 'top';
export type SubtitleWordsPerBlock = 2 | 3 | 4 | 6 | 8;

/** 5-level Alignment Fallback Hierarchy status (v3.5). Never misreport fallback as verified alignment. */
export type AlignmentSourceStatus =
  | 'provider_alignment'
  | 'forced_alignment'
  | 'local_word_alignment'
  | 'estimated_sentence_alignment'
  | 'estimated_word_fallback';

/** Word role classification used by semanticKinetic typography (v3.5). */
export type SemanticWordRole =
  | 'keyInfo'
  | 'scientificTerm'
  | 'positiveOutcome'
  | 'clinicalDanger'
  | 'connector'
  | 'helper'
  | 'normal';

/** 7-stage animation cue lifecycle compatible with interactionPhysics.ts (v3.5). */
export type AnimationCuePhase =
  | 'prepare'
  | 'start'
  | 'contact'
  | 'peak'
  | 'hold'
  | 'release'
  | 'settle';

/** 15 deterministic Foley / audio event categories (v3.5). */
export type FoleyCategory =
  | 'doorOpen'
  | 'doorClose'
  | 'doorHandle'
  | 'pawTap'
  | 'walkStep'
  | 'runStep'
  | 'jump'
  | 'land'
  | 'waterDrop'
  | 'runningWater'
  | 'foodBowl'
  | 'litterContact'
  | 'clinicAmbience'
  | 'softTransition'
  | 'scientificAccent'
  | 'nailCrack'
  | 'whooshPop'
  | 'scissorSnip';

/** 8 smart background music atmospheres (v3.5). */
export type MusicAtmosphere =
  | 'curious'
  | 'warm'
  | 'playful'
  | 'scientific'
  | 'calm'
  | 'emotional'
  | 'clinical'
  | 'urgent';

/** Semantic audio-visual event linking a spoken phrase to real animation, camera & Foley cues (v3.5). */
export interface SemanticEvent {
  eventId: string;
  sceneId: SceneId;
  spokenPhrase: string;
  startTime: number;
  endTime: number;
  keyword: string;
  semanticAction: string;
  targetCharacter: 'cat' | 'owner' | 'vet' | 'both' | 'environment';
  targetObject: string;
  interactionAnchor?: string;
  animationType: string;
  expressionType: FacialExpression;
  cameraAction: string;
  scientificGraphic?: string;
  soundEffect?: FoleyCategory;
  priority: 'high' | 'medium' | 'low';
  /** Expected visual contact/peak time in seconds (relative to video start). */
  expectedContactTime: number;
  /** Actual renderer animation start time in seconds. */
  actualAnimStartTime: number;
  /** Actual renderer contact/peak time in seconds. */
  actualContactTime: number;
  /** Acceptable sync tolerance for this event's nature (seconds). */
  toleranceSec: number;
}

export interface TextStyleSettings {
  fontPreset: VideoFontPreset;
  fontWeight?: number; // 400 .. 900 (step 100)
  labelStyle: VideoLabelStyle;
  textCase: VideoTextCase;
  textScale: number; // 0.9 .. 1.15
  subtitleAnim?: SubtitleAnimationMode;
  subtitleAppearance?: SubtitleAppearance;
  subtitleOutlineWidth?: number; // 8 .. 28 px for 'outlined' mode
  subtitleFontPreset?: 'inherit' | VideoFontPreset;
  subtitleTextCase?: 'inherit' | VideoTextCase;
  subtitleFontSize?: number; // 42 .. 88 px
  subtitlePosition?: SubtitlePosition;
  subtitleWordsPerBlock?: SubtitleWordsPerBlock;
  subtitleAccentColor?: string;
  /** v3.6.4 Stüdyo alt yazı dikey konum kaydırıcısı (1150–1400 px; tanımlı değilse kurala göre varsayılan). */
  subtitleY?: number;
}

export const DEFAULT_TEXT_STYLE: TextStyleSettings = {
  fontPreset: 'rounded',
  fontWeight: 900,
  labelStyle: 'card',
  textCase: 'natural',
  textScale: 1.0,
  subtitleAnim: 'karaoke',
  subtitleAppearance: 'outlined',
  subtitleOutlineWidth: 15,
  subtitleFontPreset: 'poppins',
  subtitleTextCase: 'lower',
  subtitleFontSize: 58,
  subtitlePosition: 'bottom',
  subtitleWordsPerBlock: 3,
  subtitleAccentColor: '#FBBF24',
};

export type SceneTimingMode = 'v36_legacy' | 'v37_cue_relative';

export type CharacterDirectionMode = 'v36_legacy' | 'v37_directional';

export interface RenderOptions {
  showSubtitles: boolean;
  showSafeGuides: boolean;
  cues: PhraseCue[];
  duration: number;
  textStyle?: TextStyleSettings;
  channelDataRules?: boolean;
  disclaimerPosition?: 'top' | 'bottom';
  disclaimerText?: string;
  /** M1 opt-in V3.7 cue-relative timing mode. Defaults to 'v36_legacy' for exact V3.6 parity. */
  timingMode?: SceneTimingMode;
  /** M2 opt-in V3.7 multi-directional cat rendering mode. Defaults to 'v36_legacy'. */
  characterDirectionMode?: CharacterDirectionMode;
  /** Optional deterministic frame rate used for canonical frameIndex (defaults to 30). */
  fps?: number;
}

export type QualityCheckStatus = 'pass' | 'warn' | 'fail';

export interface QualityCheckItem {
  id: string;
  label: string;
  status: QualityCheckStatus;
  detail: string;
  metric?: string | number;
}

export interface QualityControlReport {
  engineVersion: string;
  projectId: VideoProjectId;
  slug: string;
  title: string;
  generatedAt: string;
  contentType: VideoContentType;
  hookType: HookType;
  loopable: boolean;
  durationSec: number;
  frameCount: number;
  fps: number;
  summary: {
    total: number;
    passed: number;
    warnings: number;
    failed: number;
    readyForRender: boolean;
  };
  checks: QualityCheckItem[];
  /** v3.6.4 Kanal Verisi Optimizasyonu (yalnızca uyarı katmanı — readyForRender'ı değiştirmez). */
  channelDataChecks?: QualityCheckItem[];
}

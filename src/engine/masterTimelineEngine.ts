import type {
  AlignmentSourceStatus,
  AnimationCuePhase,
  FacialExpression,
  FoleyCategory,
  MusicAtmosphere,
  PhraseCue,
  SceneId,
  SceneTimingMode,
  SceneTransitionType,
  SemanticEvent,
  VideoProjectSpec,
} from './types';

/**
 * Vet Not v3.5 — Master Timeline, Semantic Synchronization & Animation Cue Engine
 *
 * Single deterministic source of truth for preview, offline HTML, and MP4 render.
 * Supports all 11 parallel channels driven strictly by narration time `t` (NEVER wall-clock).
 */

export interface TimelineTrackItem<T = Record<string, unknown>> {
  id: string;
  sceneId: SceneId;
  startTime: number;
  endTime: number;
  payload: T;
}

export interface FoleyTimelineEvent {
  id: string;
  sceneId: SceneId;
  category: FoleyCategory;
  timeSec: number;
  durationSec: number;
  gain: number;
  anchor?: string;
  reasonTr: string;
}

export interface MasterTimeline {
  engineVersion: '3.5';
  videoId: string;
  durationSec: number;
  fps: number;
  alignmentStatus: AlignmentSourceStatus;
  tracks: {
    narration: TimelineTrackItem<{ audioUrl: string; playbackRate: 1.0 }>[];
    subtitle: TimelineTrackItem<{ cueId: string; text: string; keyword: string }>[];
    characterAnimation: TimelineTrackItem<{
      character: 'cat' | 'owner' | 'vet' | 'both';
      animation: string;
      anchor?: string;
      phaseTimes: AnimationCueSchedule;
    }>[];
    facialExpression: TimelineTrackItem<{
      character: 'cat' | 'owner' | 'vet';
      expression: FacialExpression;
    }>[];
    camera: TimelineTrackItem<{ action: string; focusKeyword: string }>[];
    environmentAnimation: TimelineTrackItem<{ target: string; action: string }>[];
    scientificGraphics: TimelineTrackItem<{ graphic: string; labelTr: string }>[];
    transition: TimelineTrackItem<{ type: SceneTransitionType }>[];
    soundEffects: FoleyTimelineEvent[];
    backgroundMusic: TimelineTrackItem<{
      atmosphere: MusicAtmosphere;
      targetOffsetDb: number;
      duckingEnabled: boolean;
    }>[];
    clinicalWarning: TimelineTrackItem<{ severity: 'info' | 'caution' | 'emergency'; text: string }>[];
  };
  semanticEvents: SemanticEvent[];
}

export interface AnimationCueSchedule {
  prepare: number;
  start: number;
  contact: number;
  peak: number;
  hold: number;
  release: number;
  settle: number;
}

/**
 * Evaluates which of the 7 deterministic animation cue phases is active at video time `t`,
 * plus normalized local progress [0..1] inside that phase.
 */
export function evaluateAnimationCuePhase(
  schedule: AnimationCueSchedule,
  t: number
): { phase: AnimationCuePhase; phaseProgress: number; isInContact: boolean } {
  const ordered: Array<[AnimationCuePhase, number, number]> = [
    ['prepare', schedule.prepare, schedule.start],
    ['start', schedule.start, schedule.contact],
    ['contact', schedule.contact, schedule.peak],
    ['peak', schedule.peak, schedule.hold],
    ['hold', schedule.hold, schedule.release],
    ['release', schedule.release, schedule.settle],
  ];
  for (const [phase, s, e] of ordered) {
    if (t >= s && t < e) {
      const p = e > s ? (t - s) / (e - s) : 1;
      return {
        phase,
        phaseProgress: Math.max(0, Math.min(1, p)),
        isInContact: phase === 'contact' || phase === 'peak' || phase === 'hold',
      };
    }
  }
  if (t < schedule.prepare) {
    return { phase: 'prepare', phaseProgress: 0, isInContact: false };
  }
  return { phase: 'settle', phaseProgress: 1, isInContact: false };
}

/**
 * Builds 12 semantic audio-visual events for the `bathroom` reference video,
 * anchored to actual spoken phrase windows (FFmpeg silencedetect verified clauses)
 * and actual `bathroomRenderer.ts` animation phase equations.
 */
export const BATHROOM_SEMANTIC_EVENTS: SemanticEvent[] = [
  {
    eventId: 'ev-t1-door-close',
    sceneId: 'T1_DOOR_PEEK',
    spokenPhrase: 'Kapıyı kapattığınız an',
    startTime: 0.0,
    endTime: 1.45,
    keyword: 'kapıyı kapattığınız',
    semanticAction: 'closeDoorWithIK',
    targetCharacter: 'owner',
    targetObject: 'bathroomDoor',
    interactionAnchor: 'doorHandle',
    animationType: 'doorHandleGripAndClose',
    expressionType: 'curiosity',
    cameraAction: 'focusZoom(1.07→1.19)',
    soundEffect: 'doorHandle',
    priority: 'high',
    expectedContactTime: 0.52,
    actualAnimStartTime: 0.0,
    actualContactTime: 0.55,
    toleranceSec: 0.25,
  },
  {
    eventId: 'ev-t1-cat-approach',
    sceneId: 'T1_DOOR_PEEK',
    spokenPhrase: 'kediniz tuvalete peşinizden mi geliyor?',
    startTime: 1.45,
    endTime: 3.315,
    keyword: 'peşinizden',
    semanticAction: 'catFollowAndReach',
    targetCharacter: 'cat',
    targetObject: 'bathroomDoor',
    interactionAnchor: 'doorHandle',
    animationType: 'runCycle→pawReach',
    expressionType: 'curiosity',
    cameraAction: 'focusZoomHold',
    soundEffect: 'pawTap',
    priority: 'high',
    expectedContactTime: 2.35,
    actualAnimStartTime: 1.42,
    actualContactTime: 2.41,
    toleranceSec: 0.28,
  },
  {
    eventId: 'ev-t2-under-door-paw',
    sceneId: 'T2_THREE_INSTINCTS',
    spokenPhrase: 'Bu davranışın arkasında üç doğal içgüdü vardır.',
    startTime: 5.017,
    endTime: 7.651,
    keyword: 'üç doğal içgüdü',
    semanticAction: 'underDoorPawSweep',
    targetCharacter: 'cat',
    targetObject: 'bathroomDoor',
    interactionAnchor: 'doorBottom',
    animationType: 'underDoorReachingPaw',
    expressionType: 'curiosity',
    cameraAction: 'lowAngle(1.04→1.14)',
    soundEffect: 'pawTap',
    priority: 'high',
    expectedContactTime: 5.2,
    actualAnimStartTime: 3.55,
    actualContactTime: 5.12,
    toleranceSec: 0.30,
  },
  {
    eventId: 'ev-t3-territory-map',
    sceneId: 'T3_TERRITORY_HOME',
    spokenPhrase: 'İlki, bölge hissidir.',
    startTime: 8.112,
    endTime: 9.614,
    keyword: 'bölge hissidir',
    semanticAction: 'revealTerritoryMap',
    targetCharacter: 'cat',
    targetObject: 'livingRoom',
    interactionAnchor: 'floorContact',
    animationType: 'walkCycle',
    expressionType: 'curiosity',
    cameraAction: 'pan(-44→+44)',
    scientificGraphic: 'territoryMapOverlay',
    soundEffect: 'scientificAccent',
    priority: 'high',
    expectedContactTime: 8.75,
    actualAnimStartTime: 7.88,
    actualContactTime: 8.70,
    toleranceSec: 0.30,
  },
  {
    eventId: 'ev-t3-scent-patrol',
    sceneId: 'T3_TERRITORY_HOME',
    spokenPhrase: 'Kediler evi tamamen kendi güvenli alanları sayar.',
    startTime: 10.156,
    endTime: 13.054,
    keyword: 'güvenli alanları',
    semanticAction: 'sniffAndMarkTerritory',
    targetCharacter: 'cat',
    targetObject: 'bathroomDoor',
    interactionAnchor: 'floorContact',
    animationType: 'sniff→headTilt',
    expressionType: 'alert',
    cameraAction: 'panContinue',
    scientificGraphic: 'scentParticles',
    soundEffect: 'walkStep',
    priority: 'medium',
    expectedContactTime: 10.65,
    actualAnimStartTime: 10.47,
    actualContactTime: 10.75,
    toleranceSec: 0.35,
  },
  {
    eventId: 'ev-t4-closed-door-check',
    sceneId: 'T4_CLOSED_DOOR',
    spokenPhrase: 'Kapalı bir kapı ise göremedikleri ve kontrol edemedikleri bir oda demektir.',
    startTime: 13.49,
    endTime: 17.628,
    keyword: 'kapalı bir kapı',
    semanticAction: 'followToClosedDoor',
    targetCharacter: 'both',
    targetObject: 'bathroomDoor',
    interactionAnchor: 'doorHandle',
    animationType: 'walkCycle→doorClose',
    expressionType: 'curiosity',
    cameraAction: 'followCharacter',
    scientificGraphic: 'neuralSignal',
    soundEffect: 'doorClose',
    priority: 'high',
    expectedContactTime: 16.55,
    actualAnimStartTime: 13.27,
    actualContactTime: 16.48,
    toleranceSec: 0.30,
  },
  {
    eventId: 'ev-t5-social-bond-pet',
    sceneId: 'T5_SOCIAL_BOND',
    spokenPhrase: 'Yanınızda durarak, gözleriyle size bakarak size olan güvenlerini gösterirler.',
    startTime: 20.3,
    endTime: 24.763,
    keyword: 'güvenlerini',
    semanticAction: 'foregroundPettingIK',
    targetCharacter: 'both',
    targetObject: 'catHead',
    interactionAnchor: 'catHead',
    animationType: 'bendDownAndPet',
    expressionType: 'happiness',
    cameraAction: 'ruleOfThirdsSoftZoom',
    scientificGraphic: 'soundWave',
    soundEffect: 'scientificAccent',
    priority: 'high',
    expectedContactTime: 20.6,
    actualAnimStartTime: 19.65,
    actualContactTime: 20.55,
    toleranceSec: 0.30,
  },
  {
    eventId: 'ev-t6-cool-tiles',
    sceneId: 'T6_BATHROOM_APPEAL',
    spokenPhrase: 'Serin fayanslar,',
    startTime: 27.374,
    endTime: 28.461,
    keyword: 'serin fayanslar',
    semanticAction: 'lieDownOnCoolTiles',
    targetCharacter: 'cat',
    targetObject: 'bathroomTileFloor',
    interactionAnchor: 'floorContact',
    animationType: 'stretch→lieDown',
    expressionType: 'relaxed',
    cameraAction: 'eyeLevel(1.06→1.21)',
    scientificGraphic: 'temperatureMap',
    soundEffect: 'pawTap',
    priority: 'high',
    expectedContactTime: 26.85,
    actualAnimStartTime: 26.63,
    actualContactTime: 26.90,
    toleranceSec: 0.35,
  },
  {
    eventId: 'ev-t6b-faucet-stream',
    sceneId: 'T6B_FAUCET_WATER',
    spokenPhrase: 'akan su sesleri',
    startTime: 28.615,
    endTime: 30.15,
    keyword: 'akan su',
    semanticAction: 'trackRunningWater',
    targetCharacter: 'cat',
    targetObject: 'faucet',
    interactionAnchor: 'faucetOutlet',
    animationType: 'headTilt',
    expressionType: 'curiosity',
    cameraAction: 'objectDetail(1.05→1.16)',
    soundEffect: 'runningWater',
    priority: 'high',
    expectedContactTime: 28.62,
    actualAnimStartTime: 28.54,
    actualContactTime: 28.60,
    toleranceSec: 0.25,
  },
  {
    eventId: 'ev-t6b-drink-contact',
    sceneId: 'T6B_FAUCET_WATER',
    spokenPhrase: 'onlara çok cazip gelir.',
    startTime: 31.1,
    endTime: 32.733,
    keyword: 'cazip gelir',
    semanticAction: 'lapWaterStream',
    targetCharacter: 'cat',
    targetObject: 'waterStream',
    interactionAnchor: 'waterStream',
    animationType: 'drinkWater',
    expressionType: 'curiosity',
    cameraAction: 'objectDetailClose',
    soundEffect: 'waterDrop',
    priority: 'high',
    expectedContactTime: 31.05,
    actualAnimStartTime: 30.75,
    actualContactTime: 31.02,
    toleranceSec: 0.25,
  },
  {
    eventId: 'ev-t8-warning-signs',
    sceneId: 'T8_WATCH_CHANGES',
    spokenPhrase: 'huzursuzluk veya sık miyavlama başlarsa,',
    startTime: 40.367,
    endTime: 42.944,
    keyword: 'sık miyavlama',
    semanticAction: 'vocalDiscomfortAlert',
    targetCharacter: 'cat',
    targetObject: 'room',
    interactionAnchor: 'floorContact',
    animationType: 'meowDiscomfort',
    expressionType: 'discomfort',
    cameraAction: 'centerFocusAlert',
    scientificGraphic: 'warningPulse',
    soundEffect: 'scientificAccent',
    priority: 'high',
    expectedContactTime: 40.5,
    actualAnimStartTime: 37.2,
    actualContactTime: 40.42,
    toleranceSec: 0.35,
  },
  {
    eventId: 'ev-t9-vet-clinic',
    sceneId: 'T9_VET_CLOSING',
    spokenPhrase: 'veteriner hekiminize danışmayı unutmayın.',
    startTime: 44.55,
    endTime: 47.305,
    keyword: 'veteriner hekiminize',
    semanticAction: 'vetExamAndLoopBridge',
    targetCharacter: 'vet',
    targetObject: 'examinationTable',
    interactionAnchor: 'examinationTable',
    animationType: 'vetReassure→loopToT1',
    expressionType: 'relaxed',
    cameraAction: 'eyeLevelCalm',
    soundEffect: 'clinicAmbience',
    priority: 'high',
    expectedContactTime: 44.55,
    actualAnimStartTime: 43.07,
    actualContactTime: 44.45,
    toleranceSec: 0.35,
  },
];

/**
 * Contact-accurate Foley timeline for `bathroom` video (every sound placed on a real visual contact).
 */
export function buildBathroomFoleyEvents(): FoleyTimelineEvent[] {
  return [
    { id: 'fx-01', sceneId: 'T1_DOOR_PEEK', category: 'doorHandle', timeSec: 0.55, durationSec: 0.14, gain: 0.22, anchor: 'doorHandle', reasonTr: 'Sahibin eli kapı kolunu kavradığı an (IK temas)' },
    { id: 'fx-02', sceneId: 'T1_DOOR_PEEK', category: 'runStep', timeSec: 1.55, durationSec: 0.12, gain: 0.14, anchor: 'floorContact', reasonTr: 'Kedinin kapıya doğru ilk hızlı adımı' },
    { id: 'fx-03', sceneId: 'T1_DOOR_PEEK', category: 'runStep', timeSec: 1.88, durationSec: 0.12, gain: 0.14, anchor: 'floorContact', reasonTr: 'Kedinin kapıya doğru ikinci hızlı adımı' },
    { id: 'fx-04', sceneId: 'T1_DOOR_PEEK', category: 'pawTap', timeSec: 2.41, durationSec: 0.12, gain: 0.18, anchor: 'doorHandle', reasonTr: 'Kedinin kapı yönüne pati uzatma anı' },
    { id: 'fx-05', sceneId: 'T1_DOOR_PEEK', category: 'doorClose', timeSec: 3.22, durationSec: 0.22, gain: 0.20, anchor: 'doorHandle', reasonTr: 'Kapının kapanış eşiği' },
    { id: 'fx-06', sceneId: 'T2_THREE_INSTINCTS', category: 'softTransition', timeSec: 3.55, durationSec: 0.22, gain: 0.11, reasonTr: 'doorWipe sahne geçişi' },
    { id: 'fx-07', sceneId: 'T2_THREE_INSTINCTS', category: 'pawTap', timeSec: 4.55, durationSec: 0.10, gain: 0.17, anchor: 'doorBottom', reasonTr: 'Kapı altından uzanan pati 1. zemin teması' },
    { id: 'fx-08', sceneId: 'T2_THREE_INSTINCTS', category: 'pawTap', timeSec: 5.70, durationSec: 0.10, gain: 0.17, anchor: 'doorBottom', reasonTr: 'Kapı altından uzanan pati 2. zemin teması' },
    { id: 'fx-09', sceneId: 'T2_THREE_INSTINCTS', category: 'pawTap', timeSec: 6.85, durationSec: 0.10, gain: 0.16, anchor: 'doorBottom', reasonTr: 'Kapı altından uzanan pati 3. zemin teması' },
    { id: 'fx-10', sceneId: 'T3_TERRITORY_HOME', category: 'scientificAccent', timeSec: 8.70, durationSec: 0.24, gain: 0.14, reasonTr: 'Ev bölge haritası (bölge hissidir) vurgusu' },
    { id: 'fx-11', sceneId: 'T3_TERRITORY_HOME', category: 'walkStep', timeSec: 8.95, durationSec: 0.10, gain: 0.12, anchor: 'floorContact', reasonTr: 'Kedi devriye yürüyüşü adım 1' },
    { id: 'fx-12', sceneId: 'T3_TERRITORY_HOME', category: 'walkStep', timeSec: 9.65, durationSec: 0.10, gain: 0.12, anchor: 'floorContact', reasonTr: 'Kedi devriye yürüyüşü adım 2' },
    { id: 'fx-13', sceneId: 'T4_CLOSED_DOOR', category: 'softTransition', timeSec: 13.27, durationSec: 0.20, gain: 0.10, reasonTr: 'Koridor sahnesine yumuşak geçiş' },
    { id: 'fx-14', sceneId: 'T4_CLOSED_DOOR', category: 'walkStep', timeSec: 14.30, durationSec: 0.10, gain: 0.12, anchor: 'floorContact', reasonTr: 'Koridor takip adımı 1' },
    { id: 'fx-15', sceneId: 'T4_CLOSED_DOOR', category: 'walkStep', timeSec: 15.20, durationSec: 0.10, gain: 0.12, anchor: 'floorContact', reasonTr: 'Koridor takip adımı 2' },
    { id: 'fx-16', sceneId: 'T4_CLOSED_DOOR', category: 'doorHandle', timeSec: 16.05, durationSec: 0.12, gain: 0.18, anchor: 'doorHandle', reasonTr: 'Koridor kapı kolu teması' },
    { id: 'fx-17', sceneId: 'T4_CLOSED_DOOR', category: 'doorClose', timeSec: 16.48, durationSec: 0.22, gain: 0.21, anchor: 'doorHandle', reasonTr: 'Kapalı kapının kapanma anı' },
    { id: 'fx-18', sceneId: 'T5_SOCIAL_BOND', category: 'scientificAccent', timeSec: 20.55, durationSec: 0.48, gain: 0.13, anchor: 'catHead', reasonTr: 'Sahibin eli kedinin başına temas (güven bağı)' },
    { id: 'fx-19', sceneId: 'T6_BATHROOM_APPEAL', category: 'softTransition', timeSec: 25.0, durationSec: 0.20, gain: 0.10, reasonTr: 'softMask banyo geçişi' },
    { id: 'fx-20', sceneId: 'T6_BATHROOM_APPEAL', category: 'pawTap', timeSec: 26.90, durationSec: 0.14, gain: 0.13, anchor: 'floorContact', reasonTr: 'Kedinin serin fayansa uzanma teması' },
    { id: 'fx-21', sceneId: 'T6B_FAUCET_WATER', category: 'runningWater', timeSec: 28.54, durationSec: 4.35, gain: 0.11, anchor: 'faucetOutlet', reasonTr: 'Musluk sahnesi boyunca sürekli akan su sesi' },
    { id: 'fx-22', sceneId: 'T6B_FAUCET_WATER', category: 'waterDrop', timeSec: 29.55, durationSec: 0.10, gain: 0.16, anchor: 'waterStream', reasonTr: 'Lavabo su damlası 1' },
    { id: 'fx-23', sceneId: 'T6B_FAUCET_WATER', category: 'waterDrop', timeSec: 31.02, durationSec: 0.10, gain: 0.17, anchor: 'waterStream', reasonTr: 'Kedinin dilinin su akışına ilk teması' },
    { id: 'fx-24', sceneId: 'T6B_FAUCET_WATER', category: 'waterDrop', timeSec: 32.05, durationSec: 0.10, gain: 0.15, anchor: 'waterStream', reasonTr: 'Su içme sıçrama damlası 2' },
    { id: 'fx-25', sceneId: 'T7_TRUST_SUMMARY', category: 'scientificAccent', timeSec: 33.18, durationSec: 0.36, gain: 0.14, reasonTr: 'Sıcak güven özeti onay tınısı' },
    { id: 'fx-26', sceneId: 'T8_WATCH_CHANGES', category: 'scientificAccent', timeSec: 37.35, durationSec: 0.24, gain: 0.17, reasonTr: 'Klinik dikkat geçiş tınısı' },
    { id: 'fx-27', sceneId: 'T8_WATCH_CHANGES', category: 'scientificAccent', timeSec: 40.42, durationSec: 0.32, gain: 0.16, reasonTr: 'Huzursuzluk / miyavlama uyarı vurgusu' },
    { id: 'fx-28', sceneId: 'T9_VET_CLOSING', category: 'clinicAmbience', timeSec: 43.07, durationSec: 3.1, gain: 0.08, anchor: 'examinationTable', reasonTr: 'Yumuşak veteriner kliniği ortam tınısı' },
    { id: 'fx-29', sceneId: 'T9_VET_CLOSING', category: 'softTransition', timeSec: 46.75, durationSec: 0.30, gain: 0.09, reasonTr: 'T1 sahnesine döngüsel kapanış geçişi' },
  ];
}

/**
 * Selects a medically appropriate background music atmosphere by content category.
 * Clinical/emergency topics NEVER use playful or comic atmospheres.
 */
export function selectMusicAtmosphereForScene(
  contentType: 'normalBehavior' | 'healthIssue' | 'emergency',
  sceneId: SceneId
): MusicAtmosphere {
  if (contentType === 'emergency') {
    if (sceneId === 'S10_CARRIER_VET_END') return 'clinical';
    return 'urgent';
  }
  if (sceneId === 'T8_WATCH_CHANGES') return 'clinical';
  if (sceneId === 'T9_VET_CLOSING') return 'calm';
  if (sceneId === 'T5_SOCIAL_BOND' || sceneId === 'T7_TRUST_SUMMARY') return 'warm';
  if (sceneId === 'T3_TERRITORY_HOME' || sceneId === 'T6_BATHROOM_APPEAL') return 'scientific';
  return 'curious';
}

/**
 * Constructs the full 11-track deterministic `MasterTimeline` for a video project.
 */
export function buildMasterTimeline(
  spec: VideoProjectSpec,
  cues: PhraseCue[],
  alignmentStatus: AlignmentSourceStatus
): MasterTimeline {
  const contentType = spec.contentType ?? 'normalBehavior';
  const semanticEvents = spec.id === 'bathroom' ? BATHROOM_SEMANTIC_EVENTS : [];
  const foleyEvents = spec.id === 'bathroom' ? buildBathroomFoleyEvents() : [];

  const transitionMap: Partial<Record<SceneId, SceneTransitionType>> = {
    T2_THREE_INSTINCTS: 'doorWipe',
    T3_TERRITORY_HOME: 'matchCut',
    T4_CLOSED_DOOR: 'cameraContinuation',
    T5_SOCIAL_BOND: 'focusTransition',
    T6_BATHROOM_APPEAL: 'softMask',
    T6B_FAUCET_WATER: 'scientificFocusZoom',
    T7_TRUST_SUMMARY: 'maskReveal',
    T8_WATCH_CHANGES: 'cleanCut',
    T9_VET_CLOSING: 'softMask',
  };

  return {
    engineVersion: '3.5',
    videoId: spec.id,
    durationSec: spec.duration,
    fps: 30,
    alignmentStatus,
    tracks: {
      narration: [
        {
          id: 'nar-main',
          sceneId: cues[0]?.sceneId ?? 'T1_DOOR_PEEK',
          startTime: 0,
          endTime: spec.duration,
          payload: { audioUrl: spec.audioUrl, playbackRate: 1.0 },
        },
      ],
      subtitle: cues.map((c) => ({
        id: `sub-${c.id}`,
        sceneId: c.sceneId,
        startTime: c.start,
        endTime: c.end,
        payload: { cueId: c.id, text: c.text, keyword: c.keyword },
      })),
      characterAnimation: semanticEvents.map((ev) => {
        const dur = Math.max(0.4, ev.endTime - ev.startTime);
        const contact = ev.actualContactTime;
        return {
          id: `anim-${ev.eventId}`,
          sceneId: ev.sceneId,
          startTime: ev.actualAnimStartTime,
          endTime: ev.endTime,
          payload: {
            character: ev.targetCharacter === 'environment' ? 'cat' : ev.targetCharacter,
            animation: ev.animationType,
            anchor: ev.interactionAnchor,
            phaseTimes: {
              prepare: Math.max(0, ev.actualAnimStartTime - 0.12),
              start: ev.actualAnimStartTime,
              contact,
              peak: contact + Math.min(0.25, dur * 0.18),
              hold: contact + Math.min(0.65, dur * 0.42),
              release: Math.max(contact + 0.35, ev.endTime - 0.25),
              settle: ev.endTime,
            },
          },
        };
      }),
      facialExpression: semanticEvents.map((ev) => ({
        id: `expr-${ev.eventId}`,
        sceneId: ev.sceneId,
        startTime: ev.startTime,
        endTime: ev.endTime,
        payload: {
          character: ev.targetCharacter === 'vet' ? 'vet' : ev.targetCharacter === 'owner' ? 'owner' : 'cat',
          expression: ev.expressionType,
        },
      })),
      camera: semanticEvents.map((ev) => ({
        id: `cam-${ev.eventId}`,
        sceneId: ev.sceneId,
        startTime: ev.startTime,
        endTime: ev.endTime,
        payload: { action: ev.cameraAction, focusKeyword: ev.keyword },
      })),
      environmentAnimation: cues.map((c) => ({
        id: `env-${c.id}`,
        sceneId: c.sceneId,
        startTime: c.start,
        endTime: c.end,
        payload: { target: c.location, action: c.sceneId === 'T6B_FAUCET_WATER' ? 'runningWaterStream' : 'ambientLightAndParallax' },
      })),
      scientificGraphics: semanticEvents
        .filter((ev) => Boolean(ev.scientificGraphic))
        .map((ev) => ({
          id: `gfx-${ev.eventId}`,
          sceneId: ev.sceneId,
          startTime: ev.startTime,
          endTime: ev.endTime,
          payload: { graphic: ev.scientificGraphic!, labelTr: ev.keyword },
        })),
      transition: cues
        .filter((c) => Boolean(transitionMap[c.sceneId]))
        .map((c) => ({
          id: `tr-${c.id}`,
          sceneId: c.sceneId,
          startTime: c.start,
          endTime: Math.min(c.end, c.start + 0.45),
          payload: { type: transitionMap[c.sceneId]! },
        })),
      soundEffects: foleyEvents,
      backgroundMusic: cues.map((c) => ({
        id: `bgm-${c.id}`,
        sceneId: c.sceneId,
        startTime: c.start,
        endTime: c.end,
        payload: {
          atmosphere: selectMusicAtmosphereForScene(contentType, c.sceneId),
          targetOffsetDb: -18,
          duckingEnabled: true,
        },
      })),
      clinicalWarning: cues
        .filter((c) => c.sceneId === 'T8_WATCH_CHANGES' || c.sceneId === 'T9_VET_CLOSING' || contentType === 'emergency')
        .map((c) => ({
          id: `warn-${c.id}`,
          sceneId: c.sceneId,
          startTime: c.start,
          endTime: c.end,
          payload: {
            severity: contentType === 'emergency' ? 'emergency' : c.sceneId === 'T8_WATCH_CHANGES' ? 'caution' : 'info',
            text: c.sceneId === 'T9_VET_CLOSING' ? spec.disclaimer : c.keyword,
          },
        })),
    },
    semanticEvents,
  };
}

export interface SemanticSyncAuditItem {
  eventId: string;
  sceneId: SceneId;
  spokenPhrase: string;
  keyword: string;
  expectedTimeSec: number;
  actualAnimStartSec: number;
  actualContactSec: number;
  deltaSec: number;
  toleranceSec: number;
  alignmentMethod: AlignmentSourceStatus;
  /** 'PASS_ESTIMATED' reminds reviewers that word timing is sentence/syllable estimated, not ASR-verified. */
  status: 'PASS' | 'PASS_WITH_ESTIMATED_ALIGNMENT' | 'WARN' | 'FAIL';
  note: string;
}

/**
 * Produces an honest, event-by-event Semantic Audio-Visual QC report (§16).
 * Never claims verified word-level PASS when alignment is estimated.
 */
export function evaluateSemanticSyncAudit(
  events: SemanticEvent[],
  alignmentMethod: AlignmentSourceStatus
): {
  totalEvents: number;
  withinTolerance: number;
  maxAbsDeltaSec: number;
  meanAbsDeltaSec: number;
  verifiedWordLevel: boolean;
  items: SemanticSyncAuditItem[];
} {
  const isVerified =
    alignmentMethod === 'provider_alignment' ||
    alignmentMethod === 'forced_alignment' ||
    alignmentMethod === 'local_word_alignment';

  const items: SemanticSyncAuditItem[] = events.map((ev) => {
    const delta = Number((ev.actualContactTime - ev.expectedContactTime).toFixed(3));
    const absDelta = Math.abs(delta);
    const ok = absDelta <= ev.toleranceSec;
    const status: SemanticSyncAuditItem['status'] = !ok
      ? absDelta <= ev.toleranceSec * 1.5
        ? 'WARN'
        : 'FAIL'
      : isVerified
        ? 'PASS'
        : 'PASS_WITH_ESTIMATED_ALIGNMENT';

    return {
      eventId: ev.eventId,
      sceneId: ev.sceneId,
      spokenPhrase: ev.spokenPhrase,
      keyword: ev.keyword,
      expectedTimeSec: ev.expectedContactTime,
      actualAnimStartSec: ev.actualAnimStartTime,
      actualContactSec: ev.actualContactTime,
      deltaSec: delta,
      toleranceSec: ev.toleranceSec,
      alignmentMethod,
      status,
      note: isVerified
        ? `Doğrulanmış kelime zamanlamasıyla |Δ|=${absDelta.toFixed(3)}s (tolerans ${ev.toleranceSec}s).`
        : `FFmpeg sessizlik/cümle hizalamasına göre |Δ|=${absDelta.toFixed(3)}s (tolerans ${ev.toleranceSec}s); kelime içi zamanlama tahmini olduğu için tam doğrulanmış kelime PASS yerine uyarı notuyla işaretlendi.`,
    };
  });

  const absDeltas = items.map((i) => Math.abs(i.deltaSec));
  const maxAbsDeltaSec = absDeltas.length > 0 ? Math.max(...absDeltas) : 0;
  const meanAbsDeltaSec =
    absDeltas.length > 0
      ? Number((absDeltas.reduce((a, b) => a + b, 0) / absDeltas.length).toFixed(3))
      : 0;

  return {
    totalEvents: items.length,
    withinTolerance: items.filter((i) => Math.abs(i.deltaSec) <= i.toleranceSec).length,
    maxAbsDeltaSec: Number(maxAbsDeltaSec.toFixed(3)),
    meanAbsDeltaSec,
    verifiedWordLevel: isVerified,
    items,
  };
}

// ============================================================================
// Vet Not v3.7 — M1 Canonical Cue-Relative Scene Timing Contract & Validation
// ============================================================================

export type SceneAnimationPhaseName =
  | 'entrance'
  | 'anticipation'
  | 'mainAction'
  | 'explanation'
  | 'hold'
  | 'exit';

export interface NormalizedPhaseRange {
  start: number;
  end: number;
}

export type ScenePhaseSchedule = Partial<Record<SceneAnimationPhaseName, NormalizedPhaseRange>>;

export interface NormalizedPhaseEvaluation {
  phase: SceneAnimationPhaseName | 'custom';
  active: boolean;
  started: boolean;
  completed: boolean;
  /** Local progress [0..1] strictly within the configured phase range. */
  progress: number;
}

export type TimingDiagnosticCode =
  | 'empty_cues'
  | 'invalid_fps'
  | 'invalid_global_time'
  | 'invalid_timeline_duration'
  | 'missing_cue_boundary'
  | 'non_finite_timestamp'
  | 'negative_timestamp'
  | 'zero_duration_scene'
  | 'negative_duration_scene'
  | 'duplicate_scene_id'
  | 'out_of_order_cues'
  | 'overlapping_cues'
  | 'unexpected_gap'
  | 'out_of_range_progress'
  | 'missing_active_scene'
  | 'invalid_phase_interval';

export interface SceneTimingDiagnostic {
  severity: 'error' | 'warning';
  code: TimingDiagnosticCode;
  message: string;
  cueIndex?: number;
  sceneId?: SceneId;
  timeSec?: number;
}

export interface SceneTimingValidationResult {
  valid: boolean;
  diagnostics: SceneTimingDiagnostic[];
  errors: SceneTimingDiagnostic[];
  warnings: SceneTimingDiagnostic[];
}

export class TimelineValidationError extends Error {
  public readonly diagnostics: SceneTimingDiagnostic[];

  constructor(message: string, diagnostics: SceneTimingDiagnostic[]) {
    super(message);
    this.name = 'TimelineValidationError';
    this.diagnostics = diagnostics;
  }
}

export interface SceneTimingContext {
  sceneId: SceneId;
  sceneIndex: number;
  cueStart: number;
  cueEnd: number;
  sceneDuration: number;
  globalTime: number;
  localTime: number;
  normalizedProgress: number;
  frameIndex: number;
  fps: number;
  timingMode: SceneTimingMode;
  isFinalFrame: boolean;
}

export interface ResolveSceneTimingOptions {
  fps?: number;
  duration?: number;
  timingMode?: SceneTimingMode;
  /** Reject duplicate scene IDs (defaults to true for canonical validation). */
  disallowDuplicateSceneIds?: boolean;
  /** Gap threshold above which an explicit warning diagnostic is emitted (seconds). */
  gapWarningThresholdSec?: number;
}

const TIMING_EPS = 1e-6;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clampRange(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Explicitly validates a cue timeline without silently repairing invalid data.
 * Emits errors for impossible geometry/timestamps and warnings for legal-but-notable gaps.
 */
export function validateCueTimeline(
  cues: readonly PhraseCue[],
  options: Pick<
    ResolveSceneTimingOptions,
    'fps' | 'duration' | 'disallowDuplicateSceneIds' | 'gapWarningThresholdSec'
  > = {}
): SceneTimingValidationResult {
  const fps = options.fps ?? 30;
  const disallowDuplicates = options.disallowDuplicateSceneIds ?? true;
  const gapWarnThreshold = options.gapWarningThresholdSec ?? 0.02;
  const diagnostics: SceneTimingDiagnostic[] = [];

  if (!Number.isFinite(fps) || fps <= 0) {
    diagnostics.push({
      severity: 'error',
      code: 'invalid_fps',
      message: `Invalid fps value (${String(fps)}). FPS must be a finite number > 0.`,
    });
  }

  if (options.duration !== undefined && (!Number.isFinite(options.duration) || options.duration <= 0)) {
    diagnostics.push({
      severity: 'error',
      code: 'invalid_timeline_duration',
      message: `Invalid timeline duration (${String(options.duration)}). Duration must be finite and > 0.`,
      timeSec: options.duration,
    });
  }

  if (!Array.isArray(cues) || cues.length === 0) {
    diagnostics.push({
      severity: 'error',
      code: 'empty_cues',
      message: 'Cue list must contain at least one scene cue.',
    });
  } else {
    const seenSceneIds = new Set<string>();
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i];
      if (!cue || typeof cue.start !== 'number' || typeof cue.end !== 'number') {
        diagnostics.push({
          severity: 'error',
          code: 'missing_cue_boundary',
          message: `Cue index ${i} is missing numeric start or end boundaries.`,
          cueIndex: i,
          sceneId: cue?.sceneId,
        });
        continue;
      }

      if (!Number.isFinite(cue.start) || !Number.isFinite(cue.end)) {
        diagnostics.push({
          severity: 'error',
          code: 'non_finite_timestamp',
          message: `Cue index ${i} (${cue.sceneId}) has non-finite start/end timestamp (${cue.start}, ${cue.end}).`,
          cueIndex: i,
          sceneId: cue.sceneId,
        });
        continue;
      }

      if (cue.start < 0 || cue.end < 0) {
        diagnostics.push({
          severity: 'error',
          code: 'negative_timestamp',
          message: `Cue index ${i} (${cue.sceneId}) has negative timestamp (${cue.start}, ${cue.end}).`,
          cueIndex: i,
          sceneId: cue.sceneId,
        });
      }

      const dur = cue.end - cue.start;
      if (dur === 0) {
        diagnostics.push({
          severity: 'error',
          code: 'zero_duration_scene',
          message: `Cue index ${i} (${cue.sceneId}) has zero duration (${cue.start} -> ${cue.end}).`,
          cueIndex: i,
          sceneId: cue.sceneId,
          timeSec: cue.start,
        });
      } else if (dur < 0) {
        diagnostics.push({
          severity: 'error',
          code: 'negative_duration_scene',
          message: `Cue index ${i} (${cue.sceneId}) has negative duration (${cue.start} -> ${cue.end}).`,
          cueIndex: i,
          sceneId: cue.sceneId,
          timeSec: cue.start,
        });
      }

      if (disallowDuplicates && seenSceneIds.has(cue.sceneId)) {
        diagnostics.push({
          severity: 'error',
          code: 'duplicate_scene_id',
          message: `Duplicate sceneId "${cue.sceneId}" detected at cue index ${i}.`,
          cueIndex: i,
          sceneId: cue.sceneId,
          timeSec: cue.start,
        });
      }
      seenSceneIds.add(cue.sceneId);

      if (i > 0) {
        const prev = cues[i - 1];
        if (Number.isFinite(prev.start) && Number.isFinite(prev.end)) {
          if (cue.start < prev.start - TIMING_EPS) {
            diagnostics.push({
              severity: 'error',
              code: 'out_of_order_cues',
              message: `Cue index ${i} (${cue.sceneId}, start=${cue.start}) precedes previous cue ${i - 1} (${prev.sceneId}, start=${prev.start}).`,
              cueIndex: i,
              sceneId: cue.sceneId,
              timeSec: cue.start,
            });
          } else if (cue.start < prev.end - TIMING_EPS) {
            diagnostics.push({
              severity: 'error',
              code: 'overlapping_cues',
              message: `Cue index ${i} (${cue.sceneId}, start=${cue.start}) overlaps previous cue ${i - 1} (${prev.sceneId}, end=${prev.end}).`,
              cueIndex: i,
              sceneId: cue.sceneId,
              timeSec: cue.start,
            });
          } else if (cue.start - prev.end > gapWarnThreshold) {
            diagnostics.push({
              severity: 'warning',
              code: 'unexpected_gap',
              message: `Gap of ${(cue.start - prev.end).toFixed(4)}s between cue ${i - 1} (${prev.sceneId}) and cue ${i} (${cue.sceneId}).`,
              cueIndex: i,
              sceneId: cue.sceneId,
              timeSec: prev.end,
            });
          }
        }
      }
    }
  }

  const errors = diagnostics.filter((d) => d.severity === 'error');
  const warnings = diagnostics.filter((d) => d.severity === 'warning');
  return {
    valid: errors.length === 0,
    diagnostics,
    errors,
    warnings,
  };
}

/**
 * Deterministic canonical cue-relative timing resolver.
 * Uses half-open intervals [cueStart, cueEnd), with explicit final-frame handling
 * when globalTime reaches or clamps to the end of the final cue.
 * Throws TimelineValidationError instead of silently emitting NaN/Infinity.
 */
export function resolveSceneTimingContext(
  cues: readonly PhraseCue[],
  rawGlobalTime: number,
  options: ResolveSceneTimingOptions = {}
): SceneTimingContext {
  const fps = options.fps ?? 30;
  const timingMode: SceneTimingMode = options.timingMode ?? 'v37_cue_relative';

  if (!Number.isFinite(rawGlobalTime)) {
    throw new TimelineValidationError(`Invalid globalTime (${String(rawGlobalTime)}).`, [
      {
        severity: 'error',
        code: 'invalid_global_time',
        message: `globalTime must be finite; received ${String(rawGlobalTime)}.`,
      },
    ]);
  }

  const validation = validateCueTimeline(cues, {
    fps,
    duration: options.duration,
    disallowDuplicateSceneIds: options.disallowDuplicateSceneIds,
    gapWarningThresholdSec: options.gapWarningThresholdSec,
  });

  if (!validation.valid) {
    throw new TimelineValidationError(
      `Invalid cue timeline: ${validation.errors.map((e) => e.message).join(' | ')}`,
      validation.diagnostics
    );
  }

  const firstCue = cues[0];
  const lastCue = cues[cues.length - 1];
  const timelineEnd =
    options.duration !== undefined && Number.isFinite(options.duration) && options.duration > 0
      ? Math.max(options.duration, lastCue.end)
      : lastCue.end;

  const globalTime = clampRange(rawGlobalTime, 0, timelineEnd);

  // Half-open [start, end) search across all scenes; final frame maps deterministically to last cue.
  let activeIndex = -1;
  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    if (globalTime >= cue.start && globalTime < cue.end) {
      activeIndex = i;
      break;
    }
  }

  let isFinalFrame = false;
  if (activeIndex === -1) {
    if (globalTime >= lastCue.end - TIMING_EPS) {
      activeIndex = cues.length - 1;
      isFinalFrame = true;
    } else if (globalTime < firstCue.start) {
      // Explicit pre-first-cue edge when first cue starts after 0 (never silent NaN)
      activeIndex = 0;
    } else {
      // Time landed inside a legal silence gap: hold the preceding cue deterministically
      for (let i = cues.length - 1; i >= 0; i--) {
        if (globalTime >= cues[i].end) {
          activeIndex = i;
          break;
        }
      }
      if (activeIndex === -1) {
        throw new TimelineValidationError(
          `No active scene found for globalTime=${globalTime}.`,
          [
            {
              severity: 'error',
              code: 'missing_active_scene',
              message: `No active scene covers globalTime=${globalTime}.`,
              timeSec: globalTime,
            },
          ]
        );
      }
    }
  }

  const activeCue = cues[activeIndex];
  const sceneDuration = activeCue.end - activeCue.start;
  if (!Number.isFinite(sceneDuration) || sceneDuration <= 0) {
    throw new TimelineValidationError(
      `Invalid active scene duration (${sceneDuration}) for scene ${activeCue.sceneId}.`,
      [
        {
          severity: 'error',
          code: sceneDuration === 0 ? 'zero_duration_scene' : 'negative_duration_scene',
          message: `Scene ${activeCue.sceneId} duration must be > 0; got ${sceneDuration}.`,
          cueIndex: activeIndex,
          sceneId: activeCue.sceneId,
        },
      ]
    );
  }

  const localTime = clampRange(globalTime - activeCue.start, 0, sceneDuration);
  const normalizedProgress = clampUnit(localTime / sceneDuration);
  const frameIndex = Math.max(0, Math.floor(globalTime * fps + 1e-9));
  const lastFrameBoundary = Math.max(0, timelineEnd - 1 / fps);
  if (globalTime >= lastFrameBoundary - TIMING_EPS && activeIndex === cues.length - 1) {
    isFinalFrame = true;
  }

  if (!Number.isFinite(normalizedProgress) || normalizedProgress < 0 || normalizedProgress > 1) {
    throw new TimelineValidationError(
      `Normalized progress out of range (${normalizedProgress}) for scene ${activeCue.sceneId}.`,
      [
        {
          severity: 'error',
          code: 'out_of_range_progress',
          message: `Progress must stay within [0, 1]; received ${normalizedProgress}.`,
          cueIndex: activeIndex,
          sceneId: activeCue.sceneId,
        },
      ]
    );
  }

  return {
    sceneId: activeCue.sceneId,
    sceneIndex: activeIndex,
    cueStart: activeCue.start,
    cueEnd: activeCue.end,
    sceneDuration,
    globalTime,
    localTime,
    normalizedProgress,
    frameIndex,
    fps,
    timingMode,
    isFinalFrame,
  };
}

/**
 * Validates a normalized animation phase interval [start, end] where 0 <= start < end <= 1.
 */
export function validatePhaseRange(
  range: NormalizedPhaseRange,
  phaseName: string = 'custom'
): void {
  if (
    !range ||
    !Number.isFinite(range.start) ||
    !Number.isFinite(range.end) ||
    range.start < 0 ||
    range.end > 1 ||
    range.end <= range.start
  ) {
    throw new TimelineValidationError(
      `Invalid phase interval for "${phaseName}": [${String(range?.start)}, ${String(range?.end)}].`,
      [
        {
          severity: 'error',
          code: 'invalid_phase_interval',
          message: `Phase "${phaseName}" must satisfy finite 0 <= start < end <= 1; received [${String(range?.start)}, ${String(range?.end)}].`,
        },
      ]
    );
  }
}

/**
 * Evaluates a normalized scene progress [0..1] against a single phase interval.
 * Rejects invalid phase intervals explicitly.
 */
export function evaluateNormalizedPhase(
  normalizedProgress: number,
  range: NormalizedPhaseRange,
  phaseName: SceneAnimationPhaseName | 'custom' = 'custom'
): NormalizedPhaseEvaluation {
  if (!Number.isFinite(normalizedProgress)) {
    throw new TimelineValidationError(
      `Invalid normalizedProgress (${String(normalizedProgress)}) for phase "${phaseName}".`,
      [
        {
          severity: 'error',
          code: 'out_of_range_progress',
          message: `normalizedProgress must be finite; received ${String(normalizedProgress)}.`,
        },
      ]
    );
  }
  validatePhaseRange(range, phaseName);

  const p = clampUnit(normalizedProgress);
  const span = range.end - range.start;
  const localP = clampUnit((p - range.start) / span);
  return {
    phase: phaseName,
    active: p >= range.start && p < range.end,
    started: p >= range.start,
    completed: p >= range.end,
    progress: localP,
  };
}

/**
 * Evaluates a named animation phase from a per-scene configurable schedule.
 */
export function resolveScenePhaseProgress(
  timingCtx: Pick<SceneTimingContext, 'normalizedProgress'>,
  schedule: ScenePhaseSchedule,
  phaseName: SceneAnimationPhaseName
): NormalizedPhaseEvaluation {
  const range = schedule[phaseName];
  if (!range) {
    throw new TimelineValidationError(
      `Phase "${phaseName}" is not configured in the provided ScenePhaseSchedule.`,
      [
        {
          severity: 'error',
          code: 'invalid_phase_interval',
          message: `Missing phase configuration for "${phaseName}".`,
        },
      ]
    );
  }
  return evaluateNormalizedPhase(timingCtx.normalizedProgress, range, phaseName);
}


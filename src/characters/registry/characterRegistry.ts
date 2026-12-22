/**
 * Vet Not v3.6.1 — Premium Character Registry & Consistency Lock
 *
 * All 5 permanent Vet Not characters anchored directly to the 4 uploaded reference sheets
 * in `assets/character-references/` (and served to browser Studio UI from `/assets/aistudio/`).
 *
 * NOTE: Canvas 2D stylized 2.5D vector + gradient rendering (NOT real 3D mesh rendering).
 */

export type VetNotCharacterId =
  | 'VETNOT_CAT_01'
  | 'VETNOT_DOG_01'
  | 'VETNOT_VET_FEMALE_01'
  | 'VETNOT_OWNER_FEMALE_01'
  | 'VETNOT_OWNER_MALE_01';

export type CharacterView =
  | 'front'
  | 'frontThreeQuarter'
  | 'sideLeft'
  | 'sideRight'
  | 'rearThreeQuarter'
  | 'back';

export type CharacterCapabilityStatus =
  | 'SUPPORTED'
  | 'PARTIALLY_SUPPORTED'
  | 'UNSUPPORTED'
  | 'NOT_VERIFIED';

export interface CharacterViewRuntimeCapability {
  view: CharacterView;
  status: CharacterCapabilityStatus;
  source: 'canonical_drawn' | 'mirrored_variant' | 'unavailable';
  note: string;
}

export const ALL_CHARACTER_VIEWS: readonly CharacterView[] = [
  'front',
  'frontThreeQuarter',
  'sideLeft',
  'sideRight',
  'rearThreeQuarter',
  'back',
] as const;

export const CHARACTER_VIEW_LABELS_TR: Record<CharacterView, string> = {
  front: 'Ön',
  frontThreeQuarter: '3/4 Ön',
  sideLeft: 'Sol Yan',
  sideRight: 'Sağ Yan',
  rearThreeQuarter: '3/4 Arka',
  back: 'Arka',
};

export type CharacterQuality = 'preview' | 'standard' | 'cinematic';

export type DogAppearanceMode = 'naturalQuadruped' | 'anthropomorphicMascot';

export type CatExpressionName =
  | 'neutral'
  | 'curiosity'
  | 'surprise'
  | 'happiness'
  | 'relaxed'
  | 'worry'
  | 'fear'
  | 'alert'
  | 'discomfort'
  | 'sleepy'
  | 'playful'
  | 'affection';

export type DogExpressionName =
  | 'neutral'
  | 'curiosity'
  | 'surprise'
  | 'happiness'
  | 'excited'
  | 'thoughtful'
  | 'worry'
  | 'determined'
  | 'affection'
  | 'relaxed'
  | 'alert'
  | 'discomfort';

export type VetExpressionName =
  | 'friendly'
  | 'neutral'
  | 'explaining'
  | 'curious'
  | 'surprised'
  | 'thoughtful'
  | 'concerned'
  | 'serious'
  | 'reassuring'
  | 'smiling'
  | 'clinicalWarning';

export type OwnerExpressionName =
  | 'friendly'
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'surprised'
  | 'thoughtful'
  | 'worried'
  | 'reassured'
  | 'smiling'
  | 'listening'
  | 'concerned';

export type AnyCharacterExpression =
  | CatExpressionName
  | DogExpressionName
  | VetExpressionName
  | OwnerExpressionName;

export const CAT_ANIMATIONS = [
  'idle',
  'breathing',
  'blink',
  'walk',
  'trot',
  'run',
  'jump',
  'land',
  'sit',
  'lieDown',
  'stretch',
  'sleep',
  'sniff',
  'headTilt',
  'pawReach',
  'legRub',
  'drink',
  'eat',
  'groom',
  'tailFlick',
  'earTwitch',
  'playfulPounce',
  'hide',
  'kneading',
  'scratch',
  'lookBack',
] as const;
export type CatPremiumAnimation = (typeof CAT_ANIMATIONS)[number];

export const DOG_ANIMATIONS = [
  'idle',
  'breathing',
  'blink',
  'walk',
  'trot',
  'run',
  'jump',
  'land',
  'sit',
  'lieDown',
  'sleep',
  'sniff',
  'headTilt',
  'tailWag',
  'earTwitch',
  'drink',
  'eat',
  'bark',
  'pant',
  'playBow',
  'pawGive',
  'lookBack',
  'scratch',
  'shakeBody',
  'fetch',
] as const;
export type DogPremiumAnimation = (typeof DOG_ANIMATIONS)[number];

export const VET_ANIMATIONS = [
  'idle',
  'breathing',
  'blink',
  'walk',
  'explain',
  'point',
  'openPalm',
  'nod',
  'shakeHead',
  'think',
  'holdClipboard',
  'writeNotes',
  'holdTablet',
  'kneel',
  'bendDown',
  'petCat',
  'petDog',
  'examineAnimal',
  'auscultation',
  'palpation',
  'checkTemperature',
  'inspectEar',
  'inspectEye',
  'reassureOwner',
  'clinicalWarning',
  'showAnatomicalGraphic',
] as const;
export type VetPremiumAnimation = (typeof VET_ANIMATIONS)[number];

export const OWNER_ANIMATIONS = [
  'idle',
  'walk',
  'run',
  'sit',
  'stand',
  'bendDown',
  'kneel',
  'openDoor',
  'closeDoor',
  'petCat',
  'petDog',
  'holdAnimal',
  'feedAnimal',
  'fillWaterBowl',
  'playWithAnimal',
  'lookAtPhone',
  'point',
  'askQuestion',
  'listen',
  'surprise',
  'worry',
  'smile',
  'carryPetCarrier',
] as const;
export type OwnerPremiumAnimation = (typeof OWNER_ANIMATIONS)[number];

export const HUMAN_ANCHOR_NAMES = [
  'head',
  'neck',
  'shoulderLeft',
  'shoulderRight',
  'elbowLeft',
  'elbowRight',
  'handLeft',
  'handRight',
  'hip',
  'kneeLeft',
  'kneeRight',
  'footLeft',
  'footRight',
] as const;

export const ANIMAL_ANCHOR_NAMES = [
  'head',
  'mouth',
  'nose',
  'earLeft',
  'earRight',
  'neck',
  'chest',
  'back',
  'abdomen',
  'frontPawLeft',
  'frontPawRight',
  'rearPawLeft',
  'rearPawRight',
  'tailBase',
  'tailTip',
] as const;

export interface CharacterIdentity {
  id: VetNotCharacterId;
  displayNameTr: string;
  roleTr: string;
  version: string;
  /** Repository canonical reference path. */
  referenceAsset: string;
  /** Public URL served directly in Vite/browser Studio UI. */
  referencePublicUrl: string;
  /** Optional crop region (normalized 0..1) when sheet contains multiple characters. */
  referenceCrop?: { x: number; y: number; w: number; h: number };
  species: 'feline' | 'canine' | 'human';
  consistencyLocked: true;
  bodyProportions: Record<string, number>;
  colorPalette: Record<string, string>;
  faceGeometry: string;
  bodyGeometry: string;
  clothingGeometry?: string;
  rigId: string;
  expressionSet: readonly string[];
  animationSet: readonly string[];
  interactionAnchors: readonly string[];
  supportedViews: readonly CharacterView[];
  /** M2 verified runtime directional capability matrix (matches actual renderer behavior). */
  runtimeViewCapabilities?: Record<CharacterView, CharacterCapabilityStatus>;
  /** Explicit statement of rear-view readiness in live production runtime. */
  rearViewStatus?: CharacterCapabilityStatus;
  /** Sub-engine accuracy notes (e.g. facial rig, hybrid atlas, legacy engine). */
  runtimeCapabilityNotes?: string;
  renderStyle: string;
}

export const CHARACTER_REGISTRY: Record<VetNotCharacterId, CharacterIdentity> = {
  VETNOT_CAT_01: {
    id: 'VETNOT_CAT_01',
    displayNameTr: 'Tekir Kedi',
    roleTr: 'Ana Kedi Karakteri (Dört Ayaklı Doğal Anatomi)',
    version: '3.6.1',
    referenceAsset: 'assets/character-references/cat-01.png',
    referencePublicUrl:
      '/assets/aistudio/Sevimli_Tekir_Kedi_Karakter_Referans_-1_38bdc11d.png',
    referenceCrop: { x: 0.01, y: 0.01, w: 0.31, h: 0.38 },
    species: 'feline',
    consistencyLocked: true,
    bodyProportions: {
      headRadiusX: 48,
      headRadiusY: 42,
      headToSeatedHeightRatio: 0.44,
      earHeight: 36,
      eyeRadius: 12.5,
      torsoLengthQuadruped: 108,
      torsoHeightQuadruped: 52,
      legLengthQuadruped: 56,
      tailLength: 96,
    },
    colorPalette: {
      furPrimary: '#8A94A6',
      furStripe: '#576070',
      furShadow: '#6C7688',
      furHighlight: '#B4BDCC',
      furLight: '#F5F7FA',
      pink: '#F9A8B4',
      pinkDeep: '#E07D8F',
      eyeIris: '#A3D977',
      eyeIrisInner: '#D8F28B',
      eyeIrisRim: '#5E8D3A',
      collar: '#0F766E',
      collarHighlight: '#22A89B',
      medallion: '#FBBF24',
      medallionRim: '#D97706',
      outline: '#0B2F3A',
    },
    faceGeometry:
      'Geniş yuvarlak yanaklı, belirgin 2-3 yanak tüy kümeli, alın M-çizgili, gözler arası beyaz burun şeritli, büyük sarı-yeşil badem gözlü ve küçük üçgen pembe burunlu sevimli tekir yüz.',
    bodyGeometry:
      'Doğal dört ayaklı kedi anatomisi; yumuşak Bézier sırt/göğüs kıvrımı, beyaz göğüs önlüğü, beyaz yuvarlak patiler, koyu gri çizgili kuyruk ve beyaz kuyruk ucu.',
    clothingGeometry:
      'Yalnızca turkuaz tasma (#0F766E) ve altın sarısı pati kabartmalı yuvarlak madalyon (#FBBF24); kıyafetsiz doğal görünüm.',
    rigId: 'rig_feline_quadruped_v361',
    expressionSet: [
      'neutral',
      'curiosity',
      'surprise',
      'happiness',
      'relaxed',
      'worry',
      'fear',
      'alert',
      'discomfort',
      'sleepy',
      'playful',
      'affection',
    ],
    animationSet: CAT_ANIMATIONS,
    interactionAnchors: ANIMAL_ANCHOR_NAMES,
    supportedViews: ALL_CHARACTER_VIEWS,
    runtimeViewCapabilities: {
      front: 'SUPPORTED',
      frontThreeQuarter: 'SUPPORTED',
      sideRight: 'SUPPORTED',
      sideLeft: 'SUPPORTED',
      rearThreeQuarter: 'SUPPORTED',
      back: 'SUPPORTED',
    },
    rearViewStatus: 'SUPPORTED',
    runtimeCapabilityNotes:
      'VETNOT_CAT_01 drawVetNotCatV361 uses 5 canonical drawn views (front, frontThreeQuarterRight, rightSide, rearThreeQuarterRight, back) plus 3 horizontally mirrored variants (frontThreeQuarterLeft, leftSide, rearThreeQuarterLeft). catFacialRig supports threeQuarter & side only (UNSUPPORTED for rear). hybridCharacterRenderer atlas includes cat_turn_front/cat_turn_rear34/cat_turn_back sprites (NOT_VERIFIED in default live Studio). V3.6 legacy default stays unchanged.',
    renderStyle: 'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading',
  },

  VETNOT_DOG_01: {
    id: 'VETNOT_DOG_01',
    displayNameTr: 'Mavi-Gri Köpek',
    roleTr: 'Ana Köpek Karakteri (Doğal Dört Ayaklı + Opsiyonel Maskot)',
    version: '3.6.1',
    referenceAsset: 'assets/character-references/dog-01.png',
    referencePublicUrl:
      '/assets/aistudio/Karakter_Referans_Sayfas___Sevimli_K_pek-2_c04222da.png',
    referenceCrop: { x: 0.0, y: 0.0, w: 0.30, h: 0.51 },
    species: 'canine',
    consistencyLocked: true,
    bodyProportions: {
      headRadiusX: 50,
      headRadiusY: 45,
      earLength: 56,
      eyeRadius: 12.2,
      muzzleLength: 42,
      torsoLengthQuadruped: 132,
      torsoHeightQuadruped: 64,
      legLengthQuadruped: 72,
      tailLength: 74,
      mascotHeight: 280,
    },
    colorPalette: {
      furPrimary: '#858FA8',
      furShadow: '#5F6880',
      furHighlight: '#B1B9CE',
      furLight: '#F9F0DF',
      earInner: '#F49B8C',
      tongue: '#F08275',
      eyeIris: '#A85C1B',
      eyeIrisInner: '#D98E32',
      eyeIrisRim: '#5C2F0A',
      nose: '#0B2F3A',
      // Mascot-only outfit palette (never forced onto naturalQuadruped clinical videos)
      sweater: '#167A36',
      sweaterShade: '#0E5625',
      collarShirt: '#FFFFFF',
      emblemGold: '#FBBF24',
      shortsOrange: '#F97316',
      shortsGreen: '#228B44',
      bagLeather: '#7B4B2A',
      bagLeatherLight: '#9C663F',
      outline: '#0B2F3A',
    },
    faceGeometry:
      'Kabarık alın tüyü tutamlı, büyük katlanan hareketli sarkık kulaklı (içi somon-pembe), açık krem ağız-maske alanlı, belirgin koyu kaşlı, büyük kehribar-kahverengi gözlü ve parlak siyah burunlu neşeli yüz.',
    bodyGeometry:
      'Varsayılan naturalQuadruped modunda dört ayaklı kıyafetsiz doğal köpek anatomisi; opsiyonel anthropomorphicMascot modunda iki ayaklı maskot silüeti.',
    clothingGeometry:
      'naturalQuadruped: kıyafetsiz (isteğe bağlı sade klinik yelek yok). anthropomorphicMascot: beyaz yakalı yeşil kazak + sarı ampul amblemi + turuncu-yeşil kareli şort + kahverengi kemer ve küçük çanta.',
    rigId: 'rig_canine_dualmode_v361',
    expressionSet: [
      'neutral',
      'curiosity',
      'surprise',
      'happiness',
      'excited',
      'thoughtful',
      'worry',
      'determined',
      'affection',
      'relaxed',
      'alert',
      'discomfort',
    ],
    animationSet: DOG_ANIMATIONS,
    interactionAnchors: ANIMAL_ANCHOR_NAMES,
    supportedViews: ['front', 'frontThreeQuarter', 'sideLeft', 'sideRight'],
    runtimeViewCapabilities: {
      front: 'PARTIALLY_SUPPORTED',
      frontThreeQuarter: 'SUPPORTED',
      sideRight: 'SUPPORTED',
      sideLeft: 'SUPPORTED',
      rearThreeQuarter: 'NOT_VERIFIED',
      back: 'NOT_VERIFIED',
    },
    rearViewStatus: 'NOT_VERIFIED',
    runtimeCapabilityNotes:
      'M2 production directional integration targets VETNOT_CAT_01 only. VETNOT_DOG_01 rear views have not been verified in M2 and motionEngine blocks rear directional requests for non-pilot characters.',
    renderStyle: 'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading',
  },

  VETNOT_VET_FEMALE_01: {
    id: 'VETNOT_VET_FEMALE_01',
    displayNameTr: 'Veteriner Hekim',
    roleTr: 'Kanalın Uzman Veteriner Hekim Yüzü',
    version: '3.6.1',
    referenceAsset: 'assets/character-references/veterinarian-female-01.png',
    referencePublicUrl:
      '/assets/aistudio/Veteriner_Karakter_Referans_Sayfas_-1_6256a001.png',
    referenceCrop: { x: 0.0, y: 0.01, w: 0.36, h: 0.67 },
    species: 'human',
    consistencyLocked: true,
    bodyProportions: {
      totalHeight: 375,
      headRadiusX: 43,
      headRadiusY: 46,
      shoulderHalfW: 40,
      waistHalfW: 29,
      hipHalfW: 36,
      legLength: 150,
      armLength: 112,
    },
    colorPalette: {
      skin: '#FAD0B0',
      skinShadow: '#E3A782',
      skinHighlight: '#FFE5CF',
      blush: 'rgba(244, 130, 114, 0.36)',
      hair: '#7C4524',
      hairShadow: '#542B13',
      hairHighlight: '#AD6B3D',
      hairTie: '#0F766E',
      eyeIris: '#66381A',
      eyeIrisInner: '#9B5B2E',
      coat: '#FFFFFF',
      coatShadow: '#DCE6F0',
      scrubs: '#1D9494',
      scrubsShadow: '#0F766E',
      stethoscope: '#123E4B',
      metal: '#B8C7D1',
      shoe: '#FFFFFF',
      shoeShade: '#CBD5E1',
      outline: '#0B2F3A',
    },
    faceGeometry:
      'Yüksek hacimli topuz saç (turkuaz toka), yüzü çevreleyen iki kıvrımlı kahverengi saç tutamı, büyük kahverengi kirpikli gözler, sıcak gülümseme ve güven veren kaş yapısı.',
    bodyGeometry:
      '4.3 baş oranında samimi stilize insan silüeti; doğal omuz-bel geçişi, eklemli kol/el/bacak segmentleri.',
    clothingGeometry:
      'Beyaz yakalı ve cepli veteriner önlüğü (kolda turkuaz pati amblemi), V yaka turkuaz klinik forma ve pantolon, koyu petrol stetoskop, beyaz spor ayakkabı.',
    rigId: 'rig_human_vet_female_v361',
    expressionSet: [
      'friendly',
      'neutral',
      'explaining',
      'curious',
      'surprised',
      'thoughtful',
      'concerned',
      'serious',
      'reassuring',
      'smiling',
      'clinicalWarning',
    ],
    animationSet: VET_ANIMATIONS,
    interactionAnchors: HUMAN_ANCHOR_NAMES,
    supportedViews: ['front', 'frontThreeQuarter', 'sideLeft', 'sideRight'],
    runtimeViewCapabilities: {
      front: 'SUPPORTED',
      frontThreeQuarter: 'SUPPORTED',
      sideRight: 'SUPPORTED',
      sideLeft: 'SUPPORTED',
      rearThreeQuarter: 'UNSUPPORTED',
      back: 'UNSUPPORTED',
    },
    rearViewStatus: 'UNSUPPORTED',
    runtimeCapabilityNotes:
      'M2 excludes veterinarian rear-view integration. Rear directional requests are explicitly rejected.',
    renderStyle: 'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading',
  },

  VETNOT_OWNER_FEMALE_01: {
    id: 'VETNOT_OWNER_FEMALE_01',
    displayNameTr: 'Kadın Hayvan Sahibi',
    roleTr: 'Günlük Ev Sahnesi Hayvan Sahibi',
    version: '3.6.1',
    referenceAsset: 'assets/character-references/pet-owners-01.png',
    referencePublicUrl:
      '/assets/aistudio/Ne_eli_Evcil_Hayvan_Sahipleri-2_57795c62.png',
    referenceCrop: { x: 0.05, y: 0.03, w: 0.46, h: 0.94 },
    species: 'human',
    consistencyLocked: true,
    bodyProportions: {
      totalHeight: 370,
      headRadiusX: 43,
      headRadiusY: 45,
      shoulderHalfW: 39,
      waistHalfW: 27,
      hipHalfW: 39,
      legLength: 152,
      armLength: 110,
    },
    colorPalette: {
      skin: '#FAD0B0',
      skinShadow: '#E3A782',
      skinHighlight: '#FFE5CF',
      blush: 'rgba(244, 130, 114, 0.40)',
      hair: '#7A4322',
      hairShadow: '#522A12',
      hairHighlight: '#B06E3E',
      earringGold: '#FBBF24',
      eyeIris: '#613417',
      eyeIrisInner: '#96572A',
      sweaterCream: '#FFF6E2',
      sweaterStripe: '#165A6C',
      sweaterShadow: '#E8DAC0',
      beltLeather: '#6B3F1D',
      buckleGold: '#FBBF24',
      jeans: '#5C82B5',
      jeansShadow: '#3F608E',
      jeansCuff: '#A9C2E0',
      shoe: '#FFFFFF',
      shoeStripe: '#165A6C',
      outline: '#0B2F3A',
    },
    faceGeometry:
      'Örgülü hacimli yüksek topuz + arkada dalgalı dökülen saç tutamı, yüz çevresinde dalgalı perçemler, küçük altın halka küpeler (#FBBF24), büyük kahverengi gözler ve canlı sıcak ifade.',
    bodyGeometry:
      'Veterinerden ayrışan günlük kıyafet silüeti; hacimli kıvrılmış kazak kolları ve yüksek belli kot pantolon oranları.',
    clothingGeometry:
      'Krem ve koyu petrol yatay çizgili kazak, altın tokalı kahverengi deri kemer, kıvrık paçalı mavi kot pantolon, petrol çizgili beyaz spor ayakkabı.',
    rigId: 'rig_human_owner_female_v361',
    expressionSet: [
      'friendly',
      'neutral',
      'happy',
      'curious',
      'surprised',
      'thoughtful',
      'worried',
      'reassured',
      'smiling',
      'listening',
      'concerned',
    ],
    animationSet: OWNER_ANIMATIONS,
    interactionAnchors: HUMAN_ANCHOR_NAMES,
    supportedViews: ['front', 'frontThreeQuarter', 'sideLeft', 'sideRight'],
    runtimeViewCapabilities: {
      front: 'SUPPORTED',
      frontThreeQuarter: 'SUPPORTED',
      sideRight: 'SUPPORTED',
      sideLeft: 'SUPPORTED',
      rearThreeQuarter: 'UNSUPPORTED',
      back: 'UNSUPPORTED',
    },
    rearViewStatus: 'UNSUPPORTED',
    runtimeCapabilityNotes:
      'hybridCharacterRenderer and public/v363-owner-rig.json explicitly lack rearThreeQuarter and back assets (return NOT_READY). M2 preserves honest NOT_READY behavior.',
    renderStyle: 'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading',
  },

  VETNOT_OWNER_MALE_01: {
    id: 'VETNOT_OWNER_MALE_01',
    displayNameTr: 'Erkek Hayvan Sahibi',
    roleTr: 'Günlük Ev Sahnesi Hayvan Sahibi',
    version: '3.6.1',
    referenceAsset: 'assets/character-references/pet-owners-01.png',
    referencePublicUrl:
      '/assets/aistudio/Ne_eli_Evcil_Hayvan_Sahipleri-2_57795c62.png',
    referenceCrop: { x: 0.49, y: 0.0, w: 0.48, h: 0.98 },
    species: 'human',
    consistencyLocked: true,
    bodyProportions: {
      totalHeight: 392,
      headRadiusX: 45,
      headRadiusY: 48,
      shoulderHalfW: 50,
      waistHalfW: 40,
      hipHalfW: 41,
      legLength: 158,
      armLength: 120,
    },
    colorPalette: {
      skin: '#F8CCA9',
      skinShadow: '#DDA27B',
      skinHighlight: '#FFE3CC',
      blush: 'rgba(240, 128, 110, 0.30)',
      beardStubble: 'rgba(92, 58, 36, 0.28)',
      hair: '#5A341E',
      hairShadow: '#3A2011',
      hairHighlight: '#855334',
      eyeIris: '#5A2F15',
      eyeIrisInner: '#8E5026',
      hoodie: '#14607A',
      hoodieShadow: '#0C4154',
      hoodieHighlight: '#277F9C',
      tshirt: '#FFFFFF',
      tshirtShadow: '#E2E8F0',
      watch: '#2D3748',
      watchScreen: '#4A5568',
      cargo: '#D5AC76',
      cargoShadow: '#B28752',
      cargoCuff: '#C49962',
      shoe: '#FFFFFF',
      shoeStripe: '#14607A',
      outline: '#0B2F3A',
    },
    faceGeometry:
      'Yukarı taranmış hacimli dağınık kahverengi saç, kalın koyu kaşlar, büyük kahverengi gözler, hafif çene/bıyık sakalı ve samimi gülümseme.',
    bodyGeometry:
      'Kadın karakterden daha geniş omuzlu (50 vs 39), düz gövdeli, biraz daha uzun erkek insan oranları.',
    clothingGeometry:
      'Önü açık beyaz bağcıklı koyu petrol kapüşonlu üst, beyaz tişört, sol bilekte koyu akıllı saat, yan cepli kıvrık paçalı bej kargo pantolon, çift petrol çizgili beyaz spor ayakkabı.',
    rigId: 'rig_human_owner_male_v361',
    expressionSet: [
      'friendly',
      'neutral',
      'happy',
      'curious',
      'surprised',
      'thoughtful',
      'worried',
      'reassured',
      'smiling',
      'listening',
      'concerned',
    ],
    animationSet: OWNER_ANIMATIONS,
    interactionAnchors: HUMAN_ANCHOR_NAMES,
    supportedViews: ['front', 'frontThreeQuarter', 'sideLeft', 'sideRight'],
    runtimeViewCapabilities: {
      front: 'SUPPORTED',
      frontThreeQuarter: 'SUPPORTED',
      sideRight: 'SUPPORTED',
      sideLeft: 'SUPPORTED',
      rearThreeQuarter: 'UNSUPPORTED',
      back: 'UNSUPPORTED',
    },
    rearViewStatus: 'UNSUPPORTED',
    runtimeCapabilityNotes:
      'M2 excludes male owner rear-view integration. Rear directional requests are explicitly rejected.',
    renderStyle: 'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading',
  },
};

export const ALL_CHARACTER_IDS: readonly VetNotCharacterId[] = [
  'VETNOT_CAT_01',
  'VETNOT_DOG_01',
  'VETNOT_VET_FEMALE_01',
  'VETNOT_OWNER_FEMALE_01',
  'VETNOT_OWNER_MALE_01',
] as const;

export function getCharacterIdentity(id: VetNotCharacterId): CharacterIdentity {
  return CHARACTER_REGISTRY[id];
}

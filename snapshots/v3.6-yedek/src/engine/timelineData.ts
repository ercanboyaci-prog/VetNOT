import type { AudioAnalysisResult, PhraseCue, SceneId, VideoProjectId, VideoProjectSpec, YouTubePublishMetadata } from './types';

export const DEFAULT_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-04T15_23_59_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_3fce0a37.mp3';

export const DEFAULT_AUDIO_DURATION = 50.755875;

export const BATHROOM_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-05T06_37_20_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_fb7681c1.mp3';

export const BATHROOM_AUDIO_DURATION = 47.568938;

export const DOG_DISEASE_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-05T15_21_10_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_54684f3a.mp3';

export const DOG_DISEASE_AUDIO_DURATION = 39.079125;

export const CAT_NIGHT_WATCH_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-06T16_43_17_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_784ae255.mp3';

export const CAT_NIGHT_WATCH_AUDIO_DURATION = 43.232625;

export const DOG_POOP_WATCH_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-06T17_57_29_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_995fc795.mp3';

export const DOG_POOP_WATCH_AUDIO_DURATION = 37.8775;

export const CAT_ZOOMIES_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-07T10_43_41_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_743f2663.mp3';

export const CAT_ZOOMIES_AUDIO_DURATION = 23.640813;

export const CAT_BITE_LICK_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-09T09_31_19_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_7934f79a.mp3';

export const CAT_BITE_LICK_AUDIO_DURATION = 34.351;

export const CAT_PURR_MYTH_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-09T11_05_31_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_357a3c53.mp3';

export const CAT_PURR_MYTH_AUDIO_DURATION = 35.47425;

export const CAT_HEAD_PRESSING_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-09T13_06_58_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_d5501768.mp3';

export const CAT_HEAD_PRESSING_AUDIO_DURATION = 26.82775;

export const CAT_TABBY_MYTH_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-10T10_36_21_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_e70ddf16.mp3';

export const CAT_TABBY_MYTH_AUDIO_DURATION = 34.429375;

export const CAT_LEG_RUBBING_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-10T14_00_31_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_12e2a65b.mp3';

export const CAT_LEG_RUBBING_AUDIO_DURATION = 42.919125;

export const CAT_POST_MEAL_VOMIT_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-11T09_47_41_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_19f47513.mp3';

export const CAT_POST_MEAL_VOMIT_AUDIO_DURATION = 37.720813;

export const CAT_ADOPTION_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-12T08_24_06_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_a3fee27d.mp3';

export const CAT_ADOPTION_AUDIO_DURATION = 38.922438;

export const CAT_FEEDING_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-12T08_54_33_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_93ab6d72.mp3';

export const CAT_FEEDING_AUDIO_DURATION = 35.395875;

export const CAT_LOVE_SIGNS_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-12T09_36_58_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_df7d6607.mp3';

export const CAT_LOVE_SIGNS_AUDIO_DURATION = 40.280813;

export const DOG_HEAD_TILT_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-13T18_47_33_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_d9a70f1b.mp3';

export const DOG_HEAD_TILT_AUDIO_DURATION = 39.62775;

export const CAT_NAIL_TRIM_AUDIO_URL =
  '/assets/aistudio/vet_not_cat_nail_trim_20s_narration.mp3';

export const CAT_NAIL_TRIM_AUDIO_DURATION = 20.0;

export const CAT_FALL_SURVIVAL_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-16T06_43_36_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_67bc29bc.mp3';

export const CAT_FALL_SURVIVAL_AUDIO_DURATION = 42.919125;

export const CAT_EYE_WATERING_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-16T07_36_03_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_bf79ca6d.mp3';

export const CAT_EYE_WATERING_AUDIO_DURATION = 41.482438;

export const CAT_ONION_GARLIC_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-17T06_29_03_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_05c60d70.mp3';

export const CAT_ONION_GARLIC_AUDIO_DURATION = 28.525688;

export const CAT_DAILY_TUNA_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-17T13_36_27_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_e3182ab2.mp3';

export const CAT_DAILY_TUNA_AUDIO_DURATION = 25.808938;

export const CAT_LILY_TOXIC_AUDIO_URL =
  '/assets/aistudio/ElevenLabs_2026-12-17T16_09_15_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_a66f7c6d.mp3';

export const CAT_LILY_TOXIC_AUDIO_DURATION = 23.640813;

/**
 * Calibrated cues for Video #23 (Zambak Kediler İçin Neden Tehlikeli? Evdeyse Dikkat!)
 * v3.6.4 Shorts Kanal Verisi Optimizasyonu (23.64s, 6 scenes, clinical gate @ 9.26s, CTA @ 17.81s).
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (23.640813s) with measured silence & word timestamps.
 */
export const CAT_LILY_TOXIC_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'zmb-cue-1',
    sceneId: 'ZMB1_HOOK',
    index: 1,
    start: 0.0,
    end: 2.24,
    text: 'Zambak kediler için çok tehlikelidir.',
    keyword: 'ZAMBAK ÇOK TEHLİKELİ',
    location: 'Oturma Odası — İlk 3 Sn Kritik Uyarı',
    cameraNote: 'Cam vazodaki zambak çiçeğine yaklaşan kedi + kırmızı tehlike uyarısı',
    sfxLabel: 'Açılış uyarı pop ve ton',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Zambak', start: 0.06, end: 0.37 },
      { word: 'kediler', start: 0.37, end: 0.83 },
      { word: 'için', start: 0.83, end: 1.14 },
      { word: 'çok', start: 1.14, end: 1.29 },
      { word: 'tehlikelidir.', start: 1.29, end: 2.07 },
    ],
  },
  {
    id: 'zmb-cue-2',
    sceneId: 'ZMB2_MECHANISM',
    index: 2,
    start: 2.24,
    end: 6.45,
    text: 'Yaprağı, poleni ya da vazodaki suyu bile böbreklere zarar verebilir.',
    keyword: 'BÖBREKLERE ZARAR VEREBİLİR',
    location: 'Oturma Odası — Bitki Parçaları Paneli',
    cameraNote: 'Yaprak, polenli zambak çiçeği ve vazo suyu üçlü risk paneli',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Yaprağı,', start: 2.42, end: 2.99 },
      { word: 'poleni', start: 3.1, end: 3.55 },
      { word: 'ya', start: 3.55, end: 3.7 },
      { word: 'da', start: 3.7, end: 3.85 },
      { word: 'vazodaki', start: 3.85, end: 4.45 },
      { word: 'suyu', start: 4.45, end: 4.75 },
      { word: 'bile', start: 4.75, end: 5.05 },
      { word: 'böbreklere', start: 5.05, end: 5.65 },
      { word: 'zarar', start: 5.65, end: 5.95 },
      { word: 'verebilir.', start: 5.95, end: 6.26 },
    ],
  },
  {
    id: 'zmb-cue-3',
    sceneId: 'ZMB2_MECHANISM',
    index: 3,
    start: 6.45,
    end: 9.26,
    text: 'Tüyüne bulaşan poleni yalaması bile yeterlidir.',
    keyword: 'POLENİ YALAMASI BİLE YETERLİ',
    location: 'Oturma Odası — Polen & Tüy Bulaşması',
    cameraNote: 'Zambaktan dökülen turuncu polenler ve kedi tüyü yalama uyarısı',
    sfxLabel: 'Bilimsel uyarı tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Tüyüne', start: 6.64, end: 7.04 },
      { word: 'bulaşan', start: 7.04, end: 7.45 },
      { word: 'poleni', start: 7.45, end: 7.85 },
      { word: 'yalaması', start: 7.85, end: 8.39 },
      { word: 'bile', start: 8.39, end: 8.66 },
      { word: 'yeterlidir.', start: 8.66, end: 9.06 },
    ],
  },
  {
    id: 'zmb-cue-4',
    sceneId: 'ZMB3_CLINICAL_WARNING',
    index: 4,
    start: 9.26,
    end: 14.15,
    text: 'Kusma, halsizlik ya da iştahsızlık varsa hemen acil veterinere gidin.',
    keyword: 'HEMEN ACİL VETERİNER',
    location: 'Veteriner Kliniği — Ne Zaman Veteriner?',
    cameraNote: 'Kırmızı haçlı NE ZAMAN VETERİNER? kartı + zambak simgesi + veteriner ve kedi',
    sfxLabel: 'Klinik dikkat tonu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kusma,', start: 9.46, end: 9.97 },
      { word: 'halsizlik', start: 10.14, end: 10.65 },
      { word: 'ya', start: 10.65, end: 10.82 },
      { word: 'da', start: 10.82, end: 10.99 },
      { word: 'iştahsızlık', start: 10.99, end: 11.67 },
      { word: 'varsa', start: 11.67, end: 12.01 },
      { word: 'hemen', start: 12.01, end: 12.35 },
      { word: 'acil', start: 12.35, end: 12.69 },
      { word: 'veterinere', start: 12.69, end: 13.37 },
      { word: 'gidin.', start: 13.37, end: 13.95 },
    ],
  },
  {
    id: 'zmb-cue-5',
    sceneId: 'ZMB4_SAFE_ACTION',
    index: 5,
    start: 14.15,
    end: 15.85,
    text: 'Evde zambak bulundurmayın.',
    keyword: 'EVDE ZAMBAK BULUNDURMAYIN',
    location: 'Oturma Odası — Güvenli Ev Ortamı',
    cameraNote: 'Vazodaki zambak çiçeği üzerinde kırmızı yasak çarpısı',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Evde', start: 14.34, end: 14.66 },
      { word: 'zambak', start: 14.66, end: 14.98 },
      { word: 'bulundurmayın.', start: 14.98, end: 15.69 },
    ],
  },
  {
    id: 'zmb-cue-6',
    sceneId: 'ZMB4_SAFE_ACTION',
    index: 6,
    start: 15.85,
    end: 17.81,
    text: 'Kedi dostu bitkileri tercih edin.',
    keyword: 'KEDİ DOSTU BİTKİ',
    location: 'Oturma Odası — Kedi Dostu Bitki',
    cameraNote: 'Kedi çimi saksısı yanında mutlu ve güvende kedi',
    sfxLabel: 'Pozitif bitki vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kedi', start: 16.0, end: 16.25 },
      { word: 'dostu', start: 16.25, end: 16.5 },
      { word: 'bitkileri', start: 16.5, end: 17.0 },
      { word: 'tercih', start: 17.0, end: 17.25 },
      { word: 'edin.', start: 17.25, end: 17.6 },
    ],
  },
  {
    id: 'zmb-cue-7',
    sceneId: 'ZMB5_COMMENT_CTA',
    index: 7,
    start: 17.81,
    end: 22.41,
    text: 'Evinizde çiçek yetiştiriyor musunuz, yoksa uzak mı duruyorsunuz? Yorumlara yazın.',
    keyword: 'YORUMLARA YAZIN',
    location: 'Oturma Odası — Etkileşim Sorusu',
    cameraNote: 'Meraklı kedi + 1. Çiçek Var / 2. Uzak Duruyorum seçenekleri',
    sfxLabel: 'Sıcak soru tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Evinizde', start: 18.02, end: 18.42 },
      { word: 'çiçek', start: 18.42, end: 18.62 },
      { word: 'yetiştiriyor', start: 18.62, end: 19.12 },
      { word: 'musunuz,', start: 19.12, end: 19.76 },
      { word: 'yoksa', start: 19.89, end: 20.13 },
      { word: 'uzak', start: 20.13, end: 20.37 },
      { word: 'mı', start: 20.37, end: 20.49 },
      { word: 'duruyorsunuz?', start: 20.49, end: 21.18 },
      { word: 'Yorumlara', start: 21.45, end: 21.9 },
      { word: 'yazın.', start: 21.9, end: 22.24 },
    ],
  },
  {
    id: 'zmb-cue-8',
    sceneId: 'ZMB6_SERIES_BRIDGE',
    index: 8,
    start: 22.41,
    end: CAT_LILY_TOXIC_AUDIO_DURATION,
    text: 'Yeni bölüm yarın.',
    keyword: 'YENİ BÖLÜM YARIN',
    location: 'Vet Not — Kısa Kapanış Mührü',
    cameraNote: 'Zambaksız güvenli ev özeti + abone ol rozeti + dinlenen kedi',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Yeni', start: 22.57, end: 22.84 },
      { word: 'bölüm', start: 22.84, end: 23.12 },
      { word: 'yarın.', start: 23.12, end: 23.53 },
    ],
  },
];

/**
 * Calibrated cues for Video #22 (Kediye Her Gün Ton Balığı Vermek Doğru mu? İşte Gerçek!)
 * v3.6.4 Shorts Kanal Verisi Optimizasyonu (25.81s, 6 scenes, clinical gate @ 10.41s, CTA @ 19.33s).
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (25.808938s) with measured silence & word timestamps.
 */
export const CAT_DAILY_TUNA_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'ctn-cue-1',
    sceneId: 'CTN1_HOOK',
    index: 1,
    start: 0.0,
    end: 2.4,
    text: 'Kediye her gün ton balığı vermeyin.',
    keyword: 'HER GÜN YASAK',
    location: 'Mutfak — İlk 3 Sn Kritik Uyarı',
    cameraNote: 'Açılmış ton balığı konservesi ve HER GÜN ikonu kırmızı çarpıyla kırılır',
    sfxLabel: 'Açılış uyarı pop ve ton',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kediye', start: 0.06, end: 0.527 },
      { word: 'her', start: 0.527, end: 0.683 },
      { word: 'gün', start: 0.683, end: 0.839 },
      { word: 'ton', start: 0.839, end: 0.994 },
      { word: 'balığı', start: 0.994, end: 1.462 },
      { word: 'vermeyin.', start: 1.462, end: 2.17 },
    ],
  },
  {
    id: 'ctn-cue-2',
    sceneId: 'CTN2_NUTRITION_RISK',
    index: 2,
    start: 2.4,
    end: 6.2,
    text: 'Konserve ton balığı kedinin tüm besin ihtiyacını karşılamaz.',
    keyword: 'BESİN DENGESİ EKSİK',
    location: 'Mutfak — Besin İhtiyacı Paneli',
    cameraNote: 'Konserve ton balığı ve eksik temel besin çubukları',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Konserve', start: 2.63, end: 3.063 },
      { word: 'ton', start: 3.063, end: 3.208 },
      { word: 'balığı', start: 3.208, end: 3.641 },
      { word: 'kedinin', start: 3.641, end: 4.074 },
      { word: 'tüm', start: 4.074, end: 4.218 },
      { word: 'besin', start: 4.218, end: 4.507 },
      { word: 'ihtiyacını', start: 4.507, end: 5.229 },
      { word: 'karşılamaz.', start: 5.229, end: 6.03 },
    ],
  },
  {
    id: 'ctn-cue-3',
    sceneId: 'CTN2_NUTRITION_RISK',
    index: 3,
    start: 6.2,
    end: 10.41,
    text: 'Sık verilirse besin eksikliklerine ve cıva birikimine yol açabilir.',
    keyword: 'EKSİKLİK & CIVA RİSKİ',
    location: 'Bilimsel Diyagram — Besin & Cıva Uyarısı',
    cameraNote: 'Vitamin eksikliği ve cıva birikimi ikili risk paneli',
    sfxLabel: 'Bilimsel uyarı tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Sık', start: 6.37, end: 6.533 },
      { word: 'verilirse', start: 6.533, end: 7.185 },
      { word: 'besin', start: 7.185, end: 7.512 },
      { word: 'eksikliklerine', start: 7.512, end: 8.49 },
      { word: 've', start: 8.65, end: 8.758 },
      { word: 'cıva', start: 8.758, end: 8.974 },
      { word: 'birikimine', start: 8.974, end: 9.513 },
      { word: 'yol', start: 9.513, end: 9.621 },
      { word: 'açabilir.', start: 9.621, end: 10.22 },
    ],
  },
  {
    id: 'ctn-cue-4',
    sceneId: 'CTN3_CLINICAL_WARNING',
    index: 4,
    start: 10.41,
    end: 14.96,
    text: 'Halsizlik, kusma ya da iştahsızlık varsa hemen veterinere gidin.',
    keyword: 'HEMEN VETERİNERE',
    location: 'Veteriner Kliniği — Ne Zaman Veteriner?',
    cameraNote: 'Kırmızı haçlı NE ZAMAN VETERİNER? kartı + veteriner hekim ve kedi',
    sfxLabel: 'Klinik dikkat tonu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Halsizlik,', start: 10.61, end: 11.32 },
      { word: 'kusma', start: 11.48, end: 11.864 },
      { word: 'ya', start: 11.864, end: 12.056 },
      { word: 'da', start: 12.056, end: 12.248 },
      { word: 'iştahsızlık', start: 12.248, end: 13.016 },
      { word: 'varsa', start: 13.016, end: 13.4 },
      { word: 'hemen', start: 13.64, end: 13.868 },
      { word: 'veterinere', start: 13.868, end: 14.325 },
      { word: 'gidin.', start: 14.325, end: 14.73 },
    ],
  },
  {
    id: 'ctn-cue-5',
    sceneId: 'CTN4_SAFE_PORTION',
    index: 5,
    start: 14.96,
    end: 17.26,
    text: 'Ton balığını yalnızca ara sıra verin.',
    keyword: 'YALNIZCA ARA SIRA',
    location: 'Oturma Odası — Doğru Sıklık',
    cameraNote: 'İkili karşılaştırma: X her gün / tik ara sıra ödül',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Ton', start: 15.19, end: 15.31 },
      { word: 'balığını', start: 15.31, end: 15.791 },
      { word: 'yalnızca', start: 15.791, end: 16.152 },
      { word: 'ara', start: 16.152, end: 16.393 },
      { word: 'sıra', start: 16.393, end: 16.633 },
      { word: 'verin.', start: 16.633, end: 17.06 },
    ],
  },
  {
    id: 'ctn-cue-6',
    sceneId: 'CTN4_SAFE_PORTION',
    index: 6,
    start: 17.26,
    end: 19.33,
    text: 'Ana besini kedi maması olsun.',
    keyword: 'ANA BESİN MAMA',
    location: 'Oturma Odası — Kedi Maması Kabı',
    cameraNote: 'Kendi mama kabından yiyen mutlu kedi',
    sfxLabel: 'Pozitif mama kabı vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Ana', start: 17.46, end: 17.702 },
      { word: 'besini', start: 17.702, end: 18.065 },
      { word: 'kedi', start: 18.065, end: 18.307 },
      { word: 'maması', start: 18.307, end: 18.67 },
      { word: 'olsun.', start: 18.67, end: 19.1 },
    ],
  },
  {
    id: 'ctn-cue-7',
    sceneId: 'CTN5_COMMENT_CTA',
    index: 7,
    start: 19.33,
    end: 23.41,
    text: 'Kediniz ton balığına koşuyor mu, ilgilenmiyor mu? Yorumlara yazın.',
    keyword: 'YORUMLARA YAZIN',
    location: 'Mutfak — Etkileşim Sorusu',
    cameraNote: 'Meraklı kedi + 1. Koşuyor mu / 2. İlgilenmiyor mu seçenekleri',
    sfxLabel: 'Sıcak soru tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kediniz', start: 19.55, end: 19.926 },
      { word: 'ton', start: 19.926, end: 20.052 },
      { word: 'balığına', start: 20.052, end: 20.554 },
      { word: 'koşuyor', start: 20.554, end: 20.93 },
      { word: 'mu,', start: 20.93, end: 21.2 },
      { word: 'ilgilenmiyor', start: 21.41, end: 21.94 },
      { word: 'mu?', start: 21.94, end: 22.21 },
      { word: 'Yorumlara', start: 22.45, end: 22.853 },
      { word: 'yazın.', start: 22.853, end: 23.21 },
    ],
  },
  {
    id: 'ctn-cue-8',
    sceneId: 'CTN6_SERIES_BRIDGE',
    index: 8,
    start: 23.41,
    end: CAT_DAILY_TUNA_AUDIO_DURATION,
    text: 'Serinin devamı yarın. Abone olun.',
    keyword: 'SERİ DEVAMI YARIN',
    location: 'Vet Not — Kısa Kapanış Mührü',
    cameraNote: 'Kısa Vet Not özet mührü + dinlenen sakin kedi',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Serinin', start: 23.62, end: 23.994 },
      { word: 'devamı', start: 23.994, end: 24.368 },
      { word: 'yarın.', start: 24.368, end: 24.81 },
      { word: 'Abone', start: 25.15, end: 25.393 },
      { word: 'olun.', start: 25.393, end: 25.68 },
    ],
  },
];

/**
 * Calibrated cues for Video #21 (Kedinize Soğan ve Sarımsak Neden Verilmez? Sebebi Ciddi!)
 * v3.6.4 Shorts Kanal Verisi Optimizasyonu (28.53s, 6 scenes, clinical gate @ 9.36s, CTA @ 20.71s).
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (28.525688s) with measured silence & word timestamps.
 */
export const CAT_ONION_GARLIC_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cog-cue-1',
    sceneId: 'COG1_HOOK',
    index: 1,
    start: 0.0,
    end: 2.3,
    text: 'Kedinize soğan ve sarımsak vermeyin.',
    keyword: 'SOĞAN & SARIMSAK YASAK',
    location: 'Mutfak — İlk 3 Sn Kritik Uyarı',
    cameraNote: 'Mutfak tezgâhında kırmızı çarpı ile kırılan soğan ve sarımsak + endişeli kedi',
    sfxLabel: 'Açılış uyarı pop ve ton',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kedinize', start: 0.06, end: 0.626 },
      { word: 'soğan', start: 0.626, end: 0.909 },
      { word: 've', start: 0.909, end: 1.051 },
      { word: 'sarımsak', start: 1.051, end: 1.476 },
      { word: 'vermeyin.', start: 1.476, end: 2.12 },
    ],
  },
  {
    id: 'cog-cue-2',
    sceneId: 'COG2_TOXIC_MECHANISM',
    index: 2,
    start: 2.3,
    end: 5.8,
    text: 'Çiğ, pişmiş ya da toz halinde olması fark etmez.',
    keyword: 'ÇİĞ · PİŞMİŞ · TOZ',
    location: 'Mutfak — Tüm Formlar Tehlikeli',
    cameraNote: 'Üçlü form karşılaştırması: çiğ dilim, pişmiş yemek ve toz baharat',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Çiğ,', start: 2.48, end: 2.87 },
      { word: 'pişmiş', start: 3.01, end: 3.346 },
      { word: 'ya', start: 3.346, end: 3.513 },
      { word: 'da', start: 3.513, end: 3.681 },
      { word: 'toz', start: 3.681, end: 3.849 },
      { word: 'halinde', start: 3.849, end: 4.352 },
      { word: 'olması', start: 4.352, end: 4.856 },
      { word: 'fark', start: 4.856, end: 5.024 },
      { word: 'etmez.', start: 5.024, end: 5.62 },
    ],
  },
  {
    id: 'cog-cue-3',
    sceneId: 'COG2_TOXIC_MECHANISM',
    index: 3,
    start: 5.8,
    end: 9.36,
    text: 'Kırmızı kan hücrelerine zarar verip kansızlığa yol açabilir.',
    keyword: 'KAN HÜCRESİ HASARI',
    location: 'Bilimsel Diyagram — Kırmızı Kan Hücreleri',
    cameraNote: 'Sağlıklı vs oksidatif hasarlı kırmızı kan hücresi animasyonu',
    sfxLabel: 'Bilimsel vurgu tonu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kırmızı', start: 5.98, end: 6.381 },
      { word: 'kan', start: 6.381, end: 6.515 },
      { word: 'hücrelerine', start: 6.515, end: 7.184 },
      { word: 'zarar', start: 7.184, end: 7.451 },
      { word: 'verip', start: 7.451, end: 7.719 },
      { word: 'kansızlığa', start: 7.719, end: 8.254 },
      { word: 'yol', start: 8.254, end: 8.388 },
      { word: 'açabilir.', start: 8.388, end: 9.13 },
    ],
  },
  {
    id: 'cog-cue-4',
    sceneId: 'COG3_CLINICAL_EMERGENCY',
    index: 4,
    start: 9.36,
    end: 10.9,
    text: 'Yediyse beklemeyin.',
    keyword: 'YEDİYSE BEKLEMEYİN',
    location: 'Veteriner Kliniği — Acil Değerlendirme',
    cameraNote: 'Kırmızı haçlı NE ZAMAN VETERİNER? kartı + veteriner ve kedi',
    sfxLabel: 'Klinik geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Yediyse', start: 9.6, end: 9.986 },
      { word: 'beklemeyin.', start: 9.986, end: 10.7 },
    ],
  },
  {
    id: 'cog-cue-5',
    sceneId: 'COG3_CLINICAL_EMERGENCY',
    index: 5,
    start: 10.9,
    end: 16.3,
    text: 'Halsizlik, solgun diş eti ya da koyu renkli idrar varsa hemen veterinere gidin.',
    keyword: 'HEMEN VETERİNERE',
    location: 'Veteriner Kliniği — 3 Acil Belirti',
    cameraNote: 'Halsizlik, solgun diş eti, koyu renkli idrar belirtileri + veteriner hekim',
    sfxLabel: 'Klinik alarm dikkat tonu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Halsizlik,', start: 11.1, end: 11.81 },
      { word: 'solgun', start: 11.97, end: 12.342 },
      { word: 'diş', start: 12.342, end: 12.528 },
      { word: 'eti', start: 12.528, end: 12.9 },
      { word: 'ya', start: 12.9, end: 13.086 },
      { word: 'da', start: 13.086, end: 13.272 },
      { word: 'koyu', start: 13.272, end: 13.644 },
      { word: 'renkli', start: 13.644, end: 14.016 },
      { word: 'idrar', start: 14.016, end: 14.388 },
      { word: 'varsa', start: 14.388, end: 14.76 },
      { word: 'hemen', start: 14.91, end: 15.149 },
      { word: 'veterinere', start: 15.149, end: 15.626 },
      { word: 'gidin.', start: 15.626, end: 16.05 },
    ],
  },
  {
    id: 'cog-cue-6',
    sceneId: 'COG4_SAFE_PREVENTION',
    index: 6,
    start: 16.3,
    end: 18.28,
    text: 'Sofranızdakini paylaşmayın.',
    keyword: 'SOFRA YEMEĞİ YOK',
    location: 'Oturma Odası — Güvenli Beslenme',
    cameraNote: 'İkili kart: X sofra yemeği / tik kedi maması + mama kabı',
    sfxLabel: 'Kart geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Sofranızdakini', start: 16.55, end: 17.355 },
      { word: 'paylaşmayın.', start: 17.355, end: 18.1 },
    ],
  },
  {
    id: 'cog-cue-7',
    sceneId: 'COG4_SAFE_PREVENTION',
    index: 7,
    start: 18.28,
    end: 20.71,
    text: 'Kediye yalnızca kendi mamasını verin.',
    keyword: 'YALNIZCA KEDİ MAMASI',
    location: 'Oturma Odası — Doğru Mama Kabı',
    cameraNote: 'Mutlu kedinin kendi mama kabından yemesi',
    sfxLabel: 'Pozitif mama kabı vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kediye', start: 18.46, end: 18.85 },
      { word: 'yalnızca', start: 18.85, end: 19.239 },
      { word: 'kendi', start: 19.239, end: 19.499 },
      { word: 'mamasını', start: 19.499, end: 20.019 },
      { word: 'verin.', start: 20.019, end: 20.48 },
    ],
  },
  {
    id: 'cog-cue-8',
    sceneId: 'COG5_COMMENT_CTA',
    index: 8,
    start: 20.71,
    end: 24.52,
    text: 'Kediniz mutfakta yemeğinize hiç uzandı mı? Yorumlara yazın.',
    keyword: 'YORUMLARA YAZIN',
    location: 'Mutfak — Etkileşim Sorusu',
    cameraNote: 'Mutfakta merakla etrafa bakan kedi + 1. Evet / 2. Hayır soru kartı',
    sfxLabel: 'Sıcak soru tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kediniz', start: 20.94, end: 21.325 },
      { word: 'mutfakta', start: 21.325, end: 21.709 },
      { word: 'yemeğinize', start: 21.709, end: 22.35 },
      { word: 'hiç', start: 22.35, end: 22.478 },
      { word: 'uzandı', start: 22.478, end: 22.863 },
      { word: 'mı?', start: 22.863, end: 23.19 },
      { word: 'Yorumlara', start: 23.53, end: 23.943 },
      { word: 'yazın.', start: 23.943, end: 24.31 },
    ],
  },
  {
    id: 'cog-cue-9',
    sceneId: 'COG6_SERIES_BRIDGE',
    index: 9,
    start: 24.52,
    end: CAT_ONION_GARLIC_AUDIO_DURATION,
    text: 'Zehirli gıdalar serisinin ikinci bölümü yarın. Abone olun.',
    keyword: 'ZEHİRLİ GIDALAR #2 YARIN',
    location: 'Vet Not — Seri Bağlantısı & Kapanış',
    cameraNote: 'Kısa Vet Not özet mührü + Zehirli Gıdalar #2 yarın kartı + sakin kedi',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Zehirli', start: 24.73, end: 25.131 },
      { word: 'gıdalar', start: 25.131, end: 25.531 },
      { word: 'serisinin', start: 25.531, end: 26.065 },
      { word: 'ikinci', start: 26.065, end: 26.466 },
      { word: 'bölümü', start: 26.466, end: 26.866 },
      { word: 'yarın.', start: 26.866, end: 27.34 },
      { word: 'Abone', start: 27.66, end: 27.944 },
      { word: 'olun.', start: 27.944, end: 28.28 },
    ],
  },
];

/**
 * Calibrated cues for Video #20 (Kedinizin Gözü Sulanıyorsa Sakın Bunu Yapmayın!)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (41.482438s) with exact silence & sub-clause word timestamps.
 */
export const CAT_EYE_WATERING_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cew-cue-1',
    sceneId: 'CEW1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.09,
    text: 'Kedinizin gözü sulanıyorsa sakın insan göz damlalarını kullanmayın.',
    keyword: 'SAKIN KULLANMAYIN',
    location: 'Oturma Odası — Kritik Uyarı',
    cameraNote: 'Sulu gözlü meraklı kedi ve insan göz damlası yasak kartı',
    sfxLabel: 'Hafif uyarı pop ve dikkat tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kedinizin', start: 0.09, end: 0.632 },
      { word: 'gözü', start: 0.632, end: 0.903 },
      { word: 'sulanıyorsa', start: 0.903, end: 1.58 },
      { word: 'sakın', start: 1.74, end: 2.053 },
      { word: 'insan', start: 2.053, end: 2.366 },
      { word: 'göz', start: 2.366, end: 2.522 },
      { word: 'damlalarını', start: 2.522, end: 3.304 },
      { word: 'kullanmayın.', start: 3.304, end: 3.93 },
    ],
  },
  {
    id: 'cew-cue-2',
    sceneId: 'CEW2_DROP_RISK',
    index: 2,
    start: 4.09,
    end: 10.65,
    text: 'İnsanlar için üretilen damlalar kedinizin göz dokusuna zarar verebilir ve var olan sorun hızla kötüleşebilir.',
    keyword: 'GÖZ DOKUSU RİSKİ',
    location: 'Oturma Odası — Damla Riski',
    cameraNote: 'Kedi göz dokusu diyagramı ve risk artışı kartı',
    sfxLabel: 'Kart geçiş pop ve dikkat tonu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'İnsanlar', start: 4.24, end: 4.668 },
      { word: 'için', start: 4.668, end: 4.953 },
      { word: 'üretilen', start: 4.953, end: 5.523 },
      { word: 'damlalar', start: 5.523, end: 5.95 },
      { word: 'kedinizin', start: 6.09, end: 6.613 },
      { word: 'göz', start: 6.613, end: 6.743 },
      { word: 'dokusuna', start: 6.743, end: 7.266 },
      { word: 'zarar', start: 7.266, end: 7.527 },
      { word: 'verebilir', start: 7.527, end: 8.05 },
      { word: 've', start: 8.29, end: 8.447 },
      { word: 'var', start: 8.447, end: 8.604 },
      { word: 'olan', start: 8.604, end: 8.919 },
      { word: 'sorun', start: 8.919, end: 9.233 },
      { word: 'hızla', start: 9.233, end: 9.547 },
      { word: 'kötüleşebilir.', start: 9.547, end: 10.49 },
    ],
  },
  {
    id: 'cew-cue-3',
    sceneId: 'CEW3_CAUSES',
    index: 3,
    start: 10.65,
    end: 15.39,
    text: 'Kedilerde göz sulanması basit bir toz ya da tüy kaçmasından kaynaklanabilir.',
    keyword: 'TOZ & TÜY',
    location: 'Oturma Odası — Basit Sebepler',
    cameraNote: 'Toz ve tüy kaçması ikili kartı + meraklı kedi',
    sfxLabel: 'Kart geçiş pop ve bilimsel tını',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kedilerde', start: 10.82, end: 11.451 },
      { word: 'göz', start: 11.451, end: 11.609 },
      { word: 'sulanması', start: 11.609, end: 12.24 },
      { word: 'basit', start: 12.45, end: 12.779 },
      { word: 'bir', start: 12.779, end: 12.944 },
      { word: 'toz', start: 12.944, end: 13.109 },
      { word: 'ya', start: 13.109, end: 13.274 },
      { word: 'da', start: 13.274, end: 13.438 },
      { word: 'tüy', start: 13.438, end: 13.603 },
      { word: 'kaçmasından', start: 13.603, end: 14.262 },
      { word: 'kaynaklanabilir.', start: 14.262, end: 15.25 },
    ],
  },
  {
    id: 'cew-cue-4',
    sceneId: 'CEW3_CAUSES',
    index: 4,
    start: 15.39,
    end: 21.17,
    text: 'Ama enfeksiyon, alerji, kornea çiziği ya da gözyaşı kanalı tıkanıklığı da sebep olabilir.',
    keyword: 'TIBBİ SEBEPLER',
    location: 'Oturma Odası — Tıbbi Nedenler',
    cameraNote: 'Enfeksiyon, alerji, kornea çiziği, kanal tıkanıklığı dörtlü kart',
    sfxLabel: 'Bilimsel geçiş vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Ama', start: 15.54, end: 15.88 },
      { word: 'enfeksiyon,', start: 15.88, end: 16.56 },
      { word: 'alerji,', start: 16.69, end: 17.28 },
      { word: 'kornea', start: 17.53, end: 18.01 },
      { word: 'çiziği', start: 18.01, end: 18.49 },
      { word: 'ya', start: 18.6, end: 18.721 },
      { word: 'da', start: 18.721, end: 18.841 },
      { word: 'gözyaşı', start: 18.841, end: 19.203 },
      { word: 'kanalı', start: 19.203, end: 19.564 },
      { word: 'tıkanıklığı', start: 19.564, end: 20.167 },
      { word: 'da', start: 20.167, end: 20.287 },
      { word: 'sebep', start: 20.287, end: 20.528 },
      { word: 'olabilir.', start: 20.528, end: 21.01 },
    ],
  },
  {
    id: 'cew-cue-5',
    sceneId: 'CEW4_SAFE_CLEAN',
    index: 5,
    start: 21.17,
    end: 22.72,
    text: 'Gözü çayla silmeyin.',
    keyword: 'ÇAYLA SİLMEYİN',
    location: 'Oturma Odası — Yanlış Yöntem Uyarısı',
    cameraNote: 'Üzeri kırmızı çarpılı çay bardağı ve huzursuz kedi',
    sfxLabel: 'Kısa uyarı vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Gözü', start: 21.32, end: 21.677 },
      { word: 'çayla', start: 21.677, end: 22.034 },
      { word: 'silmeyin.', start: 22.034, end: 22.57 },
    ],
  },
  {
    id: 'cew-cue-6',
    sceneId: 'CEW4_SAFE_CLEAN',
    index: 6,
    start: 22.72,
    end: 29.49,
    text: 'Sadece ılık su veya steril serumla ıslattığınız temiz bir gazlı bezle göz çevresini nazikçe temizleyin.',
    keyword: 'DOĞRU TEMİZLİK',
    location: 'Oturma Odası — Gazlı Bez & Serum',
    cameraNote: 'Ilık su / steril serum ve temiz gazlı bez kartları',
    sfxLabel: 'Temiz onay tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Sadece', start: 22.87, end: 23.43 },
      { word: 'ılık', start: 23.43, end: 23.803 },
      { word: 'su', start: 23.803, end: 23.99 },
      { word: 'veya', start: 24.15, end: 24.482 },
      { word: 'steril', start: 24.482, end: 24.813 },
      { word: 'serumla', start: 24.813, end: 25.311 },
      { word: 'ıslattığınız', start: 25.311, end: 26.139 },
      { word: 'temiz', start: 26.139, end: 26.471 },
      { word: 'bir', start: 26.471, end: 26.637 },
      { word: 'gazlı', start: 26.637, end: 26.968 },
      { word: 'bezle', start: 26.968, end: 27.3 },
      { word: 'göz', start: 27.51, end: 27.661 },
      { word: 'çevresini', start: 27.661, end: 28.264 },
      { word: 'nazikçe', start: 28.264, end: 28.717 },
      { word: 'temizleyin.', start: 28.717, end: 29.32 },
    ],
  },
  {
    id: 'cew-cue-7',
    sceneId: 'CEW5_CLINICAL_WARNING',
    index: 7,
    start: 29.49,
    end: 36.74,
    text: 'Ancak gözde kızarıklık, şişlik, sarı yeşil akıntı ya da göz kısma varsa hiç beklemeden veteriner hekime başvurun.',
    keyword: 'ACİL VETERİNER',
    location: 'Klinik Sahnesi — Alarm Belirtileri',
    cameraNote: 'Kızarıklık, şişlik, sarı-yeşil akıntı ve göz kısma uyarı kartı',
    sfxLabel: 'Klinik uyarı vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Ancak', start: 29.66, end: 29.998 },
      { word: 'gözde', start: 29.998, end: 30.335 },
      { word: 'kızarıklık,', start: 30.335, end: 31.01 },
      { word: 'şişlik,', start: 31.15, end: 31.68 },
      { word: 'sarı', start: 31.88, end: 32.177 },
      { word: 'yeşil', start: 32.177, end: 32.474 },
      { word: 'akıntı', start: 32.474, end: 32.92 },
      { word: 'ya', start: 33.1, end: 33.28 },
      { word: 'da', start: 33.28, end: 33.46 },
      { word: 'göz', start: 33.46, end: 33.64 },
      { word: 'kısma', start: 33.64, end: 34.0 },
      { word: 'varsa', start: 34.0, end: 34.36 },
      { word: 'hiç', start: 34.58, end: 34.714 },
      { word: 'beklemeden', start: 34.714, end: 35.25 },
      { word: 'veteriner', start: 35.25, end: 35.786 },
      { word: 'hekime', start: 35.786, end: 36.188 },
      { word: 'başvurun.', start: 36.188, end: 36.59 },
    ],
  },
  {
    id: 'cew-cue-8',
    sceneId: 'CEW6_INTERACTIVE_CTA',
    index: 8,
    start: 36.74,
    end: CAT_EYE_WATERING_AUDIO_DURATION,
    text: 'Peki sizin kedinizde hiç göz sulanması oldu mu? Deneyimlerinizi yorumlarda paylaşın.',
    keyword: 'YORUMLARDA PAYLAŞIN',
    location: 'Oturma Odası — İkili Soru Kartı',
    cameraNote: '1. Evet, oldu / 2. Hayır, olmadı seçeneklerine bakan kedi',
    sfxLabel: 'İkili seçim tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Peki', start: 36.9, end: 37.189 },
      { word: 'sizin', start: 37.189, end: 37.479 },
      { word: 'kedinizde', start: 37.479, end: 38.058 },
      { word: 'hiç', start: 38.058, end: 38.202 },
      { word: 'göz', start: 38.202, end: 38.347 },
      { word: 'sulanması', start: 38.347, end: 38.926 },
      { word: 'oldu', start: 38.926, end: 39.215 },
      { word: 'mu?', start: 39.215, end: 39.36 },
      { word: 'Deneyimlerinizi', start: 39.66, end: 40.44 },
      { word: 'yorumlarda', start: 40.44, end: 40.96 },
      { word: 'paylaşın.', start: 40.96, end: 41.35 },
    ],
  },
];

/**
 * Calibrated cues for Video #19 (Kediler Yüksekten Düşünce Neden Daha Az Yaralanır!)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (42.92s) with exact silence & sub-clause word timestamps.
 */
export const CAT_FALL_SURVIVAL_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cfs-cue-1',
    sceneId: 'CFS1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.53,
    text: 'Kediler yüksekten düştüğünde neden daha az yaralanır, hiç merak etmediniz mi?',
    keyword: 'YÜKSEKTEN DÜŞME',
    location: 'Oturma Odası — Yüksek Tırmanma Rafı',
    cameraNote: 'Yüksek raftan aşağı bakan meraklı/şaşkın kedi ve açılış kancası',
    sfxLabel: 'Hafif açılış pop ve merak tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kediler', start: 0.08, end: 0.522 },
      { word: 'yüksekten', start: 0.522, end: 0.963 },
      { word: 'düştüğünde', start: 0.963, end: 1.552 },
      { word: 'neden', start: 1.552, end: 1.847 },
      { word: 'daha', start: 1.847, end: 2.141 },
      { word: 'az', start: 2.141, end: 2.289 },
      { word: 'yaralanır,', start: 2.289, end: 3.01 },
      { word: 'hiç', start: 3.19, end: 3.312 },
      { word: 'merak', start: 3.312, end: 3.557 },
      { word: 'etmediniz', start: 3.557, end: 4.046 },
      { word: 'mi?', start: 4.046, end: 4.34 },
    ],
  },
  {
    id: 'cfs-cue-2',
    sceneId: 'CFS2_RIGHTING_REFLEX',
    index: 2,
    start: 4.53,
    end: 9.83,
    text: 'İlk olarak iç kulaklarındaki denge sistemi yukarıyı ve aşağıyı anında algılar.',
    keyword: '1. SIR · İÇ KULAK',
    location: 'Oturma Odası — Denge Sistemi',
    cameraNote: 'İç kulak denge halkaları, yukarı-aşağı algı okları ve başını eğen kedi',
    sfxLabel: 'Kart geçiş pop ve bilimsel tını',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'İlk', start: 4.72, end: 4.893 },
      { word: 'olarak', start: 4.893, end: 5.41 },
      { word: 'iç', start: 5.54, end: 5.697 },
      { word: 'kulaklarındaki', start: 5.697, end: 6.643 },
      { word: 'denge', start: 6.643, end: 6.957 },
      { word: 'sistemi', start: 6.957, end: 7.43 },
      { word: 'yukarıyı', start: 7.55, end: 8.067 },
      { word: 've', start: 8.067, end: 8.196 },
      { word: 'aşağıyı', start: 8.196, end: 8.713 },
      { word: 'anında', start: 8.713, end: 9.101 },
      { word: 'algılar.', start: 9.101, end: 9.67 },
    ],
  },
  {
    id: 'cfs-cue-3',
    sceneId: 'CFS2_RIGHTING_REFLEX',
    index: 3,
    start: 9.83,
    end: 14.06,
    text: 'Esnek omurgaları sayesinde hızla dönerek dört ayak üzerine inerler.',
    keyword: 'ESNEK OMURGA',
    location: 'Oturma Odası — Doğrultma Refleksi',
    cameraNote: 'Ters konumdan hızla dönüp dört ayak üzerine inen esnek omurga şeması',
    sfxLabel: 'Dönüş vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Esnek', start: 9.99, end: 10.274 },
      { word: 'omurgaları', start: 10.274, end: 10.984 },
      { word: 'sayesinde', start: 10.984, end: 11.552 },
      { word: 'hızla', start: 11.552, end: 11.836 },
      { word: 'dönerek', start: 11.836, end: 12.262 },
      { word: 'dört', start: 12.262, end: 12.404 },
      { word: 'ayak', start: 12.404, end: 12.687 },
      { word: 'üzerine', start: 12.687, end: 13.255 },
      { word: 'inerler.', start: 13.255, end: 13.88 },
    ],
  },
  {
    id: 'cfs-cue-4',
    sceneId: 'CFS3_PARACHUTE_DRAG',
    index: 4,
    start: 14.06,
    end: 18.82,
    text: 'İkinci olarak düşerken bacaklarını yana doğru açıp vücutlarını gevşetirler.',
    keyword: '2. SIR · VÜCUT AÇILIMI',
    location: 'Oturma Odası — Paraşüt Etkisi',
    cameraNote: 'Bacaklarını yana açıp gevşeyen kedi silueti ve yukarı bakan kedi',
    sfxLabel: 'Hafif hava akışı ve geçiş pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'İkinci', start: 14.24, end: 14.688 },
      { word: 'olarak', start: 14.688, end: 15.137 },
      { word: 'düşerken', start: 15.137, end: 15.585 },
      { word: 'bacaklarını', start: 15.585, end: 16.333 },
      { word: 'yana', start: 16.333, end: 16.632 },
      { word: 'doğru', start: 16.632, end: 16.931 },
      { word: 'açıp', start: 16.931, end: 17.23 },
      { word: 'vücutlarını', start: 17.43, end: 18.017 },
      { word: 'gevşetirler.', start: 18.017, end: 18.65 },
    ],
  },
  {
    id: 'cfs-cue-5',
    sceneId: 'CFS3_PARACHUTE_DRAG',
    index: 5,
    start: 18.82,
    end: 23.11,
    text: 'Bu sayede hava direnci artar ve bir paraşüt gibi düşüşleri yavaşlar.',
    keyword: 'PARAŞÜT ETKİSİ',
    location: 'Oturma Odası — Hava Direnci',
    cameraNote: 'Paraşüt kubbesi ve yukarı yönlü hava direnci oklarıyla yavaşlayan düşüş',
    sfxLabel: 'Yumuşak rüzgar / hava süzülüşü',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Bu', start: 19.0, end: 19.149 },
      { word: 'sayede', start: 19.149, end: 19.597 },
      { word: 'hava', start: 19.597, end: 19.895 },
      { word: 'direnci', start: 19.895, end: 20.343 },
      { word: 'artar', start: 20.343, end: 20.642 },
      { word: 've', start: 20.642, end: 20.791 },
      { word: 'bir', start: 20.791, end: 20.94 },
      { word: 'paraşüt', start: 20.94, end: 21.388 },
      { word: 'gibi', start: 21.388, end: 21.686 },
      { word: 'düşüşleri', start: 21.686, end: 22.283 },
      { word: 'yavaşlar.', start: 22.283, end: 22.94 },
    ],
  },
  {
    id: 'cfs-cue-6',
    sceneId: 'CFS4_PAW_ABSORPTION',
    index: 6,
    start: 23.11,
    end: 28.21,
    text: 'Yere değdikleri anda güçlü bacakları ve yumuşak pati yastıkları darbeyi emer.',
    keyword: '3. SIR · PATİ YASTIĞI',
    location: 'Oturma Odası — Darbe Emilimi',
    cameraNote: 'Yay gibi esneyen bacaklar, pembe pati yastığı yakın çekimi ve yumuşak iniş',
    sfxLabel: 'Yumuşak iniş ve pati emilim sesi',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Yere', start: 23.28, end: 23.595 },
      { word: 'değdikleri', start: 23.595, end: 24.225 },
      { word: 'anda', start: 24.225, end: 24.54 },
      { word: 'güçlü', start: 24.67, end: 24.971 },
      { word: 'bacakları', start: 24.971, end: 25.573 },
      { word: 've', start: 25.573, end: 25.723 },
      { word: 'yumuşak', start: 25.723, end: 26.174 },
      { word: 'pati', start: 26.174, end: 26.475 },
      { word: 'yastıkları', start: 26.475, end: 27.077 },
      { word: 'darbeyi', start: 27.077, end: 27.528 },
      { word: 'emer.', start: 27.528, end: 28.04 },
    ],
  },
  {
    id: 'cfs-cue-7',
    sceneId: 'CFS5_SAFETY_NET_CLINIC',
    index: 7,
    start: 28.21,
    end: 34.24,
    text: 'Ama yine de tamamen güvende değillerdir. Yüksekten düşmek kırıklara ve iç kanamaya yol açabilir.',
    keyword: 'GÜVENLİK UYARISI',
    location: 'Klinik Sahnesi — Risk Uyarısı',
    cameraNote: 'Kırmızı kırık ve iç kanama uyarısı kartı + temkinli kedi',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Ama', start: 28.37, end: 28.641 },
      { word: 'yine', start: 28.641, end: 28.911 },
      { word: 'de', start: 28.911, end: 29.047 },
      { word: 'tamamen', start: 29.047, end: 29.453 },
      { word: 'güvende', start: 29.453, end: 29.859 },
      { word: 'değillerdir.', start: 29.859, end: 30.59 },
      { word: 'Yüksekten', start: 30.93, end: 31.37 },
      { word: 'düşmek', start: 31.37, end: 31.664 },
      { word: 'kırıklara', start: 31.664, end: 32.251 },
      { word: 've', start: 32.251, end: 32.397 },
      { word: 'iç', start: 32.397, end: 32.544 },
      { word: 'kanamaya', start: 32.544, end: 33.131 },
      { word: 'yol', start: 33.131, end: 33.278 },
      { word: 'açabilir.', start: 33.278, end: 34.07 },
    ],
  },
  {
    id: 'cfs-cue-8',
    sceneId: 'CFS5_SAFETY_NET_CLINIC',
    index: 8,
    start: 34.24,
    end: 39.46,
    text: 'Pencerelerinize mutlaka güvenlik filesi takın, kediniz düşerse hemen veterinere gidin.',
    keyword: 'GÜVENLİK FİLESİ',
    location: 'Klinik Sahnesi — Önlem & Acil Veteriner',
    cameraNote: 'Pencere güvenlik filesi ikonu ve acil veteriner yönlendirmesi',
    sfxLabel: 'Sakin bilgilendirme vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Pencerelerinize', start: 34.41, end: 35.277 },
      { word: 'mutlaka', start: 35.277, end: 35.648 },
      { word: 'güvenlik', start: 35.648, end: 36.02 },
      { word: 'filesi', start: 36.02, end: 36.391 },
      { word: 'takın,', start: 36.391, end: 36.75 },
      { word: 'kediniz', start: 37.08, end: 37.484 },
      { word: 'düşerse', start: 37.484, end: 37.889 },
      { word: 'hemen', start: 37.889, end: 38.158 },
      { word: 'veterinere', start: 38.158, end: 38.832 },
      { word: 'gidin.', start: 38.832, end: 39.29 },
    ],
  },
  {
    id: 'cfs-cue-9',
    sceneId: 'CFS6_INTERACTIVE_CTA',
    index: 9,
    start: 39.46,
    end: CAT_FALL_SURVIVAL_AUDIO_DURATION,
    text: 'Sizin pencerelerinizde kedi fileleri var mı? Yorumlarda yazın.',
    keyword: 'YORUMLARDA YAZIN',
    location: 'Oturma Odası — İkili Soru Kartı',
    cameraNote: '1. Evet, file var / 2. Henüz yok seçeneklerine bakan kedi',
    sfxLabel: 'İkili seçim tınısı',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Sizin', start: 39.63, end: 39.856 },
      { word: 'pencerelerinizde', start: 39.856, end: 40.647 },
      { word: 'kedi', start: 40.647, end: 40.873 },
      { word: 'fileleri', start: 40.873, end: 41.326 },
      { word: 'var', start: 41.326, end: 41.439 },
      { word: 'mı?', start: 41.439, end: 41.71 },
      { word: 'Yorumlarda', start: 42.0, end: 42.438 },
      { word: 'yazın.', start: 42.438, end: 42.81 },
    ],
  },
];

/**
 * Calibrated cues for Video #18 (Kedinizin Tırnağını Böyle Kesmeyin! Doğru Yöntem 20 Saniyede)
 * Exact 20.00s timeline with measured clause-split word timestamps (first word at 0.20s).
 */
export const CAT_NAIL_TRIM_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cnt-cue-1',
    sceneId: 'CNT1_HOOK',
    index: 1,
    start: 0.0,
    end: 3.0,
    text: 'Kedinizin tırnağını normal makasla asla kesmeyin!',
    keyword: 'BÖYLE KESME!',
    location: 'Oturma Odası — Açılış Kancası',
    cameraNote: 'Pop-in uyarı kutusu, sallanan makas tabelası ve şaşkın kedi',
    sfxLabel: '0.3 sn çat efekti ve hafif açılış pop',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Kedinizin', start: 0.2, end: 0.719 },
      { word: 'tırnağını', start: 0.719, end: 1.238 },
      { word: 'normal', start: 1.238, end: 1.497 },
      { word: 'makasla', start: 1.497, end: 1.886 },
      { word: 'asla', start: 2.011, end: 2.306 },
      { word: 'kesmeyin!', start: 2.306, end: 2.748 },
    ],
  },
  {
    id: 'cnt-cue-2',
    sceneId: 'CNT2_PAW_CLIPPER',
    index: 2,
    start: 3.0,
    end: 8.0,
    text: 'Özel kedi tırnak makası alın ve pati yastığına hafifçe bastırıp tırnağı çıkarın.',
    keyword: '1. ADIM · ÖZEL MAKAS',
    location: 'Oturma Odası — Adım 1 & Pati Yakın Çekimi',
    cameraNote: 'İki ikonlu kart ardından 2.5 sn animasyonlu pati yastığı baskısı',
    sfxLabel: 'Hafif kart geçiş whoosh/pop efekti',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Özel', start: 3.05, end: 3.367 },
      { word: 'kedi', start: 3.367, end: 3.685 },
      { word: 'tırnak', start: 3.685, end: 4.002 },
      { word: 'makası', start: 4.002, end: 4.478 },
      { word: 'alın', start: 4.478, end: 4.796 },
      { word: 've', start: 5.011, end: 5.16 },
      { word: 'pati', start: 5.16, end: 5.457 },
      { word: 'yastığına', start: 5.457, end: 6.052 },
      { word: 'hafifçe', start: 6.052, end: 6.498 },
      { word: 'bastırıp', start: 6.498, end: 6.944 },
      { word: 'tırnağı', start: 7.047, end: 7.44 },
      { word: 'çıkarın.', start: 7.44, end: 7.833 },
    ],
  },
  {
    id: 'cnt-cue-3',
    sceneId: 'CNT3_QUICK_ANATOMY',
    index: 3,
    start: 8.0,
    end: 13.0,
    text: 'İçerideki pembe damara dikkat edin, sadece uçtaki beyaz kısmı kesin.',
    keyword: '2. ADIM · PEMBE DAMAR',
    location: 'Oturma Odası — Tırnak Yakın Çekimi',
    cameraNote: 'KESME vs BURAYI KES çerçeveli tırnak ve çizgi boyunca ilerleyen makas',
    sfxLabel: 'Hafif geçiş pop ve makas çıt sesi',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'İçerideki', start: 8.03, end: 8.833 },
      { word: 'pembe', start: 8.833, end: 9.154 },
      { word: 'damara', start: 9.154, end: 9.635 },
      { word: 'dikkat', start: 9.635, end: 9.956 },
      { word: 'edin,', start: 9.956, end: 10.277 },
      { word: 'sadece', start: 10.572, end: 11.132 },
      { word: 'uçtaki', start: 11.132, end: 11.692 },
      { word: 'beyaz', start: 11.692, end: 12.065 },
      { word: 'kısmı', start: 12.065, end: 12.438 },
      { word: 'kesin.', start: 12.438, end: 12.811 },
    ],
  },
  {
    id: 'cnt-cue-4',
    sceneId: 'CNT4_INTERACTIVE_CTA',
    index: 4,
    start: 13.0,
    end: 14.8,
    text: 'Siz nasıl kesiyorsunuz? Yorumlarda yazın!',
    keyword: 'YORUMLARDA YAZIN',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'İki seçeneğe sırayla bakan kedi',
    sfxLabel: 'Hafif kart geçiş pop efekti',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Siz', start: 13.0, end: 13.115 },
      { word: 'nasıl', start: 13.115, end: 13.345 },
      { word: 'kesiyorsunuz?', start: 13.345, end: 13.92 },
      { word: 'Yorumlarda', start: 14.083, end: 14.53 },
      { word: 'yazın!', start: 14.53, end: 14.753 },
    ],
  },
  {
    id: 'cnt-cue-5',
    sceneId: 'CNT5_CLINICAL_SAFETY',
    index: 5,
    start: 14.8,
    end: 19.0,
    text: 'Damarı keserseniz canı yanar ve kanar. Kanama durmazsa veterinere gidin.',
    keyword: 'GÜVENLİK UYARISI',
    location: 'Klinik Sahnesi — Güvenlik Uyarısı',
    cameraNote: 'Kırmızı güvenlik kartı ve çekingen kedi',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
    wordTimestamps: [
      { word: 'Damarı', start: 14.93, end: 15.374 },
      { word: 'keserseniz', start: 15.374, end: 15.967 },
      { word: 'canı', start: 15.967, end: 16.263 },
      { word: 'yanar', start: 16.263, end: 16.56 },
      { word: 've', start: 16.56, end: 16.708 },
      { word: 'kanar.', start: 16.708, end: 17.004 },
      { word: 'Kanama', start: 17.36, end: 17.715 },
      { word: 'durmazsa', start: 17.715, end: 18.071 },
      { word: 'veterinere', start: 18.071, end: 18.663 },
      { word: 'gidin.', start: 18.663, end: 18.9 },
    ],
  },
  {
    id: 'cnt-cue-6',
    sceneId: 'CNT6_LOOP',
    index: 6,
    start: 19.0,
    end: CAT_NAIL_TRIM_AUDIO_DURATION,
    text: '',
    keyword: 'DÖNGÜ',
    location: 'Oturma Odası — Kusursuz Döngü',
    cameraNote: 'İlk kareye yumuşak geçiş',
    sfxLabel: 'Sessiz döngü geçişi',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #17 (Köpeğiniz Size Bakarken Başını Yana Eğiyorsa Bunun Bir Sebebi Var!)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (39.63s) and measured silence midpoints (-28dB).
 */
export const DOG_HEAD_TILT_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'dht-cue-1',
    sceneId: 'DHT1_HOOK',
    index: 1,
    start: 0.0,
    end: 5.73,
    text: 'Köpeğiniz size bakarken başını yana eğiyorsa, bunun arkasında üç ilginç sebep var.',
    keyword: '3 İLGİNÇ SEBEP',
    location: 'Oturma Odası — Açılış Kancası',
    cameraNote: 'Sahibi konuşurken başını yana eğen meraklı köpek',
    sfxLabel: 'Sıcak açılış tınısı ve ses halkası',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-2',
    sceneId: 'DHT2_SOUND_LOCALIZE',
    index: 2,
    start: 5.73,
    end: 10.96,
    text: 'İlk olarak, sesinizin nereden geldiğini ve tonunuzu daha net duymak istemesidir.',
    keyword: 'SES YÖNÜ & TONU',
    location: 'Oturma Odası — Akustik Odak',
    cameraNote: 'Kulaklarını dikip ses dalgalarını takip eden köpek',
    sfxLabel: 'Yönlü ses dalgası ve kulak vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-3',
    sceneId: 'DHT3_VISION_ANGLE',
    index: 3,
    start: 10.96,
    end: 16.67,
    text: 'İkincisi, yüzünüzü ve mimiklerinizi daha net görmek için bakış açısını değiştirmesidir.',
    keyword: 'YÜZÜNÜZÜ DAHA NET GÖRME',
    location: 'Oturma Odası — Görüş Açısı',
    cameraNote: 'Düz bakış vs baş eğik açı karşılaştırması ve görüş çizgisi',
    sfxLabel: 'Görüş hattı geçiş tınısı',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-4',
    sceneId: 'DHT4_WORD_ATTENTION',
    index: 4,
    start: 16.67,
    end: 23.25,
    text: 'Üçüncüsü ise, mama veya gezme gibi bilinen bir kelimeyi duyunca dikkat kesilmesidir.',
    keyword: 'BİLİNEN KELİME · DİKKAT',
    location: 'Oturma Odası — Kelime Odağı',
    cameraNote: 'Mama ve gezme kelime kartları ile kulaklarını diken köpek',
    sfxLabel: 'Çift kelime vurgusu ve dikkat sinyali',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-5',
    sceneId: 'DHT5_PAYOFF',
    index: 5,
    start: 23.25,
    end: 28.4,
    text: 'Yani bu tatlı hareket, köpeğinizin sizi duyabildiği kulağıyla dinlediğini gösterir.',
    keyword: 'DİKKATLE DİNLEME',
    location: 'Oturma Odası — Sıcak Payoff',
    cameraNote: 'Neşeyle kuyruk sallayan köpek ve gülümseyen sahip',
    sfxLabel: 'Sıcak onay akoru',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-6',
    sceneId: 'DHT6_CLINICAL_WARNING',
    index: 6,
    start: 28.4,
    end: 34.58,
    text: 'Ancak başı sürekli eğik kalırsa veya denge kaybı varsa mutlaka veteriner hekim onaylıdır.',
    keyword: 'SÜREKLİ EĞİK · DENGE KAYBI',
    location: 'Veteriner Kliniği — Klinik Uyarı',
    cameraNote: 'Sürekli baş eğme ve denge kaybı uyarısı + bilgilendirme notu',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'dht-cue-7',
    sceneId: 'DHT7_INTERACTIVE_CTA',
    index: 7,
    start: 34.58,
    end: DOG_HEAD_TILT_AUDIO_DURATION,
    text: 'Köpeğinizin en çok hangi kelimeyi duyunca başını yana eğiyor? Yorumlarda yazın.',
    keyword: 'HANGİ KELİMEDE?',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'Mama/Ödül ve Gezme/Oyun seçenek kartlarıyla etkileşimli kapanış',
    sfxLabel: 'Etkileşimli kapanış tınısı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #16 (Kedin Seni Seviyor mu? İşte 5 İşareti)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (40.28s) and measured silence midpoints (-28dB).
 */
export const CAT_LOVE_SIGNS_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cls-cue-1',
    sceneId: 'CLS1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.27,
    text: 'Kediniz sizi gerçekten seviyor mu? İşte bunu gösteren beş işaret.',
    keyword: '5 SEVGİ İŞARETİ',
    location: 'Oturma Odası — Sıcak Açılış',
    cameraNote: 'Sahip ve göz göze gelen kediyle açılış kancası',
    sfxLabel: 'Sıcak açılış tınısı ve kalp vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-2',
    sceneId: 'CLS2_SLOW_BLINK',
    index: 2,
    start: 4.27,
    end: 9.58,
    text: 'İlki, göz teması kurup gözlerini yavaşça kapatıp açmasıdır; bu kedi öpücüğüdür.',
    keyword: 'YAVAŞ GÖZ KIRPMA · KEDİ ÖPÜCÜĞÜ',
    location: 'Oturma Odası — Göz Teması',
    cameraNote: 'Yavaşça göz kırpan kedi yakın planı ve kedi öpücüğü kalpleri',
    sfxLabel: 'Yumuşak göz kırpma ve sıcak akor',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-3',
    sceneId: 'CLS3_SCENT_RUB',
    index: 3,
    start: 9.58,
    end: 14.37,
    text: 'İkincisi, alnını veya yanağını size sürterek güvenli kokusunu paylaşmasıdır.',
    keyword: 'ALIN & YANAK SÜRTME',
    location: 'Ev Koridoru — Koku Paylaşımı',
    cameraNote: 'Sahibine sürtünen kedi ve feromon koku parçacıkları',
    sfxLabel: 'Sıcak kedi mırlaması ve yumuşak sürtünme',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-4',
    sceneId: 'CLS4_TAIL_KNEAD',
    index: 4,
    start: 14.37,
    end: 19.24,
    text: 'Üçüncüsü, yanınıza kuyruğunu dik tutarak gelmesi ya da patileriyle yoğurmasıdır.',
    keyword: 'DİK KUYRUK · PATİ YOĞURMA',
    location: 'Oturma Odası — Minder Köşesi',
    cameraNote: 'Dik kuyrukla yaklaşan kedi ardından minder yoğurma hareketi',
    sfxLabel: 'Hafif pati adımı ve mırlama ritmi',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-5',
    sceneId: 'CLS5_SLEEP_BELLY',
    index: 5,
    start: 19.24,
    end: 24.3,
    text: 'Dördüncüsü, yanınızda kıvrılıp uyuması ve savunmasız karnını size göstermesidir.',
    keyword: 'YANINDA UYUMA · KARIN AÇMA',
    location: 'Oturma Odası — Kanepe Önü',
    cameraNote: 'Kıvrılıp uyuyan ve karnını açarak tam güven gösteren kedi',
    sfxLabel: 'Huzurlu uyku ve sıcaklık tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-6',
    sceneId: 'CLS6_GREET_FOLLOW',
    index: 6,
    start: 24.3,
    end: 29.03,
    text: 'Beşincisi ise eve döndüğünüzde sizi karşılayıp odadan odaya takip etmesidir.',
    keyword: 'KARŞILAMA · TAKİP ETME',
    location: 'Ev Girişi — Kapı Önü',
    cameraNote: 'Kapıdan giren sahibini karşılayıp peşinden yürüyen kedi',
    sfxLabel: 'Kapı açılışı ve neşeli pati adımları',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-7',
    sceneId: 'CLS7_CLINICAL_WARNING',
    index: 7,
    start: 29.03,
    end: 35.93,
    text: 'Her kedi sevgisini farklı gösterir; ancak aniden saklanma veya temastan kaçınma başlarsa veteriner hekime danışın.',
    keyword: 'ANİDEN SAKLANMA · VETERİNER',
    location: 'Veteriner Kliniği — Klinik Ayrım',
    cameraNote: 'Klinik muayene sahnesi, davranış değişimi uyarısı ve bilgilendirme notu',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cls-cue-8',
    sceneId: 'CLS8_INTERACTIVE_CTA',
    index: 8,
    start: 35.93,
    end: CAT_LOVE_SIGNS_AUDIO_DURATION,
    text: 'Sizin kediniz bu beş işaretten en çok hangisini yapıyor? Yorumlarda yazın.',
    keyword: 'EN ÇOK HANGİSİNİ YAPIYOR?',
    location: 'Oturma Odası — 5 İşaret Özeti',
    cameraNote: '5 işaret listesi, mutlu sahip ve kediyle etkileşimli kapanış',
    sfxLabel: 'Etkileşimli kapanış tınısı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #15 (Kedilere Mama Verirken Nelere Dikkat Etmeliyiz?)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (35.40s) and measured silence midpoints (-26dB).
 */
export const CAT_FEEDING_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cf-cue-1',
    sceneId: 'CF1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.97,
    text: 'Kedinizin sağlığı sadece seçtiğiniz mamaya değil, mamayı nasıl verdiğinize de bağlıdır.',
    keyword: 'NASIL VERİLDİĞİ ÖNEMLİ',
    location: 'Oturma Odası — Mama Köşesi',
    cameraNote: 'Mama kabı, ölçü kaşığı ve bekleyen kediyle açılış kancası',
    sfxLabel: 'Kuru mama tıkırtısı ve açılış tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-2',
    sceneId: 'CF2_PORTION_AGE',
    index: 2,
    start: 4.97,
    end: 8.83,
    text: 'Yaşına ve kısırlaştırma durumuna göre günlük porsiyonu ölçerek verin.',
    keyword: 'ÖLÇÜLÜ PORSİYON',
    location: 'Oturma Odası — Tartı & Ölçü Kabı',
    cameraNote: 'Yaş, kısırlaştırma ve ölçü kabı kartlarıyla gramaj gösterimi',
    sfxLabel: 'Üçlü porsiyon onay tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-3',
    sceneId: 'CF3_BOWL_LOCATION',
    index: 3,
    start: 8.83,
    end: 13.42,
    text: 'Bıyık stresini önlemek için geniş ve sığ kap seçin, kum kabından uzağa koyun.',
    keyword: 'GENİŞ KAP · KUMDAN UZAK',
    location: 'Oturma Odası — Kap Karşılaştırma',
    cameraNote: 'Dar/derin kap vs geniş/sığ kap ve kum kabından uzak konumlandırma',
    sfxLabel: 'Doğru kap onay sesi',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-4',
    sceneId: 'CF4_WATER_HYGIENE',
    index: 4,
    start: 13.42,
    end: 17.51,
    text: 'Kabını her gün yıkayın ve ayrı bir köşede mutlaka taze su bulundurun.',
    keyword: 'GÜNLÜK HİJYEN · TAZE SU',
    location: 'Oturma Odası — Su İstasyonu',
    cameraNote: 'Temiz parlayan mama kabı ve ayrı köşede su içen kedi',
    sfxLabel: 'Su damlası ve tazelik tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-5',
    sceneId: 'CF5_GRADUAL_CHANGE',
    index: 5,
    start: 17.51,
    end: 21.61,
    text: 'Mama değiştirirken eski ve yeni mamayı bir haftada yavaşça karıştırın.',
    keyword: '7 GÜNDE KADEMELİ GEÇİŞ',
    location: 'Oturma Odası — Geçiş Planı',
    cameraNote: '1-2, 3-5 ve 6-7. gün kademeli oran çubukları',
    sfxLabel: 'Üç aşamalı geçiş vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-6',
    sceneId: 'CF6_NO_HUMAN_FOOD',
    index: 6,
    start: 21.61,
    end: 26.16,
    text: 'Soğan, sarımsak, çikolata ve baharatlı ev yemeklerini kesinlikle vermeyin.',
    keyword: 'EV YEMEKLERİ YASAK',
    location: 'Oturma Odası — Yasaklı Besinler',
    cameraNote: 'Soğan, sarımsak, çikolata ve baharatlı yemekler için kırmızı yasak uyarısı',
    sfxLabel: 'Güvenlik uyarı tonları',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-7',
    sceneId: 'CF7_CLINICAL_WARNING',
    index: 7,
    start: 26.16,
    end: 30.68,
    text: 'İştahsızlık iki günden uzun sürerse vakit kaybetmeden veteriner hekime danışın.',
    keyword: '2+ GÜN İŞTAHSIZLIK',
    location: 'Veteriner Kliniği — Klinik Uyarı',
    cameraNote: 'Klinik muayene sahnesi, iştahsızlık uyarısı ve bilgilendirme notu',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cf-cue-8',
    sceneId: 'CF8_INTERACTIVE_CTA',
    index: 8,
    start: 30.68,
    end: CAT_FEEDING_AUDIO_DURATION,
    text: 'Sizin kediniz en çok kuru mamayı mı seviyor, yoksa yaş mamayı mı? Yorumlarda yazın.',
    keyword: 'KURU MAMA MI · YAŞ MAMA MI?',
    location: 'Oturma Odası — Soru Kartı',
    cameraNote: 'Kuru mama ve yaş mama karşılaştırma kartlarıyla etkileşimli kapanış',
    sfxLabel: 'Etkileşimli kapanış tınısı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #14 (Kedi Sahiplenirken Dikkat Edilmesi Gerekenler)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (38.92s) and measured silence midpoints (-34dB).
 */
export const CAT_ADOPTION_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'ca-cue-1',
    sceneId: 'CA1_HOOK',
    index: 1,
    start: 0.0,
    end: 5.58,
    text: 'Kedi sahiplenmek büyük bir mutluluktur; ancak en az on beş yıllık bir sorumluluktur.',
    keyword: '15+ YILLIK SORUMLULUK',
    location: 'Oturma Odası — Mutlu Başlangıç',
    cameraNote: 'Sahip ve yeni kedisi, ilk kare soru kartı ve 15+ yıl zaman çizelgesi',
    sfxLabel: 'Sıcak açılış akoru ve kalp vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-2',
    sceneId: 'CA2_HOME_PREP',
    index: 2,
    start: 5.58,
    end: 10.9,
    text: 'Eve gelmeden önce kum kabı, taşıma çantası ve pencere filesi hazır olmalıdır.',
    keyword: 'KUM · ÇANTA · FİLE',
    location: 'Oturma Odası — Temel Ekipman',
    cameraNote: 'Kum kabı, taşıma çantası ve pencere filesi sırayla onaylanır',
    sfxLabel: 'Üçlü onay tınısı ve çanta kilidi sesi',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-3',
    sceneId: 'CA3_HOME_HAZARDS',
    index: 3,
    start: 10.9,
    end: 15.5,
    text: 'Zehirli ev bitkilerini ve yutulabilecek küçük eşyaları ortadan kaldırın.',
    keyword: 'ZEHİRLİ BİTKİ · KÜÇÜK EŞYA',
    location: 'Oturma Odası — Ev Güvenliği',
    cameraNote: 'Zambak ve ip/toka/düğme için kırmızı yasak uyarı kartı',
    sfxLabel: 'İkili güvenlik uyarı tınısı',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-4',
    sceneId: 'CA4_FIRST_VET',
    index: 4,
    start: 15.5,
    end: 20.5,
    text: 'İlk günlerde genel muayene, parazit ve aşı planı için veteriner hekime gidin.',
    keyword: 'MUAYENE · PARAZİT · AŞI',
    location: 'Veteriner Kliniği — İlk Kontrol',
    cameraNote: 'Muayene masasında hekim, kedi ve 3 adımlı kontrol planı',
    sfxLabel: 'Klinik kapı çanı ve onay akoru',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-5',
    sceneId: 'CA5_GRADUAL_INTRO',
    index: 5,
    start: 20.5,
    end: 25.25,
    text: 'Evde başka dostunuz varsa ilk hafta ayrı bir odada yavaşça tanıştırın.',
    keyword: 'AYRI ODA · YAVAŞ TANIŞMA',
    location: 'Ev Koridoru — Kapı Eşiği',
    cameraNote: 'Aralıklı kapının iki yanında koklaşarak tanışan iki kedi',
    sfxLabel: 'Yumuşak kapı tıkırtısı ve sakin geçiş',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-6',
    sceneId: 'CA6_BUDGET_CARE',
    index: 6,
    start: 25.25,
    end: 30.14,
    text: 'Düzenli bakım, kısırlaştırma ve acil sağlık giderleri için bütçe ayırın.',
    keyword: 'BAKIM · KISIRLAŞTIRMA · FON',
    location: 'Oturma Odası — Yaşam Alanı',
    cameraNote: 'Üç sütunlu bakım ve acil sağlık bütçe planı',
    sfxLabel: 'Üç aşamalı plan vurgu sesi',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-7',
    sceneId: 'CA7_ADOPT_NOT_SHOP',
    index: 7,
    start: 30.14,
    end: 34.86,
    text: 'Ve mümkünse satın almak yerine barınaktan veya sokaktan sahiplenin.',
    keyword: 'SATIN ALMA, SAHİPLEN',
    location: 'Oturma Odası — Sıcak Yuva',
    cameraNote: 'İki kurtarılmış kediyi sevgiyle karşılayan sahip ve bilgilendirme notu',
    sfxLabel: 'Sıcak onay akoru ve kalp sesi',
    timingSource: 'measured',
  },
  {
    id: 'ca-cue-8',
    sceneId: 'CA8_INTERACTIVE_CTA',
    index: 8,
    start: 34.86,
    end: CAT_ADOPTION_AUDIO_DURATION,
    text: 'Sizin kedinizle ilk gününüz nasıldı? Yorumlarda paylaşın.',
    keyword: 'İLK GÜNÜNÜZ NASILDI?',
    location: 'Oturma Odası — Soru Kartı',
    cameraNote: 'Hemen alıştı ve önce saklandı seçenekleriyle etkileşimli kapanış',
    sfxLabel: 'Etkileşimli kapanış tınısı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #13 (Kediniz Mamasını Yedikten Hemen Sonra Neden Kusuyor Olabilir ve Ne Yapmalısınız)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (37.72s) and measured silence midpoints (-34dB).
 */
export const CAT_POST_MEAL_VOMIT_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cv-cue-1',
    sceneId: 'CV1_HOOK',
    index: 1,
    start: 0.0,
    end: 5.71,
    text: 'Kediniz mamasını yedikten hemen sonra çıkarıyorsa, bunun sebebi her zaman mide hastalığı değildir.',
    keyword: 'HER ZAMAN HASTALIK DEĞİL',
    location: 'Oturma Odası — Mama Köşesi',
    cameraNote: 'Mama kabı yanındaki kedi ve ilk kare soru kartı',
    sfxLabel: 'Kuru mama tıkırtısı ve açılış tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-2',
    sceneId: 'CV2_FAST_EATING',
    index: 2,
    start: 5.71,
    end: 9.78,
    text: 'En yaygın nedenlerden biri, mamayı çiğnemeden çok hızlı yutmaktır.',
    keyword: 'ÇOK HIZLI YUTMA',
    location: 'Oturma Odası — Mama Kabı Yakın Plan',
    cameraNote: 'Mamayı hızla yiyen kedi ve hız çizgileri',
    sfxLabel: 'Hızlı mama kıtırdaması ve hareket tonu',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-3',
    sceneId: 'CV3_REGURG_VS_VOMIT',
    index: 3,
    start: 9.78,
    end: 14.29,
    text: 'Bu durumda sindirilmemiş mama, karın kasılmadan dakikalar içinde geri çıkar.',
    keyword: 'REGÜRJİTASYON · KARIN KASILMAZ',
    location: 'Anatomi Panosu — Yemek Borusu & Mide',
    cameraNote: 'Sindirilmemiş mama refleksi ve kusma ayrım tablosu',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-4',
    sceneId: 'CV4_OTHER_CAUSES',
    index: 4,
    start: 14.29,
    end: 19.13,
    text: 'Tüy yumakları, ani mama değişimi veya gıda hassasiyeti de mideyi yorabilir.',
    keyword: 'TÜY YUMAĞI · ANİ DEĞİŞİM',
    location: 'Oturma Odası — 3 Etken Kartı',
    cameraNote: 'Üç yaygın etkenin sırayla aydınlanması',
    sfxLabel: 'Üçlü bilgi vurgu tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-5',
    sceneId: 'CV5_SLOW_FEEDER',
    index: 5,
    start: 19.13,
    end: 23.65,
    text: 'Önlemek için günlük mamayı küçük porsiyonlara bölün ve yavaşlatıcı kap kullanın.',
    keyword: 'KÜÇÜK PORSİYON · YAVAŞ KAP',
    location: 'Oturma Odası — Yavaşlatıcı Mama Kabı',
    cameraNote: 'Bölünmüş öğünler ve labirent mama kabından sakin yiyen kedi',
    sfxLabel: 'Hafif mama kabı tıkırtısı ve onay akoru',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-6',
    sceneId: 'CV6_GRADUAL_CALM',
    index: 6,
    start: 23.65,
    end: 28.07,
    text: 'Mama değiştirirken kademeli geçiş yapın ve yemek anındaki stresi azaltın.',
    keyword: 'KADEMELİ GEÇİŞ · SAKİN ORTAM',
    location: 'Güneşli Oda — Sakin Beslenme Alanı',
    cameraNote: '7–10 günlük mama geçiş çubuğu ve huzurlu kedi',
    sfxLabel: 'Sakin geçiş tınısı ve huzur akoru',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-7',
    sceneId: 'CV7_CLINICAL_WARNING',
    index: 7,
    start: 28.07,
    end: 34.43,
    text: 'Ancak kusma sıklaşıyor, halsizlik, iştahsızlık veya kan görülüyorsa hemen veteriner hekime başvurun.',
    keyword: 'SIK KUSMA · KAN · VETERİNER',
    location: 'Vet Not Kliniği',
    cameraNote: 'Kırmızı bayrak uyarı listesi ve veteriner hekim',
    sfxLabel: 'Sakin klinik uyarı tonu',
    timingSource: 'measured',
  },
  {
    id: 'cv-cue-8',
    sceneId: 'CV8_INTERACTIVE_CTA',
    index: 8,
    start: 34.43,
    end: CAT_POST_MEAL_VOMIT_AUDIO_DURATION,
    text: 'Sizin kediniz mamasını hızlı mı yiyor, yoksa yavaş mı?',
    keyword: 'HIZLI MI, YAVAŞ MI?',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'Hızlı yiyen vs yavaş yiyen kedi karşılaştırma kartları',
    sfxLabel: 'Sıcak soru ve kapanış vurgusu',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #12 (Kediniz Neden Ayaklarınıza Sürtünüyor? (Sandığınızdan Farklı!))
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (42.92s) and measured silence midpoints (-34dB).
 */
export const CAT_LEG_RUBBING_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'clr-cue-1',
    sceneId: 'CLR1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.1,
    text: 'Kediniz ayaklarınıza sürtünürken sadece mama istediğini mi sanıyorsunuz?',
    keyword: 'SADECE MAMA MI?',
    location: 'Oturma Odası — Mama Kabı Önü',
    cameraNote: 'Sahibinin bacağına sürtünen kedi + açılış soru kartı',
    sfxLabel: 'Sıcak kedi mırlaması ve hafif pati adımı',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-2',
    sceneId: 'CLR2_MYTH_BREAK',
    index: 2,
    start: 4.1,
    end: 8.35,
    text: 'Aslında bunun arkasında sandığınızdan çok daha ilginç bir neden var.',
    keyword: 'SANDIĞINDAN FARKLI',
    location: 'Oturma Odası — Mit vs Gerçek',
    cameraNote: 'Mit kırıcı kart ve baş eğen meraklı kedi',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-3',
    sceneId: 'CLR3_SCENT_GLANDS',
    index: 3,
    start: 8.35,
    end: 13.46,
    text: 'Kedilerin yanaklarında, çenesinde ve kuyruk dibinde özel koku bezleri bulunur.',
    keyword: 'ÖZEL KOKU BEZLERİ',
    location: 'Anatomi Panosu — Yanak · Çene · Kuyruk',
    cameraNote: '3 koku bezinin sırayla parlaması',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-4',
    sceneId: 'CLR4_SAFE_MARKING',
    index: 4,
    start: 13.46,
    end: 16.58,
    text: 'Bacaklarınıza sürtünerek size kendi kokusunu bırakır;',
    keyword: 'KENDİ KOKUSUNU BIRAKIR',
    location: 'Oturma Odası — Yakın Plan',
    cameraNote: 'Bacağa sürtünen kedi ve feromon dalgaları',
    sfxLabel: 'Sıcak kedi mırlaması ve yumuşak sürtünme',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-5',
    sceneId: 'CLR4_SAFE_MARKING',
    index: 5,
    start: 16.58,
    end: 19.85,
    text: 'yani sizi güvenli ve tanıdık olarak işaretler.',
    keyword: 'GÜVENLİ & TANIDIK',
    location: 'Oturma Odası — Güven İşaretlemesi',
    cameraNote: 'Güvenli ve tanıdık onay kartının parlaması',
    sfxLabel: 'Sıcak kedi mırlaması ve güven onay akoru',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-6',
    sceneId: 'CLR5_DOOR_RETURN',
    index: 6,
    start: 19.85,
    end: 25.45,
    text: 'Özellikle eve döndüğünüzde, dışarıdan getirdiğiniz yabancı kokuları kendi kokusuyla değiştirir.',
    keyword: 'EVE DÖNÜŞ · KOKU YENİLEME',
    location: 'Ev Girişi — Kapı Önü',
    cameraNote: 'Kapıdan giren sahip ve yabancı kokunun yenilenmesi',
    sfxLabel: 'Kapı açılışı, pati adımı ve kedi mırlaması',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-7',
    sceneId: 'CLR6_FAMILY_BOND',
    index: 7,
    start: 25.45,
    end: 30.52,
    text: 'Kısacası bu hareket, kedinizin sizi ailesinin bir parçası olarak gördüğünü gösterir.',
    keyword: 'AİLESİNİN BİR PARÇASI',
    location: 'Güneşli Oda — Aile Bağı',
    cameraNote: 'Kediyi seven sahip ve mutlu yüz ifadesi',
    sfxLabel: 'Sıcak bağ akoru ve hafif kedi mırlaması',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-8',
    sceneId: 'CLR7_CLINICAL_NOTE',
    index: 8,
    start: 30.52,
    end: 35.21,
    text: 'Ancak kediniz temastan aniden kaçınıyor ya da dokunulmasına tepki veriyorsa,',
    keyword: 'TEMASTAN KAÇINMA · TEPKİ',
    location: 'Vet Not Kliniği',
    cameraNote: 'Klinik dikkat kartı ve veteriner hekim',
    sfxLabel: 'Sakin klinik ambiyansı',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-9',
    sceneId: 'CLR7_CLINICAL_NOTE',
    index: 9,
    start: 35.21,
    end: 36.75,
    text: 'veteriner hekiminize danışın.',
    keyword: 'VETERİNERE DANIŞIN',
    location: 'Vet Not Kliniği',
    cameraNote: 'Veteriner hekim ve kedi muayene çerçevesi',
    sfxLabel: 'Klinik kapanış tonu',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-10',
    sceneId: 'CLR8_INTERACTIVE_CTA',
    index: 10,
    start: 36.75,
    end: 40.27,
    text: 'Peki sizin kediniz en çok ne zaman ayaklarınıza sürtünüyor?',
    keyword: 'NE ZAMAN SÜRTÜNÜYOR?',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'İki seçenekli interaktif yorum kartı',
    sfxLabel: 'Sıcak soru vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-11',
    sceneId: 'CLR8_INTERACTIVE_CTA',
    index: 11,
    start: 40.27,
    end: 41.54,
    text: 'Eve döndüğünüzde mi,',
    keyword: '1. EVE DÖNÜNCE',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'Eve Dönünce kartı vurgusu',
    sfxLabel: 'Karşılama mırlaması ve seçenek vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'clr-cue-12',
    sceneId: 'CLR8_INTERACTIVE_CTA',
    index: 12,
    start: 41.54,
    end: CAT_LEG_RUBBING_AUDIO_DURATION,
    text: 'yoksa mama saatinde mi?',
    keyword: '2. MAMA SAATİNDE',
    location: 'Oturma Odası — İkili Seçenek',
    cameraNote: 'Mama Saatinde kartı vurgusu',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #11 (Tekir Bir Kedi Cinsi mi? (Çoğu Kişi Yanılıyor!))
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (34.43s) and measured silence midpoints (-34dB).
 */
export const CAT_TABBY_MYTH_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'ctm-cue-1',
    sceneId: 'CTM1_HOOK',
    index: 1,
    start: 0.0,
    end: 2.88,
    text: 'Çoğu kişi tekiri ayrı bir kedi ırkı sanıyor.',
    keyword: 'AYRI BİR IRK MI?',
    location: 'Oturma Odası',
    cameraNote: 'Klasik tekir kedi + soru başlık kartı',
    sfxLabel: 'Merak açılışı',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-2',
    sceneId: 'CTM2_MYTH_BREAK',
    index: 2,
    start: 2.88,
    end: 6.31,
    text: 'Oysa tekir bir ırk değil, doğal bir tüy desenidir.',
    keyword: 'IRK DEĞİL · TÜY DESENİ',
    location: 'Oturma Odası',
    cameraNote: 'Mit kırıcı kart pop-up + baş eğen tekir kedi',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-3',
    sceneId: 'CTM3_M_MARK',
    index: 3,
    start: 6.31,
    end: 11.05,
    text: 'En belirgin işareti ise alnındaki M harfine benzeyen çizgilerdir.',
    keyword: 'ALINDAKİ M İZİ',
    location: 'Yakın Plan — Kedi Alnı',
    cameraNote: 'Kedi alnındaki M çizgisine altın vurgu yakınlaştırması',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-4',
    sceneId: 'CTM4_BREEDS',
    index: 4,
    start: 11.05,
    end: 18.01,
    text: 'Bu desen sokak kedilerinden British Shorthair ve Maine Coon gibi cins kedilere kadar pek çok kedide görülebilir.',
    keyword: 'PEK ÇOK KEDİDE GÖRÜLÜR',
    location: 'Irk Çeşitliliği Panosu',
    cameraNote: 'Sokak kedisi, British Shorthair ve Maine Coon tekir kartları',
    sfxLabel: 'Kart açılış vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-5',
    sceneId: 'CTM5_CAMOUFLAGE',
    index: 5,
    start: 18.01,
    end: 23.39,
    text: 'Yani tekir dediğimiz şey kedinin ırkı değil, üzerindeki doğal kamuflaj desenidir.',
    keyword: 'DOĞAL KAMUFLAJ DESENİ',
    location: 'Güneşli Oda — Bitki & Kürk Uyumu',
    cameraNote: 'Işık-gölge kamuflaj şeması ve bitkiler arası tekir kedi',
    sfxLabel: 'Sıcak bilimsel geçiş',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-6',
    sceneId: 'CTM6_CLINICAL_NOTE',
    index: 6,
    start: 23.39,
    end: 29.48,
    text: 'Irkı ve deseni ne olursa olsun kedinizin sağlığı için yıllık veteriner kontrollerini aksatmayın.',
    keyword: 'YILLIK VETERİNER KONTROLÜ',
    location: 'Vet Not Kliniği',
    cameraNote: 'Yıllık kontrol kartı, veteriner hekim ve tekir kedi',
    sfxLabel: 'Sakin klinik ambiyansı',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-7',
    sceneId: 'CTM7_INTERACTIVE_CTA',
    index: 7,
    start: 29.48,
    end: 31.93,
    text: 'Peki sizin kediniz hangi desende?',
    keyword: 'SENİN KEDİN HANGİSİ?',
    location: 'Oturma Odası — İkili Karşılaştırma',
    cameraNote: 'Klasik tekir ve sarman kedi yan yana açılışı',
    sfxLabel: 'Sıcak soru vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'ctm-cue-8',
    sceneId: 'CTM7_INTERACTIVE_CTA',
    index: 8,
    start: 31.93,
    end: CAT_TABBY_MYTH_AUDIO_DURATION,
    text: 'Klasik tekir mi, yoksa sarman mı?',
    keyword: 'KLASİK TEKİR vs SARMAN',
    location: 'Oturma Odası — İkili Karşılaştırma',
    cameraNote: 'Önce klasik tekir sonra sarman kedi kartı vurgusu',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #10 (Kediniz Bunu Yapıyorsa Beklemeyin: Veterinere Gidin!)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (26.83s) and measured silence midpoints (-34dB).
 */
export const CAT_HEAD_PRESSING_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'chp-cue-1',
    sceneId: 'CHP1_HOOK',
    index: 1,
    start: 0.0,
    end: 3.67,
    text: 'Kediniz başını duvara bastırıp öylece duruyorsa beklemeyin.',
    keyword: 'BAŞINI DUVARA BASTIRMA',
    location: 'Oturma Odası — Duvar Köşesi',
    cameraNote: 'Alnını duvara dayayan hareketsiz kediye yakınlaşma',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'chp-cue-2',
    sceneId: 'CHP1_HOOK',
    index: 2,
    start: 3.67,
    end: 5.7,
    text: 'Bu masum bir hareket değildir.',
    keyword: 'MASUM DEĞİL',
    location: 'Oturma Odası — Duvar Köşesi',
    cameraNote: 'Kırmızı acil uyarı bandı açılışı',
    sfxLabel: 'Uyarı vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'chp-cue-3',
    sceneId: 'CHP2_NEURO_SIGN',
    index: 3,
    start: 5.7,
    end: 10.65,
    text: 'Bu durum, sinir sistemini etkileyen ciddi bir sağlık sorununun işareti olabilir.',
    keyword: 'SİNİR SİSTEMİ UYARISI',
    location: 'Klinik — Nöroloji Panosu',
    cameraNote: 'Kedi ön beyin ve sinir hattı şemasına odak',
    sfxLabel: 'Bilimsel klinik akor',
    timingSource: 'measured',
  },
  {
    id: 'chp-cue-4',
    sceneId: 'CHP3_CAUSES',
    index: 4,
    start: 10.65,
    end: 16.27,
    text: 'Zehirlenmeler, karaciğer yetmezliği ya da beyinle ilgili rahatsızlıklar buna yol açabilir.',
    keyword: '3 OLASI NEDEN',
    location: 'Klinik — Tıbbi Neden Kartları',
    cameraNote: 'Zehirlenme, karaciğer ve beyin kartlarının sırayla açılışı',
    sfxLabel: 'Bilgi kartı geçişi',
    timingSource: 'measured',
  },
  {
    id: 'chp-cue-5',
    sceneId: 'CHP4_VS_BUNTING',
    index: 5,
    start: 16.27,
    end: 21.95,
    text: 'Normal bir baş sürtünmesinden farklı olarak, kedi alnını duvara dayar ve tepkisiz kalır.',
    keyword: 'AYIRICI BELİRTİ',
    location: 'İki Panelli Karşılaştırma',
    cameraNote: 'Normal sürtünme vs tepkisiz baş bastırma ayrımı',
    sfxLabel: 'Karşılaştırma vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'chp-cue-6',
    sceneId: 'CHP5_URGENT_VET',
    index: 6,
    start: 21.95,
    end: CAT_HEAD_PRESSING_AUDIO_DURATION,
    text: 'Kedinizde bu davranışı görürseniz hiç vakit kaybetmeden veteriner hekime başvurun.',
    keyword: 'ACİL VETERİNER',
    location: 'Vet Not Acil Kliniği',
    cameraNote: 'Acil değerlendirme kartı, veteriner hekim ve uyarı bandı',
    sfxLabel: 'Klinik kapanış ambiyansı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #9 (Kedi Mırlaması Her Zaman Mutluluk mu? Çoğu Kişi Yanılıyor)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (35.47s) and measured silence midpoints (-34dB).
 */
export const CAT_PURR_MYTH_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cpm-cue-1',
    sceneId: 'CPM1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.45,
    text: 'Kediniz yanınıza gelip mırladığında her zaman mutlu olduğunu mu sanıyorsunuz?',
    keyword: 'HER ZAMAN MUTLU MU?',
    location: 'Oturma Odası',
    cameraNote: 'Sahibinin yanında mırlayan kedi + mırlama dalgaları',
    sfxLabel: 'Mırlama titreşim vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-2',
    sceneId: 'CPM2_MYTH_BREAK',
    index: 2,
    start: 4.45,
    end: 7.03,
    text: 'Aslında çoğu kişi bu konuda yanılıyor.',
    keyword: 'ÇOĞU KİŞİ YANILIYOR',
    location: 'Oturma Odası',
    cameraNote: 'Mit kırıcı kart pop-up + kedi baş eğme',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-3',
    sceneId: 'CPM3_HAPPY_PURR',
    index: 3,
    start: 7.03,
    end: 11.83,
    text: 'Evet, kediler sevildiklerinde ve güvende hissettiklerinde keyifle mırlar.',
    keyword: 'KEYİF & GÜVEN',
    location: 'Oturma Odası',
    cameraNote: 'Tam insan okşaması + mutlu kedi + kalpler',
    sfxLabel: 'Sıcak akustik tını',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-4',
    sceneId: 'CPM4_STRESS_PAIN',
    index: 4,
    start: 11.83,
    end: 17.79,
    text: 'Ancak aynı sesi stres altındayken, korktuklarında ya da ağrı çekerken de çıkarırlar.',
    keyword: 'STRES, KORKU, AĞRI',
    location: 'Oturma Odası',
    cameraNote: 'Stres, korku, ağrı 3lü kartı + gergin mırlayan kedi',
    sfxLabel: 'Dikkat çekici geçiş',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-5',
    sceneId: 'CPM5_FREQUENCY_SCIENCE',
    index: 5,
    start: 17.79,
    end: 22.61,
    text: '25 ile 150 hertz arasındaki bu titreşim vücudu sakinleştirir.',
    keyword: '25–150 Hz TİTREŞİM',
    location: 'Bilimsel Analiz Kartı',
    cameraNote: '25–150 Hz canlı dalga osiloskopu',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-6',
    sceneId: 'CPM5_FREQUENCY_SCIENCE',
    index: 6,
    start: 22.61,
    end: 27.18,
    text: 'Hatta kemik ve doku onarımını destekleyen bir öz düzenleme tepkisidir.',
    keyword: 'ÖZ DÜZENLEME',
    location: 'Bilimsel Analiz Kartı',
    cameraNote: 'Kemik ve doku onarımı destek şeması',
    sfxLabel: 'Yumuşak harmonik akor',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-7',
    sceneId: 'CPM6_CLINICAL_WARNING',
    index: 7,
    start: 27.18,
    end: 32.36,
    text: 'Kediniz hareketsiz kalıp saklanarak mırlıyorsa altta yatan bir rahatsızlık olabilir.',
    keyword: 'SAKLANARAK MIRLAMA',
    location: 'Oda Köşesi',
    cameraNote: 'Masa altında hareketsiz saklanan kedi + 2 uyarı kartı',
    sfxLabel: 'Klinik dikkat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cpm-cue-8',
    sceneId: 'CPM7_CLINICAL_NOTE',
    index: 8,
    start: 32.36,
    end: 35.47425,
    text: 'Böyle bir durumda mutlaka veteriner hekiminize danışın.',
    keyword: 'VETERİNER KONTROL',
    location: 'Vet Not Kliniği',
    cameraNote: 'Klinik uyarı kartı, veteriner hekim ve sakin kedi',
    sfxLabel: 'Sakin klinik kapanış',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #8 (Kediniz Sizi Isırıp Hemen Yalıyor mu? İşte Gerçek Nedeni)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (34.35s) and measured silence midpoints (-34dB).
 */
export const CAT_BITE_LICK_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cbl-cue-1',
    sceneId: 'CBL1_HOOK',
    index: 1,
    start: 0.0,
    end: 3.50,
    text: 'Kediniz sizi hafifçe ısırıp hemen ardından yalıyor mu?',
    keyword: 'ISIRIP YALAMA',
    location: 'Oturma Odası — Koltuk',
    cameraNote: 'Kedi el ısırığından yalamaya geçiş yakın çekimi',
    sfxLabel: 'Yumuşak temas, meraklı vurgu',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-2',
    sceneId: 'CBL2_NOT_APOLOGY',
    index: 2,
    start: 3.50,
    end: 6.18,
    text: 'Aslında sandığınız gibi özür dilemiyor.',
    keyword: 'ÖZÜR DEĞİL',
    location: 'Oturma Odası',
    cameraNote: 'Mit kırıcı kart pop-up + kedi baş eğme',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-3',
    sceneId: 'CBL3_ALLOGROOMING',
    index: 3,
    start: 6.18,
    end: 8.80,
    text: 'İlk neden sosyal bakım davranışıdır.',
    keyword: 'SOSYAL BAKIM',
    location: 'Oturma Odası',
    cameraNote: 'Sosyal bakım başlık kartı açılışı',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-4',
    sceneId: 'CBL3_ALLOGROOMING',
    index: 4,
    start: 8.80,
    end: 14.56,
    text: 'Kediler güvendikleri kişileri, tıpkı diğer kedileri temizler gibi nazikçe dişleyip yalar.',
    keyword: 'ALLOGROOMING',
    location: 'Oturma Odası',
    cameraNote: 'İki kedinin birbirini temizlemesi paralel şeması',
    sfxLabel: 'Sıcak pati & bağ tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-5',
    sceneId: 'CBL4_OVERSTIMULATION',
    index: 5,
    start: 14.56,
    end: 17.19,
    text: 'İkinci nedense aşırı uyarılmadır.',
    keyword: 'AŞIRI UYARILMA',
    location: 'Oturma Odası — Eşik Şeması',
    cameraNote: 'Dokunma eşiği göstergesi açılışı',
    sfxLabel: 'Bilimsel vurgu akoru',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-6',
    sceneId: 'CBL4_OVERSTIMULATION',
    index: 6,
    start: 17.19,
    end: 23.12,
    text: 'Uzun süre sevildiğinde dur demek için hafifçe ısırır, ardından sakinleşmek için yalar.',
    keyword: 'DUR & SAKİNLEŞ',
    location: 'Oturma Odası — Eşik Şeması',
    cameraNote: 'Eşik doluşu -> uyarı ısırığı -> yatışma yalaması',
    sfxLabel: 'Yumuşak geçiş',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-7',
    sceneId: 'CBL5_WARNING_SIGNS',
    index: 7,
    start: 23.12,
    end: 28.19,
    text: 'Ancak kulakları geriye yatıyor, kuyruğu sertçe sallanıyorsa okşamayı bırakın.',
    keyword: 'DUR SİNYALLERİ',
    location: 'Oturma Odası — Uyarı İşaretleri',
    cameraNote: 'Kulak geriye + hızlı kuyruk + el geri çekme',
    sfxLabel: 'Nazik dikkat uyarısı',
    timingSource: 'measured',
  },
  {
    id: 'cbl-cue-8',
    sceneId: 'CBL6_CLINICAL_NOTE',
    index: 8,
    start: 28.19,
    end: 34.351,
    text: 'Isırması sertleşir ve sıklaşırsa, altta yatan bir ağrı ihtimaline karşı veteriner hekime danışın.',
    keyword: 'VETERİNER KONTROL',
    location: 'Vet Not Kliniği',
    cameraNote: 'Klinik uyarı kartı, veteriner hekim ve sakin kedi',
    sfxLabel: 'Sakin klinik kapanış',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #6 (Kediniz Gece 03:00'te Neden Koşuyor?)
 * Matched verbatim to the uploaded ElevenLabs Zuhal MP3 (23.64s) and measured silence midpoints (-34dB).
 */
export const CAT_ZOOMIES_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cz-cue-1',
    sceneId: 'CZ1_CLOCK_HOOK',
    index: 1,
    start: 0.0,
    end: 1.42,
    text: 'Saat gece 3.',
    keyword: 'GECE 03:00',
    location: 'Yatak Odası — 03:00',
    cameraNote: 'Parlayan 03:00 dijital saatine hızlı yakınlaşma',
    sfxLabel: 'Gece sessizliği, saat tıkı',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-2',
    sceneId: 'CZ2_HALLWAY_ZOOM',
    index: 2,
    start: 1.42,
    end: 4.46,
    text: 'Tam uyurken koridordan bir rüzgar geçtiyse,',
    keyword: 'RÜZGAR GİBİ',
    location: 'Ay Işıklı Koridor',
    cameraNote: 'Hızla koşan kedi (runCycle) ve hız çizgileri',
    sfxLabel: 'Hafif hız / koşu efekti',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-3',
    sceneId: 'CZ2_HALLWAY_ZOOM',
    index: 3,
    start: 4.46,
    end: 6.08,
    text: 'sebebi tanıdık olabilir.',
    keyword: 'ZOOMIES (FRAP)',
    location: 'Ay Işıklı Koridor',
    cameraNote: 'ZOOMIES bilgi bandı açılır',
    sfxLabel: 'Merak aksanı',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-4',
    sceneId: 'CZ3_NOT_ANGRY',
    index: 4,
    start: 6.08,
    end: 7.88,
    text: 'Kediniz size kızgın değil.',
    keyword: 'KIZGIN DEĞİL',
    location: 'Sıcak Salon',
    cameraNote: 'Mit vs gerçek kartı ve masum baş eğen kedi',
    sfxLabel: 'Yumuşak sıcak geçiş',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-5',
    sceneId: 'CZ4_BIO_CLOCK',
    index: 5,
    start: 7.88,
    end: 9.85,
    text: 'Sadece doğası gereği',
    keyword: 'BİYOLOJİK SAAT',
    location: '24 Saatlik Ritim Kartı',
    cameraNote: 'Krepüsküler saat kadranı yakınlaşması',
    sfxLabel: 'Bilimsel kart aksanı',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-6',
    sceneId: 'CZ4_BIO_CLOCK',
    index: 6,
    start: 9.85,
    end: 12.38,
    text: 'gece ve şafak saatlerinde daha aktif olabilir.',
    keyword: 'GECE & ŞAFAK',
    location: '24 Saatlik Ritim Kartı',
    cameraNote: '03:00–06:00 altın zirve vurgusu ve yürüyen kedi',
    sfxLabel: 'Hafif kedi adımı',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-7',
    sceneId: 'CZ5_ENERGY_PLAY',
    index: 7,
    start: 12.38,
    end: 14.55,
    text: 'Gün boyu biriken enerjisini atmak',
    keyword: 'BİRİKEN ENERJİ',
    location: 'Salon — Enerji & Oyun',
    cameraNote: '%100 dolan enerji bataryası grafiği',
    sfxLabel: 'Enerji artış vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-8',
    sceneId: 'CZ5_ENERGY_PLAY',
    index: 8,
    start: 14.55,
    end: 17.05,
    text: 'ya da sizinle oyun oynamak istiyor olabilir.',
    keyword: 'OYUN İSTEĞİ',
    location: 'Salon — Enerji & Oyun',
    cameraNote: 'Tüylü oyuncağa pati uzatan kedi',
    sfxLabel: 'Pati tıkı',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-9',
    sceneId: 'CZ6_ROUTINE_CLOSE',
    index: 9,
    start: 17.05,
    end: 18.95,
    text: 'Yatmadan önce 10 dakika oyun oynatıp',
    keyword: '10 DK OYUN',
    location: 'Akşam Rutini — Salon',
    cameraNote: '1. adım kartı: 10 dk oyun',
    sfxLabel: 'Yumuşak geçiş',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-10',
    sceneId: 'CZ6_ROUTINE_CLOSE',
    index: 10,
    start: 18.95,
    end: 20.87,
    text: 'küçük bir öğün vermek,',
    keyword: 'KÜÇÜK ÖĞÜN',
    location: 'Akşam Rutini — Salon',
    cameraNote: '2. adım kartı: küçük öğün + mama kabı',
    sfxLabel: 'Pozitif tık',
    timingSource: 'measured',
  },
  {
    id: 'cz-cue-11',
    sceneId: 'CZ6_ROUTINE_CLOSE',
    index: 11,
    start: 20.87,
    end: 23.640813,
    text: 'gece maratonunu azaltmaya yardımcı olabilir.',
    keyword: 'SAKİN GECE',
    location: 'Akşam Rutini — Salon',
    cameraNote: '3. adım kartı + minderde uyuyan kedi ve loop geçişi',
    sfxLabel: 'Sakin kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #5 (Köpeğiniz Tuvaletini Yaparken Neden Size Bakıyor?)
 * Mapped directly to measured ElevenLabs Zuhal MP3 silence midpoints (ffmpeg silencedetect -34dB).
 */
export const DOG_POOP_WATCH_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'dp-cue-1',
    sceneId: 'DP1_HOOK',
    index: 1,
    start: 0.0,
    end: 1.88,
    text: 'Köpeğiniz tuvaletini yaparken',
    keyword: 'SABAH YÜRÜYÜŞÜ',
    location: 'Sabah Parkı — Çim Alan',
    cameraNote: 'Sahip ile çalı arkasındaki köpeğe yumuşak yakınlaşma',
    sfxLabel: 'Hafif sabah parkı ambiyansı',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-2',
    sceneId: 'DP1_HOOK',
    index: 2,
    start: 1.88,
    end: 3.77,
    text: 'gözünü sizden hiç ayırmıyor mu?',
    keyword: 'GÖZ TEMASI',
    location: 'Sabah Parkı — Göz Teması',
    cameraNote: 'Altın kesikli bakış çizgisi ve ? ikonu vurgusu',
    sfxLabel: 'Merak tonu',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-3',
    sceneId: 'DP2_CURIOSITY',
    index: 3,
    start: 3.77,
    end: 4.91,
    text: 'Bu garip değil;',
    keyword: 'GARİP DEĞİL',
    location: 'Sıcak Ev / Teras',
    cameraNote: 'Başlık bandı pop-in açılışı',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-4',
    sceneId: 'DP2_CURIOSITY',
    index: 4,
    start: 4.91,
    end: 7.29,
    text: 'arkasında üç doğal neden var.',
    keyword: '3 DOĞAL NEDEN',
    location: 'Sıcak Ev / Teras',
    cameraNote: '3 numaralı neden kartı sırayla açılır',
    sfxLabel: 'Kart açılış vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-5',
    sceneId: 'DP3_VULNERABILITY',
    index: 5,
    start: 7.29,
    end: 9.83,
    text: 'İlki savunmasızlık ve güven.',
    keyword: 'SAVUNMASIZLIK',
    location: 'Park — 360° Tarama',
    cameraNote: '360° çevre tarama radarı yakınlaşması',
    sfxLabel: 'Bilimsel radar aksanı',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-6',
    sceneId: 'DP3_VULNERABILITY',
    index: 6,
    start: 9.83,
    end: 12.87,
    text: 'Çömeldiği anda kendini daha korumasız hisseder;',
    keyword: 'KORUMASIZ AN',
    location: 'Park — 360° Tarama',
    cameraNote: 'Kısıtlı hareket halkası ve çevre pingleri',
    sfxLabel: 'Hafif çevre tarama efekti',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-7',
    sceneId: 'DP4_GUARD_CHECK',
    index: 7,
    start: 12.87,
    end: 16.23,
    text: 'bu yüzden çevrede tehlike var mı diye sizi gözetler.',
    keyword: 'GÜVENLİ KALKAN',
    location: 'Park — Nöbetçi Sahip',
    cameraNote: 'Sakin pan ile köpek-sahip kalkan bağlantısı',
    sfxLabel: 'Yumuşak koruma geçişi',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-8',
    sceneId: 'DP5_SOCIAL_REF',
    index: 8,
    start: 16.23,
    end: 18.88,
    text: 'İkincisi sizin tepkinizi okumak.',
    keyword: 'TEPKİ OKUMA',
    location: 'Sosyal Referans Kartı',
    cameraNote: 'Sahip yüz ifadesi → köpek stres grafiği',
    sfxLabel: 'Bilimsel kart aksanı',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-9',
    sceneId: 'DP5_SOCIAL_REF',
    index: 9,
    start: 18.88,
    end: 22.18,
    text: 'Sakin duruşunuz ona güvende olduğunu hissettirir.',
    keyword: 'SAKİN DURUŞ',
    location: 'Sosyal Referans Kartı',
    cameraNote: 'Stres barı kehribardan yeşile iner, nabız sakinleşir',
    sfxLabel: 'Sıcak rahatlama tonu',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-10',
    sceneId: 'DP6_HABIT_REWARD',
    index: 10,
    start: 22.18,
    end: 24.76,
    text: 'Üçüncüsü öğrenilmiş alışkanlık.',
    keyword: 'ALIŞKANLIK',
    location: 'Altın Saat Parkı — Eğitim',
    cameraNote: 'Yavruluk eğitim kartları sırayla açılır',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-11',
    sceneId: 'DP6_HABIT_REWARD',
    index: 11,
    start: 24.76,
    end: 29.14,
    text: 'Yavruluktan beri övgü veya ödül aldığı için sizden onay bekler.',
    keyword: 'ÖVGÜ & ÖDÜL',
    location: 'Altın Saat Parkı — Eğitim',
    cameraNote: 'Aferin, ödül maması ve sevgi kartları + kuyruk sallayan köpek',
    sfxLabel: 'Pozitif pati tıkı',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-12',
    sceneId: 'DP7_PAYOFF',
    index: 12,
    start: 29.14,
    end: 32.46,
    text: 'Yani o bakış, size duyduğu güvenin işaretidir.',
    keyword: 'GÜVEN İŞARETİ',
    location: 'Altın Saat Parkı — Özet',
    cameraNote: 'Mutlu sahip & köpek + yükselen kalpler',
    sfxLabel: 'Sıcak özet akoru',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-13',
    sceneId: 'DP8_CLINICAL_NOTE',
    index: 13,
    start: 32.46,
    end: 34.14,
    text: 'Ancak aşırı ıkınma,',
    keyword: 'AŞIRI IKINMA',
    location: 'Vet Not Kliniği',
    cameraNote: 'Klinik uyarı kartı ve ilk belirti vurgusu',
    sfxLabel: 'Sakin klinik ambiyansı',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-14',
    sceneId: 'DP8_CLINICAL_NOTE',
    index: 14,
    start: 34.14,
    end: 36.4,
    text: 'ağrı ya da dışkıda kan görürseniz',
    keyword: 'AĞRI / KAN',
    location: 'Vet Not Kliniği',
    cameraNote: 'İkinci ve üçüncü belirti satırları belirginleşir',
    sfxLabel: 'Klinik uyarı tonu',
    timingSource: 'measured',
  },
  {
    id: 'dp-cue-15',
    sceneId: 'DP8_CLINICAL_NOTE',
    index: 15,
    start: 36.4,
    end: 37.8775,
    text: 'veteriner hekime başvurun.',
    keyword: 'VETERİNER',
    location: 'Vet Not Kliniği',
    cameraNote: 'Veteriner hekim, sakin köpek ve yasal uyarı bandı',
    sfxLabel: 'Güvenli kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #4 (Kediniz Gece Sizi İzliyorsa Bunun Bir Sebebi Var!)
 * Mapped directly to measured ElevenLabs Zuhal MP3 silence midpoints (ffmpeg silencedetect -34dB).
 */
export const CAT_NIGHT_WATCH_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cn-cue-1',
    sceneId: 'CN1_HOOK',
    index: 1,
    start: 0.0,
    end: 3.64,
    text: 'Gece uyanıp kedinizin karanlıkta sizi izlediğini gördünüz mü?',
    keyword: 'GECE İZLEME',
    location: 'Yatak Odası — Gece 03:14',
    cameraNote: 'Loş ay ışığında yatağa yumuşak yakınlaşma',
    sfxLabel: 'Gece sessizliği, hafif göz parıltısı',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-2',
    sceneId: 'CN2_CURIOSITY',
    index: 2,
    start: 3.64,
    end: 5.04,
    text: 'Bu ürkütücü değil;',
    keyword: 'ÜRKÜTÜCÜ DEĞİL',
    location: 'Oda — Sıcak Geçiş',
    cameraNote: 'Geniş açılı sıcak oda açılışı',
    sfxLabel: 'Yumuşak sahne geçişi',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-3',
    sceneId: 'CN2_CURIOSITY',
    index: 3,
    start: 5.04,
    end: 7.35,
    text: 'arkasında üç doğal neden var.',
    keyword: 'ÜÇ DOĞAL NEDEN',
    location: 'Oda — 3 Kart Paneli',
    cameraNote: 'Üç numaralı kartın sırayla belirmesi',
    sfxLabel: 'Bilimsel kart açılış tıkı',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-4',
    sceneId: 'CN3_CREPUSCULAR',
    index: 4,
    start: 7.35,
    end: 9.35,
    text: 'İlki biyolojik saatleri.',
    keyword: '1 · BİYOLOJİK SAAT',
    location: '24 Saatlik Aktivite Grafiği',
    cameraNote: 'Dairesel biyolojik saat panosuna odak',
    sfxLabel: 'Yumuşak saat vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-5',
    sceneId: 'CN3_CREPUSCULAR',
    index: 5,
    start: 9.35,
    end: 12.27,
    text: 'Kediler özellikle alacakaranlıkta aktiftir;',
    keyword: 'ALACAKARANLIKTA AKTİF',
    location: '24 Saatlik Aktivite Grafiği',
    cameraNote: 'Akşam ve şafak piklerinin vurgulanması',
    sfxLabel: 'Aktivite pik tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-6',
    sceneId: 'CN3_CREPUSCULAR',
    index: 6,
    start: 12.27,
    end: 14.84,
    text: 'siz uyurken hâlâ uyanık olabilirler.',
    keyword: 'HÂLÂ UYANIK',
    location: '24 Saatlik Aktivite Grafiği',
    cameraNote: 'Altta yürüyen uyanık kedi takibi',
    sfxLabel: 'Hafif pati adımları',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-7',
    sceneId: 'CN4_NIGHT_VISION',
    index: 7,
    start: 14.84,
    end: 18.27,
    text: 'Göz yapıları sayesinde loş ışıkta çok iyi görürler.',
    keyword: 'LOŞ IŞIKTA GÖRME',
    location: 'Kedi Gözü Anatomi Panosu',
    cameraNote: 'Tapetum lucidum ve genişleyen göz bebeğine yakınlaşma',
    sfxLabel: 'Bilimsel vurgu tonu',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-8',
    sceneId: 'CN5_BOND_SECURITY',
    index: 8,
    start: 18.27,
    end: 20.43,
    text: 'İkincisi merak ve güven.',
    keyword: '2 · MERAK & GÜVEN',
    location: 'Yatak Odası — Sessiz Nöbet',
    cameraNote: 'Yataktan kediye yumuşak yatay kaydırma',
    sfxLabel: 'Yumuşak geçiş',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-9',
    sceneId: 'CN5_BOND_SECURITY',
    index: 9,
    start: 20.43,
    end: 22.41,
    text: 'Sessiz odada nefesinizi,',
    keyword: 'NEFES RİTMİ',
    location: 'Yatak Odası — Sessiz Nöbet',
    cameraNote: 'Uyuyan sahibin düzenli nefes dalgaları',
    sfxLabel: 'Sakin ortam tonu',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-10',
    sceneId: 'CN5_BOND_SECURITY',
    index: 10,
    start: 22.41,
    end: 25.5,
    text: 'hafif hareketlerinizi ve alanı kontrol ederler.',
    keyword: 'ALAN KONTROLÜ',
    location: 'Yatak Odası — Sessiz Nöbet',
    cameraNote: 'Kapı ve pencere yönünde sakin bakış taraması',
    sfxLabel: 'Hafif alan çemberi vurgusu',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-11',
    sceneId: 'CN6_ROUTINE',
    index: 11,
    start: 25.5,
    end: 27.74,
    text: 'Üçüncüsü rutin beklentisi.',
    keyword: '3 · RUTİN BEKLENTİSİ',
    location: 'Yatak Odası — Şafak 05:55',
    cameraNote: 'Şafak ışığında kediye yumuşak yakınlaşma',
    sfxLabel: 'Sabah geçiş tonu',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-12',
    sceneId: 'CN6_ROUTINE',
    index: 12,
    start: 27.74,
    end: 32.08,
    text: 'Mama, oyun ya da ilgi saati yaklaştığında uyanmanızı gözlerler.',
    keyword: 'MAMA · OYUN · İLGİ',
    location: 'Yatak Odası — Şafak 06:00',
    cameraNote: '3 düşünce kartının sırayla açılması',
    sfxLabel: 'Nazik pati tıkı',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-13',
    sceneId: 'CN7_PAYOFF',
    index: 13,
    start: 32.08,
    end: 35.84,
    text: 'Yani sizi izlemesi çoğu zaman bağ ve rutinle ilgilidir.',
    keyword: 'BAĞ & RUTİN',
    location: 'Sabah Odası — Özet',
    cameraNote: 'Yavaş göz kırpan mutlu kedi yakın planı',
    sfxLabel: 'Sıcak özet akoru',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-14',
    sceneId: 'CN8_CLINICAL_NOTE',
    index: 14,
    start: 35.84,
    end: 40.05,
    text: 'Ancak gece aşırı miyavlama ve huzursuzluk aniden başladıysa,',
    keyword: 'ANİ DEĞİŞİM UYARISI',
    location: 'Klinik — Bilgilendirme Panosu',
    cameraNote: 'Klinik uyarı kartı ve veteriner hekim',
    sfxLabel: 'Sakin klinik ambiyansı',
    timingSource: 'measured',
  },
  {
    id: 'cn-cue-15',
    sceneId: 'CN8_CLINICAL_NOTE',
    index: 15,
    start: 40.05,
    end: CAT_NIGHT_WATCH_AUDIO_DURATION,
    text: 'özellikle yaşlı kedilerde veteriner hekime danışın.',
    keyword: 'VETERİNER KONTROLÜ',
    location: 'Klinik — Kapanış',
    cameraNote: 'Veteriner ve sakin kedi kapanış çerçevesi',
    sfxLabel: 'Yumuşak kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #3 (Köpekler hastalıkları hissedebilir mi?)
 * Mapped directly to measured ElevenLabs Zuhal MP3 silence midpoints (ffmpeg silencedetect -35dB).
 */
export const DOG_DISEASE_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'dd-cue-1',
    sceneId: 'DD1_HOOK',
    index: 1,
    start: 0.0,
    end: 4.48,
    text: 'Kendinizi hasta hissettiğinizde köpeğiniz yanınızdan hiç ayrılmıyor mu?',
    keyword: 'HASTA OLDUĞUNUZDA · YANINIZDA',
    location: 'Ev Salonu — Kanepe',
    cameraNote: 'İlk kare kancası + sahibe yaklaşan köpeğe yumuşak focusZoom',
    sfxLabel: 'Yumuşak pati adımı, hafif geçiş',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-2',
    sceneId: 'DD2_CURIOSITY',
    index: 2,
    start: 4.48,
    end: 7.78,
    text: 'Bu altıncı his değil. İki güçlü nedeni var.',
    keyword: 'ALTINCI HİS DEĞİL · 2 NEDEN',
    location: 'Sade Krem Sahne — İki İpucu Kartı',
    cameraNote: 'Mit kırılımı → 2 bilimsel neden kartının sırayla açılışı',
    sfxLabel: 'Bilimsel vurgu tınısı',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-3',
    sceneId: 'DD3_OLFACTION',
    index: 3,
    start: 7.78,
    end: 13.12,
    text: 'İlki koku. Köpek burnunda 300 milyona kadar koku alıcısı bulunabilir.',
    keyword: '1. KOKU · ~300 MİLYON ALICI',
    location: 'Bilimsel Karşılaştırma & Burun Yakın Planı',
    cameraNote: 'İnsan (~5M) vs köpek (~300M) bar animasyonu + şematik burun detayı',
    sfxLabel: 'Bilimsel vurgu, hafif geçiş',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-4',
    sceneId: 'DD4_VOCS',
    index: 4,
    start: 13.12,
    end: 18.51,
    text: 'Bazı durumlar nefes, ter ve idrardaki uçucu koku moleküllerini değiştirir.',
    keyword: 'NEFES · TER · İDRAR (VOC)',
    location: 'Ev & Şematik VOC Akışı',
    cameraNote: 'Nefes/ter/idrar kaynaklarından köpek burnuna akan VOC molekülleri',
    sfxLabel: 'Yumuşak bilimsel akor',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-5',
    sceneId: 'DD5_STUDIES',
    index: 5,
    start: 18.51,
    end: 24.23,
    text: 'Eğitimli köpeklerin düşük kan şekeri ve bazı hastalık kokularını ayırt edebildiği araştırılıyor.',
    keyword: 'EĞİTİMLİ KÖPEK · ARAŞTIRMALAR',
    location: 'Diyabet Uyarı & Kontrollü Numune Testi',
    cameraNote: 'Yelekli eğitimli köpeğin nazik pati uyarısı + çift kör numune konileri',
    sfxLabel: 'Nazik pati dokunuşu',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-6',
    sceneId: 'DD6_BEHAVIOR_CUES',
    index: 6,
    start: 24.23,
    end: 30.54,
    text: 'İkincisi gözlem. Köpeğiniz ses tonu, duruş ve rutindeki değişimleri hemen fark eder.',
    keyword: '2. GÖZLEM · SES, DURUŞ, RUTİN',
    location: 'Ev Salonu — Gözlem Sahnesi',
    cameraNote: 'Yavaş yürüyen sahibi gözleriyle takip eden köpek + ses dalgası',
    sfxLabel: 'Hafif adım, yumuşak geçiş',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-7',
    sceneId: 'DD7_PAYOFF',
    index: 7,
    start: 30.54,
    end: 34.96,
    text: 'Yani bazı değişimleri koku ve davranış ipuçlarıyla algılayabilirler.',
    keyword: 'KOKU VE DAVRANIŞ İPUÇLARI',
    location: 'Güneşli Salon — Sıcak Özet',
    cameraNote: 'Yumuşak pull-out + mint/altın hale içinde mutlu sahip ve köpek',
    sfxLabel: 'Sıcak onay tınısı',
    timingSource: 'measured',
  },
  {
    id: 'dd-cue-8',
    sceneId: 'DD8_CLINICAL_NOTE',
    index: 8,
    start: 34.96,
    end: DOG_DISEASE_AUDIO_DURATION,
    text: 'Ancak köpekler tanı testi değildir. Şüphede doktora başvurun.',
    keyword: 'TANI TESTİ DEĞİLDİR',
    location: 'Klinik Notu → İlk Kareye Yumuşak Döngü',
    cameraNote: 'Sakin doktor/veteriner hatırlatması + yumuşak loop köprüsü',
    sfxLabel: 'Sakin kapanış akoru',
    timingSource: 'measured',
  },
];

/**
 * Calibrated cues for Video #2 (Kediler neden tuvalete peşimizden gelir?)
 * Mapped directly to measured ElevenLabs Zuhal MP3 silence midpoints (ffmpeg silencedetect -32dB).
 */
export const BATHROOM_PHRASE_CUES: PhraseCue[] = [
  {
    id: 't-cue-1',
    sceneId: 'T1_DOOR_PEEK',
    index: 1,
    start: 0.0,
    end: 3.55,
    text: 'Kapıyı kapattığınız an kediniz tuvalete peşinizden mi geliyor?',
    keyword: 'TUVALETE PEŞİNDEN · NEDEN GELİR?',
    location: 'Ev — Banyo Kapısı Önü',
    cameraNote: 'İlk kare kancası + kapı aralığına yumuşak yaklaşım',
    sfxLabel: 'Yumuşak kapı mandalı, hafif pati sesi',
    timingSource: 'measured',
  },
  {
    id: 't-cue-2',
    sceneId: 'T2_THREE_INSTINCTS',
    index: 2,
    start: 3.55,
    end: 7.88,
    text: 'Endişelenmeyin. Bu davranışın arkasında üç doğal içgüdü vardır.',
    keyword: 'DOĞAL İÇGÜDÜLER · 3 TEMEL NEDEN',
    location: 'Düşünce Panosu — 3 İkon',
    cameraNote: 'Üç simge kartının sırayla açılışı',
    sfxLabel: 'Kâğıt açılışı, yumuşak bilgi tınısı',
    timingSource: 'measured',
  },
  {
    id: 't-cue-3',
    sceneId: 'T3_TERRITORY_HOME',
    index: 3,
    start: 7.88,
    end: 13.27,
    text: 'İlki, bölge hissidir. Kediler evi tamamen kendi güvenli alanları sayar.',
    keyword: 'GÜVENLİ BÖLGE · EV KONTROLÜ',
    location: 'Ev Planı — Kedi Bölgesi',
    cameraNote: 'Ev krokisinde odaların sırayla aydınlanması',
    sfxLabel: 'Pati izi tıklaması, hafif kâğıt kayışı',
    timingSource: 'measured',
  },
  {
    id: 't-cue-4',
    sceneId: 'T4_CLOSED_DOOR',
    index: 4,
    start: 13.27,
    end: 17.88,
    text: 'Kapalı bir kapı ise göremedikleri ve kontrol edemedikleri bir oda demektir.',
    keyword: 'KAPALI KAPI · KONTROL MERAKI',
    location: 'Koridor — Kapalı Banyo Kapısı',
    cameraNote: 'Kapıya patileyen kediye odak',
    sfxLabel: 'Kapıya hafif pati tıkırtısı',
    timingSource: 'measured',
  },
  {
    id: 't-cue-5',
    sceneId: 'T5_SOCIAL_BOND',
    index: 5,
    start: 17.88,
    end: 25.0,
    text: 'İkincisi ise güven bağıdır. Yanınızda durarak, gözleriyle size bakarak size olan güvenlerini gösterirler.',
    keyword: 'SOSYAL BAĞ · GÜVEN HİSSİ',
    location: 'Banyo — Sahip & Kedi Yan Yana',
    cameraNote: 'Yatay denge kadrajı + sıcaklık halkası',
    sfxLabel: 'Yumuşak mırlama/huzur akoru',
    timingSource: 'measured',
  },
  {
    id: 't-cue-6',
    sceneId: 'T6_BATHROOM_APPEAL',
    index: 6,
    start: 25.0,
    end: 28.54,
    text: 'Üçüncüsü, banyo ortamıdır. Serin fayanslar,',
    keyword: '3. BANYO ORTAMI',
    location: 'Banyo — Serin Fayans Zemin',
    cameraNote: 'Genişten orta plana; kedi gerinip serin fayansa uzanır',
    sfxLabel: 'Hafif fayans/pati sesi',
    timingSource: 'measured',
  },
  {
    id: 't-cue-7',
    sceneId: 'T6B_FAUCET_WATER',
    index: 7,
    start: 28.54,
    end: 32.96,
    text: 'akan su sesleri ve sizin sakin duruşunuz onlara çok cazip gelir.',
    keyword: 'AKAN SU MERAKI',
    location: 'Banyo — Lavabo & Musluk',
    cameraNote: 'Akan suya ve kedinin meraklı gözlerine yakın çekim',
    sfxLabel: 'Damlayan ve akan su sesi',
    timingSource: 'measured',
  },
  {
    id: 't-cue-8',
    sceneId: 'T7_TRUST_SUMMARY',
    index: 8,
    start: 32.96,
    end: 37.2,
    text: 'Kısacası bu alışkanlık çoğu zaman güven ve merak işaretidir.',
    keyword: 'GÜVEN VE MERAK İŞARETİ',
    location: 'Ev — Sıcak Özet Sahnesi',
    cameraNote: 'Yumuşak pull-out + sahibinin yanında rahat kedi',
    sfxLabel: 'Sıcak onay çanı',
    timingSource: 'measured',
  },
  {
    id: 't-cue-9',
    sceneId: 'T8_WATCH_CHANGES',
    index: 9,
    start: 37.2,
    end: 43.07,
    text: 'Ancak kedinizde aniden aşırı yapışkanlık, huzursuzluk veya sık miyavlama başlarsa,',
    keyword: 'ANİ DEĞİŞİMLERE DİKKAT',
    location: 'Ev — Davranış Değişikliği',
    cameraNote: 'Hafif dikkat odağı, rahatsızlık ve endişe yüz ifadeleri',
    sfxLabel: 'Kısa dikkat tınısı, yumuşak miyav',
    timingSource: 'measured',
  },
  {
    id: 't-cue-10',
    sceneId: 'T9_VET_CLOSING',
    index: 10,
    start: 43.07,
    end: BATHROOM_AUDIO_DURATION,
    text: 'stres ya da sağlık sorunlarına karşı veteriner hekiminize danışmayı unutmayın.',
    keyword: 'VETERİNER HEKİME DANIŞIN',
    location: 'Klinik Notu → Kapanan Kapı Loop',
    cameraNote: 'Kısa veteriner hatırlatması + yeniden kapanan banyo kapısıyla 1. sahneye doğal bağlantı',
    sfxLabel: 'Sakin kapanış akoru + yumuşak kapı kapanışı',
    timingSource: 'measured',
  },
];

/**
 * Calibrated default cues mapped directly to the ElevenLabs Zuhal MP3 silence intervals
 * (verified via ffmpeg silencedetect + syllable-rate alignment).
 */
export const DEFAULT_PHRASE_CUES: PhraseCue[] = [
  {
    id: 'cue-1',
    sceneId: 'S1_LITTER_STRAIN',
    index: 1,
    start: 0.0,
    end: 3.95,
    text: 'Kediniz kum kabına sık girip ıkınıyor ama idrar çıkaramıyorsa,',
    keyword: 'KUMDA IKINMA · İDRAR YOK',
    location: 'Ev — Kum Kabı Köşesi',
    cameraNote: 'İlk kare kancası + kum kabına yumuşak yaklaşım',
    sfxLabel: 'Kum eşeleme, kürek tıkırtısı',
    timingSource: 'measured',
  },
  {
    id: 'cue-2',
    sceneId: 'S2_CONSTIPATION_MYTH',
    index: 2,
    start: 3.95,
    end: 7.65,
    text: 'bu durum yalnızca kabızlık sanılarak gözden kaçırılmamalıdır.',
    keyword: 'KABIZLIK SANMA',
    location: 'Ev — Düşünce Karşılaştırması',
    cameraNote: 'Üst-sağ pan + kağıt düşünce paneli açılışı',
    sfxLabel: 'Kağıt açılışı, uyarı tınısı',
    timingSource: 'measured',
  },
  {
    id: 'cue-3',
    sceneId: 'S3_EMERGENCY_CLINIC',
    index: 3,
    start: 7.65,
    end: 13.85,
    text: 'İdrar yapamama acil bir durumdur ve fark edildiğinde gecikmeden veteriner kliniğine başvurulmalıdır.',
    keyword: 'ACİL DURUM · HEMEN KLİNİK',
    location: 'Uyarı Kartı → Veteriner Kliniği',
    cameraNote: 'Kısa whip-pan ile kliniğe yatay takip',
    sfxLabel: 'Klinik dikkat çanı, kapı zili',
    timingSource: 'measured',
  },
  {
    id: 'cue-4',
    sceneId: 'S4_URETHRA_BLOCKAGE',
    index: 4,
    start: 13.85,
    end: 20.8,
    text: 'Özellikle erkek kedilerde anatomik olarak dar olan idrar kanalı, tıkaç veya kristaller nedeniyle tıkanabilir.',
    keyword: 'DAR KANAL · TIKAÇ / KRİSTAL',
    location: 'Muayene Odası — Anatomi Panosu',
    cameraNote: 'Panodan daralan üretra şemasına odak kaydırması',
    sfxLabel: 'Pano açılışı, sıvı tıkanma sesi',
    timingSource: 'measured',
  },
  {
    id: 'cue-5',
    sceneId: 'S5_BLADDER_DISTENSION',
    index: 5,
    start: 20.8,
    end: 24.0,
    text: 'İdrar dışarı atılamadığında mesane gerginleşir.',
    keyword: 'MESANE GERGİNLEŞİR',
    location: 'Anatomi Şeması — Yakın Plan',
    cameraNote: 'Dolup genişleyen mesaneye kontrollü takip',
    sfxLabel: 'Düşük frekanslı dolum gerilimi',
    timingSource: 'measured',
  },
  {
    id: 'cue-6',
    sceneId: 'S6_TIMELINE_TOXINS',
    index: 6,
    start: 24.0,
    end: 31.45,
    text: 'Vücutta biriken metabolik atıklar ve elektrolit dengesizliği 24 ila 48 saat içinde hayati risk oluşturabilir.',
    keyword: '24–48 SAAT · HAYATİ RİSK',
    location: 'Eğitim Panosu — Zaman Çizelgesi',
    cameraNote: 'Böbrek-kalp katmanında parallax + zaman ibresi',
    sfxLabel: 'Kalp ritmi uyarısı, saat tik-takı',
    timingSource: 'measured',
  },
  {
    id: 'cue-7',
    sceneId: 'S7_SIGNS_LITTER_VOCAL',
    index: 7,
    start: 31.45,
    end: 36.1,
    text: 'Kum kabında ıslak topak olmaması, kedinin ıkınırken ses çıkarması,',
    keyword: 'TOPAK YOK · ACILI SES',
    location: 'Ev — Kum Kabı Üstten & Yakın Plan',
    cameraNote: 'Üstten görünüm → kedi yüz ifadesi yakın planı',
    sfxLabel: 'Kum eleme, kısa hüzünlü miyav',
    timingSource: 'measured',
  },
  {
    id: 'cue-8',
    sceneId: 'S8_SIGNS_LICK_HIDE',
    index: 8,
    start: 36.1,
    end: 40.85,
    text: 'genital bölgesini yoğun yalaması ve saklanması önemli uyarı işaretleridir.',
    keyword: 'YOĞUN YALAMA · SAKLANMA',
    location: 'Ev — Halı & Koltuk Altı',
    cameraNote: 'Parallax oda kaydırmasıyla gölgeli köşeye geçiş',
    sfxLabel: 'Yalama/kumaş hışırtısı, pati adımı',
    timingSource: 'measured',
  },
  {
    id: 'cue-9',
    sceneId: 'S9_NO_MEDS_NO_PRESSURE',
    index: 9,
    start: 40.85,
    end: 45.5,
    text: 'Bu belirtilerde evde ilaç kullanmayın ve karın bölgesine baskı uygulamayın.',
    keyword: 'İLAÇ VERME · KARNA BASTIRMA',
    location: 'Kâğıt Masa — İkili Yasak Paneli',
    cameraNote: 'Temiz kesme ile simetrik ikili uyarı kartı',
    sfxLabel: 'Çift kademeli uyarı tıkı',
    timingSource: 'measured',
  },
  {
    id: 'cue-10',
    sceneId: 'S10_CARRIER_VET_END',
    index: 10,
    start: 45.5,
    end: DEFAULT_AUDIO_DURATION,
    text: 'Kedinizi strese sokmadan taşıma çantasıyla acil veteriner değerlendirmesine ulaştırın.',
    keyword: 'TAŞIMA ÇANTASI · ACİL VETERİNER',
    location: 'Ev Girişi → Muayene Masası',
    cameraNote: 'Çantayı klinik masasına taşıyan akıcı final takibi',
    sfxLabel: 'Çanta mandalı, güvenli kapanış akoru',
    timingSource: 'measured',
  },
];

export const VIDEO_PROJECTS: Record<VideoProjectId, VideoProjectSpec> = {
  catLilyToxic: {
    id: 'catLilyToxic',
    shortLabel: 'Video 23 · Zambak Tehlikesi',
    title: 'Zambak Kediler İçin Neden Tehlikeli? Evdeyse Dikkat!',
    hookTitle: 'Zambak Kediler İçin Çok Tehlikelidir!',
    category: 'Kedi Toksikoloji & Ev Güvenliği',
    audioUrl: CAT_LILY_TOXIC_AUDIO_URL,
    audioFileName: 'ElevenLabs_2026-12-17T16_09_15_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_a66f7c6d.mp3',
    duration: CAT_LILY_TOXIC_AUDIO_DURATION,
    slug: 'vet-not-zambak-kediler-icin-neden-tehlikeli',
    contentType: 'emergency',
    hookType: 'clinicalWarning',
    loopable: false,
    channelDataRules: true,
    disclaimerPosition: 'top',
    seriesId: 'ev-guvenligi-bitkiler',
    seriesIndex: 1,
    cues: CAT_LILY_TOXIC_PHRASE_CUES,
    sources: [
      {
        title: 'ASPCA Animal Poison Control — Lilies (Lilium & Hemerocallis spp.) Toxicity in Cats',
        detail:
          'Gerçek zambak türlerinin yaprak, çiçek, polen ve vazo suyunun kedilerde akut böbrek hasarına yol açabilmesi; tüydeki polenin yalanmasının bile risk taşıması.',
      },
      {
        title: 'FDA / Cornell Feline Health Center — Lovely Lilies and Curious Cats (NEEDS_VERIFICATION — eşik/saat)',
        detail:
          'Kusma, halsizlik veya iştahsızlık gibi belirtilerde vakit kaybetmeden acil veteriner hekim değerlendirmesi gerekliliği ve evde kedi dostu bitkilerin tercih edilmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Zambak teması veya şüphesinde acilen veteriner hekime başvurun.',
  },
  catDailyTuna: {
    id: 'catDailyTuna',
    shortLabel: 'Video 22 · Ton Balığı',
    title: 'Kediye Her Gün Ton Balığı Vermek Doğru mu? İşte Gerçek!',
    hookTitle: 'Kediye Her Gün Ton Balığı Vermeyin!',
    category: 'Kedi Beslenme & Klinik Uyarı',
    audioUrl: CAT_DAILY_TUNA_AUDIO_URL,
    audioFileName: 'ElevenLabs_2026-12-17T13_36_27_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_e3182ab2.mp3',
    duration: CAT_DAILY_TUNA_AUDIO_DURATION,
    slug: 'vet-not-kediye-her-gun-ton-baligi-vermek-dogru-mu',
    contentType: 'healthIssue',
    hookType: 'mythVsFact',
    loopable: false,
    channelDataRules: true,
    disclaimerPosition: 'top',
    seriesId: 'zehirli-gidalar',
    seriesIndex: 2,
    cues: CAT_DAILY_TUNA_PHRASE_CUES,
    sources: [
      {
        title: 'Cornell University Feline Health Center — Feeding Your Cat / Human Tuna Risks',
        detail:
          'İnsanlar için üretilen konserve ton balığının kediler için tam ve dengeli bir öğün olmaması; sık tüketimde besin dengesizliklerine ve cıva birikimine yol açabilmesi.',
      },
      {
        title: 'Merck Veterinary Manual — Steatitis & Nutritional Deficiencies (NEEDS_VERIFICATION — eşik/doz)',
        detail:
          'Uzun süreli dengesiz balık ağırlıklı beslenmenin E vitamini/taurin eksikliği ile ilişkilendirilmesi ve halsizlik, kusma, iştahsızlık halinde veteriner muayenesi gerekliliği.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Beslenme ve sağlık şikâyetleri için veteriner hekime başvurun.',
  },
  catOnionGarlic: {
    id: 'catOnionGarlic',
    shortLabel: 'Video 21 · Soğan & Sarımsak',
    title: 'Kedinize Soğan ve Sarımsak Neden Verilmez? Sebebi Ciddi!',
    hookTitle: 'Kedinize Soğan ve Sarımsak Vermeyin!',
    category: 'Kedi Beslenme & Zehirli Gıdalar',
    audioUrl: CAT_ONION_GARLIC_AUDIO_URL,
    audioFileName: 'ElevenLabs_2026-12-17T06_29_03_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_05c60d70.mp3',
    duration: CAT_ONION_GARLIC_AUDIO_DURATION,
    slug: 'vet-not-kedinize-sogan-ve-sarimsak-neden-verilmez',
    contentType: 'emergency',
    hookType: 'clinicalWarning',
    loopable: false,
    channelDataRules: true,
    disclaimerPosition: 'top',
    seriesId: 'zehirli-gidalar',
    seriesIndex: 1,
    cues: CAT_ONION_GARLIC_PHRASE_CUES,
    sources: [
      {
        title: 'ASPCA Animal Poison Control — Allium Species (Onion & Garlic) Toxicosis in Cats',
        detail:
          'Allium türlerinin (çiğ, pişmiş, kurutulmuş veya toz soğan ve sarımsak) kedilerde oksidatif eritrosit hasarına (Heinz cisimcikli hemolitik anemi) yol açması.',
      },
      {
        title: 'Merck Veterinary Manual — Garlic & Onion Toxicosis (NEEDS_VERIFICATION — doz/tür detayları)',
        detail:
          'Halsizlik, solgun mukozalar/diş eti ve koyu renkli idrar gibi hemolitik anemi belirtilerinde vakit kaybetmeden veteriner hekim muayenesi gerekliliği.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Soğan veya sarımsak tüketiminde acil değerlendirme için vakit kaybetmeden veteriner hekime başvurun.',
  },
  catEyeWatering: {
    id: 'catEyeWatering',
    shortLabel: 'Video 20 · Göz Sulanması',
    title: 'Kedinizin Gözü Sulanıyorsa Sakın Bunu Yapmayın!',
    hookTitle: 'Kedinizin Gözü Sulanıyorsa Sakın Bunu Yapmayın!',
    category: 'Kedi Göz Sağlığı & İlk Yardım',
    audioUrl: CAT_EYE_WATERING_AUDIO_URL,
    audioFileName: 'ElevenLabs_2026-12-16T07_36_03_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_bf79ca6d.mp3',
    duration: CAT_EYE_WATERING_AUDIO_DURATION,
    slug: 'vet-not-kedinizin-gozu-sulaniyorsa-sakin-bunu-yapmayin',
    contentType: 'healthIssue',
    hookType: 'clinicalWarning',
    loopable: true,
    cues: CAT_EYE_WATERING_PHRASE_CUES,
    sources: [
      {
        title: 'Cornell University Feline Health Center — Feline Conjunctivitis & Ocular Discharge',
        detail:
          'Kedilerde göz sulanmasının toz/tüy tahrişi, enfeksiyon, alerji, kornea ülseri ve gözyaşı kanalı tıkanıklığı nedenleri ile reçetesiz insan damlalarının riskleri.',
      },
      {
        title: 'AAHA / BSAVA Feline Eye Care Guidelines',
        detail:
          'Göz çevresi hijyeni için steril izotonik serum ve temiz gazlı bez kullanımı; kızarıklık, şişlik, sarı-yeşil akıntı ve göz kısma halinde acil veteriner muayenesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Kedinizin gözünde akıntı, kızarıklık veya kısma varsa veteriner hekime başvurun.',
  },
  catFallSurvival: {
    id: 'catFallSurvival',
    shortLabel: 'Video 19 · Yüksekten Düşme',
    title: 'Kediler Yüksekten Düşünce Neden Daha Az Yaralanır!',
    hookTitle: 'Kediler Yüksekten Düşünce Neden Daha Az Yaralanır?',
    category: 'Kedi Anatomisi & Güvenlik',
    audioUrl: CAT_FALL_SURVIVAL_AUDIO_URL,
    audioFileName: 'ElevenLabs_2026-12-16T06_43_36_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_67bc29bc.mp3',
    duration: CAT_FALL_SURVIVAL_AUDIO_DURATION,
    slug: 'vet-not-kediler-yuksekten-dusunce-neden-daha-az-yaralanir',
    contentType: 'normalBehavior',
    hookType: 'curiosity',
    loopable: true,
    cues: CAT_FALL_SURVIVAL_PHRASE_CUES,
    sources: [
      {
        title: 'Cornell University Feline Health Center — High-Rise Syndrome in Cats',
        detail:
          'Kedilerde doğrultma refleksi (righting reflex) ve pencere/balkonlardan düşmelere bağlı yüksek kat sendromu riskleri ile pencere filesi koruması.',
      },
      {
        title: 'Whitney & Mehlhaff (1987), JAVMA — High-Rise Syndrome in Cats',
        detail:
          'Bacakların yana açılmasıyla hava direncinin artması, düşüş hızının dengelenmesi ve kırık/iç organ travmalarında acil veteriner müdahalesinin önemi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Kediniz yüksekten düştüyse dışarıdan iyi görünse bile acilen veteriner hekime başvurun.',
  },
  catNailTrim: {
    id: 'catNailTrim',
    shortLabel: 'Video 18 · Tırnak Kesimi',
    title: 'Kedinizin Tırnağını Böyle Kesmeyin! Doğru Yöntem 20 Saniyede',
    hookTitle: 'Kedinizin Tırnağını Böyle Kesmeyin!',
    category: 'Kedi Bakımı & Hijyen',
    audioUrl: CAT_NAIL_TRIM_AUDIO_URL,
    audioFileName: 'vet_not_cat_nail_trim_20s_narration.mp3',
    duration: CAT_NAIL_TRIM_AUDIO_DURATION,
    slug: 'vet-not-kedinizin-tirnagini-boyle-kesmeyin-dogru-yontem',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_NAIL_TRIM_PHRASE_CUES,
    sources: [
      {
        title: 'Cornell University Feline Health Center — Trimming Your Cat’s Claws',
        detail:
          'İnsan tırnak makası yerine kedi tırnak makası kullanılması, pati yastığına hafif baskıyla tırnağın çıkarılması ve pembe canlı dokunun (quick) korunması.',
      },
      {
        title: 'AAFP / ISFM Cat Friendly Handling & Nail Care Guidelines',
        detail:
          'Yalnızca saydam beyaz uç kısmın kesilmesi; aşırı stres veya agresyon gösteren kedilerde zorlama yapmadan veteriner hekim desteği alınması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Kanama durmazsa veya kediniz aşırı tepki verirse veteriner hekiminize başvurun.',
  },
  dogHeadTilt: {
    id: 'dogHeadTilt',
    shortLabel: 'Video 17 · Baş Eğme',
    title: 'Köpeğiniz Size Bakarken Başını Yana Eğiyorsa Bunun Bir Sebebi Var!',
    hookTitle: 'Köpeğiniz Neden Başını Yana Eğer?',
    category: 'Köpek Davranışı & İletişim',
    audioUrl: DOG_HEAD_TILT_AUDIO_URL,
    audioFileName: 'Zuhal_Kopeginiz_Basini_Yana_Egiyorsa.mp3',
    duration: DOG_HEAD_TILT_AUDIO_DURATION,
    slug: 'vet-not-kopeginiz-basini-yana-egiyorsa-sebebi',
    contentType: 'normalBehavior',
    hookType: 'curiosity',
    loopable: true,
    cues: DOG_HEAD_TILT_PHRASE_CUES,
    sources: [
      {
        title: 'Sommese et al. (2022), Animal Cognition — Head Tilting & Word Recognition in Dogs',
        detail:
          'Köpeklerde baş eğme davranışının tanıdık nesne/kelime adlarını işlerken artan dikkat ve görsel-işitsel odaklanmayla ilişkisi.',
      },
      {
        title: 'Coren (2013) / Canine Visual Field & Auditory Localization Literature',
        detail:
          'Burun yapısı görüş alanının alt kısmını kısmen perdeleyebildiğinden baş eğmenin insan yüz ifadelerini görmeyi ve ses kaynağını ayırt etmeyi kolaylaştırması.',
      },
      {
        title: 'Merck Veterinary Manual — Vestibular Disease & Otitis Media/Interna in Dogs',
        detail:
          'Anlık iletişim amaçlı baş eğme ile sürekli tek tarafa baş eğme, ataksi (denge kaybı) veya kulak rahatsızlığı bulgularının klinik ayrımı.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Sürekli baş eğme, denge kaybı veya kulak şikayetinde veteriner hekiminize başvurun.',
  },
  catLoveSigns: {
    id: 'catLoveSigns',
    shortLabel: 'Video 16 · 5 Sevgi İşareti',
    title: 'Kedin Seni Seviyor mu? İşte 5 İşareti',
    hookTitle: 'Kediniz Sizi Gerçekten Seviyor mu?',
    category: 'Kedi Davranışı & İnsan-Hayvan Bağı',
    audioUrl: CAT_LOVE_SIGNS_AUDIO_URL,
    audioFileName: 'Zuhal_Kedin_Seni_Seviyor_mu_Iste_5_Isareti.mp3',
    duration: CAT_LOVE_SIGNS_AUDIO_DURATION,
    slug: 'vet-not-kedin-seni-seviyor-mu-iste-5-isareti',
    contentType: 'normalBehavior',
    hookType: 'curiosity',
    loopable: true,
    cues: CAT_LOVE_SIGNS_PHRASE_CUES,
    sources: [
      {
        title: 'Humphrey et al. (2020), Scientific Reports — Cat-Human Slow Blink Communication',
        detail:
          'Kedilerin gözlerini yavaşça kapatıp açmasının ("kedi öpücüğü") insanlarla olumlu duygusal iletişim ve yakınlaşma davranışıyla ilişkisi.',
      },
      {
        title: 'Vitale, Behnke & Udell (2019), Current Biology — Attachment Bonds in Domestic Cats',
        detail:
          'Evcil kedilerin bakım verenleriyle güvenli sosyal bağ kurması, karşılama, takip etme ve fiziksel yakınlık sinyalleri.',
      },
      {
        title: 'AAFP / ISFM Feline Behavior & Clinical Warning Guidelines',
        detail:
          'Yüz ve baş koku bezleriyle işaretleme, dik kuyruk selamlaması, karın açma güveni; aniden gelişen saklanma veya dokunma hassasiyetinde veteriner değerlendirmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Ani davranış değişikliği veya temastan kaçınma durumunda veteriner hekiminize başvurun.',
  },
  catFeeding: {
    id: 'catFeeding',
    shortLabel: 'Video 15 · Mama Verme',
    title: 'Kedilere Mama Verirken Nelere Dikkat Etmeliyiz?',
    hookTitle: 'Mamayı Nasıl Verdiğiniz Önemli!',
    category: 'Kedi Beslenme & Günlük Bakım',
    audioUrl: CAT_FEEDING_AUDIO_URL,
    audioFileName: 'Zuhal_Kedilere_Mama_Verirken_Nelere_Dikkat_Etmeliyiz.mp3',
    duration: CAT_FEEDING_AUDIO_DURATION,
    slug: 'vet-not-kedilere-mama-verirken-nelere-dikkat-etmeliyiz',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_FEEDING_PHRASE_CUES,
    sources: [
      {
        title: 'AAFP / ISFM Consensus Guidelines: How to Feed a Cat',
        detail:
          'Kedilerde bıyık temasını azaltan geniş-sığ seramik/çelik kap kullanımı, mama ile su ve kum alanlarının birbirinden ayrılması ve günlük kap hijyeni.',
      },
      {
        title: 'WSAVA Global Nutrition Guidelines — Portion Control & Diet Transition',
        detail:
          'Yaş, vücut kondisyon skoru ve kısırlaştırma durumuna göre günlük enerji/gramaj hesaplaması ve yeni mamaya 7 günlük kademeli geçiş.',
      },
      {
        title: 'ASPCA / Merck Veterinary Manual — Feline Food Toxins & Anorexia Alert',
        detail:
          'Soğan, sarımsak, çikolata ve baharatlı insan gıdalarının toksisite riski; kedilerde 48 saati aşan iştahsızlığın hepatik lipidoz açısından acil değerlendirilmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Beslenme planı ve iştahsızlık durumunda veteriner hekiminize başvurun.',
  },
  catAdoption: {
    id: 'catAdoption',
    shortLabel: 'Video 14 · Kedi Sahiplenme',
    title: 'Kedi Sahiplenirken Dikkat Edilmesi Gerekenler',
    hookTitle: 'Kedi Sahiplenmeden Önce!',
    category: 'Kedi Bakımı & Hazırlık',
    audioUrl: CAT_ADOPTION_AUDIO_URL,
    audioFileName: 'Zuhal_Kedi_Sahiplenirken_Dikkat_Edilmesi_Gerekenler.mp3',
    duration: CAT_ADOPTION_AUDIO_DURATION,
    slug: 'vet-not-kedi-sahiplenirken-dikkat-edilmesi-gerekenler',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: CAT_ADOPTION_PHRASE_CUES,
    sources: [
      {
        title: 'AAFP / ISFM Feline Environmental Needs & New Cat Home Integration',
        detail:
          'Eve yeni gelen kedilerde güvenli alan, pencere güvenliği, kum kabı, taşıma çantası alışkanlığı ve evde başka hayvan varsa ayrı odada kademeli alıştırma protokolü.',
      },
      {
        title: 'ASPCA Toxic & Non-Toxic Plants for Cats (Lilies & Household Hazards)',
        detail:
          'Zambak (Lilium/Hemerocallis) başta olmak üzere toksik ev bitkilerinin ve ip, kurdele, saç tokası gibi doğrusal yabancı cisim risklerinin ortamdan kaldırılması.',
      },
      {
        title: 'WSAVA Vaccination & Parasite Control Guidelines for Cats',
        detail:
          'Sahiplenme sonrası ilk günlerde genel fiziksel muayene, iç-dış parazit uygulaması, aşılama takvimi ve uygun yaşta kısırlaştırma planlaması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Aşı, parazit ve beslenme planı için veteriner hekiminize başvurun.',
  },
  catPostMealVomit: {
    id: 'catPostMealVomit',
    shortLabel: 'Video 13 · Yemek Sonrası Kusma',
    title: 'Kediniz Mamasını Yedikten Hemen Sonra Neden Kusuyor Olabilir ve Ne Yapmalısınız',
    hookTitle: 'Yedikten Hemen Sonra Neden Çıkarıyor?',
    category: 'Kedi Beslenme & Sindirim Sağlığı',
    audioUrl: CAT_POST_MEAL_VOMIT_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Mamasini_Yedikten_Sonra_Neden_Kusuyor.mp3',
    duration: CAT_POST_MEAL_VOMIT_AUDIO_DURATION,
    slug: 'vet-not-kediniz-yemekten-hemen-sonra-neden-kusuyor',
    contentType: 'healthIssue',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_POST_MEAL_VOMIT_PHRASE_CUES,
    sources: [
      {
        title: 'Vomiting vs. Regurgitation in Cats — Cornell Feline Health Center',
        detail:
          'Yemekten dakikalar sonra karın kasılmadan sindirilmemiş bütün mamanın çıkarılmasının (regürjitasyon) hızlı yeme ile ilişkisi ve gerçek kusmadan klinik ayrımı.',
      },
      {
        title: 'Feline Feeding Behavior & Slow Feeders — AAFP / ISFM Guidelines',
        detail:
          'Günlük mamanın küçük öğünlere bölünmesi, yavaşlatıcı mama kapları, kademeli mama geçişi (7–10 gün) ve çoklu kedi evlerinde beslenme stresinin azaltılması.',
      },
      {
        title: 'Acute & Chronic Vomiting Red Flags — Merck Veterinary Manual',
        detail:
          'Tekrarlayan kusma, halsizlik, iştahsızlık, dehidrasyon veya kusmukta kan görülmesi durumunda acil veteriner hekim değerlendirmesi gerekliliği.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Kusma sıklaşırsa veya ek belirtiler varsa veteriner hekiminize başvurun.',
  },
  catLegRubbing: {
    id: 'catLegRubbing',
    shortLabel: 'Video 12 · Bacağa Sürtünme',
    title: 'Kediniz Neden Ayaklarınıza Sürtünüyor? (Sandığınızdan Farklı!)',
    hookTitle: 'Neden Ayaklarınıza Sürtünüyor?',
    category: 'Kedi Davranışları & İletişim',
    audioUrl: CAT_LEG_RUBBING_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Neden_Ayaklariniza_Surtunuyor.mp3',
    duration: CAT_LEG_RUBBING_AUDIO_DURATION,
    slug: 'vet-not-kediniz-neden-ayaklariniza-surtunuyor',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_LEG_RUBBING_PHRASE_CUES,
    sources: [
      {
        title: 'Feline Scent Marking & Allorubbing (Bunting) — Cornell Feline Health Center / AAFP',
        detail:
          'Kedilerin yanak, çene, alın ve kuyruk dibi koku bezleri aracılığıyla feromon bırakarak tanıdık ve güvenli grup kokusu oluşturması.',
      },
      {
        title: 'Sociality in Cats (Bradshaw, J., Journal of Veterinary Behavior)',
        detail:
          'Kedilerin eve dönen sahiplerinin bacaklarına sürtünerek dışarıdan gelen yabancı kokuları kendi tanıdık kokularıyla yenilemesi ve sosyal bağ kurması.',
      },
      {
        title: 'AAFP / ISFM Feline Behavior & Pain Assessment Guidelines',
        detail:
          'Temastan ani kaçınma veya dokunmaya hassasiyet gösterme durumunda ağrı ya da stres yönünden veteriner hekime danışılması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Ani davranış değişikliklerinde veteriner hekiminize danışın.',
  },
  catTabbyMyth: {
    id: 'catTabbyMyth',
    shortLabel: 'Video 11 · Tekir Gerçeği',
    title: 'Tekir Bir Kedi Cinsi mi? (Çoğu Kişi Yanılıyor!)',
    hookTitle: 'Tekir Ayrı Bir Irk mı?',
    category: 'Kedi Genetiği & Bilimsel Mitler',
    audioUrl: CAT_TABBY_MYTH_AUDIO_URL,
    audioFileName: 'Zuhal_Tekir_Bir_Kedi_Cinsi_mi.mp3',
    duration: CAT_TABBY_MYTH_AUDIO_DURATION,
    slug: 'vet-not-tekir-bir-kedi-cinsi-mi',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_TABBY_MYTH_PHRASE_CUES,
    sources: [
      {
        title: 'Feline Coat Color & Tabby Genetics — Cornell Feline Health Center / UC Davis VGL',
        detail:
          'Tekir (tabby) deseninin belirli bir kedi ırkı olmayıp farklı ırk ve melez kedilerde görülebilen genetik bir tüy deseni olması.',
      },
      {
        title: 'Cat Breeds vs. Coat Patterns (CFA / TICA)',
        detail:
          'British Shorthair, Maine Coon ve evcil melez kedilerde ortak tekir (M alın izi ve çizgili kürk) deseninin ortaya çıkması.',
      },
      {
        title: 'Rutin Yıllık Veteriner Muayenesi (AAFP / AAHA Preventive Care)',
        detail:
          'Irkı ve tüy deseni fark etmeksizin tüm kedilerde erken tanı için düzenli yıllık veteriner kontrolünün önemi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Yıllık sağlık kontrolleri için veteriner hekiminize danışın.',
  },
  catHeadPressing: {
    id: 'catHeadPressing',
    shortLabel: 'Video 10 · Baş Bastırma (Acil)',
    title: 'Kediniz Bunu Yapıyorsa Beklemeyin: Veterinere Gidin!',
    hookTitle: 'Başını Duvara Bastırıyor mu?',
    category: 'Kedi Sağlığı & Acil Belirtiler',
    audioUrl: CAT_HEAD_PRESSING_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Basini_Duvara_Bastiriyorsa.mp3',
    duration: CAT_HEAD_PRESSING_AUDIO_DURATION,
    slug: 'vet-not-kediniz-bunu-yapiyorsa-beklemeyin',
    contentType: 'emergency',
    hookType: 'clinicalWarning',
    loopable: false,
    cues: CAT_HEAD_PRESSING_PHRASE_CUES,
    sources: [
      {
        title: 'Head Pressing in Cats — Cornell University Feline Health Center',
        detail:
          'Başını duvara veya sert bir yüzeye dayayıp tepkisiz kalma (head pressing) davranışının ön beyin / prosensefalik sinir sistemi bozuklukları işareti olması.',
      },
      {
        title: 'Hepatic Encephalopathy & Toxicosis — Merck Veterinary Manual',
        detail:
          'Zehirlenmeler, karaciğer yetmezliğine bağlı hepatik ensefalopati, travma ve intrakraniyal hastalıkların head pressing etiyolojisi.',
      },
      {
        title: 'Acil Triyaj Değerlendirmesi — AAHA Veterinary Guidelines',
        detail:
          'Normal sevgi sürtünmesinden (bunting) ayırt edilmesi ve bu belirti görüldüğünde gecikmeden acil veteriner muayenesi yapılması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Acil belirtilerde vakit kaybetmeden veteriner hekime başvurun.',
  },
  catPurrMyth: {
    id: 'catPurrMyth',
    shortLabel: 'Video 9 · Mırlama Gerçeği',
    title: 'Kedi Mırlaması Her Zaman Mutluluk mu? Çoğu Kişi Yanılıyor',
    hookTitle: 'Mırlama Her Zaman Mutluluk mu?',
    category: 'Kedi Davranışları & Sağlığı',
    audioUrl: CAT_PURR_MYTH_AUDIO_URL,
    audioFileName: 'Zuhal_Kedi_Mirlamasi_Her_Zaman_Mutluluk_mu.mp3',
    duration: CAT_PURR_MYTH_AUDIO_DURATION,
    slug: 'vet-not-kedi-mirlamasi-her-zaman-mutluluk-mu',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_PURR_MYTH_PHRASE_CUES,
    sources: [
      {
        title: 'Feline Purring Biomechanics (25–150 Hz) — Fauna Communications / Von Muggenthaler',
        detail:
          'Kedi mırlama frekanslarının temel olarak 25–150 Hz aralığında ölçülmesi ve öz düzenleyici titreşim mekanizması.',
      },
      {
        title: 'Stres, Ağrı & Kendi Kendini Yatıştırma Mırlaması (AAFP / ISFM)',
        detail:
          'Kedilerin korku, stres, yaralanma veya ağrı dönemlerinde de sakinleşmek amacıyla mırlayabilmesi.',
      },
      {
        title: 'Gizlenen Ağrı & Klinik Muayene Belirtileri (Cornell Feline Health Center)',
        detail:
          'Hareketsizlik, saklanma, iştahsızlık veya halsizlik eşliğinde görülen mırlamanın altta yatan rahatsızlık açısından veteriner hekim değerlendirmesi gerektirmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Şüpheli belirtilerde veteriner hekiminize danışın.',
  },
  catBiteLick: {
    id: 'catBiteLick',
    shortLabel: 'Video 8 · Isırıp Yalama',
    title: 'Kediniz Sizi Isırıp Hemen Yalıyor mu? İşte Gerçek Nedeni',
    hookTitle: 'Isırıp Hemen Neden Yalar?',
    category: 'Kedi Davranışları & Beden Dili',
    audioUrl: CAT_BITE_LICK_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Sizi_Isirip_Hemen_Yaliyor_mu.mp3',
    duration: CAT_BITE_LICK_AUDIO_DURATION,
    slug: 'vet-not-kediniz-sizi-isirip-hemen-yaliyor-mu',
    contentType: 'normalBehavior',
    hookType: 'mythVsFact',
    loopable: true,
    cues: CAT_BITE_LICK_PHRASE_CUES,
    sources: [
      {
        title: 'Sosyal Bakım (Allogrooming) & Bağlanma Davranışı (AAFP / ISFM)',
        detail:
          'Kedilerin güvendikleri bireylere yönelik karşılıklı bakım, hafif dişleme ve yalama içeren sosyal yakınlık davranışı.',
      },
      {
        title: 'Dokunsal Aşırı Uyarılma (Petting-Induced Aggression)',
        detail:
          'Uzun süreli okşama sonrası dokunma eşiğinin dolmasıyla verilen hafif uyarı ısırığı ve ardından gelen yatıştırıcı yalama tepkisi.',
      },
      {
        title: 'Feline Beden Dili & Ağrı Değerlendirmesi (AAFP Feline Behavior Guidelines)',
        detail:
          'Kulakların geriye yatması ve sert kuyruk sallama sinyallerinin tanınması; ani veya sertleşen ısırmalarda ağrı yönünden klinik muayene gerekliliği.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Isırma sertleşir veya sıklaşırsa veteriner hekiminize danışın.',
  },
  catZoomies: {
    id: 'catZoomies',
    shortLabel: 'Video 6 · Gece 03:00 Koşusu',
    title: "Kediniz Gece 03:00'te Neden Koşuyor?",
    hookTitle: 'Saat Gece 3 · Neden Koşuyor?',
    category: 'Kedi Davranışları & Rutin',
    audioUrl: CAT_ZOOMIES_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Gece_3te_Neden_Kosuyor.mp3',
    duration: CAT_ZOOMIES_AUDIO_DURATION,
    slug: 'vet-not-kediniz-gece-3te-neden-kosuyor',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: CAT_ZOOMIES_PHRASE_CUES,
    sources: [
      {
        title: 'Krepüsküler Aktivite & Sirkadiyen Ritim (AAFP / ISFM)',
        detail:
          'Evcil kedilerin doğal av ritmi nedeniyle şafak ve alacakaranlık saatlerinde artan aktivite düzeyi.',
      },
      {
        title: 'FRAP (Frenetic Random Activity Periods / Zoomies)',
        detail:
          'Gün boyu dinlenme sonrası biriken enerjinin kısa ve yoğun koşu patlamalarıyla boşaltılması.',
      },
      {
        title: 'Avla–Ye–Uyu Akşam Rutini (AAFP Environmental Needs)',
        detail:
          'Yatmadan önce kısa interaktif oyun ve ardından küçük bir öğünle gece aktivitesinin dengelenmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Ani davranış değişimlerinde veteriner hekiminize danışın.',
  },
  dogPoopWatch: {
    id: 'dogPoopWatch',
    shortLabel: 'Video 5 · Tuvalet Bakışı',
    title: 'Köpeğiniz Tuvaletini Yaparken Neden Size Bakıyor?',
    hookTitle: 'Neden Gözünü Ayırmıyor?',
    category: 'Köpek Davranışları & Güven',
    audioUrl: DOG_POOP_WATCH_AUDIO_URL,
    audioFileName: 'Zuhal_Kopeginiz_Tuvaletini_Yaparken_Neden_Size_Bakiyor.mp3',
    duration: DOG_POOP_WATCH_AUDIO_DURATION,
    slug: 'vet-not-kopeginiz-tuvaletini-yaparken-neden-size-bakiyor',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: DOG_POOP_WATCH_PHRASE_CUES,
    sources: [
      {
        title: 'Köpeklerde Sosyal Referans (Social Referencing — Merola et al.)',
        detail:
          'Köpeklerin belirsiz veya hassas anlarda sahiplerinin yüz ifadesi ve beden dilini okuyarak güvenlik değerlendirmesi yapması.',
      },
      {
        title: 'Evrimsel Savunmasızlık & Sürü Koruma Davranışı (AVSAB / Canine Ethology)',
        detail:
          'Defekasyon pozisyonunda hareket kabiliyetinin azalmasına bağlı olarak çevresel risk takibi ve güvendikleri bireyle görsel temas.',
      },
      {
        title: 'Pozitif Pekiştirme ile Tuvalet Eğitimi & Onay Beklentisi',
        detail:
          'Yavruluk döneminde verilen övgü ve ödüllerin yetişkinlikte de sahiplerine yönelen onay bakışı olarak pekişmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Aşırı ıkınma, ağrı veya dışkıda kan durumunda veteriner hekiminize başvurun.',
  },
  catNightWatch: {
    id: 'catNightWatch',
    shortLabel: 'Video 4 · Gece İzleme',
    title: 'Kediniz Gece Sizi İzliyorsa Bunun Bir Sebebi Var!',
    hookTitle: 'Gece Sizi Neden İzler?',
    category: 'Kedi Davranışları & Biyoloji',
    audioUrl: CAT_NIGHT_WATCH_AUDIO_URL,
    audioFileName: 'Zuhal_Kediniz_Gece_Sizi_Izliyorsa.mp3',
    duration: CAT_NIGHT_WATCH_AUDIO_DURATION,
    slug: 'vet-not-kediniz-gece-sizi-izliyorsa',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: CAT_NIGHT_WATCH_PHRASE_CUES,
    sources: [
      {
        title: 'Kedi Krepüsküler Aktivite & Sirkadiyen Ritim (AAFP / ISFM)',
        detail:
          'Evcil kedilerin şafak ve alacakaranlıkta artan doğal aktivite eğilimi ve uyku-uyanıklık döngüleri.',
      },
      {
        title: 'Feline Oküler Anatomi & Tapetum Lucidum',
        detail:
          'Yüksek çubuk hücre yoğunluğu, genişleyen göz bebeği ve tapetum lucidum sayesinde loş ışıkta yüksek görsel hassasiyet.',
      },
      {
        title: 'Yaşlı Kedilerde Gece Vokalizasyonu & Bilişsel Değişim (AAFP Senior Care)',
        detail:
          'Ani başlayan gece aşırı miyavlaması ve huzursuzluğun bilişsel işlev bozukluğu, hipertansiyon veya hipertiroidi açısından değerlendirilmesi.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez. Ani davranış değişimlerinde veteriner hekiminize danışın.',
  },
  dogDisease: {
    id: 'dogDisease',
    shortLabel: 'Video 3 · Köpekler & Hastalıklar',
    title: 'Köpekler Hastalıkları Hissedebilir mi?',
    hookTitle: 'Hasta Olduğunuzda Yanınızdan Ayrılmıyor mu?',
    category: 'Duyular & Köpek Davranışları',
    audioUrl: DOG_DISEASE_AUDIO_URL,
    audioFileName: 'Zuhal_Kopekler_Hastaliklari_Hissedebilir_mi.mp3',
    duration: DOG_DISEASE_AUDIO_DURATION,
    slug: 'vet-not-kopekler-hastaliklari-hissedebilir-mi',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: DOG_DISEASE_PHRASE_CUES,
    sources: [
      {
        title: 'Köpek Koku Reseptörü & Olfaktör Anatomi (DOĞRULAMA BEKLİYOR)',
        detail:
          'Köpeklerde ~300 milyona kadar koku alıcısı bulunabildiğine dair karşılaştırmalı literatür — birincil DOI doğrulaması önerilir.',
      },
      {
        title: 'Uçucu Organik Bileşikler (VOC) & Metabolik Koku Değişimleri (DOĞRULAMA BEKLİYOR)',
        detail:
          'Nefes, ter ve idrardaki VOC profillerinin fizyolojik/hastalık süreçleriyle değişebilmesini inceleyen kontrollü çalışmalar.',
      },
      {
        title: 'Diyabet Uyarı Köpekleri & Tıbbi Koku Tespit Araştırmaları (DOĞRULAMA BEKLİYOR)',
        detail:
          'Eğitimli köpeklerin düşük kan şekeri ve bazı hastalık kokularını kontrollü koşullarda ayırt etme çalışmaları; bağımsız tanı testi değildir.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; köpekler tıbbi tanı testi değildir. Sağlık şüphesinde doktora, evcil hayvanınızdaki ani değişimlerde veteriner hekiminize başvurun.',
  },
  bathroom: {
    id: 'bathroom',
    shortLabel: 'Video 2 · Tuvalet Takibi',
    title: 'Kediler Neden Tuvalete Peşimizden Gelir?',
    hookTitle: 'Tuvalete Peşinden Neden Gelir?',
    category: 'Kedi Davranışı & Sağlığı',
    audioUrl: BATHROOM_AUDIO_URL,
    audioFileName: 'Zuhal_Tuvalet_Takibi.mp3',
    duration: BATHROOM_AUDIO_DURATION,
    slug: 'vet-not-tuvalete-pesinden-neden-gelir',
    contentType: 'normalBehavior',
    hookType: 'relatableSituation',
    loopable: true,
    cues: BATHROOM_PHRASE_CUES,
    sources: [
      {
        title: 'Vitale, Behnke & Udell (2019), Current Biology',
        detail:
          'Evcil kedilerin bakım verenleriyle güvenli sosyal bağ kurduğunu ve yakınlık davranışları sergilediğini gösteren bağlanma çalışması.',
      },
      {
        title: 'Cornell University Feline Health Center',
        detail:
          'Kedilerde bölgesel keşif, kapalı kapı merakı, rutin beklentisi ve çevresel zenginleştirme davranış rehberi.',
      },
      {
        title: 'AAFP / ISFM Feline Environmental Needs Guidelines',
        detail:
          'Kedilerin yaşam alanını güvenli çekirdek bölge olarak algılaması ve ani davranış/bağlanma değişimlerinin stres veya ağrı açısından değerlendirilmesi.',
      },
      {
        title: 'International Cat Care',
        detail:
          'Ani aşırı yapışkanlık, huzursuzluk ve sürekli ses çıkarmanın klinik muayene gerektirebilecek uyarı işaretleri olarak ele alınması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; ani davranış değişiklikleri, stres veya sağlık sorunları için veteriner hekiminize danışın.',
  },
  urinary: {
    id: 'urinary',
    shortLabel: 'Video 1 · Kumda Sessiz Tehlike',
    title: 'Kumda Sessiz Tehlike',
    hookTitle: 'Kumda Ikınma – İdrar Yok?',
    category: 'Kedi Sağlığı & Acil Belirtiler',
    audioUrl: DEFAULT_AUDIO_URL,
    audioFileName: 'Zuhal_Kumda_Sessiz_Tehlike.mp3',
    duration: DEFAULT_AUDIO_DURATION,
    slug: 'vet-not-kumda-sessiz-tehlike',
    contentType: 'emergency',
    hookType: 'clinicalWarning',
    loopable: false,
    cues: DEFAULT_PHRASE_CUES,
    sources: [
      {
        title: 'Merck Veterinary Manual',
        detail:
          'Urethral Obstruction in Small Animals & FLUTD — tam idrar yolu tıkanıklığının 24–48 saat içinde üremi ve elektrolit dengesizliğiyle hayati tehlike oluşturduğu klinik bilgisi.',
      },
      {
        title: 'AAHA (American Animal Hospital Association)',
        detail:
          'Acil triyaj rehberleri — kedilerde idrar yapamama ve sonuçsuz ıkınmanın acil klinik değerlendirmesi gerektirmesi.',
      },
      {
        title: 'Cornell University Feline Health Center',
        detail:
          'Kum kabına sık girip çıkma, ağrılı ıkınma, ses çıkarma ve genital bölgeyi yoğun yalama belirtilerinin ayırıcı değerlendirmesi.',
      },
      {
        title: 'Feline Grimace Scale (Université de Montréal) / AAFP',
        detail:
          'Ağrılı kedilerde kulak rotasyonu, göz kısılması ve saklanma davranışlarının tanınması.',
      },
    ],
    disclaimer:
      'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize başvurun. Acil durumlarda vakit kaybetmeden veteriner kliniğine gidin.',
  },
};

export const DEFAULT_PROJECT_ID: VideoProjectId = 'catLilyToxic';

const YOUTUBE_META_BY_PROJECT: Record<VideoProjectId, YouTubePublishMetadata> = {
  catLilyToxic: {
    title: 'Zambak Kediler İçin Neden Tehlikeli? Evdeyse Dikkat!',
    hook: 'Zambak kediler için çok tehlikelidir — yaprağı, poleni ve vazo suyu bile böbreklere zarar verebilir!',
    description:
      'Zambak yaprağı, poleni ve vazo suyu kedilerde böbrek hasarına yol açabilir. Tüyüne bulaşan poleni yalaması bile yeterlidir.\n\n⚠️ Kusma, halsizlik veya iştahsızlık varsa hemen acil veterinere gidin.\n✅ Evde zambak bulundurmayın; kedi dostu bitkileri tercih edin.\n\n📺 Yeni bölüm yarın yayında!\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Evinizde çiçek yetiştiriyor musunuz, yoksa kediniz için uzak mı duruyorsunuz? 1. Çiçek var / 2. Uzak duruyorum',
    hashtags: ['#VetNot', '#Zambak', '#KediSağlığı', '#ZehirliBitkiler', '#VeterinerBilgi', '#Shorts'],
  },
  catDailyTuna: {
    title: 'Kediye Her Gün Ton Balığı Vermek Doğru mu? İşte Gerçek!',
    hook: 'Kediye her gün ton balığı vermeyin — konserve balık tam besin ihtiyacını karşılamaz!',
    description:
      'Konserve ton balığı kedinizin tüm besin ihtiyacını karşılamaz. Sık verilirse besin eksikliklerine ve cıva birikimine yol açabilir. Ton balığını yalnızca ara sıra ödül olarak verin; ana besini dengeli kedi maması olsun.\n\n⚠️ Halsizlik, kusma veya iştahsızlık varsa hiç beklemeden veteriner hekime gidin.\n\n📺 Serinin devamı yarın yayında!\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Kediniz ton balığına hemen koşuyor mu, yoksa hiç ilgilenmiyor mu? 1. Hemen koşuyor / 2. İlgilenmiyor',
    hashtags: ['#VetNot', '#KediBeslenmesi', '#TonBalığı', '#KediSağlığı', '#VeterinerBilgi', '#Shorts'],
  },
  catOnionGarlic: {
    title: 'Kedinize Soğan ve Sarımsak Neden Verilmez? Sebebi Ciddi!',
    hook: 'Kedinize soğan ve sarımsak vermeyin — çiğ, pişmiş ya da toz olması fark etmez!',
    description:
      'Kedilere soğan ve sarımsak çiğ, pişmiş ya da toz halinde kesinlikle verilmemelidir. Bu gıdalar kedilerin kırmızı kan hücrelerine zarar verip kansızlığa yol açabilir.\n\n⚠️ Kediniz yediyse beklemeyin: halsizlik, solgun diş eti veya koyu renkli idrar varsa hemen veteriner hekime gidin.\n✅ Sofranızdaki yemekleri paylaşmayın; kediye yalnızca kendi mamasını verin.\n\n📺 Zehirli Gıdalar Serisi #1 — 2. bölüm yarın yayında!\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Kediniz mutfakta yemeğinize hiç uzandı mı? 1. Evet, yakaladım / 2. Hayır, hiç uzanmadı',
    hashtags: ['#VetNot', '#KediBeslenmesi', '#ZehirliGıdalar', '#KediSağlığı', '#VeterinerBilgi', '#Shorts'],
  },
  catEyeWatering: {
    title: 'Kedinizin Gözü Sulanıyorsa Sakın Bunu Yapmayın! 😿 (İnsan Damlası Tehlikesi)',
    hook: 'Kedinizin gözü sulanıyorsa sakın evde duran insan göz damlalarını ve çayı kullanmayın!',
    description:
      'Kedilerde göz sulanması basit bir toz veya tüy kaçmasından kaynaklanabileceği gibi enfeksiyon, alerji, kornea çiziği ya da gözyaşı kanalı tıkanıklığının işareti olabilir. İnsanlar için üretilen damlalar kedinizin göz dokusuna zarar verip sorunu hızla kötüleştirebilir.\n\n✅ Göz çevresini çayla silmek yerine yalnızca ılık su veya steril serumla ıslatılmış temiz bir gazlı bezle nazikçe temizleyin.\n⚠️ Kızarıklık, şişlik, sarı-yeşil akıntı veya göz kısma varsa hiç beklemeden veteriner hekime başvurun.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Peki sizin kedinizde hiç göz sulanması oldu mu? 1. Evet, oldu / 2. Hayır, olmadı — deneyimlerinizi yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#KediGözSağlığı', '#KediBakımı', '#VeterinerBilgi', '#KediSağlığı', '#Shorts'],
  },
  catFallSurvival: {
    title: 'Kediler Yüksekten Düşünce Neden Daha Az Yaralanır! (Ve Gizli Tehlike)',
    hook: 'Bunun sırrı kedi fiziğinde saklı — ama tamamen güvende değiller!',
    description:
      'Kedilerin iç kulaklarındaki denge sistemi ve esnek omurgaları havada hızla dönüp dört ayak üzerine inmelerini sağlar. Düşerken bacaklarını yana açıp vücutlarını gevşeterek hava direncini artırır, güçlü bacakları ve yumuşak pati yastıklarıyla darbeyi emerler.\n\n⚠️ Ama yine de tamamen güvende değillerdir: yüksekten düşmek kırıklara ve iç kanamaya yol açabilir. Pencerelerinize mutlaka kedi güvenlik filesi takın; kediniz düşerse hiç beklemeden veteriner hekime gidin.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Sizin pencerelerinizde kedi fileleri var mı? 1. Evet, file var / 2. Henüz yok — yorumlarda yazın!',
    hashtags: ['#VetNot', '#KediFiziği', '#KediGüvenliği', '#KediFilesi', '#VeterinerBilgi', '#Shorts'],
  },
  catNailTrim: {
    title: 'Kedinizin Tırnağını Böyle Kesmeyin! Doğru Yöntem 20 Saniyede',
    hook: 'Normal makasla asla kesmeyin! Tırnağı çatlatabilir — doğru yöntemi 20 saniyede izleyin.',
    description:
      'Kedinizin tırnağını normal makasla kesmek tırnak tabakasını ezip çatlatabilir. Özel kedi tırnak makası alın, pati yastığına hafifçe bastırıp tırnağı çıkarın, içerideki pembe damara dikkat edin ve sadece uçtaki beyaz kısmı kesin.\n\n⚠️ Pembe damarı keserseniz canı yanar ve kanar. Kanama durmazsa vakit kaybetmeden veteriner hekime gidin.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Siz nasıl kesiyorsunuz? 1. Evde kesiyorum / 2. Veterinerde — yorumlarda yazın!',
    hashtags: ['#VetNot', '#KediTırnakKesimi', '#KediBakımı', '#KediSağlığı', '#VeterinerBilgi', '#Shorts'],
  },
  dogHeadTilt: {
    title: 'Köpeğiniz Size Bakarken Neden Başını Yana Eğer? (3 Bilimsel Sebep)',
    hook: 'Sizinle konuşurken o tatlı baş yana yatıyorsa bunun arkasında 3 şaşırtıcı neden var!',
    description:
      'Köpeğiniz size bakarken başını yana eğdiğinde bunu sadece sevimli görünmek için yapmaz! Bu hareketin arkasında üç temel neden vardır: Sesinizin nereden geldiğini ve tonunuzu daha net duymak, yüzünüzü ve mimiklerinizi daha rahat görebilmek için bakış açısını değiştirmek, ayrıca "mama" veya "gezme" gibi tanıdığı kelimeleri duyduğunda dikkat kesilmek.\n\n⚠️ Ancak köpeğinizin başı sürekli eğik kalıyorsa, kulak kaşıntısı veya denge kaybı varsa mutlaka veteriner hekime danışın.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Sizin köpeğiniz en çok hangi kelimeyi duyunca başını yana eğiyor? Mama mı, gezme mi, oyun mu? Yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#KöpekDavranışları', '#KöpekEğitimi', '#KöpekSağlığı', '#EvcilHayvan', '#Shorts'],
  },
  catLoveSigns: {
    title: 'Kediniz Sizi Gerçekten Seviyor mu? İşte 5 Bilimsel İşareti!',
    hook: 'Gözlerini yavaşça kapatıp açıyorsa bu sandığınızdan çok daha büyük bir anlam taşıyor!',
    description:
      'Kediler sevgilerini köpekler kadar gürültülü göstermeyebilir ama beden dilleri çok şey anlatır. Size bakarken gözlerini yavaşça kapatıp açması ("kedi öpücüğü"), alnını ve yanağını sürterek kokusunu paylaşması, kuyruğunu dik tutarak gelmesi ve patileriyle yoğurması, yanınızda uyuyup karnını göstermesi, eve döndüğünüzde sizi karşılayıp takip etmesi güçlü bir güven bağının işaretidir.\n\n⚠️ Her kedi sevgisini farklı gösterir; ancak aniden saklanma veya temastan kaçınma başlarsa ağrı ya da stres ihtimaline karşı veteriner hekime danışın.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment:
      'Sizin kediniz bu 5 işaretten en çok hangisini yapıyor? 1-Yavaş göz kırpma, 2-Sürtünme, 3-Yoğurma, 4-Karın açma, 5-Karşılama — yorumlarda yazın!',
    hashtags: ['#VetNot', '#KediDavranışları', '#KediSevgisi', '#Kediİletişimi', '#KediSağlığı', '#Shorts'],
  },
  catFeeding: {
    title: 'Kedilere Mama Verirken Yapılan 5 Büyük Hata! (Böyle Vermeyin)',
    hook: 'Kedinizin sağlığı sadece mama markasına değil, mamayı nasıl verdiğinize de bağlı!',
    description:
      'Kedilere doğru mamayı seçmek kadar doğru şekilde sunmak da önemlidir. Yaşa ve kısırlaştırma durumuna göre ölçülü porsiyon vermek, bıyık stresini önleyen geniş ve sığ seramik/çelik kap kullanmak, mamayı kum kabından uzağa koymak, kabı her gün yıkamak ve suyu ayrı bir köşede taze tutmak sindirim ve idrar sağlığını destekler. Mama geçişini 7 güne yayın; soğan, sarımsak, çikolata ve baharatlı ev yemeklerinden kesinlikle kaçının.\n\n⚠️ İştahsızlık 2 günden uzun sürerse vakit kaybetmeden veteriner hekime başvurun.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment: 'Sizin kediniz en çok kuru mamayı mı seviyor, yoksa yaş mamayı mı? Yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#KediBeslenmesi', '#KediMaması', '#KediBakımı', '#KediSağlığı', '#Shorts'],
  },
  catAdoption: {
    title: 'Kedi Sahiplenmeden Önce Mutlaka Bilmeniz Gereken 6 Şey!',
    hook: 'Bir kedi sahiplenmek sadece mama koymak değil; en az 15 yıllık bir yolculuktur!',
    description:
      'Kedi sahiplenmeden önce evinizi ve kendinizi doğru hazırlamanız hem sizin hem de yeni dostunuzun sağlığı için çok önemlidir. Pencere güvenlik filesi, kum kabı, taşıma çantası, zehirli ev bitkilerinin kaldırılması ve ilk günlerde yapılacak veteriner kontrolü sağlıklı bir başlangıcın temelidir. Evde başka bir evcil hayvan varsa tanıştırmayı ayrı odada ve kademeli şekilde yapın.\n\n🩺 Sağlıklı bir ömür için düzenli parazit uygulamalarını, aşı takvimini ve kısırlaştırmayı aksatmayın.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize başvurun.',
    pinnedComment: 'Sizin kedinizle ilk gününüz nasıldı? En çok neye dikkat ettiniz, yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#KediSahiplenme', '#KediBakımı', '#KediSağlığı', '#SatınAlmaSahiplen', '#Shorts'],
  },
  catPostMealVomit: {
    title: 'Kediniz Yedikten Hemen Sonra Neden Kusuyor? (Ne Yapmalısınız?)',
    hook: 'Yedikten hemen sonra çıkarıyorsa sebebi her zaman mide hastalığı değil!',
    description:
      'Kediniz mamasını yedikten dakikalar sonra sindirilmemiş şekilde geri çıkarıyorsa bunun en yaygın nedeni çiğnemeden çok hızlı yutma (regürjitasyon) olabilir. Tüy yumakları, ani mama değişimi ve gıda hassasiyeti de mideyi yorabilir. Günlük mamayı küçük porsiyonlara bölmek, yavaşlatıcı mama kabı kullanmak ve mamayı kademeli değiştirmek yardımcı olur.\n\n⚠️ Kusma sıklaşıyor, halsizlik, iştahsızlık veya kan görülüyorsa vakit kaybetmeden veteriner hekime başvurun.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment: 'Sizin kediniz mamasını hızlı mı yiyor, yoksa yavaş yavaş mı? Yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#KediSağlığı', '#KediKusması', '#KediBakımı', '#VeterinerBilgi', '#Shorts'],
  },
  catLegRubbing: {
    title: 'Kediniz Neden Ayaklarınıza Sürtünüyor? (Sandığınızdan Farklı!)',
    hook: 'Sadece mama mı istiyor sanıyorsunuz? Gerçek nedeni çok daha şaşırtıcı!',
    description:
      'Kedilerin yanaklarında, çenesinde ve kuyruk dibinde özel koku bezleri bulunur. Bacaklarınıza sürtünerek kendi kokusunu bırakır ve sizi güvenli, tanıdık ve ailesinin bir parçası olarak işaretler. Eve döndüğünüzde dışarıdan gelen yabancı kokuları kendi kokusuyla yenilemesi de bundandır.\n\n⚠️ Kediniz temastan aniden kaçınıyor veya dokunulmasına tepki veriyorsa veteriner hekiminize danışın.\nNot: Genel bilgilendirme amaçlıdır; tanı ve tedavi yerine geçmez.',
    pinnedComment: 'Sizin kediniz en çok ne zaman ayaklarınıza sürtünüyor? Eve dönünce mi, mama saatinde mi?',
    hashtags: ['#VetNot', '#KediDavranışları', '#KediBakımı', '#Kediİletişimi', '#VeterinerBilgi', '#Shorts'],
  },
  catTabbyMyth: {
    title: 'Tekir Bir Kedi Cinsi mi? (Çoğu Kişi Yanılıyor!)',
    hook: 'Alnındaki M harfinin sırrı ne? Tekir aslında bir ırk değil!',
    description:
      'Çoğu kişi tekiri ayrı bir kedi ırkı sanır; oysa tekir bir kedi cinsi değil, doğal bir tüy desenidir. Alnındaki M harfine benzeyen çizgiler en belirgin işaretidir ve sokak kedilerinden British Shorthair ile Maine Coon gibi cins kedilere kadar pek çok kedide görülebilir.\n\n🩺 Irkı ve deseni ne olursa olsun yıllık veteriner kontrollerini aksatmayın.',
    pinnedComment: 'Sizin kediniz hangi desende? Klasik tekir mi, yoksa sarman mı?',
    hashtags: ['#VetNot', '#TekirKedi', '#KediGenetiği', '#KediBilgileri', '#VeterinerBilgi', '#Shorts'],
  },
  catHeadPressing: {
    title: 'Kediniz Bunu Yapıyorsa Beklemeyin: Veterinere Gidin!',
    hook: 'Kediniz başını duvara bastırıp tepkisiz kalıyorsa bu masum bir hareket değil!',
    description:
      'Normal sevgi sürtünmesinden farklı olarak kedinin başını duvara veya sert bir yüzeye dayayıp tepkisiz kalması (head pressing), sinir sistemiyle ilgili ciddi bir sorunun işareti olabilir. Zehirlenmeler, karaciğer veya beyin kaynaklı rahatsızlıklar buna yol açabilir.\n\n🚨 Bu belirtiyi görürseniz hiç vakit kaybetmeden acil veteriner hekime başvurun.',
    pinnedComment: 'Bu önemli belirtiyi diğer kedi sahiplerinin de görmesi için videoyu kaydedip paylaşabilirsiniz.',
    hashtags: ['#VetNot', '#AcilVeteriner', '#KediSağlığı', '#HeadPressing', '#VeterinerBilgi', '#Shorts'],
  },
  catPurrMyth: {
    title: 'Kedi Mırlaması Her Zaman Mutluluk mu? (Çoğu Kişi Yanılıyor!)',
    hook: 'Kediniz mırladığında her zaman mutlu mu sanıyorsunuz?',
    description:
      'Kediler sevildiklerinde keyifle mırlar; ancak 25–150 Hz aralığındaki mırlama yalnızca mutluluk işareti değildir. Korku, stres, ağrı veya hastalık durumlarında da kendi kendilerini sakinleştirmek için mırlayabilirler.\n\n⚠️ Hareketsiz kalıp saklanarak mırlama görüyorsanız veteriner hekiminize danışın.',
    pinnedComment: 'Kediniz en çok hangi anlarda mırlamaya başlıyor?',
    hashtags: ['#VetNot', '#KediMırlaması', '#KediDavranışları', '#KediSağlığı', '#VeterinerBilgi', '#Shorts'],
  },
  catBiteLick: {
    title: 'Kediniz Sizi Isırıp Hemen Yalıyor mu? (Gerçek Nedeni)',
    hook: 'Tam severken neden bir anda ısırıp hemen ardından yalar?',
    description:
      'Bu davranış her zaman özür dilemek anlamına gelmez. Kediler bazen sosyal bakım (allogrooming) içgüdüsüyle, bazen de uzun süren okşama sonrası dokunma eşikleri dolduğunda hafif bir uyarı ısırığı verip ardından yalama tepkisi gösterebilir.\n\n⚠️ Isırma sertleşiyor veya sıklaşıyorsa ağrı/stres yönünden veteriner hekime danışın.',
    pinnedComment: 'Sizin kediniz de sevdikten sonra hafifçe ısırıp yalıyor mu?',
    hashtags: ['#VetNot', '#KediBedenDili', '#KediDavranışları', '#KediBakımı', '#VeterinerBilgi', '#Shorts'],
  },
  catZoomies: {
    title: "Kediniz Gece 03:00'te Neden Koşuyor?",
    hook: 'Tam uykuya dalmışken evin içinde fırtına kopmasının biyolojik nedeni!',
    description:
      'Kediler gün doğumu ve alacakaranlıkta aktifleşen krepüsküler canlılardır. Gün boyu biriken enerji gece kısa koşu patlamalarıyla (zoomies) boşalır. Yatmadan önce kısa bir oyun ve ardından küçük bir öğünle akşam rutinini dengeleyebilirsiniz.',
    pinnedComment: 'Sizin kediniz gece kaçta koşu maratonuna başlıyor?',
    hashtags: ['#VetNot', '#KediZoomies', '#KediDavranışları', '#KediRutini', '#VeterinerBilgi', '#Shorts'],
  },
  dogPoopWatch: {
    title: 'Köpeğiniz Tuvaletini Yaparken Neden Size Bakıyor?',
    hook: 'En savunmasız anında gözünü sizden ayırmamasının şaşırtıcı nedeni!',
    description:
      'Köpekler tuvalet sırasında kendilerini savunmasız hissederler. Size bakarak hem çevrede risk olup olmadığını kontrol eder (sosyal referans) hem de yavruluktan gelen onay beklentisini sürdürürler. Bu davranış size duyduğu güvenin işaretidir.',
    pinnedComment: 'Sizin köpeğiniz de tuvaletini yaparken göz teması kuruyor mu?',
    hashtags: ['#VetNot', '#KöpekDavranışları', '#KöpekBakımı', '#KöpekPsikolojisi', '#VeterinerBilgi', '#Shorts'],
  },
  catNightWatch: {
    title: 'Kediniz Gece Sizi İzliyorsa Bunun Bir Sebebi Var!',
    hook: 'Gece karanlığında gözlerini dikip sizi izlemesinin arkasındaki içgüdü!',
    description:
      'Kediler loş ışıkta çok iyi görür ve alacakaranlıkta aktifleşen biyolojik ritimleri nedeniyle gece hareketlenip sizi gözlemleyebilir. Çoğu zaman merak, rutin beklentisi veya güvenli bağ kurma davranışıdır.\n\n⚠️ Yaşlı kedilerde ani gece huzursuzluğu ve aşırı miyavlama başlarsa veteriner hekiminize danışın.',
    pinnedComment: 'Geceleri kedinizi sizi izlerken yakaladığınız oluyor mu?',
    hashtags: ['#VetNot', '#KediDavranışları', '#Geceİzleme', '#KediGözleri', '#VeterinerBilgi', '#Shorts'],
  },
  dogDisease: {
    title: 'Köpekler Hastalıkları Hissedebilir mi? (Bilimsel Gerçek)',
    hook: 'Hasta olduğunuzda yanınızdan ayrılmaması altıncı his değil!',
    description:
      'Köpek burnunda yüz milyonlarca koku alıcısı bulunur; nefes ve terdeki uçucu koku değişimlerini ve ses tonunuzdaki/duruşunuzdaki farkları algılayabilirler. Eğitimli uyarı köpekleri üzerine araştırmalar sürse de köpekler tıbbi tanı testi değildir; sağlık şüphesinde mutlaka doktora başvurun.',
    pinnedComment: 'Kendinizi iyi hissetmediğinizde köpeğinizin davranışı nasıl değişiyor?',
    hashtags: ['#VetNot', '#KöpekDuyuları', '#KöpekDavranışları', '#BilimselBilgi', '#VeterinerBilgi', '#Shorts'],
  },
  bathroom: {
    title: 'Kediler Neden Tuvalete Peşimizden Gelir?',
    hook: 'Kapıyı kapattığınız an neden miyavlayıp içeri girmek istiyor?',
    description:
      'Kedinizin banyoya peşinizden gelmesi bölgesini kontrol etme, kapalı kapı merakı ve sizinle kurduğu güvenli sosyal bağın doğal bir sonucudur. Ancak ani aşırı yapışkanlık, huzursuzluk veya sık miyavlama başlarsa veteriner hekiminize danışın.',
    pinnedComment: 'Kediniz banyo kapısını kapatınca pati atıyor mu?',
    hashtags: ['#VetNot', '#KediDavranışı', '#TuvaletTakibi', '#KediBakımı', '#VeterinerBilgi', '#Shorts'],
  },
  urinary: {
    title: 'Kumda Sessiz Tehlike: Kediniz Ikınıyor Ama İdrar Yapamıyorsa Dikkat!',
    hook: 'Kum kabında idrar yoksa kabızlık sanıp beklemeyin — acil durum olabilir!',
    description:
      'Özellikle erkek kedilerde idrar kanalının tıkanması 24–48 saat içinde hayati risk oluşturabilir. Kumda ıslak topak olmaması, ıkınırken ses çıkarma ve saklanma uyarı işaretidir. Evde ilaç vermeyin, karna bastırmayın; vakit kaybetmeden veteriner kliniğine gidin.',
    pinnedComment: 'Bu hayati belirtiyi her kedi sahibinin bilmesi için videoyu kaydedip paylaşabilirsiniz.',
    hashtags: ['#VetNot', '#AcilVeteriner', '#KediSağlığı', '#İdrarYoluTıkanıklığı', '#VeterinerBilgi', '#Shorts'],
  },
};

export function getProjectYoutubeMeta(project: VideoProjectSpec): YouTubePublishMetadata {
  if (project.youtube) return project.youtube;
  const preset = YOUTUBE_META_BY_PROJECT[project.id];
  if (preset) return preset;
  return {
    title: project.title,
    hook: project.hookTitle,
    description: `${project.cues.map((c) => c.text).join(' ')}\n\n${project.disclaimer}`,
    pinnedComment: project.cues[project.cues.length - 1]?.text ?? 'Görüşlerinizi yorumlarda paylaşın!',
    hashtags: ['#VetNot', '#VeterinerBilgi', '#EvcilHayvanSağlığı', '#Shorts'],
  };
}

export function cloneProjectCues(projectId: VideoProjectId, duration?: number): PhraseCue[] {
  const proj = VIDEO_PROJECTS[projectId];
  const targetDur = duration ?? proj.duration;
  return proj.cues.map((c, idx, arr) => ({
    ...c,
    end: idx === arr.length - 1 ? targetDur : c.end,
  }));
}

export function cloneDefaultCues(duration = DEFAULT_AUDIO_DURATION): PhraseCue[] {
  return cloneProjectCues('urinary', duration);
}

/**
 * Computes 10 ms RMS windows, noise floor, adaptive speech threshold,
 * and active speech intervals (merging gaps shorter than 120 ms).
 */
export function analyzeAudioBuffer(buffer: AudioBuffer): AudioAnalysisResult {
  const sampleRate = buffer.sampleRate;
  const duration = buffer.duration;
  const channelData = buffer.getChannelData(0);
  const windowSamples = Math.max(1, Math.floor(sampleRate * 0.01)); // 10 ms
  const windowCount = Math.ceil(channelData.length / windowSamples);
  const rawRms: number[] = new Array(windowCount);

  let maxRms = 1e-6;
  for (let w = 0; w < windowCount; w++) {
    const start = w * windowSamples;
    const end = Math.min(channelData.length, start + windowSamples);
    let sumSq = 0;
    for (let i = start; i < end; i++) {
      const v = channelData[i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, end - start));
    rawRms[w] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  const sorted = [...rawRms].sort((a, b) => a - b);
  const p15 = sorted[Math.floor(sorted.length * 0.15)] ?? 0;
  const p85 = sorted[Math.floor(sorted.length * 0.85)] ?? maxRms;
  const noiseFloor = p15;
  const speechThreshold = Math.max(noiseFloor * 2.4, noiseFloor + (p85 - noiseFloor) * 0.14, 0.008);

  const rawIntervals: Array<{ start: number; end: number }> = [];
  let inSpeech = false;
  let segStart = 0;

  for (let w = 0; w < windowCount; w++) {
    const t = w * 0.01;
    const active = rawRms[w] >= speechThreshold;
    if (active && !inSpeech) {
      inSpeech = true;
      segStart = t;
    } else if (!active && inSpeech) {
      inSpeech = false;
      rawIntervals.push({ start: segStart, end: t });
    }
  }
  if (inSpeech) {
    rawIntervals.push({ start: segStart, end: duration });
  }

  // Merge gaps shorter than 120 ms (0.12 s)
  const merged: Array<{ start: number; end: number }> = [];
  for (const seg of rawIntervals) {
    if (merged.length === 0) {
      merged.push({ ...seg });
    } else {
      const prev = merged[merged.length - 1];
      if (seg.start - prev.end < 0.12) {
        prev.end = seg.end;
      } else {
        merged.push({ ...seg });
      }
    }
  }

  const rmsEnvelope = rawRms.map((v) => Math.min(1, v / maxRms));
  return {
    duration,
    sampleRate,
    rmsEnvelope,
    noiseFloor,
    speechThreshold,
    speechIntervals: merged,
  };
}

function countTurkishSpeechWeight(text: string): number {
  const vowels = (text.match(/[aeıioöuüAEIİOÖUÜ0-9]/g) || []).length;
  const pauses = (text.match(/[,.;:]/g) || []).length;
  return Math.max(4, vowels + pauses * 1.4);
}

/**
 * Distributes phrases across active speech intervals of a custom uploaded audio file
 * using Turkish syllable/punctuation weights. Marks output as 'estimated'.
 */
export function distributeCuesToAudio(
  baseCues: PhraseCue[],
  analysis: AudioAnalysisResult
): PhraseCue[] {
  const { duration, speechIntervals } = analysis;
  const weights = baseCues.map((c) => countTurkishSpeechWeight(c.text));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const usableIntervals =
    speechIntervals.length > 0
      ? speechIntervals
      : [{ start: 0, end: duration }];

  const totalSpeechDur = usableIntervals.reduce((acc, s) => acc + (s.end - s.start), 0);
  const effectiveSpeech = Math.max(0.5, totalSpeechDur);

  const mapSpeechPosToTime = (speechOffset: number): number => {
    let rem = Math.max(0, Math.min(effectiveSpeech, speechOffset));
    for (const seg of usableIntervals) {
      const len = seg.end - seg.start;
      if (rem <= len) return seg.start + rem;
      rem -= len;
    }
    return usableIntervals[usableIntervals.length - 1].end;
  };

  let accWeight = 0;
  return baseCues.map((cue, idx) => {
    const startSpeech = (accWeight / totalWeight) * effectiveSpeech;
    accWeight += weights[idx];
    const endSpeech = (accWeight / totalWeight) * effectiveSpeech;
    const start = idx === 0 ? 0 : mapSpeechPosToTime(startSpeech);
    const end = idx === baseCues.length - 1 ? duration : mapSpeechPosToTime(endSpeech);
    return {
      ...cue,
      start: Number(start.toFixed(2)),
      end: Number(Math.max(start + 0.4, end).toFixed(2)),
      timingSource: 'estimated',
    };
  });
}

export function getSceneProgress(
  t: number,
  cues: PhraseCue[],
  sceneId: SceneId
): { active: boolean; progress: number; localTime: number; duration: number; cue: PhraseCue | undefined } {
  const cue = cues.find((c) => c.sceneId === sceneId);
  if (!cue) {
    return { active: false, progress: 0, localTime: 0, duration: 1, cue: undefined };
  }
  const dur = Math.max(0.05, cue.end - cue.start);
  const localTime = t - cue.start;
  const progress = Math.max(0, Math.min(1, localTime / dur));
  const active = t >= cue.start && t < cue.end;
  return { active, progress, localTime, duration: dur, cue };
}

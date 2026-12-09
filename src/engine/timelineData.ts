import type { AudioAnalysisResult, PhraseCue, SceneId, VideoProjectId, VideoProjectSpec } from './types';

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

export const DEFAULT_PROJECT_ID: VideoProjectId = 'catPurrMyth';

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

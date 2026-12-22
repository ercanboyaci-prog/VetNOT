import { VET_NOT_PALETTE, VET_NOT_SWATCHES } from './brandPalette';
import { HOOK_FIRST_MOTION_MAX_SEC, HOOK_WINDOW_SEC } from './hookEngine';
import { DEFAULT_LOOP_BRIDGE_SEC } from './loopEngine';
import { SUPPORTED_CAT_ANIMATIONS, SUPPORTED_HUMAN_ANIMATIONS } from './motionEngine';
import { RETENTION_PACING_TARGETS } from './retentionEngine';
import { MOBILE_SCALE_GUIDELINES, SHORTS_SAFE_AREA } from './sceneCompositionEngine';
import { DEFAULT_SOUND_MIX } from './soundDesignEngine';
import { DEFAULT_TEXT_STYLE } from './types';

/**
 * Canonical Vet Not Video Production Preset (v3.3 — Professional Cartoon Animation & Visual Director)
 * Single source of truth reused by all Vet Not Shorts videos,
 * live studio preview, WebCodecs MP4 exports, standalone HTML builds, and automated QA.
 */
export const VET_NOT_PRODUCTION_PRESET = {
  version: '3.6',
  engineName: 'Vet Not — Viral Content, Storytelling & Audience Retention Engine v3.6',
  channelName: 'Vet Not',
  language: 'tr-TR',
  format: {
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    fps: 30,
    defaultDurationSec: [35, 42] as const,
    targetDurationSec: [35, 48] as const,
    maxDurationSec: 48,
    externalAssetsAllowed: false,
    lipSyncEnabled: false,
    deterministicTimeline: true,
  },
  palette: VET_NOT_PALETTE,
  swatches: VET_NOT_SWATCHES,
  safeArea: SHORTS_SAFE_AREA,
  hook: {
    windowSec: HOOK_WINDOW_SEC,
    firstMotionMaxSec: HOOK_FIRST_MOTION_MAX_SEC,
    allowLogoIntro: false,
    allowBlackFrameStart: false,
  },
  pacing: RETENTION_PACING_TARGETS,
  motion: {
    catAnimations: SUPPORTED_CAT_ANIMATIONS,
    humanAnimations: SUPPORTED_HUMAN_ANIMATIONS,
  },
  loop: {
    defaultBridgeWindowSec: DEFAULT_LOOP_BRIDGE_SEC,
    preserveClinicalWarnings: true,
  },
  textStyle: {
    ...DEFAULT_TEXT_STYLE,
    fontPreset: 'rounded' as const,
    fontWeight: 900,
    labelStyle: 'card' as const,
    textCase: 'natural' as const,
    textScale: 1.0,
    subtitleAnim: 'karaoke' as const,
    subtitleAppearance: 'outlined' as const,
    subtitleOutlineWidth: 15,
    subtitleFontPreset: 'poppins' as const,
    subtitleTextCase: 'lower' as const,
    subtitleFontSize: 58,
    subtitlePosition: 'bottom' as const,
    subtitleWordsPerBlock: 3 as const,
    subtitleAccentColor: '#FBBF24',
  },
  subtitles: {
    enabledByDefault: true,
    defaultMode: 'karaoke' as const,
    defaultAppearance: 'outlined' as const,
    supportedModes: ['semanticKinetic', 'karaoke', 'reveal', 'static'] as const,
    fontSizeRangePx: [
      MOBILE_SCALE_GUIDELINES.minSubtitleFontPx,
      MOBILE_SCALE_GUIDELINES.maxSubtitleFontPx,
    ] as const,
    wordsPerLineTarget: [2, 3] as const,
    alignmentPriority: [
      'provider_alignment',
      'forced_alignment',
      'local_word_alignment',
      'estimated_sentence_alignment',
      'estimated_word_fallback',
    ] as const,
    syllableWeightedTurkish: true,
    maxVisibleLines: 1,
    normalTextHex: '#FFFFFF',
    activeWordHighlightHex: VET_NOT_PALETTE.gold,
    activeWordTextHex: VET_NOT_PALETTE.ink,
    scientificWordHex: VET_NOT_PALETTE.teal,
    positiveWordHex: VET_NOT_PALETTE.mint,
    clinicalDangerWordHex: VET_NOT_PALETTE.red,
    cardBgRgba: 'rgba(11, 47, 58, 0.94)',
    showProgressBar: true,
    autoOverflowGuard: true,
  },
  audio: {
    mix: DEFAULT_SOUND_MIX,
    silenceDetectFilter: 'silencedetect=noise=-32dB:d=0.14',
    preserveVoiceSpeed: true,
    musicBedOffsetDb: -18,
    targetIntegratedLufsRange: [-16, -14] as const,
    maxTruePeakDbtp: -1.0,
  },
  layoutRules: [
    'İlk 3 saniyede logo introsu veya siyah ekran olmadan canlı görsel hook sahnesi (ilk hareket <= 0,5 sn).',
    'Sol üstte #0F766E pati ikonu + VET NOT logosu + kavisli alt çizgi (kamera hareketlerinden etkilenmez).',
    'Sanal 2D kamera dönüşümleri yalnızca çevre ve karakter katmanlarına uygulanır.',
    'Mobil öncelikli büyük karakterler; bilgi kartları yerine kompakt destekleyici ikon rozetleri.',
    'Zemin halısı çerçevesiz #67B7B0 yumuşak turkuaz oval (yazı/çizgi çakışması yok).',
    'Altyazı açıkken 64–80 px otomatik boyutlu, maks. 2 satır, altın sarısı (#FBBF24) aktif kelime kapsüllü kinetik karaoke.',
    'Uygun videolarda klinik güvenlik uyarısını kaldırmadan ilk sahneye yumuşak loop bağlantısı.',
  ],
  characterQaChecklist: [
    'Eklem tabanlı kedi rig sisteminde (17 animasyon, 2-bone IK bacaklar, 3 segmentli gecikmeli kuyruk) patiler zeminde kaymaz (+Math.cos temas).',
    'Karakterler doğrudan groundY temas noktasına sabitlenir; 8 yüz ifadesi biyolojik olarak doğru kedi sinyalleriyle çizilir.',
    'Eklem tabanlı sahip rig sisteminde (9+2 animasyon, 2-bone kol/bacak) beyaz spor ayakkabı, #159A8C kazak ve doğru yönlü ifadeler korunur.',
    '3 katmanlı çevre paralaksı (bg 0.48x, mid 1.0x, fg 1.26x); filigran ve altyazı kamera dönüşümlerinden etkilenmez.',
  ],
  editorialRules: [
    'Video seslendirme metni hazırlanırken Türkçe yazım ve imla kurallarına eksiksiz uyulur; anlamsız veya kopuk cümle yapısı oluşturulmaz.',
    'Her video konusu verildiğinde Türkçe imla kurallarına uygun, doğal ve akıcı seslendirme metni hazırlanır; orijinal ses hızı (1.0x) değiştirilmez.',
    'Bilimsel veterinerlik kaynaklarına dayalı içerik; davranışlar tek ve kesin nedene indirgenmez.',
    'Normal davranış, sağlık problemi ve acil durum videolarında konuya uygun kapanış şablonu kullanılır.',
    'Türkçe karakter dönüşümleri her zaman toLocaleUpperCase("tr-TR") / toLocaleLowerCase("tr-TR") ile yapılır.',
  ],
} as const;

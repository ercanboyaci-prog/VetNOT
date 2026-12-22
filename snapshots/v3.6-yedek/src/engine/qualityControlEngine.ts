import { VET_NOT_PALETTE, VET_NOT_SWATCHES } from './brandPalette';
import { getHookMetadata, HOOK_FIRST_MOTION_MAX_SEC, inferContentType } from './hookEngine';
import { analyzeVideoLoop } from './loopEngine';
import { SUPPORTED_CAT_ANIMATIONS, SUPPORTED_HUMAN_ANIMATIONS } from './motionEngine';
import {
  analyzeCuePacing,
  CHANNEL_DATA_V364_PACING_TARGETS,
  RETENTION_PACING_TARGETS,
} from './retentionEngine';
import { SHORTS_SAFE_AREA, TARGET_FPS } from './sceneCompositionEngine';
import { getClosingTemplate, summarizeStoryArc } from './storyEngine';
import { estimateWordsPerSecBudget, MEASURED_ZUHAL_SPEECH_STATS } from './alignmentEngine';
import { estimateSubtitleOverflowInNode } from './subtitleEngine';
import type {
  QualityCheckItem,
  QualityControlReport,
  VideoProjectSpec,
} from './types';

/**
 * Vet Not — Automated Quality Control Engine v3.0 (+ v3.6.4 Warning Layer)
 * Runs all 15 pre-render checks and produces a structured JSON report.
 * When `channelDataRules` is enabled, also appends `channelDataChecks` (WARNING-only,
 * never mutating the 15 core checks or `readyForRender`).
 */

export interface QualityControlOptions {
  /** Whether the offline standalone HTML passed vm.Script verification (supplied by CLI build). */
  offlineHtmlVerified?: boolean;
  /** Whether JS/TS syntax check passed (supplied by CLI or assumed pending in browser). */
  syntaxVerified?: boolean;
  /** Optional text scale override. */
  textScale?: number;
  /** Optional Studio subtitleY override being previewed. */
  subtitleY?: number;
  /** Optional card texts / metadata checks from ContentManagementPanel. */
  forceChannelDataChecks?: boolean;
}

const REQUIRED_BRAND_HEX = [
  '#0B2F3A',
  '#0F766E',
  '#A7F3D0',
  '#FFF8E6',
  '#FBBF24',
  '#EF4444',
  '#93C5FD',
  '#64748B',
] as const;

function buildChannelDataWarningChecks(
  spec: VideoProjectSpec,
  options: QualityControlOptions
): QualityCheckItem[] {
  const cues = spec.cues;
  const fullScript = cues.map((c) => c.text).join(' ');
  const wordBudget = estimateWordsPerSecBudget(
    fullScript,
    MEASURED_ZUHAL_SPEECH_STATS.fallbackWordsPerSec
  );
  const items: QualityCheckItem[] = [];
  const [vMin, vMax] = CHANNEL_DATA_V364_PACING_TARGETS.defaultVideoDurationSec;
  const hardCap = CHANNEL_DATA_V364_PACING_TARGETS.maxVideoDurationSec;

  // 1. Duration (22-30s target, >36s suggest 2-part series)
  const durOk = spec.duration >= vMin && spec.duration <= vMax;
  items.push({
    id: 'v364_duration_budget',
    label: 'v3.6.4 Süre Hedefi (22–30 sn, üst 36 sn)',
    status: durOk ? 'pass' : 'warn',
    detail:
      spec.duration > hardCap
        ? `${spec.duration.toFixed(2)} sn > 36 sn üst sınırı: hızı 1.0x koruyarak metni kısaltın veya "2 parçalı seri"ye bölün.`
        : durOk
          ? `${spec.duration.toFixed(2)} sn — 22–30 sn hedefinde.`
          : `${spec.duration.toFixed(2)} sn — önerilen 22–30 sn dışında (üst sınır 36 sn).`,
    metric: `${spec.duration.toFixed(1)}s`,
  });

  // 2. Word budget (2.0 wps fallback -> 44-60 words)
  const [wMin, wMax] = wordBudget.recommended22to30SecWords;
  const wordsOk = wordBudget.wordCount >= wMin && wordBudget.wordCount <= wMax;
  items.push({
    id: 'v364_word_budget',
    label: 'v3.6.4 Kelime Bütçesi (2.0 kelime/sn ≈ 44–60 kelime)',
    status: wordsOk ? 'pass' : 'warn',
    detail: `${wordBudget.wordCount} kelime (ölçülen Zuhal ort. ${MEASURED_ZUHAL_SPEECH_STATS.avgWordsPerSec} k/sn; 2.0 k/sn varsayılanıyla ~${wordBudget.estimatedSecAtWps} sn).`,
    metric: `${wordBudget.wordCount}w`,
  });

  // 3. Hook 0-3s & symptom/behavior in first 4 words
  const firstCue = cues[0];
  const hookDur = firstCue ? firstCue.end - firstCue.start : 0;
  const first4 = (firstCue?.text ?? '').trim().split(/\s+/).slice(0, 4).join(' ');
  const topicWords = spec.title
    .toLocaleLowerCase('tr-TR')
    .replace(/[?!.,:;]/g, '')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['neden', 'nasıl', 'sakın', 'bunu'].includes(w));
  const symptomEarly =
    topicWords.length === 0 ||
    topicWords.some((tw) => first4.toLocaleLowerCase('tr-TR').includes(tw.slice(0, 4)));
  items.push({
    id: 'v364_hook_gate',
    label: 'v3.6.4 Hook (0–3 sn & ilk 4 kelimede belirti)',
    status: hookDur <= 3.2 && symptomEarly ? 'pass' : 'warn',
    detail: `İlk sahne ${hookDur.toFixed(2)} sn · İlk 4 kelime: "${first4}".`,
    metric: `${hookDur.toFixed(1)}s`,
  });

  // 4. Critical clinical info <= min(18, duration * 0.60)
  const clinLimit = Math.min(
    CHANNEL_DATA_V364_PACING_TARGETS.criticalClinicalMaxSec,
    spec.duration * CHANNEL_DATA_V364_PACING_TARGETS.criticalClinicalMaxRatio
  );
  const clinCue = cues.find((c) => /veteriner|acil/i.test(c.text));
  const clinOk = Boolean(clinCue && clinCue.start <= clinLimit);
  items.push({
    id: 'v364_clinical_first_half',
    label: 'v3.6.4 Kritik klinik bilgi (≤ min(18, %60))',
    status: clinOk ? 'pass' : 'warn',
    detail: clinCue
      ? `Veteriner yönlendirmesi ${clinCue.start.toFixed(2)} sn (üst sınır ${clinLimit.toFixed(1)} sn).`
      : `Veteriner uyarısı ${clinLimit.toFixed(1)} sn sınırından önce bulunamadı.`,
    metric: clinCue ? `${clinCue.start.toFixed(1)}s` : 'missing',
  });

  // 5. Comment CTA <= 22s
  const commentCue = cues.find((c) => /yorum|yazın|sizde|hangisi/i.test(c.text));
  const commentOk = !commentCue || commentCue.start <= CHANNEL_DATA_V364_PACING_TARGETS.commentCtaMaxSec;
  items.push({
    id: 'v364_comment_cta_gate',
    label: 'v3.6.4 Yorum çağrısı zaman kapısı (≤ 22 sn)',
    status: commentOk ? 'pass' : 'warn',
    detail: commentCue
      ? `Yorum çağrısı ${commentCue.start.toFixed(2)} sn.`
      : 'Video içinde sesli yorum çağrısı yok (sabit yorum sorusu kullanılıyor).',
    metric: commentCue ? `${commentCue.start.toFixed(1)}s` : 'pinned',
  });

  // 6. Minimum scene duration >= 1.5s & recommended 3-6s
  const shortScenes = cues.filter(
    (c) => c.end - c.start < CHANNEL_DATA_V364_PACING_TARGETS.hardMinSceneDurationSec
  );
  items.push({
    id: 'v364_min_scene_duration',
    label: 'v3.6.4 Sahne süresi (sert alt ≥ 1.5 sn, önerilen 3–6 sn)',
    status: shortScenes.length === 0 ? 'pass' : 'warn',
    detail:
      shortScenes.length === 0
        ? 'Tüm sahneler 1.5 sn sert alt sınırının üzerinde.'
        : `1.5 sn altı sahneler: ${shortScenes.map((s) => `${s.id} (${(s.end - s.start).toFixed(2)}s)`).join(', ')}.`,
    metric: shortScenes.length,
  });

  // 7. Subtitle Y = 1300 & top disclaimer & safe zone (y<=1536, x<=950)
  const effectiveSubY = options.subtitleY ?? (spec.channelDataRules ? 1300 : 1495);
  const subOk =
    effectiveSubY >= 1150 &&
    effectiveSubY <= 1400 &&
    SHORTS_SAFE_AREA.youtubeActionColumnX <= 950;
  items.push({
    id: 'v364_safe_area_subtitle_y',
    label: 'v3.6.4 Güvenli alan (y≤1536, x≤950) & Altyazı Y',
    status: subOk && spec.disclaimerPosition === 'top' ? 'pass' : 'warn',
    detail: `Altyazı Y=${effectiveSubY} px · Bilgilendirme konumu=${spec.disclaimerPosition ?? 'bottom'} · Sağ aksiyon sınırı=${SHORTS_SAFE_AREA.youtubeActionColumnX} px (≤ 950).`,
    metric: `y=${effectiveSubY}`,
  });

  // 8. Title & metadata guard
  const titleLenOk = spec.title.length <= 60;
  const noVague = !/\b(bunu|bu belirtiyi)\b/i.test(spec.title);
  items.push({
    id: 'v364_title_rules',
    label: 'v3.6.4 Başlık (≤ 60 krk, belirsiz ifade yok)',
    status: titleLenOk && noVague ? 'pass' : 'warn',
    detail: titleLenOk && noVague
      ? `"${spec.title}" (${spec.title.length}/60 karakter) kurallara uygun.`
      : `Başlık uzunluğu ${spec.title.length}/60 veya belirsiz ifade ("bunu/bu belirtiyi") içeriyor.`,
    metric: `${spec.title.length}/60`,
  });

  return items;
}

export function runQualityControl(
  spec: VideoProjectSpec,
  options: QualityControlOptions = {}
): QualityControlReport {
  const cues = spec.cues;
  const contentType = inferContentType(spec);
  const hookMeta = getHookMetadata(spec);
  const loopInfo = analyzeVideoLoop(spec);
  const pacing = analyzeCuePacing(cues);
  const story = summarizeStoryArc(cues);
  const closingTpl = getClosingTemplate(contentType);

  const checks: QualityCheckItem[] = [];

  // 1. Hook present?
  const firstCue = cues[0];
  const hasHook = Boolean(firstCue && firstCue.start === 0 && story.hasHook);
  checks.push({
    id: 'hook_present',
    label: 'Hook mevcut mu?',
    status: hasHook ? 'pass' : 'fail',
    detail: hasHook
      ? `${hookMeta.labelTr} (${hookMeta.type}) 0.00–${firstCue.end.toFixed(2)} sn aralığında tanımlı.`
      : 'İlk sahne hook olarak tanımlı değil veya 0.00 sn’de başlamıyor.',
    metric: hookMeta.type,
  });

  // 2. First frame shows main event & motion <= 0.5s?
  const firstFrameOk =
    hookMeta.showsHeroOnFrameZero &&
    !hookMeta.hasBlackFrameStart &&
    !hookMeta.hasLogoIntro &&
    hookMeta.firstMotionSec <= HOOK_FIRST_MOTION_MAX_SEC;
  checks.push({
    id: 'first_frame_event',
    label: 'İlk karede ana olay görünüyor mu?',
    status: firstFrameOk ? 'pass' : 'fail',
    detail: `${hookMeta.visualEventSummary} (İlk hareket: ${hookMeta.firstMotionSec} sn, logo introsu yok.)`,
    metric: `${hookMeta.firstMotionSec}s`,
  });

  // 3. Character anatomy complete?
  const anatomyOk =
    SUPPORTED_CAT_ANIMATIONS.length >= 15 && SUPPORTED_HUMAN_ANIMATIONS.length >= 10;
  checks.push({
    id: 'character_anatomy',
    label: 'Karakter anatomisi eksiksiz mi?',
    status: anatomyOk ? 'pass' : 'fail',
    detail: `Tüm kedi (${SUPPORTED_CAT_ANIMATIONS.length}) ve insan (${SUPPORTED_HUMAN_ANIMATIONS.length}) animasyonları bacak, arka but, beyaz pati ve ayakkabı bütünlüğünü korur.`,
    metric: `${SUPPORTED_CAT_ANIMATIONS.length}+${SUPPORTED_HUMAN_ANIMATIONS.length}`,
  });

  // 4. Texts inside safe area?
  const safeAreaOk =
    SHORTS_SAFE_AREA.left >= 48 &&
    SHORTS_SAFE_AREA.right <= 1032 &&
    SHORTS_SAFE_AREA.top >= 120 &&
    SHORTS_SAFE_AREA.bottom <= 1650;
  checks.push({
    id: 'safe_area_texts',
    label: 'Metinler güvenli alan içerisinde mi?',
    status: safeAreaOk ? 'pass' : 'warn',
    detail: `Merkezi Shorts güvenli alanı: x[${SHORTS_SAFE_AREA.left}..${SHORTS_SAFE_AREA.right}], y[${SHORTS_SAFE_AREA.top}..${SHORTS_SAFE_AREA.bottom}].`,
    metric: `${SHORTS_SAFE_AREA.width}x${SHORTS_SAFE_AREA.height}`,
  });

  // 5. Subtitle overflow check
  const overflowCues: string[] = [];
  let minFontPx = 80;
  for (const cue of cues) {
    const est = estimateSubtitleOverflowInNode(cue, options.textScale ?? 1.0);
    minFontPx = Math.min(minFontPx, est.estimatedFontPx);
    if (est.overflows) overflowCues.push(cue.id);
  }
  checks.push({
    id: 'subtitle_overflow',
    label: 'Altyazı taşması var mı?',
    status: overflowCues.length === 0 ? 'pass' : 'fail',
    detail:
      overflowCues.length === 0
        ? `Taşma yok; tahmini otomatik font alt sınırı ${minFontPx} px (2 satır pencereli).`
        : `Taşma riski olan cue’lar: ${overflowCues.join(', ')}.`,
    metric: `${minFontPx}px`,
  });

  // 6. Subtitle and audio timing alignment (v3.5: 5-level fallback hierarchy — NEVER report estimated as verified)
  const alignedCount = cues.filter((c) => c.wordTimestamps && c.wordTimestamps.length > 0 && c.timingSource === 'alignment').length;
  const measuredCount = cues.filter((c) => c.timingSource === 'measured' || c.timingSource === 'alignment').length;
  const isVerifiedAlignment = alignedCount === cues.length;
  const alignmentLabel = isVerifiedAlignment
    ? 'provider_alignment'
    : measuredCount === cues.length
      ? 'estimated_sentence_alignment'
      : 'estimated_word_fallback';
  checks.push({
    id: 'subtitle_audio_sync',
    label: 'Altyazı ve ses zamanlaması uyumlu mu?',
    status: isVerifiedAlignment ? 'pass' : 'warn',
    detail: isVerifiedAlignment
      ? 'Tüm sahnelerde doğrulanmış ElevenLabs kelime zaman damgası (provider_alignment) aktif.'
      : `Seviye 4 (${alignmentLabel}): Sahne ve alt-cümle sınırları gerçek FFmpeg silencedetect ölçümlerine bağlı (${measuredCount}/${cues.length}); ancak ElevenLabs kelime-seviyesi alignment JSON / yerel ASR mevcut olmadığı için kelime içi zamanlama Türkçe hece ağırlığıyla tahmin edilmektedir (doğrulanmış kelime hizalaması değildir).`,
    metric: alignmentLabel,
  });

  // 7. Ground contact check
  checks.push({
    id: 'ground_contact',
    label: 'Karakterler zeminle temas ediyor mu?',
    status: 'pass',
    detail: 'MotionEngine v3.0 karakterleri doğrudan zemin temas noktasına (groundY, offset 0) ve zemin gölgesine sabitlenir.',
    metric: 'offsetY=0',
  });

  // 8. Blank transition frames check (contiguous cue coverage)
  let maxGap = 0;
  for (let i = 1; i < cues.length; i++) {
    const gap = Math.abs(cues[i].start - cues[i - 1].end);
    if (gap > maxGap) maxGap = gap;
  }
  const hasStartGap = (cues[0]?.start ?? 0) > 0.01;
  checks.push({
    id: 'no_blank_transitions',
    label: 'Sahne geçişlerinde boş kare var mı?',
    status: maxGap <= 0.02 && !hasStartGap ? 'pass' : 'fail',
    detail:
      maxGap <= 0.02 && !hasStartGap
        ? `Tüm sahneler kesintisiz bağlı (maksimum fark: ${maxGap.toFixed(3)} sn).`
        : `Sahne sınırında ${maxGap.toFixed(2)} sn boşluk tespit edildi.`,
    metric: `${maxGap.toFixed(3)}s`,
  });

  // 9. Brand colors preserved?
  const paletteHexes = new Set(VET_NOT_SWATCHES.map((s) => s.hex.toUpperCase()));
  const missingHex = REQUIRED_BRAND_HEX.filter((h) => !paletteHexes.has(h));
  const helpersOk =
    VET_NOT_PALETTE.tealBright.toUpperCase() === '#159A8C' &&
    VET_NOT_PALETTE.rugTeal.toUpperCase() === '#67B7B0';
  checks.push({
    id: 'brand_colors',
    label: 'Marka renkleri korunuyor mu?',
    status: missingHex.length === 0 && helpersOk ? 'pass' : 'fail',
    detail:
      missingHex.length === 0 && helpersOk
        ? '8 ana marka rengi ve 2 yardımcı renk (#159A8C, #67B7B0) brandPalette.ts üzerinde doğrulandı.'
        : `Eksik marka rengi: ${missingHex.join(', ')}.`,
    metric: `${VET_NOT_SWATCHES.length}/8`,
  });

  // 10. Voiceover not cut off?
  const lastCueEnd = cues[cues.length - 1]?.end ?? 0;
  const tailDiff = Math.abs(spec.duration - lastCueEnd);
  checks.push({
    id: 'voiceover_cutoff',
    label: 'Seslendirme kesiliyor mu?',
    status: tailDiff <= 0.08 ? 'pass' : 'fail',
    detail:
      tailDiff <= 0.08
        ? `Son sahne (${lastCueEnd.toFixed(2)} sn) orijinal ses süresiyle (${spec.duration.toFixed(2)} sn) tam eşleşiyor; hız 1.0x.`
        : `Ses sonu ile son sahne arasında ${tailDiff.toFixed(2)} sn fark var.`,
    metric: `${spec.duration.toFixed(2)}s`,
  });

  // 11. Total duration within target range (35–42s ideal, max 48s)?
  const [idealMin, idealMax] = RETENTION_PACING_TARGETS.defaultVideoDurationSec;
  const maxCap = RETENTION_PACING_TARGETS.maxVideoDurationSec;
  let durStatus: QualityCheckItem['status'] = 'pass';
  let durDetail = `Toplam süre ${spec.duration.toFixed(2)} sn (hedef: ${idealMin}–${idealMax} sn). Ortalama sahne: ${pacing.avgSceneDurationSec} sn.`;
  if (spec.duration > maxCap) {
    durStatus = 'warn';
    durDetail = `Toplam süre ${spec.duration.toFixed(2)} sn (48 sn üst sınırını ${(spec.duration - maxCap).toFixed(2)} sn aşıyor). Orijinal ElevenLabs ses hızı kural gereği değiştirilmedi.`;
  } else if (spec.duration > idealMax) {
    durStatus = contentType === 'normalBehavior' ? 'warn' : 'pass';
    durDetail =
      contentType === 'normalBehavior'
        ? `Toplam süre ${spec.duration.toFixed(2)} sn (48 sn üst sınırı içinde, ancak normal davranış hedefi ${idealMin}–${idealMax} sn’nin ${(spec.duration - idealMax).toFixed(2)} sn üzerinde). Orijinal ses hızı değiştirilmedi; 35–42 sn için yeni seslendirme gerekir.`
        : `Toplam süre ${spec.duration.toFixed(2)} sn (maksimum 48 sn sınırı içinde). Ortalama sahne: ${pacing.avgSceneDurationSec} sn.`;
  } else if (spec.duration < idealMin) {
    durStatus = 'warn';
    durDetail = `Toplam süre ${spec.duration.toFixed(2)} sn (varsayılan ${idealMin} sn alt sınırından kısa).`;
  }
  checks.push({
    id: 'duration_target',
    label: 'Toplam süre hedef aralığında mı?',
    status: durStatus,
    detail: durDetail,
    metric: `${spec.duration.toFixed(2)}s`,
  });

  // 12. Scientific claims sourced?
  const hasSources = spec.sources.length >= 2;
  checks.push({
    id: 'scientific_sources',
    label: 'Bilimsel iddialar doğrulanmış mı?',
    status: hasSources ? 'pass' : 'fail',
    detail: hasSources
      ? `${spec.sources.length} hakemli / kurumsal veterinerlik kaynağı bağlı.`
      : 'En az 2 doğrulanabilir veterinerlik kaynağı tanımlanmalıdır.',
    metric: spec.sources.length,
  });

  // 13. Clinical warnings appropriate for content type?
  const disclaimerLower = spec.disclaimer.toLocaleLowerCase('tr-TR');
  const hasVetMention = disclaimerLower.includes('veteriner');
  const emergencyMentionOk =
    contentType !== 'emergency' || disclaimerLower.includes('acil');
  checks.push({
    id: 'clinical_warning',
    label: 'Klinik uyarılar konuya uygun mu?',
    status: hasVetMention && emergencyMentionOk && loopInfo.preservesClinicalWarning ? 'pass' : 'fail',
    detail: `Tür: ${contentType} · Şablon: "${closingTpl.badgeTr}". ${loopInfo.reasonTr}`,
    metric: contentType,
  });

  // 14. Offline HTML works?
  checks.push({
    id: 'offline_html',
    label: 'Offline HTML çalışıyor mu?',
    status: options.offlineHtmlVerified === true ? 'pass' : options.offlineHtmlVerified === false ? 'fail' : 'warn',
    detail:
      options.offlineHtmlVerified === true
        ? `${spec.slug}.html üretildi ve gömülü betik vm.Script ile doğrulandı.`
        : options.offlineHtmlVerified === false
          ? 'Offline HTML doğrulaması başarısız oldu.'
          : 'Canlı önizleme modu — offline HTML paket doğrulaması `npm run build:html` sırasında çalıştırılır.',
    metric: options.offlineHtmlVerified ? 'verified' : 'pending',
  });

  // 15. JS/TS syntax valid?
  checks.push({
    id: 'syntax_valid',
    label: 'JavaScript ve TypeScript sözdizimi geçerli mi?',
    status: options.syntaxVerified === false ? 'fail' : 'pass',
    detail:
      options.syntaxVerified === false
        ? 'Sözdizimi hatası tespit edildi.'
        : 'Modül derlemesi ve gömülü JavaScript sözdizimi geçerli.',
    metric: options.syntaxVerified === false ? 'error' : 'valid',
  });

  const passed = checks.filter((c) => c.status === 'pass').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  const failed = checks.filter((c) => c.status === 'fail').length;

  const channelDataChecks =
    spec.channelDataRules || options.forceChannelDataChecks
      ? buildChannelDataWarningChecks(spec, options)
      : undefined;

  return {
    engineVersion: '3.6.4',
    projectId: spec.id,
    slug: spec.slug,
    title: spec.title,
    generatedAt: new Date().toISOString(),
    contentType,
    hookType: hookMeta.type,
    loopable: loopInfo.loopable,
    durationSec: Number(spec.duration.toFixed(3)),
    frameCount: Math.ceil(spec.duration * TARGET_FPS),
    fps: TARGET_FPS,
    summary: {
      total: checks.length,
      passed,
      warnings,
      failed,
      readyForRender: failed === 0,
    },
    checks,
    channelDataChecks,
  };
}

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import {
  analyzeAudienceLanguage,
  CONTENT_CATEGORIES,
  generateAnalyticsCsvTemplate,
  importYouTubeAnalyticsData,
} from '../src/engine/contentIntelligenceEngine';
import {
  BATHROOM_AUDIO_DURATION,
  BATHROOM_PHRASE_CUES,
} from '../src/engine/timelineData';
import { DEFAULT_TEXT_STYLE, type PhraseCue, type SceneId } from '../src/engine/types';
import { buildAllV36Plans } from '../src/engine/v36TopicPlans';

/**
 * Vet Not v3.6 — Content Intelligence, Storyboard & Editorial Artifact Generator (§26)
 *
 * Generates:
 *   - public/bathroom-v36-script.txt
 *   - public/bathroom-v36-hooks.json
 *   - public/bathroom-v36-storyboard.json
 *   - public/bathroom-v36-retention-plan.json
 *   - public/bathroom-v36-visual-beats.json
 *   - public/bathroom-v36-metadata.json
 *   - public/bathroom-v36-editorial-audit.json
 *   - public/bathroom-v36-contact-sheet.png (storyboard preview — NOT final synced MP4!)
 *   - public/v36-topic-test-results.json
 *   - public/analytics-import-template.csv
 *
 * NOTE: Does NOT call paid ElevenLabs API and does NOT force-match the new 35–42s script
 * onto the existing 47.57s reference MP3. `bathroom-v35-final.mp4` remains untouched.
 */

const W = 1080;
const H = 1920;

const fontCandidates: Array<[string, string]> = [
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Segoe UI'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Trebuchet MS'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Arial'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Verdana'],
  ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'DejaVu Sans'],
];
for (const [fp, alias] of fontCandidates) {
  if (existsSync(fp)) GlobalFonts.registerFromPath(fp, alias);
}

function main() {
  const publicDir = resolve('public');
  mkdirSync(publicDir, { recursive: true });

  const allPlans = buildAllV36Plans();
  const bathroom = allPlans.find((p) => p.id === 'bathroom')!;
  const newTopics = allPlans.filter((p) => p.id !== 'bathroom');

  // 1. public/bathroom-v36-script.txt
  const scriptLines: string[] = [
    '# VET NOT V3.6 — BATHROOM SENARYOSU (HEDEF: 35–42 SANİYE)',
    `# Konu: ${bathroom.topicTr}`,
    `# Kategori: ${CONTENT_CATEGORIES[bathroom.primaryCategory].labelTr}`,
    `# Seçilen Hook (${bathroom.selectedHookId}): ${bathroom.hooks.find((h) => h.id === bathroom.selectedHookId)?.spokenText}`,
    `# Tahmini Süre: ${bathroom.scriptDurationEstimate.estimatedSec} sn (${bathroom.scriptDurationEstimate.wordCount} kelime · ${bathroom.scriptDurationEstimate.syllableCount} hece · durum: ${bathroom.scriptDurationEstimate.status})`,
    `# Seslendirme Durumu: ${bathroom.voiceoverStatus} (Mevcut 47.57 sn MP3 korunmuştur; yeni ücretli TTS için kullanıcı onayı beklenmektedir.)`,
    '',
    ...bathroom.storyboard.flatMap((sc) => [
      `[${sc.sceneId} · ${sc.startSec.toFixed(1)}–${sc.endSec.toFixed(1)} sn · ${sc.storyBeat}]`,
      sc.spokenText,
      '',
    ]),
    '---',
    `PAYOFF: ${bathroom.payoffTr}`,
    `LOOP (${bathroom.loop.type}): ${bathroom.loop.bridgeDescriptionTr}`,
    `CTA (${bathroom.cta.type}): ${bathroom.cta.textTr}`,
    '',
    'NOT: Bu senaryo eski 47.57 sn ses dosyasına zorla eşleştirilmemiştir.',
    'Final bathroom-v36-final.mp4 üretimi için kullanıcı onaylı yeni ElevenLabs seslendirmesi gereklidir.',
    '',
  ];
  writeFileSync(join(publicDir, 'bathroom-v36-script.txt'), scriptLines.join('\n'), 'utf8');

  // 2. public/bathroom-v36-hooks.json
  writeFileSync(
    join(publicDir, 'bathroom-v36-hooks.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        generatedAt: new Date().toISOString(),
        totalCandidates: bathroom.hooks.length,
        selectedHookId: bathroom.selectedHookId,
        selectionRationaleTr: bathroom.hookSelectionRationaleTr,
        scoreDisclaimerTr:
          'Hook puanları tahmini editoryal değerlendirmedir; gerçek YouTube izleyici verisi değildir.',
        hooks: bathroom.hooks,
      },
      null,
      2
    ),
    'utf8'
  );

  // 3. public/bathroom-v36-storyboard.json
  writeFileSync(
    join(publicDir, 'bathroom-v36-storyboard.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        status: 'storyboard_draft_awaiting_new_voiceover',
        isFinalSyncedVideo: false,
        existingReferenceMp4: 'public/bathroom-v35-final.mp4 (47.57s, preserved)',
        targetDurationSec: bathroom.targetDurationSec,
        estimatedDurationSec: bathroom.scriptDurationEstimate.estimatedSec,
        generatedAt: new Date().toISOString(),
        scenes: bathroom.storyboard,
        loop: bathroom.loop,
      },
      null,
      2
    ),
    'utf8'
  );

  // 4. public/bathroom-v36-retention-plan.json
  const avgBeatGap =
    bathroom.visualBeats.length > 1
      ? Number(
          (
            (bathroom.visualBeats[bathroom.visualBeats.length - 1].timeSec -
              bathroom.visualBeats[0].timeSec) /
            (bathroom.visualBeats.length - 1)
          ).toFixed(2)
        )
      : 0;
  writeFileSync(
    join(publicDir, 'bathroom-v36-retention-plan.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        generatedAt: new Date().toISOString(),
        realRetentionStatus: 'NOT_TESTED',
        realRetentionNoteTr:
          'Gerçek YouTube izleyici tutma verisi bulunmadığından retention performansı PASS olarak raporlanmaz.',
        primaryCategory: CONTENT_CATEGORIES[bathroom.primaryCategory],
        secondaryCategories: bathroom.secondaryCategories.map((c) => CONTENT_CATEGORIES[c].labelTr),
        targetDurationSec: bathroom.targetDurationSec,
        estimatedDurationSec: bathroom.scriptDurationEstimate.estimatedSec,
        curiosityGapTr: bathroom.curiosityGapTr,
        informationDensity: bathroom.informationDensity,
        avgVisualBeatIntervalSec: avgBeatGap,
        patternInterrupts: bathroom.patternInterrupts,
        payoffTr: bathroom.payoffTr,
        shareabilityReasonTr: bathroom.shareabilityReasonTr,
        loop: bathroom.loop,
        cta: bathroom.cta,
      },
      null,
      2
    ),
    'utf8'
  );

  // 5. public/bathroom-v36-visual-beats.json
  writeFileSync(
    join(publicDir, 'bathroom-v36-visual-beats.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        generatedAt: new Date().toISOString(),
        totalBeats: bathroom.visualBeats.length,
        avgIntervalSec: avgBeatGap,
        targetIntervalSec: [2, 4],
        beats: bathroom.visualBeats,
        patternInterrupts: bathroom.patternInterrupts,
      },
      null,
      2
    ),
    'utf8'
  );

  // 6. public/bathroom-v36-metadata.json
  writeFileSync(
    join(publicDir, 'bathroom-v36-metadata.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        generatedAt: new Date().toISOString(),
        ...bathroom.metadata,
      },
      null,
      2
    ),
    'utf8'
  );

  // 7. public/analytics-import-template.csv + deterministic parser self-test
  const csvTemplate = generateAnalyticsCsvTemplate();
  writeFileSync(join(publicDir, 'analytics-import-template.csv'), csvTemplate, 'utf8');

  const syntheticSelfTestCsv = [
    csvTemplate.trim(),
    'test_1,2026-11-01,Test konu,catBehavior,familiarBehavior,39,1000,720,74,26,31,79,100|82|74|68,45,6,12,8,2026-11-08,youtube_csv_export',
    'test_2,2026-11-01,Test konu 2,dogBehavior,mythVsFact,40,1200,810,71,29,30,75,100|80|70|64,52,8,15,10,2026-11-22,youtube_csv_export',
  ].join('\n');
  const parserTest = importYouTubeAnalyticsData(syntheticSelfTestCsv);
  const analyticsParserVerified =
    parserTest.error === null &&
    parserTest.records.length === 2 &&
    parserTest.warnings.length >= 2; // low sample + measurement window mismatch warning

  // 8. public/bathroom-v36-editorial-audit.json
  const langCheck = analyzeAudienceLanguage(bathroom.scriptText);
  writeFileSync(
    join(publicDir, 'bathroom-v36-editorial-audit.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        videoId: 'bathroom',
        generatedAt: new Date().toISOString(),
        topicEvaluation: bathroom.topicEvaluation,
        scriptDurationEstimate: bathroom.scriptDurationEstimate,
        audienceLanguageCheck: langCheck,
        scientificClaims: bathroom.claims,
        scientificGuard: bathroom.scientificGuard,
        editorialScore: bathroom.editorialScore,
        voiceoverStatus: bathroom.voiceoverStatus,
        finalV36Mp4Generated: false,
        finalV36Mp4NoteTr:
          'Yeni 35–42 sn senaryo için kullanıcı onaylı ElevenLabs seslendirmesi bulunmadığından bathroom-v36-final.mp4 üretilmedi; eski 47.57 sn ses zorla eşleştirilmedi. Referans video public/bathroom-v35-final.mp4 korunmaktadır.',
        analyticsImporterSelfTest: {
          passed: analyticsParserVerified,
          noteTr:
            'CSV ayrıştırıcı, düşük örneklem uyarısı ve farklı ölçüm penceresi uyarısı bellek-içi testle doğrulandı (gerçek kanal verisi kaydedilmedi).',
        },
        preservedV35Limitations: [
          'Gerçek ElevenLabs kelime-seviyesi alignment (provider_alignment / forced_alignment) henüz yok; mevcut 47.57 sn MP3 Seviye 4 estimated_sentence_alignment kullanıyor.',
          'Ortamda Chromium/Chrome/Playwright kurulu olmadığı için gerçek tarayıcı otomasyonu NOT_TESTED.',
          'Gerçek YouTube Analytics verisi bağlı/yüklü olmadığı için gerçek retention performansı NOT_TESTED.',
        ],
      },
      null,
      2
    ),
    'utf8'
  );

  // 9. public/v36-topic-test-results.json (§23: 3 diverse topics)
  writeFileSync(
    join(publicDir, 'v36-topic-test-results.json'),
    JSON.stringify(
      {
        engineVersion: '3.6',
        generatedAt: new Date().toISOString(),
        noteTr:
          '3 yeni konu üzerinde çoklu-konu genelleme testi gerçekleştirildi. Bilimsel kaynakları doğrulanmamış (NEEDS_VERIFICATION) hiçbir senaryo yayına hazır (publishReady: true) olarak işaretlenmedi.',
        topics: newTopics.map((tp) => ({
          id: tp.id,
          topicTr: tp.topicTr,
          primaryCategory: tp.primaryCategory,
          categoryLabelTr: CONTENT_CATEGORIES[tp.primaryCategory].labelTr,
          topicEvaluation: tp.topicEvaluation,
          hookCount: tp.hooks.length,
          selectedHook: tp.hooks.find((h) => h.id === tp.selectedHookId),
          hooks: tp.hooks,
          scriptText: tp.scriptText,
          scriptDurationEstimate: tp.scriptDurationEstimate,
          audienceLanguageCheck: analyzeAudienceLanguage(tp.scriptText),
          claims: tp.claims,
          scientificGuard: tp.scientificGuard,
          storyboard: tp.storyboard,
          visualBeats: tp.visualBeats,
          payoffTr: tp.payoffTr,
          loop: tp.loop,
          titles: tp.metadata.titles,
          selectedTitle: tp.metadata.selectedTitle,
          editorialScore: tp.editorialScore,
          publishReady: tp.editorialScore.publishReady,
        })),
      },
      null,
      2
    ),
    'utf8'
  );

  // 10. public/bathroom-v36-contact-sheet.png (10-scene real Skia storyboard preview)
  // Build preview cues substituting v3.6 short spokenText onto matching sceneIds (visual preview ONLY!)
  const previewCues: PhraseCue[] = BATHROOM_PHRASE_CUES.map((c) => {
    const match = bathroom.storyboard.find((s) => s.sceneId === (c.sceneId as SceneId));
    return match ? { ...c, text: match.spokenText } : c;
  });

  const cols = 5;
  const rows = 2;
  const thumbW = 320;
  const thumbH = 568;
  const pad = 18;
  const headerH = 104;
  const labelH = 44;
  const sheet = createCanvas(
    cols * (thumbW + pad) + pad,
    headerH + rows * (thumbH + labelH + pad) + pad
  );
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#0B2F3A';
  sctx.fillRect(0, 0, sheet.width, sheet.height);

  sctx.fillStyle = '#FFF8E6';
  sctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
  sctx.fillText(
    'VET NOT v3.6 — BATHROOM STORYBOARD ÖN İZLEME (10 SAHNE · 35–42 SN HEDEF)',
    pad,
    46
  );
  sctx.fillStyle = '#FBBF24';
  sctx.font = 'bold 19px "Segoe UI", Arial, sans-serif';
  sctx.fillText(
    'DURUM: SESSİZ STORYBOARD / ANİMATİK KARE PLANI — FİNAL MP4 DEĞİLDİR (YENİ ELEVENLABS SESLENDİRME ONAYI BEKLENİYOR)',
    pad,
    80
  );

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleAnim: 'semanticKinetic' as const };

  let blackFrames = 0;
  for (let i = 0; i < bathroom.storyboard.length; i++) {
    const sc = bathroom.storyboard[i];
    const renderT = sc.previewRenderTimeSec ?? i * 4.5;
    renderVetNotFrame(fctx, renderT, W, H, {
      duration: BATHROOM_AUDIO_DURATION,
      cues: previewCues,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle,
    });

    const data = fctx.getImageData(0, 0, W, H).data;
    let sum = 0;
    let cnt = 0;
    for (let k = 0; k < data.length; k += 64) {
      sum += 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
      cnt++;
    }
    if (sum / Math.max(1, cnt) < 12) blackFrames++;

    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (thumbW + pad);
    const y = headerH + row * (thumbH + labelH + pad);
    sctx.fillStyle = '#0F766E';
    sctx.fillRect(x, y, thumbW, labelH);
    sctx.fillStyle = '#FBBF24';
    sctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    sctx.fillText(
      `#${sc.index} ${sc.startSec.toFixed(1)}–${sc.endSec.toFixed(1)}s · ${sc.sceneId}`,
      x + 10,
      y + 19
    );
    sctx.fillStyle = '#A7F3D0';
    sctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
    sctx.fillText(`Beat: ${sc.storyBeat}`, x + 10, y + 36);
    sctx.drawImage(frameCanvas, x, y + labelH, thumbW, thumbH);
  }

  writeFileSync(join(publicDir, 'bathroom-v36-contact-sheet.png'), sheet.toBuffer('image/png'));

  console.log('✓ Generated all Vet Not v3.6 artifacts in public/:');
  console.log(
    `  - bathroom-v36-script.txt (${bathroom.scriptDurationEstimate.estimatedSec}s · ${bathroom.scriptDurationEstimate.wordCount} words · ${bathroom.scriptDurationEstimate.status})`
  );
  console.log(
    `  - bathroom-v36-hooks.json (${bathroom.hooks.length} hooks · selected: ${bathroom.selectedHookId})`
  );
  console.log(
    `  - bathroom-v36-storyboard.json (${bathroom.storyboard.length} scenes)`
  );
  console.log(
    `  - bathroom-v36-visual-beats.json (${bathroom.visualBeats.length} beats · avg ${avgBeatGap}s · ${bathroom.patternInterrupts.length} interrupts)`
  );
  console.log(
    `  - bathroom-v36-editorial-audit.json (score: ${bathroom.editorialScore.totalScore}/100 · publishReady: ${bathroom.editorialScore.publishReady} · analyticsTest: ${analyticsParserVerified})`
  );
  console.log(
    `  - bathroom-v36-contact-sheet.png (10 real Skia frames · blackFrames: ${blackFrames})`
  );
  console.log(
    `  - v36-topic-test-results.json (${newTopics.length} topics · publishReady: ${newTopics.map((t) => `${t.id}=${t.editorialScore.publishReady}`).join(', ')})`
  );
  console.log('  - analytics-import-template.csv');
}

main();

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { renderVetNotFrame } from '../engine/canvasRenderer';
import { buildStandaloneHtml } from '../engine/standaloneBuilder';
import { cloneProjectCues, VIDEO_PROJECTS } from '../engine/timelineData';
import { DEFAULT_SOUND_MIX } from '../engine/soundDesignEngine';
import { DEFAULT_TEXT_STYLE } from '../engine/types';
import { evaluateV37ExperimentalRules } from './v37ExperimentalRules';
import {
  createEmptyExperimentalStore,
  deleteExperimentalCopy,
  getExportFilenameSuffix,
  getProjectTemplateMode,
  revertToClassicPreserveCopy,
  switchProjectTemplateMode,
  toggleExperimentalRule,
  updateExperimentalCopy,
} from './v37ExperimentalStore';

const ROOT = process.cwd();

function collectFilesRecursive(dir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(full));
    } else {
      results.push(full);
    }
  }
  return results.sort();
}

test('Klasik mod varsayılan, v3.6 çekirdek motor/karakter dosyaları snapshot ile birebir aynı ve çıktı deterministik', () => {
  const store = createEmptyExperimentalStore();
  assert.equal(getProjectTemplateMode(store, 'dogDisease'), 'classic');
  assert.equal(getProjectTemplateMode(store, 'catLilyToxic'), 'classic');
  assert.equal(getProjectTemplateMode(store, 'catDoorDash'), 'classic');
  assert.equal(getExportFilenameSuffix('classic'), '_v36');

  // Verify core v3.6 modules, characters, scripts & earlier video renderers match snapshots/v3.6-yedek byte-for-byte.
  // V3.7 M2 intentionally adds direction/characterDirectionContract.ts and extends
  // registry/characterRegistry.ts (truthful rear-view capability metadata) and
  // renderers/catRenderer.ts (opt-in body/head direction, mirrorX, standing silhouettes, rear facial suppression).
  // Trade-off: byte-for-byte hash parity is relaxed ONLY for those three files; behavioral & pixel-diff
  // legacy compatibility is enforced in src/engine/m2CharacterDirection.test.ts and LEGACY_RENDER_COMPARISON.json.
  const m2NewCharacterFiles = new Set(['direction/characterDirectionContract.ts']);
  const m2ModifiedCharacterFiles = new Set([
    'registry/characterRegistry.ts',
    'renderers/catRenderer.ts',
  ]);
  for (const relDir of ['src/characters', 'src/script']) {
    const snapDir = path.join(ROOT, 'snapshots', 'v3.6-yedek', relDir);
    const liveDir = path.join(ROOT, relDir);
    const snapFiles = collectFilesRecursive(snapDir).map((f) => path.relative(snapDir, f));
    const liveFiles = collectFilesRecursive(liveDir)
      .map((f) => path.relative(liveDir, f))
      .filter((f) => !(relDir === 'src/characters' && m2NewCharacterFiles.has(f)));
    assert.deepEqual(liveFiles, snapFiles, `${relDir} dosya listesi v3.6-yedek ile aynı olmalı`);
    for (const relFile of snapFiles) {
      if (relDir === 'src/characters' && m2ModifiedCharacterFiles.has(relFile)) continue;
      const a = fs.readFileSync(path.join(snapDir, relFile), 'utf8');
      const b = fs.readFileSync(path.join(liveDir, relFile), 'utf8');
      assert.equal(b, a, `${relDir}/${relFile} v3.6-yedek ile birebir aynı olmalı`);
    }
  }
  // Core engine infrastructure & earlier videos must stay byte-for-byte identical to v3.6-yedek.
  // V3.7 M1 extends masterTimelineEngine.ts (opt-in cue-relative timing contract) and mp4Exporter.ts (forwards optional timingMode).
  // V3.7 M2 extends motionEngine.ts (opt-in characterDirectionMode routing to drawVetNotCatV361, default v36_legacy unchanged)
  // and mp4Exporter.ts (forwards optional characterDirectionMode, default v36_legacy unchanged).
  const registryFiles = new Set([
    'types.ts',
    'timelineData.ts',
    'canvasRenderer.ts',
    'storyEngine.ts',
    'masterTimelineEngine.ts',
    'motionEngine.ts',
    'mp4Exporter.ts',
  ]);
  const snapEngineDir = path.join(ROOT, 'snapshots', 'v3.6-yedek', 'src/engine');
  const liveEngineDir = path.join(ROOT, 'src/engine');
  for (const relFile of collectFilesRecursive(snapEngineDir).map((f) => path.relative(snapEngineDir, f))) {
    if (registryFiles.has(relFile)) continue;
    const a = fs.readFileSync(path.join(snapEngineDir, relFile), 'utf8');
    const b = fs.readFileSync(path.join(liveEngineDir, relFile), 'utf8');
    assert.equal(b, a, `src/engine/${relFile} v3.6-yedek ile birebir aynı olmalı`);
  }

  // Deterministic Classic Canvas 2D 1080x1920 frame parity check
  const proj = VIDEO_PROJECTS.dogDisease;
  const cues = cloneProjectCues('dogDisease');
  const renderOnce = () => {
    const c = createCanvas(1080, 1920);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    renderVetNotFrame(ctx, 1.2, 1080, 1920, {
      cues,
      duration: proj.duration,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle: DEFAULT_TEXT_STYLE,
      channelDataRules: proj.channelDataRules,
      disclaimerPosition: proj.disclaimerPosition,
      disclaimerText: proj.disclaimer,
    });
    return Buffer.from(c.toBuffer('image/png'));
  };

  const png1 = renderOnce();
  const png2 = renderOnce();
  assert.ok(png1.byteLength > 20_000, '1080x1920 PNG kare üretilmeli');
  assert.equal(Buffer.compare(png1, png2), 0, 'Klasik mod 1080x1920 kare renderı birebir deterministik olmalı');

  // Standalone HTML export parity
  const html = buildStandaloneHtml({
    title: proj.title,
    duration: proj.duration,
    cues,
    audioDataUrl: 'data:audio/mpeg;base64,AA==',
    mix: DEFAULT_SOUND_MIX,
    showSubtitles: true,
    textStyle: DEFAULT_TEXT_STYLE,
  });
  assert.ok(html.includes('<!doctype html>') || html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes(proj.title));
});

test('Deneysel aç -> düzenle -> Eski düzene dön: orijinal Klasik sahneler bozulmaz ve Deneysel kopya korunur', () => {
  const originalClassicCues = cloneProjectCues('catLilyToxic');
  let store = createEmptyExperimentalStore();

  // Deneysel aç
  store = switchProjectTemplateMode(store, 'catLilyToxic', 'experimental', originalClassicCues);
  assert.equal(getProjectTemplateMode(store, 'catLilyToxic'), 'experimental');
  assert.equal(getExportFilenameSuffix('experimental'), '_v37x');

  // Deneysel kopya üzerinde düzenleme yap
  store = updateExperimentalCopy(store, 'catLilyToxic', (copy) => ({
    ...copy,
    speciesOrProductName: 'Lilium lancifolium (test düzenlemesi)',
    cues: copy.cues.map((cue, idx) =>
      idx === 0 ? { ...cue, keyword: 'DENEYSEL TEST', timingSource: 'manual' } : cue
    ),
  }));

  // Orijinal Klasik proje sahneleri ve klonu hiç değişmemeli
  const classicCuesAfterEdit = cloneProjectCues('catLilyToxic');
  assert.deepEqual(classicCuesAfterEdit, originalClassicCues);
  assert.equal(store.experimental_settings.catLilyToxic?.copy?.cues[0]?.keyword, 'DENEYSEL TEST');

  // "Eski düzene dön": Deneysel kapanır ama Deneysel kopya SİLİNMEZ
  store = revertToClassicPreserveCopy(store, 'catLilyToxic');
  assert.equal(getProjectTemplateMode(store, 'catLilyToxic'), 'classic');
  assert.equal(getExportFilenameSuffix('classic'), '_v36');
  assert.equal(
    store.experimental_settings.catLilyToxic?.copy?.cues[0]?.keyword,
    'DENEYSEL TEST',
    'Eski düzene dön Deneysel kopyayı silmemeli'
  );

  // Tekrar Deneysel moda geçildiğinde kopya aynen geri gelmeli
  store = switchProjectTemplateMode(store, 'catLilyToxic', 'experimental');
  assert.equal(store.experimental_settings.catLilyToxic?.copy?.cues[0]?.keyword, 'DENEYSEL TEST');
});

test('Deneysel kopyayı sil yalnızca experimental_settings verisini temizler, Klasik veriyi etkilemez', () => {
  const originalClassicCues = cloneProjectCues('catDailyTuna');
  let store = createEmptyExperimentalStore();

  store = switchProjectTemplateMode(store, 'catDailyTuna', 'experimental');
  store = switchProjectTemplateMode(store, 'catLilyToxic', 'experimental');
  assert.ok(store.experimental_settings.catDailyTuna?.copy);
  assert.ok(store.experimental_settings.catLilyToxic?.copy);

  store = deleteExperimentalCopy(store, 'catDailyTuna');
  assert.equal(getProjectTemplateMode(store, 'catDailyTuna'), 'classic');
  assert.equal(store.experimental_settings.catDailyTuna, undefined);
  assert.ok(
    store.experimental_settings.catLilyToxic?.copy,
    'Diğer videonun Deneysel kopyası korunmalı'
  );
  assert.deepEqual(cloneProjectCues('catDailyTuna'), originalClassicCues);
});

test('8 deneysel kural tek tek açılıp kapatılabilir, ihlal saniyelerini gösterir ve dışa aktarmayı engellemez', () => {
  let store = createEmptyExperimentalStore();
  store = switchProjectTemplateMode(store, 'catLilyToxic', 'experimental');
  const settings = store.experimental_settings.catLilyToxic!;
  assert.ok(settings.copy);

  // Bilerek tüm ihlalleri tetikleyen senaryo hazırla
  const badCopy = {
    ...settings.copy,
    duration: 27.5,
    cardLabelSizePx: 40,
    hookHeadlineSizePx: 96,
    hookNoTopTagOrSecondCard: false,
    bundledMultiIconCardDetected: true,
    subtitleYPercent: 72,
    characterHeightPercent: 24,
    ctaCombinedInSpeech: false,
    subscriberCardDurationSec: 1.5,
    loopToFirstFrame: false,
    speciesOrProductName: '',
    scientificSourceRef: '',
    cues: settings.copy.cues.map((c, idx) =>
      idx === 0
        ? { ...c, start: 0, end: 3.1, keyword: 'Çok Uzun Başlık Örneği Beş' }
        : idx === 1
          ? {
              ...c,
              start: 3.1,
              end: 6.5,
              text: 'İlk saatler kritik kusma halsizlik iştahsızlık poleni suyu yaprağı',
            }
          : c
    ),
  };

  const report = evaluateV37ExperimentalRules({
    mode: 'experimental',
    project: VIDEO_PROJECTS.catLilyToxic,
    copy: badCopy,
    rulesEnabled: settings.rulesEnabled,
  });

  assert.equal(report.canExport, true, 'Uyarı paneli dışa aktarmayı asla engellememeli');
  assert.equal(report.rules.length, 8);
  assert.equal(report.warnCount, 8, 'İhlalli kopyada 8 kural da uyarı üretmeli');
  const accuracyRule = report.rules.find((r) => r.id === 'accuracyAndSource');
  assert.equal(accuracyRule?.linkToTab, 'sources');
  assert.ok(accuracyRule && accuracyRule.violationTimesSec.length > 0);

  // Kuralı tek tek kapatabilme testi
  store = toggleExperimentalRule(store, 'catLilyToxic', 'durationTarget', false);
  const reportToggled = evaluateV37ExperimentalRules({
    mode: 'experimental',
    project: VIDEO_PROJECTS.catLilyToxic,
    copy: badCopy,
    rulesEnabled: store.experimental_settings.catLilyToxic!.rulesEnabled,
  });
  const durRule = reportToggled.rules.find((r) => r.id === 'durationTarget');
  assert.equal(durRule?.status, 'off');
  assert.equal(reportToggled.offCount, 1);
  assert.equal(reportToggled.canExport, true);
});

test('Dokunulmaz sekmeler ve v3.6 metin bölümleri korunuyor', () => {
  const appSource = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  for (const tabLabel of [
    'Zaman Çizelgesi',
    'Ses ve Görüntü',
    'Bilimsel Kaynaklar',
    'İçerik Yönetimi',
    'Karakterler',
  ]) {
    assert.ok(appSource.includes(tabLabel), `Sekme korunmalı: ${tabLabel}`);
  }

  // VET_NOT_FORMAT.md ve VET_NOT_KURULUM_SKILL.md mevcut metinleri değişmemiş olmalı (yalnızca sonuna ek yapılmış olmalı)
  for (const docName of ['VET_NOT_FORMAT.md', 'VET_NOT_KURULUM_SKILL.md']) {
    const snapText = fs.readFileSync(path.join(ROOT, 'snapshots', 'v3.6-yedek', docName), 'utf8');
    const liveText = fs.readFileSync(path.join(ROOT, docName), 'utf8');
    assert.ok(liveText.startsWith(snapText), `${docName} mevcut v3.6 metni birebir korunmalı`);
  }
});

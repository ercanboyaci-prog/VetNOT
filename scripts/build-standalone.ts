import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { runQualityControl } from '../src/engine/qualityControlEngine.ts';
import { buildStandaloneHtml } from '../src/engine/standaloneBuilder.ts';
import { cloneProjectCues, VIDEO_PROJECTS } from '../src/engine/timelineData.ts';
import type { VideoProjectId } from '../src/engine/types.ts';
import { VET_NOT_PRODUCTION_PRESET } from '../src/engine/vetNotPreset.ts';

/**
 * Vet Not v3.0 — Tek Dosya (Offline) HTML Üretim & Otomatik Kalite Kontrol Komut Dosyası
 *
 * Kullanım:
 *   npm run build:html                  -> Tüm kayıtlı videoları üretir, vm.Script & QC JSON raporu oluşturur
 *   npm run build:html -- --id=bathroom -> Sadece seçili videoyu üretir ve doğrular
 */
function parseTargetIds(): VideoProjectId[] {
  const allIds = Object.keys(VIDEO_PROJECTS) as VideoProjectId[];
  const arg = process.argv.find((a) => a.startsWith('--id='));
  if (!arg) return allIds;
  const requested = arg.slice('--id='.length) as VideoProjectId;
  if (!allIds.includes(requested)) {
    throw new Error(`Geçersiz video id: "${requested}". Mevcutlar: ${allIds.join(', ')}`);
  }
  return [requested];
}

function main() {
  const targetIds = parseTargetIds();
  const publicDir = path.resolve(process.cwd(), 'public');

  console.log(
    `[Vet Not v${VET_NOT_PRODUCTION_PRESET.version}] ${VET_NOT_PRODUCTION_PRESET.format.aspectRatio} · ${VET_NOT_PRODUCTION_PRESET.format.width}x${VET_NOT_PRODUCTION_PRESET.format.height} @ ${VET_NOT_PRODUCTION_PRESET.format.fps}fps · Altyazı: ${VET_NOT_PRODUCTION_PRESET.subtitles.defaultMode} (${VET_NOT_PRODUCTION_PRESET.subtitles.fontSizeRangePx[0]}–${VET_NOT_PRODUCTION_PRESET.subtitles.fontSizeRangePx[1]}px)`
  );

  for (const id of targetIds) {
    const spec = VIDEO_PROJECTS[id];
    const audioPath = path.join(publicDir, spec.audioUrl.replace(/^\/+/, ''));
    if (!fs.existsSync(audioPath)) {
      throw new Error(`Ses dosyası bulunamadı: ${audioPath}`);
    }
    const mp3 = fs.readFileSync(audioPath);
    const cues = cloneProjectCues(id, spec.duration);
    const html = buildStandaloneHtml({
      title: spec.title,
      duration: spec.duration,
      cues,
      audioDataUrl: `data:audio/mpeg;base64,${mp3.toString('base64')}`,
      mix: VET_NOT_PRODUCTION_PRESET.audio.mix,
      showSubtitles: VET_NOT_PRODUCTION_PRESET.subtitles.enabledByDefault,
      textStyle: VET_NOT_PRODUCTION_PRESET.textStyle,
    });

    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    if (!scriptMatch) {
      throw new Error(`Gömülü <script> bloğu bulunamadı: ${spec.slug}`);
    }
    let syntaxOk = false;
    try {
      new vm.Script(scriptMatch[1], { filename: `${spec.slug}.js` });
      syntaxOk = true;
    } catch (err) {
      syntaxOk = false;
      throw err;
    }

    const outPath = path.join(publicDir, `${spec.slug}.html`);
    fs.writeFileSync(outPath, html, 'utf8');
    const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
    const frames = Math.ceil(spec.duration * VET_NOT_PRODUCTION_PRESET.format.fps);

    // Run v3.0 automated 15-point quality control & save structured JSON report
    const report = runQualityControl(
      { ...spec, cues },
      {
        offlineHtmlVerified: syntaxOk,
        syntaxVerified: syntaxOk,
        textScale: VET_NOT_PRODUCTION_PRESET.textStyle.textScale,
      }
    );
    const reportName = `qc-report-${id}.json`;
    const reportPath = path.join(publicDir, reportName);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');

    console.log(
      `  ✓ ${spec.slug}.html (${spec.duration.toFixed(2)} sn · ${frames} kare · ${sizeKb} KB)`
    );
    console.log(
      `    QC [${reportName}]: ${report.summary.passed}/${report.summary.total} geçti · ${report.summary.warnings} uyarı · ${report.summary.failed} hata · Hook: ${report.hookType} · Loop: ${report.loopable ? 'açık' : 'kapalı'}`
    );
  }
}

main();

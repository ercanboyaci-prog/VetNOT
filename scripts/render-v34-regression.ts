import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { ALL_BRAND_ICONS } from '../src/engine/brandIcons';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import { ALL_ANATOMY_STRUCTURES, ALL_MOTION_GRAPHICS } from '../src/engine/scientificGraphics';
import { BATHROOM_PHRASE_CUES } from '../src/engine/timelineData';
import { DEFAULT_TEXT_STYLE } from '../src/engine/types';
import { getVisualCacheStats, resetVisualCacheStats } from '../src/engine/visualStyleEngine';

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = 47.568938;
const AUDIO_PATH = resolve(
  'public/assets/aistudio/ElevenLabs_2026-12-05T06_37_20_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_fb7681c1.mp3'
);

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

function sceneAt(t: number): string {
  const cue =
    BATHROOM_PHRASE_CUES.find((c) => t >= c.start && t < c.end) ??
    BATHROOM_PHRASE_CUES[BATHROOM_PHRASE_CUES.length - 1];
  return cue.sceneId;
}

function renderRealCanvas(t: number) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const t0 = performance.now();
  renderVetNotFrame(ctx, t, W, H, {
    duration: DURATION,
    cues: BATHROOM_PHRASE_CUES,
    showSubtitles: true,
    showSafeGuides: false,
    textStyle: DEFAULT_TEXT_STYLE,
  });
  const ms = Number((performance.now() - t0).toFixed(2));
  return { canvas, ms };
}

function computePixelDiffPct(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let diff = 0;
  const step = 16;
  const total = Math.floor(a.length / step);
  for (let i = 0; i < a.length; i += step) {
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 18) {
      diff++;
    }
  }
  return Number(((diff / Math.max(1, total)) * 100).toFixed(2));
}

function computeMeanLuma(data: Uint8ClampedArray): number {
  let sum = 0;
  let n = 0;
  for (let i = 0; i < data.length; i += 64) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    n++;
  }
  return Number((sum / Math.max(1, n)).toFixed(1));
}

async function renderAllPngs() {
  resetVisualCacheStats();
  const keyDir = resolve('public/bathroom-v34-keyframes');
  const motionDir = resolve('public/bathroom-v34-motion-audit');
  mkdirSync(keyDir, { recursive: true });
  mkdirSync(motionDir, { recursive: true });

  const keyTimes = [
    0.0, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 5.0, 10.0, 15.0, 20.0, 25.0, 30.0, 35.0, 40.0, 45.0, 47.56,
  ];

  const cols = 6;
  const rows = 3;
  const thumbW = 270;
  const thumbH = 480;
  const headerH = 40;
  const pad = 16;
  const sheetW = cols * thumbW + (cols + 1) * pad;
  const sheetH = 72 + rows * (thumbH + headerH) + (rows + 1) * pad;
  const sheet = createCanvas(sheetW, sheetH);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#0B2F3A';
  sctx.fillRect(0, 0, sheetW, sheetH);
  sctx.fillStyle = '#FFF8E6';
  sctx.font = 'bold 28px "Segoe UI"';
  sctx.textBaseline = 'middle';
  sctx.fillText('VET NOT v3.4 — BATHROOM CONTACT SHEET (17 REAL SKIA PNG FRAMES · 1080x1920)', pad, 38);

  const keyStats: Array<{ t: number; sceneId: string; meanLuma: number; isBlack: boolean; renderMs: number }> = [];
  for (let i = 0; i < keyTimes.length; i++) {
    const t = keyTimes[i];
    const sid = sceneAt(t);
    const { canvas: frame, ms } = renderRealCanvas(t);
    const fname = `frame_${String(i + 1).padStart(2, '0')}_${t.toFixed(2)}s_${sid}.png`;
    writeFileSync(resolve(keyDir, fname), frame.toBuffer('image/png'));
    const luma = computeMeanLuma(frame.getContext('2d').getImageData(0, 0, W, H).data);
    keyStats.push({ t, sceneId: sid, meanLuma: luma, isBlack: luma < 12, renderMs: ms });

    const col = i % cols;
    const row = Math.floor(i / cols);
    const dx = pad + col * (thumbW + pad);
    const dy = 72 + pad + row * (thumbH + headerH + pad);
    sctx.fillStyle = '#0F766E';
    sctx.fillRect(dx, dy, thumbW, headerH);
    sctx.fillStyle = '#FBBF24';
    sctx.font = 'bold 16px "Segoe UI"';
    sctx.fillText(`${t.toFixed(2)}s · ${sid.replace(/_/g, ' ')}`, dx + 8, dy + headerH / 2);
    sctx.drawImage(frame, dx, dy + headerH, thumbW, thumbH);
  }
  writeFileSync(resolve('public/bathroom-v34-contact-sheet.png'), sheet.toBuffer('image/png'));
  console.log('✓ Saved public/bathroom-v34-contact-sheet.png');

  const strips: Array<{ id: string; label: string; times: number[] }> = [
    { id: '01_t1_hook_door_ik', label: 'T1 Hook Kapı Kolu IK & Kedi Tepkisi', times: [0.1, 0.85, 1.65, 2.55, 3.35] },
    { id: '02_t3_salon_bolge_haritasi', label: 'T3 Salon & Bölge Haritası + Koku', times: [8.4, 10.2, 11.1, 12.6] },
    { id: '03_t4_koridor_takip', label: 'T4 Katmanlı Koridor & Takip Kamerası', times: [13.8, 15.5, 16.9, 17.55] },
    { id: '04_t5_pencere_isigi_sevme', label: 'T5 Pencere Işığı & Ön Plan Sevme IK', times: [18.1, 19.6, 21.5, 23.4] },
    { id: '05_t6_fayans_termal_liedown', label: 'T6 Fayans, Termal Harita & LieDown', times: [25.4, 26.4, 27.1, 28.2] },
    { id: '06_t6b_musluk_su_temasi', label: 'T6B Kuva Musluk & Ağız-Su Teması', times: [29.6, 30.7, 31.5, 32.5] },
    { id: '07_t9_klinik_kapanis_loop', label: 'T9 Veteriner Kliniği & T1 Loop', times: [43.8, 45.2, 46.85, 47.55] },
  ];

  const stripMetrics: Array<{ id: string; label: string; times: number[]; stepDiffsPct: number[] }> = [];
  for (const st of strips) {
    const dir = resolve(motionDir, st.id);
    mkdirSync(dir, { recursive: true });
    const cvs = st.times.map((t) => renderRealCanvas(t).canvas);
    const datas = cvs.map((cv) => cv.getContext('2d').getImageData(0, 0, W, H).data);
    const diffs: number[] = [];
    for (let k = 0; k < datas.length - 1; k++) {
      diffs.push(computePixelDiffPct(datas[k], datas[k + 1]));
    }
    const tw = 310;
    const th = 550;
    const sw = st.times.length * tw + (st.times.length + 1) * 12;
    const sh = 52 + th + 14;
    const sc = createCanvas(sw, sh);
    const sctx2 = sc.getContext('2d');
    sctx2.fillStyle = '#0B2F3A';
    sctx2.fillRect(0, 0, sw, sh);
    sctx2.fillStyle = '#FFF8E6';
    sctx2.font = 'bold 22px "Segoe UI"';
    sctx2.textBaseline = 'middle';
    sctx2.fillText(`v3.4 · ${st.label}`, 14, 26);

    for (let k = 0; k < st.times.length; k++) {
      writeFileSync(resolve(dir, `f${k + 1}_${st.times[k].toFixed(2)}s.png`), cvs[k].toBuffer('image/png'));
      const dx = 12 + k * (tw + 12);
      sctx2.drawImage(cvs[k], dx, 52, tw, th);
      sctx2.fillStyle = 'rgba(11,47,58,0.88)';
      sctx2.fillRect(dx, 52, 118, 28);
      sctx2.fillStyle = '#FBBF24';
      sctx2.font = 'bold 15px "Segoe UI"';
      sctx2.fillText(`${st.times[k].toFixed(2)}s`, dx + 8, 66);
    }
    writeFileSync(resolve(motionDir, `${st.id}_strip.png`), sc.toBuffer('image/png'));
    stripMetrics.push({ id: st.id, label: st.label, times: st.times, stepDiffsPct: diffs });
    console.log(`✓ Strip ${st.id}: diffs=${diffs.join('%, ')}%`);
  }

  // Side-by-side BEFORE (v3.3.1) vs AFTER (v3.4) across 8 major scenes
  const pairs: Array<{ label: string; v331File: string; v34Time: number }> = [
    { label: 'T1 · 1.00s (Kapı & Işık)', v331File: 'public/bathroom-v331-keyframes/frame_03_1.00s_T1_DOOR_PEEK.png', v34Time: 1.0 },
    { label: 'T2 · 5.00s (Kapı Altı Pati)', v331File: 'public/bathroom-v331-keyframes/frame_08_5.00s_T2_THREE_INSTINCTS.png', v34Time: 5.0 },
    { label: 'T3 · 10.00s (Salon & Harita)', v331File: 'public/bathroom-v331-keyframes/frame_09_10.00s_T3_TERRITORY_HOME.png', v34Time: 10.0 },
    { label: 'T5 · 20.00s (Pencere & Sevme)', v331File: 'public/bathroom-v331-keyframes/frame_11_20.00s_T5_SOCIAL_BOND.png', v34Time: 20.0 },
    { label: 'T6 · 27.10s (Fayans & Termal)', v331File: 'public/bathroom-v331-motion-audit/04_t6_stretch_liedown/f3_27.10s.png', v34Time: 27.1 },
    { label: 'T6B · 31.50s (Musluk & Su)', v331File: 'public/bathroom-v331-motion-audit/05_t6b_musluk_su_icme/f3_31.50s.png', v34Time: 31.5 },
    { label: 'T8 · 40.00s (Klinik Uyarı)', v331File: 'public/bathroom-v331-keyframes/frame_15_40.00s_T8_WATCH_CHANGES.png', v34Time: 40.0 },
    { label: 'T9 · 45.00s (Vet Kliniği)', v331File: 'public/bathroom-v331-keyframes/frame_16_45.00s_T9_VET_CLOSING.png', v34Time: 45.0 },
  ];

  const pw = 250;
  const ph = 444;
  const cmpCols = 4;
  const cmpRows = 2;
  const pairGap = 6;
  const cellW = pw * 2 + pairGap;
  const cellH = 38 + ph;
  const cp = 14;
  const cmpCanvas = createCanvas(cmpCols * cellW + (cmpCols + 1) * cp, 72 + cmpRows * cellH + (cmpRows + 1) * cp);
  const cctx = cmpCanvas.getContext('2d');
  cctx.fillStyle = '#0B2F3A';
  cctx.fillRect(0, 0, cmpCanvas.width, cmpCanvas.height);
  cctx.fillStyle = '#FFF8E6';
  cctx.font = 'bold 28px "Segoe UI"';
  cctx.textBaseline = 'middle';
  cctx.fillText('VET NOT — VISUAL REGRESSION COMPARISON (SOL: v3.3.1  |  SAĞ: v3.4)', cp, 38);

  const pairDiffs: Array<{ label: string; timeSec: number; diffVsV331Pct: number | null }> = [];
  for (let i = 0; i < pairs.length; i++) {
    const pr = pairs[i];
    const col = i % cmpCols;
    const row = Math.floor(i / cmpCols);
    const x0 = cp + col * (cellW + cp);
    const y0 = 72 + cp + row * (cellH + cp);

    cctx.fillStyle = '#0F766E';
    cctx.fillRect(x0, y0, cellW, 38);
    cctx.fillStyle = '#FBBF24';
    cctx.font = 'bold 17px "Segoe UI"';
    cctx.fillText(`${pr.label}  [v3.3.1 → v3.4]`, x0 + 8, y0 + 19);

    const { canvas: afterCv } = renderRealCanvas(pr.v34Time);
    let diffPct: number | null = null;
    if (existsSync(resolve(pr.v331File))) {
      const beforeImg = await loadImage(resolve(pr.v331File));
      cctx.drawImage(beforeImg, x0, y0 + 38, pw, ph);
      const tmp = createCanvas(W, H);
      const tctx = tmp.getContext('2d');
      tctx.drawImage(beforeImg, 0, 0, W, H);
      diffPct = computePixelDiffPct(
        tctx.getImageData(0, 0, W, H).data,
        afterCv.getContext('2d').getImageData(0, 0, W, H).data
      );
    }
    cctx.drawImage(afterCv, x0 + pw + pairGap, y0 + 38, pw, ph);
    pairDiffs.push({ label: pr.label, timeSec: pr.v34Time, diffVsV331Pct: diffPct });

    cctx.fillStyle = 'rgba(100,116,139,0.92)';
    cctx.fillRect(x0 + 6, y0 + 44, 68, 22);
    cctx.fillStyle = '#FFFFFF';
    cctx.font = 'bold 12px "Segoe UI"';
    cctx.fillText('v3.3.1', x0 + 15, y0 + 55);

    cctx.fillStyle = 'rgba(34,197,94,0.94)';
    cctx.fillRect(x0 + pw + pairGap + 6, y0 + 44, 58, 22);
    cctx.fillStyle = '#0B2F3A';
    cctx.fillText('v3.4', x0 + pw + pairGap + 18, y0 + 55);
  }
  writeFileSync(resolve('public/bathroom-v331-v34-comparison.png'), cmpCanvas.toBuffer('image/png'));
  console.log('✓ Saved public/bathroom-v331-v34-comparison.png');

  const avgRenderMs = Number(
    (keyStats.reduce((acc, s) => acc + s.renderMs, 0) / Math.max(1, keyStats.length)).toFixed(2)
  );
  const maxRenderMs = Number(Math.max(...keyStats.map((s) => s.renderMs)).toFixed(2));
  const blackFrames = keyStats.filter((s) => s.isBlack).length;

  return { keyStats, stripMetrics, pairDiffs, avgRenderMs, maxRenderMs, blackFrames };
}

async function exportMp4() {
  const outMp4 = resolve('public/bathroom-v34-final.mp4');
  const totalFrames = Math.ceil(DURATION * FPS);
  console.log(`Rendering ${totalFrames} real Skia frames (1080x1920 @ 30fps) to ${outMp4}...`);
  const tStart = performance.now();

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgba',
      '-s', `${W}x${H}`,
      '-r', String(FPS),
      '-i', 'pipe:0',
      '-i', AUDIO_PATH,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '20',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let errTail = '';
  ff.stderr.on('data', (c) => { errTail = (errTail + c.toString()).slice(-800); });

  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  for (let f = 0; f < totalFrames; f++) {
    const t = Math.min(DURATION, f / FPS);
    renderVetNotFrame(ctx as unknown as CanvasRenderingContext2D, t, W, H, {
      duration: DURATION,
      cues: BATHROOM_PHRASE_CUES,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle: DEFAULT_TEXT_STYLE,
    });
    const raw = Buffer.from(ctx.getImageData(0, 0, W, H).data.buffer);
    if (!ff.stdin.write(raw)) {
      await new Promise<void>((res) => ff.stdin.once('drain', res));
    }
    if ((f + 1) % 300 === 0 || f === totalFrames - 1) {
      console.log(`  MP4 progress: ${f + 1}/${totalFrames} frames`);
    }
  }
  ff.stdin.end();
  await new Promise<void>((res, rej) => {
    ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}: ${errTail}`))));
  });
  const totalSec = Number(((performance.now() - tStart) / 1000).toFixed(2));
  console.log(`✓ Saved ${outMp4} in ${totalSec}s`);
  return { totalFrames, totalSec, effectiveFps: Number((totalFrames / Math.max(0.1, totalSec)).toFixed(1)) };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const pngRes = args.has('--mp4-only') ? null : await renderAllPngs();
  const mp4Res = args.has('--mp4') || args.has('--mp4-only') ? await exportMp4() : null;

  if (pngRes) {
    const audit = {
      engineVersion: '3.4',
      videoId: 'bathroom',
      generatedAt: new Date().toISOString(),
      resolution: `${W}x${H}`,
      fps: FPS,
      durationSec: DURATION,
      renderBackend: '@napi-rs/canvas (native Skia Canvas 2D)',
      browserAutomationStatus: 'NOT_TESTED',
      browserAutomationNote: 'Chromium / Chrome / Playwright is not installed in this container; real pixel rasterization verified via native Skia Canvas 2D.',
      systemsAdded: {
        visualStyleEngine: ['applyCentralStroke', 'resolveStrokeWidth', 'ambientLight', 'windowLight', 'softDirectionalLight', 'contactShadow', 'softCastShadow', 'subtleHighlight', 'Path2D cache', 'static offscreen layer cache'],
        brandIconsCount: ALL_BRAND_ICONS.length,
        motionGraphicsCount: ALL_MOTION_GRAPHICS.length,
        anatomyStructuresCount: ALL_ANATOMY_STRUCTURES.length,
        environmentAssetCategories: ['home', 'bathroom', 'petEquipment', 'vetClinic'],
        characterPolish: ['cat cel-shading & iris ring & fixed left+right whiskers', 'human sweater ribs/cuffs/folds & thumb contour & hair shine', 'new drawAnimatedVetNotVet clinical rig'],
      },
      connectedInBathroomRender: [
        'T1: architectural drawDoorwayAsset + windowLight + closer focusZoom + question brand icon + preserved 5-stage doorHandle IK',
        'T2: lowAngle close-up + perspective tiles + aluminum threshold + beveled door slab + woven bathmat',
        'T3: sunlit curtained arched window + plush sofa + animated Territory Floorplan Map + scentParticles',
        'T4: layered hallway (wainscoting, dual frames, cabinet, plant) + followCharacter + neuralSignal attention link + doorHandle IK',
        'T5: sunlit arched window + softDirectionalLight + DynamicLayerQueue foreground petting IK + heart icons + purr soundWave',
        'T6: beveled subway ceramic wainscoting + framed mirror + layered towel rack + temperatureMap + thermometer badge + stretch/lieDown',
        'T6B: upgraded drawSinkAndFaucetAsset (aerator, lever, drain, soap) + refined 508px mouth-water stream contact & splash droplets',
        'T7: warm sunlit window + balanced soft mint halo + smiling owner & slow-blinking cat + heart icon',
        'T8: Feline Grimace discomfort cat + vocal soundWave + warningPulse + warning brand icon',
        'T9: full vet clinic (cabinet, live ECG patientMonitor, examLamp, examTable anchor) + drawAnimatedVetNotVet + safe zone + seamless T1 loop',
      ],
      performance: {
        avgKeyframeRenderMs: pngRes.avgRenderMs,
        maxKeyframeRenderMs: pngRes.maxRenderMs,
        blackKeyframes: pngRes.blackFrames,
        cacheStats: getVisualCacheStats(),
        mp4Export: mp4Res,
      },
      keyframeMetrics: pngRes.keyStats,
      motionStripMetrics: pngRes.stripMetrics,
      comparisonVsV331: pngRes.pairDiffs,
      preservedWarnings: [
        {
          id: 'subtitle_audio_sync',
          status: 'warn',
          metric: 'estimated_word_fallback',
          detail: 'ElevenLabs kelime-seviyesi alignment JSON mevcut olmadığı için kelime içi vurgu tahmini Türkçe hece ağırlığıyla çalışır (doğrulanmış kelime hizalaması değildir).',
        },
        {
          id: 'duration_target',
          status: 'warn',
          metric: `${DURATION.toFixed(2)}s`,
          detail: 'Orijinal ElevenLabs ses hızı (1.0x) korunmuştur; süre 48 sn üst sınırı içinde ancak normal davranış ideal hedefi (35–42 sn) üzerindedir.',
        },
      ],
      notTested: [
        'Headless Chromium / Playwright live browser playback',
        'Unrendered anatomical structures outside bathroom (urinary archive kept untouched)',
      ],
    };
    writeFileSync(resolve('public/bathroom-v34-visual-audit.json'), JSON.stringify(audit, null, 2), 'utf8');
    console.log('✓ Saved public/bathroom-v34-visual-audit.json');
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

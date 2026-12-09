import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import { BATHROOM_PHRASE_CUES } from '../src/engine/timelineData';
import { DEFAULT_TEXT_STYLE } from '../src/engine/types';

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
  renderVetNotFrame(ctx, t, W, H, {
    duration: DURATION,
    cues: BATHROOM_PHRASE_CUES,
    showSubtitles: true,
    showSafeGuides: false,
    textStyle: DEFAULT_TEXT_STYLE,
  });
  return canvas;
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
  const keyDir = resolve('public/bathroom-v331-keyframes');
  const motionDir = resolve('public/bathroom-v331-motion-audit');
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
  sctx.fillText('VET NOT v3.3.1 — BATHROOM CONTACT SHEET (17 REAL SKIA PNG FRAMES · 1080x1920)', pad, 38);

  const keyStats: Array<{ t: number; sceneId: string; meanLuma: number; isBlack: boolean }> = [];
  for (let i = 0; i < keyTimes.length; i++) {
    const t = keyTimes[i];
    const sid = sceneAt(t);
    const frame = renderRealCanvas(t);
    const fname = `frame_${String(i + 1).padStart(2, '0')}_${t.toFixed(2)}s_${sid}.png`;
    writeFileSync(resolve(keyDir, fname), frame.toBuffer('image/png'));
    const luma = computeMeanLuma(frame.getContext('2d').getImageData(0, 0, W, H).data);
    keyStats.push({ t, sceneId: sid, meanLuma: luma, isBlack: luma < 12 });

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
  writeFileSync(resolve('public/bathroom-v331-contact-sheet.png'), sheet.toBuffer('image/png'));
  console.log('✓ Saved public/bathroom-v331-contact-sheet.png');

  // Densely sampled 4-frame interaction verification strips
  const strips: Array<{ id: string; label: string; times: number[] }> = [
    { id: '01_t1_kapi_tutma_kapatma', label: 'T1 Kapı Kolu Tutma & Kapatma (IK)', times: [0.1, 0.78, 1.65, 2.55, 3.35] },
    { id: '02_t4_takip_ve_kapi', label: 'T4 Takip Kamerası & Kapı Açma', times: [13.8, 15.5, 16.9, 17.55] },
    { id: '03_t5_on_plan_sevme', label: 'T5 Kediyi Sevme (Foreground IK Layer)', times: [18.1, 19.6, 21.5, 23.4] },
    { id: '04_t6_stretch_liedown', label: 'T6 Stretch -> LieDown (Pati Konturu)', times: [25.4, 26.4, 27.1, 28.2] },
    { id: '05_t6b_musluk_su_icme', label: 'T6B Musluktan Su İçme (Temas & Sıçrama)', times: [29.6, 30.7, 31.5, 32.5] },
    { id: '06_t7_kadraj_dengesi', label: 'T7 Güven Özeti (Smart Framing)', times: [33.5, 35.0, 36.8] },
    { id: '07_t9_kapanis_ve_loop', label: 'T9 Kapanış Safe Zone & Loop', times: [44.2, 45.6, 46.85, 47.55] },
  ];

  const stripMetrics: Array<{ id: string; label: string; times: number[]; stepDiffsPct: number[] }> = [];
  for (const st of strips) {
    const dir = resolve(motionDir, st.id);
    mkdirSync(dir, { recursive: true });
    const cvs = st.times.map((t) => renderRealCanvas(t));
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
    sctx2.fillText(`v3.3.1 · ${st.label}`, 14, 26);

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

  // Side-by-side BEFORE (v3.3) vs AFTER (v3.3.1) visual regression comparison sheet
  const pairs: Array<{ label: string; v33File: string; v331Time: number }> = [
    { label: 'T1 · 1.00s (Kapı Kolu IK)', v33File: 'public/bathroom-v33-keyframes/frame_03_1.00s_T1_DOOR_PEEK.png', v331Time: 1.0 },
    { label: 'T4 · 17.30s (Mesafe & Kapı)', v33File: 'public/bathroom-v33-motion-audit/10_kamera_takip/end_17.30s.png', v331Time: 17.3 },
    { label: 'T5 · 20.00s (Ön Plan Sevme)', v33File: 'public/bathroom-v33-keyframes/frame_11_20.00s_T5_SOCIAL_BOND.png', v331Time: 20.0 },
    { label: 'T6 · 28.00s (LieDown Kontur)', v33File: 'public/bathroom-v33-motion-audit/08_kedinin_yere_uzanmasi/end_28.00s.png', v331Time: 28.0 },
    { label: 'T6B · 31.60s (Su Teması)', v33File: 'public/bathroom-v33-motion-audit/09_su_icme/mid_31.60s.png', v331Time: 31.6 },
    { label: 'T9 · 45.00s (Safe Zone)', v33File: 'public/bathroom-v33-keyframes/frame_16_45.00s_T9_VET_CLOSING.png', v331Time: 45.0 },
  ];

  const pw = 280;
  const ph = 498;
  const cmpCols = 3;
  const cmpRows = 2;
  const pairGap = 8;
  const cellW = pw * 2 + pairGap;
  const cellH = 38 + ph;
  const cp = 18;
  const cmpCanvas = createCanvas(cmpCols * cellW + (cmpCols + 1) * cp, 72 + cmpRows * cellH + (cmpRows + 1) * cp);
  const cctx = cmpCanvas.getContext('2d');
  cctx.fillStyle = '#0B2F3A';
  cctx.fillRect(0, 0, cmpCanvas.width, cmpCanvas.height);
  cctx.fillStyle = '#FFF8E6';
  cctx.font = 'bold 28px "Segoe UI"';
  cctx.textBaseline = 'middle';
  cctx.fillText('VET NOT — VISUAL REGRESSION COMPARISON (SOL: v3.3  |  SAĞ: v3.3.1)', cp, 38);

  for (let i = 0; i < pairs.length; i++) {
    const pr = pairs[i];
    const col = i % cmpCols;
    const row = Math.floor(i / cmpCols);
    const x0 = cp + col * (cellW + cp);
    const y0 = 72 + cp + row * (cellH + cp);

    cctx.fillStyle = '#0F766E';
    cctx.fillRect(x0, y0, cellW, 38);
    cctx.fillStyle = '#FBBF24';
    cctx.font = 'bold 18px "Segoe UI"';
    cctx.fillText(`${pr.label}   [v3.3  →  v3.3.1]`, x0 + 10, y0 + 19);

    if (existsSync(resolve(pr.v33File))) {
      const beforeImg = await loadImage(resolve(pr.v33File));
      cctx.drawImage(beforeImg, x0, y0 + 38, pw, ph);
    }
    const afterCv = renderRealCanvas(pr.v331Time);
    cctx.drawImage(afterCv, x0 + pw + pairGap, y0 + 38, pw, ph);

    // Corner tags
    cctx.fillStyle = 'rgba(239,68,68,0.88)';
    cctx.fillRect(x0 + 6, y0 + 44, 62, 24);
    cctx.fillStyle = '#FFFFFF';
    cctx.font = 'bold 13px "Segoe UI"';
    cctx.fillText('v3.3', x0 + 18, y0 + 56);

    cctx.fillStyle = 'rgba(34,197,94,0.92)';
    cctx.fillRect(x0 + pw + pairGap + 6, y0 + 44, 72, 24);
    cctx.fillStyle = '#0B2F3A';
    cctx.fillText('v3.3.1', x0 + pw + pairGap + 16, y0 + 56);
  }
  writeFileSync(resolve('public/bathroom-v33-v331-comparison.png'), cmpCanvas.toBuffer('image/png'));
  console.log('✓ Saved public/bathroom-v33-v331-comparison.png');

  writeFileSync(
    resolve('public/bathroom-v331-pixel-metrics.json'),
    JSON.stringify({ keyStats, stripMetrics }, null, 2),
    'utf8'
  );
}

async function exportMp4() {
  const outMp4 = resolve('public/bathroom-v331-final.mp4');
  const totalFrames = Math.ceil(DURATION * FPS);
  console.log(`Rendering ${totalFrames} real Skia frames (1080x1920 @ 30fps) to ${outMp4}...`);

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
  console.log(`✓ Saved ${outMp4}`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (!args.has('--mp4-only')) await renderAllPngs();
  if (args.has('--mp4') || args.has('--mp4-only')) await exportMp4();
}

main().catch((e) => { console.error(e); process.exit(1); });

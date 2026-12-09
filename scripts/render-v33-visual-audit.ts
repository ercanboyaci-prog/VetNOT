import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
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

// Register local system fonts (no external download) for crisp Turkish glyphs (ş,ğ,ı,İ,ö,ü,ç)
const fontCandidates: Array<[string, string]> = [
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Segoe UI'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Trebuchet MS'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Arial'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Verdana'],
  ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'DejaVu Sans'],
];
for (const [fp, alias] of fontCandidates) {
  if (existsSync(fp)) {
    GlobalFonts.registerFromPath(fp, alias);
  }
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
  let diffPixels = 0;
  const step = 16; // sample every 4th pixel (4 bytes * 4) for fast accurate stats
  const totalSampled = Math.floor(a.length / step);
  for (let i = 0; i < a.length; i += step) {
    const dr = Math.abs(a[i] - b[i]);
    const dg = Math.abs(a[i + 1] - b[i + 1]);
    const db = Math.abs(a[i + 2] - b[i + 2]);
    if (dr + dg + db > 18) diffPixels++;
  }
  return Number(((diffPixels / Math.max(1, totalSampled)) * 100).toFixed(2));
}

function computeMeanLuma(data: Uint8ClampedArray): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 64) {
    sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    count++;
  }
  return Number((sum / Math.max(1, count)).toFixed(1));
}

async function renderKeyframesAndMotion() {
  const keyDir = resolve('public/bathroom-v33-keyframes');
  const motionDir = resolve('public/bathroom-v33-motion-audit');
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
  sctx.fillText('VET NOT v3.3 — BATHROOM CONTACT SHEET (17 REAL SKIA PNG FRAMES · 1080x1920)', pad, 38);

  const keyStats: Array<{
    t: number;
    sceneId: string;
    file: string;
    meanLuma: number;
    isBlackFrame: boolean;
  }> = [];

  for (let i = 0; i < keyTimes.length; i++) {
    const t = keyTimes[i];
    const sid = sceneAt(t);
    const frame = renderRealCanvas(t);
    const fname = `frame_${String(i + 1).padStart(2, '0')}_${t.toFixed(2)}s_${sid}.png`;
    const fpath = resolve(keyDir, fname);
    writeFileSync(fpath, frame.toBuffer('image/png'));

    const imgData = frame.getContext('2d').getImageData(0, 0, W, H).data;
    const meanLuma = computeMeanLuma(imgData);
    keyStats.push({
      t,
      sceneId: sid,
      file: `bathroom-v33-keyframes/${fname}`,
      meanLuma,
      isBlackFrame: meanLuma < 12,
    });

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

  const sheetPath = resolve('public/bathroom-v33-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved contact sheet: ${sheetPath}`);

  // 11 required motion audit sequences (start / mid / end)
  const sequences: Array<{ id: string; label: string; times: [number, number, number] }> = [
    { id: '01_kedi_yurume', label: 'Kedi yürüme (T3)', times: [8.2, 9.2, 10.2] },
    { id: '02_kedi_kosma', label: 'Kedi koşma (T1)', times: [0.9, 1.45, 2.0] },
    { id: '03_kapi_kapatma', label: 'Kapı kapatma (T1)', times: [0.0, 1.0, 2.1] },
    { id: '04_pati_uzatma', label: 'Pati uzatma (T1/T2)', times: [2.7, 3.3, 5.2] },
    { id: '05_bacaga_surtunme', label: 'Bacağa sürtünme (T5)', times: [18.5, 20.0, 21.5] },
    { id: '06_sahibin_egilmesi', label: 'Sahibin eğilmesi (T5)', times: [17.95, 18.7, 19.5] },
    { id: '07_kedinin_sevilmesi', label: 'Kedinin sevilmesi (T5)', times: [20.5, 22.0, 23.5] },
    { id: '08_kedinin_yere_uzanmasi', label: 'Kedinin yere uzanması (T6)', times: [25.4, 26.7, 28.0] },
    { id: '09_su_icme', label: 'Su içme (T6B)', times: [30.2, 31.6, 32.6] },
    { id: '10_kamera_takip', label: 'Kamera takip hareketi (T4)', times: [13.6, 15.5, 17.3] },
    { id: '11_dongusel_kapanis', label: 'Döngüsel kapanış (T9→T1)', times: [45.9, 46.85, 47.55] },
  ];

  const motionStats: Array<{
    id: string;
    label: string;
    times: number[];
    diffStartToMidPct: number;
    diffMidToEndPct: number;
    stripFile: string;
    frames: string[];
  }> = [];

  for (const seq of sequences) {
    const seqDir = resolve(motionDir, seq.id);
    mkdirSync(seqDir, { recursive: true });
    const stages = ['start', 'mid', 'end'] as const;
    const canvases = seq.times.map((t) => renderRealCanvas(t));
    const datas = canvases.map((cv) => cv.getContext('2d').getImageData(0, 0, W, H).data);
    const frameFiles: string[] = [];

    const stripW = 3 * 360 + 4 * 12;
    const stripH = 52 + 640 + 16;
    const strip = createCanvas(stripW, stripH);
    const stx = strip.getContext('2d');
    stx.fillStyle = '#0B2F3A';
    stx.fillRect(0, 0, stripW, stripH);
    stx.fillStyle = '#FFF8E6';
    stx.font = 'bold 22px "Segoe UI"';
    stx.textBaseline = 'middle';
    stx.fillText(`${seq.label} — Başlangıç / Gelişme / Bitiş`, 14, 26);

    for (let k = 0; k < 3; k++) {
      const fn = `${stages[k]}_${seq.times[k].toFixed(2)}s.png`;
      writeFileSync(resolve(seqDir, fn), canvases[k].toBuffer('image/png'));
      frameFiles.push(`bathroom-v33-motion-audit/${seq.id}/${fn}`);

      const sx = 12 + k * (360 + 12);
      stx.drawImage(canvases[k], sx, 52, 360, 640);
      stx.fillStyle = 'rgba(11,47,58,0.88)';
      stx.fillRect(sx, 52, 165, 30);
      stx.fillStyle = '#FBBF24';
      stx.font = 'bold 15px "Segoe UI"';
      stx.fillText(`${stages[k].toUpperCase()} · ${seq.times[k].toFixed(2)}s`, sx + 8, 67);
    }

    const stripName = `${seq.id}_strip.png`;
    writeFileSync(resolve(motionDir, stripName), strip.toBuffer('image/png'));

    const d1 = computePixelDiffPct(datas[0], datas[1]);
    const d2 = computePixelDiffPct(datas[1], datas[2]);
    motionStats.push({
      id: seq.id,
      label: seq.label,
      times: seq.times,
      diffStartToMidPct: d1,
      diffMidToEndPct: d2,
      stripFile: `bathroom-v33-motion-audit/${stripName}`,
      frames: frameFiles,
    });
    console.log(`✓ Motion ${seq.id}: start→mid ${d1}% | mid→end ${d2}%`);
  }

  writeFileSync(
    resolve('public/bathroom-v33-pixel-metrics.json'),
    JSON.stringify({ keyStats, motionStats }, null, 2),
    'utf8'
  );
}

async function exportMp4() {
  const outMp4 = resolve('public/bathroom-v33-final.mp4');
  const totalFrames = Math.ceil(DURATION * FPS);
  console.log(`Rendering ${totalFrames} real Skia frames (1080x1920 @ 30fps) to ${outMp4}...`);

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${W}x${H}`,
      '-r',
      String(FPS),
      '-i',
      'pipe:0',
      '-i',
      AUDIO_PATH,
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      outMp4,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let errTail = '';
  ff.stderr.on('data', (chunk) => {
    errTail = (errTail + chunk.toString()).slice(-800);
  });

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
    ff.on('close', (code) => {
      if (code === 0) res();
      else rej(new Error(`ffmpeg exited ${code}: ${errTail}`));
    });
  });
  console.log(`✓ Saved final MP4: ${outMp4}`);
}

async function main() {
  const args = new Set(process.argv.slice(2));
  if (!args.has('--mp4-only')) {
    await renderKeyframesAndMotion();
  }
  if (args.has('--mp4') || args.has('--mp4-only')) {
    await exportMp4();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

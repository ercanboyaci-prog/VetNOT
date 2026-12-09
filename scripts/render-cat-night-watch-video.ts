import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import {
  buildSentenceAlignedDocument,
  type SilenceInterval,
} from '../src/engine/alignmentEngine';
import {
  DEFAULT_CHANNEL_CONFIGS,
  DEFAULT_MIX_TARGETS,
  encodeStereoWavPcm16,
  renderDeterministicAccompanimentStereo,
} from '../src/engine/audioMixingEngine';
import type { FoleyTimelineEvent } from '../src/engine/masterTimelineEngine';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import {
  CAT_NIGHT_WATCH_AUDIO_DURATION,
  cloneProjectCues,
  VIDEO_PROJECTS,
} from '../src/engine/timelineData';
import {
  DEFAULT_TEXT_STYLE,
  type FoleyCategory,
  type MusicAtmosphere,
  type PhraseCue,
} from '../src/engine/types';

/**
 * Vet Not v3.6 — Video #4 Renderer (Video 3 Standard):
 * "Kediniz Gece Sizi İzliyorsa Bunun Bir Sebebi Var!"
 *
 * Outputs:
 *   - public/vet-not-kediniz-gece-sizi-izliyorsa.mp4 (1080×1920 @ 30fps, H.264 + mastered AAC -15 LUFS / -1.5 dBTP)
 *   - public/cat-night-watch-v36-contact-sheet.png (16 real Skia frames across all 8 scenes)
 *   - public/cat-night-watch-v36-render-report.json (durations, A/V sync delta, loudness, luma checks)
 *
 * Original ElevenLabs Zuhal MP3 is kept at EXACT 1.0x speed.
 */

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = CAT_NIGHT_WATCH_AUDIO_DURATION;
const SPEC = VIDEO_PROJECTS.catNightWatch;
const AUDIO_PATH = resolve(
  'public/assets/aistudio/ElevenLabs_2026-12-06T16_43_17_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_784ae255.mp3'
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

function runFfmpegStderr(args: string[]): string {
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed (${res.status}): ${(res.stderr || '').slice(-500)}`);
  }
  return res.stderr || '';
}

function probeMedia(filePath: string) {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration,size,bit_rate',
      '-show_entries', 'stream=codec_type,codec_name,sample_rate,channels,width,height,duration',
      '-of', 'json',
      filePath,
    ],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(raw) as {
    format: { duration?: string; size?: string; bit_rate?: string };
    streams: Array<{
      codec_type: string;
      codec_name: string;
      sample_rate?: string;
      channels?: number;
      width?: number;
      height?: number;
      duration?: string;
    }>;
  };
  return {
    durationSec: Number(parsed.format.duration || 0),
    sizeBytes: Number(parsed.format.size || 0),
    bitRate: Number(parsed.format.bit_rate || 0),
    streams: parsed.streams.map((s) => ({
      codecType: s.codec_type,
      codecName: s.codec_name,
      sampleRate: s.sample_rate ? Number(s.sample_rate) : undefined,
      channels: s.channels,
      width: s.width,
      height: s.height,
      durationSec: s.duration ? Number(s.duration) : undefined,
    })),
  };
}

function measureRealEbur128(filePath: string) {
  const stderr = runFfmpegStderr([
    '-hide_banner', '-nostats', '-i', filePath,
    '-af', 'ebur128=peak=true',
    '-f', 'null', '-',
  ]);
  const block = stderr.slice(Math.max(0, stderr.lastIndexOf('Summary:')));
  const iMatch = block.match(/I:\s*(-?\d+(?:\.\d+)?)\s*LUFS/);
  const tpMatch = block.match(/Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS/);
  const lraMatch = block.match(/LRA:\s*(-?\d+(?:\.\d+)?)\s*LU/);
  return {
    integratedLufs: iMatch ? Number(iMatch[1]) : null,
    truePeakDbtp: tpMatch ? Number(tpMatch[1]) : null,
    loudnessRangeLu: lraMatch ? Number(lraMatch[1]) : null,
  };
}

function detectSilences(filePath: string): SilenceInterval[] {
  const stderr = runFfmpegStderr([
    '-hide_banner', '-nostats', '-i', filePath,
    '-af', 'silencedetect=noise=-34dB:d=0.16',
    '-f', 'null', '-',
  ]);
  const out: SilenceInterval[] = [];
  let start: number | null = null;
  for (const line of stderr.split('\n')) {
    const sm = line.match(/silence_start:\s*([\d.]+)/);
    if (sm) start = Number(sm[1]);
    const em = line.match(/silence_end:\s*([\d.]+)/);
    if (em && start !== null) {
      const end = Number(em[1]);
      out.push({ start, end, duration: Number(Math.max(0, end - start).toFixed(4)) });
      start = null;
    }
  }
  return out;
}

function computeMeanLuma(rgba: Uint8ClampedArray): number {
  let sum = 0;
  let count = 0;
  for (let i = 0; i < rgba.length; i += 16) {
    sum += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    count++;
  }
  return Number((sum / Math.max(1, count)).toFixed(2));
}

async function encodeMp4(cues: PhraseCue[], masteredWav: string, outPath: string) {
  const totalFrames = Math.ceil(DURATION * FPS);
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleAnim: 'semanticKinetic' as const };

  const ff = spawn(
    'ffmpeg',
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'rawvideo', '-pixel_format', 'rgba',
      '-video_size', `${W}x${H}`, '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-i', masteredWav,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-movflags', '+faststart', '-shortest',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let stderr = '';
  ff.stderr.on('data', (d: Buffer) => {
    stderr += d.toString('utf8');
  });

  const tStart = performance.now();
  for (let f = 0; f < totalFrames; f++) {
    const t = Math.min(DURATION, f / FPS);
    renderVetNotFrame(ctx, t, W, H, {
      duration: DURATION,
      cues,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle,
    });
    const raw = canvas.data();
    const ok = ff.stdin.write(raw);
    if (!ok) {
      await new Promise<void>((res) => ff.stdin.once('drain', res));
    }
    if ((f + 1) % 260 === 0 || f + 1 === totalFrames) {
      const elapsed = ((performance.now() - tStart) / 1000).toFixed(1);
      console.log(`  frame ${f + 1}/${totalFrames} (${elapsed}s)`);
    }
  }
  ff.stdin.end();

  await new Promise<void>((res, rej) => {
    ff.on('close', (code) => {
      if (code === 0) res();
      else rej(new Error(`ffmpeg exit ${code}: ${stderr.slice(-400)}`));
    });
  });

  const totalSec = Number(((performance.now() - tStart) / 1000).toFixed(2));
  return { totalFrames, totalSec, effectiveFps: Number((totalFrames / Math.max(0.1, totalSec)).toFixed(2)) };
}

async function main() {
  const skipMp4 = process.argv.includes('--sheet-only');
  const publicDir = resolve('public');
  mkdirSync(publicDir, { recursive: true });

  console.log(`[Vet Not v3.6 · Video 4] Rendering "${SPEC.title}" (${DURATION.toFixed(2)}s @ ${FPS}fps)...`);

  const baseCues = cloneProjectCues('catNightWatch', DURATION);
  const silences = detectSilences(AUDIO_PATH);
  const alignedDoc = buildSentenceAlignedDocument({
    videoId: SPEC.id,
    audioFileName: SPEC.audioFileName,
    audioDurationSec: DURATION,
    voiceModel: 'ElevenLabs Zuhal Turkish Narrator (v4)',
    cues: baseCues,
    silences,
    attemptedLevels: [
      { level: 'provider_alignment', available: false, reason: 'Standalone MP3 upload without alignment JSON' },
      { level: 'forced_alignment', available: false, reason: 'whisper/vosk not installed in local sandbox' },
      { level: 'estimated_sentence_alignment', available: true, reason: 'ffmpeg silencedetect -34dB sentence boundaries + Turkish syllable weights' },
    ],
    fallbackReason: 'Measured ffmpeg silencedetect sentence boundaries with Turkish syllable-weighted word timing.',
  });

  const renderCues: PhraseCue[] = baseCues.map((c) => {
    const cueWords = alignedDoc.words
      .filter((w) => w.cueId === c.id)
      .map((w) => ({ word: w.word, start: w.start, end: w.end }));
    return {
      ...c,
      timingSource: 'measured',
      wordTimestamps: cueWords.length > 0 ? cueWords : undefined,
    };
  });

  // 1. Render 16-frame real Skia contact sheet across all 8 scenes
  const keyTimes = [
    0.2, 1.8, 3.2, 4.4, 6.4, 8.2, 11.2, 13.8, 15.8, 17.6, 19.4, 23.4, 26.8, 30.2, 34.0, 39.6,
  ];
  const cols = 4;
  const rows = Math.ceil(keyTimes.length / cols);
  const thumbW = 300;
  const thumbH = 533;
  const pad = 16;
  const headerH = 82;
  const labelH = 34;

  const sheet = createCanvas(cols * (thumbW + pad) + pad, headerH + rows * (thumbH + labelH + pad) + pad);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#0B2F3A';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  sctx.fillStyle = '#FFF8E6';
  sctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
  sctx.fillText('VET NOT v3.6 · VIDEO 4 — KEDİNİZ GECE SİZİ İZLİYORSA (16 KARE)', pad, 50);

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleAnim: 'semanticKinetic' as const };
  const frameStats: Array<{ t: number; sceneId: string; meanLuma: number; isBlack: boolean }> = [];

  for (let i = 0; i < keyTimes.length; i++) {
    const t = keyTimes[i];
    const cue = renderCues.find((c) => t >= c.start && t < c.end) ?? renderCues[renderCues.length - 1];
    renderVetNotFrame(fctx, t, W, H, {
      duration: DURATION,
      cues: renderCues,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle,
    });
    const meanLuma = computeMeanLuma(fctx.getImageData(0, 0, W, H).data);
    frameStats.push({ t, sceneId: cue.sceneId, meanLuma, isBlack: meanLuma < 12 });

    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (thumbW + pad);
    const y = headerH + row * (thumbH + labelH + pad);
    sctx.fillStyle = '#0F766E';
    sctx.fillRect(x, y, thumbW, labelH);
    sctx.fillStyle = '#FBBF24';
    sctx.font = 'bold 14.5px "Segoe UI", Arial, sans-serif';
    sctx.fillText(`${t.toFixed(1)}s · ${cue.sceneId}`, x + 10, y + 22);
    sctx.drawImage(frameCanvas, x, y + labelH, thumbW, thumbH);
  }

  const sheetPath = join(publicDir, 'cat-night-watch-v36-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved ${sheetPath}`);

  let mp4Summary: Record<string, unknown> | null = null;
  if (!skipMp4) {
    // 2. Render deterministic stereo accompaniment (curious/scientific/warm/clinical + subtle Foley)
    const musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }> = [
      { startTime: 0.0, endTime: 7.35, atmosphere: 'curious' },
      { startTime: 7.35, endTime: 18.27, atmosphere: 'scientific' },
      { startTime: 18.27, endTime: 25.5, atmosphere: 'warm' },
      { startTime: 25.5, endTime: 32.08, atmosphere: 'curious' },
      { startTime: 32.08, endTime: 35.84, atmosphere: 'warm' },
      { startTime: 35.84, endTime: DURATION, atmosphere: 'clinical' },
    ];
    const mkFoley = (
      id: string,
      sceneId: PhraseCue['sceneId'],
      category: FoleyCategory,
      timeSec: number,
      durationSec: number,
      gain: number,
      reasonTr: string
    ): FoleyTimelineEvent => ({ id, sceneId, category, timeSec, durationSec, gain, reasonTr });

    const foleyEvents: FoleyTimelineEvent[] = [
      mkFoley('f1', 'CN2_CURIOSITY', 'softTransition', 3.64, 0.25, 0.36, 'Sahne 2 sıcak geçiş'),
      mkFoley('f2', 'CN2_CURIOSITY', 'scientificAccent', 5.04, 0.28, 0.4, '3 neden kart açılışı'),
      mkFoley('f3', 'CN3_CREPUSCULAR', 'scientificAccent', 7.35, 0.3, 0.42, '24 saatlik aktivite grafiği'),
      mkFoley('f4', 'CN3_CREPUSCULAR', 'walkStep', 11.2, 0.12, 0.26, 'Kedi gece adımı'),
      mkFoley('f5', 'CN3_CREPUSCULAR', 'walkStep', 12.1, 0.12, 0.26, 'Kedi gece adımı'),
      mkFoley('f6', 'CN4_NIGHT_VISION', 'scientificAccent', 14.84, 0.32, 0.44, 'Göz anatomisi kesiti'),
      mkFoley('f7', 'CN5_BOND_SECURITY', 'softTransition', 18.27, 0.25, 0.35, 'Merak ve güven geçişi'),
      mkFoley('f8', 'CN6_ROUTINE', 'softTransition', 25.5, 0.25, 0.36, 'Şafak rutin geçişi'),
      mkFoley('f9', 'CN6_ROUTINE', 'pawTap', 28.4, 0.15, 0.38, 'Rutin beklenti pati tıkı'),
      mkFoley('f10', 'CN7_PAYOFF', 'scientificAccent', 32.08, 0.34, 0.42, 'Bağ ve rutin özet akoru'),
      mkFoley('f11', 'CN8_CLINICAL_NOTE', 'clinicAmbience', 35.84, 1.2, 0.26, 'Sakin klinik kapanış'),
    ];

    const accomp = renderDeterministicAccompanimentStereo({
      durationSec: DURATION,
      sampleRate: DEFAULT_MIX_TARGETS.sampleRate,
      musicSegments,
      foleyEvents,
      speechIntervals: alignedDoc.measuredSpeechIntervals,
      channels: DEFAULT_CHANNEL_CONFIGS,
    });

    const tmpAccomp = join(tmpdir(), 'vetnot-cn-accomp.wav');
    const tmpPreNorm = join(tmpdir(), 'vetnot-cn-prenorm.wav');
    const tmpMaster = join(tmpdir(), 'vetnot-cn-master.wav');
    writeFileSync(tmpAccomp, encodeStereoWavPcm16(accomp.left, accomp.right, 48000));

    // Mix untouched 1.0x narration MP3 + accompaniment
    runFfmpegStderr([
      '-y', '-hide_banner',
      '-i', AUDIO_PATH,
      '-i', tmpAccomp,
      '-filter_complex',
      '[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.0[nar];[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.80[acc];[nar][acc]amix=inputs=2:duration=first:normalize=0:dropout_transition=0[mix]',
      '-map', '[mix]', '-c:a', 'pcm_s16le', '-ar', '48000',
      tmpPreNorm,
    ]);

    // Two-pass EBU R128 loudness mastering (-15.0 LUFS / -1.5 dBTP)
    const p1 = runFfmpegStderr([
      '-hide_banner', '-i', tmpPreNorm,
      '-af', 'loudnorm=I=-15.0:TP=-1.5:LRA=7:print_format=json',
      '-f', 'null', '-',
    ]);
    const ln = JSON.parse(p1.slice(p1.lastIndexOf('{'), p1.lastIndexOf('}') + 1)) as {
      input_i: string;
      input_tp: string;
      input_lra: string;
      input_thresh: string;
      target_offset: string;
    };
    runFfmpegStderr([
      '-y', '-hide_banner', '-i', tmpPreNorm,
      '-af',
      `loudnorm=I=-15.0:TP=-1.5:LRA=7:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true`,
      '-c:a', 'pcm_s16le', '-ar', '48000',
      tmpMaster,
    ]);

    const mp4Path = join(publicDir, `${SPEC.slug}.mp4`);
    const enc = await encodeMp4(renderCues, tmpMaster, mp4Path);
    const probe = probeMedia(mp4Path);
    const vStream = probe.streams.find((s) => s.codecType === 'video');
    const aStream = probe.streams.find((s) => s.codecType === 'audio');
    const vDur = vStream?.durationSec ?? probe.durationSec;
    const aDur = aStream?.durationSec ?? probe.durationSec;
    const loudness = measureRealEbur128(mp4Path);

    for (const f of [tmpAccomp, tmpPreNorm, tmpMaster]) {
      if (existsSync(f)) unlinkSync(f);
    }

    mp4Summary = {
      path: `public/${SPEC.slug}.mp4`,
      ...enc,
      sizeBytes: probe.sizeBytes,
      sizeMb: Number((probe.sizeBytes / (1024 * 1024)).toFixed(2)),
      videoDurationSec: Number(vDur.toFixed(4)),
      audioDurationSec: Number(aDur.toFixed(4)),
      avDeltaSec: Number(Math.abs(vDur - aDur).toFixed(4)),
      loudness,
    };
    console.log('✓ Encoded MP4:', JSON.stringify(mp4Summary));
  }

  const report = {
    engineVersion: '3.6',
    videoId: SPEC.id,
    title: SPEC.title,
    resolution: `${W}x${H}`,
    fps: FPS,
    audioDurationSec: DURATION,
    narrationSpeed: '1.0x (untouched)',
    blackFrameCount: frameStats.filter((f) => f.isBlack).length,
    keyframes: frameStats,
    mp4: mp4Summary,
  };
  writeFileSync(join(publicDir, 'cat-night-watch-v36-render-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('✓ Saved public/cat-night-watch-v36-render-report.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

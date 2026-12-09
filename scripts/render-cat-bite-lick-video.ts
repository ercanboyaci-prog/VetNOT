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
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import type { FoleyTimelineEvent } from '../src/engine/masterTimelineEngine';
import {
  CAT_BITE_LICK_AUDIO_DURATION,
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
 * Vet Not v3.6 — Video #8 Renderer (Video 3 Standard + New Outlined Karaoke Subtitles):
 * "Kediniz Sizi Isırıp Hemen Yalıyor mu? İşte Gerçek Nedeni"
 *
 * Outputs:
 *   - public/vet-not-kediniz-sizi-isirip-hemen-yaliyor-mu.mp4 (1080×1920 @ 30fps, H.264 + mastered AAC -15 LUFS / -1.5 dBTP)
 *   - public/cat-bite-lick-v36-contact-sheet.png (12 real Skia frames across all 6 scenes)
 *   - public/cat-bite-lick-v36-render-report.json (durations, A/V sync delta, loudness, luma checks)
 *
 * Original ElevenLabs Zuhal MP3 is kept at EXACT 1.0x speed.
 */

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = CAT_BITE_LICK_AUDIO_DURATION;
const SPEC = VIDEO_PROJECTS.catBiteLick;
const AUDIO_PATH = resolve(
  'public/assets/aistudio/ElevenLabs_2026-12-09T09_31_19_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_7934f79a.mp3'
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
    '-af', 'silencedetect=noise=-34dB:d=0.14',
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
  // Use default boxless thick-outlined white + golden yellow karaoke subtitle style!
  const textStyle = { ...DEFAULT_TEXT_STYLE };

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
    if ((f + 1) % 180 === 0 || f + 1 === totalFrames) {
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

  console.log(`[Vet Not v3.6 · Video 8] Rendering "${SPEC.title}" (${DURATION.toFixed(2)}s @ ${FPS}fps)...`);

  const baseCues = cloneProjectCues('catBiteLick', DURATION);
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

  // 1. Render 12-frame real Skia contact sheet across all 6 scenes
  const keyTimes = [
    0.5, 2.2, 4.6, 7.2, 11.4, 15.6, 18.8, 21.8, 24.4, 27.3, 29.5, 32.8,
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
  sctx.font = 'bold 25px "Segoe UI", Arial, sans-serif';
  sctx.fillText('VET NOT v3.6 · VIDEO 8 — KEDİNİZ ISIRIP HEMEN YALIYOR MU? (12 KARE)', pad, 50);

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE };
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
    sctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    sctx.fillText(`${t.toFixed(1)}s · ${cue.sceneId}`, x + 10, y + 22);
    sctx.drawImage(frameCanvas, x, y + labelH, thumbW, thumbH);
  }

  const sheetPath = join(publicDir, 'cat-bite-lick-v36-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved ${sheetPath}`);

  let mp4Summary: Record<string, unknown> | null = null;
  if (!skipMp4) {
    // 2. Render deterministic stereo accompaniment (curious/warm/scientific/clinical + soft Foley)
    const musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }> = [
      { startTime: 0.0, endTime: 6.18, atmosphere: 'curious' },
      { startTime: 6.18, endTime: 14.56, atmosphere: 'warm' },
      { startTime: 14.56, endTime: 23.12, atmosphere: 'scientific' },
      { startTime: 23.12, endTime: 28.19, atmosphere: 'curious' },
      { startTime: 28.19, endTime: DURATION, atmosphere: 'clinical' },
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
      mkFoley('f1', 'CBL1_HOOK', 'pawTap', 0.45, 0.14, 0.34, 'Hafif ısırma açılış teması'),
      mkFoley('f2', 'CBL1_HOOK', 'softTransition', 1.65, 0.22, 0.34, 'Yalamaya geçiş tınısı'),
      mkFoley('f3', 'CBL2_NOT_APOLOGY', 'softTransition', 3.50, 0.24, 0.36, 'Mit kırıcı kart geçişi'),
      mkFoley('f4', 'CBL3_ALLOGROOMING', 'scientificAccent', 6.18, 0.28, 0.38, 'Sosyal bakım başlık açılışı'),
      mkFoley('f5', 'CBL3_ALLOGROOMING', 'pawTap', 9.20, 0.14, 0.32, 'Paralel kedi temizleme vurgusu'),
      mkFoley('f6', 'CBL4_OVERSTIMULATION', 'scientificAccent', 14.56, 0.30, 0.40, 'Aşırı uyarılma eşik grafiği'),
      mkFoley('f7', 'CBL4_OVERSTIMULATION', 'softTransition', 20.81, 0.24, 0.34, 'Sakinleşme yalaması geçişi'),
      mkFoley('f8', 'CBL5_WARNING_SIGNS', 'scientificAccent', 23.12, 0.28, 0.40, 'Beden dili uyarı sinyalleri'),
      mkFoley('f9', 'CBL6_CLINICAL_NOTE', 'clinicAmbience', 28.19, 0.55, 0.32, 'Veteriner kliniği kapanış geçişi'),
    ];

    const accomp = renderDeterministicAccompanimentStereo({
      durationSec: DURATION,
      sampleRate: DEFAULT_MIX_TARGETS.sampleRate,
      musicSegments,
      foleyEvents,
      speechIntervals: alignedDoc.measuredSpeechIntervals,
      channels: DEFAULT_CHANNEL_CONFIGS,
    });

    const tmpAccomp = join(tmpdir(), 'vetnot-cbl-accomp.wav');
    const tmpPreNorm = join(tmpdir(), 'vetnot-cbl-prenorm.wav');
    const tmpMaster = join(tmpdir(), 'vetnot-cbl-master.wav');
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
    subtitleStyle: {
      appearance: DEFAULT_TEXT_STYLE.subtitleAppearance,
      anim: DEFAULT_TEXT_STYLE.subtitleAnim,
      outlineWidth: DEFAULT_TEXT_STYLE.subtitleOutlineWidth,
    },
    audioDurationSec: DURATION,
    narrationSpeed: '1.0x (untouched)',
    alignmentLevel: 'estimated_sentence_alignment (ffmpeg silencedetect -34dB + Turkish syllable weights)',
    blackFrameCount: frameStats.filter((f) => f.isBlack).length,
    keyframes: frameStats,
    mp4: mp4Summary,
  };
  writeFileSync(join(publicDir, 'cat-bite-lick-v36-render-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('✓ Saved public/cat-bite-lick-v36-render-report.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

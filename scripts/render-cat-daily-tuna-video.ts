import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import type { SpeechInterval } from '../src/engine/alignmentEngine';
import {
  DEFAULT_CHANNEL_CONFIGS,
  DEFAULT_MIX_TARGETS,
  encodeStereoWavPcm16,
  renderDeterministicAccompanimentStereo,
} from '../src/engine/audioMixingEngine';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import type { FoleyTimelineEvent } from '../src/engine/masterTimelineEngine';
import { runQualityControl } from '../src/engine/qualityControlEngine';
import {
  CAT_DAILY_TUNA_AUDIO_DURATION,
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
 * Vet Not — Video #22 (Cat Daily Tuna Risk — v3.6.4 Shorts Standard) Renderer:
 * "Kediye Her Gün Ton Balığı Vermek Doğru mu? İşte Gerçek!"
 *
 * Outputs:
 *   - public/vet-not-kediye-her-gun-ton-baligi-vermek-dogru-mu.mp4 (1080×1920 @ 30fps, 25.81s, -15.0 LUFS / <= -1.5 dBTP)
 *   - public/cat-daily-tuna-contact-sheet.png (12 real Skia frames across all 6 scenes)
 *   - public/cat-daily-tuna-render-report.json
 */

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = CAT_DAILY_TUNA_AUDIO_DURATION; // 25.808938s exact
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 774 frames
const SPEC = VIDEO_PROJECTS.catDailyTuna;
const AUDIO_PATH = resolve(
  'public/assets/aistudio/ElevenLabs_2026-12-17T13_36_27_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_e3182ab2.mp3'
);

const fontCandidates: Array<[string, string]> = [
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Segoe UI'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Trebuchet MS'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Arial'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Verdana'],
  ['/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf', 'Poppins'],
  ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'DejaVu Sans'],
];
for (const [fp, alias] of fontCandidates) {
  if (existsSync(fp)) GlobalFonts.registerFromPath(fp, alias);
}

function runFfmpegStderr(args: string[]): string {
  const res = spawnSync('ffmpeg', args, { encoding: 'utf8', maxBuffer: 12 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed (${res.status}): ${(res.stderr || '').slice(-600)}`);
  }
  return res.stderr || '';
}

function probeMedia(filePath: string) {
  const raw = execFileSync(
    'ffprobe',
    [
      '-v', 'error',
      '-show_entries', 'format=duration,size,bit_rate',
      '-show_entries', 'stream=codec_type,codec_name,sample_rate,channels,width,height,duration,nb_frames,r_frame_rate',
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
      nb_frames?: string;
      r_frame_rate?: string;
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
      nbFrames: s.nb_frames ? Number(s.nb_frames) : undefined,
      rFrameRate: s.r_frame_rate,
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
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64, subtitleY: 1300 };

  const ff = spawn(
    'ffmpeg',
    [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-f', 'rawvideo', '-pixel_format', 'rgba',
      '-video_size', `${W}x${H}`, '-framerate', String(FPS),
      '-i', 'pipe:0',
      '-i', masteredWav,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
      '-t', DURATION.toFixed(3),
      '-movflags', '+faststart',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let stderr = '';
  ff.stderr.on('data', (d: Buffer) => {
    stderr += d.toString('utf8');
  });

  const tStart = performance.now();
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = Math.min(DURATION, f / FPS);
    renderVetNotFrame(ctx, t, W, H, {
      duration: DURATION,
      cues,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle,
      channelDataRules: SPEC.channelDataRules,
      disclaimerPosition: SPEC.disclaimerPosition,
      disclaimerText: SPEC.disclaimer,
    });
    const raw = canvas.data();
    const ok = ff.stdin.write(raw);
    if (!ok) {
      await new Promise<void>((res) => ff.stdin.once('drain', res));
    }
    if ((f + 1) % 300 === 0 || f + 1 === TOTAL_FRAMES) {
      const elapsed = ((performance.now() - tStart) / 1000).toFixed(1);
      console.log(`  frame ${f + 1}/${TOTAL_FRAMES} (${elapsed}s)`);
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
  return {
    totalFrames: TOTAL_FRAMES,
    totalSec,
    effectiveFps: Number((TOTAL_FRAMES / Math.max(0.1, totalSec)).toFixed(2)),
  };
}

async function main() {
  const skipMp4 = process.argv.includes('--sheet-only');
  const publicDir = resolve('public');
  mkdirSync(publicDir, { recursive: true });

  console.log(
    `[Vet Not · Video 22] Rendering "${SPEC.title}" (${DURATION.toFixed(2)}s @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`
  );

  const qc = runQualityControl(SPEC, {
    offlineHtmlVerified: true,
    syntaxVerified: true,
    subtitleY: 1300,
  });
  console.log(
    `[QC] Core: ${qc.summary.passed}/${qc.summary.total} (ready=${qc.summary.readyForRender}) · v3.6.4 warnings: ${(qc.channelDataChecks ?? []).filter((c) => c.status !== 'pass').length}`
  );

  const renderCues = cloneProjectCues('catDailyTuna', DURATION);

  // 1. Render 12-frame real Skia contact sheet across all 6 scenes & sub-phases
  const keyTimes = [
    0.55, 1.65, 3.8, 7.6, 9.4, 11.8, 14.0, 16.0, 18.2, 20.8, 22.8, 24.6,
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
  sctx.font = 'bold 23px "Segoe UI", Arial, sans-serif';
  sctx.fillText('VET NOT · VIDEO 22 — HER GÜN TON BALIĞI RİSKİ v3.6.4 (12 KARE)', pad, 50);

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64, subtitleY: 1300 };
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
      channelDataRules: SPEC.channelDataRules,
      disclaimerPosition: SPEC.disclaimerPosition,
      disclaimerText: SPEC.disclaimer,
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
    sctx.fillText(`${t.toFixed(2)}s · ${cue.sceneId}`, x + 10, y + 22);
    sctx.drawImage(frameCanvas, x, y + labelH, thumbW, thumbH);
  }

  const sheetPath = join(publicDir, 'cat-daily-tuna-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved ${sheetPath}`);

  let mp4Summary: Record<string, unknown> | null = null;
  if (!skipMp4) {
    const musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }> = [
      { startTime: 0.0, endTime: 2.4, atmosphere: 'curious' },
      { startTime: 2.4, endTime: 10.41, atmosphere: 'scientific' },
      { startTime: 10.41, endTime: 14.96, atmosphere: 'clinical' },
      { startTime: 14.96, endTime: DURATION, atmosphere: 'warm' },
    ];

    const speechIntervals: SpeechInterval[] = [
      { start: 0.06, end: 2.17, duration: 2.11 },
      { start: 2.63, end: 6.03, duration: 3.4 },
      { start: 6.37, end: 8.49, duration: 2.12 },
      { start: 8.65, end: 10.22, duration: 1.57 },
      { start: 10.61, end: 11.32, duration: 0.71 },
      { start: 11.48, end: 13.4, duration: 1.92 },
      { start: 13.64, end: 14.73, duration: 1.09 },
      { start: 15.19, end: 17.06, duration: 1.87 },
      { start: 17.46, end: 19.1, duration: 1.64 },
      { start: 19.55, end: 21.2, duration: 1.65 },
      { start: 21.41, end: 22.21, duration: 0.8 },
      { start: 22.45, end: 23.21, duration: 0.76 },
      { start: 23.62, end: 24.81, duration: 1.19 },
      { start: 25.15, end: 25.68, duration: 0.53 },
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
      mkFoley('ctn-f1', 'CTN1_HOOK', 'whooshPop', 0.08, 0.18, 0.34, 'Açılış her gün yasak uyarı kartı pop-in'),
      mkFoley('ctn-f2', 'CTN2_NUTRITION_RISK', 'whooshPop', 2.4, 0.18, 0.3, 'Besin dengesi eksikliği panel geçişi'),
      mkFoley('ctn-f3', 'CTN2_NUTRITION_RISK', 'scientificAccent', 6.2, 0.28, 0.24, 'Besin eksikliği ve cıva birikimi vurgusu'),
      mkFoley('ctn-f4', 'CTN3_CLINICAL_WARNING', 'whooshPop', 10.41, 0.18, 0.32, 'Klinik uyarı sahnesi geçişi'),
      mkFoley('ctn-f5', 'CTN3_CLINICAL_WARNING', 'clinicAmbience', 10.75, 0.65, 0.2, 'Klinik dikkat tonu'),
      mkFoley('ctn-f6', 'CTN4_SAFE_PORTION', 'whooshPop', 14.96, 0.18, 0.3, 'Yalnızca ara sıra sıklık karşılaştırma geçişi'),
      mkFoley('ctn-f7', 'CTN4_SAFE_PORTION', 'foodBowl', 17.26, 0.24, 0.28, 'Ana besin kedi maması kabı teması'),
      mkFoley('ctn-f8', 'CTN5_COMMENT_CTA', 'whooshPop', 19.33, 0.18, 0.3, 'İnteraktif A/B yorum sorusu kart geçişi'),
      mkFoley('ctn-f9', 'CTN6_SERIES_BRIDGE', 'softTransition', 23.41, 0.24, 0.24, 'Seri devamı yarın kapanış mührü geçişi'),
    ];

    // Keep background music bed strictly >= 20 dB below narration RMS
    const ctnChannels = {
      ...DEFAULT_CHANNEL_CONFIGS,
      backgroundMusic: {
        ...DEFAULT_CHANNEL_CONFIGS.backgroundMusic,
        gainLinear: 0.105,
        duckingDb: -4.2,
        fadeInSec: 0.35,
        fadeOutSec: 0.6,
      },
      transitions: {
        ...DEFAULT_CHANNEL_CONFIGS.transitions,
        gainLinear: 0.16,
      },
      foley: {
        ...DEFAULT_CHANNEL_CONFIGS.foley,
        gainLinear: 0.22,
      },
    };

    const accomp = renderDeterministicAccompanimentStereo({
      durationSec: DURATION,
      sampleRate: DEFAULT_MIX_TARGETS.sampleRate,
      musicSegments,
      foleyEvents,
      speechIntervals,
      channels: ctnChannels,
    });

    const tmpAccomp = join(tmpdir(), 'vetnot-ctn-accomp.wav');
    const tmpPreNorm = join(tmpdir(), 'vetnot-ctn-prenorm.wav');
    const tmpMaster = join(tmpdir(), 'vetnot-ctn-master.wav');
    writeFileSync(tmpAccomp, encodeStereoWavPcm16(accomp.left, accomp.right, 48000));

    // Mix untouched narration + accompaniment at exact duration
    runFfmpegStderr([
      '-y', '-hide_banner',
      '-i', AUDIO_PATH,
      '-i', tmpAccomp,
      '-filter_complex',
      `[0:a]atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=1.0[nar];[1:a]atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=1.0[acc];[nar][acc]amix=inputs=2:duration=first:normalize=0:dropout_transition=0[mix]`,
      '-map', '[mix]', '-c:a', 'pcm_s16le', '-ar', '48000',
      tmpPreNorm,
    ]);

    // 2-pass EBU R128 mastering (-15.0 LUFS / TP <= -1.5 dBTP post-AAC per VET_NOT_FORMAT.md)
    const p1 = runFfmpegStderr([
      '-hide_banner', '-i', tmpPreNorm,
      '-af', 'loudnorm=I=-15.0:TP=-1.8:LRA=7:print_format=json',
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
      `loudnorm=I=-15.0:TP=-1.8:LRA=7:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true,atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS`,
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
    const narLoudness = measureRealEbur128(AUDIO_PATH);
    const musicStats = accomp.channelStats.find((c) => c.channel === 'backgroundMusic');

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
      videoStream: vStream,
      audioStream: aStream,
      loudness,
      narrationLufs: narLoudness.integratedLufs,
      musicRmsDbfs: musicStats?.rmsDbfs ?? null,
    };
    console.log('✓ Encoded MP4:', JSON.stringify(mp4Summary));
  }

  const report = {
    engineVersion: '3.7 / v3.6.4',
    videoId: SPEC.id,
    title: SPEC.title,
    resolution: `${W}x${H}`,
    fps: FPS,
    durationSec: DURATION,
    totalFrames: TOTAL_FRAMES,
    narrationFile: SPEC.audioFileName,
    blackFrameCount: frameStats.filter((f) => f.isBlack).length,
    keyframes: frameStats,
    qc,
    mp4: mp4Summary,
  };
  writeFileSync(join(publicDir, 'cat-daily-tuna-render-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('✓ Saved public/cat-daily-tuna-render-report.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

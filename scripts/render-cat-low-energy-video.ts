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
  CAT_LOW_ENERGY_AUDIO_DURATION,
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
 * Vet Not — Video #26 (Cat Low Energy / Lethargy — v3.6.4 Shorts Standard) Renderer:
 * "Kedinizin Düşük Enerjisi Ne İşaret Eder"
 *
 * Outputs:
 *   - public/vet-not-kedinizin-dusuk-enerjisi.mp4 (1080×1920 @ 30fps, 37.15s, -15.0 LUFS / <= -1.5 dBTP)
 *   - public/cat-low-energy-contact-sheet.png (12 real Skia frames across all 8 scenes)
 *   - public/cat-low-energy-render-report.json
 */

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = CAT_LOW_ENERGY_AUDIO_DURATION; // 37.146063s exact
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 1114 frames
const SPEC = VIDEO_PROJECTS.catLowEnergy;
const AUDIO_PATH = resolve(
  'public/assets/aistudio/ElevenLabs_2026-12-19T08_03_39_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_4b8c4708.mp3'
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
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64, subtitleY: 1385 };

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
    `[Vet Not · Video 26] Rendering "${SPEC.title}" (${DURATION.toFixed(2)}s @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`
  );

  const qc = runQualityControl(SPEC, {
    offlineHtmlVerified: true,
    syntaxVerified: true,
    subtitleY: 1385,
  });
  console.log(
    `[QC] Core: ${qc.summary.passed}/${qc.summary.total} (ready=${qc.summary.readyForRender}) · v3.6.4 warnings: ${(qc.channelDataChecks ?? []).filter((c) => c.status !== 'pass').length}`
  );

  const renderCues = cloneProjectCues('catLowEnergy', DURATION);

  const keyTimes = [
    1.1, 4.0, 6.9, 9.6, 12.2, 15.2, 17.8, 20.3, 23.4, 25.5, 28.6, 33.8,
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
  sctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  sctx.fillText('VET NOT · VIDEO 26 — KEDİNİZİN DÜŞÜK ENERJİSİ (12 KARE)', pad, 50);

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64, subtitleY: 1385 };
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

  const sheetPath = join(publicDir, 'cat-low-energy-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved ${sheetPath}`);

  let mp4Summary: Record<string, unknown> | null = null;
  if (!skipMp4) {
    const musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }> = [
      { startTime: 0.0, endTime: 8.42, atmosphere: 'curious' },
      { startTime: 8.42, endTime: 14.1, atmosphere: 'warm' },
      { startTime: 14.1, endTime: 21.52, atmosphere: 'clinical' },
      { startTime: 21.52, endTime: DURATION, atmosphere: 'warm' },
    ];

    const speechIntervals: SpeechInterval[] = [
      { start: 0.02, end: 2.42, duration: 2.4 },
      { start: 2.78, end: 4.21, duration: 1.43 },
      { start: 4.54, end: 8.25, duration: 3.71 },
      { start: 8.59, end: 10.32, duration: 1.73 },
      { start: 10.57, end: 13.92, duration: 3.35 },
      { start: 14.28, end: 15.73, duration: 1.45 },
      { start: 15.94, end: 19.09, duration: 3.15 },
      { start: 19.33, end: 21.3, duration: 1.97 },
      { start: 21.75, end: 23.83, duration: 2.08 },
      { start: 23.99, end: 24.9, duration: 0.91 },
      { start: 25.26, end: 26.06, duration: 0.8 },
      { start: 26.46, end: 26.95, duration: 0.49 },
      { start: 27.29, end: 30.69, duration: 3.4 },
      { start: 31.03, end: 33.55, duration: 2.52 },
      { start: 33.79, end: 36.94, duration: 3.15 },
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
      mkFoley('cle-f1', 'CLE1_HOOK', 'whooshPop', 0.08, 0.18, 0.34, 'Kanca uyarı kartı pop-in'),
      mkFoley('cle-f2', 'CLE2_HIDE_PAIN', 'whooshPop', 2.6, 0.18, 0.28, 'Karşılaştırma kartları geçişi'),
      mkFoley('cle-f3', 'CLE3_NORMAL_VS_WARNING', 'whooshPop', 8.42, 0.18, 0.28, 'Normal vs uyarı kartı geçişi'),
      mkFoley('cle-f4', 'CLE4_FOUR_SIGNS', 'clinicAmbience', 14.15, 0.65, 0.2, '4 belirti klinik ambiyans'),
      mkFoley('cle-f5', 'CLE5_CALL_VET', 'whooshPop', 19.21, 0.18, 0.28, 'Veteriner uyarısı geçişi'),
      mkFoley('cle-f6', 'CLE6_COMMENT_CTA', 'whooshPop', 21.52, 0.18, 0.28, 'A/B yorum sorusu geçişi'),
      mkFoley('cle-f7', 'CLE7_EARLY_SAVES', 'softTransition', 26.26, 0.22, 0.24, 'Erken fark etme güvence geçişi'),
      mkFoley('cle-f8', 'CLE8_SHARE_BRIDGE', 'softTransition', 30.86, 0.24, 0.24, 'Paylaşım çağrısı ve kapanış geçişi'),
    ];

    const cleChannels = {
      ...DEFAULT_CHANNEL_CONFIGS,
      backgroundMusic: {
        ...DEFAULT_CHANNEL_CONFIGS.backgroundMusic,
        gainLinear: 0.105,
        duckingDb: -4.2,
        fadeInSec: 0.35,
        fadeOutSec: 0.55,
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
      channels: cleChannels,
    });

    const tmpAccomp = join(tmpdir(), 'vetnot-cle-accomp.wav');
    const tmpPreNorm = join(tmpdir(), 'vetnot-cle-prenorm.wav');
    const tmpMaster = join(tmpdir(), 'vetnot-cle-master.wav');
    writeFileSync(tmpAccomp, encodeStereoWavPcm16(accomp.left, accomp.right, 48000));

    runFfmpegStderr([
      '-y', '-hide_banner',
      '-i', AUDIO_PATH,
      '-i', tmpAccomp,
      '-filter_complex',
      `[0:a]atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=1.0[nar];[1:a]atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,volume=1.0[acc];[nar][acc]amix=inputs=2:duration=first:normalize=0:dropout_transition=0[mix]`,
      '-map', '[mix]', '-c:a', 'pcm_s16le', '-ar', '48000',
      tmpPreNorm,
    ]);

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
  writeFileSync(join(publicDir, 'cat-low-energy-render-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('✓ Saved public/cat-low-energy-render-report.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

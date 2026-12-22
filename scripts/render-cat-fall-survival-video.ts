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
import {
  CAT_FALL_SURVIVAL_AUDIO_DURATION,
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
 * Vet Not — Video #19 (Cat Fall Survival & Righting Reflex Shorts) Renderer:
 * "Kediler Yüksekten Düşünce Neden Daha Az Yaralanır!"
 *
 * Outputs:
 *   - public/vet-not-kediler-yuksekten-dusunce-neden-daha-az-yaralanir.mp4 (1080×1920 @ 30fps, 44.91s, -14 LUFS / <= -1.5 dBTP)
 *   - public/cat-fall-survival-contact-sheet.png (12 real Skia frames across all 6 scenes)
 *   - public/cat-fall-survival-render-report.json
 */

const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = CAT_FALL_SURVIVAL_AUDIO_DURATION; // 42.919125s exact
const TOTAL_FRAMES = Math.round(DURATION * FPS); // 1288 frames
const SPEC = VIDEO_PROJECTS.catFallSurvival;
const AUDIO_PATH = resolve('public/assets/aistudio/ElevenLabs_2026-12-16T06_43_36_Zuhal_-_Turkish_Narrator_pvc_s50_sim75_v4_67bc29bc.mp3');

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
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64 };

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
    `[Vet Not · Video 19] Rendering "${SPEC.title}" (${DURATION.toFixed(2)}s @ ${FPS}fps, ${TOTAL_FRAMES} frames)...`
  );

  const renderCues = cloneProjectCues('catFallSurvival', DURATION);

  // 1. Render 12-frame real Skia contact sheet across all 6 scenes & sub-phases
  const keyTimes = [
    0.45, 2.8, 6.4, 11.4, 16.0, 20.6, 24.0, 26.8, 30.2, 36.2, 40.6, 42.4,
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
  sctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  sctx.fillText('VET NOT · VIDEO 19 — KEDİ YÜKSEKTEN DÜŞME FİZİĞİ (12 KARE)', pad, 50);

  const frameCanvas = createCanvas(W, H);
  const fctx = frameCanvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const textStyle = { ...DEFAULT_TEXT_STYLE, subtitleFontSize: 64 };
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
    sctx.fillText(`${t.toFixed(2)}s · ${cue.sceneId}`, x + 10, y + 22);
    sctx.drawImage(frameCanvas, x, y + labelH, thumbW, thumbH);
  }

  const sheetPath = join(publicDir, 'cat-fall-survival-contact-sheet.png');
  writeFileSync(sheetPath, sheet.toBuffer('image/png'));
  console.log(`✓ Saved ${sheetPath}`);

  let mp4Summary: Record<string, unknown> | null = null;
  if (!skipMp4) {
    const musicSegments: Array<{ startTime: number; endTime: number; atmosphere: MusicAtmosphere }> = [
      { startTime: 0.0, endTime: 4.53, atmosphere: 'curious' },
      { startTime: 4.53, endTime: 28.21, atmosphere: 'scientific' },
      { startTime: 28.21, endTime: 39.46, atmosphere: 'clinical' },
      { startTime: 39.46, endTime: DURATION, atmosphere: 'warm' },
    ];

    const speechIntervals: SpeechInterval[] = [
      { start: 0.08, end: 4.34, duration: 4.26 },
      { start: 4.72, end: 9.67, duration: 4.95 },
      { start: 9.99, end: 13.88, duration: 3.89 },
      { start: 14.24, end: 18.65, duration: 4.41 },
      { start: 19.0, end: 22.94, duration: 3.94 },
      { start: 23.28, end: 28.04, duration: 4.76 },
      { start: 28.37, end: 34.07, duration: 5.7 },
      { start: 34.41, end: 39.29, duration: 4.88 },
      { start: 39.63, end: 42.81, duration: 3.18 },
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
      mkFoley('cfs-f1', 'CFS1_HOOK', 'whooshPop', 0.12, 0.18, 0.34, 'Açılış kanca kartı pop-in'),
      mkFoley('cfs-f2', 'CFS2_RIGHTING_REFLEX', 'whooshPop', 4.53, 0.18, 0.32, '1. Sır iç kulak kart geçişi'),
      mkFoley('cfs-f3', 'CFS2_RIGHTING_REFLEX', 'scientificAccent', 5.54, 0.28, 0.24, 'İç kulak denge vurgusu'),
      mkFoley('cfs-f4', 'CFS2_RIGHTING_REFLEX', 'whooshPop', 9.83, 0.18, 0.3, 'Esnek omurga dönüş kartı'),
      mkFoley('cfs-f5', 'CFS3_PARACHUTE_DRAG', 'whooshPop', 14.06, 0.18, 0.32, '2. Sır paraşüt kart geçişi'),
      mkFoley('cfs-f6', 'CFS3_PARACHUTE_DRAG', 'softTransition', 18.82, 0.45, 0.28, 'Hava direnci paraşüt süzülüşü'),
      mkFoley('cfs-f7', 'CFS4_PAW_ABSORPTION', 'whooshPop', 23.11, 0.18, 0.32, '3. Sır darbe emilimi kartı'),
      mkFoley('cfs-f8', 'CFS4_PAW_ABSORPTION', 'land', 23.45, 0.22, 0.34, 'Yumuşak pati inişi'),
      mkFoley('cfs-f9', 'CFS4_PAW_ABSORPTION', 'pawTap', 26.25, 0.16, 0.28, 'Pati yastığı vurgusu'),
      mkFoley('cfs-f10', 'CFS5_SAFETY_NET_CLINIC', 'whooshPop', 28.21, 0.18, 0.32, 'Güvenlik uyarısı geçişi'),
      mkFoley('cfs-f11', 'CFS5_SAFETY_NET_CLINIC', 'clinicAmbience', 28.5, 0.65, 0.2, 'Klinik dikkat tonu'),
      mkFoley('cfs-f12', 'CFS5_SAFETY_NET_CLINIC', 'whooshPop', 34.24, 0.18, 0.28, 'Pencere filesi önlem geçişi'),
      mkFoley('cfs-f13', 'CFS6_INTERACTIVE_CTA', 'whooshPop', 39.46, 0.18, 0.32, 'Yorum sorusu kart geçişi'),
    ];

    // Keep background music bed strictly >= 20 dB below narration RMS
    const cfsChannels = {
      ...DEFAULT_CHANNEL_CONFIGS,
      backgroundMusic: {
        ...DEFAULT_CHANNEL_CONFIGS.backgroundMusic,
        gainLinear: 0.105,
        duckingDb: -4.2,
        fadeInSec: 0.4,
        fadeOutSec: 0.7,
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
      channels: cfsChannels,
    });

    const tmpAccomp = join(tmpdir(), 'vetnot-cfs-accomp.wav');
    const tmpPreNorm = join(tmpdir(), 'vetnot-cfs-prenorm.wav');
    const tmpMaster = join(tmpdir(), 'vetnot-cfs-master.wav');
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

    // 2-pass EBU R128 mastering (-14.0 LUFS, TP <= -1.5 dBTP post-AAC)
    const p1 = runFfmpegStderr([
      '-hide_banner', '-i', tmpPreNorm,
      '-af', 'loudnorm=I=-14.0:TP=-1.8:LRA=7:print_format=json',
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
      `loudnorm=I=-14.0:TP=-1.8:LRA=7:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true,atrim=0:${DURATION.toFixed(3)},asetpts=PTS-STARTPTS`,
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
    engineVersion: '3.7',
    videoId: SPEC.id,
    title: SPEC.title,
    resolution: `${W}x${H}`,
    fps: FPS,
    durationSec: DURATION,
    totalFrames: TOTAL_FRAMES,
    narrationFile: SPEC.audioFileName,
    blackFrameCount: frameStats.filter((f) => f.isBlack).length,
    keyframes: frameStats,
    mp4: mp4Summary,
  };
  writeFileSync(join(publicDir, 'cat-fall-survival-render-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log('✓ Saved public/cat-fall-survival-render-report.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

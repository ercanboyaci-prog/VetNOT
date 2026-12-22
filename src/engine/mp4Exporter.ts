import { renderVetNotFrame } from './canvasRenderer';
import { renderMixdownBuffer, type SoundMixSettings } from './sfxAndMusic';
import type { CharacterDirectionMode, PhraseCue, SceneTimingMode, TextStyleSettings } from './types';

export interface Mp4ExportConfig {
  width: number; // 1080 or 720
  height: number; // 1920 or 1280
  fps: number; // 30
  duration: number;
  cues: PhraseCue[];
  narrationBuffer: AudioBuffer;
  mix: SoundMixSettings;
  showSubtitles: boolean;
  textStyle?: TextStyleSettings;
  channelDataRules?: boolean;
  disclaimerPosition?: 'top' | 'bottom';
  disclaimerText?: string;
  /** M1 opt-in V3.7 cue-relative timing mode. Defaults to 'v36_legacy'. */
  timingMode?: SceneTimingMode;
  /** M2 opt-in V3.7 directional character rendering mode. Defaults to 'v36_legacy'. */
  characterDirectionMode?: CharacterDirectionMode;
  onProgress: (pct: number, statusText: string) => void;
  signal: AbortSignal;
}

export interface Mp4ExportResult {
  blob: Blob;
  frameCount: number;
  width: number;
  height: number;
  duration: number;
}

async function loadMp4Muxer(): Promise<{
  Muxer: new (opts: Record<string, unknown>) => {
    addVideoChunk: (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => void;
    addAudioChunk: (chunk: EncodedAudioChunk, meta?: EncodedAudioChunkMetadata) => void;
    finalize: () => void;
  };
  ArrayBufferTarget: new () => { buffer: ArrayBuffer };
}> {
  const urls = [
    'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.mjs',
    'https://esm.sh/mp4-muxer@5.1.3',
  ];
  let lastError: unknown = null;
  for (const url of urls) {
    try {
      const mod = await import(/* @vite-ignore */ url);
      if (mod?.Muxer && mod?.ArrayBufferTarget) {
        return mod;
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(
    `MP4 muxer modülü yüklenemedi (${lastError instanceof Error ? lastError.message : 'ağ/tarayıcı kısıtı'}). HTML indir seçeneğini kullanabilirsiniz.`
  );
}

export async function exportVetNotMp4(config: Mp4ExportConfig): Promise<Mp4ExportResult> {
  const {
    width,
    height,
    fps,
    duration,
    cues,
    narrationBuffer,
    mix,
    showSubtitles,
    textStyle,
    channelDataRules,
    disclaimerPosition,
    disclaimerText,
    timingMode,
    characterDirectionMode,
    onProgress,
    signal,
  } = config;

  if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
    throw new Error(
      'Bu tarayıcı WebCodecs (VideoEncoder/AudioEncoder) API desteğine sahip değil. Gerçek MP4 dışa aktarma için güncel Chrome/Edge kullanın veya HTML indir seçeneğini deneyin.'
    );
  }

  onProgress(2, 'Kodek desteği kontrol ediliyor...');

  // Select supported H.264 profile
  const videoCandidates = ['avc1.4d002a', 'avc1.42001f', 'avc1.640028', 'avc1.42E01E'];
  let selectedVideoCodec: string | null = null;
  for (const codec of videoCandidates) {
    const support = await VideoEncoder.isConfigSupported({
      codec,
      width,
      height,
      bitrate: width >= 1080 ? 5_500_000 : 2_800_000,
      framerate: fps,
    });
    if (support.supported) {
      selectedVideoCodec = codec;
      break;
    }
  }
  if (!selectedVideoCodec) {
    throw new Error('Tarayıcıda H.264 (AVC) donanım/yazılım kodlaması desteklenmiyor.');
  }

  const audioSupport = await AudioEncoder.isConfigSupported({
    codec: 'mp4a.40.2',
    numberOfChannels: 2,
    sampleRate: 48000,
    bitrate: 192_000,
  });
  if (!audioSupport.supported) {
    throw new Error('Tarayıcıda AAC (mp4a.40.2) ses kodlaması desteklenmiyor.');
  }

  if (signal.aborted) throw new Error('Dışa aktarma iptal edildi.');

  onProgress(6, 'MP4 muxer yükleniyor...');
  const { Muxer, ArrayBufferTarget } = await loadMp4Muxer();

  if (signal.aborted) throw new Error('Dışa aktarma iptal edildi.');

  onProgress(10, 'Ses miksajı hazırlanıyor...');
  const mixedAudio = await renderMixdownBuffer(narrationBuffer, cues, duration, mix);

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate: 48000,
    },
    fastStart: 'in-memory',
  });

  let videoChunks = 0;
  let audioChunks = 0;
  let encoderError: Error | null = null;

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => {
      videoChunks++;
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => {
      audioChunks++;
      muxer.addAudioChunk(chunk, meta);
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('2D dışa aktarma tuvali başlatılamadı.');
  }

  try {
    videoEncoder.configure({
      codec: selectedVideoCodec,
      width,
      height,
      bitrate: width >= 1080 ? 5_500_000 : 2_800_000,
      framerate: fps,
    });

    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: 2,
      sampleRate: 48000,
      bitrate: 192_000,
    });

    // Encode sample-accurate audio chunks
    onProgress(15, 'Ses izi AAC olarak kodlanıyor...');
    const left = mixedAudio.getChannelData(0);
    const right = mixedAudio.getChannelData(1);
    const chunkFrames = 1024;
    for (let offset = 0; offset < mixedAudio.length; offset += chunkFrames) {
      if (signal.aborted) throw new Error('Dışa aktarma kullanıcı tarafından iptal edildi.');
      if (encoderError) throw encoderError;

      const count = Math.min(chunkFrames, mixedAudio.length - offset);
      const planar = new Float32Array(count * 2);
      planar.set(left.subarray(offset, offset + count), 0);
      planar.set(right.subarray(offset, offset + count), count);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate: 48000,
        numberOfFrames: count,
        numberOfChannels: 2,
        timestamp: Math.round((offset / 48000) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }

    // Encode every video frame at exact i / 30 timestamps
    const totalFrames = Math.ceil(duration * fps);
    for (let i = 0; i < totalFrames; i++) {
      if (signal.aborted) throw new Error('Dışa aktarma kullanıcı tarafından iptal edildi.');
      if (encoderError) throw encoderError;

      const t = i / fps;
      renderVetNotFrame(ctx, t, width, height, {
        showSubtitles,
        showSafeGuides: false,
        cues,
        duration,
        textStyle,
        channelDataRules,
        disclaimerPosition,
        disclaimerText,
        timingMode,
        characterDirectionMode,
        fps,
      });

      const frame = new VideoFrame(offscreen, {
        timestamp: Math.round(t * 1_000_000),
        duration: Math.round((1 / fps) * 1_000_000),
      });

      videoEncoder.encode(frame, { keyFrame: i % 60 === 0 });
      frame.close();

      if (i % 12 === 0 || i === totalFrames - 1) {
        while (videoEncoder.encodeQueueSize > 8) {
          await new Promise((r) => setTimeout(r, 8));
        }
        const pct = 20 + Math.round(((i + 1) / totalFrames) * 75);
        onProgress(pct, `Kareler kodlanıyor: ${i + 1} / ${totalFrames}`);
      }
    }

    onProgress(96, 'Kodlayıcılar tamamlanıyor...');
    await videoEncoder.flush();
    await audioEncoder.flush();
    if (encoderError) throw encoderError;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    if (blob.size < 1024 || videoChunks === 0 || audioChunks === 0) {
      throw new Error('MP4 çıktısı doğrulanamadı (video veya ses izi boş).');
    }

    onProgress(100, 'MP4 hazır!');
    return {
      blob,
      frameCount: totalFrames,
      width,
      height,
      duration,
    };
  } finally {
    try {
      if (videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore cleanup error
    }
    try {
      if (audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // ignore cleanup error
    }
  }
}

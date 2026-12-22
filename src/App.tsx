import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Film,
  Pause,
  Play,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CharacterLibraryPanel } from './components/CharacterLibraryPanel';
import { ContentManagementPanel } from './components/ContentManagementPanel';
import { V37ExperimentalControlPanel } from './components/V37ExperimentalControlPanel';
import { VoiceQualityGatePanel } from './components/VoiceQualityGatePanel';
import {
  DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
  type ExperimentalCopyData,
  type ExperimentalSettingsStore,
  type TemplateMode,
  type V37RuleId,
} from './experimental/v37ExperimentalTypes';
import {
  deleteExperimentalCopy,
  ensureExperimentalProjectSettings,
  getExportFilenameSuffix,
  getProjectTemplateMode,
  loadExperimentalStore,
  revertToClassicPreserveCopy,
  saveExperimentalStore,
  switchProjectTemplateMode,
  toggleExperimentalRule,
  updateExperimentalCopy,
} from './experimental/v37ExperimentalStore';
import { VET_NOT_SWATCHES } from './engine/brandPalette';
import { LOGICAL_H, LOGICAL_W, renderVetNotFrame } from './engine/canvasRenderer';
import {
  FONT_WEIGHT_OPTIONS,
  getFontWeightLabel,
  normalizeFontWeight,
  resolveFontStack,
  SUBTITLE_ACCENT_SWATCHES,
  TURKISH_FONT_CATALOG,
} from './engine/fontCatalog';
import { setUseV361Characters } from './engine/motionEngine';
import { exportVetNotMp4 } from './engine/mp4Exporter';
import { runQualityControl } from './engine/qualityControlEngine';
import {
  DEFAULT_SOUND_MIX,
  scheduleBackgroundMusic,
  scheduleSceneSfx,
  type SoundMixSettings,
} from './engine/sfxAndMusic';
import {
  arrayBufferToBase64DataUrl,
  buildStandaloneHtml,
} from './engine/standaloneBuilder';
import {
  analyzeAudioBuffer,
  cloneProjectCues,
  DEFAULT_PROJECT_ID,
  distributeCuesToAudio,
  getProjectYoutubeMeta,
  VIDEO_PROJECTS,
} from './engine/timelineData';
import {
  DEFAULT_TEXT_STYLE,
  type AudioAnalysisResult,
  type PhraseCue,
  type SubtitleAnimationMode,
  type SubtitleAppearance,
  type SubtitlePosition,
  type SubtitleWordsPerBlock,
  type TextStyleSettings,
  type VideoFontPreset,
  type VideoLabelStyle,
  type VideoProjectId,
  type VideoTextCase,
} from './engine/types';

declare global {
  interface Window {
    DURATION?: number;
    renderAt?: (t: number) => void;
    __VET_NOT_READY__?: boolean;
  }
}

type StudioStatus =
  | { kind: 'loading'; message: string }
  | { kind: 'ready'; message: string }
  | { kind: 'exporting'; message: string; progress: number }
  | { kind: 'done'; message: string }
  | { kind: 'error'; message: string };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [projectId, setProjectId] = useState<VideoProjectId>(DEFAULT_PROJECT_ID);
  const project = VIDEO_PROJECTS[projectId];

  const [cues, setCues] = useState<PhraseCue[]>(() => cloneProjectCues(DEFAULT_PROJECT_ID));
  const [duration, setDuration] = useState<number>(VIDEO_PROJECTS[DEFAULT_PROJECT_ID].duration);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [showSafeGuides, setShowSafeGuides] = useState<boolean>(false);
  const [textStyle, setTextStyle] = useState<TextStyleSettings>(DEFAULT_TEXT_STYLE);
  const [mix, setMix] = useState<SoundMixSettings>(DEFAULT_SOUND_MIX);
  const [audioAnalysis, setAudioAnalysis] = useState<AudioAnalysisResult | null>(null);
  const [audioFileName, setAudioFileName] = useState<string>(
    VIDEO_PROJECTS[DEFAULT_PROJECT_ID].audioFileName
  );
  const [status, setStatus] = useState<StudioStatus>({
    kind: 'loading',
    message: 'Ses kaydı yükleniyor ve analiz ediliyor...',
  });
  const [activeTab, setActiveTab] = useState<'timeline' | 'mix' | 'sources' | 'content' | 'characters'>('timeline');
  const [copiedYtKey, setCopiedYtKey] = useState<string | null>(null);
  const [useV361Preview, setUseV361Preview] = useState<boolean>(false);
  const [lastMp4Url, setLastMp4Url] = useState<{ url: string; label: string; filename: string } | null>(null);
  const [expStore, setExpStore] = useState<ExperimentalSettingsStore>(() => loadExperimentalStore());
  const [revertConfirmOpen, setRevertConfirmOpen] = useState<boolean>(false);

  const templateMode: TemplateMode = getProjectTemplateMode(expStore, projectId);
  const isExperimentalMode = templateMode === 'experimental';
  const projectExpSettings = useMemo(() => {
    if (!isExperimentalMode) return null;
    return ensureExperimentalProjectSettings(expStore, projectId, cues, duration);
  }, [cues, duration, expStore, isExperimentalMode, projectId]);
  const activeCues = isExperimentalMode && projectExpSettings?.copy ? projectExpSettings.copy.cues : cues;
  const activeDuration =
    isExperimentalMode && projectExpSettings?.copy
      ? projectExpSettings.copy.duration
      : duration;
  const activeTimingMode = isExperimentalMode ? 'v37_cue_relative' as const : 'v36_legacy' as const;
  const activeCharacterDirectionMode = isExperimentalMode ? 'v37_directional' as const : 'v36_legacy' as const;
  const activeTextStyle: TextStyleSettings = useMemo(() => {
    if (!isExperimentalMode || !projectExpSettings?.copy) return textStyle;
    const layoutEnabled = projectExpSettings.rulesEnabled.layoutSafeArea ?? true;
    if (!layoutEnabled) return textStyle;
    return {
      ...textStyle,
      subtitleY: Math.round((1920 * projectExpSettings.copy.subtitleYPercent) / 100),
    };
  }, [isExperimentalMode, projectExpSettings, textStyle]);

  useEffect(() => {
    saveExperimentalStore(expStore);
  }, [expStore]);

  // Audio playback refs (single active voiceover guarantee)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const audioRawRef = useRef<{ buffer: ArrayBuffer; mimeType: string } | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);
  const rafRef = useRef<number>(0);
  const playOriginRef = useRef<{ ctxTime: number; offset: number }>({ ctxTime: 0, offset: 0 });
  const exportAbortRef = useRef<AbortController | null>(null);

  // Latest state refs for deterministic window.renderAt(t) & animation loop
  const stateRef = useRef({
    project,
    cues: activeCues,
    duration: activeDuration,
    timingMode: activeTimingMode,
    characterDirectionMode: activeCharacterDirectionMode,
    showSubtitles,
    showSafeGuides,
    textStyle: activeTextStyle,
    currentTime,
    isPlaying,
    mix,
  });
  stateRef.current = {
    project,
    cues: activeCues,
    duration: activeDuration,
    timingMode: activeTimingMode,
    characterDirectionMode: activeCharacterDirectionMode,
    showSubtitles,
    showSafeGuides,
    textStyle: activeTextStyle,
    currentTime,
    isPlaying,
    mix,
  };

  const drawAtTime = useCallback((t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const s = stateRef.current;
    const clamped = Math.max(0, Math.min(s.duration, t));
    renderVetNotFrame(ctx, clamped, LOGICAL_W, LOGICAL_H, {
      cues: s.cues,
      duration: s.duration,
      showSubtitles: s.showSubtitles,
      showSafeGuides: s.showSafeGuides,
      textStyle: s.textStyle,
      channelDataRules: s.project.channelDataRules,
      disclaimerPosition: s.project.disclaimerPosition,
      disclaimerText: s.project.disclaimer,
      timingMode: s.timingMode,
      characterDirectionMode: s.characterDirectionMode,
      fps: 30,
    });
  }, []);

  const stopAudioNodes = useCallback(() => {
    for (const node of activeNodesRef.current) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore already stopped nodes
      }
    }
    activeNodesRef.current = [];
  }, []);

  const pausePlayback = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    stopAudioNodes();
    setIsPlaying(false);
  }, [stopAudioNodes]);

  const startPlaybackFrom = useCallback(
    async (offsetSec: number) => {
      const buf = audioBufferRef.current;
      if (!buf) {
        setStatus({ kind: 'error', message: 'Oynatılacak ses dosyası henüz hazır değil.' });
        return;
      }

      // Guarantee no two voice sources play simultaneously
      cancelAnimationFrame(rafRef.current);
      stopAudioNodes();

      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const s = stateRef.current;
      const startAt = offsetSec >= s.duration - 0.04 ? 0 : Math.max(0, offsetSec);
      const nodes: AudioNode[] = [];

      if (!s.mix.muted) {
        const masterComp = ctx.createDynamicsCompressor();
        masterComp.threshold.value = -3;
        masterComp.ratio.value = 4;
        masterComp.connect(ctx.destination);
        nodes.push(masterComp);

        // 1. Original voiceover (untouched speed/timing)
        const voiceSrc = ctx.createBufferSource();
        voiceSrc.buffer = buf;
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = s.mix.narrationVolume;
        voiceSrc.connect(voiceGain);
        voiceGain.connect(masterComp);
        voiceSrc.start(ctx.currentTime, startAt);
        nodes.push(voiceSrc, voiceGain);

        // 2. Calm reassuring music bed (-18 dB under speech)
        if (s.mix.musicEnabled && s.mix.musicVolume > 0) {
          nodes.push(
            ...scheduleBackgroundMusic(ctx, masterComp, startAt, s.duration, s.mix.musicVolume)
          );
        }

        // 3. Scene-synced procedural Foley SFX
        if (s.mix.sfxEnabled && s.mix.sfxVolume > 0) {
          nodes.push(
            ...scheduleSceneSfx(ctx, masterComp, s.cues, startAt, s.mix.sfxVolume)
          );
        }
      }

      activeNodesRef.current = nodes;
      playOriginRef.current = { ctxTime: ctx.currentTime, offset: startAt };
      setCurrentTime(startAt);
      setIsPlaying(true);

      const tick = () => {
        const currentCtx = audioCtxRef.current;
        if (!currentCtx) return;
        const elapsed = currentCtx.currentTime - playOriginRef.current.ctxTime;
        const nextT = playOriginRef.current.offset + elapsed;
        const dur = stateRef.current.duration;
        if (nextT >= dur) {
          setCurrentTime(dur);
          drawAtTime(dur);
          pausePlayback();
          return;
        }
        setCurrentTime(nextT);
        drawAtTime(nextT);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [drawAtTime, pausePlayback, stopAudioNodes]
  );

  const seekTo = useCallback(
    (t: number) => {
      const clamped = Math.max(0, Math.min(stateRef.current.duration, t));
      setCurrentTime(clamped);
      drawAtTime(clamped);
      if (stateRef.current.isPlaying) {
        void startPlaybackFrom(clamped);
      }
    },
    [drawAtTime, startPlaybackFrom]
  );

  // Load and decode audio buffer + run 10ms RMS analysis
  const loadAudioArrayBuffer = useCallback(
    async (
      arrayBuf: ArrayBuffer,
      mimeType: string,
      label: string,
      isReplacement: boolean,
      targetProjectId: VideoProjectId
    ) => {
      try {
        pausePlayback();
        setStatus({ kind: 'loading', message: 'Ses kaydı çözümleniyor ve RMS analizi yapılıyor...' });

        if (!audioCtxRef.current) {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtxRef.current = new AudioCtx();
        }

        const clonedForRaw = arrayBuf.slice(0);
        const decoded = await audioCtxRef.current.decodeAudioData(arrayBuf.slice(0));
        const analysis = analyzeAudioBuffer(decoded);

        audioBufferRef.current = decoded;
        audioRawRef.current = { buffer: clonedForRaw, mimeType };
        setAudioAnalysis(analysis);
        setAudioFileName(label);
        setDuration(decoded.duration);
        setCurrentTime(0);

        if (isReplacement) {
          setCues((prev) => distributeCuesToAudio(prev, analysis));
        } else {
          setCues(cloneProjectCues(targetProjectId, decoded.duration));
        }

        const frames = Math.ceil(decoded.duration * 30);
        setStatus({
          kind: 'ready',
          message: `Ses hazır · ${decoded.duration.toFixed(2)} sn · ${frames} kare (30 fps)`,
        });
        window.__VET_NOT_READY__ = true;
        window.dispatchEvent(new CustomEvent('vetnot:ready'));
      } catch (err) {
        setStatus({
          kind: 'error',
          message: `Ses dosyası çözümlenemedi (${err instanceof Error ? err.message : 'geçersiz format'}). Geçerli bir MP3, WAV veya M4A dosyası yükleyin.`,
        });
      }
    },
    [pausePlayback]
  );

  // Load active video project's ElevenLabs MP3 whenever projectId changes
  useEffect(() => {
    let cancelled = false;
    const spec = VIDEO_PROJECTS[projectId];
    setCues(cloneProjectCues(projectId));
    setDuration(spec.duration);
    setCurrentTime(0);
    setLastMp4Url(null);
    (async () => {
      try {
        const res = await fetch(spec.audioUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        if (!cancelled) {
          await loadAudioArrayBuffer(buf, 'audio/mpeg', spec.audioFileName, false, projectId);
        }
      } catch (err) {
        if (!cancelled) {
          setStatus({
            kind: 'error',
            message: `Varsayılan ses dosyası yüklenemedi (${err instanceof Error ? err.message : 'ağ hatası'}). Lütfen yerel MP3/WAV/M4A dosyanızı yükleyin.`,
          });
        }
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      stopAudioNodes();
    };
  }, [loadAudioArrayBuffer, projectId, stopAudioNodes]);

  // Keep canvas synced & expose window.DURATION / window.renderAt(t)
  useEffect(() => {
    drawAtTime(currentTime);
    window.DURATION = activeDuration;
    window.renderAt = (t: number) => {
      const clamped = Math.max(0, Math.min(stateRef.current.duration, Number(t) || 0));
      setCurrentTime(clamped);
      drawAtTime(clamped);
    };
  }, [activeCharacterDirectionMode, activeCues, activeDuration, activeTextStyle, activeTimingMode, currentTime, drawAtTime, projectId, showSafeGuides, showSubtitles]);

  // Ensure selected Turkish webfont(s) + weight are loaded before redrawing the live 9:16 canvas
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    const weight = normalizeFontWeight(textStyle.fontWeight);
    const stack = resolveFontStack(textStyle.fontPreset);
    const subPreset =
      !textStyle.subtitleFontPreset || textStyle.subtitleFontPreset === 'inherit'
        ? textStyle.fontPreset
        : textStyle.subtitleFontPreset;
    const subStack = resolveFontStack(subPreset);
    let cancelled = false;
    Promise.allSettled([
      document.fonts.load(`${weight} 48px ${stack}`, 'Şirin Tekir ğüşıöçİ'),
      document.fonts.load(`${Math.max(400, weight - 100)} 32px ${stack}`, 'Örnek'),
      document.fonts.load(`${weight} 64px ${subStack}`, 'Şirin Tekir ğüşıöçİ'),
    ]).then(() => {
      if (!cancelled) {
        drawAtTime(stateRef.current.currentTime);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [drawAtTime, textStyle.fontPreset, textStyle.fontWeight, textStyle.subtitleFontPreset]);

  // Revoke previous MP4 object URL on cleanup
  useEffect(() => {
    return () => {
      if (lastMp4Url) URL.revokeObjectURL(lastMp4Url.url);
    };
  }, [lastMp4Url]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ab = await file.arrayBuffer();
    await loadAudioArrayBuffer(ab, file.type || 'audio/mpeg', file.name, true, projectId);
    e.target.value = '';
  };

  const handleCueTimeEdit = (index: number, field: 'start' | 'end', rawVal: string) => {
    const parsed = Number(rawVal);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(0, Math.min(duration, Number(parsed.toFixed(2))));
    if (isExperimentalMode) {
      setExpStore((prev) =>
        updateExperimentalCopy(prev, projectId, (copy) => ({
          ...copy,
          cues: copy.cues.map((c, idx) =>
            idx === index ? { ...c, [field]: clamped, timingSource: 'manual' } : c
          ),
        }))
      );
      return;
    }
    setCues((prev) =>
      prev.map((c, idx) =>
        idx === index
          ? {
              ...c,
              [field]: clamped,
              timingSource: 'manual',
            }
          : c
      )
    );
  };

  const handleExportMp4 = async (width: number, height: number, label: string) => {
    const buf = audioBufferRef.current;
    if (!buf) {
      setStatus({ kind: 'error', message: 'MP4 dışa aktarma için geçerli bir ses kaydı gereklidir.' });
      return;
    }
    pausePlayback();
    const ac = new AbortController();
    exportAbortRef.current = ac;
    setStatus({ kind: 'exporting', message: `${label} başlatılıyor...`, progress: 1 });

    const suffix = getExportFilenameSuffix(templateMode);

    try {
      const result = await exportVetNotMp4({
        width,
        height,
        fps: 30,
        duration: activeDuration,
        cues: activeCues,
        narrationBuffer: buf,
        mix,
        showSubtitles,
        textStyle: activeTextStyle,
        channelDataRules: project.channelDataRules,
        disclaimerPosition: project.disclaimerPosition,
        disclaimerText: project.disclaimer,
        timingMode: activeTimingMode,
        characterDirectionMode: activeCharacterDirectionMode,
        signal: ac.signal,
        onProgress: (progress, message) => {
          setStatus({ kind: 'exporting', message, progress });
        },
      });

      if (lastMp4Url) URL.revokeObjectURL(lastMp4Url.url);
      const url = URL.createObjectURL(result.blob);
      const filename = `${project.slug}-${width}x${height}${suffix}.mp4`;
      setLastMp4Url({
        url,
        label: `${filename} (${(result.blob.size / (1024 * 1024)).toFixed(2)} MB)`,
        filename,
      });

      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();

      setStatus({
        kind: 'done',
        message: `MP4 tamamlandı: ${width}×${height}, 30 fps, ${result.frameCount} kare (${result.duration.toFixed(2)} sn).`,
      });
    } catch (err) {
      setStatus({
        kind: 'error',
        message: err instanceof Error ? err.message : 'MP4 dışa aktarma sırasında beklenmeyen hata oluştu.',
      });
    } finally {
      exportAbortRef.current = null;
    }
  };

  const handleDownloadHtml = () => {
    if (!audioRawRef.current) {
      setStatus({ kind: 'error', message: 'HTML paketi için ses verisi henüz yüklenmedi.' });
      return;
    }
    const suffix = getExportFilenameSuffix(templateMode);
    const dataUrl = arrayBufferToBase64DataUrl(
      audioRawRef.current.buffer,
      audioRawRef.current.mimeType
    );
    const html = buildStandaloneHtml({
      title: project.title,
      duration,
      cues: activeCues,
      audioDataUrl: dataUrl,
      mix,
      showSubtitles,
      textStyle: activeTextStyle,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.slug}${suffix}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setStatus({
      kind: 'done',
      message: 'Tek dosyalık çalışır HTML uygulaması (ses gömülü) indirildi.',
    });
  };

  const handleExportPngFrame = () => {
    const suffix = getExportFilenameSuffix(templateMode);
    const off = document.createElement('canvas');
    off.width = 1080;
    off.height = 1920;
    const octx = off.getContext('2d');
    if (!octx) return;
    renderVetNotFrame(octx, currentTime, 1080, 1920, {
      duration: activeDuration,
      cues: activeCues,
      showSubtitles,
      showSafeGuides: false,
      textStyle: activeTextStyle,
      channelDataRules: project.channelDataRules,
      disclaimerPosition: project.disclaimerPosition,
      disclaimerText: project.disclaimer,
      timingMode: activeTimingMode,
      characterDirectionMode: activeCharacterDirectionMode,
      fps: 30,
    });
    off.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.id}-v33-${currentTime.toFixed(2)}s${suffix}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatus({
        kind: 'done',
        message: `1080×1920 PNG kare indirildi (${currentTime.toFixed(2)} sn).`,
      });
    }, 'image/png');
  };

  const activeCueIndex = useMemo(() => {
    for (let i = 0; i < activeCues.length; i++) {
      if (currentTime >= activeCues[i].start && (currentTime < activeCues[i].end || i === activeCues.length - 1)) {
        return i;
      }
    }
    return 0;
  }, [activeCues, currentTime]);

  const activeCue = activeCues[activeCueIndex];

  // Downsampled waveform bars for clean timeline visualization
  const waveformBars = useMemo(() => {
    if (!audioAnalysis) return [];
    const env = audioAnalysis.rmsEnvelope;
    const barCount = 96;
    const bars: number[] = [];
    const step = Math.max(1, Math.floor(env.length / barCount));
    for (let i = 0; i < barCount; i++) {
      const start = i * step;
      const end = Math.min(env.length, start + step);
      let peak = 0;
      for (let j = start; j < end; j++) {
        if (env[j] > peak) peak = env[j];
      }
      bars.push(peak);
    }
    return bars;
  }, [audioAnalysis]);

  const isExporting = status.kind === 'exporting';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 clean single-line zones */}
      <header className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-slate-800 bg-slate-900">
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-base font-bold tracking-tight text-amber-50 whitespace-nowrap shrink-0">
            Vet Not Stüdyo
          </span>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-slate-700 bg-slate-950 text-[11px]">
            <span className="px-1.5 text-slate-400 font-medium whitespace-nowrap">Şablon:</span>
            <button
              type="button"
              onClick={() => {
                if (templateMode === 'classic') return;
                setRevertConfirmOpen(true);
              }}
              className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                templateMode === 'classic'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Klasik
            </button>
            <button
              type="button"
              onClick={() => {
                setExpStore((prev) =>
                  switchProjectTemplateMode(prev, projectId, 'experimental', cues, duration)
                );
              }}
              className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                templateMode === 'experimental'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Deneysel
            </button>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'timeline' ? 'text-white underline underline-offset-8' : 'hover:text-white'
            }`}
          >
            Zaman Çizelgesi
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('mix')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'mix' ? 'text-white underline underline-offset-8' : 'hover:text-white'
            }`}
          >
            Ses ve Görüntü
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sources')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'sources' ? 'text-white underline underline-offset-8' : 'hover:text-white'
            }`}
          >
            Bilimsel Kaynaklar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'content' ? 'text-white underline underline-offset-8' : 'hover:text-white'
            }`}
          >
            İçerik Yönetimi
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('characters')}
            className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'characters' ? 'text-white underline underline-offset-8' : 'hover:text-white'
            }`}
          >
            Karakterler
          </button>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp3,.wav,.m4a,audio/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isExporting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Ses Değiştir
          </button>
          <button
            type="button"
            disabled={isExporting || !audioBufferRef.current}
            onClick={() => handleExportMp4(720, 1280, '720p Taslak MP4')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            720p Taslak
          </button>
          <button
            type="button"
            disabled={isExporting || !audioBufferRef.current}
            onClick={() => handleExportMp4(1080, 1920, '1080p MP4')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            MP4 indir
          </button>
          <button
            type="button"
            disabled={isExporting || !audioRawRef.current}
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            HTML indir
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPngFrame}
            title="Geçerli zaman noktasını 1080×1920 PNG olarak dışa aktar (canvas.toBlob)"
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PNG Kare
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 items-start">
        {/* Left: 9:16 Preview & Transport */}
        <section className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-1 p-1 mb-3 bg-slate-950 rounded-lg border border-slate-800">
            {(['catFlehmenResponse', 'catTurnsBack', 'catKnowsArrival', 'catLowEnergy', 'catLitterOutside', 'catDoorDash', 'catLilyToxic', 'catDailyTuna', 'catOnionGarlic', 'catEyeWatering', 'catFallSurvival', 'catNailTrim', 'dogHeadTilt', 'catLoveSigns', 'catFeeding', 'catAdoption', 'catPostMealVomit', 'catLegRubbing', 'catTabbyMyth', 'catHeadPressing', 'catPurrMyth', 'catBiteLick', 'catZoomies', 'dogPoopWatch', 'catNightWatch', 'dogDisease', 'bathroom', 'urinary'] as VideoProjectId[]).map((pid) => {
              const pSpec = VIDEO_PROJECTS[pid];
              const active = pid === projectId;
              return (
                <button
                  key={pid}
                  type="button"
                  disabled={isExporting}
                  onClick={() => {
                    if (pid === projectId) return;
                    pausePlayback();
                    setProjectId(pid);
                  }}
                  className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold truncate transition-colors cursor-pointer disabled:opacity-50 ${
                    active
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {pSpec.shortLabel}
                </button>
              );
            })}
          </div>
          <div className="flex items-baseline justify-between gap-2 mb-3 text-xs text-slate-400">
            <span className="font-semibold text-slate-200 truncate">
              {project.title}
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              9:16 · 1080×1920 · 30 fps
            </span>
          </div>

          <div className="w-full aspect-[9/16] bg-slate-950 rounded-lg overflow-hidden border border-slate-800">
            <canvas
              ref={canvasRef}
              width={LOGICAL_W}
              height={LOGICAL_H}
              className="w-full h-full block"
            />
          </div>

          {/* RMS Waveform Scrubber */}
          <div className="mt-4 space-y-2.5">
            {waveformBars.length > 0 && (
              <div
                className="h-9 flex items-end gap-[2px] px-1 bg-slate-950 rounded-md border border-slate-800 cursor-pointer"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  seekTo(ratio * duration);
                }}
                title="Zaman çizelgesinde atlamak için tıklayın"
              >
                {waveformBars.map((val, idx) => {
                  const barTime = (idx / waveformBars.length) * duration;
                  const passed = barTime <= currentTime;
                  return (
                    <div
                      key={idx}
                      className={`flex-1 rounded-t-sm ${
                        passed ? 'bg-sky-400' : 'bg-slate-700'
                      }`}
                      style={{ height: `${Math.max(12, Math.round(val * 100))}%` }}
                    />
                  );
                })}
              </div>
            )}

            <input
              type="range"
              min={0}
              max={duration}
              step={0.01}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label="Video zaman çizgisi"
              className="w-full accent-sky-400 cursor-pointer"
            />

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={!audioBufferRef.current || isExporting}
                onClick={() => (isPlaying ? pausePlayback() : void startPlaybackFrom(currentTime))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Duraklat' : 'Oynat'}
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => {
                  pausePlayback();
                  seekTo(0);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Başa Dön
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextMuted = !mix.muted;
                  setMix((m) => ({ ...m, muted: nextMuted }));
                  if (isPlaying) {
                    setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap cursor-pointer"
              >
                {mix.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {mix.muted ? 'Sesi Aç' : 'Sessiz'}
              </button>

              <span className="ml-auto font-mono text-xs text-amber-100 tabular-nums whitespace-nowrap">
                {currentTime.toFixed(2).padStart(5, '0')} / {duration.toFixed(2).padStart(5, '0')} sn
              </span>
            </div>
          </div>
        </section>

        {/* Right: Status, Active Scene Inspector & Tabs */}
        <section className="space-y-5 min-w-0">
          {/* Status / Export Progress Banner */}
          <div
            className={`rounded-xl border px-4 py-3 text-sm flex flex-col gap-2 ${
              status.kind === 'error'
                ? 'bg-red-950/40 border-red-700 text-red-200'
                : status.kind === 'done'
                ? 'bg-emerald-950/40 border-emerald-700 text-emerald-200'
                : 'bg-slate-900 border-slate-800 text-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="font-medium">{status.message}</p>
                <p className="text-xs text-slate-400 tabular-nums">
                  Aktif ses: {audioFileName} · Sahne {activeCueIndex + 1}/10 ({activeCue?.keyword})
                </p>
              </div>
              {status.kind === 'exporting' && (
                <button
                  type="button"
                  onClick={() => exportAbortRef.current?.abort()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-500 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  İptal Et
                </button>
              )}
            </div>

            {status.kind === 'exporting' && (
              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${status.progress}%` }}
                />
              </div>
            )}

            {lastMp4Url && status.kind === 'done' && (
              <div className="pt-1 flex items-center gap-3 text-xs">
                <a
                  href={lastMp4Url.url}
                  download={lastMp4Url.filename}
                  className="text-emerald-300 underline hover:text-emerald-200"
                >
                  Son üretilen MP4 dosyasını tekrar indir: {lastMp4Url.label}
                </a>
              </div>
            )}
          </div>

          {/* Mobile Tab Switcher */}
          <div className="flex md:hidden items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg overflow-x-auto">
            {(['timeline', 'mix', 'sources', 'content', 'characters'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-md whitespace-nowrap ${
                  activeTab === tab ? 'bg-slate-800 text-white' : 'text-slate-400'
                }`}
              >
                {tab === 'timeline'
                  ? 'Zaman'
                  : tab === 'mix'
                    ? 'Ses'
                    : tab === 'sources'
                      ? 'Kaynak'
                      : tab === 'content'
                        ? 'İçerik'
                        : 'Karakterler'}
              </button>
            ))}
          </div>

          {activeTab === 'timeline' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-base font-bold text-white">
                    İfade Zamanlama Tablosu ve Sahne Planı
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Satıra tıklayarak o sahneye atlayın; süreleri düzenlediğinizde animasyon ve ses senkronu anında güncellenir.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (isExperimentalMode) {
                      setExpStore((prev) =>
                        updateExperimentalCopy(prev, projectId, (copy) => ({
                          ...copy,
                          cues: cloneProjectCues(projectId, duration),
                        }))
                      );
                    } else {
                      setCues(cloneProjectCues(projectId, duration));
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Varsayılana Sıfırla
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2 pr-2 font-semibold">#</th>
                      <th className="py-2 px-2 font-semibold">Başlangıç</th>
                      <th className="py-2 px-2 font-semibold">Bitiş</th>
                      <th className="py-2 px-2 font-semibold">Konuşma İfadesi ve Sahne</th>
                      <th className="py-2 pl-2 font-semibold text-right">Analiz</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCues.map((cue, idx) => {
                      const isActive = idx === activeCueIndex;
                      return (
                        <tr
                          key={cue.id}
                          onClick={(e) => {
                            if ((e.target as HTMLElement).tagName === 'INPUT') return;
                            seekTo(cue.start);
                          }}
                          className={`border-b border-slate-800/70 cursor-pointer transition-colors ${
                            isActive ? 'bg-sky-500/10' : 'hover:bg-slate-800/50'
                          }`}
                        >
                          <td className="py-2.5 pr-2 font-mono tabular-nums text-slate-400 align-top">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-2 px-2 align-top">
                            <input
                              type="number"
                              step="0.05"
                              min={0}
                              max={duration}
                              value={cue.start}
                              onChange={(e) => handleCueTimeEdit(idx, 'start', e.target.value)}
                              className="w-16 px-1.5 py-1 rounded border border-slate-700 bg-slate-950 text-slate-100 font-mono tabular-nums text-xs"
                            />
                          </td>
                          <td className="py-2 px-2 align-top">
                            <input
                              type="number"
                              step="0.05"
                              min={0.1}
                              max={duration}
                              value={Number(cue.end.toFixed(2))}
                              onChange={(e) => handleCueTimeEdit(idx, 'end', e.target.value)}
                              className="w-16 px-1.5 py-1 rounded border border-slate-700 bg-slate-950 text-slate-100 font-mono tabular-nums text-xs"
                            />
                          </td>
                          <td className="py-2 px-2 align-top">
                            <div className="font-semibold text-amber-100">{cue.keyword}</div>
                            <div className="text-slate-200 mt-0.5 leading-relaxed">{cue.text}</div>
                            <div className="text-[11px] text-slate-400 mt-1">
                              {cue.location} · {cue.cameraNote} · Efekt: {cue.sfxLabel}
                            </div>
                          </td>
                          <td className="py-2.5 pl-2 text-right align-top whitespace-nowrap text-slate-400">
                            {cue.timingSource === 'measured'
                              ? 'Ölçülen'
                              : cue.timingSource === 'estimated'
                              ? 'Tahmini'
                              : 'Manuel'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {isExperimentalMode && projectExpSettings?.copy && (
                <V37ExperimentalControlPanel
                  project={project}
                  copy={projectExpSettings.copy}
                  rulesEnabled={
                    projectExpSettings.rulesEnabled ?? DEFAULT_EXPERIMENTAL_RULE_TOGGLES
                  }
                  onToggleRule={(ruleId: V37RuleId, enabled: boolean) =>
                    setExpStore((prev) => toggleExperimentalRule(prev, projectId, ruleId, enabled))
                  }
                  onUpdateCopy={(patch: Partial<ExperimentalCopyData>) =>
                    setExpStore((prev) =>
                      updateExperimentalCopy(prev, projectId, (copy) => ({ ...copy, ...patch }))
                    )
                  }
                  onSeekTo={seekTo}
                  onOpenSourcesTab={() => setActiveTab('sources')}
                  onRequestRevertToClassic={() => setRevertConfirmOpen(true)}
                  onDeleteExperimentalCopy={() => {
                    setExpStore((prev) => deleteExperimentalCopy(prev, projectId));
                  }}
                />
              )}

              {/* YouTube Yayın Paketi (Her video sonunda hazır başlık, kanca, açıklama, sabit yorum ve hashtagler) */}
              {(() => {
                const yt = getProjectYoutubeMeta(project);
                const copyText = (key: string, val: string) => {
                  navigator.clipboard?.writeText(val).catch(() => {});
                  setCopiedYtKey(key);
                  setTimeout(() => setCopiedYtKey((cur) => (cur === key ? null : cur)), 1600);
                };
                const allBundle = [
                  `Başlık: ${yt.title}`,
                  `Kanca: ${yt.hook}`,
                  `\nAçıklama:\n${yt.description}`,
                  `\nSabit Yorum:\n${yt.pinnedComment}`,
                  `\nHashtagler:\n${yt.hashtags.join(' ')}`,
                ].join('\n');
                return (
                  <div className="pt-4 border-t border-slate-800 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          YouTube Shorts Yayın Paketi
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Başlık, kanca, açıklama, sabit yorum ve hashtagler tek tıkla kopyalanmaya hazır.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText('all', allBundle)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-teal-600 hover:bg-teal-500 text-white font-semibold transition-colors cursor-pointer"
                      >
                        {copiedYtKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedYtKey === 'all' ? 'Tümü Kopyalandı' : 'Tümünü Kopyala'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {[
                        { key: 'title', label: 'YouTube Başlık', value: yt.title },
                        { key: 'hook', label: 'Kanca (İlk Kare / 0–3 sn)', value: yt.hook },
                      ].map((row) => (
                        <div key={row.key} className="p-3 rounded-lg border border-slate-800 bg-slate-950/80 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-amber-300">{row.label}</span>
                            <button
                              type="button"
                              onClick={() => copyText(row.key, row.value)}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                            >
                              {copiedYtKey === row.key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              {copiedYtKey === row.key ? 'Kopyalandı' : 'Kopyala'}
                            </button>
                          </div>
                          <p className="text-slate-100 font-medium leading-snug">{row.value}</p>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-lg border border-slate-800 bg-slate-950/80 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-300">Açıklama</span>
                        <button
                          type="button"
                          onClick={() => copyText('desc', yt.description)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                        >
                          {copiedYtKey === 'desc' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          {copiedYtKey === 'desc' ? 'Kopyalandı' : 'Kopyala'}
                        </button>
                      </div>
                      <p className="text-slate-200 whitespace-pre-line leading-relaxed">{yt.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-lg border border-slate-800 bg-slate-950/80 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-amber-300">Sabit Yorum</span>
                          <button
                            type="button"
                            onClick={() => copyText('pin', yt.pinnedComment)}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            {copiedYtKey === 'pin' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedYtKey === 'pin' ? 'Kopyalandı' : 'Kopyala'}
                          </button>
                        </div>
                        <p className="text-slate-200 leading-snug">{yt.pinnedComment}</p>
                      </div>

                      <div className="p-3 rounded-lg border border-slate-800 bg-slate-950/80 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-amber-300">Hashtagler</span>
                          <button
                            type="button"
                            onClick={() => copyText('tags', yt.hashtags.join(' '))}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                          >
                            {copiedYtKey === 'tags' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            {copiedYtKey === 'tags' ? 'Kopyalandı' : 'Kopyala'}
                          </button>
                        </div>
                        <p className="text-sky-300 font-medium leading-relaxed">{yt.hashtags.join(' ')}</p>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {activeTab === 'mix' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              <div>
                <h2 className="text-base font-bold text-white">Ses Tasarımı ve Kadraj Seçenekleri</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Anlatım sesinin önüne geçmemesi için fon müziği yaklaşık 18 dB daha düşük seviyede mikslenir.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Anlatım Sesi (Orijinal)</span>
                    <span className="font-mono tabular-nums text-slate-300">
                      {Math.round(mix.narrationVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={mix.narrationVolume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMix((m) => ({ ...m, narrationVolume: val }));
                      if (isPlaying) setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                    }}
                    className="w-full accent-emerald-400"
                  />
                </div>

                <div className="p-4 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mix.musicEnabled}
                        onChange={(e) => {
                          setMix((m) => ({ ...m, musicEnabled: e.target.checked }));
                          if (isPlaying) setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                        }}
                      />
                      <span>Sakin Fon Müziği</span>
                    </label>
                    <span className="font-mono tabular-nums text-slate-300">
                      {Math.round(mix.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={mix.musicVolume}
                    disabled={!mix.musicEnabled}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMix((m) => ({ ...m, musicVolume: val }));
                      if (isPlaying) setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                    }}
                    className="w-full accent-sky-400 disabled:opacity-40"
                  />
                </div>

                <div className="p-4 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={mix.sfxEnabled}
                        onChange={(e) => {
                          setMix((m) => ({ ...m, sfxEnabled: e.target.checked }));
                          if (isPlaying) setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                        }}
                      />
                      <span>Sahneye Senkron Foley Efektleri</span>
                    </label>
                    <span className="font-mono tabular-nums text-slate-300">
                      {Math.round(mix.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={mix.sfxVolume}
                    disabled={!mix.sfxEnabled}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMix((m) => ({ ...m, sfxVolume: val }));
                      if (isPlaying) setTimeout(() => void startPlaybackFrom(stateRef.current.currentTime), 10);
                    }}
                    className="w-full accent-amber-400 disabled:opacity-40"
                  />
                </div>

                <div className="p-4 rounded-lg border border-slate-800 bg-slate-950 space-y-3 text-xs">
                  <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSubtitles}
                      onChange={(e) => setShowSubtitles(e.target.checked)}
                    />
                    <span>Hareketli Altyazıyı Göster</span>
                  </label>
                  <label className="flex items-center gap-2.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSafeGuides}
                      onChange={(e) => setShowSafeGuides(e.target.checked)}
                    />
                    <span>Shorts Güvenli Alan Çizgisini Göster</span>
                  </label>
                </div>
              </div>

              {/* Video Yazı Formatı */}
              <div className="pt-4 border-t border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Video Yazı Formatı</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Başlıklar, sahne etiketleri ve altyazı biçimi, boyutu ve yazı karakteri canlı olarak güncellenir.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTextStyle(DEFAULT_TEXT_STYLE)}
                    className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sıfırla
                  </button>
                </div>

                {/* Üst Satır: Genel Yazı Karakteri & Etiket Arka Planı */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">
                        Genel Yazı Karakteri (Kartlar &amp; Etiketler)
                      </span>
                      <span className="text-[11px] text-sky-400 font-medium whitespace-nowrap">
                        TR Uyumlu
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                      {TURKISH_FONT_CATALOG.map((opt) => {
                        const active = textStyle.fontPreset === opt.id;
                        const activeWeight = normalizeFontWeight(textStyle.fontWeight);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            title={`${opt.name} — ${opt.description} (ç, ğ, ı, İ, ö, ş, ü)`}
                            onClick={() => setTextStyle((ts) => ({ ...ts, fontPreset: opt.id }))}
                            style={{ fontFamily: opt.stack, fontWeight: activeWeight }}
                            className={`py-1.5 px-1.5 rounded-md text-[11px] leading-tight truncate transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-500 text-white shadow-sm'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {opt.name === 'Barlow Condensed' ? 'Barlow C.' : opt.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-2.5 flex flex-col justify-between">
                    <span className="font-semibold text-slate-200 block">Etiket Arka Planı</span>
                    <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                      {(
                        [
                          { id: 'card', label: 'Kâğıt Kart' },
                          { id: 'soft', label: 'Yumuşak' },
                          { id: 'outline', label: 'Konturlu' },
                        ] as Array<{ id: VideoLabelStyle; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTextStyle((ts) => ({ ...ts, labelStyle: opt.id }))}
                          className={`flex-1 py-2 px-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            textStyle.labelStyle === opt.id
                              ? 'bg-sky-500 text-white font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* İkinci Satır: Genel Harf Biçimi & Genel Yazı Ölçeği */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-2.5">
                    <span className="font-semibold text-slate-200 block">Genel Harf Biçimi</span>
                    <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                      {(
                        [
                          { id: 'natural', label: 'Doğal' },
                          { id: 'upper', label: 'BÜYÜK' },
                          { id: 'title', label: 'Baş Harf' },
                          { id: 'lower', label: 'küçük' },
                        ] as Array<{ id: VideoTextCase; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setTextStyle((ts) => ({ ...ts, textCase: opt.id }))}
                          className={`flex-1 py-2 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            textStyle.textCase === opt.id
                              ? 'bg-sky-500 text-white font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-3 flex flex-col justify-between">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-slate-200">Genel Yazı Ölçeği</span>
                      <span className="font-mono tabular-nums text-sky-400">
                        {Math.round(textStyle.textScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.9}
                      max={1.15}
                      step={0.05}
                      value={textStyle.textScale}
                      onChange={(e) =>
                        setTextStyle((ts) => ({ ...ts, textScale: Number(e.target.value) }))
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Font Kalınlığı Kontrol Şeridi */}
                <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-slate-200">Font Kalınlığı</span>
                    <span
                      className="text-slate-300 text-xs"
                      style={{
                        fontFamily: resolveFontStack(textStyle.fontPreset),
                        fontWeight: normalizeFontWeight(textStyle.fontWeight),
                      }}
                    >
                      Şirin Tekir · ğüşıöçİ
                    </span>
                    <span className="font-mono tabular-nums text-sky-400 font-semibold">
                      {getFontWeightLabel(textStyle.fontWeight)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-center">
                    <input
                      type="range"
                      min={400}
                      max={900}
                      step={100}
                      value={normalizeFontWeight(textStyle.fontWeight)}
                      onChange={(e) =>
                        setTextStyle((ts) => ({
                          ...ts,
                          fontWeight: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                    <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                      {FONT_WEIGHT_OPTIONS.map((wOpt) => {
                        const active = normalizeFontWeight(textStyle.fontWeight) === wOpt.weight;
                        return (
                          <button
                            key={wOpt.weight}
                            type="button"
                            title={wOpt.label}
                            onClick={() =>
                              setTextStyle((ts) => ({ ...ts, fontWeight: wOpt.weight }))
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-mono tabular-nums transition-colors cursor-pointer ${
                              active
                                ? 'bg-sky-500 text-white font-semibold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {wOpt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Altyazı Kontrolleri Grubu */}
                <div className="p-4 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-4 text-xs">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-slate-200">
                        Altyazı Görünümü (Biçimi)
                      </span>
                      <span className="text-[11px] font-medium text-amber-400">
                        {(textStyle.subtitleAppearance ?? 'outlined') === 'outlined'
                          ? 'Referans Shorts Stili: Tek Satır · Poppins · Beyaz + Aktif Sarı · Siyah Kontur'
                          : (textStyle.subtitleAppearance ?? 'outlined') === 'capsule'
                            ? 'Klasik Vet Not: Koyu Petrol Kapsül + İlerleme Çubuğu'
                            : 'Yumuşak Bant: Yarı Saydam Koyu Bant + Akıcı Vurgu'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                      {(
                        [
                          { id: 'outlined', label: 'Kalın Kontur (Kutusuz)' },
                          { id: 'capsule', label: 'Vet Not Kapsül' },
                          { id: 'softBand', label: 'Yumuşak Bant' },
                        ] as Array<{ id: SubtitleAppearance; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setTextStyle((ts) => ({
                              ...ts,
                              subtitleAppearance: opt.id,
                              subtitleAnim: opt.id === 'outlined' ? 'karaoke' : ts.subtitleAnim,
                            }))
                          }
                          className={`flex-1 py-2 px-2.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            (textStyle.subtitleAppearance ?? 'outlined') === opt.id
                              ? 'bg-amber-500 text-slate-950 font-semibold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Altyazı Yazı Karakteri & Harf Biçimi */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-200 block">
                        Altyazı Yazı Karakteri
                      </label>
                      <select
                        value={textStyle.subtitleFontPreset ?? 'inherit'}
                        onChange={(e) =>
                          setTextStyle((ts) => ({
                            ...ts,
                            subtitleFontPreset: e.target.value as 'inherit' | VideoFontPreset,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 text-xs font-medium focus:outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="inherit">Genel Yazı Tipiyle Aynı</option>
                        {TURKISH_FONT_CATALOG.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.name} ({opt.description})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-slate-200 block">
                        Altyazı Harf Biçimi
                      </label>
                      <select
                        value={textStyle.subtitleTextCase ?? 'inherit'}
                        onChange={(e) =>
                          setTextStyle((ts) => ({
                            ...ts,
                            subtitleTextCase: e.target.value as 'inherit' | VideoTextCase,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-100 text-xs font-medium focus:outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="inherit">Genel Harf Biçimiyle Aynı</option>
                        <option value="natural">Doğal (Cümle Düzeni)</option>
                        <option value="upper">TÜMÜ BÜYÜK</option>
                        <option value="title">Baş Harf</option>
                        <option value="lower">tümü küçük</option>
                      </select>
                    </div>
                  </div>

                  {/* Altyazı Boyutu & Siyah Kontur Kalınlığı */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-200">Altyazı Boyutu</span>
                        <span className="font-mono tabular-nums text-amber-400">
                          {textStyle.subtitleFontSize ?? 58} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={42}
                        max={88}
                        step={2}
                        value={textStyle.subtitleFontSize ?? 58}
                        onChange={(e) =>
                          setTextStyle((ts) => ({
                            ...ts,
                            subtitleFontSize: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div
                      className={`space-y-2 transition-opacity ${
                        (textStyle.subtitleAppearance ?? 'outlined') === 'outlined'
                          ? 'opacity-100'
                          : 'opacity-45'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-200">Siyah Kontur Kalınlığı</span>
                        <span className="font-mono tabular-nums text-amber-400">
                          {textStyle.subtitleOutlineWidth ?? 15} px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={28}
                        step={1}
                        value={textStyle.subtitleOutlineWidth ?? 15}
                        onChange={(e) =>
                          setTextStyle((ts) => ({
                            ...ts,
                            subtitleOutlineWidth: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Altyazı Konumu, Kelime Bloğu & Aktif Vurgu Rengi */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-200 block">Altyazı Konumu</span>
                      <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                        {(
                          [
                            { id: 'bottom', label: 'Alt' },
                            { id: 'middle', label: 'Orta' },
                            { id: 'top', label: 'Üst' },
                          ] as Array<{ id: SubtitlePosition; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setTextStyle((ts) => ({ ...ts, subtitlePosition: opt.id }))
                            }
                            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              (textStyle.subtitlePosition ?? 'bottom') === opt.id
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-200 block">Kelime Bloğu</span>
                      <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                        {([2, 3, 4, 6, 8] as SubtitleWordsPerBlock[]).map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() =>
                              setTextStyle((ts) => ({ ...ts, subtitleWordsPerBlock: count }))
                            }
                            className={`flex-1 py-1.5 px-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              (textStyle.subtitleWordsPerBlock ?? 3) === count
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            {count <= 3 ? `${count} (1 satır)` : `${count}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="font-semibold text-slate-200 block">Aktif Vurgu Rengi</span>
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 rounded-lg border border-slate-800 min-h-[38px]">
                        {SUBTITLE_ACCENT_SWATCHES.map((sw) => {
                          const selected =
                            (textStyle.subtitleAccentColor ?? '#FBBF24').toUpperCase() ===
                            sw.hex.toUpperCase();
                          return (
                            <button
                              key={sw.hex}
                              type="button"
                              title={sw.label}
                              aria-label={sw.label}
                              onClick={() =>
                                setTextStyle((ts) => ({ ...ts, subtitleAccentColor: sw.hex }))
                              }
                              style={{ backgroundColor: sw.hex }}
                              className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                                selected
                                  ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-105'
                                  : 'opacity-85 hover:opacity-100 hover:scale-105'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* v3.6.4 Altyazı Dikey Konum (subtitleY: 1150–1520 px) */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-slate-200">
                        Altyazı Dikey Konum (Güvenli Alan: 1150–1520 px)
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums text-amber-400">
                          {textStyle.subtitleY ??
                            (projectId === 'catDoorDash' || projectId === 'catLitterOutside' || projectId === 'catLowEnergy' || projectId === 'catKnowsArrival' || projectId === 'catTurnsBack' || projectId === 'catFlehmenResponse'
                              ? 1385
                              : project.channelDataRules
                                ? 1300
                                : 1495)}{' '}
                          px
                          {textStyle.subtitleY === undefined ? ' (Oto)' : ''}
                        </span>
                        {textStyle.subtitleY !== undefined && (
                          <button
                            type="button"
                            onClick={() =>
                              setTextStyle((ts) => ({ ...ts, subtitleY: undefined }))
                            }
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 cursor-pointer"
                          >
                            Otomatik
                          </button>
                        )}
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1150}
                      max={1520}
                      step={5}
                      value={Math.max(
                        1150,
                        Math.min(
                          1520,
                          textStyle.subtitleY ??
                            (projectId === 'catDoorDash' || projectId === 'catLitterOutside' || projectId === 'catLowEnergy' || projectId === 'catKnowsArrival' || projectId === 'catTurnsBack' || projectId === 'catFlehmenResponse'
                              ? 1385
                              : project.channelDataRules
                                ? 1300
                                : 1495)
                        )
                      )}
                      onChange={(e) =>
                        setTextStyle((ts) => ({
                          ...ts,
                          subtitleY: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Altyazı Animasyonu */}
                <div className="p-3.5 rounded-xl border border-slate-800/90 bg-slate-950/90 space-y-2.5 text-xs">
                  <span className="font-semibold text-slate-200 block">Altyazı Animasyonu</span>
                  <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                    {(
                      [
                        { id: 'karaoke', label: 'Karaoke (Sarı Kelime)' },
                        { id: 'semanticKinetic', label: 'Anlamsal Kinetik' },
                        { id: 'reveal', label: 'Akış' },
                        { id: 'static', label: 'Sabit' },
                      ] as Array<{ id: SubtitleAnimationMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTextStyle((ts) => ({ ...ts, subtitleAnim: opt.id }))}
                        className={`flex-1 py-2 px-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          (textStyle.subtitleAnim ?? 'karaoke') === opt.id
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Vet Not Renk Paleti */}
              <div className="pt-4 border-t border-slate-800 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Vet Not Renk Paleti</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Bu video ve sonraki tüm Vet Not videoları için sabitlenmiş resmi renk paleti ve şablon formatı.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {VET_NOT_SWATCHES.map((swatch) => (
                    <div
                      key={swatch.hex}
                      className="p-2.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2"
                    >
                      <div
                        className="h-9 w-full rounded-md border border-slate-700/80"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <div>
                        <div className="text-xs font-mono font-semibold tabular-nums text-slate-100">
                          {swatch.hex}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                          {swatch.role}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Seslendirme Kalite Kapısı (Önce / Sonra Denetimi & Guarded Ses Üretimi) */}
              <VoiceQualityGatePanel
                project={project}
                cues={cues}
                audioFileName={audioFileName}
                onAudioGenerated={(audioBase64) => {
                  try {
                    const bin = atob(audioBase64);
                    const bytes = new Uint8Array(bin.length);
                    for (let i = 0; i < bin.length; i++) {
                      bytes[i] = bin.charCodeAt(i);
                    }
                    void loadAudioArrayBuffer(
                      bytes.buffer,
                      'audio/mpeg',
                      `${project.slug}-generated.mp3`,
                      true,
                      projectId
                    );
                  } catch {
                    // ignore malformed base64
                  }
                }}
              />
            </div>
          )}

          {activeTab === 'sources' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 text-sm">
              <h2 className="text-base font-bold text-white">
                Veterinerlik Kaynakları ve Güvenlik Notu
              </h2>
              <ul className="space-y-2.5 text-slate-300 text-xs leading-relaxed">
                {project.sources.map((src) => (
                  <li key={src.title}>
                    <strong className="text-slate-100">{src.title}:</strong> {src.detail}
                  </li>
                ))}
              </ul>
              <div className="pt-2 border-t border-slate-800 text-xs text-amber-200">
                {project.disclaimer}
              </div>

              {isExperimentalMode && projectExpSettings?.copy && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-950/15 p-3.5 space-y-2.5 text-xs">
                  <div className="font-bold text-amber-300">
                    v3.7 Deneysel Doğruluk Alanı (Deneysel Kopyaya Kaydedilir)
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 block">
                        Tür / Ürün Adı (Zorunlu Uyarı Alanı)
                      </label>
                      <input
                        type="text"
                        value={projectExpSettings.copy.speciesOrProductName}
                        placeholder="ör. Lilium / Hemerocallis ayrımı"
                        onChange={(e) =>
                          setExpStore((prev) =>
                            updateExperimentalCopy(prev, projectId, (copy) => ({
                              ...copy,
                              speciesOrProductName: e.target.value,
                            }))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-700 bg-slate-950 text-slate-100"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-slate-300 block">
                        Bilimsel Kaynak Referansı (Zaman İddiası Doğrulaması)
                      </label>
                      <input
                        type="text"
                        value={projectExpSettings.copy.scientificSourceRef}
                        placeholder="ASPCA / Cornell / Merck kaynak adı"
                        onChange={(e) =>
                          setExpStore((prev) =>
                            updateExperimentalCopy(prev, projectId, (copy) => ({
                              ...copy,
                              scientificSourceRef: e.target.value,
                            }))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded border border-slate-700 bg-slate-950 text-slate-100"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(() => {
                const qc = runQualityControl(
                  { ...project, cues: activeCues, duration },
                  { textScale: activeTextStyle.textScale, subtitleY: activeTextStyle.subtitleY }
                );
                const handleDownloadQc = () => {
                  const blob = new Blob([JSON.stringify(qc, null, 2)], {
                    type: 'application/json;charset=utf-8',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `qc-report-${project.id}.json`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                };
                return (
                  <div className="pt-4 border-t border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          Kalite Kontrol Raporu (v3.0)
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          {qc.summary.passed}/{qc.summary.total} geçti
                          {qc.summary.warnings > 0 ? ` · ${qc.summary.warnings} uyarı` : ''}
                          {qc.summary.failed > 0 ? ` · ${qc.summary.failed} hata` : ''}
                          {` · Hook: ${qc.hookType} · Loop: ${qc.loopable ? 'Açık' : 'Kapalı'}`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadQc}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        JSON İndir
                      </button>
                    </div>
                    <ul className="space-y-1.5 text-xs">
                      {qc.checks.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-3 py-1.5 px-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-200">{item.label}</span>
                            <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                              {item.detail}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-bold uppercase ${
                              item.status === 'pass'
                                ? 'text-emerald-400'
                                : item.status === 'warn'
                                  ? 'text-amber-300'
                                  : 'text-red-400'
                            }`}
                          >
                            {item.status === 'pass'
                              ? 'GEÇTİ'
                              : item.status === 'warn'
                                ? 'UYARI'
                                : 'HATA'}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {qc.channelDataChecks && qc.channelDataChecks.length > 0 && (
                      <div className="pt-3 border-t border-slate-800/80 space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-amber-300">
                            v3.6.4 Kanal Verisi Kontrolleri (Yalnızca Uyarı Katmanı)
                          </h4>
                          <span className="text-[10px] text-slate-400">
                            readyForRender durumunu değiştirmez
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-xs">
                          {qc.channelDataChecks.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-start justify-between gap-3 py-1.5 px-2.5 rounded-lg bg-amber-950/20 border border-amber-800/40"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-slate-200">{item.label}</span>
                                <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                  {item.detail}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 text-[11px] font-bold uppercase ${
                                  item.status === 'pass' ? 'text-emerald-400' : 'text-amber-300'
                                }`}
                              >
                                {item.status === 'pass' ? 'GEÇTİ' : 'UYARI'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {activeTab === 'content' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5">
              <ContentManagementPanel />
            </div>
          )}

          {activeTab === 'characters' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5">
              <CharacterLibraryPanel
                useV361Preview={useV361Preview}
                onToggleV361Preview={(enabled) => {
                  setUseV361Preview(enabled);
                  setUseV361Characters(enabled);
                  drawAtTime(stateRef.current.currentTime);
                }}
              />
            </div>
          )}
        </section>
      </main>

      {revertConfirmOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-xl border border-slate-700 bg-slate-900 p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white">Eski Düzene (Klasik v3.6) Dönülsün mü?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deneysel mod kapatılacak ve video orijinal Klasik v3.6 sahnelerine dönecektir. Oluşturulan{' '}
              <strong className="text-amber-300">Deneysel kopya</strong> silinmez; istediğiniz zaman tekrar Deneysel moda geçebilirsiniz.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevertConfirmOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => {
                  setExpStore((prev) => revertToClassicPreserveCopy(prev, projectId));
                  setRevertConfirmOpen(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer"
              >
                Evet, Eski Düzene Dön
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

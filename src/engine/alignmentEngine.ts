import { createScriptGateState, type ScriptGateState } from '../script/scriptGate';
import { generateVoice } from '../script/voiceGuard';
import {
  countTurkishSyllables,
  normalizeTurkishText,
} from './turkishTextNormalizer';
import type { AlignmentSourceStatus, PhraseCue, WordTimestamp } from './types';

/**
 * Vet Not v3.5 — ElevenLabs Alignment, Fallback Hierarchy & Script Duration Engine
 *
 * 5-Level Alignment Fallback Hierarchy (highest trust → lowest):
 *   1. provider_alignment            — Official ElevenLabs `/v1/text-to-speech/:voiceId/with-timestamps`
 *   2. forced_alignment              — Official ElevenLabs `/v1/forced-alignment`
 *   3. local_word_alignment          — Local ASR word timestamps (Whisper / faster-whisper / Vosk)
 *   4. estimated_sentence_alignment  — FFmpeg `silencedetect` speech segment + clause alignment + Turkish syllable weighting
 *   5. estimated_word_fallback       — Pure cue-level Turkish syllable + punctuation weighting
 *
 * HONESTY RULE: Never report levels 4 or 5 as verified word-level alignment.
 * SECURITY RULE: Never log, serialize, embed, or expose `ELEVENLABS_API_KEY`.
 */

export const ALIGNMENT_HIERARCHY: readonly AlignmentSourceStatus[] = [
  'provider_alignment',
  'forced_alignment',
  'local_word_alignment',
  'estimated_sentence_alignment',
  'estimated_word_fallback',
] as const;

export interface CharacterAlignment {
  characters: string[];
  characterStartTimesSeconds: number[];
  characterEndTimesSeconds: number[];
}

export interface SentenceTimestamp {
  text: string;
  start: number;
  end: number;
  sceneId: string;
  cueId: string;
  isEstimated: boolean;
}

export interface AlignmentWordRecord extends WordTimestamp {
  sceneId: string;
  cueId: string;
  isEstimated: boolean;
  syllables: number;
}

export interface SilenceInterval {
  start: number;
  end: number;
  duration: number;
}

export interface SpeechInterval {
  start: number;
  end: number;
  duration: number;
}

export interface AlignmentDocument {
  engineVersion: '3.5';
  videoId: string;
  audioFileName: string;
  audioDurationSec: number;
  voiceModel: string | null;
  alignmentStatus: AlignmentSourceStatus;
  verifiedWordLevel: boolean;
  fallbackReason: string | null;
  attemptedLevels: Array<{
    level: AlignmentSourceStatus;
    available: boolean;
    reason: string;
  }>;
  originalText: string;
  normalizedText: string;
  characterAlignment: CharacterAlignment | null;
  words: AlignmentWordRecord[];
  sentences: SentenceTimestamp[];
  measuredSilenceIntervals: SilenceInterval[];
  measuredSpeechIntervals: SpeechInterval[];
  generatedAt: string;
}

/**
 * Merges official ElevenLabs character-level timestamps into Turkish word boundaries
 * (preserving apostrophes like `Zuhal'in` and Turkish diacritics `çğıİöşü`).
 */
export function mergeElevenLabsCharsToTurkishWords(
  charAlignment: CharacterAlignment
): WordTimestamp[] {
  const { characters, characterStartTimesSeconds, characterEndTimesSeconds } = charAlignment;
  const len = Math.min(
    characters.length,
    characterStartTimesSeconds.length,
    characterEndTimesSeconds.length
  );
  const words: WordTimestamp[] = [];
  let buf = '';
  let wStart = -1;
  let wEnd = -1;

  for (let i = 0; i < len; i++) {
    const ch = characters[i];
    const s = characterStartTimesSeconds[i];
    const e = characterEndTimesSeconds[i];
    if (/\s/.test(ch)) {
      if (buf.length > 0) {
        words.push({
          word: buf,
          start: Number(wStart.toFixed(4)),
          end: Number(Math.max(wStart + 0.02, wEnd).toFixed(4)),
        });
        buf = '';
        wStart = -1;
        wEnd = -1;
      }
    } else {
      if (buf.length === 0) wStart = s;
      buf += ch;
      wEnd = e;
    }
  }
  if (buf.length > 0) {
    words.push({
      word: buf,
      start: Number(wStart.toFixed(4)),
      end: Number(Math.max(wStart + 0.02, wEnd).toFixed(4)),
    });
  }
  return words;
}

/**
 * Deterministic cache key (FNV-1a 64-bit hex) for avoiding duplicate paid ElevenLabs requests.
 * Contains ZERO secrets or API keys.
 */
export function computeVoiceCacheKey(params: {
  text: string;
  voiceId: string;
  modelId: string;
  stability?: number;
  similarityBoost?: number;
  speed?: number;
}): string {
  const payload = JSON.stringify({
    t: normalizeTurkishText(params.text).spokenNormalized,
    v: params.voiceId,
    m: params.modelId,
    st: params.stability ?? 0.5,
    sim: params.similarityBoost ?? 0.75,
    sp: params.speed ?? 1.0,
  });
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `vn_tts_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export interface ElevenLabsTtsWithTimestampsOptions {
  apiKey: string;
  voiceId: string;
  modelId?: string;
  text: string;
  stability?: number;
  similarityBoost?: number;
  maxRetries?: number;
  userApprovedPaidCall: boolean;
  /** Onaylanmış Seslendirme Kalite Kapısı durumu; verilmezse generateVoice() çağrıyı engeller. */
  gateState?: ScriptGateState;
  endpointOverride?: string;
  fetchImpl?: typeof fetch;
  transcribeFn?: (audio: { audioBase64: string; mimeType: string }) => Promise<string>;
}

/**
 * Guarded wrapper routing official ElevenLabs TTS strictly through `generateVoice()`.
 * Never calls ElevenLabs directly and never bypasses `scriptGate`.
 */
export async function requestElevenLabsTtsWithTimestamps(
  opts: ElevenLabsTtsWithTimestampsOptions
): Promise<{
  audioBase64: string;
  modelId: string;
  characterAlignment: CharacterAlignment | null;
  words: WordTimestamp[];
  alignmentStatus: AlignmentSourceStatus;
}> {
  const gateState = opts.gateState ?? createScriptGateState(opts.text);
  const res = await generateVoice({
    gateState,
    apiKey: opts.apiKey,
    voiceId: opts.voiceId,
    modelId: opts.modelId,
    stability: opts.stability,
    similarityBoost: opts.similarityBoost,
    maxRetries: opts.maxRetries,
    userApprovedPaidCall: opts.userApprovedPaidCall,
    endpointOverride: opts.endpointOverride,
    fetchImpl: opts.fetchImpl,
    transcribeFn: opts.transcribeFn,
  });

  return {
    audioBase64: res.audioBase64,
    modelId: res.modelId,
    characterAlignment: res.characterAlignment,
    words: res.words.map((w) => ({ word: w.word, start: w.start, end: w.end })),
    alignmentStatus: res.alignmentStatus,
  };
}

/**
 * Derives active speech intervals by subtracting measured FFmpeg `silencedetect` intervals
 * from `[0, durationSec]`.
 */
export function computeSpeechIntervalsFromSilences(
  silences: SilenceInterval[],
  durationSec: number
): SpeechInterval[] {
  const sorted = [...silences]
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);
  const speech: SpeechInterval[] = [];
  let cursor = 0;
  for (const sil of sorted) {
    const segStart = Math.max(0, cursor);
    const segEnd = Math.min(durationSec, sil.start);
    if (segEnd - segStart >= 0.04) {
      speech.push({
        start: Number(segStart.toFixed(4)),
        end: Number(segEnd.toFixed(4)),
        duration: Number((segEnd - segStart).toFixed(4)),
      });
    }
    cursor = Math.max(cursor, sil.end);
  }
  if (durationSec - cursor >= 0.04) {
    speech.push({
      start: Number(cursor.toFixed(4)),
      end: Number(durationSec.toFixed(4)),
      duration: Number((durationSec - cursor).toFixed(4)),
    });
  }
  return speech;
}

/**
 * Splits a cue into natural Turkish clauses on punctuation (`.`, `!`, `?`, `,`, `;`, `:`).
 */
function splitTurkishClauses(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?…,:;])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()];
}

function distributeWordsInSpan(
  words: string[],
  spanStart: number,
  spanEnd: number,
  sceneId: string,
  cueId: string
): AlignmentWordRecord[] {
  const dur = Math.max(0.06, spanEnd - spanStart);
  const weights = words.map((w) => {
    const syl = countTurkishSyllables(w);
    const pause = /[.!?…]$/.test(w) ? 0.55 : /[,;:]$/.test(w) ? 0.35 : 0;
    return syl + pause;
  });
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return words.map((word, idx) => {
    const s = spanStart + (acc / totalW) * dur;
    acc += weights[idx];
    const e = spanStart + (acc / totalW) * dur;
    return {
      word,
      start: Number(s.toFixed(4)),
      end: Number(Math.max(s + 0.025, e).toFixed(4)),
      sceneId,
      cueId,
      isEstimated: true,
      syllables: countTurkishSyllables(word),
    };
  });
}

/**
 * Level 4 of the Alignment Fallback Hierarchy (`estimated_sentence_alignment`):
 * Aligns cues and inner Turkish clauses to REAL FFmpeg `silencedetect` speech intervals
 * inside each cue window, then weights words inside each clause by Turkish syllable count.
 * Explicitly sets `verifiedWordLevel: false` and `isEstimated: true`.
 */
export function buildSentenceAlignedDocument(params: {
  videoId: string;
  audioFileName: string;
  audioDurationSec: number;
  voiceModel: string | null;
  cues: PhraseCue[];
  silences: SilenceInterval[];
  attemptedLevels: AlignmentDocument['attemptedLevels'];
  fallbackReason: string;
}): AlignmentDocument {
  const speechIntervals = computeSpeechIntervalsFromSilences(
    params.silences,
    params.audioDurationSec
  );
  const hasRealSpeechSegments = speechIntervals.length >= params.cues.length;
  const status: AlignmentSourceStatus = hasRealSpeechSegments
    ? 'estimated_sentence_alignment'
    : 'estimated_word_fallback';

  const originalText = params.cues.map((c) => c.text.trim()).join(' ');
  const normalized = normalizeTurkishText(originalText);

  const sentences: SentenceTimestamp[] = [];
  const allWords: AlignmentWordRecord[] = [];

  for (const cue of params.cues) {
    // Collect active speech intervals overlapping this cue window
    const localSegs = speechIntervals
      .map((seg) => ({
        start: Math.max(cue.start, seg.start),
        end: Math.min(cue.end, seg.end),
      }))
      .filter((seg) => seg.end - seg.start >= 0.08);

    const effectiveSegs =
      localSegs.length > 0 ? localSegs : [{ start: cue.start, end: cue.end }];
    const clauses = splitTurkishClauses(cue.text);

    if (clauses.length === effectiveSegs.length) {
      // Exact 1:1 clause-to-speech-segment match from real FFmpeg silence pauses!
      for (let i = 0; i < clauses.length; i++) {
        const cl = clauses[i];
        const seg = effectiveSegs[i];
        sentences.push({
          text: cl,
          start: Number(seg.start.toFixed(4)),
          end: Number(seg.end.toFixed(4)),
          sceneId: cue.sceneId,
          cueId: cue.id,
          isEstimated: true,
        });
        const clWords = cl.split(/\s+/).filter(Boolean);
        allWords.push(...distributeWordsInSpan(clWords, seg.start, seg.end, cue.sceneId, cue.id));
      }
    } else {
      // Map total active speech time proportionally across words, skipping measured internal silences
      const cueSpeechStart = effectiveSegs[0].start;
      const cueSpeechEnd = effectiveSegs[effectiveSegs.length - 1].end;
      sentences.push({
        text: cue.text.trim(),
        start: Number(cueSpeechStart.toFixed(4)),
        end: Number(cueSpeechEnd.toFixed(4)),
        sceneId: cue.sceneId,
        cueId: cue.id,
        isEstimated: true,
      });

      const totalSpeechDur = effectiveSegs.reduce((a, s) => a + (s.end - s.start), 0) || 0.1;
      const mapOffset = (offset: number): number => {
        let rem = Math.max(0, Math.min(totalSpeechDur, offset));
        for (const seg of effectiveSegs) {
          const len = seg.end - seg.start;
          if (rem <= len) return seg.start + rem;
          rem -= len;
        }
        return cueSpeechEnd;
      };

      const words = cue.text.trim().split(/\s+/).filter(Boolean);
      const weights = words.map((w) => countTurkishSyllables(w) + (/[.!?…]$/.test(w) ? 0.5 : /[,;:]$/.test(w) ? 0.3 : 0));
      const totalW = weights.reduce((a, b) => a + b, 0) || 1;
      let acc = 0;
      for (let i = 0; i < words.length; i++) {
        const s = mapOffset((acc / totalW) * totalSpeechDur);
        acc += weights[i];
        const e = mapOffset((acc / totalW) * totalSpeechDur);
        allWords.push({
          word: words[i],
          start: Number(s.toFixed(4)),
          end: Number(Math.max(s + 0.025, e).toFixed(4)),
          sceneId: cue.sceneId,
          cueId: cue.id,
          isEstimated: true,
          syllables: countTurkishSyllables(words[i]),
        });
      }
    }
  }

  return {
    engineVersion: '3.5',
    videoId: params.videoId,
    audioFileName: params.audioFileName,
    audioDurationSec: Number(params.audioDurationSec.toFixed(6)),
    voiceModel: params.voiceModel,
    alignmentStatus: status,
    verifiedWordLevel: false,
    fallbackReason: params.fallbackReason,
    attemptedLevels: params.attemptedLevels,
    originalText,
    normalizedText: normalized.spokenNormalized,
    characterAlignment: null,
    words: allWords,
    sentences,
    measuredSilenceIntervals: params.silences,
    measuredSpeechIntervals: speechIntervals,
    generatedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Script Duration Engine (§14)
// ---------------------------------------------------------------------------

/**
 * Projedeki mevcut 19 ElevenLabs (Zuhal - Turkish Narrator) ses dosyası üzerinden ölçülen
 * gerçek konuşma hızı istatistikleri (1500 kelime / 712.51 sn = 2.105 kelime/sn).
 * Ölçüm bulunmayan yeni senaryolarda güvenli varsayılan olarak 2.0 kelime/sn kullanılır (22–30 sn ≈ 44–60 kelime).
 */
export const MEASURED_ZUHAL_SPEECH_STATS = {
  projectCount: 19,
  totalWords: 1500,
  totalDurationSec: 712.51,
  avgWordsPerSec: 2.105,
  fallbackWordsPerSec: 2.0,
  minWordsPerSec: 1.943,
  maxWordsPerSec: 2.486,
  calibrationSourceTr:
    'Projedeki 19 Zuhal ElevenLabs MP3 dosyasının ffprobe süresi ve okunan kelime sayısından ölçüldü (hız 1.0x).',
} as const;

export interface WordsPerSecBudgetEstimate {
  wordCount: number;
  wordsPerSecUsed: number;
  estimatedSecAtWps: number;
  recommended22to30SecWords: readonly [number, number];
  max36SecWords: number;
}

export function estimateWordsPerSecBudget(
  scriptText: string,
  wordsPerSec: number = MEASURED_ZUHAL_SPEECH_STATS.fallbackWordsPerSec
): WordsPerSecBudgetEstimate {
  const norm = normalizeTurkishText(scriptText);
  const wps = Math.max(1.2, Math.min(3.5, wordsPerSec));
  const wordCount = norm.tokens.length;
  return {
    wordCount,
    wordsPerSecUsed: Number(wps.toFixed(3)),
    estimatedSecAtWps: Number((wordCount / wps).toFixed(2)),
    recommended22to30SecWords: [Math.round(22 * wps), Math.round(30 * wps)] as const,
    max36SecWords: Math.round(36 * wps),
  };
}

export interface ScriptDurationEstimate {
  wordCount: number;
  syllableCount: number;
  sentenceCount: number;
  estimatedSec: number;
  targetRangeSec: readonly [number, number];
  maxSec: number;
  status: 'in_target' | 'above_ideal_within_max' | 'too_long' | 'too_short';
  recommendedWordDelta: number;
  wordsPerSecBudget?: WordsPerSecBudgetEstimate;
  splitSeriesSuggestionTr?: string;
  /** Always requires user approval & bounded attempts before paid TTS regeneration. */
  regenGuard: {
    requireUserApproval: true;
    maxRegenAttempts: number;
    neverSpeedUpAudio: true;
  };
}

/**
 * Estimates spoken Turkish narration duration from measured ElevenLabs voice speed.
 * Default calibration derived from real Zuhal Turkish Narrator `bathroom` MP3:
 * 92 words / 276 syllables / 10 pauses across 47.57s (~5.80 syl/sec incl. pauses).
 * When `channelDataRules` is true (v3.6.4), targets 22–30s (hard max 36s -> 2-part series suggestion).
 */
export function estimateTurkishScriptDuration(
  scriptText: string,
  options?: {
    syllablesPerSec?: number;
    pauseSecPerSentence?: number;
    targetMinSec?: number;
    targetMaxSec?: number;
    hardMaxSec?: number;
    maxRegenAttempts?: number;
    channelDataRules?: boolean;
    wordsPerSec?: number;
  }
): ScriptDurationEstimate {
  const norm = normalizeTurkishText(scriptText);
  const words = norm.tokens;
  const sentences = scriptText
    .split(/[.!?…]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const commas = (scriptText.match(/[,;:]/g) || []).length;

  // Measured from Zuhal real MP3 (41.3s active speech for ~276 syllables -> ~6.68 active syl/s)
  const sylRate = options?.syllablesPerSec ?? 6.68;
  const sentPause = options?.pauseSecPerSentence ?? 0.43;
  const commaPause = 0.17;
  const isV364 = Boolean(options?.channelDataRules);
  const targetMin = options?.targetMinSec ?? (isV364 ? 22 : 35);
  const targetMax = options?.targetMaxSec ?? (isV364 ? 30 : 42);
  const hardMax = options?.hardMaxSec ?? (isV364 ? 36 : 48);
  const idealMid = (targetMin + targetMax) / 2;

  const speechSec = norm.syllableCount / sylRate;
  const pausesSec = Math.max(0, sentences.length - 1) * sentPause + commas * commaPause + 0.25;
  const estimatedSec = Number((speechSec + pausesSec).toFixed(2));

  let status: ScriptDurationEstimate['status'] = 'in_target';
  let recommendedWordDelta = 0;
  const avgSecPerWord = words.length > 0 ? estimatedSec / words.length : 0.48;

  if (estimatedSec > hardMax) {
    status = 'too_long';
    recommendedWordDelta = -Math.ceil((estimatedSec - targetMax) / avgSecPerWord);
  } else if (estimatedSec > targetMax) {
    status = 'above_ideal_within_max';
    recommendedWordDelta = -Math.ceil((estimatedSec - (isV364 ? idealMid : 39.5)) / avgSecPerWord);
  } else if (estimatedSec < targetMin) {
    status = 'too_short';
    recommendedWordDelta = Math.ceil(((isV364 ? idealMid : 38) - estimatedSec) / avgSecPerWord);
  }

  const wordsPerSecBudget = estimateWordsPerSecBudget(
    scriptText,
    options?.wordsPerSec ?? MEASURED_ZUHAL_SPEECH_STATS.fallbackWordsPerSec
  );

  const splitSeriesSuggestionTr =
    isV364 && estimatedSec > hardMax
      ? `Tahmini süre (${estimatedSec} sn) ${hardMax} sn üst sınırını aşıyor. Ses hızını değiştirmeden (1.0x) metni ${wordsPerSecBudget.recommended22to30SecWords[0]}–${wordsPerSecBudget.recommended22to30SecWords[1]} kelimeye kısaltın veya "2 parçalı seri"ye bölün.`
      : undefined;

  return {
    wordCount: words.length,
    syllableCount: norm.syllableCount,
    sentenceCount: sentences.length,
    estimatedSec,
    targetRangeSec: [targetMin, targetMax] as const,
    maxSec: hardMax,
    status,
    recommendedWordDelta,
    wordsPerSecBudget,
    splitSeriesSuggestionTr,
    regenGuard: {
      requireUserApproval: true,
      maxRegenAttempts: options?.maxRegenAttempts ?? 2,
      neverSpeedUpAudio: true,
    },
  };
}

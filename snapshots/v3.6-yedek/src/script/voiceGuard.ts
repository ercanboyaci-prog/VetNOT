import { isScriptReadyForVoice, type ScriptGateState } from './scriptGate';
import { transcribeAudioAndCompareWer, type TranscriptCheckResult } from './transcriptCheck';

export interface VoiceWordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface VoiceCharacterAlignment {
  characters: string[];
  characterStartTimesSeconds: number[];
  characterEndTimesSeconds: number[];
}

export interface GenerateVoiceOptions {
  /** Zorunlu Seslendirme Kalite Kapısı durumu — approveScript() başarısızsa çağrı reddedilir */
  gateState: ScriptGateState;
  voiceId: string;
  apiKey?: string;
  modelId?: string;
  stability?: number;
  similarityBoost?: number;
  maxRetries?: number;
  userApprovedPaidCall: boolean;
  /** İstemci ortamında sunucu proxy yolu (ör. /api/tts/generate) veya testler için override */
  endpointOverride?: string;
  fetchImpl?: typeof fetch;
  /** MP3 üretildikten sonra otomatik yazıya çevirip wordErrorRate (> %5 uyarı) kontrolü için ASR geri çağrısı */
  transcribeFn?: (audio: { audioBase64: string; mimeType: string }) => Promise<string>;
  transcribeEndpoint?: string;
}

export interface GenerateVoiceResult {
  audioBase64: string;
  mimeType: 'audio/mpeg';
  modelId: string;
  characterAlignment: VoiceCharacterAlignment | null;
  words: VoiceWordTimestamp[];
  alignmentStatus: 'provider_alignment' | 'estimated_word_fallback';
  transcriptCheck: TranscriptCheckResult;
}

export class VoiceGuardError extends Error {
  public readonly reasons: string[];
  constructor(message: string, reasons: string[] = []) {
    super(message);
    this.name = 'VoiceGuardError';
    this.reasons = reasons;
  }
}

export function mergeCharsToTurkishWords(align: VoiceCharacterAlignment): VoiceWordTimestamp[] {
  const words: VoiceWordTimestamp[] = [];
  let buf = '';
  let wStart = -1;
  let wEnd = -1;

  for (let i = 0; i < align.characters.length; i++) {
    const ch = align.characters[i];
    const s = align.characterStartTimesSeconds[i] ?? 0;
    const e = align.characterEndTimesSeconds[i] ?? s;

    if (/\s/.test(ch)) {
      if (buf.trim()) {
        words.push({
          word: buf.trim(),
          start: Number(wStart.toFixed(4)),
          end: Number(wEnd.toFixed(4)),
        });
      }
      buf = '';
      wStart = -1;
      wEnd = -1;
    } else {
      if (wStart < 0) wStart = s;
      wEnd = Math.max(wEnd, e);
      buf += ch;
    }
  }
  if (buf.trim()) {
    words.push({
      word: buf.trim(),
      start: Number(wStart.toFixed(4)),
      end: Number(wEnd.toFixed(4)),
    });
  }
  return words;
}

export function assertVoiceGatePassed(gateState: ScriptGateState): void {
  if (!isScriptReadyForVoice(gateState)) {
    const reasons =
      gateState.blockingReasons.length > 0
        ? gateState.blockingReasons
        : ['Seslendirme metni approveScript() ile onaylanmadı veya metin onay sonrası değişti.'];
    throw new VoiceGuardError(
      `Seslendirme Kalite Kapısı engellendi: ${reasons.join(' ')}`,
      reasons
    );
  }
}

/**
 * ElevenLabs TTS API'yi çağıran TEK merkezi kapılı fonksiyon.
 * Projedeki başka hiçbir dosya doğrudan api.elevenlabs.io çağrısı yapamaz.
 */
export async function generateVoice(opts: GenerateVoiceOptions): Promise<GenerateVoiceResult> {
  // 1. Zorunlu Seslendirme Kalite Kapısı kontrolü
  assertVoiceGatePassed(opts.gateState);

  // 2. Açık kullanıcı ödeme/çağrı onayı zorunluluğu
  if (!opts.userApprovedPaidCall) {
    throw new VoiceGuardError(
      'Ücretli ElevenLabs TTS çağrısı için açık kullanıcı onayı (userApprovedPaidCall=true) gereklidir.',
      ['Kullanıcı çağrı onayı eksik.']
    );
  }

  const isProxyEndpoint = Boolean(opts.endpointOverride && opts.endpointOverride.startsWith('/'));
  if (!isProxyEndpoint && (!opts.apiKey || opts.apiKey === 'MY_ELEVENLABS_API_KEY')) {
    throw new VoiceGuardError(
      'Geçerli sunucu tarafı ELEVENLABS_API_KEY tanımlı değil.',
      ['ELEVENLABS_API_KEY eksik.']
    );
  }

  const modelId = opts.modelId ?? 'eleven_multilingual_v2';
  const maxRetries = Math.min(3, Math.max(0, opts.maxRetries ?? 2));
  const url =
    opts.endpointOverride ??
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(opts.voiceId)}/with-timestamps`;
  const fetchFn = opts.fetchImpl ?? fetch;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (opts.apiKey && !isProxyEndpoint) {
        headers['xi-api-key'] = opts.apiKey;
      }

      const res = await fetchFn(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          voiceId: opts.voiceId,
          text: opts.gateState.finalText,
          model_id: modelId,
          voice_settings: {
            stability: opts.stability ?? 0.5,
            similarity_boost: opts.similarityBoost ?? 0.75,
          },
        }),
      });

      if (!res.ok) {
        if (res.status >= 500 && attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw new VoiceGuardError(`ElevenLabs HTTP ${res.status}`, [`HTTP ${res.status}`]);
      }

      const data = (await res.json()) as {
        audio_base64: string;
        transcript?: string;
        alignment?: {
          characters: string[];
          character_start_times_seconds: number[];
          character_end_times_seconds: number[];
        } | null;
      };

      const charAlign: VoiceCharacterAlignment | null = data.alignment
        ? {
            characters: data.alignment.characters,
            characterStartTimesSeconds: data.alignment.character_start_times_seconds,
            characterEndTimesSeconds: data.alignment.character_end_times_seconds,
          }
        : null;
      const words = charAlign ? mergeCharsToTurkishWords(charAlign) : [];

      // 3. MP3 üretildikten sonra yazıya çevirip wordErrorRate (%5 üstü uyarı) kontrolü
      const transcriptCheck = await transcribeAudioAndCompareWer({
        referenceText: opts.gateState.finalText,
        audioBase64: data.audio_base64,
        mimeType: 'audio/mpeg',
        manualTranscript: data.transcript,
        transcribeFn: opts.transcribeFn,
        transcribeEndpoint: opts.transcribeEndpoint,
      });

      return {
        audioBase64: data.audio_base64,
        mimeType: 'audio/mpeg',
        modelId,
        characterAlignment: charAlign,
        words,
        alignmentStatus: words.length > 0 ? 'provider_alignment' : 'estimated_word_fallback',
        transcriptCheck,
      };
    } catch (err) {
      lastErr = err;
      if (attempt < maxRetries && !(err instanceof VoiceGuardError && err.reasons.length > 0)) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      } else {
        break;
      }
    }
  }

  if (lastErr instanceof VoiceGuardError) throw lastErr;
  throw new VoiceGuardError(
    lastErr instanceof Error ? lastErr.message : 'ElevenLabs isteği başarısız oldu.'
  );
}

export interface WordErrorRateResult {
  wer: number;
  werPercent: number;
  distance: number;
  substitutions: number;
  insertions: number;
  deletions: number;
  refWordCount: number;
  hypWordCount: number;
  thresholdPercent: 5;
  exceedsWarningThreshold: boolean;
  warningMessageTr: string | null;
}

export interface TranscriptCheckResult {
  status: 'verified_match' | 'warning_high_wer' | 'NOT_TESTED';
  referenceText: string;
  transcript: string | null;
  werReport: WordErrorRateResult | null;
  noteTr: string;
}

export function normalizeTurkishForWer(text: string): string[] {
  const cleaned = text
    .toLocaleLowerCase('tr-TR')
    .replace(/[.,!?;:"'«»()\[\]{}…—–\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  return cleaned.split(' ');
}

/**
 * Standart Levenshtein kelime düzenleme mesafesine göre Kelime Hata Oranı (WER) hesaplar.
 * %5 üzeri WER değerinde `exceedsWarningThreshold: true` döner.
 */
export function wordErrorRate(referenceText: string, hypothesisText: string): WordErrorRateResult {
  const ref = normalizeTurkishForWer(referenceText);
  const hyp = normalizeTurkishForWer(hypothesisText);
  const n = ref.length;
  const m = hyp.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  const op: Array<Array<'eq' | 'sub' | 'ins' | 'del'>> = Array.from({ length: n + 1 }, () =>
    Array<'eq' | 'sub' | 'ins' | 'del'>(m + 1).fill('eq')
  );

  for (let i = 0; i <= n; i++) {
    dp[i][0] = i;
    op[i][0] = 'del';
  }
  for (let j = 0; j <= m; j++) {
    dp[0][j] = j;
    op[0][j] = 'ins';
  }
  op[0][0] = 'eq';

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (ref[i - 1] === hyp[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
        op[i][j] = 'eq';
      } else {
        const sub = dp[i - 1][j - 1] + 1;
        const del = dp[i - 1][j] + 1;
        const ins = dp[i][j - 1] + 1;
        if (sub <= del && sub <= ins) {
          dp[i][j] = sub;
          op[i][j] = 'sub';
        } else if (del <= ins) {
          dp[i][j] = del;
          op[i][j] = 'del';
        } else {
          dp[i][j] = ins;
          op[i][j] = 'ins';
        }
      }
    }
  }

  let substitutions = 0;
  let insertions = 0;
  let deletions = 0;
  let ci = n;
  let cj = m;
  while (ci > 0 || cj > 0) {
    const step = op[ci][cj];
    if (step === 'eq') {
      ci--;
      cj--;
    } else if (step === 'sub') {
      substitutions++;
      ci--;
      cj--;
    } else if (step === 'del') {
      deletions++;
      ci--;
    } else {
      insertions++;
      cj--;
    }
  }

  const distance = dp[n][m];
  const denom = Math.max(1, n);
  const wer = Number((distance / denom).toFixed(4));
  const werPercent = Number((wer * 100).toFixed(2));
  const exceedsWarningThreshold = wer > 0.05;

  return {
    wer,
    werPercent,
    distance,
    substitutions,
    insertions,
    deletions,
    refWordCount: n,
    hypWordCount: m,
    thresholdPercent: 5,
    exceedsWarningThreshold,
    warningMessageTr: exceedsWarningThreshold
      ? `Uyarı: Transkript Kelime Hata Oranı (%${werPercent.toFixed(1)}) %5 eşiğinin üzerinde! Seslendirmede telaffuz/kelime kayması olabilir.`
      : null,
  };
}

export async function transcribeAudioAndCompareWer(params: {
  referenceText: string;
  audioBase64?: string;
  mimeType?: string;
  manualTranscript?: string;
  transcribeFn?: (audio: { audioBase64: string; mimeType: string }) => Promise<string>;
  transcribeEndpoint?: string;
}): Promise<TranscriptCheckResult> {
  const mimeType = params.mimeType ?? 'audio/mpeg';
  let transcript: string | null = params.manualTranscript?.trim() || null;

  if (!transcript && params.audioBase64 && params.transcribeFn) {
    transcript = (await params.transcribeFn({ audioBase64: params.audioBase64, mimeType })).trim();
  } else if (!transcript && params.audioBase64 && params.transcribeEndpoint) {
    try {
      const res = await fetch(params.transcribeEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audioBase64: params.audioBase64, mimeType }),
      });
      if (res.ok) {
        const data = (await res.json()) as { transcript?: string; text?: string };
        transcript = (data.transcript ?? data.text ?? '').trim() || null;
      }
    } catch {
      transcript = null;
    }
  }

  if (!transcript) {
    return {
      status: 'NOT_TESTED',
      referenceText: params.referenceText,
      transcript: null,
      werReport: null,
      noteTr:
        'NOT_TESTED: Canlı ses-metin (ASR) servisi yapılandırılmadığı için MP3 otomatik yazıya çevrilemedi; transkript yapıştırarak %5 WER kontrolü yapabilirsiniz.',
    };
  }

  const werReport = wordErrorRate(params.referenceText, transcript);
  return {
    status: werReport.exceedsWarningThreshold ? 'warning_high_wer' : 'verified_match',
    referenceText: params.referenceText,
    transcript,
    werReport,
    noteTr: werReport.exceedsWarningThreshold
      ? werReport.warningMessageTr!
      : `Transkript doğrulandı: WER %${werReport.werPercent.toFixed(1)} (≤ %5 eşiği içinde).`,
  };
}

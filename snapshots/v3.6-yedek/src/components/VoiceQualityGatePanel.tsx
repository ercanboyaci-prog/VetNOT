import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit3,
  Mic,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { PhraseCue, VideoProjectSpec } from '../engine/types';
import {
  acceptRowSuggestion,
  answerUnsafeRow,
  approveScript,
  createScriptGateState,
  editRowText,
  isScriptReadyForVoice,
  type ScriptGateState,
} from '../script/scriptGate';
import {
  transcribeAudioAndCompareWer,
  wordErrorRate,
  type TranscriptCheckResult,
} from '../script/transcriptCheck';
import { generateVoice } from '../script/voiceGuard';

interface VoiceQualityGatePanelProps {
  project: VideoProjectSpec;
  cues: PhraseCue[];
  audioFileName: string;
  onAudioGenerated?: (audioBase64: string) => void;
}

export const VoiceQualityGatePanel: React.FC<VoiceQualityGatePanelProps> = ({
  project,
  cues,
  audioFileName,
  onAudioGenerated,
}) => {
  const initialScript = cues.map((c) => c.text.trim()).filter(Boolean).join(' ');
  const [gateState, setGateState] = useState<ScriptGateState>(() =>
    createScriptGateState(initialScript, { projectId: project.id })
  );
  const [editingRowIdx, setEditingRowIdx] = useState<number | null>(null);
  const [approvalFeedback, setApprovalFeedback] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [voiceGenError, setVoiceGenError] = useState<string | null>(null);
  const [transcriptCheck, setTranscriptCheck] = useState<TranscriptCheckResult | null>(null);
  const [manualAsrInput, setManualAsrInput] = useState<string>('');
  const [fullScriptDraft, setFullScriptDraft] = useState<string>(initialScript);

  // Proje veya cue listesi değiştiğinde kapıyı sıfırla
  useEffect(() => {
    const joined = cues.map((c) => c.text.trim()).filter(Boolean).join(' ');
    setGateState(createScriptGateState(joined, { projectId: project.id }));
    setFullScriptDraft(joined);
    setEditingRowIdx(null);
    setApprovalFeedback(null);
    setVoiceGenError(null);
    setTranscriptCheck(null);
    setManualAsrInput('');
  }, [project.id, cues]);

  const readyForVoice = isScriptReadyForVoice(gateState);
  const blockingReasons = gateState.blockingReasons;

  const handleLoadDraftScript = (text: string) => {
    setFullScriptDraft(text);
    // Metin değişirse onayı sıfırla (createScriptGateState approved: false döner)
    setGateState(createScriptGateState(text, { projectId: project.id }));
    setApprovalFeedback(null);
    setEditingRowIdx(null);
  };

  const handleAcceptSuggestion = (rowIndex: number) => {
    setGateState((prev) => {
      const next = acceptRowSuggestion(prev, rowIndex);
      setFullScriptDraft(next.finalText);
      return next;
    });
    setApprovalFeedback(null);
  };

  const handleEditRow = (rowIndex: number, newText: string) => {
    setGateState((prev) => {
      const next = editRowText(prev, rowIndex, newText);
      setFullScriptDraft(next.finalText);
      return next;
    });
    setApprovalFeedback('Metin değişti — seslendirme onayı sıfırlandı.');
  };

  const handleUnsafeAnswer = (rowIndex: number, answer: string, updatedText?: string) => {
    setGateState((prev) => {
      const next = answerUnsafeRow(prev, rowIndex, answer, updatedText);
      setFullScriptDraft(next.finalText);
      return next;
    });
    setApprovalFeedback(null);
  };

  const handleApproveScript = () => {
    const res = approveScript(gateState);
    setGateState(res.state);
    if (res.ok) {
      setApprovalFeedback('Onaylandı — metin değişmedikçe ses üretime hazır.');
    } else {
      setApprovalFeedback(
        `Onay verilemedi: ${res.blockingReasons.join(' ')}`
      );
    }
  };

  const handleGenerateVoice = async () => {
    if (!readyForVoice || blockingReasons.length > 0) return;
    setIsGenerating(true);
    setVoiceGenError(null);
    try {
      const result = await generateVoice({
        gateState,
        voiceId: 'zuhal-v4',
        userApprovedPaidCall: true,
        endpointOverride: '/api/tts/generate',
        transcribeEndpoint: '/api/transcribe',
      });
      setTranscriptCheck(result.transcriptCheck);
      if (onAudioGenerated && result.audioBase64) {
        onAudioGenerated(result.audioBase64);
      }
    } catch (err) {
      setVoiceGenError(
        err instanceof Error
          ? err.message
          : 'Ses üretimi çağrısı tamamlanamadı.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleVerifyTranscriptWer = async () => {
    if (manualAsrInput.trim()) {
      const werReport = wordErrorRate(gateState.finalText, manualAsrInput);
      setTranscriptCheck({
        status: werReport.exceedsWarningThreshold ? 'warning_high_wer' : 'verified_match',
        referenceText: gateState.finalText,
        transcript: manualAsrInput.trim(),
        werReport,
        noteTr: werReport.exceedsWarningThreshold
          ? werReport.warningMessageTr!
          : `Transkript doğrulandı: WER %${werReport.werPercent.toFixed(1)} (≤ %5 eşiği içinde).`,
      });
      return;
    }
    const res = await transcribeAudioAndCompareWer({
      referenceText: gateState.finalText,
      transcribeEndpoint: '/api/transcribe',
    });
    setTranscriptCheck(res);
  };

  return (
    <div className="pt-4 border-t border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            {readyForVoice ? (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ) : (
              <ShieldAlert className="w-4 h-4 text-amber-400" />
            )}
            Seslendirme Kalite Kapısı (Önce / Sonra Denetimi)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Cümle bazında okunabilirlik, dil bilgisi, anlam ve bilimsel doğruluk kontrolü. Metin
            değişirse onay otomatik sıfırlanır.
          </p>
        </div>

        {/* "Ses üretime hazır" etiketi YALNIZCA approveScript() başarılıysa görünür */}
        {readyForVoice ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-600/60">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Ses üretime hazır
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-950/60 text-amber-200 border border-amber-700/60">
            <AlertTriangle className="w-3.5 h-3.5" />
            Onay Bekliyor / Kilitli
          </span>
        )}
      </div>

      {/* Düzenlenebilir Taslak Seslendirme Metni */}
      <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/90 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <label className="font-semibold text-slate-200" htmlFor="voice-gate-draft-textarea">
            Seslendirme Metni Taslağı (Düzenlenince onay sıfırlanır)
          </label>
          <span className="text-[11px] text-slate-400 font-mono">
            {gateState.rows.length} cümle · {gateState.scriptHash}
          </span>
        </div>
        <textarea
          id="voice-gate-draft-textarea"
          rows={3}
          value={fullScriptDraft}
          onChange={(e) => handleLoadDraftScript(e.target.value)}
          className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs leading-relaxed focus:outline-none focus:border-amber-400"
        />
      </div>

      {/* Önce / Sonra Tablosu */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 bg-slate-900/80">
              <th className="py-2.5 px-2.5 font-semibold">#</th>
              <th className="py-2.5 px-2.5 font-semibold">Orijinal (Önce)</th>
              <th className="py-2.5 px-2.5 font-semibold">Düzeltilmiş / Güncel (Sonra)</th>
              <th className="py-2.5 px-2.5 font-semibold">Verdict &amp; 4 Puan</th>
              <th className="py-2.5 px-2.5 font-semibold">Sorunlar &amp; claimsToVerify</th>
              <th className="py-2.5 px-2.5 font-semibold text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {gateState.rows.map((row) => {
              const isEditing = editingRowIdx === row.index;
              const isUnsafe = row.verdict === 'unsafe';
              const isFixable = row.verdict === 'fixable';
              return (
                <tr key={row.id} className="border-b border-slate-800/70 align-top">
                  <td className="py-2.5 px-2.5 font-mono text-slate-400">{row.index}</td>
                  <td className="py-2.5 px-2.5 text-slate-300 min-w-[160px]">{row.original}</td>
                  <td className="py-2.5 px-2.5 min-w-[200px] space-y-2">
                    {isEditing ? (
                      <textarea
                        rows={2}
                        value={row.activeText}
                        onChange={(e) => handleEditRow(row.index, e.target.value)}
                        className="w-full p-2 rounded bg-slate-900 border border-sky-500 text-slate-100 text-xs"
                      />
                    ) : (
                      <div className="space-y-1">
                        <div className="text-slate-100 font-medium">{row.activeText}</div>
                        {!isUnsafe && row.corrected !== row.activeText && (
                          <div className="text-[11px] text-sky-300 bg-sky-950/40 border border-sky-800/50 rounded px-2 py-1">
                            Öneri: {row.corrected}
                          </div>
                        )}
                      </div>
                    )}

                    {/* "unsafe" satırlarda kullanıcıya soru göster — cevapsız satırı otomatik düzeltme */}
                    {isUnsafe && row.userQuestion && (
                      <div className="p-2 rounded-lg bg-red-950/40 border border-red-700/60 space-y-1.5 text-[11px]">
                        <div className="font-semibold text-red-200">{row.userQuestion}</div>
                        <input
                          type="text"
                          placeholder="Yanıtınızı yazın ve satırı elle güvenli biçimde düzenleyin..."
                          value={row.userAnswer}
                          onChange={(e) => handleUnsafeAnswer(row.index, e.target.value)}
                          className="w-full px-2 py-1 rounded bg-slate-950 border border-red-700/60 text-slate-100 text-[11px]"
                        />
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-2.5 min-w-[165px] space-y-1.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                        row.verdict === 'pass'
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                          : row.verdict === 'fixable'
                            ? 'bg-amber-950/70 text-amber-200 border-amber-700'
                            : 'bg-red-950/70 text-red-300 border-red-700'
                      }`}
                    >
                      {row.verdict}
                    </span>
                    <div className="grid grid-cols-2 gap-1 text-[10px] font-mono tabular-nums text-slate-300">
                      <span>Okunabilirlik: {row.scores.readability}</span>
                      <span>Dil Bilgisi: {row.scores.grammar}</span>
                      <span>Anlam: {row.scores.meaning}</span>
                      <span>Bilimsel: {row.scores.scientificAccuracy}</span>
                    </div>
                  </td>

                  <td className="py-2.5 px-2.5 min-w-[180px] space-y-1 text-[11px]">
                    {row.issues.length === 0 ? (
                      <span className="text-emerald-300">Sorun yok</span>
                    ) : (
                      <ul className="space-y-0.5 text-amber-200">
                        {row.issues.map((iss, i) => (
                          <li key={i}>• {iss}</li>
                        ))}
                      </ul>
                    )}
                    {row.claimsToVerify.length > 0 && (
                      <div className="pt-1 text-[10px] text-red-300 font-medium">
                        claimsToVerify: {row.claimsToVerify.join(' | ')}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-2.5 text-right whitespace-nowrap space-y-1.5">
                    <div className="flex flex-col items-end gap-1">
                      <button
                        type="button"
                        disabled={isUnsafe || (!isFixable && row.corrected === row.activeText)}
                        onClick={() => handleAcceptSuggestion(row.index)}
                        title={
                          isUnsafe
                            ? 'unsafe satır otomatik düzeltilemez; soru yanıtlanıp elle düzenlenmelidir'
                            : 'Önerilen düzeltmeyi kabul et'
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold bg-emerald-600/80 hover:bg-emerald-500 text-white disabled:opacity-40 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Düzeltmeyi kabul et
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingRowIdx(isEditing ? null : row.index)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        {isEditing ? 'Düzenlemeyi bitir' : 'Elle düzenle'}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Onay ve Ses Üret Çubuğu */}
      <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/90 space-y-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleApproveScript}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Onayla (ses üretime hazır)
          </button>

          <button
            type="button"
            disabled={!readyForVoice || blockingReasons.length > 0 || isGenerating}
            onClick={handleGenerateVoice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            {isGenerating ? 'Ses Üretiliyor...' : 'Ses Üret'}
          </button>

          {readyForVoice && (
            <span className="text-emerald-300 font-semibold">
              ✓ Ses üretime hazır (generateVoice kapısı açık)
            </span>
          )}
        </div>

        {/* Engelleyici sorunlar varken nedeni açıkça göster */}
        {blockingReasons.length > 0 && (
          <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-700/60 text-amber-200 space-y-1">
            <div className="font-semibold">
              &quot;Ses Üret&quot; düğmesi şu nedenlerle pasif:
            </div>
            <ul className="space-y-0.5 text-[11px]">
              {blockingReasons.map((reason, idx) => (
                <li key={idx}>• {reason}</li>
              ))}
            </ul>
          </div>
        )}

        {approvalFeedback && (
          <div className="text-[11px] text-sky-300">{approvalFeedback}</div>
        )}

        {voiceGenError && (
          <div className="p-2 rounded-lg bg-red-950/40 border border-red-700/60 text-red-200 text-[11px]">
            {voiceGenError}
          </div>
        )}
      </div>

      {/* MP3 Üretim Sonrası Transkript & Word Error Rate (>%5 Uyarı) Kontrolü */}
      <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/90 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-semibold text-white">
              MP3 Sonrası Transkript &amp; Kelime Hata Oranı (wordErrorRate) Kontrolü
            </h4>
            <p className="text-[11px] text-slate-400">
              Aktif ses ({audioFileName}) veya üretilen MP3 yazıya çevrilip onaylı metinle
              karşılaştırılır; %5 üzeri sapmada uyarı verilir.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVerifyTranscriptWer}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer"
          >
            WER Karşılaştır
          </button>
        </div>

        <input
          type="text"
          value={manualAsrInput}
          onChange={(e) => setManualAsrInput(e.target.value)}
          placeholder="MP3 transkriptini yapıştırın veya canlı ASR ile karşılaştırmak için 'WER Karşılaştır'a tıklayın..."
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs"
        />

        {transcriptCheck && (
          <div
            className={`p-2.5 rounded-lg border text-[11px] space-y-1 ${
              transcriptCheck.status === 'warning_high_wer'
                ? 'bg-red-950/50 border-red-700 text-red-200'
                : transcriptCheck.status === 'verified_match'
                  ? 'bg-emerald-950/50 border-emerald-700 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            <div className="font-semibold">{transcriptCheck.noteTr}</div>
            {transcriptCheck.werReport && (
              <div className="font-mono text-[10px] opacity-90">
                WER: %{transcriptCheck.werReport.werPercent.toFixed(2)} · Mesafe:{' '}
                {transcriptCheck.werReport.distance} (Değiştirme:{' '}
                {transcriptCheck.werReport.substitutions}, Ekleme:{' '}
                {transcriptCheck.werReport.insertions}, Silme:{' '}
                {transcriptCheck.werReport.deletions}) · Referans:{' '}
                {transcriptCheck.werReport.refWordCount} kelime
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

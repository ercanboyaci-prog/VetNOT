import type { ScientificClaimRecord } from '../engine/contentIntelligenceEngine';
import {
  reviewSentence,
  splitTurkishSentences,
  type ScriptScoreBreakdown,
  type ScriptVerdict,
} from './scriptReview';

export interface ScriptGateRow {
  id: string;
  index: number;
  /** İlk gelen cümle (Önce) */
  original: string;
  /** Düzeltme önerisi ("unsafe" satırlarda otomatik düzeltilmez; original kalır) */
  corrected: string;
  /** Kullanıcının kabul ettiği veya elle düzenlediği güncel metin (Sonra) */
  activeText: string;
  verdict: ScriptVerdict;
  scores: ScriptScoreBreakdown;
  issues: string[];
  claimsToVerify: string[];
  userQuestion?: string;
  /** "unsafe" satırda kullanıcının verdiği yanıt/açıklama */
  userAnswer: string;
  acceptedSuggestion: boolean;
  manuallyEdited: boolean;
}

export interface ScriptGateState {
  projectId?: string;
  originalText: string;
  rows: ScriptGateRow[];
  finalText: string;
  scriptHash: string;
  approved: boolean;
  approvedHash: string | null;
  approvedAt: string | null;
  blockingReasons: string[];
  ttsReady: boolean;
}

export interface ScriptApprovalResult {
  ok: boolean;
  state: ScriptGateState;
  blockingReasons: string[];
}

export function computeScriptHash(text: string): string {
  const normalized = text.trim();
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `sg_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function buildFinalScriptText(rows: Pick<ScriptGateRow, 'activeText'>[]): string {
  return rows
    .map((r) => r.activeText.trim())
    .filter(Boolean)
    .join(' ');
}

export function getPreApprovalBlockingReasons(rows: ScriptGateRow[]): string[] {
  const reasons: string[] = [];
  if (rows.length === 0 || buildFinalScriptText(rows).trim().length === 0) {
    reasons.push('Seslendirme metni boş olamaz.');
    return reasons;
  }

  for (const row of rows) {
    if (row.verdict === 'unsafe') {
      if (!row.userAnswer || row.userAnswer.trim().length < 3) {
        reasons.push(
          `Satır #${row.index} ("unsafe"): Kullanıcı sorusu yanıtlanmadan ses üretilemez.`
        );
      } else {
        reasons.push(
          `Satır #${row.index} ("unsafe"): Riskli/doğrulanmamış ifade güvenli biçimde elle düzenlenmeden ses üretilemez.`
        );
      }
    } else if (row.verdict === 'fixable') {
      const hasHardFixable = row.issues.length > 0;
      if (hasHardFixable && !row.acceptedSuggestion && !row.manuallyEdited) {
        reasons.push(
          `Satır #${row.index}: Önerilen düzeltme kabul edilmeli veya satır elle düzenlenmelidir.`
        );
      }
    }
  }

  return reasons;
}

function recomputeGateDerivedState(
  state: Omit<ScriptGateState, 'finalText' | 'scriptHash' | 'blockingReasons' | 'ttsReady'>
): ScriptGateState {
  const finalText = buildFinalScriptText(state.rows);
  const scriptHash = computeScriptHash(finalText);
  const preReasons = getPreApprovalBlockingReasons(state.rows);

  // Metin değiştiyse onay geçersiz kalır
  const hashMatches = Boolean(state.approved && state.approvedHash && state.approvedHash === scriptHash);
  const effectiveApproved = hashMatches && preReasons.length === 0;

  const blockingReasons = [...preReasons];
  if (!effectiveApproved && preReasons.length === 0) {
    blockingReasons.push('Son metin henüz "Onayla (ses üretime hazır)" ile onaylanmadı.');
  }

  return {
    ...state,
    approved: effectiveApproved,
    approvedHash: effectiveApproved ? state.approvedHash : null,
    approvedAt: effectiveApproved ? state.approvedAt : null,
    finalText,
    scriptHash,
    blockingReasons,
    ttsReady: effectiveApproved && preReasons.length === 0,
  };
}

export function createScriptGateState(
  input: string | string[],
  options?: { projectId?: string; claims?: ScientificClaimRecord[] }
): ScriptGateState {
  const sentences = Array.isArray(input)
    ? input.map((s) => s.trim()).filter(Boolean)
    : splitTurkishSentences(input);

  const rows: ScriptGateRow[] = sentences.map((sentence, idx) => {
    const rev = reviewSentence(sentence, idx + 1, { claims: options?.claims });
    return {
      id: `row-${idx + 1}`,
      index: idx + 1,
      original: rev.original,
      corrected: rev.corrected,
      activeText: rev.original,
      verdict: rev.verdict,
      scores: rev.scores,
      issues: rev.issues,
      claimsToVerify: rev.claimsToVerify,
      userQuestion: rev.userQuestion,
      userAnswer: '',
      acceptedSuggestion: false,
      manuallyEdited: false,
    };
  });

  return recomputeGateDerivedState({
    projectId: options?.projectId,
    originalText: sentences.join(' '),
    rows,
    approved: false,
    approvedHash: null,
    approvedAt: null,
  });
}

/**
 * "Düzeltmeyi kabul et":
 * - "unsafe" satırlarda otomatik düzeltmeyi reddeder (cevapsız/unsafe satır otomatik düzeltilmez).
 * - Metin değiştiğinde onayı sıfırlar.
 */
export function acceptRowSuggestion(
  state: ScriptGateState,
  rowIndex: number,
  options?: { claims?: ScientificClaimRecord[] }
): ScriptGateState {
  const target = state.rows.find((r) => r.index === rowIndex);
  if (!target || target.verdict === 'unsafe') {
    return state;
  }

  const nextRows = state.rows.map((r) => {
    if (r.index !== rowIndex) return r;
    const nextText = r.corrected;
    const rechecked = reviewSentence(nextText, r.index, options);
    return {
      ...r,
      activeText: nextText,
      corrected: rechecked.verdict === 'unsafe' ? nextText : rechecked.corrected,
      verdict: rechecked.verdict,
      scores: rechecked.scores,
      issues: rechecked.issues,
      claimsToVerify: rechecked.claimsToVerify,
      userQuestion: rechecked.userQuestion,
      acceptedSuggestion: true,
    };
  });

  return recomputeGateDerivedState({
    ...state,
    rows: nextRows,
    approved: false,
    approvedHash: null,
    approvedAt: null,
  });
}

/**
 * "Elle düzenle":
 * Kullanıcının girdiği yeni metni kaydeder, cümleyi yeniden değerlendirir ve onayı sıfırlar.
 */
export function editRowText(
  state: ScriptGateState,
  rowIndex: number,
  newText: string,
  options?: { claims?: ScientificClaimRecord[] }
): ScriptGateState {
  const nextRows = state.rows.map((r) => {
    if (r.index !== rowIndex) return r;
    const rechecked = reviewSentence(newText, r.index, options);
    return {
      ...r,
      activeText: newText,
      corrected: rechecked.verdict === 'unsafe' ? newText.trim() : rechecked.corrected,
      verdict: rechecked.verdict,
      scores: rechecked.scores,
      issues: rechecked.issues,
      claimsToVerify: rechecked.claimsToVerify,
      userQuestion: rechecked.userQuestion,
      manuallyEdited: true,
      acceptedSuggestion: false,
    };
  });

  return recomputeGateDerivedState({
    ...state,
    rows: nextRows,
    approved: false,
    approvedHash: null,
    approvedAt: null,
  });
}

/**
 * "unsafe" satırda kullanıcı sorusuna yanıt kaydeder; gerekirse cümleyi günceller ve onayı sıfırlar.
 */
export function answerUnsafeRow(
  state: ScriptGateState,
  rowIndex: number,
  userAnswer: string,
  updatedText?: string,
  options?: { claims?: ScientificClaimRecord[] }
): ScriptGateState {
  const nextRows = state.rows.map((r) => {
    if (r.index !== rowIndex) return r;
    const textToCheck = updatedText !== undefined ? updatedText : r.activeText;
    const rechecked = reviewSentence(textToCheck, r.index, options);
    return {
      ...r,
      activeText: textToCheck,
      corrected: rechecked.verdict === 'unsafe' ? textToCheck.trim() : rechecked.corrected,
      verdict: rechecked.verdict,
      scores: rechecked.scores,
      issues: rechecked.issues,
      claimsToVerify: rechecked.claimsToVerify,
      userQuestion: rechecked.userQuestion,
      userAnswer,
      manuallyEdited: updatedText !== undefined ? true : r.manuallyEdited,
    };
  });

  return recomputeGateDerivedState({
    ...state,
    rows: nextRows,
    approved: false,
    approvedHash: null,
    approvedAt: null,
  });
}

export function resetApproval(state: ScriptGateState): ScriptGateState {
  return recomputeGateDerivedState({
    ...state,
    approved: false,
    approvedHash: null,
    approvedAt: null,
  });
}

/**
 * "Onayla (ses üretime hazır)" düğmesi bu fonksiyonu çağırır.
 * Engelleyici sorun yoksa onaylar ve `ttsReady: true` döner.
 */
export function approveScript(state: ScriptGateState): ScriptApprovalResult {
  const preReasons = getPreApprovalBlockingReasons(state.rows);
  if (preReasons.length > 0) {
    const blockedState = recomputeGateDerivedState({
      ...state,
      approved: false,
      approvedHash: null,
      approvedAt: null,
    });
    return {
      ok: false,
      state: blockedState,
      blockingReasons: blockedState.blockingReasons,
    };
  }

  const finalText = buildFinalScriptText(state.rows);
  const hash = computeScriptHash(finalText);
  const approvedState = recomputeGateDerivedState({
    ...state,
    approved: true,
    approvedHash: hash,
    approvedAt: new Date().toISOString(),
  });

  return {
    ok: approvedState.ttsReady,
    state: approvedState,
    blockingReasons: approvedState.blockingReasons,
  };
}

/** "Ses üretime hazır" etiketi yalnızca bu kontrol true ise gösterilmelidir. */
export function isScriptReadyForVoice(state: ScriptGateState): boolean {
  return state.ttsReady && state.approved && state.approvedHash === state.scriptHash;
}

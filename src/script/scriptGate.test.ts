import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acceptRowSuggestion,
  approveScript,
  answerUnsafeRow,
  createScriptGateState,
  editRowText,
  isScriptReadyForVoice,
  type ScriptGateState,
} from './scriptGate';
import { reviewScript } from './scriptReview';
import { transcribeAudioAndCompareWer, wordErrorRate } from './transcriptCheck';
import { generateVoice, VoiceGuardError } from './voiceGuard';

test('reviewScript passes clean Turkish veterinary Shorts script with 4 high scores', () => {
  const report = reviewScript(
    'Kediye her gün ton balığı vermeyin. Halsizlik veya kusma varsa hemen veterinere gidin.'
  );
  assert.equal(report.sentences.length, 2);
  assert.equal(report.hasUnsafe, false);
  assert.equal(report.hasFixable, false);
  for (const s of report.sentences) {
    assert.equal(s.verdict, 'pass');
    assert.equal(s.scores.readability, 100);
    assert.equal(s.scores.grammar, 100);
    assert.equal(s.scores.meaning, 100);
    assert.equal(s.scores.scientificAccuracy, 100);
  }
});

test('fixable row gets deterministic correction and requires accept/edit + approveScript', () => {
  let state = createScriptGateState('kedilerde göz yaşı kanalı tıkanması görülebilir');
  assert.equal(state.rows[0].verdict, 'fixable');
  assert.equal(isScriptReadyForVoice(state), false);
  assert.ok(state.rows[0].corrected.startsWith('Kedilerde gözyaşı kanalı tıkanıklığı'));

  // Cannot approve before fixing/accepting
  const blockedAttempt = approveScript(state);
  assert.equal(blockedAttempt.ok, false);
  assert.equal(isScriptReadyForVoice(blockedAttempt.state), false);

  // Accept suggestion -> still needs approveScript
  state = acceptRowSuggestion(state, 1);
  assert.equal(state.rows[0].verdict, 'pass');
  assert.equal(isScriptReadyForVoice(state), false);

  // Now approve -> becomes ready
  const approved = approveScript(state);
  assert.equal(approved.ok, true);
  assert.equal(isScriptReadyForVoice(approved.state), true);
  assert.equal(approved.state.ttsReady, true);
});

test('unsafe row never auto-fixes, asks user question, and blocks approveScript until rewritten safely', () => {
  let state = createScriptGateState(
    'Kediniz ağrıyorsa evde parasetamol verin. Sonra veterinere danışabilirsiniz.'
  );
  assert.equal(state.rows[0].verdict, 'unsafe');
  assert.equal(state.rows[0].corrected, state.rows[0].original);
  assert.ok(state.rows[0].userQuestion && state.rows[0].userQuestion.length > 10);

  // acceptRowSuggestion MUST NOT auto-fix an unsafe row
  const afterAccept = acceptRowSuggestion(state, 1);
  assert.equal(afterAccept.rows[0].activeText, state.rows[0].original);
  assert.equal(afterAccept.rows[0].verdict, 'unsafe');

  // Cannot approve while unsafe
  assert.equal(approveScript(afterAccept).ok, false);

  // Answering question alone without rewriting unsafe phrase still blocks
  state = answerUnsafeRow(state, 1, 'Kullanıcı uyarısı okundu');
  assert.equal(approveScript(state).ok, false);

  // Rewriting safely + keeping answer clears unsafe verdict and lets approval succeed
  state = answerUnsafeRow(
    state,
    1,
    'İnsan ilacı çıkarıldı, klinik yönlendirme yazıldı.',
    'Kedinizde ağrı belirtisi varsa evde kendi başınıza ilaç vermeyin.'
  );
  assert.equal(state.rows[0].verdict, 'pass');
  const okRes = approveScript(state);
  assert.equal(okRes.ok, true);
  assert.equal(isScriptReadyForVoice(okRes.state), true);
});

test('editing text after approval immediately resets approved and ttsReady flags', () => {
  let state = createScriptGateState('Kedinize soğan ve sarımsak vermeyin.');
  const res = approveScript(state);
  assert.equal(res.ok, true);
  assert.equal(isScriptReadyForVoice(res.state), true);

  // Edit text -> approval MUST reset
  state = editRowText(res.state, 1, 'Kedinize çiğ veya pişmiş soğan vermeyin.');
  assert.equal(state.approved, false);
  assert.equal(state.ttsReady, false);
  assert.equal(isScriptReadyForVoice(state), false);
});

test('claimsToVerify detects unsourced numbers, doses, and product names', () => {
  const report = reviewScript('Kediye 24 saat içinde 5 ml steril serum uygulayın.');
  assert.ok(report.sentences[0].claimsToVerify.length >= 2);
  assert.equal(report.sentences[0].verdict, 'unsafe');
  assert.ok(report.sentences[0].userQuestion);
});

test('generateVoice blocks unapproved scripts and runs post-TTS WER check when approved', async () => {
  const unapproved: ScriptGateState = createScriptGateState('Kediye her gün ton balığı vermeyin.');
  await assert.rejects(
    () =>
      generateVoice({
        gateState: unapproved,
        voiceId: 'zuhal-v4',
        apiKey: 'test-key',
        userApprovedPaidCall: true,
      }),
    (err: unknown) => err instanceof VoiceGuardError && err.reasons.length > 0
  );

  const approved = approveScript(unapproved).state;
  const mockFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        audio_base64: 'UklGRg==',
        alignment: {
          characters: Array.from('Kediye her gün'),
          character_start_times_seconds: Array.from({ length: 14 }, (_, i) => i * 0.08),
          character_end_times_seconds: Array.from({ length: 14 }, (_, i) => (i + 1) * 0.08),
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  // High WER (> 5%) must trigger warning
  const resultHighWer = await generateVoice({
    gateState: approved,
    voiceId: 'zuhal-v4',
    apiKey: 'test-key',
    userApprovedPaidCall: true,
    fetchImpl: mockFetch,
    transcribeFn: async () => 'Kediye her ay ton balığı verin',
  });
  assert.equal(resultHighWer.audioBase64, 'UklGRg==');
  assert.equal(resultHighWer.transcriptCheck.status, 'warning_high_wer');
  assert.ok((resultHighWer.transcriptCheck.werReport?.werPercent ?? 0) > 5);

  // Exact match (0% WER) passes cleanly
  const resultMatch = await generateVoice({
    gateState: approved,
    voiceId: 'zuhal-v4',
    apiKey: 'test-key',
    userApprovedPaidCall: true,
    fetchImpl: mockFetch,
    transcribeFn: async () => 'kediye her gün ton balığı vermeyin',
  });
  assert.equal(resultMatch.transcriptCheck.status, 'verified_match');
  assert.equal(resultMatch.transcriptCheck.werReport?.werPercent, 0);
});

test('wordErrorRate computes accurate WER percentage and 5% warning threshold', async () => {
  const clean = wordErrorRate('Kedinize soğan vermeyin.', 'Kedinize soğan vermeyin');
  assert.equal(clean.werPercent, 0);
  assert.equal(clean.exceedsWarningThreshold, false);

  const mismatch = wordErrorRate(
    'Kediye her gün ton balığı vermeyin.',
    'Kediye her gün somon vermeyin.'
  );
  assert.ok(mismatch.werPercent > 5);
  assert.equal(mismatch.exceedsWarningThreshold, true);
  assert.ok(mismatch.warningMessageTr?.includes('%5'));

  const noAsr = await transcribeAudioAndCompareWer({ referenceText: 'Test cümlesi.' });
  assert.equal(noAsr.status, 'NOT_TESTED');
});

test('Turkish spelling/imla rules fix common mistakes and flag nonsensical duplicate words as unsafe', () => {
  const fixedReport = reviewScript('kedinizde birşey yada halsizlik varsa ,veterinere gidin');
  assert.equal(fixedReport.sentences[0].verdict, 'fixable');
  assert.equal(
    fixedReport.sentences[0].corrected,
    'Kedinizde bir şey ya da halsizlik varsa, veterinere gidin.'
  );

  const nonsensicalReport = reviewScript('Kediye her gün ve ve ton balığı vermeyin.');
  assert.equal(nonsensicalReport.sentences[0].verdict, 'unsafe');
  assert.ok(nonsensicalReport.sentences[0].userQuestion);
});


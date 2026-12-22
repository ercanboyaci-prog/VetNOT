import React, { useMemo, useState } from 'react';
import {
  estimateTurkishScriptDuration,
  MEASURED_ZUHAL_SPEECH_STATS,
} from '../engine/alignmentEngine';
import {
  ALL_CONTENT_CATEGORY_IDS,
  analyzeAudienceLanguage,
  auditTurkishScriptBeforeTts,
  CONTENT_CATEGORIES,
  DEFAULT_CHANNEL_DATA_PRIORITY_CONFIG,
  evaluateChannelPriority,
  generateAnalyticsCsvTemplate,
  importYouTubeAnalyticsData,
  runScientificContentGuard,
  type ChannelDataPriorityConfig,
  type ClaimVerificationStatus,
  type VetNotCategoryId,
  type YouTubeAnalyticsRecord,
} from '../engine/contentIntelligenceEngine';
import {
  computeRetentionEditorialScore,
  evaluateStorytellingTimeGates,
  validateShortsMetadataV364,
  type V36ContentPlan,
} from '../engine/storytellingEngine';
import { buildAllV36Plans } from '../engine/v36TopicPlans';
import {
  applySingleCtaToScript,
  auditScriptCta,
  detectPetSpeciesFromText,
  FAST_25_35_TIMELINE_SEGMENTS,
  getCtaTemplatesForSpecies,
  PRIMARY_CTA_GOAL_LABELS,
} from '../formats/fastShortFormat';

/**
 * Vet Not v3.6.4 — Unified Content Management Studio Panel (§24 + Kanal Verisi Optimizasyonu)
 * Consolidates topic, category, target duration, hook selection, script + live duration,
 * storyboard scenes, visual beat pacing, scientific claim verification, title/description,
 * voiceover status, publish-readiness gate, v3.6.4 time gates / metadata guard / priority
 * hypothesis, and real YouTube Analytics CSV/JSON import inside ONE uncluttered panel.
 */
export const ContentManagementPanel: React.FC = () => {
  const [plans, setPlans] = useState<V36ContentPlan[]>(() => buildAllV36Plans());
  const [activeId, setActiveId] = useState<string>('bathroom');
  const [priorityConfig, setPriorityConfig] = useState<ChannelDataPriorityConfig>(
    DEFAULT_CHANNEL_DATA_PRIORITY_CONFIG
  );
  const [recentTopicsInput, setRecentTopicsInput] = useState<string>('');
  const [analyticsRecords, setAnalyticsRecords] = useState<YouTubeAnalyticsRecord[]>([]);
  const [analyticsWarnings, setAnalyticsWarnings] = useState<string[]>([]);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const plan = plans.find((p) => p.id === activeId) ?? plans[0];

  const updatePlan = (updater: (prev: V36ContentPlan) => V36ContentPlan) => {
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? updater(p) : p)));
  };

  const categoryStrategy = CONTENT_CATEGORIES[plan.primaryCategory];
  const selectedHook = plan.hooks.find((h) => h.id === plan.selectedHookId) ?? plan.hooks[0];

  const liveDuration = useMemo(
    () =>
      estimateTurkishScriptDuration(plan.scriptText, {
        targetMinSec: plan.targetDurationSec[0],
        targetMaxSec: plan.targetDurationSec[1],
        channelDataRules: plan.channelDataRules,
        wordsPerSec: MEASURED_ZUHAL_SPEECH_STATS.fallbackWordsPerSec,
      }),
    [plan.scriptText, plan.targetDurationSec, plan.channelDataRules]
  );

  const liveLanguage = useMemo(() => analyzeAudienceLanguage(plan.scriptText), [plan.scriptText]);

  const liveGuard = useMemo(
    () =>
      runScientificContentGuard({
        scriptText: plan.scriptText,
        titleText: plan.metadata.selectedTitle,
        hookText: selectedHook?.spokenText ?? '',
        contentType: categoryStrategy.contentType,
        claims: plan.claims,
        hasVisualAlignment: true,
      }),
    [plan.scriptText, plan.metadata.selectedTitle, selectedHook, categoryStrategy.contentType, plan.claims]
  );

  const liveEditorial = useMemo(
    () =>
      computeRetentionEditorialScore(
        plan.editorialScore.breakdown,
        liveGuard,
        plan.voiceoverStatus === 'recorded_and_synced',
        { targetDurationLabelTr: `${plan.targetDurationSec[0]}–${plan.targetDurationSec[1]} sn` }
      ),
    [plan.editorialScore.breakdown, liveGuard, plan.voiceoverStatus, plan.targetDurationSec]
  );

  const liveTimeGates = useMemo(() => evaluateStorytellingTimeGates(plan), [plan]);

  const liveMetadataValidation = useMemo(
    () =>
      validateShortsMetadataV364(plan.metadata, {
        scriptText: plan.scriptText,
        recentTitlesOrTopics: recentTopicsInput
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    [plan.metadata, plan.scriptText, recentTopicsInput]
  );

  const livePriority = useMemo(
    () => evaluateChannelPriority(plan.primaryCategory, priorityConfig),
    [plan.primaryCategory, priorityConfig]
  );

  const livePreTtsAudit = useMemo(
    () =>
      auditTurkishScriptBeforeTts({
        draftScriptText: plan.draftScriptText ?? plan.scriptText,
        finalScriptText: plan.scriptText,
        claims: plan.claims,
        userApproved:
          plan.ttsScriptApprovedByUser ?? plan.voiceoverStatus === 'recorded_and_synced',
      }),
    [plan.draftScriptText, plan.scriptText, plan.claims, plan.ttsScriptApprovedByUser, plan.voiceoverStatus]
  );

  const isFast25To35 = plan.targetDurationSec[0] === 25 && plan.targetDurationSec[1] === 35;
  const planSpecies = useMemo(
    () => detectPetSpeciesFromText(`${plan.topicTr} ${plan.primaryCategory} ${plan.scriptText}`),
    [plan.topicTr, plan.primaryCategory, plan.scriptText]
  );
  const planCtaTemplates = useMemo(() => getCtaTemplatesForSpecies(planSpecies), [planSpecies]);
  const liveCtaAudit = useMemo(() => auditScriptCta(plan.scriptText), [plan.scriptText]);

  const handleAnalyticsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importYouTubeAnalyticsData(text);
    setAnalyticsError(res.error);
    setAnalyticsWarnings(res.warnings);
    if (!res.error) setAnalyticsRecords(res.records);
  };

  const handleDownloadTemplate = () => {
    const csv = generateAnalyticsCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vet-not-youtube-analytics-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs text-slate-200">
      {/* Plan selector & Publish Readiness Banner */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              İçerik Yönetimi &amp; Editoryal Plan (v3.6.4)
            </h3>
            <p className="text-[11px] text-slate-400">
              Tüm otomatik öneriler düzenlenebilir. Editoryal puan gerçek YouTube viral tahmini değildir.
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border ${
              liveEditorial.publishReady
                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700'
                : 'bg-amber-950/70 text-amber-300 border-amber-700'
            }`}
          >
            {liveEditorial.publishReady ? 'YAYINA HAZIR' : 'YAYINA HAZIR DEĞİL (TASLAK)'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {plans.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActiveId(p.id)}
              className={`px-2.5 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer border ${
                p.id === plan.id
                  ? 'bg-teal-700 text-white border-teal-500'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              {p.id === 'bathroom'
                ? 'Referans: Tuvalet Takibi'
                : p.channelDataRules
                  ? `${p.topicTr} (v3.6.4)`
                  : p.topicTr}
            </button>
          ))}
        </div>

        {liveEditorial.publishBlockersTr.length > 0 && (
          <div className="p-2.5 rounded bg-amber-950/40 border border-amber-800/60 text-amber-200 space-y-1">
            <div className="font-semibold text-[11px]">Yayın Öncesi Bekleyen Adımlar:</div>
            {liveEditorial.publishBlockersTr.map((b, i) => (
              <div key={i} className="text-[11px]">
                • {b}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Topic, Category, Target Duration, channelDataRules & Voiceover Status */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="space-y-1 sm:col-span-2">
          <span className="text-[11px] font-semibold text-slate-300">Video Konusu</span>
          <input
            type="text"
            value={plan.topicTr}
            onChange={(e) => updatePlan((p) => ({ ...p, topicTr: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
          />
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-300">Birincil Kategori</span>
          <select
            value={plan.primaryCategory}
            onChange={(e) =>
              updatePlan((p) => ({ ...p, primaryCategory: e.target.value as VetNotCategoryId }))
            }
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
          >
            {ALL_CONTENT_CATEGORY_IDS.map((cid) => (
              <option key={cid} value={cid}>
                {CONTENT_CATEGORIES[cid].labelTr}
              </option>
            ))}
          </select>
          <span className="block text-[10px] text-slate-400">
            Ton: {categoryStrategy.toneTr} · Müzik: {categoryStrategy.defaultMusicAtmosphere}
          </span>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-300">Hedef Süre (Min sn)</span>
            <input
              type="number"
              min={18}
              max={46}
              value={plan.targetDurationSec[0]}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  targetDurationSec: [Math.max(18, Number(e.target.value) || 22), p.targetDurationSec[1]] as const,
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-300">Hedef Süre (Maks sn)</span>
            <input
              type="number"
              min={22}
              max={48}
              value={plan.targetDurationSec[1]}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  targetDurationSec: [
                    p.targetDurationSec[0],
                    Math.min(48, Math.max(22, Number(e.target.value) || 30)),
                  ] as const,
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
            />
          </label>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-300">Süre Formatı:</span>
          <button
            type="button"
            onClick={() =>
              updatePlan((p) => ({
                ...p,
                targetDurationSec: [35, 48] as const,
              }))
            }
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
              plan.targetDurationSec[0] === 35 && plan.targetDurationSec[1] === 48
                ? 'bg-teal-700 text-white border-teal-500'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            Standart (35–48 sn)
          </button>
          <button
            type="button"
            onClick={() =>
              updatePlan((p) => ({
                ...p,
                targetDurationSec: [25, 35] as const,
              }))
            }
            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
              isFast25To35
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            Hızlı Test (25–35 sn)
          </button>
        </div>

        {isFast25To35 && (
          <div className="sm:col-span-2 overflow-x-auto rounded border border-amber-700/40 bg-slate-900/70">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-amber-300 bg-slate-950/60">
                  <th className="py-1.5 px-2 font-semibold whitespace-nowrap">Zaman</th>
                  <th className="py-1.5 px-2 font-semibold">İçerik</th>
                  <th className="py-1.5 px-2 font-semibold">Yönerge</th>
                </tr>
              </thead>
              <tbody>
                {FAST_25_35_TIMELINE_SEGMENTS.map((seg) => (
                  <tr key={seg.id} className="border-b border-slate-800/60 last:border-b-0">
                    <td className="py-1 px-2 font-mono text-teal-300 whitespace-nowrap">
                      {seg.rangeLabel}
                    </td>
                    <td className="py-1 px-2 font-semibold text-slate-100">{seg.titleTr}</td>
                    <td className="py-1 px-2 text-slate-400">{seg.guidanceTr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <label className="flex items-center gap-2 sm:col-span-2 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(plan.channelDataRules)}
            onChange={(e) =>
              updatePlan((p) => ({
                ...p,
                channelDataRules: e.target.checked,
                targetDurationSec: e.target.checked ? ([22, 30] as const) : ([35, 42] as const),
              }))
            }
            className="accent-teal-500"
          />
          <span className="text-[11px] font-medium text-slate-200">
            v3.6.4 Kanal Verisi Kuralları (22–30 sn · üst 36 sn · zaman kapıları · uyarı katmanı)
          </span>
        </label>

        <label className="space-y-1 sm:col-span-2">
          <span className="text-[11px] font-semibold text-slate-300">Seslendirme Durumu</span>
          <select
            value={plan.voiceoverStatus}
            onChange={(e) =>
              updatePlan((p) => ({
                ...p,
                voiceoverStatus: e.target.value as V36ContentPlan['voiceoverStatus'],
              }))
            }
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
          >
            <option value="awaiting_user_approval_for_new_tts">
              Yeni ElevenLabs seslendirmesi için kullanıcı onayı bekleniyor
            </option>
            <option value="not_recorded_draft">Henüz seslendirilmedi (taslak)</option>
            <option value="recorded_and_synced">Seslendirildi ve senkronize edildi</option>
          </select>
          <span className="block text-[10px] text-slate-400">{plan.existingReferenceAudioNoteTr}</span>
        </label>
      </div>

      {/* Editorial Score + Topic Score (Explicitly NOT viral guarantee) */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2 rounded bg-slate-900 border border-slate-800">
          <div className="text-[10px] text-slate-400">Editoryal Skor (Tahmini)</div>
          <div className="text-lg font-bold text-amber-400">{liveEditorial.totalScore}/100</div>
        </div>
        <div className="p-2 rounded bg-slate-900 border border-slate-800">
          <div className="text-[10px] text-slate-400">Konu Puanı (Tahmini)</div>
          <div className="text-lg font-bold text-teal-300">
            {plan.topicEvaluation.editorialTopicScore}/100
          </div>
        </div>
        <div className="p-2 rounded bg-slate-900 border border-slate-800">
          <div className="text-[10px] text-slate-400">Tahmini Senaryo Süresi</div>
          <div
            className={`text-lg font-bold ${
              liveDuration.status === 'in_target' ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {liveDuration.estimatedSec} sn
          </div>
          {liveDuration.wordsPerSecBudget && (
            <div className="text-[10px] text-slate-400">
              {liveDuration.wordCount} klm · 2.0 k/sn: ~{liveDuration.wordsPerSecBudget.estimatedSecAtWps} sn
            </div>
          )}
        </div>
        <div className="p-2 rounded bg-slate-900 border border-slate-800">
          <div className="text-[10px] text-slate-400">Görsel Beat Sayısı</div>
          <div className="text-lg font-bold text-sky-300">{plan.visualBeats.length}</div>
        </div>
      </div>

      {liveDuration.splitSeriesSuggestionTr && (
        <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-700/60 text-[11px] text-amber-200">
          ⚠ {liveDuration.splitSeriesSuggestionTr}
        </div>
      )}

      {/* v3.6.4 Series, Comment CTA & 2-Part Split */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-white">Seri Bağlantısı &amp; Yorum Sorusu (v3.6.4)</span>
          <span className="text-[10px] text-slate-400">
            Zuhal ort.: {MEASURED_ZUHAL_SPEECH_STATS.avgWordsPerSec} k/sn (1.0x hız korunur)
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-[10px] text-slate-400">Seri ID</span>
            <input
              type="text"
              value={plan.seriesId ?? ''}
              placeholder="örn. kedi-goz-sagligi"
              onChange={(e) => updatePlan((p) => ({ ...p, seriesId: e.target.value || undefined }))}
              className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-slate-400">Bölüm No</span>
            <input
              type="number"
              min={1}
              max={20}
              value={plan.seriesIndex ?? ''}
              placeholder="1"
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  seriesIndex: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] text-slate-400">Bilgilendirme Konumu</span>
            <select
              value={plan.disclaimerPosition ?? (plan.channelDataRules ? 'top' : 'bottom')}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  disclaimerPosition: e.target.value as 'top' | 'bottom',
                }))
              }
              className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
            >
              <option value="top">Üst rozet (top · v3.6.4)</option>
              <option value="bottom">Alt bant (bottom · arşiv)</option>
            </select>
          </label>
        </div>
        <label className="space-y-1 block">
          <span className="text-[10px] text-slate-400">Son 2–3 sn Seri Bağlantısı &amp; Abone Hatırlatması</span>
          <input
            type="text"
            value={plan.seriesBridgeText ?? ''}
            placeholder='örn. "Kedi Gözü #2 yarın. Devamı için abone olun."'
            onChange={(e) =>
              updatePlan((p) => ({ ...p, seriesBridgeText: e.target.value || undefined }))
            }
            className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
          />
        </label>
        <label className="space-y-1 block">
          <span className="text-[10px] text-slate-400">Sabit Yorum Sorusu (Tek A/B veya Evet/Hayır)</span>
          <input
            type="text"
            value={plan.commentQuestion ?? plan.metadata.pinnedCommentSuggestion}
            onChange={(e) =>
              updatePlan((p) => ({
                ...p,
                commentQuestion: e.target.value,
                metadata: { ...p.metadata, pinnedCommentSuggestion: e.target.value },
              }))
            }
            className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
          />
        </label>

        {plan.part2SplitSuggestion?.needed && (
          <div className="p-2.5 rounded bg-sky-950/35 border border-sky-800/50 space-y-1 text-[11px]">
            <div className="font-semibold text-sky-300">
              2 Parçalı Seri Önerisi: {plan.part2SplitSuggestion.part2SeriesTitleTr}
            </div>
            <div className="text-slate-300">{plan.part2SplitSuggestion.reasonTr}</div>
            <div className="text-slate-400">2. Bölüm Özeti: {plan.part2SplitSuggestion.part2SummaryTr}</div>
          </div>
        )}
      </div>

      {/* Hook Selector (>= 7 alternatives) */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">
            Hook Seçimi ({plan.hooks.length} alternatif)
          </span>
          <span className="text-[10px] text-slate-400">Seçim: {selectedHook?.archetypeLabelTr}</span>
        </div>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {plan.hooks.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => updatePlan((p) => ({ ...p, selectedHookId: h.id }))}
              className={`w-full text-left p-2 rounded border transition-colors cursor-pointer ${
                h.id === plan.selectedHookId
                  ? 'bg-teal-950/60 border-teal-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                <span className="font-semibold text-amber-300">{h.archetypeLabelTr}</span>
                <span>Editoryal: {h.totalEditorialScore}/100</span>
              </div>
              <div className="text-xs font-medium">{h.spokenText}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Editable Script + Live Audience Language Check */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">Senaryo (Düzenlenebilir)</span>
          <span className="text-[10px] text-slate-400">
            {liveDuration.wordCount} kelime · {liveDuration.syllableCount} hece · ort.{' '}
            {liveLanguage.avgWordsPerSentence} kelime/cümle
          </span>
        </div>
        <textarea
          rows={4}
          value={plan.scriptText}
          onChange={(e) =>
            updatePlan((p) => ({
              ...p,
              draftScriptText: p.draftScriptText ?? p.scriptText,
              scriptText: e.target.value,
              ttsScriptApprovedByUser: false,
            }))
          }
          className="w-full p-2.5 rounded bg-slate-900 border border-slate-700 text-white text-xs leading-relaxed"
        />
        {liveLanguage.issues.length > 0 ? (
          <div className="space-y-1 text-[11px] text-amber-300">
            {liveLanguage.issues.map((iss, idx) => (
              <div key={idx}>
                • [{iss.type}] "{iss.matched}" → {iss.suggestionTr}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[11px] text-emerald-300">
            ✓ Günlük Türkçe dil kontrolü temiz (kalıp AI ifadesi, aşırı kesinlik veya yanlış antropomorfizm yok).
          </div>
        )}
        {liveGuard.terminologyIssues && liveGuard.terminologyIssues.length > 0 && (
          <div className="space-y-1 text-[11px] text-amber-300 pt-1">
            {liveGuard.terminologyIssues.map((ti, idx) => (
              <div key={idx}>
                • [Türkçe / Terim] "{ti.matched}" → {ti.suggestionTr}
              </div>
            ))}
          </div>
        )}

        {/* Tek Etkileşim Hedefi & Değer Odaklı Abone Çağrısı Kontrolü */}
        <div className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/60 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[11px] text-slate-200">
              Kapanış Çağrısı (Tek Etkileşim Hedefi · Değer Odaklı)
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                liveCtaAudit.warningsTr.length === 0
                  ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                  : 'bg-amber-950/50 border-amber-700/60 text-amber-200'
              }`}
            >
              {liveCtaAudit.summaryLabelTr}
            </span>
          </div>
          {liveCtaAudit.warningsTr.length > 0 && (
            <div className="space-y-0.5 text-[11px] text-amber-200">
              {liveCtaAudit.warningsTr.map((w, idx) => (
                <div key={idx}>• {w}</div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {planCtaTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  updatePlan((p) => ({
                    ...p,
                    draftScriptText: p.draftScriptText ?? p.scriptText,
                    scriptText: applySingleCtaToScript(p.scriptText, tpl.text),
                    seriesBridgeText: tpl.text,
                    ttsScriptApprovedByUser: false,
                  }))
                }
                className="text-left p-2 rounded border border-slate-700/80 bg-slate-950/80 hover:border-teal-500 cursor-pointer space-y-0.5"
              >
                <div className="text-[10px] font-semibold text-teal-300">
                  {PRIMARY_CTA_GOAL_LABELS[tpl.goal]}
                </div>
                <div className="text-[11px] text-slate-100 leading-snug">{tpl.text}</div>
              </button>
            ))}
          </div>
        </div>

        {/* ElevenLabs Öncesi "Önce / Sonra" Cümle Kontrol Tablosu & Kullanıcı Onay Kapısı */}
        <div className="mt-2 p-2.5 rounded-lg border border-slate-800 bg-slate-900/70 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[11px] text-white">
              ElevenLabs Öncesi "Önce / Sonra" Cümle Kontrol Tablosu
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                livePreTtsAudit.statusCode === 'READY_FOR_TTS'
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700'
                  : livePreTtsAudit.statusCode === 'BLOCKED_FIX_REQUIRED'
                    ? 'bg-red-950/60 text-red-300 border-red-700'
                    : 'bg-amber-950/60 text-amber-300 border-amber-700'
              }`}
            >
              {livePreTtsAudit.statusLabelTr}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-1 pr-2">#</th>
                  <th className="py-1 pr-2">Önce (Taslak)</th>
                  <th className="py-1 pr-2">Sonra (Düzenlenen)</th>
                  <th className="py-1">Okunabilirlik · Dil · Anlam · Bilim</th>
                </tr>
              </thead>
              <tbody>
                {livePreTtsAudit.rows.map((r) => (
                  <tr key={r.index} className="border-b border-slate-800/60 align-top">
                    <td className="py-1.5 pr-2 font-mono text-slate-400">{r.index}</td>
                    <td className="py-1.5 pr-2 text-slate-400">{r.beforeText || '—'}</td>
                    <td className="py-1.5 pr-2 text-slate-100 font-medium">{r.afterText}</td>
                    <td className="py-1.5">
                      {r.hasBlockingIssue ? (
                        <span className="text-red-300">{r.issuesTr.join(' ')}</span>
                      ) : (
                        <span className="text-emerald-300">
                          ✓ Okunabilir · Dil temiz · Anlam akıcı · Bilimsel uygun
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              disabled={livePreTtsAudit.hasBlockingIssues}
              checked={livePreTtsAudit.ttsReady}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  ttsScriptApprovedByUser: e.target.checked,
                }))
              }
              className="accent-emerald-500"
            />
            <span className="text-[11px] text-slate-200">
              Tüm cümleleri inceledim; son metni onaylıyorum (**ses üretime hazır** olarak işaretle).
            </span>
          </label>
        </div>
      </div>

      {/* Storyboard & Visual Tempo Summary */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
        <span className="font-semibold text-white block">
          Sahne Planı &amp; Görsel Tempo ({plan.storyboard.length} sahne · {plan.patternInterrupts.length} pattern interrupt)
        </span>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {plan.storyboard.map((sc, i) => (
            <div key={sc.sceneId} className="p-2 rounded bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-semibold text-teal-300">
                  {sc.index}. {sc.sceneId} ({sc.startSec.toFixed(1)}–{sc.endSec.toFixed(1)} sn)
                </span>
                <span>{sc.cameraCompositionTr}</span>
              </div>
              <input
                type="text"
                value={sc.mainEventTr}
                onChange={(e) =>
                  updatePlan((p) => ({
                    ...p,
                    storyboard: p.storyboard.map((s, idx) =>
                      idx === i ? { ...s, mainEventTr: e.target.value } : s
                    ),
                  }))
                }
                className="w-full px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[11px] text-slate-200"
              />
              {sc.cardTextTr !== undefined && (
                <div className="text-[10px] text-slate-400">
                  Kart metni: <span className="text-amber-200">{sc.cardTextTr}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* v3.6.4 Time Gates & Metadata Checks */}
      {(liveTimeGates.enabled || plan.channelDataRules) && (
        <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">
              v3.6.4 Anlatım Zaman Kapıları &amp; Shorts Metadata Kontrolü
            </span>
            <span className="text-[10px] text-slate-400">
              Klinik sınır: ≤ {liveTimeGates.clinicalDeadlineSec} sn · Yorum: ≤ 22 sn
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {liveTimeGates.checks.map((c) => (
              <div
                key={c.id}
                className={`p-2 rounded border text-[11px] ${
                  c.severity === 'pass'
                    ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                    : 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                }`}
              >
                <div className="font-semibold">{c.labelTr}</div>
                <div className="text-[10px] text-slate-300 mt-0.5">{c.detailTr}</div>
              </div>
            ))}
            {liveMetadataValidation.checks.map((c) => (
              <div
                key={c.id}
                className={`p-2 rounded border text-[11px] ${
                  c.severity === 'pass'
                    ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                    : 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                }`}
              >
                <div className="font-semibold">{c.labelTr}</div>
                <div className="text-[10px] text-slate-300 mt-0.5">{c.detailTr}</div>
              </div>
            ))}
          </div>
          <label className="space-y-1 block pt-1">
            <span className="text-[10px] text-slate-400">
              Son 3 Gün Videoları (Aynı Konu Çakışma Kontrolü — satır başına bir başlık)
            </span>
            <textarea
              rows={2}
              value={recentTopicsInput}
              placeholder="Örn: Kediniz Gece Neden Koşuyor?"
              onChange={(e) => setRecentTopicsInput(e.target.value)}
              className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
            />
          </label>
        </div>
      )}

      {/* Scientific Claims & Verification Status + Doğrulanacak İddialar */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white">Bilimsel İddialar &amp; Kaynak Durumu</span>
          <span className="text-[10px] text-slate-400">
            {liveGuard.verifiedCount}/{plan.claims.length} doğrulandı
          </span>
        </div>
        <div className="space-y-1.5">
          {plan.claims.map((cl, i) => (
            <div key={cl.id} className="p-2 rounded bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] text-slate-200">{cl.claimTr}</span>
                <select
                  value={cl.status}
                  onChange={(e) =>
                    updatePlan((p) => ({
                      ...p,
                      claims: p.claims.map((c, idx) =>
                        idx === i ? { ...c, status: e.target.value as ClaimVerificationStatus } : c
                      ),
                    }))
                  }
                  className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] text-amber-300 shrink-0"
                >
                  <option value="VERIFIED_PROJECT_SOURCE">VERIFIED_PROJECT_SOURCE</option>
                  <option value="NEEDS_VERIFICATION">NEEDS_VERIFICATION</option>
                  <option value="UNVERIFIED">UNVERIFIED</option>
                </select>
              </div>
              <div className="text-[10px] text-slate-400">
                Kaynak: {cl.sourceRef ?? 'Henüz doğrulanmış kaynak bağlanmadı'}
              </div>
            </div>
          ))}
        </div>

        {(plan.claimsToVerify?.length || liveGuard.autoClaimsToVerify?.length) ? (
          <div className="p-2.5 rounded bg-amber-950/30 border border-amber-800/50 space-y-1.5">
            <div className="font-semibold text-[11px] text-amber-300">
              Doğrulanacak İddialar (NEEDS_VERIFICATION — Düzenlenebilir)
            </div>
            <textarea
              rows={3}
              value={(plan.claimsToVerify ?? liveGuard.autoClaimsToVerify ?? []).join('\n')}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  claimsToVerify: e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-[11px] text-amber-100"
            />
          </div>
        ) : null}
      </div>

      {/* Editable Title & Description */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2.5">
        <span className="font-semibold text-white block">Başlık &amp; Açıklama</span>
        <input
          type="text"
          value={plan.metadata.selectedTitle}
          onChange={(e) =>
            updatePlan((p) => ({
              ...p,
              metadata: { ...p.metadata, selectedTitle: e.target.value },
            }))
          }
          className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
        />
        <div className="flex flex-wrap gap-1">
          {plan.metadata.titles.map((t, i) => (
            <button
              key={i}
              type="button"
              onClick={() =>
                updatePlan((p) => ({ ...p, metadata: { ...p.metadata, selectedTitle: t } }))
              }
              className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-300 hover:border-amber-400 cursor-pointer"
            >
              Öneri {i + 1} ({t.length}/60)
            </button>
          ))}
        </div>
        <textarea
          rows={3}
          value={plan.metadata.shortDescription}
          onChange={(e) =>
            updatePlan((p) => ({
              ...p,
              metadata: { ...p.metadata, shortDescription: e.target.value },
            }))
          }
          className="w-full p-2 rounded bg-slate-900 border border-slate-700 text-slate-200 text-[11px]"
        />
      </div>

      {/* v3.6.4 Channel Data Priority Hypothesis (Editable, Time-Bounded) */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-white block">
              Kanal Verisi Önceliği (v3.6.4 · Zaman Sınırlı Hipotez)
            </span>
            <span className="text-[10px] text-slate-400">
              {priorityConfig.sampleBasisTr}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-teal-300">
            Aktif Kategori Çarpanı: {livePriority.activeWeight.toFixed(2)}x
          </span>
        </div>

        {livePriority.warningTr && (
          <div className="p-2 rounded bg-amber-950/40 border border-amber-700/60 text-[11px] text-amber-200">
            ⚠ {livePriority.warningTr}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(
            [
              { id: 'catBehavior', label: 'Kedi Davranışı' },
              { id: 'humanAnimalBond', label: 'İnsan-Hayvan Bağı' },
              { id: 'nutrition', label: 'Beslenme / Yasak' },
              { id: 'dogBehavior', label: 'Köpek Davranışı' },
            ] as Array<{ id: VetNotCategoryId; label: string }>
          ).map((item) => (
            <label key={item.id} className="space-y-1">
              <span className="text-[10px] text-slate-400 block">{item.label}</span>
              <input
                type="number"
                step={0.05}
                min={0.5}
                max={2.0}
                value={priorityConfig.weights[item.id] ?? 1.0}
                onChange={(e) => {
                  const v = Number(e.target.value) || 1.0;
                  setPriorityConfig((prev) => ({
                    ...prev,
                    weights: { ...prev.weights, [item.id]: v },
                  }));
                }}
                className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
              />
            </label>
          ))}
          <label className="space-y-1">
            <span className="text-[10px] text-slate-400 block">Son Geçerlilik</span>
            <input
              type="date"
              value={priorityConfig.expiresAt}
              onChange={(e) =>
                setPriorityConfig((prev) => ({ ...prev, expiresAt: e.target.value }))
              }
              className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-[11px]"
            />
          </label>
        </div>
        <div className="text-[10px] text-slate-400">
          Kapsam Dışı Tutulanlar: {priorityConfig.outOfScopeCategories.join(', ')} ·{' '}
          {livePriority.noteTr ?? 'Bu kategori için nötr (1.0x) ağırlık uygulanır.'}
        </div>
      </div>

      {/* YouTube Analytics CSV/JSON Importer (§20) */}
      <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-950 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-white">
            YouTube Analytics İçe Aktarma (CSV / JSON)
          </span>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10px] text-sky-300 hover:text-white cursor-pointer"
          >
            CSV Şablonu İndir
          </button>
        </div>
        <input
          type="file"
          accept=".csv,.json,text/csv,application/json"
          onChange={handleAnalyticsFile}
          className="block w-full text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border-0 file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700"
        />
        {analyticsError && <div className="text-[11px] text-red-400">{analyticsError}</div>}
        {analyticsWarnings.map((w, i) => (
          <div key={i} className="text-[11px] text-amber-300">
            ⚠ {w}
          </div>
        ))}
        {analyticsRecords.length === 0 ? (
          <div className="text-[11px] text-slate-400">
            Gerçek YouTube Analytics verisi henüz içe aktarılmadı (sahte performans değeri üretilmez).
          </div>
        ) : (
          <div className="text-[11px] text-emerald-300">
            ✓ {analyticsRecords.length} gerçek kayıt yüklendi.
          </div>
        )}
      </div>
    </div>
  );
};


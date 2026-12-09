import React, { useMemo, useState } from 'react';
import { estimateTurkishScriptDuration } from '../engine/alignmentEngine';
import {
  ALL_CONTENT_CATEGORY_IDS,
  analyzeAudienceLanguage,
  CONTENT_CATEGORIES,
  generateAnalyticsCsvTemplate,
  importYouTubeAnalyticsData,
  runScientificContentGuard,
  type ClaimVerificationStatus,
  type VetNotCategoryId,
  type YouTubeAnalyticsRecord,
} from '../engine/contentIntelligenceEngine';
import {
  computeRetentionEditorialScore,
  type V36ContentPlan,
} from '../engine/storytellingEngine';
import { buildAllV36Plans } from '../engine/v36TopicPlans';

/**
 * Vet Not v3.6 — Unified Content Management Studio Panel (§24)
 * Consolidates topic, category, target duration, hook selection, script + live duration,
 * storyboard scenes, visual beat pacing, scientific claim verification, title/description,
 * voiceover status, publish-readiness gate, and real YouTube Analytics CSV/JSON import
 * inside ONE uncluttered panel. All automatic suggestions remain user-editable.
 */
export const ContentManagementPanel: React.FC = () => {
  const [plans, setPlans] = useState<V36ContentPlan[]>(() => buildAllV36Plans());
  const [activeId, setActiveId] = useState<string>('bathroom');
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
      }),
    [plan.scriptText, plan.targetDurationSec]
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
        plan.voiceoverStatus === 'recorded_and_synced'
      ),
    [plan.editorialScore.breakdown, liveGuard, plan.voiceoverStatus]
  );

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
              İçerik Yönetimi &amp; Editoryal Plan (v3.6)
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
              {p.id === 'bathroom' ? 'Referans: Tuvalet Takibi' : p.topicTr}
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

      {/* Topic, Category, Target Duration & Voiceover Status */}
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
              min={25}
              max={46}
              value={plan.targetDurationSec[0]}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  targetDurationSec: [Number(e.target.value) || 35, p.targetDurationSec[1]] as const,
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-300">Hedef Süre (Maks sn)</span>
            <input
              type="number"
              min={30}
              max={48}
              value={plan.targetDurationSec[1]}
              onChange={(e) =>
                updatePlan((p) => ({
                  ...p,
                  targetDurationSec: [p.targetDurationSec[0], Math.min(48, Number(e.target.value) || 42)] as const,
                }))
              }
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-white text-xs"
            />
          </label>
        </div>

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
        </div>
        <div className="p-2 rounded bg-slate-900 border border-slate-800">
          <div className="text-[10px] text-slate-400">Görsel Beat Sayısı</div>
          <div className="text-lg font-bold text-sky-300">{plan.visualBeats.length}</div>
        </div>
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
          onChange={(e) => updatePlan((p) => ({ ...p, scriptText: e.target.value }))}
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
            </div>
          ))}
        </div>
      </div>

      {/* Scientific Claims & Verification Status */}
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
              Öneri {i + 1}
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

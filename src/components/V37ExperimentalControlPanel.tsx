import React from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, RotateCcw, Slash, Trash2 } from 'lucide-react';
import type { VideoProjectSpec } from '../engine/types';
import { evaluateV37ExperimentalRules } from '../experimental/v37ExperimentalRules';
import type {
  ExperimentalCopyData,
  ExperimentalRuleToggles,
  V37RuleId,
} from '../experimental/v37ExperimentalTypes';

interface V37ExperimentalControlPanelProps {
  project: VideoProjectSpec;
  copy: ExperimentalCopyData;
  rulesEnabled: ExperimentalRuleToggles;
  onToggleRule: (ruleId: V37RuleId, enabled: boolean) => void;
  onUpdateCopy: (patch: Partial<ExperimentalCopyData>) => void;
  onSeekTo: (timeSec: number) => void;
  onOpenSourcesTab: () => void;
  onRequestRevertToClassic: () => void;
  onDeleteExperimentalCopy: () => void;
}

export const V37ExperimentalControlPanel: React.FC<V37ExperimentalControlPanelProps> = ({
  project,
  copy,
  rulesEnabled,
  onToggleRule,
  onUpdateCopy,
  onSeekTo,
  onOpenSourcesTab,
  onRequestRevertToClassic,
  onDeleteExperimentalCopy,
}) => {
  const report = evaluateV37ExperimentalRules({
    mode: 'experimental',
    project,
    copy,
    rulesEnabled,
  });

  return (
    <div className="mt-4 rounded-xl border border-amber-500/40 bg-slate-950/85 p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold tracking-wide">
              v3.7 kontrol
            </span>
            <h3 className="text-sm font-bold text-white">
              Deneysel Kalite & Ritim Denetimi (Yalnızca Uyarır · Dışa Aktarmayı Engellemez)
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Düzenlemeler <strong className="text-amber-200">Deneysel kopya</strong> üzerinde saklanır; Klasik v3.6 verisinin üzerine yazmaz.{' '}
            <span className="text-emerald-300 font-semibold">{report.passCount} ✓</span> ·{' '}
            <span className="text-amber-300 font-semibold">{report.warnCount} ⚠</span>
            {report.offCount > 0 ? ` · ${report.offCount} kapalı` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRequestRevertToClassic}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Eski düzene dön
          </button>
          <button
            type="button"
            onClick={onDeleteExperimentalCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-700/60 bg-red-950/40 hover:bg-red-900/50 text-red-200 font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Deneysel kopyayı sil
          </button>
        </div>
      </div>

      {/* Hızlı Deneysel Kopya Alanları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-800/80">
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Tür / Ürün Adı (Zorunlu Doğruluk)
          </label>
          <input
            type="text"
            value={copy.speciesOrProductName}
            placeholder="ör. Lilium / Hemerocallis"
            onChange={(e) => onUpdateCopy({ speciesOrProductName: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-900 text-slate-100 text-xs"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Altyazı Konumu (%60–65)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={55}
              max={75}
              step={1}
              value={copy.subtitleYPercent}
              onChange={(e) => onUpdateCopy({ subtitleYPercent: Number(e.target.value) })}
              className="flex-1 accent-amber-400"
            />
            <span className="font-mono tabular-nums text-amber-300 w-10 text-right">
              %{copy.subtitleYPercent}
            </span>
          </div>
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-slate-300 block">
            Abone Kartı Süresi (0 veya ≥ 2.5 sn)
          </label>
          <input
            type="number"
            min={0}
            max={6}
            step={0.5}
            value={copy.subscriberCardDurationSec}
            onChange={(e) =>
              onUpdateCopy({ subscriberCardDurationSec: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-full px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-900 text-slate-100 font-mono text-xs"
          />
        </div>
        <div className="flex items-end pb-1">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200 font-medium">
            <input
              type="checkbox"
              checked={copy.loopToFirstFrame}
              onChange={(e) => onUpdateCopy({ loopToFirstFrame: e.target.checked })}
              className="accent-amber-400"
            />
            <span>Son kare = ilk kare (Loop)</span>
          </label>
        </div>
      </div>

      {/* 8 Deneysel Kural Kontrol Satırları */}
      <ul className="space-y-1.5 pt-2 border-t border-slate-800/80">
        {report.rules.map((rule) => (
          <li
            key={rule.id}
            className={`flex flex-wrap items-start justify-between gap-2 px-3 py-2 rounded-lg border ${
              rule.status === 'off'
                ? 'bg-slate-900/40 border-slate-800 text-slate-500'
                : rule.status === 'warn'
                  ? 'bg-amber-950/20 border-amber-700/50 text-slate-200'
                  : 'bg-emerald-950/15 border-emerald-800/40 text-slate-200'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0 flex-1">
              <input
                type="checkbox"
                checked={rule.enabled}
                onChange={(e) => onToggleRule(rule.id, e.target.checked)}
                title="Bu deneysel kuralı tek başına aç/kapat"
                className="mt-0.5 accent-amber-400 cursor-pointer"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-semibold">
                  {rule.status === 'pass' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  {rule.status === 'warn' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  )}
                  {rule.status === 'off' && (
                    <Slash className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  )}
                  <span>{rule.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{rule.detail}</p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  {rule.violationTimesSec.map((sec, i) => (
                    <button
                      key={`${rule.id}-t-${i}`}
                      type="button"
                      onClick={() => onSeekTo(sec)}
                      className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 font-mono text-[10px] cursor-pointer"
                    >
                      {sec.toFixed(2)} sn&apos;ye git
                    </button>
                  ))}
                  {rule.linkToTab === 'sources' && (
                    <button
                      type="button"
                      onClick={onOpenSourcesTab}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 text-[10px] font-medium cursor-pointer"
                    >
                      <ExternalLink className="w-2.5 h-2.5" />
                      Bilimsel Kaynaklar sekmesi
                    </button>
                  )}
                </div>
              </div>
            </div>

            <span
              className={`shrink-0 text-[11px] font-bold ${
                rule.status === 'pass'
                  ? 'text-emerald-400'
                  : rule.status === 'warn'
                    ? 'text-amber-300'
                    : 'text-slate-500'
              }`}
            >
              {rule.status === 'pass' ? '✓ Uygun' : rule.status === 'warn' ? '⚠ Uyarı' : 'Kapalı'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

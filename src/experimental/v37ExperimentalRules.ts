import {
  DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
  type ExperimentalCopyData,
  type ExperimentalRuleToggles,
  type TemplateMode,
  type V37EvaluationReport,
  type V37RuleEvaluation,
  type V37RuleId,
} from './v37ExperimentalTypes';
import type { PhraseCue, VideoProjectSpec } from '../engine/types';

export const V37_RULE_LABELS: Record<V37RuleId, string> = {
  durationTarget: 'Süre (19–21 sn hedef, ≤ 25 sn)',
  sceneRhythm: 'Sahne ritmi (≤ 2,5 sn görsel değişim)',
  oneIdeaMax3Words: 'Bir sahne = bir fikir (≤ 3 kelime, ≥ 48 px)',
  hookRule: 'Kanca 0–2,5 sn (tek satır ≥ 110 px, üst etiket yok)',
  wordVisualSync: 'Kelime-görsel eşzamanı (ayrı ikon/kesim)',
  layoutSafeArea: 'Yerleşim (altyazı %60–65, alt %20 boş, karakter ≥ %30)',
  ctaAndLoop: 'CTA ≤ 3 sn + Abone (≥ 2,5 sn / 0) + Loop',
  accuracyAndSource: 'Doğruluk (Tür/Ürün + Bilimsel Kaynak + Zaman iddiası)',
};

const TIME_CLAIM_REGEX =
  /\b(\d+\s*(?:saat|dakika|gün|ay|yıl)|ilk\s+(?:saat|saatler|dakika|dakikalar|gün)|hemen\s+sonra|kısa\s+sürede|ani\s+böbrek)\b/i;

const KEY_CONCEPT_REGEX =
  /\b(kusma|halsizlik|iştahsızlık|yaprağı|poleni|suyu|böbrek|zambak|kedi\s+dostu|ton\s+balığı|cıva|soğan|sarımsak|göz|tırnak)\b/gi;

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function splitWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

/**
 * Evaluates all 8 v3.7-deneysel rules as strictly non-blocking warnings (`canExport: true`).
 * Never runs in Classic (`Klasik`) mode.
 */
export function evaluateV37ExperimentalRules(params: {
  mode: TemplateMode;
  project: VideoProjectSpec;
  copy: ExperimentalCopyData;
  rulesEnabled?: ExperimentalRuleToggles;
}): V37EvaluationReport {
  const toggles: ExperimentalRuleToggles = {
    ...DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
    ...(params.rulesEnabled ?? {}),
  };
  const cues: PhraseCue[] = params.copy.cues;
  const duration = params.copy.duration;

  const rules: V37RuleEvaluation[] = [];

  // 1. Süre: hedef 19–21 sn, 25 sn'yi aşarsa uyar
  {
    const id: V37RuleId = 'durationTarget';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else if (duration > 25) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: 'warn',
        detail: `Toplam süre ${duration.toFixed(2)} sn (> 25 sn üst sınırı; hedef 19–21 sn).`,
        violationTimesSec: [25],
      });
    } else if (duration < 19 || duration > 21) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: 'warn',
        detail: `Süre ${duration.toFixed(2)} sn; 25 sn altında ancak ideal hedef 19–21 sn aralığında değil.`,
        violationTimesSec: [round2(duration)],
      });
    } else {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: 'pass',
        detail: `Süre ${duration.toFixed(2)} sn (19–21 sn hedefinde).`,
        violationTimesSec: [],
      });
    }
  }

  // 2. Sahne ritmi: ekranda her ≤ 2,5 sn'de görsel değişim; > 2,5 sn statik kalırsa uyar
  {
    const id: V37RuleId = 'sceneRhythm';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const violations: number[] = [];
      for (const cue of cues) {
        const span = cue.end - cue.start;
        if (span > 2.5) {
          violations.push(round2(cue.start + 2.5));
        }
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: violations.length === 0 ? 'pass' : 'warn',
        detail:
          violations.length === 0
            ? 'Tüm sahnelerde ≤ 2,5 sn içinde görsel/poz değişimi mevcut.'
            : `${violations.length} sahne 2,5 sn'den uzun tek görselde kalıyor (${violations.map((t) => `${t.toFixed(2)} sn`).join(', ')}).`,
        violationTimesSec: violations,
      });
    }
  }

  // 3. Bir sahne = bir fikir; kart/panel başına ≤ 3 kelime etiket ve ≥ 48 px yazı boyutu
  {
    const id: V37RuleId = 'oneIdeaMax3Words';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const violations: number[] = [];
      const issues: string[] = [];
      for (const cue of cues) {
        const labelWords = splitWords(cue.keyword);
        if (labelWords.length > 3) {
          violations.push(round2(cue.start));
          issues.push(`#${cue.index} "${cue.keyword}" (${labelWords.length} kelime > 3)`);
        }
      }
      if (params.copy.cardLabelSizePx < 48) {
        if (!violations.includes(0)) violations.push(0);
        issues.push(`Etiket yazı boyutu ${params.copy.cardLabelSizePx} px (< 48 px)`);
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: issues.length === 0 ? 'pass' : 'warn',
        detail:
          issues.length === 0
            ? `Tüm kart etiketleri ≤ 3 kelime ve ${params.copy.cardLabelSizePx} px (≥ 48 px).`
            : issues.slice(0, 3).join(' · '),
        violationTimesSec: violations,
      });
    }
  }

  // 4. Kanca (0–2,5 sn): tek satır başlık ≥ 110 px, üst etiket ve tekrar eden 2. kart yok; en güçlü bilgi ilk 2 sn
  {
    const id: V37RuleId = 'hookRule';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const hookCue = cues[0];
      const hookEnd = hookCue ? hookCue.end : 0;
      const hookWords = hookCue ? splitWords(hookCue.keyword) : [];
      const issues: string[] = [];
      const violations: number[] = [];
      if (params.copy.hookHeadlineSizePx < 110) {
        issues.push(`Kanca başlık boyutu ${params.copy.hookHeadlineSizePx} px (< 110 px)`);
        violations.push(0);
      }
      if (!params.copy.hookNoTopTagOrSecondCard) {
        issues.push('Üst etiket / tekrar eden ikinci kart açık');
        violations.push(0.2);
      }
      if (hookEnd > 2.5) {
        issues.push(`Kanca süresi ${hookEnd.toFixed(2)} sn (> 2,5 sn)`);
        violations.push(2.5);
      }
      if (hookWords.length > 4) {
        issues.push(`Kanca başlığı tek satır için uzun (${hookWords.length} kelime)`);
        if (!violations.includes(0)) violations.push(0);
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: issues.length === 0 ? 'pass' : 'warn',
        detail:
          issues.length === 0
            ? `Kanca 0–${hookEnd.toFixed(2)} sn, tek satır ${params.copy.hookHeadlineSizePx} px, üst etiket yok.`
            : issues.join(' · '),
        violationTimesSec: violations,
      });
    }
  }

  // 5. Kelime-görsel eşzamanı: anahtar kelimelere ayrı ikon/kesim, hepsini tek karta doldurmama
  {
    const id: V37RuleId = 'wordVisualSync';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const violations: number[] = [];
      const crowdedDetails: string[] = [];
      for (const cue of cues) {
        const matches = cue.text.match(KEY_CONCEPT_REGEX) ?? [];
        const uniqueConcepts = new Set(matches.map((m) => m.toLocaleLowerCase('tr-TR')));
        if (uniqueConcepts.size >= 3 && cue.end - cue.start > 2.5) {
          violations.push(round2(cue.start));
          crowdedDetails.push(
            `${cue.start.toFixed(2)} sn (${Array.from(uniqueConcepts).slice(0, 3).join(', ')} aynı karede)`
          );
        }
      }
      if (params.copy.bundledMultiIconCardDetected && violations.length === 0) {
        violations.push(round2(cues[1]?.start ?? 2.5));
        crowdedDetails.push('Çoklu kavram tek karta yığılı');
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: crowdedDetails.length === 0 ? 'pass' : 'warn',
        detail:
          crowdedDetails.length === 0
            ? 'Anahtar kavramlar ayrı ikon/kesimlere ayrılmış görünüyor.'
            : `Tek kartta biriken kavramlar için ayrı kesim önerilir: ${crowdedDetails.join(' · ')}`,
        violationTimesSec: violations,
      });
    }
  }

  // 6. Yerleşim: altyazı %60–65 hizası, alt %20 boş, ana karakter >= %30 yükseklik
  {
    const id: V37RuleId = 'layoutSafeArea';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const issues: string[] = [];
      const violations: number[] = [];
      const subPct = params.copy.subtitleYPercent;
      const charPct = params.copy.characterHeightPercent;
      if (subPct < 60 || subPct > 65) {
        issues.push(`Altyazı yüksekliği %${subPct} (hedef %60–65)`);
        violations.push(0);
      }
      if (subPct > 78) {
        issues.push('Alt %20 Shorts arayüz güvenli alanına taşıyor');
      }
      if (charPct < 30) {
        issues.push(`Ana karakter yüksekliği %${charPct} (< %30)`);
        if (!violations.includes(0)) violations.push(0);
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: issues.length === 0 ? 'pass' : 'warn',
        detail:
          issues.length === 0
            ? `Altyazı %${subPct} (${Math.round((1920 * subPct) / 100)} px), alt %20 boş, karakter %${charPct}.`
            : issues.join(' · '),
        violationTimesSec: violations,
      });
    }
  }

  // 7. CTA: tek sahne <= 3 sn, soru+seri vaadi birlikte, abone >= 2.5s veya 0, son kare = ilk kare loop
  {
    const id: V37RuleId = 'ctaAndLoop';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
      });
    } else {
      const issues: string[] = [];
      const violations: number[] = [];
      const ctaCues = cues.filter((c) => /yorum|yazın|bölüm yarın|abone/i.test(c.text));
      const ctaStart = ctaCues[0]?.start ?? Math.max(0, duration - 3);
      const ctaEnd = ctaCues[ctaCues.length - 1]?.end ?? duration;
      const ctaTotalDur = ctaEnd - ctaStart;

      if (ctaCues.length > 1) {
        issues.push(`CTA + seri vaadi ${ctaCues.length} ayrı sahneye bölünmüş (tek sahne önerilir)`);
        violations.push(round2(ctaStart));
      }
      if (ctaTotalDur > 3.05) {
        issues.push(`CTA toplam süresi ${ctaTotalDur.toFixed(2)} sn (> 3 sn)`);
        if (!violations.includes(round2(ctaStart))) violations.push(round2(ctaStart));
      }
      if (!params.copy.ctaCombinedInSpeech) {
        issues.push('Soru + seri vaadi aynı kartta/seslendirmede işaretli değil');
        if (!violations.includes(round2(ctaStart))) violations.push(round2(ctaStart));
      }
      const subDur = params.copy.subscriberCardDurationSec;
      if (subDur > 0 && subDur < 2.5) {
        issues.push(`Abone kartı ${subDur.toFixed(1)} sn (ya ≥ 2,5 sn ya da 0 olmalı)`);
        violations.push(round2(Math.max(0, duration - subDur)));
      }
      if (!params.copy.loopToFirstFrame) {
        issues.push('Son kare = ilk kare (loop) seçeneği kapalı');
        violations.push(round2(Math.max(0, duration - 0.1)));
      }
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: issues.length === 0 ? 'pass' : 'warn',
        detail:
          issues.length === 0
            ? `Tek sahne CTA (${ctaTotalDur.toFixed(2)} sn ≤ 3 sn), abone=${subDur === 0 ? 'yok' : `${subDur} sn`}, loop açık.`
            : issues.join(' · '),
        violationTimesSec: violations,
      });
    }
  }

  // 8. Doğruluk alanı: tür/ürün adı + kaynak zorunlu, Bilimsel Kaynaklar bağlantısı, zaman iddiaları kaynaksızsa uyar
  {
    const id: V37RuleId = 'accuracyAndSource';
    const enabled = toggles[id];
    if (!enabled) {
      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: false,
        status: 'off',
        detail: 'Kural kullanıcı tarafından kapatıldı.',
        violationTimesSec: [],
        linkToTab: 'sources',
      });
    } else {
      const issues: string[] = [];
      const violations: number[] = [];
      const speciesOk = params.copy.speciesOrProductName.trim().length >= 3;
      const sourceOk = params.copy.scientificSourceRef.trim().length >= 4;

      if (!speciesOk) {
        issues.push('Tür / ürün adı alanı boş (ör. Lilium / Hemerocallis ayrımı)');
        violations.push(0);
      }
      if (!sourceOk) {
        issues.push('Bilimsel kaynak referansı girilmemiş');
        if (!violations.includes(0)) violations.push(0);
      }

      // Check time-claim sentences against sources
      for (const cue of cues) {
        if (TIME_CLAIM_REGEX.test(cue.text) && !sourceOk) {
          violations.push(round2(cue.start));
          issues.push(`Zaman/süre iddiası kaynaksız ("${cue.text}")`);
        }
      }

      rules.push({
        id,
        title: V37_RULE_LABELS[id],
        enabled: true,
        status: issues.length === 0 ? 'pass' : 'warn',
        detail:
          issues.length === 0
            ? `Tür/Ürün: "${params.copy.speciesOrProductName}" · Kaynak bağlı ("Bilimsel Kaynaklar").`
            : issues.join(' · '),
        violationTimesSec: violations,
        linkToTab: 'sources',
      });
    }
  }

  return {
    mode: params.mode,
    canExport: true,
    passCount: rules.filter((r) => r.status === 'pass').length,
    warnCount: rules.filter((r) => r.status === 'warn').length,
    offCount: rules.filter((r) => r.status === 'off').length,
    rules,
  };
}

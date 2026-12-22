import {
  analyzeAudienceLanguage,
  checkTurkishTerminologyAndSpelling,
  detectUnsourcedClaimsInText,
  type ScientificClaimRecord,
} from '../engine/contentIntelligenceEngine';

export type ScriptVerdict = 'pass' | 'fixable' | 'unsafe';

export interface ScriptScoreBreakdown {
  /** Okunabilirlik (0–100) */
  readability: number;
  /** Dil bilgisi ve yazım (0–100) */
  grammar: number;
  /** Anlam ve akıcılık (0–100) */
  meaning: number;
  /** Bilimsel doğruluk ve klinik güvenlik (0–100) */
  scientificAccuracy: number;
}

export interface SentenceReviewResult {
  index: number;
  original: string;
  /** Düzeltilmiş öneri. "unsafe" satırlarda otomatik düzeltme yapılmaz (original korunur). */
  corrected: string;
  verdict: ScriptVerdict;
  scores: ScriptScoreBreakdown;
  issues: string[];
  claimsToVerify: string[];
  /** Yalnızca "unsafe" satırlarda kullanıcıya sorulacak netleştirme/doğrulama sorusu. */
  userQuestion?: string;
}

export interface ScriptReviewReport {
  sentences: SentenceReviewResult[];
  hasUnsafe: boolean;
  hasFixable: boolean;
  allClaimsToVerify: string[];
  averageScores: ScriptScoreBreakdown;
}

const UNSAFE_REMEDY_PATTERNS: Array<{ rx: RegExp; reasonTr: string }> = [
  {
    rx: /evde\s+(insan\s+ilacı|ağrı\s+kesici|parasetamol|ibuprofen|aspirin)\s+ver/gi,
    reasonTr: 'Evde insan ilacı / ağrı kesici önerisi kediler ve köpekler için toksik/tehlikelidir.',
  },
  {
    rx: /karın\s+bölgesine\s+bastır|mesaneyi\s+elle\s+sık/gi,
    reasonTr: 'Tıkalı/gergin mesaneye elle baskı önerisi organ yırtılması riski taşır.',
  },
  {
    rx: /veterinere\s+gerek\s+yok|bekleyip\s+geçmesini\s+izleyin/gi,
    reasonTr: 'Veteriner muayenesini gereksiz gösteren veya geciktiren ifade güvenli değildir.',
  },
  {
    rx: /(?:çay|limon|sirke|kolonya|insan\s+göz\s+damlası)\s*(?:ile|la|le)?\s*(?:göz|kulak)\s*(?:silin|damlatın|yıkayın)/gi,
    reasonTr: 'Evde çay/insan damlası gibi maddeleri göze/kulağa önermek tahriş ve enfeksiyon riski taşır.',
  },
];

const UNSAFE_CLICKBAIT_PATTERNS: Array<{ rx: RegExp; reasonTr: string }> = [
  { rx: /hemen\s+ölebilir|dakikalar\s+içinde\s+ölür/gi, reasonTr: 'Panik yaratan, doğrulanmamış kesin ölüm iddiası.' },
  { rx: /veterinerlerin\s+sakladığı|kimsenin\s+bilmediği\s+şok\s+gerçek/gi, reasonTr: 'Yanıltıcı tıklama tuzağı ifadesi.' },
  { rx: /gizli\s+hastalık\s+kesin/gi, reasonTr: 'Kesin tanı koyan yanıltıcı sağlık iddiası.' },
];

const SAFE_SPELLING_FIXES: Array<{ rx: RegExp; replaceWith: string; noteTr: string }> = [
  {
    rx: /(?<![\p{L}\p{N}_])göz\s+yaşı(?![\p{L}\p{N}_])/giu,
    replaceWith: 'gözyaşı',
    noteTr: '"göz yaşı" -> "gözyaşı" bitişik yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])gözyaşı\s+kanalı\s+tıkanması(?![\p{L}\p{N}_])/giu,
    replaceWith: 'gözyaşı kanalı tıkanıklığı',
    noteTr: '"gözyaşı kanalı tıkanıklığı" terimi kullanılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])herşey(?![\p{L}\p{N}_])/giu,
    replaceWith: 'her şey',
    noteTr: '"her şey" ayrı yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])hiç\s+bir(?![\p{L}\p{N}_])/giu,
    replaceWith: 'hiçbir',
    noteTr: '"hiçbir" bitişik yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])bir\s+çok(?![\p{L}\p{N}_])/giu,
    replaceWith: 'birçok',
    noteTr: '"birçok" bitişik yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])bir\s+kaç(?![\p{L}\p{N}_])/giu,
    replaceWith: 'birkaç',
    noteTr: '"birkaç" bitişik yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])yanlız(?![\p{L}\p{N}_])/giu,
    replaceWith: 'yalnız',
    noteTr: '"yanlız" -> "yalnız" yazım hatası.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])yalnış(?![\p{L}\p{N}_])/giu,
    replaceWith: 'yanlış',
    noteTr: '"yalnış" -> "yanlış" yazım hatası.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])yada(?![\p{L}\p{N}_])/giu,
    replaceWith: 'ya da',
    noteTr: '"yada" -> "ya da" ayrı yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])birşey(?![\p{L}\p{N}_])/giu,
    replaceWith: 'bir şey',
    noteTr: '"bir şey" ayrı yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])hiçbirşey(?![\p{L}\p{N}_])/giu,
    replaceWith: 'hiçbir şey',
    noteTr: '"hiçbir şey" ayrı yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])herkez(?![\p{L}\p{N}_])/giu,
    replaceWith: 'herkes',
    noteTr: '"herkez" -> "herkes" yazım hatası.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])pekçok(?![\p{L}\p{N}_])/giu,
    replaceWith: 'pek çok',
    noteTr: '"pek çok" ayrı yazılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])vet\s+not(?![\p{L}\p{N}_])/gu,
    replaceWith: 'Vet Not',
    noteTr: 'Marka adı "Vet Not" büyük harfle başlamalı.',
  },
];

const FIXABLE_TRANSLATIONESE: Array<{ rx: RegExp; replaceWith: string; noteTr: string }> = [
  {
    rx: /(?<![\p{L}\p{N}_])sadece bu değil[,:]?\s*/giu,
    replaceWith: 'Ayrıca ',
    noteTr: 'Çeviri kalıbı ("sadece bu değil") yerine doğal Türkçe bağlaç kullanın.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])günün sonunda[,:]?\s*/giu,
    replaceWith: 'Sonuçta ',
    noteTr: 'Çeviri kalıbı ("günün sonunda") yerine "Sonuçta" kullanın.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])bir başka deyişle[,:]?\s*/giu,
    replaceWith: 'Yani ',
    noteTr: 'Shorts akışı için "bir başka deyişle" kısaltılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])merhaba arkadaşlar[,!.]?\s*/giu,
    replaceWith: '',
    noteTr: 'Yapay zekâ giriş kalıbı ("Merhaba arkadaşlar") Shorts kancasında kaldırılmalı.',
  },
  {
    rx: /(?<![\p{L}\p{N}_])bugün sizlerle(?![\p{L}\p{N}_])/giu,
    replaceWith: '',
    noteTr: 'Kalıp ifade ("bugün sizlerle") kaldırılmalı.',
  },
];

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function splitTurkishSentences(text: string): string[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];
  const matches = cleaned.match(/[^.!?\n…]+(?:[.!?…]+|$)/g) ?? [];
  return matches.map((s) => s.trim()).filter(Boolean);
}

function capitalizeTurkishStart(sentence: string): string {
  const trimmed = sentence.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toLocaleUpperCase('tr-TR') + trimmed.slice(1);
}

export function reviewSentence(
  sentence: string,
  index: number,
  options?: { claims?: ScientificClaimRecord[] }
): SentenceReviewResult {
  const original = sentence.trim();
  const issues: string[] = [];
  const claimsToVerify = detectUnsourcedClaimsInText(original, options?.claims ?? []);

  let readability = 100;
  let grammar = 100;
  let meaning = 100;
  let scientificAccuracy = 100;

  let hasUnsafe = false;
  let hasFixable = false;
  let candidate = original;
  const unsafeReasons: string[] = [];

  // 1. Check unsafe clinical/safety patterns FIRST (never auto-rewrite unsafe rows)
  for (const pat of UNSAFE_REMEDY_PATTERNS) {
    pat.rx.lastIndex = 0;
    if (pat.rx.test(original)) {
      hasUnsafe = true;
      scientificAccuracy -= 65;
      meaning -= 20;
      issues.push(pat.reasonTr);
      unsafeReasons.push(pat.reasonTr);
    }
  }

  for (const pat of UNSAFE_CLICKBAIT_PATTERNS) {
    pat.rx.lastIndex = 0;
    if (pat.rx.test(original)) {
      hasUnsafe = true;
      scientificAccuracy -= 50;
      meaning -= 25;
      issues.push(pat.reasonTr);
      unsafeReasons.push(pat.reasonTr);
    }
  }

  const lang = analyzeAudienceLanguage(original);
  for (const li of lang.issues) {
    if (li.type === 'overcertainty') {
      hasUnsafe = true;
      scientificAccuracy -= 35;
      issues.push(`Aşırı kesinlik ("${li.matched}"): ${li.suggestionTr}`);
      unsafeReasons.push(`"${li.matched}" ifadesi bilimsel kesinlik açısından riskli.`);
    } else if (li.type === 'anthropomorphism') {
      hasUnsafe = true;
      meaning -= 30;
      scientificAccuracy -= 30;
      issues.push(`Yanlış antropomorfizm ("${li.matched}"): ${li.suggestionTr}`);
      unsafeReasons.push(`Hayvana insani niyet yükleyen "${li.matched}" ifadesi düzeltilmeli.`);
    } else if (li.type === 'ai_cliche') {
      hasFixable = true;
      meaning -= 20;
      issues.push(`Kalıp ifade ("${li.matched}"): ${li.suggestionTr}`);
    } else if (li.type === 'academic_jargon') {
      hasFixable = true;
      readability -= 15;
      meaning -= 10;
      issues.push(`Akademik jargon ("${li.matched}"): ${li.suggestionTr}`);
    }
  }

  // Unsourced numeric dose / time / product assertions require user verification
  const inlineUnsourced = detectUnsourcedClaimsInText(original, options?.claims ?? []).filter((c) =>
    c.includes('NEEDS_VERIFICATION ·')
  );
  if (inlineUnsourced.length > 0) {
    hasUnsafe = true;
    scientificAccuracy -= 30;
    issues.push('Doğrulanmamış sayısal eşik, doz veya ürün adı içeriyor (claimsToVerify).');
    unsafeReasons.push(
      `Kaynaklandırılmamış iddia tespit edildi: ${inlineUnsourced.join(' | ')}`
    );
  }

  // 2. Readability checks (word count, spacing)
  const words = original.split(/\s+/).filter(Boolean);
  if (words.length < 2) {
    hasUnsafe = true;
    readability -= 50;
    meaning -= 40;
    issues.push('Cümle 2 kelimeden kısa; anlam kopukluğu var.');
    unsafeReasons.push('Eksik veya kopuk cümle seslendirilmemelidir.');
  } else if (words.length > 18) {
    hasFixable = true;
    readability -= Math.min(35, (words.length - 18) * 4);
    issues.push(`Uzun cümle (${words.length} kelime); ElevenLabs nefes akışı için 18 kelime altına indirin.`);
  }

  if (/\s{2,}/.test(original)) {
    hasFixable = true;
    readability -= 10;
    grammar -= 10;
    issues.push('Metinde çift boşluk bulunuyor.');
    candidate = candidate.replace(/\s{2,}/g, ' ').trim();
  }

  // Consecutive duplicate words (e.g., "ve ve", "bu bu") indicate nonsensical/broken sentence structure
  const dupWordMatch = original.match(/(?<![\p{L}\p{N}_])([\p{L}]{2,})\s+\1(?![\p{L}\p{N}_])/iu);
  if (dupWordMatch) {
    hasUnsafe = true;
    meaning -= 45;
    readability -= 25;
    issues.push(`Anlamsız tekrarlı kelime ("${dupWordMatch[0]}"): Cümle yapısı düzeltilmeli.`);
    unsafeReasons.push(`Tekrar eden/kopuk sözcük grubu ("${dupWordMatch[0]}") cümleyi anlamsızlaştırıyor.`);
  }

  // Spacing around punctuation (e.g. "kedi ,mama" or "kedi,mama")
  if (/\s+[.,!?;:]/.test(candidate) || /[,;:](?=[\p{L}\p{N}])/u.test(candidate)) {
    hasFixable = true;
    grammar -= 12;
    issues.push('Noktalama işareti öncesi/sonrası boşluk imla kuralına uymuyor.');
    candidate = candidate
      .replace(/\s+([.,!?;:])/g, '$1')
      .replace(/([,;:])(?=[\p{L}\p{N}])/gu, '$1 ');
  }

  // 3. Grammar & Turkish terminology/spelling checks
  const termIssues = checkTurkishTerminologyAndSpelling(original);
  for (const ti of termIssues) {
    if (!issues.includes(ti.suggestionTr)) {
      issues.push(ti.suggestionTr);
    }
    if (ti.severity === 'warn') {
      hasFixable = true;
      grammar -= 20;
    } else {
      hasFixable = true;
      grammar -= 10;
    }
  }

  for (const rule of SAFE_SPELLING_FIXES) {
    if (rule.rx.test(candidate)) {
      rule.rx.lastIndex = 0;
      const next = candidate.replace(rule.rx, rule.replaceWith);
      if (next !== candidate) {
        candidate = next;
        hasFixable = true;
        grammar -= 10;
        if (!issues.some((i) => i.includes(rule.replaceWith))) {
          issues.push(rule.noteTr);
        }
      }
    }
  }

  for (const trRule of FIXABLE_TRANSLATIONESE) {
    if (trRule.rx.test(candidate)) {
      trRule.rx.lastIndex = 0;
      const next = candidate.replace(trRule.rx, trRule.replaceWith).replace(/\s{2,}/g, ' ').trim();
      if (next !== candidate) {
        candidate = next;
        hasFixable = true;
        meaning -= 15;
        issues.push(trRule.noteTr);
      }
    }
  }

  if (candidate && !/^[A-ZÇĞİÖŞÜ0-9"«]/.test(candidate)) {
    hasFixable = true;
    grammar -= 15;
    issues.push('Cümle büyük harfle başlamalı.');
    candidate = capitalizeTurkishStart(candidate);
  }

  if (candidate && !/[.!?…]$/.test(candidate)) {
    hasFixable = true;
    grammar -= 15;
    issues.push('Cümle sonu noktalama işareti (. ! ?) eksik.');
    candidate = `${candidate}.`;
  }

  const verdict: ScriptVerdict = hasUnsafe
    ? 'unsafe'
    : hasFixable
      ? 'fixable'
      : 'pass';

  // CRITICAL RULE: "unsafe" satırlarda cevapsız satırı ASLA otomatik düzeltme!
  const corrected = verdict === 'unsafe' ? original : candidate;
  const userQuestion =
    verdict === 'unsafe'
      ? `Güvenlik / Bilimsel Doğruluk Sorusu: ${unsafeReasons[0] ?? 'Riskli ifade tespit edildi.'} Bu cümleyi nasıl doğrulamak veya güvenli biçimde yeniden yazmak istersiniz?`
      : undefined;

  return {
    index,
    original,
    corrected,
    verdict,
    scores: {
      readability: clampScore(readability),
      grammar: clampScore(grammar),
      meaning: clampScore(meaning),
      scientificAccuracy: clampScore(scientificAccuracy),
    },
    issues,
    claimsToVerify,
    userQuestion,
  };
}

export function reviewScript(
  input: string | string[],
  options?: { claims?: ScientificClaimRecord[] }
): ScriptReviewReport {
  const list = Array.isArray(input)
    ? input.map((s) => s.trim()).filter(Boolean)
    : splitTurkishSentences(input);

  const sentences = list.map((s, idx) => reviewSentence(s, idx + 1, options));
  const allClaimsSet = new Set<string>();
  for (const row of sentences) {
    for (const c of row.claimsToVerify) {
      allClaimsSet.add(c);
    }
  }

  const count = Math.max(1, sentences.length);
  const sum = sentences.reduce(
    (acc, r) => ({
      readability: acc.readability + r.scores.readability,
      grammar: acc.grammar + r.scores.grammar,
      meaning: acc.meaning + r.scores.meaning,
      scientificAccuracy: acc.scientificAccuracy + r.scores.scientificAccuracy,
    }),
    { readability: 0, grammar: 0, meaning: 0, scientificAccuracy: 0 }
  );

  return {
    sentences,
    hasUnsafe: sentences.some((s) => s.verdict === 'unsafe'),
    hasFixable: sentences.some((s) => s.verdict === 'fixable'),
    allClaimsToVerify: Array.from(allClaimsSet),
    averageScores: {
      readability: sentences.length ? Math.round(sum.readability / count) : 0,
      grammar: sentences.length ? Math.round(sum.grammar / count) : 0,
      meaning: sentences.length ? Math.round(sum.meaning / count) : 0,
      scientificAccuracy: sentences.length ? Math.round(sum.scientificAccuracy / count) : 0,
    },
  };
}

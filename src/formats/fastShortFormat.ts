export type VideoDurationFormatMode = 'standard_35_48' | 'fast_25_35';

export type PrimaryCtaGoal = 'follow' | 'comment' | 'share';

export type DetectedSpecies = 'cat' | 'dog' | 'bird' | 'rabbit' | 'hamster' | 'general';

export interface FormatTimelineSegment {
  id: string;
  rangeLabel: string;
  startSec: number;
  endSec: number;
  titleTr: string;
  guidanceTr: string;
  approxWords: string;
}

export const STANDARD_FORMAT_SPEC = {
  id: 'standard_35_48' as const,
  labelTr: 'Standart Format (35–48 sn)',
  minSec: 35,
  maxSec: 48,
  recommendedWords: '70–96 kelime',
};

export const FAST_25_35_FORMAT_SPEC = {
  id: 'fast_25_35' as const,
  labelTr: 'Hızlı Test Formatı (25–35 sn)',
  minSec: 25,
  maxSec: 35,
  recommendedWords: '50–72 kelime',
};

export const FAST_25_35_TIMELINE_SEGMENTS: readonly FormatTimelineSegment[] = [
  {
    id: 'hook',
    rangeLabel: '0–2 sn',
    startSec: 0,
    endSec: 2,
    titleTr: 'Merak uyandıran soru ve güçlü animasyon',
    guidanceTr: 'Doğrudan davranış/belirti sorusuyla ve hareketli ilk kareyle girin; logo introsu koymayın.',
    approxWords: '4–6 kelime',
  },
  {
    id: 'curiosity_gap',
    rangeLabel: '2–5 sn',
    startSec: 2,
    endSec: 5,
    titleTr: 'Beklenmedik bilgi veya merak boşluğu',
    guidanceTr: 'Yaygın yanlış düşünceyi bozun veya şaşırtıcı bir gerçeği yarım ipucuyla açın.',
    approxWords: '6–8 kelime',
  },
  {
    id: 'science',
    rangeLabel: '5–15 sn',
    startSec: 5,
    endSec: 15,
    titleTr: 'Bilimsel açıklama',
    guidanceTr: 'Karmaşık terim kullanmadan biyolojik/içgüdüsel nedeni sade Türkçeyle açıklayın.',
    approxWords: '18–22 kelime',
  },
  {
    id: 'visual_example',
    rangeLabel: '15–25 sn',
    startSec: 15,
    endSec: 25,
    titleTr: 'Görsel örnek ve davranışın anlamı',
    guidanceTr: 'Günlük hayattan somut örnek gösterip ne zaman normal, ne zaman dikkat edilmesi gerektiğini belirtin.',
    approxWords: '16–20 kelime',
  },
  {
    id: 'clear_answer',
    rangeLabel: '25–32 sn',
    startSec: 25,
    endSec: 32,
    titleTr: 'Sorunun net cevabı',
    guidanceTr: 'İlk 2 saniyedeki soruyu tek, akılda kalıcı bir cümleyle kesin biçimde yanıtlayın.',
    approxWords: '8–12 kelime',
  },
  {
    id: 'single_cta',
    rangeLabel: '32–35 sn',
    startSec: 32,
    endSec: 35,
    titleTr: 'Etkileşim veya abone çağrısı',
    guidanceTr: 'Videoda yalnızca TEK bir temel etkileşim hedefi (takip, yorum veya paylaşım) ve izleyiciye net neden verin.',
    approxWords: '6–10 kelime',
  },
] as const;

export const PRIMARY_CTA_GOAL_LABELS: Record<PrimaryCtaGoal, string> = {
  follow: 'Takip / Abone (Değer Odaklı)',
  comment: 'Yorum Sorusu',
  share: 'Paylaşım Çağrısı',
};

export interface CtaTemplateOption {
  id: string;
  goal: PrimaryCtaGoal;
  text: string;
  noteTr: string;
}

export function detectPetSpeciesFromText(haystack: string): DetectedSpecies {
  const lower = haystack.toLocaleLowerCase('tr-TR');
  if (/(^|[^a-zçğıöşü])(kedi|kediniz|kediler|kedisi|yavru kedi)/.test(lower)) return 'cat';
  if (/(^|[^a-zçğıöşü])(köpek|köpeğiniz|köpekler|köpeği|yavru köpek)/.test(lower)) return 'dog';
  if (/(^|[^a-zçğıöşü])(kuş|muhabbet kuşu|papağan)/.test(lower)) return 'bird';
  if (/(^|[^a-zçğıöşü])tavşan/.test(lower)) return 'rabbit';
  if (/(^|[^a-zçğıöşü])hamster/.test(lower)) return 'hamster';
  return 'general';
}

export function getSpeciesDisplayLabel(species: DetectedSpecies): string {
  switch (species) {
    case 'cat':
      return 'Kedi';
    case 'dog':
      return 'Köpek';
    case 'bird':
      return 'Kuş';
    case 'rabbit':
      return 'Tavşan';
    case 'hamster':
      return 'Hamster';
    default:
      return 'Genel';
  }
}

export function getCtaTemplatesForSpecies(species: DetectedSpecies): CtaTemplateOption[] {
  const possessive =
    species === 'cat'
      ? 'Kedinizin'
      : species === 'dog'
        ? 'Köpeğinizin'
        : species === 'bird'
          ? 'Kuşunuzun'
          : species === 'rabbit'
            ? 'Tavşanınızın'
            : species === 'hamster'
              ? 'Hamsterınızın'
              : 'Dostunuzun';

  const subject =
    species === 'cat'
      ? 'kediniz'
      : species === 'dog'
        ? 'köpeğiniz'
        : species === 'bird'
          ? 'kuşunuz'
          : species === 'rabbit'
            ? 'tavşanınız'
            : species === 'hamster'
              ? 'hamsterınız'
              : 'dostunuz';

  const friendShare =
    species === 'cat'
      ? 'Bunu kedisi olan bir arkadaşınıza gönderin.'
      : species === 'dog'
        ? 'Bunu köpeği olan bir arkadaşınıza gönderin.'
        : species === 'bird'
          ? 'Bunu kuşu olan bir arkadaşınıza gönderin.'
          : species === 'rabbit'
            ? 'Bunu tavşanı olan bir arkadaşınıza gönderin.'
            : species === 'hamster'
              ? 'Bunu hamsterı olan bir arkadaşınıza gönderin.'
              : 'Bunu evcil hayvanı olan bir arkadaşınıza gönderin.';

  return [
    {
      id: 'follow_understand',
      goal: 'follow',
      text: `${possessive} size anlatmaya çalıştığı şeyleri öğrenmek için Vet Not'u takip edin.`,
      noteTr: 'İzleyiciye neden takip edeceğini söyler (davranış okuma vaadi).',
    },
    {
      id: 'follow_health',
      goal: 'follow',
      text: "Dostunuzun sağlığı için bilmeniz gerekenleri Vet Not'ta keşfedin.",
      noteTr: 'Sağlık ve erken fark etme değeri üzerinden takip nedeni verir.',
    },
    {
      id: 'comment_behavior',
      goal: 'comment',
      text: `Sizin ${subject} de bunu yapıyor mu? Yorumlara yazın.`,
      noteTr: 'Tek ve doğrudan yorum sorusuyla sohbet başlatır.',
    },
    {
      id: 'share_friend',
      goal: 'share',
      text: friendShare,
      noteTr: 'Tür bazlı tek paylaşım çağrısı.',
    },
  ];
}

export interface CtaAuditReport {
  detectedGoals: PrimaryCtaGoal[];
  hasGenericCliché: boolean;
  genericClichéMatch: string | null;
  hasMultipleGoals: boolean;
  hasNoGoal: boolean;
  warningsTr: string[];
  summaryLabelTr: string;
}

const GENERIC_CTA_PATTERNS: RegExp[] = [
  /beğenmeyi\s+ve\s+abone\s+olmayı\s+unutmayın/i,
  /abone\s+olmayı\s+ve\s+beğenmeyi\s+unutmayın/i,
  /beğenip\s+abone\s+olmayı\s+unutmayın/i,
  /abone\s+olmayı\s+unutmayın/i,
  /beğenmeyi\s+unutmayın/i,
];

const FOLLOW_GOAL_PATTERN =
  /(takip\s+edin|takip\s+etmeyi|abone\s+olun|abone\s+olmay[ıi]|vet\s+not'?ta\s+keşfedin|vet\s+not'?u\s+takip)/i;
const COMMENT_GOAL_PATTERN = /(yorumlara?\s+(yazın|bırakın|bekliyoruz)|yorumlarda\s+(yazın|paylaşın))/i;
const SHARE_GOAL_PATTERN = /(arkadaşınıza\s+gönderin|sevdiklerinize\s+gönderin|birine\s+gönder|paylaşmayı\s+unutmayın)/i;

export function auditScriptCta(scriptText: string): CtaAuditReport {
  const text = scriptText.trim();
  const normalized = text.toLocaleLowerCase('tr-TR');

  let genericClichéMatch: string | null = null;
  for (const pat of GENERIC_CTA_PATTERNS) {
    const m = normalized.match(pat);
    if (m) {
      genericClichéMatch = m[0];
      break;
    }
  }

  const detectedGoals: PrimaryCtaGoal[] = [];
  if (FOLLOW_GOAL_PATTERN.test(normalized)) detectedGoals.push('follow');
  if (COMMENT_GOAL_PATTERN.test(normalized)) detectedGoals.push('comment');
  if (SHARE_GOAL_PATTERN.test(normalized)) detectedGoals.push('share');

  const warningsTr: string[] = [];
  const hasGenericCliché = genericClichéMatch !== null;
  const hasMultipleGoals = detectedGoals.length > 1;
  const hasNoGoal = text.length > 0 && detectedGoals.length === 0;

  if (hasGenericCliché) {
    warningsTr.push(
      `Klasik kalıp tespit edildi ("${genericClichéMatch}"). Bunun yerine izleyiciye net bir takip nedeni verin.`
    );
  }
  if (hasMultipleGoals) {
    const labels = detectedGoals.map((g) => PRIMARY_CTA_GOAL_LABELS[g]).join(' + ');
    warningsTr.push(
      `Birden fazla etkileşim hedefi bulundu (${labels}). Yeni kural gereği her videoda yalnızca 1 temel etkileşim hedefi kullanın.`
    );
  }
  if (hasNoGoal) {
    warningsTr.push(
      'Kapanışta net bir etkileşim hedefi yok (Takip, Yorum veya Paylaşım hedeflerinden birini seçin).'
    );
  }

  let summaryLabelTr = 'Tek hedef uygun';
  if (hasGenericCliché) {
    summaryLabelTr = 'Kalıp CTA uyarısı';
  } else if (hasMultipleGoals) {
    summaryLabelTr = `Çoklu hedef (${detectedGoals.length})`;
  } else if (hasNoGoal) {
    summaryLabelTr = 'CTA eksik';
  } else if (detectedGoals.length === 1) {
    summaryLabelTr = `Tek hedef: ${PRIMARY_CTA_GOAL_LABELS[detectedGoals[0]]}`;
  }

  return {
    detectedGoals,
    hasGenericCliché,
    genericClichéMatch,
    hasMultipleGoals,
    hasNoGoal,
    warningsTr,
    summaryLabelTr,
  };
}

function splitSentences(text: string): string[] {
  const parts = text
    .trim()
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts;
}

function sentenceHasAnyCta(sentence: string): boolean {
  const lower = sentence.toLocaleLowerCase('tr-TR');
  return (
    GENERIC_CTA_PATTERNS.some((p) => p.test(lower)) ||
    FOLLOW_GOAL_PATTERN.test(lower) ||
    COMMENT_GOAL_PATTERN.test(lower) ||
    SHARE_GOAL_PATTERN.test(lower)
  );
}

/**
 * Replaces trailing CTA sentence(s) with exactly one chosen CTA so the video
 * stays focused on a single primary interaction goal.
 */
export function applySingleCtaToScript(scriptText: string, ctaText: string): string {
  const cleanCta = ctaText.trim();
  const sentences = splitSentences(scriptText);
  // Strip trailing CTA-only sentences (plus an immediately preceding bare question like "Sizin kediniz de yapıyor mu?" when followed by "Yorumlara yazın.")
  while (sentences.length > 0 && sentenceHasAnyCta(sentences[sentences.length - 1])) {
    const removed = sentences.pop()!;
    const removedLower = removed.toLocaleLowerCase('tr-TR');
    if (
      /^(yorumlara?\s+(yazın|bırakın|bekliyoruz)|yorumlarda\s+(yazın|paylaşın))[.!?…]*$/.test(
        removedLower
      ) &&
      sentences.length > 0 &&
      sentences[sentences.length - 1].endsWith('?')
    ) {
      sentences.pop();
    }
  }
  if (sentences.length === 0) return cleanCta;
  return `${sentences.join(' ')} ${cleanCta}`.trim();
}

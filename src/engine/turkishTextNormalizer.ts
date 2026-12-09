import type { SceneId, SemanticWordRole } from './types';

/**
 * Vet Not v3.5 — Turkish Text Normalization & Semantic Word Classification Engine
 * - Enforces tr-TR locale casing (`toLocaleUpperCase('tr-TR')`, `toLocaleLowerCase('tr-TR')`).
 * - Handles Turkish characters (ç, ğ, ı, İ, ö, ş, ü), apostrophes, punctuation, numbers,
 *   abbreviations, measurement units, scientific terms, compound words, and proper nouns.
 * - Classifies words into semantic roles for `semanticKinetic` typography.
 */

export interface NormalizedTurkishText {
  original: string;
  displayNormalized: string;
  spokenNormalized: string;
  tokens: string[];
  syllableCount: number;
}

const TR_ABBREVIATIONS: Record<string, string> = {
  'Dr.': 'Doktor',
  'Prof.': 'Profesör',
  'Vet.': 'Veteriner',
  'Uzm.': 'Uzman',
  'sn.': 'saniye',
  'dk.': 'dakika',
  'sa.': 'saat',
  'vb.': 've benzeri',
  'vs.': 'vesaire',
  'örn.': 'örneğin',
  'WC': 'tuvalet',
};

const TR_UNITS: Record<string, string> = {
  ml: 'mililitre',
  kg: 'kilogram',
  mg: 'miligram',
  cm: 'santimetre',
  mm: 'milimetre',
  '°C': 'santigrat derece',
  dB: 'desibel',
  LUFS: 'lufs',
  '%': 'yüzde',
};

const TR_CONNECTORS = new Set([
  've', 'veya', 'ya', 'da', 'de', 'ile', 'ise', 'ama', 'fakat', 'ancak',
  'çünkü', 'ki', 'için', 'gibi', 'kadar', 'göre', 'karşı', 'hem', 'ne',
  'bu', 'şu', 'o', 'bir', 'her', 'tüm', 'en', 'çok', 'daha', 'mi', 'mı',
  'mu', 'mü', 'kısacası', 'yani', 'olarak', 'üzerine', 'altından', 'arkasında',
  'içinde', 'nedeniyle', 'sonra', 'önce', 'sizin', 'onlara', 'size', 'sizi',
  'kendi', 'olan', 'tamamen', 'çoğu', 'zaman', 'an', 'ilki', 'ikincisi', 'üçüncüsü',
  'vardır', 'demektir', 'sayar', 'gelir', 'durarak', 'bakarak', 'gösterirler',
  'başlarsa', 'unutmayın', 'kapattığınız', 'peşinizden', 'geliyor',
]);

const TR_CLINICAL_DANGER = new Set([
  'acil', 'hayati', 'risk', 'tıkanabilir', 'tıkanıklık', 'tıkaç', 'kristaller',
  'aşırı', 'yapışkanlık', 'huzursuzluk', 'miyavlama', 'stres', 'sağlık',
  'sorunlarına', 'ağrı', 'kanlı', 'kusma', 'halsizlik', 'ıkınıyor', 'çıkaramıyorsa',
  'uyarı', 'tehlike', 'aniden', 'sık', 'ilaç', 'baskı', 'toksin', 'elektrolit',
]);

const TR_SCIENTIFIC_TERMS = new Set([
  'içgüdü', 'içgüdüsü', 'bölge', 'hissidir', 'alanları', 'kontrol', 'edemedikleri',
  'göremedikleri', 'sosyal', 'bağ', 'bağıdır', 'bağlanma', 'davranışın', 'alışkanlık',
  'feromon', 'anatomik', 'üretra', 'mesane', 'gerginleşir', 'metabolik', 'böbrek',
  'banyo', 'ortamıdır', 'serin', 'fayanslar', 'akan', 'su', 'sesleri',
]);

const TR_POSITIVE_OUTCOME = new Set([
  'güven', 'güvenli', 'güvenlerini', 'sakin', 'duruşunuz', 'rahat', 'huzur',
  'merak', 'işaretidir', 'endişelenmeyin', 'doğal', 'veteriner', 'hekiminize',
  'danışmayı', 'cazip', 'korur', 'iyi', 'sağlıklı',
]);

const TR_KEY_INFO = new Set([
  'kapıyı', 'kapalı', 'kapı', 'kediniz', 'kediler', 'kedinizde', 'tuvalete',
  'üç', 'evi', 'oda', 'yanınızda', 'gözleriyle', 'kum', 'kabına', 'idrar',
  '24', '48', 'saat', 'kliniğine', 'taşıma', 'çantasıyla',
]);

export function toTrUpper(text: string): string {
  return text.toLocaleUpperCase('tr-TR');
}

export function toTrLower(text: string): string {
  return text.toLocaleLowerCase('tr-TR');
}

const ONES = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'];

/** Converts small non-negative integers (0..999) into natural spoken Turkish words. */
export function numberToTurkishWords(n: number): string {
  if (!Number.isFinite(n) || n < 0 || n > 999) return String(n);
  const int = Math.floor(n);
  if (int === 0) return 'sıfır';
  const h = Math.floor(int / 100);
  const t = Math.floor((int % 100) / 10);
  const o = int % 10;
  const parts: string[] = [];
  if (h === 1) parts.push('yüz');
  else if (h > 1) parts.push(`${ONES[h]} yüz`);
  if (t > 0) parts.push(TENS[t]);
  if (o > 0) parts.push(ONES[o]);
  return parts.join(' ');
}

/** Strips surrounding punctuation while preserving Turkish letters, digits, hyphens, and inner apostrophes. */
export function stripTurkishPunctuation(word: string): string {
  return word
    .replace(/^[.,;:!?…"“”'‘’()[\]{}–—-]+/, '')
    .replace(/[.,;:!?…"“”'‘’()[\]{}–—-]+$/, '');
}

/** Counts Turkish syllables via vowel nuclei (`a, e, ı, i, o, ö, u, ü`). */
export function countTurkishSyllables(text: string): number {
  const matches = text.match(/[aeıioöuüAEIİOÖUÜ]/g);
  return Math.max(1, matches ? matches.length : 0);
}

/**
 * Normalizes Turkish narration/subtitle text safely without losing meaning.
 * - `displayNormalized`: preserves proper nouns, apostrophes, clean typography for subtitles.
 * - `spokenNormalized`: expands abbreviations, units, and integer digits for alignment/speech matching.
 */
export function normalizeTurkishText(raw: string): NormalizedTurkishText {
  const displayNormalized = raw
    .replace(/\r\n?/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();

  let spoken = displayNormalized;
  for (const [abbr, expansion] of Object.entries(TR_ABBREVIATIONS)) {
    const escaped = abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    spoken = spoken.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$|[.,;:!?])`, 'g'), `$1${expansion}`);
  }
  for (const [unit, expansion] of Object.entries(TR_UNITS)) {
    const escaped = unit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    spoken = spoken.replace(new RegExp(`(\\d)\\s*${escaped}(?=\\s|$|[.,;:!?])`, 'g'), `$1 ${expansion}`);
  }
  // Expand standalone integers 0..999 (e.g. "24 ila 48" -> "yirmi dört ila kırk sekiz")
  spoken = spoken.replace(/\b(\d{1,3})\b/g, (_, d: string) => numberToTurkishWords(Number(d)));
  spoken = spoken.replace(/\s+/g, ' ').trim();

  const tokens = displayNormalized.split(/\s+/).filter(Boolean);
  return {
    original: raw,
    displayNormalized,
    spokenNormalized: spoken,
    tokens,
    syllableCount: countTurkishSyllables(spoken),
  };
}

/**
 * Splits apostrophe-inflected Turkish proper nouns (`Zuhal'in`, `Türkiye'de`) into stem + suffix
 * without breaking word alignment boundaries.
 */
export function getTurkishWordStem(word: string): string {
  const clean = stripTurkishPunctuation(word);
  const apostropheIdx = clean.indexOf("'");
  const base = apostropheIdx > 0 ? clean.slice(0, apostropheIdx) : clean;
  return toTrLower(base);
}

/**
 * Classifies a Turkish word into its semantic visual emphasis role for `semanticKinetic` subtitles.
 * Connectors and helper words stay calm normal text; only meaningful words receive brand emphasis.
 */
export function classifyTurkishSemanticWord(word: string, sceneId?: SceneId): SemanticWordRole {
  const stem = getTurkishWordStem(word);
  if (!stem) return 'normal';

  // Connectors & helper words NEVER receive distracting emphasis
  if (TR_CONNECTORS.has(stem)) {
    return stem.length <= 3 ? 'connector' : 'helper';
  }

  // Real clinical warning / danger terms (red emphasis)
  if (TR_CLINICAL_DANGER.has(stem)) {
    return 'clinicalDanger';
  }

  // Context-aware warning scene guard (T8 / emergency scenes)
  if (
    (sceneId === 'T8_WATCH_CHANGES' || sceneId === 'S3_EMERGENCY_CLINIC' || sceneId === 'S9_NO_MEDS_NO_PRESSURE') &&
    (stem === 'değişiklik' || stem === 'belirtilerde' || stem === 'kullanmayın' || stem === 'uygulamayın')
  ) {
    return 'clinicalDanger';
  }

  // Positive, reassuring outcome terms (mint / primary teal)
  if (TR_POSITIVE_OUTCOME.has(stem)) {
    return 'positiveOutcome';
  }

  // Scientific / behavioral concepts (short crisp highlight)
  if (TR_SCIENTIFIC_TERMS.has(stem)) {
    return 'scientificTerm';
  }

  // Primary informational anchor words (gold capsule)
  if (TR_KEY_INFO.has(stem)) {
    return 'keyInfo';
  }

  return 'normal';
}

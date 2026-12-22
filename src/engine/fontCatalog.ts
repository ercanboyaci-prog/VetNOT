import type { TextStyleSettings, VideoFontPreset, VideoTextCase } from './types';

export interface TurkishFontOption {
  id: VideoFontPreset;
  name: string;
  badge: string;
  description: string;
  cssFamily: string;
  stack: string;
  weights: readonly number[];
}

export interface FontWeightOption {
  weight: number;
  label: string;
  shortLabel: string;
}

/**
 * Curated Turkish-verified (latin-ext: ç, ğ, ı, İ, ö, ş, ü) font catalog.
 * Every stack pairs a Studio Google Font with Turkish-capable local/OS fallbacks.
 */
export const TURKISH_FONT_CATALOG: readonly TurkishFontOption[] = [
  {
    id: 'rounded',
    name: 'Nunito',
    badge: 'Varsayılan',
    description: 'Yumuşak yuvarlak',
    cssFamily: 'Nunito',
    stack: "'Nunito', ui-rounded, \"Trebuchet MS\", \"Noto Sans\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'sans',
    name: 'Noto Sans',
    badge: 'Net Türkçe',
    description: 'Evrensel okunaklı',
    cssFamily: 'Noto Sans',
    stack: "'Noto Sans', \"Segoe UI\", \"DejaVu Sans\", Arial, sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'poppins',
    name: 'Poppins',
    badge: 'Shorts',
    description: 'Geometrik modern',
    cssFamily: 'Poppins',
    stack: "'Poppins', \"Noto Sans\", \"Segoe UI\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    badge: 'Vurgulu',
    description: 'Güçlü başlık',
    cssFamily: 'Montserrat',
    stack: "'Montserrat', \"Noto Sans\", \"Segoe UI\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'rubik',
    name: 'Rubik',
    badge: 'Kare-Yuvarlak',
    description: 'Samimi & dinamik',
    cssFamily: 'Rubik',
    stack: "'Rubik', \"Noto Sans\", \"Segoe UI\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'inter',
    name: 'Inter',
    badge: 'Bilimsel',
    description: 'Temiz & dengeli',
    cssFamily: 'Inter',
    stack: "'Inter', \"Noto Sans\", \"Segoe UI\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'condensed',
    name: 'Barlow Condensed',
    badge: 'Sıkı Başlık',
    description: 'Dar & dikkat çekici',
    cssFamily: 'Barlow Condensed',
    stack: "'Barlow Condensed', \"Liberation Sans Narrow\", \"Noto Sans\", sans-serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
  {
    id: 'serif',
    name: 'Noto Serif',
    badge: 'Editoryal',
    description: 'Klasik tırnaklı',
    cssFamily: 'Noto Serif',
    stack: "'Noto Serif', Georgia, Cambria, \"DejaVu Serif\", serif",
    weights: [400, 500, 600, 700, 800, 900],
  },
] as const;

export const FONT_STACKS: Record<VideoFontPreset, string> = TURKISH_FONT_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item.stack;
    return acc;
  },
  {} as Record<VideoFontPreset, string>
);

export const FONT_WEIGHT_OPTIONS: readonly FontWeightOption[] = [
  { weight: 400, label: 'Normal', shortLabel: '400' },
  { weight: 500, label: 'Orta', shortLabel: '500' },
  { weight: 600, label: 'Yarı Kalın', shortLabel: '600' },
  { weight: 700, label: 'Kalın', shortLabel: '700' },
  { weight: 800, label: 'Çok Kalın', shortLabel: '800' },
  { weight: 900, label: 'Ekstra Kalın', shortLabel: '900' },
] as const;

export function getFontOption(preset?: VideoFontPreset): TurkishFontOption {
  return TURKISH_FONT_CATALOG.find((item) => item.id === preset) ?? TURKISH_FONT_CATALOG[0];
}

export function resolveFontStack(preset?: VideoFontPreset): string {
  if (preset && preset in FONT_STACKS) {
    return FONT_STACKS[preset];
  }
  return FONT_STACKS.rounded;
}

export function normalizeFontWeight(weight?: number): number {
  const raw = typeof weight === 'number' && Number.isFinite(weight) ? weight : 900;
  return Math.max(400, Math.min(900, Math.round(raw / 100) * 100));
}

export function getFontWeightLabel(weight?: number): string {
  const w = normalizeFontWeight(weight);
  const found = FONT_WEIGHT_OPTIONS.find((opt) => opt.weight === w);
  return found ? `${found.weight} · ${found.label}` : `${w}`;
}

/**
 * Scales scene typography weights relative to the user's selected `fontWeight` (default 900).
 * At default 900, all base weights (900/800/700/600) remain unchanged for 100% backward compatibility.
 * When lowered (e.g. 700 or 500), scene headlines, labels, and callouts smoothly lighten in lockstep.
 */
export function resolveScaledFontWeight(
  baseWeight: number,
  style?: Pick<TextStyleSettings, 'fontWeight'>
): number {
  const targetMax = normalizeFontWeight(style?.fontWeight);
  const shifted = baseWeight + (targetMax - 900);
  return Math.max(400, Math.min(900, Math.round(shifted / 100) * 100));
}

export function formatCanvasFont(
  style: Pick<TextStyleSettings, 'fontPreset' | 'fontWeight' | 'textScale'> | undefined,
  baseWeight: number,
  px: number,
  scaleAware = true
): string {
  const fam = resolveFontStack(style?.fontPreset);
  const weight = resolveScaledFontWeight(baseWeight, style);
  const scale = scaleAware ? style?.textScale ?? 1 : 1;
  return `${weight} ${Math.round(px * scale)}px ${fam}`;
}

const LOWER_TR_CONNECTORS = new Set([
  've',
  'veya',
  'ile',
  'mı?',
  'mi?',
  'mu?',
  'mü?',
  'mı',
  'mi',
  'mu',
  'mü',
  'için',
  'ya',
  'da',
  'de',
]);

export function applyTurkishTextCase(text: string, textCase?: VideoTextCase): string {
  if (!text || !textCase || textCase === 'natural') return text;
  if (textCase === 'upper') return text.toLocaleUpperCase('tr-TR');
  if (textCase === 'lower') return text.toLocaleLowerCase('tr-TR');
  // 'title'
  return text
    .toLocaleLowerCase('tr-TR')
    .split(/(\s+|·|\/|–|-)/)
    .map((part, idx) => {
      if (!part || /^(\s+|·|\/|–|-)$/.test(part)) return part;
      if (idx > 0 && LOWER_TR_CONNECTORS.has(part)) return part;
      const chars = Array.from(part);
      chars[0] = chars[0].toLocaleUpperCase('tr-TR');
      return chars.join('');
    })
    .join('');
}

export const SUBTITLE_ACCENT_SWATCHES = [
  { hex: '#FBBF24', label: 'Altın Sarı' },
  { hex: '#A7F3D0', label: 'Vet Not Mint' },
  { hex: '#38BDF8', label: 'Gökyüzü Mavi' },
  { hex: '#FB7185', label: 'Mercan Pembe' },
  { hex: '#FFFFFF', label: 'Saf Beyaz' },
] as const;


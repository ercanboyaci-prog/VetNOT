/**
 * Official Vet Not Brand Palette & Visual Identity Tokens
 * Used across all vertical Shorts (9:16) and horizontal videos (16:9).
 */
export const VET_NOT_PALETTE = {
  // Core 8 brand swatches
  ink: '#0B2F3A', // Ana Metin & Çizgiler
  teal: '#0F766E', // Ana Renk (Objeler, Kıyafet)
  mint: '#A7F3D0', // Vurgu Alanları
  cream: '#FFF8E6', // Arka Plan
  gold: '#FBBF24', // Önemli Bilgi Vurgusu
  red: '#EF4444', // Uyarı (Tehlike)
  sky: '#93C5FD', // İkincil Alan (Kum Kabı, Detay)
  slateMuted: '#64748B', // Gölge ve Denge

  // Derived illustration & surface tokens harmonized with the core palette
  navy: '#0B2F3A',
  tealBright: '#159A8C',
  rugTeal: '#67B7B0',
  mintSoft: 'rgba(167, 243, 208, 0.45)',
  creamWarm: '#F6DEC0', // Warm wooden floor base
  woodLine: '#E8C8A0', // Subtle floor plank lines
  skyLight: '#CBE6FE', // Window sky fill
  leafLight: '#52B788',
  leafDark: '#2D8A61',
  green: '#22C55E', // Safe / checkmark accent
  amberCat: '#F59E0B',
  amberDeep: '#B45309',
  lime: '#A7F3D0',
  white: '#FFFFFF',
  skin: '#FCD5B5',
  hair: '#2D221D',
  bladderFill: '#FDBA9B',
  bladderRim: '#9A3412',
} as const;

export interface BrandSwatch {
  hex: string;
  role: string;
}

export const VET_NOT_SWATCHES: BrandSwatch[] = [
  { hex: '#0B2F3A', role: 'Ana Metin & Çizgiler' },
  { hex: '#0F766E', role: 'Ana Renk (Objeler, Kıyafet)' },
  { hex: '#A7F3D0', role: 'Vurgu Alanları' },
  { hex: '#FFF8E6', role: 'Arka Plan' },
  { hex: '#FBBF24', role: 'Önemli Bilgi Vurgusu' },
  { hex: '#EF4444', role: 'Uyarı (Tehlike)' },
  { hex: '#93C5FD', role: 'İkincil Alan (Kum Kabı, Detay)' },
  { hex: '#64748B', role: 'Gölge ve Denge' },
];

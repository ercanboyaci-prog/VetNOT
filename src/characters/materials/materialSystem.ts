import type { CharacterQuality } from '../registry/characterRegistry';

/**
 * Vet Not v3.6.1 — Character Material & Cinematic 2.5D Lighting System
 *
 * Distinct shading responses across 9 materials so fur, skin, hair, fabric,
 * rubber, metal, leather, plastic, and eye never look identical.
 *
 * Default key light comes from top-left (-0.65, -0.76).
 * Preserves brand outline color (#0B2F3A) and never breaks character color identity.
 */

export type CharacterMaterial =
  | 'fur'
  | 'skin'
  | 'hair'
  | 'fabric'
  | 'rubber'
  | 'metal'
  | 'leather'
  | 'plastic'
  | 'eye';

export interface MaterialSpec {
  type: CharacterMaterial;
  baseColor: string;
  shadowColor: string;
  highlightColor: string;
  specularIntensity: number; // 0..1
  rimIntensity: number; // 0..1
  outlineColor: string;
  ambientShading: number; // 0..1
  textureDetail: 'none' | 'softTuft' | 'strandSheen' | 'weave' | 'gloss';
}

export interface CinematicLightingConfig {
  /** Normalized top-left key light vector. */
  keyDirX: number;
  keyDirY: number;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  ambientShadowColor: string;
  environmentTint?: string;
}

export const DEFAULT_CHARACTER_LIGHTING: CinematicLightingConfig = {
  keyDirX: -0.65,
  keyDirY: -0.76,
  keyColor: '#FFFDF5',
  keyIntensity: 0.28,
  fillColor: '#CBE6FE',
  fillIntensity: 0.14,
  rimColor: '#FFF8E6',
  rimIntensity: 0.34,
  ambientShadowColor: 'rgba(11, 47, 58, 0.18)',
};

export const MATERIAL_PRESETS: Record<
  CharacterMaterial,
  Pick<MaterialSpec, 'specularIntensity' | 'rimIntensity' | 'ambientShading' | 'textureDetail'>
> = {
  fur: { specularIntensity: 0.18, rimIntensity: 0.42, ambientShading: 0.24, textureDetail: 'softTuft' },
  skin: { specularIntensity: 0.22, rimIntensity: 0.28, ambientShading: 0.18, textureDetail: 'none' },
  hair: { specularIntensity: 0.56, rimIntensity: 0.38, ambientShading: 0.30, textureDetail: 'strandSheen' },
  fabric: { specularIntensity: 0.08, rimIntensity: 0.18, ambientShading: 0.26, textureDetail: 'weave' },
  rubber: { specularIntensity: 0.32, rimIntensity: 0.22, ambientShading: 0.22, textureDetail: 'none' },
  metal: { specularIntensity: 0.92, rimIntensity: 0.65, ambientShading: 0.34, textureDetail: 'gloss' },
  leather: { specularIntensity: 0.46, rimIntensity: 0.30, ambientShading: 0.28, textureDetail: 'gloss' },
  plastic: { specularIntensity: 0.68, rimIntensity: 0.35, ambientShading: 0.20, textureDetail: 'gloss' },
  eye: { specularIntensity: 1.0, rimIntensity: 0.20, ambientShading: 0.32, textureDetail: 'gloss' },
};

/**
 * Builds a quality-aware 2.5D volumetric radial or linear fill matching the material preset.
 * - `preview`: solid baseColor (fastest live scrubbing)
 * - `standard`: 2-stop directional gradient
 * - `cinematic`: 3-stop volumetric radial gradient with key highlight + midtone + bounce shadow
 */
export function createMaterialFill(
  ctx: CanvasRenderingContext2D,
  quality: CharacterQuality,
  material: CharacterMaterial,
  x: number,
  y: number,
  radius: number,
  baseColor: string,
  shadowColor: string,
  highlightColor?: string,
  lighting: CinematicLightingConfig = DEFAULT_CHARACTER_LIGHTING
): string | CanvasGradient {
  if (quality === 'preview' || radius <= 2) {
    return baseColor;
  }

  const lx = x + lighting.keyDirX * radius * 0.48;
  const ly = y + lighting.keyDirY * radius * 0.48;

  if (quality === 'standard') {
    const g = ctx.createLinearGradient(
      x + lighting.keyDirX * radius,
      y + lighting.keyDirY * radius,
      x - lighting.keyDirX * radius,
      y - lighting.keyDirY * radius
    );
    g.addColorStop(0, highlightColor ?? baseColor);
    g.addColorStop(0.55, baseColor);
    g.addColorStop(1, shadowColor);
    return g;
  }

  // Cinematic 3-stop radial volumetric shading tuned per material
  const preset = MATERIAL_PRESETS[material];
  const g = ctx.createRadialGradient(lx, ly, radius * 0.06, x, y, radius * 1.18);
  g.addColorStop(0, highlightColor ?? baseColor);
  g.addColorStop(preset.specularIntensity > 0.5 ? 0.38 : 0.52, baseColor);
  g.addColorStop(1, shadowColor);
  return g;
}

/**
 * Applies a soft directional rim-light arc along the top-left edge of an already-defined clipped silhouette.
 */
export function drawRimHighlightArc(
  ctx: CanvasRenderingContext2D,
  quality: CharacterQuality,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  alpha = 0.36,
  color = '#FFFDF5'
): void {
  if (quality === 'preview') return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = quality === 'cinematic' ? alpha : alpha * 0.6;
  ctx.lineWidth = Math.max(2, Math.min(5.5, rx * 0.11));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.88, ry * 0.88, 0, Math.PI * 1.05, Math.PI * 1.58);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws dual-layered contact + soft cast ground shadow anchored under feet/paws.
 */
export function drawCharacterGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  rx: number,
  ry: number,
  quality: CharacterQuality
): void {
  ctx.save();
  if (quality === 'cinematic') {
    // Soft directional cast shadow slightly to the right (opposite top-left key light)
    ctx.fillStyle = 'rgba(11, 47, 58, 0.08)';
    ctx.beginPath();
    ctx.ellipse(x + rx * 0.18, groundY + 3, rx * 1.16, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Core contact shadow directly under paws/shoes
  ctx.fillStyle = quality === 'preview' ? 'rgba(11, 47, 58, 0.14)' : 'rgba(11, 47, 58, 0.19)';
  ctx.beginPath();
  ctx.ellipse(x, groundY + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp metallic sheen (gold medallions, belt buckles, stethoscope chestpiece).
 */
export function drawMetallicHighlight(
  ctx: CanvasRenderingContext2D,
  quality: CharacterQuality,
  cx: number,
  cy: number,
  r: number
): void {
  if (quality === 'preview') return;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.28, cy - r * 0.28, r * 0.34, r * 0.18, -0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Applies consistent Vet Not ink stroke calibrated to entityScale & stroke tier.
 */
export function setCharacterStroke(
  ctx: CanvasRenderingContext2D,
  tier: 'outer' | 'inner' | 'fine',
  entityScale = 1,
  color = '#0B2F3A'
): void {
  const base = tier === 'outer' ? 3.8 : tier === 'inner' ? 2.4 : 1.7;
  const comp = 1 / Math.pow(Math.max(0.5, entityScale), 0.22);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, Math.min(5.2, base * comp));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

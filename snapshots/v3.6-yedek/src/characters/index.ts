export * from './animations/actingEngine';
export * from './expressions/expressionSystem';
export * from './geometry/animalAnatomyGeometry';
export * from './geometry/characterGeometryEngine';
export * from './geometry/characterProportionValidator';
export {
  drawOrganicHumanHead,
  drawOrganicHumanPortraitV362,
  drawOrganicHumanV362,
  getHumanProportions,
  type HumanDrawV362Params,
  type HumanProportions,
} from './geometry/humanAnatomyGeometry';
export * from './geometry/organicLimbRenderer';
export * from './interactions/characterAnchors';
export * from './materials/materialSystem';
export * from './registry/characterRegistry';
export * from './renderers/catRenderer';
export * from './renderers/dogRenderer';
export * from './renderers/eyeRenderer';
export * from './renderers/hairAndFurRenderer';
export * from './renderers/humanRenderers';
export * from './spriteRig';

import { drawOrganicCatV362, drawOrganicDogV362 } from './geometry/animalAnatomyGeometry';
import { drawOrganicHumanV362 } from './geometry/humanAnatomyGeometry';
import type { HumanHandPose } from './geometry/organicLimbRenderer';
import type { AnimalWorldAnchors, HumanWorldAnchors } from './interactions/characterAnchors';
import type {
  CharacterQuality,
  CharacterView,
  DogAppearanceMode,
  VetNotCharacterId,
} from './registry/characterRegistry';

export interface UnifiedCharacterDrawParams {
  id: VetNotCharacterId;
  x: number;
  groundY: number;
  scale?: number;
  view?: CharacterView;
  animation?: string;
  expression?: string;
  t?: number;
  quality?: CharacterQuality;
  dogMode?: DogAppearanceMode;
  lookX?: number;
  lookY?: number;
  rightHandWorldTarget?: { x: number; y: number };
  leftHandWorldTarget?: { x: number; y: number };
  handPoseRight?: HumanHandPose;
  handPoseLeft?: HumanHandPose;
}

/**
 * Single unified entry point to draw any of the 5 permanent Vet Not V3.6.2
 * organic-anatomy characters (Canvas 2D stylized 2.5D vector + gradient rendering).
 */
export function drawVetNotCharacter(
  ctx: CanvasRenderingContext2D,
  params: UnifiedCharacterDrawParams
): AnimalWorldAnchors | HumanWorldAnchors {
  switch (params.id) {
    case 'VETNOT_CAT_01':
      return drawOrganicCatV362(ctx, params);
    case 'VETNOT_DOG_01':
      return drawOrganicDogV362(ctx, { ...params, mode: params.dogMode ?? 'naturalQuadruped' });
    case 'VETNOT_VET_FEMALE_01':
    case 'VETNOT_OWNER_FEMALE_01':
    case 'VETNOT_OWNER_MALE_01':
      return drawOrganicHumanV362(ctx, { ...params, id: params.id });
  }
}

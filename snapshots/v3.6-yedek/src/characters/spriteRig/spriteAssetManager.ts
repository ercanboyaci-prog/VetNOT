/**
 * Vet Not V3.6.3 — Character Asset Manager, Sprite Atlas Manager & Texture Cache
 *
 * Works cleanly in BOTH:
 * - Browser runtime (`fetch` + `HTMLImageElement`)
 * - Headless Node.js MP4 renderer (`registerLoadedAtlas` with `@napi-rs/canvas` Image)
 *
 * Enforces single-load texture caching and tracks exact estimated GPU/RAM texture bytes.
 */

import type { AtlasImageSource } from './meshDeformationEngine';
import type { CharacterIdV363, CharacterRigSpec } from './types';

export interface LoadedCharacterBundle {
  characterId: CharacterIdV363;
  rig: CharacterRigSpec;
  atlas: AtlasImageSource;
  estimatedRamBytes: number;
  loadedAtMs: number;
}

class SpriteAtlasCacheManager {
  private bundles = new Map<CharacterIdV363, LoadedCharacterBundle>();
  private inflight = new Map<CharacterIdV363, Promise<LoadedCharacterBundle>>();

  /**
   * Register an already-loaded rig + atlas (used by Node.js headless MP4 script).
   */
  registerBundle(
    characterId: CharacterIdV363,
    rig: CharacterRigSpec,
    atlas: AtlasImageSource
  ): LoadedCharacterBundle {
    const estimatedRamBytes = atlas.width * atlas.height * 4;
    const bundle: LoadedCharacterBundle = {
      characterId,
      rig,
      atlas,
      estimatedRamBytes,
      loadedAtMs: Date.now(),
    };
    this.bundles.set(characterId, bundle);
    return bundle;
  }

  getBundle(characterId: CharacterIdV363): LoadedCharacterBundle | undefined {
    return this.bundles.get(characterId);
  }

  hasBundle(characterId: CharacterIdV363): boolean {
    return this.bundles.has(characterId);
  }

  /**
   * Browser async loader for `/v363-cat-rig.json` & `/v363-owner-rig.json`.
   */
  async loadBrowserBundle(characterId: CharacterIdV363): Promise<LoadedCharacterBundle> {
    const cached = this.bundles.get(characterId);
    if (cached) return cached;
    const pending = this.inflight.get(characterId);
    if (pending) return pending;

    const rigUrl =
      characterId === 'VETNOT_CAT_01'
        ? '/v363-cat-rig.json'
        : characterId === 'VETNOT_OWNER_FEMALE_01'
          ? '/v363-owner-rig.json'
          : null;
    if (!rigUrl) {
      throw new Error(`V3.6.3 prototype atlas not yet built for ${characterId} (deferred per §13/§16).`);
    }

    const promise = (async () => {
      const resp = await fetch(rigUrl);
      if (!resp.ok) throw new Error(`Failed to fetch rig JSON: ${rigUrl} (${resp.status})`);
      const rig = (await resp.json()) as CharacterRigSpec;

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = (e) => reject(e);
        el.src = rig.atlasPath;
      });

      const bundle = this.registerBundle(characterId, rig, img);
      this.inflight.delete(characterId);
      return bundle;
    })();

    this.inflight.set(characterId, promise);
    return promise;
  }

  getTotalEstimatedRamBytes(): number {
    let total = 0;
    for (const b of this.bundles.values()) {
      total += b.estimatedRamBytes;
    }
    return total;
  }

  clear(): void {
    this.bundles.clear();
    this.inflight.clear();
  }
}

export const spriteAssetManager = new SpriteAtlasCacheManager();

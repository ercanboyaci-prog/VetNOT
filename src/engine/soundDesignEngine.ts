import {
  DEFAULT_SOUND_MIX,
  renderMixdownBuffer,
  scheduleBackgroundMusic,
  scheduleSceneSfx,
  type SoundMixSettings,
} from './sfxAndMusic';
import type { SceneId } from './types';

/**
 * Vet Not — Sound Design Engine v3.0
 * Enforces editorial audio discipline on top of the existing deterministic
 * Web Audio synthesis layer (`sfxAndMusic.ts`):
 * - Original ElevenLabs narration speed is NEVER altered (playbackRate === 1.0).
 * - Background music bed stays ~18 dB below speech.
 * - Foley events are restrained, local/synthesized only, and never overpower speech.
 */

export const SOUND_DESIGN_RULES = {
  preserveVoiceSpeed: true,
  voicePlaybackRate: 1.0,
  musicTargetOffsetDb: -18,
  maxSfxGainLinear: 0.24,
  externalAudioAssetsAllowed: false,
} as const;

export interface FoleyCueDescriptor {
  sceneId: SceneId;
  category: 'door' | 'paw' | 'water' | 'reaction' | 'paper' | 'chime' | 'none';
  descriptionTr: string;
  restrained: true;
}

export const BATHROOM_FOLEY_MAP: FoleyCueDescriptor[] = [
  { sceneId: 'T1_DOOR_PEEK', category: 'door', descriptionTr: 'Yumuşak kapı mandalı ve hafif pati adımı', restrained: true },
  { sceneId: 'T2_THREE_INSTINCTS', category: 'paper', descriptionTr: 'Hafif bilgi tınısı', restrained: true },
  { sceneId: 'T3_TERRITORY_HOME', category: 'paw', descriptionTr: 'Yumuşak pati izi adımları', restrained: true },
  { sceneId: 'T4_CLOSED_DOOR', category: 'paw', descriptionTr: 'Kapıya hafif pati tıkırtısı', restrained: true },
  { sceneId: 'T5_SOCIAL_BOND', category: 'reaction', descriptionTr: 'Sakin huzur akoru', restrained: true },
  { sceneId: 'T6_BATHROOM_APPEAL', category: 'paw', descriptionTr: 'Serin fayansa uzanma yumuşak pati sesi', restrained: true },
  { sceneId: 'T6B_FAUCET_WATER', category: 'water', descriptionTr: 'Akan ve damlayan musluk su sesi', restrained: true },
  { sceneId: 'T7_TRUST_SUMMARY', category: 'chime', descriptionTr: 'Sıcak onay çanı', restrained: true },
  { sceneId: 'T8_WATCH_CHANGES', category: 'reaction', descriptionTr: 'Yumuşak dikkat tınısı ve kısa miyav', restrained: true },
  { sceneId: 'T9_VET_CLOSING', category: 'chime', descriptionTr: 'Güven veren sakin kapanış akoru', restrained: true },
];

export function isMusicLevelCompliant(mix: SoundMixSettings): boolean {
  // In sfxAndMusic.ts, musicVolume 1.0 maps to 0.11 linear (~-19.1 dB below unity speech)
  return !mix.musicEnabled || mix.musicVolume <= 1.0;
}

export {
  DEFAULT_SOUND_MIX,
  renderMixdownBuffer,
  scheduleBackgroundMusic,
  scheduleSceneSfx,
  type SoundMixSettings,
};

export {
  ALL_FOLEY_CATEGORIES,
  ALL_MUSIC_ATMOSPHERES,
  DEFAULT_CHANNEL_CONFIGS,
  DEFAULT_MIX_TARGETS,
  encodeStereoWavPcm16,
  renderDeterministicAccompanimentStereo,
  type AccompanimentRenderResult,
  type AudioChannelConfig,
  type AudioChannelId,
  type AudioMixTargets,
  type RenderedStemStats,
} from './audioMixingEngine';


import { cloneProjectCues, VIDEO_PROJECTS } from '../engine/timelineData';
import type { PhraseCue, VideoProjectId } from '../engine/types';
import {
  DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
  type ExperimentalCopyData,
  type ExperimentalRuleToggles,
  type ExperimentalSettingsStore,
  type ProjectExperimentalSettings,
  type TemplateMode,
  type V37RuleId,
} from './v37ExperimentalTypes';

export const EXPERIMENTAL_STORAGE_KEY = 'vetnot_v37_experimental_settings_v1';

export function createEmptyExperimentalStore(): ExperimentalSettingsStore {
  return {
    version: 'v3.7-deneysel',
    modeByProject: {},
    experimental_settings: {},
  };
}

export function loadExperimentalStore(): ExperimentalSettingsStore {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createEmptyExperimentalStore();
  }
  try {
    const raw = window.localStorage.getItem(EXPERIMENTAL_STORAGE_KEY);
    if (!raw) return createEmptyExperimentalStore();
    const parsed = JSON.parse(raw) as Partial<ExperimentalSettingsStore>;
    return {
      version: 'v3.7-deneysel',
      modeByProject: parsed.modeByProject ?? {},
      experimental_settings: parsed.experimental_settings ?? {},
    };
  } catch {
    return createEmptyExperimentalStore();
  }
}

export function saveExperimentalStore(store: ExperimentalSettingsStore): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(EXPERIMENTAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota failures
  }
}

export function getProjectTemplateMode(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId
): TemplateMode {
  return store.modeByProject[projectId] ?? 'classic';
}

export function createExperimentalCopyFromClassic(
  projectId: VideoProjectId,
  customCues?: PhraseCue[],
  customDuration?: number
): ExperimentalCopyData {
  const spec = VIDEO_PROJECTS[projectId];
  const cues = (customCues ?? cloneProjectCues(projectId)).map((c) => ({
    ...c,
    wordTimestamps: c.wordTimestamps ? c.wordTimestamps.map((w) => ({ ...w })) : undefined,
  }));
  const firstSource = spec.sources[0]?.title ?? '';
  const hasCtaCombined = cues.some((c) => /yorum|yazın/i.test(c.text) && /yarın/i.test(c.text));

  // Sensible project-specific species/product hint (left empty if user should verify)
  const speciesHint =
    projectId === 'catLilyToxic'
      ? 'Lilium / Hemerocallis (Gerçek zambak türleri — barış/gala çiçeğinden ayrı)'
      : projectId === 'catDailyTuna'
        ? 'İnsan tüketimi konserve ton balığı (Thunnus spp.)'
        : projectId === 'catOnionGarlic'
          ? 'Allium türleri (Soğan / Sarımsak)'
          : '';

  return {
    projectId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    cues,
    duration: customDuration ?? spec.duration,
    speciesOrProductName: speciesHint,
    scientificSourceRef: firstSource,
    hookHeadlineSizePx: 112,
    hookNoTopTagOrSecondCard: true,
    cardLabelSizePx: 52,
    bundledMultiIconCardDetected: false,
    subtitleYPercent: 62,
    characterHeightPercent: 32,
    ctaCombinedInSpeech: hasCtaCombined,
    subscriberCardDurationSec: 0,
    loopToFirstFrame: spec.loopable ?? false,
  };
}

export function ensureExperimentalProjectSettings(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId,
  currentCues?: PhraseCue[],
  currentDuration?: number
): ProjectExperimentalSettings {
  const existing = store.experimental_settings[projectId];
  if (existing && existing.copy) {
    return {
      rulesEnabled: {
        ...DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
        ...(existing.rulesEnabled ?? {}),
      },
      copy: existing.copy,
    };
  }
  return {
    rulesEnabled: {
      ...DEFAULT_EXPERIMENTAL_RULE_TOGGLES,
      ...(existing?.rulesEnabled ?? {}),
    },
    copy: createExperimentalCopyFromClassic(projectId, currentCues, currentDuration),
  };
}

export function switchProjectTemplateMode(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId,
  nextMode: TemplateMode,
  currentCues?: PhraseCue[],
  currentDuration?: number
): ExperimentalSettingsStore {
  const nextSettings =
    nextMode === 'experimental'
      ? ensureExperimentalProjectSettings(store, projectId, currentCues, currentDuration)
      : store.experimental_settings[projectId];

  const nextStore: ExperimentalSettingsStore = {
    ...store,
    modeByProject: {
      ...store.modeByProject,
      [projectId]: nextMode,
    },
    experimental_settings: nextSettings
      ? {
          ...store.experimental_settings,
          [projectId]: nextSettings,
        }
      : store.experimental_settings,
  };
  return nextStore;
}

/**
 * "Eski düzene dön":
 * Deneysel modu kapatır (Klasik v3.6'ya döner), DİKKAT: Deneysel kopyayı SİLMEZ!
 */
export function revertToClassicPreserveCopy(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId
): ExperimentalSettingsStore {
  return {
    ...store,
    modeByProject: {
      ...store.modeByProject,
      [projectId]: 'classic',
    },
  };
}

/**
 * "Deneysel kopyayı sil":
 * Yalnızca seçili videonun experimental_settings kopyasını siler; Klasik veriye hiç dokunmaz.
 */
export function deleteExperimentalCopy(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId
): ExperimentalSettingsStore {
  const nextExperimental = { ...store.experimental_settings };
  delete nextExperimental[projectId];
  return {
    ...store,
    modeByProject: {
      ...store.modeByProject,
      [projectId]: 'classic',
    },
    experimental_settings: nextExperimental,
  };
}

export function toggleExperimentalRule(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId,
  ruleId: V37RuleId,
  enabled: boolean
): ExperimentalSettingsStore {
  const current = ensureExperimentalProjectSettings(store, projectId);
  return {
    ...store,
    experimental_settings: {
      ...store.experimental_settings,
      [projectId]: {
        ...current,
        rulesEnabled: {
          ...current.rulesEnabled,
          [ruleId]: enabled,
        },
      },
    },
  };
}

export function updateExperimentalCopy(
  store: ExperimentalSettingsStore,
  projectId: VideoProjectId,
  updater: (copy: ExperimentalCopyData) => ExperimentalCopyData
): ExperimentalSettingsStore {
  const current = ensureExperimentalProjectSettings(store, projectId);
  if (!current.copy) return store;
  const updated = updater(current.copy);
  return {
    ...store,
    experimental_settings: {
      ...store.experimental_settings,
      [projectId]: {
        ...current,
        copy: {
          ...updated,
          updatedAt: new Date().toISOString(),
        },
      },
    },
  };
}

export function getExportFilenameSuffix(mode: TemplateMode): '_v36' | '_v37x' {
  return mode === 'experimental' ? '_v37x' : '_v36';
}

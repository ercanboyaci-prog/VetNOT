# Vet Not Studio V3.7 — Experimental Cue Integration

## Single Store Guarantee
No second V3.7 experimental store was created. M1 reuses the existing `src/experimental/v37ExperimentalStore.ts` (`vetnot_v37_experimental_settings_v1`) and `src/experimental/v37ExperimentalTypes.ts`.

## Runtime Mode & Duration Binding (`src/App.tsx`)
- When `templateMode === 'classic'` (default for every project):
  - `activeCues = cues`
  - `activeDuration = duration`
  - `activeTimingMode = 'v36_legacy'`
- When `templateMode === 'experimental'`:
  - `activeCues = projectExpSettings.copy.cues`
  - `activeDuration = projectExpSettings.copy.duration` *(fixes pre-M1 gap where `activeCues` swapped while `duration` stayed classic)*
  - `activeTimingMode = 'v37_cue_relative'`
- `stateRef`, `drawAtTime`, `window.DURATION`, `handleExportMp4`, and `handleExportPngFrame` all consume `activeDuration` and `activeTimingMode`.

## Isolation & Revert Guarantees
- Modifying `copy.cues` / `copy.duration` via `updateExperimentalCopy()` never mutates `CAT_TURNS_BACK_PHRASE_CUES`, `CAT_FLEHMEN_PHRASE_CUES`, or `cloneProjectCues()`.
- Calling `revertToClassicPreserveCopy()` immediately returns rendering to `'v36_legacy'` while preserving the experimental copy intact.
- Verified automatically by **T14** (experimental cue copy isolation) and **T15** (original cue immutability) in `src/engine/m1TimelineSync.test.ts` and existing `src/experimental/v37Experimental.test.ts`.

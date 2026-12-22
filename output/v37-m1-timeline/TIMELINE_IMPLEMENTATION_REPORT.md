# Vet Not Studio V3.7 — M1 Timeline Implementation Report

## Summary
M1 replaces hardcoded scene start timestamps and fixed durations in the two pilot renderers (`catTurnsBackRenderer.ts`, `catFlehmenResponseRenderer.ts`) with a single canonical cue-relative timing contract inside `masterTimelineEngine.ts`, strictly gated behind opt-in `timingMode: 'v37_cue_relative'`. Classic Studio mode and all legacy callers remain on `'v36_legacy'` by default.

## Key Changes Implemented
1. **`src/engine/types.ts`**: Added `SceneTimingMode = 'v36_legacy' | 'v37_cue_relative'` and optional `timingMode` / `fps` on `RenderOptions`.
2. **`src/engine/masterTimelineEngine.ts`**: Added `validateCueTimeline`, `resolveSceneTimingContext`, `validatePhaseRange`, `evaluateNormalizedPhase`, `resolveScenePhaseProgress`, `TimelineValidationError`, and supporting TypeScript types.
3. **`src/engine/canvasRenderer.ts`**: In `renderVetNotFrame()`, resolves a single canonical `timingCtx` when `timingMode === 'v37_cue_relative'` and forwards it to `renderCatTurnsBackScene` and `renderCatFlehmenResponseScene`. Leaves `'v36_legacy'` code path untouched.
4. **`src/engine/mp4Exporter.ts`**: Added optional `timingMode?: SceneTimingMode` to `Mp4ExportConfig` and forwarded both `timingMode` and `fps` into `renderVetNotFrame()`.
5. **`src/App.tsx`**: Reused existing `templateMode` / `v37ExperimentalStore` (no duplicate store). Derived `activeDuration` from `projectExpSettings.copy.duration` in experimental mode (fixing the prior mismatch where `activeCues` switched while `duration` remained classic) and derived `activeTimingMode = isExperimentalMode ? 'v37_cue_relative' : 'v36_legacy'`. Wired both into `stateRef`, `drawAtTime`, `window.DURATION` effect, `handleExportMp4`, and `handleExportPngFrame`.
6. **`src/engine/catTurnsBackRenderer.ts`**: Migrated all 8 scenes (`CTB1_HOOK`–`CTB8_FOLLOW_SHARE`) with `CAT_TURNS_BACK_PHASE_SCHEDULES`, `CTB_WARNING_ROW_THRESHOLDS`, and pure helper `getCatTurnsBackSceneTimingState`. Retained legacy equations solely when `timingCtx === undefined`.
7. **`src/engine/catFlehmenResponseRenderer.ts`**: Migrated all 8 scenes (`CFR1_HOOK`–`CFR8_FOLLOW_SHARE`) with `CAT_FLEHMEN_PHASE_SCHEDULES`, `CFR_WARNING_ROW_THRESHOLDS`, and pure helper `getCatFlehmenSceneTimingState`. Retained legacy equations solely when `timingCtx === undefined`.
8. **`src/engine/m1TimelineSync.test.ts`**: Added automated test suite covering T01–T25 against real production code.
9. **`src/experimental/v37Experimental.test.ts` & `package.json`**: Added `masterTimelineEngine.ts` and `mp4Exporter.ts` to the V3.6 snapshot `registryFiles` allowlist (with rationale comment) and added `src/engine/m1TimelineSync.test.ts` to `npm test`. Zero dependencies modified.

## Known Non-M1 Limitations Preserved Honestly
- `standaloneBuilder.ts` remains urinary-only (`S1–S9`); full repair belongs to M9.
- `subtitle_audio_sync` provenance remains `estimated_sentence_alignment` (not provider/ASR word timestamps).
- `src/formats/fastShortFormat.test.ts` remains excluded from `package.json` `npm test` script (executed directly via `npx tsx --test`, 3/3 pass).
- No character redesign, rear-view rigs, directional turns, Flehmen facial rig, camera overhaul, new scientific diagrams, or full MP4 exports were performed in M1.

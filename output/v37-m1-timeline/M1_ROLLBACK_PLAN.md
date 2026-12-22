# VET NOT STUDIO V3.7 — M1 ROLLBACK PLAN

**Generated:** 2026-12-22  
**Baseline Reference:** `output/v37-m1-timeline/M1_BASELINE_MANIFEST.json` (and `output/v37-m0-audit/BASELINE_INVENTORY.json`)

## 1. Zero-Risk Instant Rollback (Runtime Flag)
M1 cue-relative timing is strictly **opt-in** behind `options.timingMode = 'v37_cue_relative'`.
- Default `timingMode` is `'v36_legacy'`.
- In the Studio UI, toggling a project back to **Klasik (v3.6)** immediately switches `timingMode` back to `'v36_legacy'` and restores classic `cues` and `duration`, without deleting the experimental copy.

## 2. File-Level Git / Source Rollback Procedure
If code rollback of M1 is required:
1. Revert only the files listed in `output/v37-m1-timeline/M1_CHANGED_FILES.json`:
   - `src/engine/types.ts`
   - `src/engine/masterTimelineEngine.ts`
   - `src/engine/canvasRenderer.ts`
   - `src/engine/catTurnsBackRenderer.ts`
   - `src/engine/catFlehmenResponseRenderer.ts`
   - `src/engine/mp4Exporter.ts`
   - `src/App.tsx`
   - `package.json`
2. Remove the new M1 test file:
   - `src/engine/m1TimelineSync.test.ts`
3. Verify restored SHA-256 hashes match `output/v37-m1-timeline/M1_BASELINE_MANIFEST.json` (`preChangeTargetSnapshots`).
4. Re-run `npm test && npm run lint && npm run build` to confirm baseline health.

## 3. Protected Unmodified Assets
No character renderers, audio MP3 files, reference sheets, exported videos, or M0 audit reports (`output/v37-m0-audit/*`) are modified by M1.

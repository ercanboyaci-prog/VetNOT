# VET NOT STUDIO V3.7 — M0 EXPERIMENTAL INTEGRATION AUDIT

**Generated:** 2026-12-22  
**Status:** `ADVISORY_ONLY`

## 1. Audited Modules
- `src/experimental/v37ExperimentalTypes.ts` (87 lines)
- `src/experimental/v37ExperimentalRules.ts` (428 lines)
- `src/experimental/v37ExperimentalStore.ts` (238 lines)
- `src/components/V37ExperimentalControlPanel.tsx` (220 lines)
- `src/App.tsx` (integration points: L26, L38, L130–136, L493, L548, L576, L1976)

## 2. Exact Behavior Matrix

| Question | Answer | Evidence |
| --- | --- | --- |
| Does it generate advisory warnings? | **YES** | `evaluateV37ExperimentalRules()` evaluates 8 toggles and renders `⚠ Uyarı` / `✓ Uygun` rows in `V37ExperimentalControlPanel.tsx:145-216`. |
| Does it block export (`canExport`)? | **NO** | `v37ExperimentalTypes.ts:81` defines literal type `canExport: true`; `v37ExperimentalRules.ts:421` always returns `canExport: true`. |
| Does it modify actual scene plans? | **NO** | Stores an isolated copy (`experimental_settings[projectId].copy`) in `localStorage` (`vetnot_v37_experimental_settings_v1`); never rewrites `timelineData.ts` or `v36TopicPlans.ts`. |
| Does it modify `renderVetNotFrame` behavior? | **NO** | `renderVetNotFrame()` (`canvasRenderer.ts:3115`) receives zero experimental rule parameters and ignores `templateMode`. |
| Does it modify camera behavior? | **NO** | Camera moves are hardcoded inside topic renderers (`catTurnsBackRenderer.ts`, `catFlehmenResponseRenderer.ts`). |
| Does it modify character animation? | **NO** | Character rigs do not read `v37ExperimentalStore` or rule flags. |
| Does it affect preview and export equally? | **ONLY FOR `activeCues` AND FILENAME SUFFIX** | `App.tsx:136` passes cloned `activeCues` to preview (`L163`), MP4 (`L501`), HTML (`L556`), and PNG (`L584`), and appends `_v37x` suffix (`L493, L548, L576`). Warning rules and subtitle slider (`copy.subtitleYPercent`) are NOT wired into `renderVetNotFrame`. |

## 3. Conclusion
V3.7 Experimental Mode is currently an **isolated advisory checklist and copy-cue editor**, NOT a dynamic storytelling or rendering engine. Furthermore, changing cue timings inside Experimental Copy exposes the hardcoded `localT` defect documented in `TIMELINE_SYNC_AUDIT.md`.

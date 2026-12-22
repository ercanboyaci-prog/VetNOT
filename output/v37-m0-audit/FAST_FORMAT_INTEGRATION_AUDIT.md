# VET NOT STUDIO V3.7 — M0 FAST FORMAT (`fast_25_35`) INTEGRATION AUDIT

**Generated:** 2026-12-22  
**Status:** `ADVISORY_ONLY`

## 1. End-to-End Trace of `fast_25_35`

| Pipeline Stage | Connected? | Evidence |
| --- | --- | --- |
| UI Selection (`VoiceQualityGatePanel.tsx`) | **YES** | Reads/writes `localStorage` key `vetnot_format_mode_${projectId}` (`L79-91`, `L362-384`). |
| Script Duration Estimate & CTA Audit | **YES** | Uses `FAST_25_35_FORMAT_SPEC`, `FAST_25_35_TIMELINE_SEGMENTS`, `auditScriptCta()`, `getCtaTemplatesForSpecies()` (`VoiceQualityGatePanel.tsx:146-153`, `ContentManagementPanel.tsx:137-138, 335`). |
| Voice Generation / TTS Duration Enforcement | **NO** | `fast_25_35` does not trim, pace, or validate generated MP3 duration against 25–35s outside the draft UI indicator. |
| Scene Cue Creation (`timelineData.ts`) | **NO** | Zero imports or references to `fastShortFormat` or `fast_25_35` in `src/engine/`. |
| Master Timeline (`masterTimelineEngine.ts`) | **NO** | Zero imports or references to `fast_25_35`. |
| Subtitle Synchronization (`subtitleEngine.ts`) | **NO** | Zero imports or references to `fast_25_35`. |
| Canvas Rendering (`canvasRenderer.ts` & pilot renderers) | **NO** | Pilot renderers hardcode 40–42s absolute timestamps (`catTurnsBack`: `42.11s`, `catFlehmenResponse`: `40.52s`) instead of 6 fast segments (`0–2, 2–5, 5–15, 15–25, 25–32, 32–35`). |
| MP4 Export (`mp4Exporter.ts` / CLI scripts) | **NO** | Zero references to `fast_25_35`. |
| Standalone HTML Export (`standaloneBuilder.ts`) | **NO** | Zero references to `fast_25_35`. |

## 2. Test Suite Exclusion Defect
- `src/formats/fastShortFormat.test.ts` exists on disk and **passes 3/3** when executed directly via `npx tsx --test src/formats/fastShortFormat.test.ts`.
- However, `package.json:13` defines:
  `"test": "tsx --test src/script/scriptGate.test.ts src/experimental/v37Experimental.test.ts"`
  omitting `src/formats/fastShortFormat.test.ts` from `npm test`.

## 3. Missing Connections Summary
`fast_25_35` currently exists solely as a script-planning UI template and CTA linter. Reaching real end-to-end support requires: (1) adding `formatMode` to `VideoProjectSpec`, (2) driving cue boundaries from the 6-segment fast schema, (3) refactoring scene renderers to the cue-relative timing contract, and (4) adding `fastShortFormat.test.ts` to `package.json` `"test"`.

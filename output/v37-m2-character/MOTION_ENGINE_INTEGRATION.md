# VET NOT STUDIO V3.7 — M2 Motion Engine Integration

## Default Behavior (Zero Regression)
- `_characterDirectionMode` defaults to `'v36_legacy'`.
- `_useV361Characters` remains `false`.
- When `directionOptions` is omitted in `drawAnimatedVetNotCat(...)`, execution enters the untouched inline V3.6 renderer path.

## Opt-In Routing (`characterDirectionMode: 'v37_directional'`)
- `App.tsx` derives `activeCharacterDirectionMode = isExperimentalMode ? 'v37_directional' : 'v36_legacy'` from the existing `v37ExperimentalStore`.
- Forwarded consistently to live preview, PNG export, and `mp4Exporter.ts` (`Mp4ExportConfig.characterDirectionMode`).
- `canvasRenderer.ts` sets and restores `characterDirectionMode` in `try/finally` around `renderVetNotFrame`.
- `catTurnsBackRenderer.ts` (CTB1–CTB8) and `catFlehmenResponseRenderer.ts` (CFR1–CFR8) pass explicit canonical directions into `drawAnimatedVetNotCat`, which validates via `resolveMotionEngineCatRenderPlan` and routes to `drawVetNotCatV361`.
- All 5 pre-M2 vs post-M2 legacy V3.6 frames are **100% byte-identical** (`LEGACY_RENDER_COMPARISON.json`).

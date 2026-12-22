# VET NOT STUDIO V3.7 — M0 ARCHITECTURE MAP

**Generated:** 2026-12-22  
**Milestone:** M0 (Read-Only Deep Architecture Audit)  
**Default Active Project:** `catFlehmenResponse` (`src/engine/timelineData.ts:5604`)  
**Total Registered Projects:** 28 (`VideoProjectId` union)  
**Total Modular Scene Renderers:** 27 (`src/engine/canvasRenderer.ts:1-136`)

## Status Legend (Strict Enums)
- `IMPLEMENTED_AND_CONNECTED`
- `IMPLEMENTED_BUT_PARTIALLY_USED`
- `IMPLEMENTED_BUT_NOT_CONNECTED`
- `ADVISORY_ONLY`
- `MISSING`
- `NOT_VERIFIED`

## 1. Subsystem Status Matrix

| Subsystem | Module(s) | Status | Exact Evidence |
| --- | --- | --- | --- |
| Canonical Frame Dispatcher | `src/engine/canvasRenderer.ts` (`renderVetNotFrame`, L3115) | `IMPLEMENTED_AND_CONNECTED` | Dispatches 27 modular scene renderers + legacy `SCENE_HANDLERS` (`urinary`), draws watermark, top disclaimer, kinetic subtitles, bottom callout, safe guides. |
| Camera Engine (19 shot types, anchors, parallax) | `src/engine/cameraEngine.ts` | `IMPLEMENTED_BUT_PARTIALLY_USED` | Pilot renderers call `evaluateCamera` only with `pushIn`/`medium`/`pullOut` and zoom clamped `1.00–1.03`; omit `focusX`/`focusY` and `depthScale`. Not imported by `canvasRenderer.ts`. |
| Scene Composition Zones / Safe Areas | `src/engine/sceneCompositionEngine.ts` | `IMPLEMENTED_BUT_PARTIALLY_USED` | Used by `qualityControlEngine.ts` (`SHORTS_SAFE_AREA`), bypassed by `catTurnsBackRenderer.ts` and `catFlehmenResponseRenderer.ts` which hardcode `W/H/SAFE_CX/floorY`. |
| Hook Engine & QC Hook Evaluation | `src/engine/hookEngine.ts` | `IMPLEMENTED_BUT_PARTIALLY_USED` | Not imported by `canvasRenderer.ts` or pilot renderers. **Defect:** L118 hardcodes `'Kedi kum kabında sonuçsuz ıkınır...'` for all non-`bathroom` projects. |
| Storytelling Engine | `src/engine/storytellingEngine.ts` | `IMPLEMENTED_BUT_PARTIALLY_USED` | Beat/arc utilities exist; pilot renderers hardcode static card layouts rather than consuming storytelling plans dynamically. |
| Scientific Motion Graphics (15 types) | `src/engine/scientificGraphics.ts` | `IMPLEMENTED_BUT_NOT_CONNECTED` | Not imported by `canvasRenderer.ts`, `catTurnsBackRenderer.ts`, or `catFlehmenResponseRenderer.ts`. No vomeronasal/nasopalatine duct graphic exists. |
| Master Timeline Engine (11 tracks) | `src/engine/masterTimelineEngine.ts` | `IMPLEMENTED_BUT_PARTIALLY_USED` | `BATHROOM_SEMANTIC_EVENTS` (L121) and `buildBathroomFoleyEvents()` (L385) only cover `bathroom`; `semanticEvents` is `[]` for all other 27 projects (L447-448). |
| Subtitle & Kinetic Typography Engine | `src/engine/subtitleEngine.ts` | `IMPLEMENTED_AND_CONNECTED` | Called directly by `renderVetNotFrame` (`canvasRenderer.ts:3271`). Supports `wordTimestamps` or syllable fallback. |
| Quality Control Engine (15 checks) | `src/engine/qualityControlEngine.ts` | `IMPLEMENTED_AND_CONNECTED` | Reports `estimated_sentence_alignment` honestly (`L278`). **Defect:** L157 defaults `effectiveSubY` to `1300` while `canvasRenderer.ts:3269` uses `1385` for Videos 24–29. |
| Legacy Jointed Vector Rig (v3.3) | `src/engine/motionEngine.ts` (`_useV361Characters = false`, L23) | `IMPLEMENTED_AND_CONNECTED` | Default active character renderer for ALL live preview & CLI renders including pilot videos #28 and #29. Supports horizontal `facing: 1 | -1` only (no rear/3-4 rear view). |
| Reference Vector Cat Renderer (v3.6.1) | `src/characters/renderers/catRenderer.ts` (`drawVetNotCatV361`, L689) | `IMPLEMENTED_BUT_PARTIALLY_USED` | Implements `front`, `frontThreeQuarter`, `sideLeft`, `sideRight`, `rearThreeQuarter`, `back` (`L208-212, L704-708, L839-918`). **Never invoked by default** (`_useV361Characters = false`) and `motionEngine.ts:1039-1043` never passes `back`/`rearThreeQuarter`. |
| Hybrid Sprite Rig Renderer (v3.6.3) | `src/characters/spriteRig/hybridCharacterRenderer.ts` | `IMPLEMENTED_BUT_NOT_CONNECTED` | Not used in `canvasRenderer.ts` or pilot renderers. Explicitly returns `NOT_READY` for cat `front`/`rearThreeQuarter`/`back` (L229, L312-321) and owner `rearThreeQuarter`/`back` (L610-623). |
| Independent Cat Facial Rig | `src/characters/spriteRig/catFacialRig.ts` (`drawIndependentCatHead`, L239) | `IMPLEMENTED_BUT_NOT_CONNECTED` | Supports only `threeQuarter` and `side` (`mode`). `mouthMode` lacks jaw-gape/Flehmen lip-curl. Only imported by `seamlessJointRenderer.ts:17`. |
| Skeletal / Locomotion / Pose Transition Engines | `skeletalRigEngine.ts`, `locomotionEngine.ts`, `poseTransitionEngine.ts` | `IMPLEMENTED_BUT_NOT_CONNECTED` | Not connected to pilot renderers (`catTurnsBackRenderer.ts`, `catFlehmenResponseRenderer.ts`). |
| Browser MP4 Exporter (720p / 1080p) | `src/engine/mp4Exporter.ts` | `IMPLEMENTED_AND_CONNECTED` | Calls `renderVetNotFrame` (L221). Dynamically imports `mp4-muxer@5.1.3` from external CDNs (`cdn.jsdelivr.net`, `esm.sh`, L39-40). |
| CLI Skia MP4 Exporters | `scripts/render-cat-turns-back-video.ts`, `scripts/render-cat-flehmen-response-video.ts` | `IMPLEMENTED_AND_CONNECTED` | Calls canonical `renderVetNotFrame` (L166, L250) via `@napi-rs/canvas` + FFmpeg. |
| Standalone Offline HTML Builder | `src/engine/standaloneBuilder.ts` (`buildStandaloneHtml`, L29) | `IMPLEMENTED_BUT_PARTIALLY_USED` | **Major divergence:** Does NOT call `renderVetNotFrame`. Embeds legacy JS `renderFrameTo()` (L1382) + `renderScene()` (L1196) handling **only** `S1_LITTER_STRAIN`–`S9_NO_MEDS_NO_PRESSURE` (`urinary`). Pilot IDs (`CTB*`, `CFR*`, `T1*`) are missing. |
| V3.7 Experimental Rules Engine | `src/experimental/v37ExperimentalRules.ts`, `v37ExperimentalStore.ts`, `v37ExperimentalTypes.ts` | `ADVISORY_ONLY` | Literal type `canExport: true` (`v37ExperimentalTypes.ts:81`). Generates non-blocking warnings in `V37ExperimentalControlPanel.tsx` and `_v37x` filename suffix. Does not modify camera, character animation, or renderer behavior. |
| Fast Shorts Format (`fast_25_35`) | `src/formats/fastShortFormat.ts` | `ADVISORY_ONLY` | Wired only to `VoiceQualityGatePanel.tsx` and `ContentManagementPanel.tsx` for script pacing/CTA auditing & localStorage preference. Not connected to `timelineData.ts`, `canvasRenderer.ts`, `mp4Exporter.ts`, or `standaloneBuilder.ts`. |
| Pilot Directional Cat Turn (front→rear) | `catTurnsBackRenderer.ts` (`CTB1_HOOK`–`CTB8_FOLLOW_SHARE`) | `MISSING` | Uses `drawAnimatedVetNotCat(..., -1, sitPose)` (horizontal mirror), no body rotation, no rear view, no over-the-shoulder look. |
| Pilot Sniff-to-Flehmen Facial Sequence | `catFlehmenResponseRenderer.ts` (`CFR1_HOOK`–`CFR8_FOLLOW_SHARE`) | `MISSING` | Uses static sitting pose (`expression: 'surprise'`) + floating `drawFlehmenFaceBadge` (`L278, L526`). No sniff → head raise → jaw open → upper lip curl → neutral return animation on main cat rig. |
| Cue-Relative Scene Timing Contract | Pilot renderers (`catTurnsBackRenderer.ts`, `catFlehmenResponseRenderer.ts`) | `MISSING` | Both ignore `progress` in scenes 2–8 and hardcode `localT = t - <absStart>`, `sceneP = clamp(localT / <fixedDur>)`. |
| True Provider/ASR Word-Level Alignment | `qualityControlEngine.ts:278` | `NOT_VERIFIED` | No ElevenLabs alignment JSON or forced-alignment pipeline verified; `subtitle_audio_sync` reports `estimated_sentence_alignment`. |

## 2. Actual Execution Data Flow

```text
[src/App.tsx]
  ├─ Live Preview ──────────> drawAtTime() ─────────────> renderVetNotFrame() [CANONICAL]
  ├─ PNG Frame Export ──────> handleExportPngFrame() ───> renderVetNotFrame() [CANONICAL]
  ├─ 720p / 1080p MP4 ──────> exportVetNotMp4() ────────> renderVetNotFrame() [CANONICAL, CDN mp4-muxer]
  ├─ CLI Skia MP4 ──────────> scripts/render-*.ts ──────> renderVetNotFrame() [CANONICAL, @napi-rs/canvas]
  └─ Standalone HTML ───────> buildStandaloneHtml() ────> embedded renderFrameTo() [DIVERGENT / LEGACY S1–S9 ONLY]

renderVetNotFrame() [src/engine/canvasRenderer.ts:3115]
  ├─ setV361RenderTime(t) [motionEngine.ts:34] (_useV361Characters defaults to FALSE)
  ├─ isCatTurnsBackScene() -> renderCatTurnsBackScene()
  │    ├─ evaluateCamera(fromZoom:1.0..1.03, no focusX/Y) [cameraEngine.ts]
  │    ├─ applyCameraTransform(ctx, cam) [default depthScale=1.0 flattens all layers]
  │    ├─ Hardcoded drawInkCard() / drawHomeBackdrop() / floorY=1145
  │    └─ drawAnimatedVetNotCat() -> legacy v3.3 inline cat (facing -1 mirror only)
  ├─ isCatFlehmenResponseScene() -> renderCatFlehmenResponseScene()
  │    ├─ Same flattened 1.00–1.03 camera & duplicated helpers
  │    ├─ Auxiliary drawFlehmenFaceBadge(255, 912) & drawPalateOrganDiagram() inside card
  │    └─ drawAnimatedVetNotCat() -> legacy v3.3 inline cat (expression: 'surprise')
  ├─ drawVetNotWatermark() + drawTopDisclaimerBadge()
  └─ renderKineticSubtitles() [subtitleY=1385 override for Videos 24–29]

Disconnected / Advisory Modules:
  - src/experimental/v37Experimental*  -> UI warnings + cloned cues in localStorage + "_v37x" filename suffix
  - src/formats/fastShortFormat.ts     -> Script/CTA UI panel helper only (localStorage)
  - src/engine/scientificGraphics.ts   -> Not imported by canvasRenderer or pilot renderers
  - src/characters/spriteRig/*         -> Not imported by canvasRenderer or pilot renderers
```

# VET NOT STUDIO V3.7 — PHASED IMPLEMENTATION PLAN (PROPOSED — DO NOT EXECUTE IN M0)

**Status:** Proposal awaiting user approval after M0 audit. Zero M1+ code has been written.

## Recommended Order

### M1 — Foundation Fixes & Cue-Relative Timing Contract (Zero Visual Redesign)
1. **Fix `hookEngine.ts:118`** so `first_frame_event` reads actual project metadata instead of hardcoding the `urinary` litter-box message.
2. **Fix `qualityControlEngine.ts:157`** so `effectiveSubY` matches `canvasRenderer.ts:3269` (`1385` for Videos 24–29).
3. **Include `src/formats/fastShortFormat.test.ts`** in `package.json` `"test"` script.
4. **Extract shared topic-renderer primitives** (`drawInkCard`, `fittedText`, `backOut`, `drawHomeBackdrop`, `drawClinicBackdrop`, `drawRedCrossMark`, `drawAlertTriangle`) from duplicated files into one shared module, referencing `sceneCompositionEngine.ts` zones instead of hardcoded magic numbers.
5. **Adopt `CueRelativeFrameContext`** in `canvasRenderer.ts` and refactor `catTurnsBackRenderer.ts` & `catFlehmenResponseRenderer.ts` to eliminate hardcoded `localT = t - <absStart>` offsets.

### M2 — Character Rig View & Flehmen Facial Upgrades (Reuse Existing `catRenderer.ts`)
1. **Activate / wire `drawVetNotCatV361` cleanly for pilots** (or add explicit opt-in per-scene `view` parameter in `drawAnimatedVetNotCat`) so `motionEngine.ts:1039-1043` can pass `'front'`, `'frontThreeQuarter'`, `'sideLeft'`, `'sideRight'`, `'rearThreeQuarter'`, and `'back'`.
2. **Implement directional turn transition** (`frontThreeQuarter -> side -> rearThreeQuarter -> back`) + **over-the-shoulder head glance** (`lookBack`) for `catTurnsBack` (`CTB1_HOOK`).
3. **Extend `catRenderer.ts` mouth/head rig** with continuous `flehmenPhase` (`neutral -> sniffLower -> headRaise -> jawOpen + upperLipCurl -> hold -> returnNeutral`) so `catFlehmenResponse` performs the behavior on the **main character** rather than relying solely on `drawFlehmenFaceBadge`.
4. **Reconcile `characterRegistry.ts` claims** with actual runtime readiness flags.

### M3 — Dynamic Camera Framing, Layer Separation & Parallax
1. Stop flattening camera transforms in pilot renderers: call `applyCameraTransform(c, cam, depthScale)` separately for background (`0.35`), midground (`0.65`), characters/props (`1.0`), and keep top UI cards/subtitles outside camera zoom.
2. Replace `1.00–1.03` micro-zooms with purposeful `cameraEngine.ts` shots (`closeUp`, `focusZoom`, `objectDetail`, `overTheShoulder`, `followCharacter`) anchored directly to cat/prop `focusX`/`focusY` coordinates.
3. Reduce top card visual dominance so animated behavior drives the frame.

### M4 — Scientific Visualization & Citation Hygiene
1. Replace `drawPalateOrganDiagram` in `catFlehmenResponseRenderer.ts` with an anatomically accurate **incisive papilla → nasopalatine duct → paired vomeronasal organ (above hard palate)** diagram in `scientificGraphics.ts`.
2. Remove the unsupported `'1–3 sn'` hard label (`CFR5_FLEHMEN_NAME:728`) and align on-screen copy with verified veterinary sources.
3. Add verified URLs/DOIs to `timelineData.ts` pilot `sources` fields.
4. Add explicit visual distinction between brief normal Flehmen and persistent open-mouth respiratory distress.

### M5 — Pipeline Parity & End-to-End `fast_25_35` Integration
1. **Unify Standalone HTML builder** (`standaloneBuilder.ts`) or explicitly guard unsupported project IDs so it never silently exports legacy `S1–S9` urinary scenes for other projects.
2. **Bundle `mp4-muxer`** locally (remove runtime CDN fetches in `mp4Exporter.ts:39-40`).
3. **Wire `fast_25_35`** from `VoiceQualityGatePanel` into project cue/timeline templates and test full preview → MP4 → HTML flow.
4. **Wire provider/ASR word-level alignment** so `subtitle_audio_sync` can transition from `estimated_sentence_alignment` to verified word timing.

### M6 — Regression & Pilot Acceptance Renders
1. Only after M1–M5 code passes tests, render side-by-side comparison artifacts for `catTurnsBack` and `catFlehmenResponse`.

# VET NOT STUDIO V3.7 — M0 SOURCE CODE AUDIT

**Generated:** 2026-12-22  
**Scope:** All 25+ required files and discovered dependencies (read-only inspection).  
**Baseline Rule:** No existing source file was modified.

## Audited Files & Key Findings

### 1. `src/App.tsx` (2,138 lines)
- Imports `renderVetNotFrame` (L40), `exportVetNotMp4` (L50), `buildStandaloneHtml` (L60), `setUseV361Characters` (L49), and `v37Experimental*` (L26, L38).
- Live preview (`drawAtTime`, L184–201) and PNG export (`handleExportPngFrame`, L575–605) call `renderVetNotFrame`.
- Browser MP4 export (`handleExportMp4`, L482–541) passes `activeCues` and `suffix = getExportFilenameSuffix(templateMode)` (L493) to `exportVetNotMp4`.
- Standalone HTML (`handleDownloadHtml`, L543–573) calls `buildStandaloneHtml` which ignores all 27 modern renderers.
- `activeCues` (L136) swaps to `projectExpSettings.copy.cues` only when `templateMode === 'experimental'` and a copy exists.
- `setUseV361Characters` is only invoked from a manual UI toggle (L2096) — defaults to `false`.
- Hardcoded `subtitleY` overrides (`1385` for Videos 24–29 vs `1300`) duplicated at L1774–1777 and L1805–1808.

### 2. `src/engine/canvasRenderer.ts` (3,341 lines)
- Canonical dispatcher `renderVetNotFrame` (L3115–3340) routes 27 modular scene renderers + legacy `SCENE_HANDLERS` (`urinary`).
- Calls `setV361RenderTime(t)` (L3127) but does NOT enable `_useV361Characters`.
- Does **not** import `cameraEngine`, `hookEngine`, `scientificGraphics`, `sceneCompositionEngine`, `storyEngine`, or `masterTimelineEngine`.
- Overrides `subtitleY: 1385` when `activeTextStyle.subtitleY === undefined` for Videos 24–29 (L3261–3270).
- Computes `cueDur` and `progress` (L3139–3140) and passes `progress` to scene renderers, but pilot renderers discard `progress` in scenes 2–8.

### 3. `src/engine/cameraEngine.ts` (314 lines)
- Well-engineered reusable camera module supporting 19 `CameraMoveType` values, zoom clamped `[1.0, 1.48]`, `focusX`/`focusY` target anchor, and differential `depthScale` parallax in `applyCameraTransform(ctx, cam, depthScale)`.
- Underutilized solely because topic renderers restrict `fromZoom`/`toZoom` to `1.00–1.03`, omit `focusX`/`focusY`, and apply a single transform at default `depthScale = 1.0`.

### 4. `src/engine/motionEngine.ts` (2,522 lines)
- `_useV361Characters` defaults to `false` (L23).
- `drawAnimatedVetNotCat` (L1022–1073): When `_useV361Characters === true`, maps `pose.posture === 'seated'` to `'frontThreeQuarter'` and otherwise `'sideRight' | 'sideLeft'` based on `facing` (L1039–1043). **Never passes `'back'` or `'rearThreeQuarter'`** and uses `ctx.scale(-1, 1)` when `facing === -1` (L1046–1048).
- When `_useV361Characters === false` (default production mode), draws the legacy v3.3 inline tabby vector cat (L1075+) with no view switching or turn interpolation.
- `drawAnimatedVetNotHuman` (L1870–1922) likewise only selects `'frontThreeQuarter' | 'sideRight' | 'sideLeft'`, mirroring with `ctx.scale(-1, 1)` when `facing === -1` (L1887–1890).

### 5. `src/engine/catTurnsBackRenderer.ts` (732 lines)
- Implements `CTB1_HOOK`–`CTB8_FOLLOW_SHARE`.
- Every scene uses `fromZoom`/`toZoom` in `1.0–1.03`, omits `focusX`/`focusY`, applies `applyCameraTransform(c, cam)` once (flat transform), and hardcodes `floorY = 1145`.
- `CTB1_HOOK` (L307–312) calls `drawAnimatedVetNotCat(c, 405, floorY + 14, 2.02, -1, catPose)` — a horizontally mirrored front/side-ish seated cat, **not** a rear view or turn animation.
- Scenes 2–8 ignore `_progress` and compute hardcoded `localT = t - <absStart>` / `sceneP = clamp(localT / <fixedDur>)` (e.g., L340–341, L397–398, L437–438, L482–483, L535–536, L590–591, L647–648) plus internal row reveal offsets (`localT >= 3.84`, `2.46`, `5.68`, `3.3`).
- Duplicates helper functions (`clamp`, `backOut`, `fittedText`, `drawInkCard`, `drawHomeBackdrop`, `drawClinicBackdrop`, `drawRedCrossMark`, `drawAlertTriangle`) directly inside the topic renderer.

### 6. `src/engine/catFlehmenResponseRenderer.ts` (941 lines)
- Implements `CFR1_HOOK`–`CFR8_FOLLOW_SHARE`.
- Same flat `1.00–1.03` camera, hardcoded `floorY = 1145`, and verbatim duplicated helper functions (`L94–168`, `L226–261`) from `catTurnsBackRenderer.ts`.
- `CFR1_HOOK` represents Flehmen via floating circular `drawFlehmenFaceBadge(c, 255, 912 + ..., 66, t)` (L278–360, L526) while main cat stays in static `sit` pose (`expression: 'surprise'`, L514–519).
- `CFR4_SCENT_ORGAN` uses `drawPalateOrganDiagram` (L366–496) inside a top info card (`L668`) depicting an isolated oval in the oral roof without the incisive papilla/nasopalatine duct pathway to the paired vomeronasal organ in the ventral nasal cavity.
- `CFR5_FLEHMEN_NAME` prints `'1–3 sn · Normal refleks ✓'` (L728) — unsupported fixed numeric threshold vs spoken `'genellikle birkaç saniye sürüyor'`.
- Scenes 2–8 ignore `_progress` and hardcode `localT` / `sceneP` (e.g., L550–551, L593–594, L642–643, L685–686, L742–743, L798–799, L856–857) and internal beat offsets (`localT >= 2.9`, `4.25`, `6.32`, `3.5`).

### 7. `src/characters/renderers/catRenderer.ts` (960 lines)
- `drawVetNotCatV361` (L689) **does** implement vector `front`, `frontThreeQuarter`, `sideLeft`, `sideRight`, `rearThreeQuarter`, and `back` in `drawCatHead` (L198–517) and seated torso (`isBack`/`isRear34`, L839–918).
- Mouth modes (`L110–192`) lack Flehmen jaw opening angle, upper lip curl, and return-to-neutral transition. `sniffPulse` only shifts nose slightly (`- pose.sniffPulse * 1.4`).
- Underutilized due to `_useV361Characters = false` default and `motionEngine.ts` view-mapping limitation.

### 8. `src/characters/spriteRig/catFacialRig.ts` (552 lines)
- `drawIndependentCatHead` (L239) supports only `mode: 'threeQuarter' | 'side'` — NO `back` or `rearThreeQuarter`.
- `mouthMode` only has `'happyOpen' | 'smileW' | 'surprisedO' | 'worried' | 'fearOpen' | 'grimace'` (no Flehmen gape/upper-lip curl).
- Only imported by `src/characters/spriteRig/seamlessJointRenderer.ts:17`; disconnected from production renderers.

### 9. `src/characters/spriteRig/hybridCharacterRenderer.ts` (1,051 lines)
- Explicitly enforces honest `NOT_READY` fallback (`L163–191`) for unbuilt views.
- `drawHybridCatV363` (L206): `front`, `rearThreeQuarter`, and `back` return `viewStatus: 'NOT_READY'` (L229, L312–321).
- `drawHybridOwnerV363` (L588): `rearThreeQuarter` and `back` return `viewStatus: 'NOT_READY'` (L610–623).
- Disconnected from `canvasRenderer.ts` and pilot renderers.

### 10. `src/characters/spriteRig/skeletalRigEngine.ts`, `locomotionEngine.ts`, `poseTransitionEngine.ts`
- Exist as standalone v3.6.3 prototype rig/locomotion/transition modules.
- None are imported by `canvasRenderer.ts`, `catTurnsBackRenderer.ts`, or `catFlehmenResponseRenderer.ts`.

### 11. `src/characters/registry/characterRegistry.ts` (644 lines)
- Declares 5 permanent characters: `VETNOT_CAT_01`, `VETNOT_DOG_01`, `VETNOT_VET_FEMALE_01`, `VETNOT_OWNER_FEMALE_01`, `VETNOT_OWNER_MALE_01`.
- Claims `supportedViews: ALL_CHARACTER_VIEWS` (including `rearThreeQuarter`, `back`) for all 5 characters (`L346, L418, L486, L556, L628`), which **conflicts** with actual runtime support in `motionEngine.ts`, `catFacialRig.ts`, and `hybridCharacterRenderer.ts`.

### 12. `src/engine/masterTimelineEngine.ts` (662 lines)
- Defines 11-track `MasterTimeline` and `evaluateAnimationCuePhase`.
- `buildMasterTimeline` (L441–578) populates `semanticEvents` and `foleyEvents` **exclusively** for `spec.id === 'bathroom'` (L447–448); all other 27 projects receive empty arrays (`[]`).

### 13. `src/engine/timelineData.ts` (6,017 lines)
- Defines 28 `VIDEO_PROJECTS`, `DEFAULT_PROJECT_ID = 'catFlehmenResponse'` (L5604).
- Pilot `sources` entries (`L4682–4693`, `L4715–4726`) contain organization names and Turkish summaries, with **no URLs, DOIs, or publication dates** -> `SOURCE_VERIFICATION_REQUIRED`.

### 14. `src/engine/sceneCompositionEngine.ts` (89 lines)
- Reusable `COMPOSITION_ZONES`, `SHORTS_SAFE_AREA`, `MOBILE_SCALE_GUIDELINES`, `isInsideSafeArea`, `rectsOverlap`, `clampRectToSafeArea`.
- Pilot renderers bypass these constants and duplicate pixel coordinates.

### 15. `src/engine/storytellingEngine.ts` (666 lines) & `src/engine/v36TopicPlans.ts`
- Topic plans exist for earlier v3.6 videos; neither `catTurnsBack` nor `catFlehmenResponse` appears in `src/engine/v36TopicPlans.ts`.

### 16. `src/engine/hookEngine.ts` (150 lines)
- **Confirmed Bug (L118):** `first_frame_event` QC message hardcodes `'Kedi kum kabında sonuçsuz ıkınır; ıslak topak yoktur, sahip şaşırır.'` for every project where `id !== 'bathroom'`.

### 17. `src/engine/scientificGraphics.ts` (819 lines)
- Contains 15 reusable scientific graphics (`anatomicalReveal`, `organHighlight`, `neuralSignal`, `bloodFlow`, `hormoneSignal`, `soundWave`, `scentParticles`, `temperatureMap`, `magnifier`, `xrayReveal`, `scientificArrow`, `animatedTimeline`, `comparison`, `particleFlow`, `warningPulse`) plus `drawTerritoryMapOverlay`.
- Not imported by `canvasRenderer.ts` or either pilot renderer. Does **not** contain a vomeronasal organ / nasopalatine duct anatomical diagram.

### 18. `src/engine/mp4Exporter.ts` (281 lines)
- Calls canonical `renderVetNotFrame` (L221) for both 720p and 1080p browser MP4 export.
- Loads `mp4-muxer@5.1.3` from external CDNs (`cdn.jsdelivr.net`, `esm.sh`, L39–40) at runtime (fails offline / if CDN blocked).

### 19. `src/engine/standaloneBuilder.ts` (2,075 lines) & `scripts/build-standalone.ts` (95 lines)
- **Confirmed Major Divergence:** Embeds a completely separate JS `renderFrameTo()` (L1382) and `renderScene()` (L1196) handling **only** 9 legacy scene IDs: `S1_LITTER_STRAIN`–`S9_NO_MEDS_NO_PRESSURE` (`urinary`).
- Zero support for `CTB*`, `CFR*`, `T1*`, or any of the other 27 modern projects.

### 20. `src/engine/qualityControlEngine.ts` (457 lines)
- **Confirmed Mismatch (L157):** Defaults `effectiveSubY` to `1300` for `channelDataRules`, while `canvasRenderer.ts:3269` and `App.tsx:1775/1806` render Videos 24–29 at `1385`.
- Honestly flags `subtitle_audio_sync` as `estimated_sentence_alignment` (L278) when provider/ASR word timestamps are absent.

### 21. `src/engine/subtitleEngine.ts` (699 lines)
- Connected to `renderVetNotFrame` (`canvasRenderer.ts:3271`). Handles `wordTimestamps` or syllable-weighted fallback.

### 22. `src/experimental/v37Experimental*.ts` (Types 87L, Rules 428L, Store 238L)
- Literal `canExport: true` (`v37ExperimentalTypes.ts:81`); `evaluateV37ExperimentalRules` never blocks export.
- Persists cloned cues and toggles in `localStorage`; appends `_v37x` filename suffix on export.
- Never modifies camera, character rigs, scene layouts, or rendering logic.

### 23. `src/formats/fastShortFormat.ts` (326 lines) & `fastShortFormat.test.ts`
- Pure advisory UI utility imported only by `ContentManagementPanel.tsx` and `VoiceQualityGatePanel.tsx`.
- **Excluded Test:** `src/formats/fastShortFormat.test.ts` exists on disk, passes 3/3 when invoked directly, but is omitted from `package.json` `"test"` script (L13).

### 24. `package.json` (40 lines)
- `version`: `0.0.0`, `lint`: `tsc --noEmit`, `build`: `vite build`, `test`: runs only 2 of 3 discovered `*.test.ts` files.

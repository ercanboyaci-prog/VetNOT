# VET NOT STUDIO V3.7 — M0 RENDER PIPELINE AUDIT

**Generated:** 2026-12-22  
**Canonical Renderer:** `renderVetNotFrame(ctx, rawTime, targetWidth, targetHeight, options)` (`src/engine/canvasRenderer.ts:3115`)

## 1. Execution Path Comparison

| Output Mode | Entry Point | Calls `renderVetNotFrame`? | Consistency Status | Key Notes |
| --- | --- | --- | --- | --- |
| Live Preview (Browser) | `src/App.tsx:184` (`drawAtTime`) | YES (`L191`) | Canonical | Uses `LOGICAL_W=1080`, `LOGICAL_H=1920`, `activeCues`, `activeTextStyle`, `channelDataRules`, `disclaimerPosition`. |
| PNG Frame Export | `src/App.tsx:575` (`handleExportPngFrame`) | YES (`L582`) | Canonical | Renders offscreen `1080×1920` canvas at `currentTime`, appends `_v37x` suffix in experimental mode. |
| 720p Browser MP4 | `src/App.tsx:496` -> `src/engine/mp4Exporter.ts:221` | YES (`L221`) | Canonical (CDN-dependent) | Scales logical canvas to `720×1280` via `ctx.scale(targetWidth/1080, targetHeight/1920)`. Loads `mp4-muxer@5.1.3` from `cdn.jsdelivr.net` / `esm.sh` (`L39-40`). |
| 1080p Browser MP4 | `src/App.tsx:496` -> `src/engine/mp4Exporter.ts:221` | YES (`L221`) | Canonical (CDN-dependent) | Same pipeline at `1080×1920`. Same external CDN dependency. |
| 1080p CLI Skia MP4 | `scripts/render-cat-turns-back-video.ts`, `scripts/render-cat-flehmen-response-video.ts` | YES (`L166`, `L250`) | Canonical | Uses `@napi-rs/canvas` + FFmpeg. Note: `_useV361Characters` remains `false` (never enabled in these scripts). |
| Standalone Offline HTML | `src/App.tsx:553` / `scripts/build-standalone.ts:44` -> `src/engine/standaloneBuilder.ts:29` | **NO** | **DIVERGENT / BROKEN FOR 27/28 PROJECTS** | Embeds separate inline JS `renderFrameTo()` (`L1382`) + `renderScene()` (`L1196`) supporting ONLY `S1_LITTER_STRAIN`–`S9_NO_MEDS_NO_PRESSURE` (`urinary`). |

## 2. Verified Divergences & Risks

1. **Standalone HTML Renderer Drift (Critical):** `standaloneBuilder.ts:1196-1380` does not contain any scenes for `catTurnsBack` (`CTB1–CTB8`), `catFlehmenResponse` (`CFR1–CFR8`), `bathroom` (`T1–T9`), or the other 24 modular renderers. Exporting Standalone HTML for those projects produces legacy urinary visuals instead of the previewed video.
2. **External CDN Dependency in Browser MP4 Export:** `src/engine/mp4Exporter.ts:39-40` dynamically imports `mp4-muxer@5.1.3` from `https://cdn.jsdelivr.net/...` and `https://esm.sh/...`. Offline or restricted environments cannot complete browser MP4 muxing.
3. **Flattened Camera Transform:** In both pilot renderers, `applyCameraTransform(c, cam)` is called once with default `depthScale = 1.0`, so background props, characters, and info cards all move/scale together instead of separating parallax layers (`background < midground < characters < foreground < UI cards`).
4. **Top Info Cards Inside Camera Transform:** In `catTurnsBackRenderer.ts` and `catFlehmenResponseRenderer.ts`, `drawInkCard(...)` for top headlines/diagrams is rendered **inside** `applyCameraTransform(c, cam)`, whereas bottom subtitles/callouts are rendered **outside** in `canvasRenderer.ts:3217-3333`.
5. **Dual Character Rig Default Mismatch:** `motionEngine.ts:23` sets `_useV361Characters = false`. Unless the user manually flips the UI toggle in `App.tsx:2096`, live preview, PNG export, browser MP4, and CLI Skia MP4 all draw the older v3.3 inline vector cat rather than `drawVetNotCatV361`.

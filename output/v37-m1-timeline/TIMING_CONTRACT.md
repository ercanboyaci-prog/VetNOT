# Vet Not Studio V3.7 — M1 Canonical Cue-Relative Timing Contract

## 1. Timing Modes (`SceneTimingMode` in `src/engine/types.ts`)
- **`v36_legacy` (default)**: Preserves exact V3.6 cue lookup and hardcoded legacy pilot equations. All existing CLI scripts and Classic Studio mode behave identically to V3.6.
- **`v37_cue_relative` (opt-in)**: Activated by `options.timingMode = 'v37_cue_relative'` (wired automatically when `v37ExperimentalStore` template mode is `'experimental'`). All scene-relative progress, entrances, fades, row reveals, timer bars, and CTA activation thresholds follow the active cue boundaries.

## 2. Canonical Resolver (`src/engine/masterTimelineEngine.ts`)
- **`resolveSceneTimingContext(cues, rawGlobalTime, options)`** returns a deterministic `SceneTimingContext`:
  - `sceneId`: active `SceneId`
  - `sceneIndex`: active cue index (`0..cues.length - 1`)
  - `cueStart` / `cueEnd`: active cue boundaries in seconds
  - `sceneDuration`: strictly finite `cueEnd - cueStart > 0`
  - `globalTime`: clamped to `[0, timelineEnd]`
  - `localTime`: clamped to `[0, sceneDuration]`
  - `normalizedProgress`: clamped to `[0, 1]`
  - `frameIndex`: `Math.max(0, Math.floor(globalTime * fps + 1e-9))`
  - `fps`: finite positive framerate (default `30`)
  - `timingMode`: `'v36_legacy' | 'v37_cue_relative'`
  - `isFinalFrame`: explicit boolean for end-of-timeline frames

### Interval Semantics
- Scenes use half-open intervals **`[cueStart, cueEnd)`**.
- Exact `cueStart` yields `localTime = 0`, `normalizedProgress = 0`.
- Exact `cueEnd` switches deterministically to the next cue at `next.start`.
- Final frame (`globalTime >= lastCue.end - 1e-6` or last frame step) maps explicitly to the final cue with `isFinalFrame = true` and `normalizedProgress = 1` at `timelineEnd`.
- Pre-first-cue time (`globalTime < firstCue.start`) maps explicitly to cue `0`. Legal silence gaps hold the preceding cue deterministically (and emit `unexpected_gap` warning when `gap > 0.02s`).

## 3. Strict Validation & Diagnostics (`validateCueTimeline` & `TimelineValidationError`)
Invalid inputs never produce silent `NaN` or `Infinity`. `resolveSceneTimingContext` throws `TimelineValidationError` carrying structured `SceneTimingDiagnostic[]` entries across 16 explicit codes:
`empty_cues`, `invalid_fps`, `invalid_global_time`, `invalid_timeline_duration`, `missing_cue_boundary`, `non_finite_timestamp`, `negative_timestamp`, `zero_duration_scene`, `negative_duration_scene`, `duplicate_scene_id`, `out_of_order_cues`, `overlapping_cues`, `unexpected_gap`, `out_of_range_progress`, `missing_active_scene`, `invalid_phase_interval`.

## 4. Normalized Phase Schedules
- **`NormalizedPhaseRange`**: finite `{ start, end }` strictly satisfying `0 <= start < end <= 1`.
- **`ScenePhaseSchedule`**: optional ranges for `entrance`, `anticipation`, `mainAction`, `explanation`, `hold`, and `exit`.
- **`evaluateNormalizedPhase(normalizedProgress, range, phaseName)`** and **`resolveScenePhaseProgress(timingCtx, schedule, phaseName)`** evaluate `[0..1]` local phase progress with `{ active, started, completed, progress }`.

## 5. Scene-Relative vs Physical Time Separation
- **Scene-relative (`normalizedProgress` / phase progress)**: entrance pop/slide, entry fade (`0..0.04`), `CTB2` reveal switch (`0.658`), `CTB6` warning rows (`[0.027, 0.335, 0.774]`), `CFR5` timer bar (`0.236..0.794`), `CFR6` warning rows (`[0.023, 0.334, 0.489]`) and urgent hold (`0.727`), `CTB7`/`CFR7` CTA pulse activation.
- **Physical global time (`globalTime t`)**: breathing, blinking, sway, aroma wisps, vision cone oscillations, heart bobbing, and sine pulse frequencies (`Math.sin(t * freq)`).

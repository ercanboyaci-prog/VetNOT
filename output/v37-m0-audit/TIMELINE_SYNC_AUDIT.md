# VET NOT STUDIO V3.7 — M0 TIMELINE & SYNCHRONIZATION AUDIT

**Generated:** 2026-12-22  
**Milestone:** M0 (Audit Only — Cue-Relative Contract Proposed, NOT Implemented)

## 1. Hardcoded Absolute Timestamps Confirmed in Pilot Renderers

Both pilot renderers receive `(ctx, sceneId, progress, t, style)` from `renderVetNotFrame()` (`src/engine/canvasRenderer.ts:3196-3199`), where `progress` is already normalized `[0..1]` over `[activeCue.start, activeCue.end]`. However, scenes 2–8 **ignore `_progress`** and recalculate local time from hardcoded absolute seconds:

### `src/engine/catTurnsBackRenderer.ts`
| Scene | Line(s) | Hardcoded Equation | Sub-Beat Offsets |
| --- | --- | --- | --- |
| `CTB1_HOOK` | L298 | `sceneP = clamp(t / 2.83)` | `progress / 0.22` |
| `CTB2_NOT_ANGRY` | L340–343 | `localT = t - 2.83`, `sceneP = clamp(localT / 5.84)` | `revealOpposite = localT >= 3.84` |
| `CTB3_SAFE_SPACE` | L397–398 | `localT = t - 8.67`, `sceneP = clamp(localT / 4.5)` | `localT / 0.24`, `localT < 0.2` |
| `CTB4_TRUST_SIGN` | L437–438 | `localT = t - 13.17`, `sceneP = clamp(localT / 5.77)` | `localT / 0.24`, `localT < 0.2` |
| `CTB5_BLIND_SPOT` | L482–483 | `localT = t - 18.94`, `sceneP = clamp(localT / 4.11)` | `localT / 0.24`, `localT < 0.2` |
| `CTB6_VET_WARNING` | L535–536 | `localT = t - 23.05`, `sceneP = clamp(localT / 7.34)` | Rows: `>= 0.2`, `>= 2.46`, `>= 5.68` |
| `CTB7_COMMENT_CTA` | L590–591 | `localT = t - 30.39`, `sceneP = clamp(localT / 4.66)` | Pulse: `localT >= 3.3` |
| `CTB8_FOLLOW_SHARE` | L647–648 | `localT = t - 35.05`, `sceneP = clamp(localT / 7.06)` | `localT / 0.22`, `localT < 0.2` |

### `src/engine/catFlehmenResponseRenderer.ts`
| Scene | Line(s) | Hardcoded Equation | Sub-Beat Offsets |
| --- | --- | --- | --- |
| `CFR1_HOOK` | L503 | `sceneP = clamp(t / 3.52)` | `progress / 0.2` |
| `CFR2_NOT_DISGUST` | L550–551 | `localT = t - 3.52`, `sceneP = clamp(localT / 2.37)` | `localT / 0.22`, `localT < 0.2` |
| `CFR3_CURIOSITY` | L593–594 | `localT = t - 5.89`, `sceneP = clamp(localT / 2.55)` | `localT / 0.22`, `localT < 0.2` |
| `CFR4_SCENT_ORGAN` | L642–643 | `localT = t - 8.44`, `sceneP = clamp(localT / 6.67)` | `localT / 0.24`, `localT < 0.2` |
| `CFR5_FLEHMEN_NAME` | L685–686 | `localT = t - 15.11`, `sceneP = clamp(localT / 4.66)` | Bar: `(localT - 1.1) / 2.6` |
| `CFR6_VET_WARNING` | L742–743 | `localT = t - 19.77`, `sceneP = clamp(localT / 8.69)` | Rows: `>= 0.2`, `>= 2.9`, `>= 4.25`; Pulse: `>= 6.32` |
| `CFR7_COMMENT_CTA` | L798–799 | `localT = t - 28.46`, `sceneP = clamp(localT / 4.87)` | Pulse: `localT >= 3.5` |
| `CFR8_FOLLOW_SHARE` | L856–857 | `localT = t - 33.33`, `sceneP = clamp(localT / 7.19)` | `localT / 0.22`, `localT < 0.2` |

## 2. Impact When Narration Audio or Cue Duration Changes
If a user replaces the MP3 narration, trims/extends a cue in the Studio UI, switches to Experimental copy cues, or adopts the `fast_25_35` pacing format:
- `localT = t - <oldStart>` becomes **negative** (stuck on entry transition / unrevealed cards) or **already expired** (beat reveals before the word is spoken).
- `sceneP` hits `0.0` or `1.0` prematurely, breaking camera moves and row highlights silently without throwing any error.
- `masterTimelineEngine.ts:447-448` provides semantic/foley events **only** for `bathroom`; pilot projects have empty `semanticEvents` and `foleyEvents`.
- `subtitle_audio_sync` in `qualityControlEngine.ts:278` honestly reports `estimated_sentence_alignment` because no provider/ASR forced alignment exists yet.

## 3. Proposed Cue-Relative Timing Contract (For M1+ — NOT Implemented in M0)

```ts
export interface CueRelativeFrameContext {
  sceneId: SceneId;
  cueIndex: number;
  cueStartSec: number;
  cueEndSec: number;
  cueDurationSec: number;
  /** Seconds elapsed since activeCue.start (>= 0, <= cueDurationSec) */
  localT: number;
  /** Normalized progress [0..1] inside activeCue */
  progress: number;
  /** Global narration time (for continuous idle loops only, e.g. breathing/blinking) */
  globalT: number;
  /** Optional word/keyword trigger times normalized to [0..1] within the active cue */
  keywordProgress: (keyword: string, fallbackProgress: number) => number;
  /** True when timing originates from verified alignment rather than syllable estimation */
  wordTimingVerified: boolean;
}
```
Under this contract, every scene transition, camera push, character turn, Flehmen phase, and warning row highlight reads `ctx.progress`, `ctx.localT`, or `ctx.keywordProgress(...)` — never hardcoded absolute audio seconds.

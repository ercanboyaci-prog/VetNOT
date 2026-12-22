import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import {
  CAT_FLEHMEN_PHASE_SCHEDULES,
  CFR_WARNING_ROW_THRESHOLDS,
  getCatFlehmenSceneTimingState,
} from './catFlehmenResponseRenderer';
import {
  CAT_TURNS_BACK_PHASE_SCHEDULES,
  CTB_WARNING_ROW_THRESHOLDS,
  getCatTurnsBackSceneTimingState,
} from './catTurnsBackRenderer';
import { renderVetNotFrame } from './canvasRenderer';
import {
  evaluateNormalizedPhase,
  resolveScenePhaseProgress,
  resolveSceneTimingContext,
  TimelineValidationError,
  validateCueTimeline,
} from './masterTimelineEngine';
import {
  CAT_FLEHMEN_PHRASE_CUES,
  CAT_TURNS_BACK_PHRASE_CUES,
  cloneProjectCues,
  VIDEO_PROJECTS,
} from './timelineData';
import { DEFAULT_TEXT_STYLE, type CatFlehmenResponseSceneId, type CatTurnsBackSceneId, type PhraseCue } from './types';
import {
  createEmptyExperimentalStore,
  getProjectTemplateMode,
  revertToClassicPreserveCopy,
  switchProjectTemplateMode,
  updateExperimentalCopy,
} from '../experimental/v37ExperimentalStore';

function scaleCues(cues: readonly PhraseCue[], factor: number): PhraseCue[] {
  return cues.map((c) => ({
    ...c,
    start: Number((c.start * factor).toFixed(6)),
    end: Number((c.end * factor).toFixed(6)),
    wordTimestamps: c.wordTimestamps
      ? c.wordTimestamps.map((w) => ({
          ...w,
          start: Number((w.start * factor).toFixed(6)),
          end: Number((w.end * factor).toFixed(6)),
        }))
      : undefined,
  }));
}

function buildSyntheticCues(sceneIds: string[], totalDuration: number): PhraseCue[] {
  const step = totalDuration / sceneIds.length;
  return sceneIds.map((sceneId, idx) => {
    const start = Number((idx * step).toFixed(6));
    const end = idx === sceneIds.length - 1 ? totalDuration : Number(((idx + 1) * step).toFixed(6));
    return {
      index: idx,
      id: `syn_${idx}`,
      sceneId: sceneId as PhraseCue['sceneId'],
      start,
      end,
      text: `Synthetic cue ${idx + 1}`,
      keyword: `CUE ${idx + 1}`,
      location: 'livingRoom',
      cameraNote: 'static',
      sfxLabel: '',
      timingSource: 'manual',
    };
  });
}

function hasDiagnosticCode(err: unknown, code: string): boolean {
  return (
    err instanceof TimelineValidationError &&
    err.diagnostics.some((d) => d.code === code)
  );
}

const CTB_SCENE_IDS: CatTurnsBackSceneId[] = [
  'CTB1_HOOK',
  'CTB2_NOT_ANGRY',
  'CTB3_SAFE_SPACE',
  'CTB4_TRUST_SIGN',
  'CTB5_BLIND_SPOT',
  'CTB6_VET_WARNING',
  'CTB7_COMMENT_CTA',
  'CTB8_FOLLOW_SHARE',
];

const CFR_SCENE_IDS: CatFlehmenResponseSceneId[] = [
  'CFR1_HOOK',
  'CFR2_NOT_DISGUST',
  'CFR3_CURIOSITY',
  'CFR4_SCENT_ORGAN',
  'CFR5_FLEHMEN_NAME',
  'CFR6_VET_WARNING',
  'CFR7_COMMENT_CTA',
  'CFR8_FOLLOW_SHARE',
];

function renderPilotBuffer(
  cues: PhraseCue[],
  duration: number,
  t: number,
  timingMode?: 'v36_legacy' | 'v37_cue_relative',
  width = 360,
  height = 640
): Buffer {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  renderVetNotFrame(ctx, t, width, height, {
    cues,
    duration,
    showSubtitles: true,
    showSafeGuides: false,
    textStyle: DEFAULT_TEXT_STYLE,
    timingMode,
    fps: 30,
  });
  return Buffer.from(canvas.toBuffer('image/png'));
}

// T01: Valid SceneTimingContext creation
test('T01: resolveSceneTimingContext produces valid SceneTimingContext for both pilot cue sets', () => {
  for (const [label, cues] of [
    ['catTurnsBack', CAT_TURNS_BACK_PHRASE_CUES],
    ['catFlehmenResponse', CAT_FLEHMEN_PHRASE_CUES],
  ] as const) {
    const validation = validateCueTimeline(cues, { fps: 30 });
    assert.equal(validation.valid, true, `${label} cues should validate cleanly`);
    assert.equal(validation.errors.length, 0);

    const ctx = resolveSceneTimingContext(cues, cues[1].start + 0.5, { fps: 30 });
    assert.equal(ctx.sceneId, cues[1].sceneId);
    assert.equal(ctx.sceneIndex, 1);
    assert.equal(ctx.cueStart, cues[1].start);
    assert.equal(ctx.cueEnd, cues[1].end);
    assert.ok(Math.abs(ctx.sceneDuration - (cues[1].end - cues[1].start)) < 1e-9);
    assert.ok(Math.abs(ctx.localTime - 0.5) < 1e-9);
    assert.ok(ctx.normalizedProgress > 0 && ctx.normalizedProgress < 1);
    assert.equal(ctx.fps, 30);
    assert.equal(ctx.timingMode, 'v37_cue_relative');
    assert.equal(typeof ctx.frameIndex, 'number');
    assert.equal(typeof ctx.isFinalFrame, 'boolean');
  }
});

// T02: Scene start boundary
test('T02: exact cueStart produces localTime=0 and normalizedProgress=0', () => {
  const cues = CAT_TURNS_BACK_PHRASE_CUES;
  for (let i = 0; i < cues.length; i++) {
    const ctx = resolveSceneTimingContext(cues, cues[i].start, { fps: 30 });
    assert.equal(ctx.sceneIndex, i);
    assert.equal(ctx.sceneId, cues[i].sceneId);
    assert.equal(ctx.localTime, 0);
    assert.equal(ctx.normalizedProgress, 0);
  }
});

// T03: Scene midpoint progress
test('T03: exact cue midpoint yields normalizedProgress === 0.5', () => {
  const cues = CAT_FLEHMEN_PHRASE_CUES;
  for (let i = 0; i < cues.length; i++) {
    const mid = (cues[i].start + cues[i].end) / 2;
    const ctx = resolveSceneTimingContext(cues, mid, { fps: 30 });
    assert.equal(ctx.sceneIndex, i);
    assert.ok(Math.abs(ctx.normalizedProgress - 0.5) < 1e-9);
  }
});

// T04: Half-open [start, end) boundary switching
test('T04: half-open [cueStart, cueEnd) switches deterministically to next scene at boundary', () => {
  const cues = CAT_TURNS_BACK_PHRASE_CUES;
  for (let i = 0; i < cues.length - 1; i++) {
    const justBefore = cues[i].end - 1e-5;
    const ctxBefore = resolveSceneTimingContext(cues, justBefore, { fps: 30 });
    assert.equal(ctxBefore.sceneIndex, i);
    assert.equal(ctxBefore.sceneId, cues[i].sceneId);
    assert.ok(ctxBefore.normalizedProgress > 0.99 && ctxBefore.normalizedProgress < 1);

    const ctxAtBoundary = resolveSceneTimingContext(cues, cues[i + 1].start, { fps: 30 });
    assert.equal(ctxAtBoundary.sceneIndex, i + 1);
    assert.equal(ctxAtBoundary.sceneId, cues[i + 1].sceneId);
    assert.equal(ctxAtBoundary.localTime, 0);
    assert.equal(ctxAtBoundary.normalizedProgress, 0);
  }
});

// T05: Final frame handling
test('T05: final frame at timeline end resolves deterministically to last cue with isFinalFrame=true', () => {
  const cues = CAT_FLEHMEN_PHRASE_CUES;
  const last = cues[cues.length - 1];
  const ctxEnd = resolveSceneTimingContext(cues, last.end, { fps: 30, duration: last.end });
  assert.equal(ctxEnd.sceneIndex, cues.length - 1);
  assert.equal(ctxEnd.sceneId, last.sceneId);
  assert.equal(ctxEnd.isFinalFrame, true);
  assert.equal(ctxEnd.normalizedProgress, 1);

  const ctxOvershoot = resolveSceneTimingContext(cues, last.end + 5, { fps: 30, duration: last.end });
  assert.equal(ctxOvershoot.sceneIndex, cues.length - 1);
  assert.equal(ctxOvershoot.globalTime, last.end);
  assert.equal(ctxOvershoot.isFinalFrame, true);
  assert.equal(ctxOvershoot.normalizedProgress, 1);
});

// T06: Zero-duration cue rejection
test('T06: zero-duration cue is explicitly rejected with zero_duration_scene diagnostic', () => {
  const badCues = buildSyntheticCues(['CTB1_HOOK', 'CTB2_NOT_ANGRY'], 10);
  badCues[1].start = 5;
  badCues[1].end = 5;
  assert.throws(
    () => resolveSceneTimingContext(badCues, 2, { fps: 30 }),
    (err: unknown) => hasDiagnosticCode(err, 'zero_duration_scene')
  );
});

// T07: Negative-duration cue rejection
test('T07: negative-duration cue is explicitly rejected with negative_duration_scene diagnostic', () => {
  const badCues = buildSyntheticCues(['CTB1_HOOK', 'CTB2_NOT_ANGRY'], 10);
  badCues[1].start = 7;
  badCues[1].end = 5;
  assert.throws(
    () => resolveSceneTimingContext(badCues, 2, { fps: 30 }),
    (err: unknown) => hasDiagnosticCode(err, 'negative_duration_scene')
  );
});

// T08: Non-finite timestamp rejection
test('T08: NaN, Infinity, and -Infinity globalTime or cue boundaries are rejected', () => {
  for (const badGlobal of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.throws(
      () => resolveSceneTimingContext(CAT_TURNS_BACK_PHRASE_CUES, badGlobal, { fps: 30 }),
      (err: unknown) => hasDiagnosticCode(err, 'invalid_global_time')
    );
  }
  const badCues = buildSyntheticCues(['CFR1_HOOK'], 5);
  badCues[0].end = Number.NaN;
  assert.throws(
    () => resolveSceneTimingContext(badCues, 1, { fps: 30 }),
    (err: unknown) => hasDiagnosticCode(err, 'non_finite_timestamp')
  );
  badCues[0].end = Number.POSITIVE_INFINITY;
  assert.throws(
    () => resolveSceneTimingContext(badCues, 1, { fps: 30 }),
    (err: unknown) => hasDiagnosticCode(err, 'non_finite_timestamp')
  );
});

// T09: Overlapping cue diagnostics
test('T09: overlapping cues emit explicit overlapping_cues error diagnostic', () => {
  const badCues = buildSyntheticCues(['CTB1_HOOK', 'CTB2_NOT_ANGRY'], 10);
  badCues[1].start = 4.0;
  const result = validateCueTimeline(badCues, { fps: 30 });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((d) => d.code === 'overlapping_cues'));
  assert.throws(
    () => resolveSceneTimingContext(badCues, 2, { fps: 30 }),
    (err: unknown) => hasDiagnosticCode(err, 'overlapping_cues')
  );
});

// T10: Out-of-order cue diagnostics
test('T10: out-of-order cues emit explicit out_of_order_cues error diagnostic', () => {
  const badCues = buildSyntheticCues(['CFR1_HOOK', 'CFR2_NOT_DISGUST', 'CFR3_CURIOSITY'], 15);
  const swapped = [badCues[0], badCues[2], badCues[1]];
  const result = validateCueTimeline(swapped, { fps: 30 });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((d) => d.code === 'out_of_order_cues'));
});

// T11: Deterministic repeated evaluation
test('T11: repeated calls with identical inputs return deeply equal contexts', () => {
  const cues = CAT_TURNS_BACK_PHRASE_CUES;
  const sampleTimes = [0, 1.25, 5.4, 15.8, 25.2, 33.7, 42.109375];
  for (const t of sampleTimes) {
    const first = resolveSceneTimingContext(cues, t, { fps: 30 });
    const second = resolveSceneTimingContext(cues, t, { fps: 30 });
    const third = resolveSceneTimingContext(cues, t, { fps: 30 });
    assert.deepEqual(second, first);
    assert.deepEqual(third, first);
  }
});

// T12: Shortened scene duration
test('T12: shortened pilot cue timelines (0.6x) keep normalized progress and timing state aligned', () => {
  const orig = CAT_TURNS_BACK_PHRASE_CUES;
  const short = scaleCues(orig, 0.6);
  const idx = 5; // CTB6_VET_WARNING
  for (const p of [0, 0.25, 0.5, 0.75, 0.99]) {
    const ctxOrig = resolveSceneTimingContext(orig, orig[idx].start + (orig[idx].end - orig[idx].start) * p, { fps: 30 });
    const ctxShort = resolveSceneTimingContext(short, short[idx].start + (short[idx].end - short[idx].start) * p, { fps: 30 });
    assert.ok(Math.abs(ctxOrig.normalizedProgress - ctxShort.normalizedProgress) < 1e-5);
    assert.ok(ctxShort.sceneDuration < ctxOrig.sceneDuration);
    const stOrig = getCatTurnsBackSceneTimingState('CTB6_VET_WARNING', ctxOrig);
    const stShort = getCatTurnsBackSceneTimingState('CTB6_VET_WARNING', ctxShort);
    assert.deepEqual(stShort.warningRowsActive, stOrig.warningRowsActive);
    assert.equal(stShort.entryFadeActive, stOrig.entryFadeActive);
  }
});

// T13: Extended scene duration
test('T13: extended pilot cue timelines (1.5x) keep normalized progress and timing state aligned', () => {
  const orig = CAT_FLEHMEN_PHRASE_CUES;
  const ext = scaleCues(orig, 1.5);
  const idx = 4; // CFR5_FLEHMEN_NAME
  for (const p of [0, 0.25, 0.5, 0.75, 0.99]) {
    const ctxOrig = resolveSceneTimingContext(orig, orig[idx].start + (orig[idx].end - orig[idx].start) * p, { fps: 30 });
    const ctxExt = resolveSceneTimingContext(ext, ext[idx].start + (ext[idx].end - ext[idx].start) * p, { fps: 30 });
    assert.ok(Math.abs(ctxOrig.normalizedProgress - ctxExt.normalizedProgress) < 1e-5);
    assert.ok(ctxExt.sceneDuration > ctxOrig.sceneDuration);
    const stOrig = getCatFlehmenSceneTimingState('CFR5_FLEHMEN_NAME', ctxOrig);
    const stExt = getCatFlehmenSceneTimingState('CFR5_FLEHMEN_NAME', ctxExt);
    assert.ok(Math.abs(stExt.timerBarFraction - stOrig.timerBarFraction) < 1e-4);
    assert.ok(Math.abs(stExt.entranceProgress - stOrig.entranceProgress) < 1e-4);
  }
});

// T14: Experimental cue copy isolation (reusing existing v37ExperimentalStore)
test('T14: experimental cue copies in v37ExperimentalStore remain isolated from classic pilot cues', () => {
  const baselineCtb = structuredClone(CAT_TURNS_BACK_PHRASE_CUES);
  const baselineCfr = structuredClone(CAT_FLEHMEN_PHRASE_CUES);

  let store = createEmptyExperimentalStore();
  assert.equal(getProjectTemplateMode(store, 'catTurnsBack'), 'classic');
  assert.equal(getProjectTemplateMode(store, 'catFlehmenResponse'), 'classic');

  store = switchProjectTemplateMode(
    store,
    'catTurnsBack',
    'experimental',
    cloneProjectCues('catTurnsBack'),
    VIDEO_PROJECTS.catTurnsBack.duration
  );
  store = updateExperimentalCopy(store, 'catTurnsBack', (copy) => {
    const scaled = scaleCues(copy.cues, 0.75);
    return {
      ...copy,
      cues: scaled,
      duration: scaled[scaled.length - 1].end,
    };
  });

  const expDuration = store.experimental_settings.catTurnsBack?.copy?.duration ?? 0;
  assert.ok(Math.abs(expDuration - VIDEO_PROJECTS.catTurnsBack.duration * 0.75) < 1e-3);
  assert.deepEqual(CAT_TURNS_BACK_PHRASE_CUES, baselineCtb);
  assert.deepEqual(CAT_FLEHMEN_PHRASE_CUES, baselineCfr);

  // Revert keeps experimental copy intact while restoring classic mode
  store = revertToClassicPreserveCopy(store, 'catTurnsBack');
  assert.equal(getProjectTemplateMode(store, 'catTurnsBack'), 'classic');
  assert.ok(store.experimental_settings.catTurnsBack?.copy);
  assert.deepEqual(cloneProjectCues('catTurnsBack'), baselineCtb);
});

// T15: Original cue immutability
test('T15: resolveSceneTimingContext and phase evaluation never mutate input cues', () => {
  const ctbSnapshot = JSON.stringify(CAT_TURNS_BACK_PHRASE_CUES);
  const cfrSnapshot = JSON.stringify(CAT_FLEHMEN_PHRASE_CUES);

  for (const t of [0, 5, 10, 20, 30, 40]) {
    const ctx1 = resolveSceneTimingContext(CAT_TURNS_BACK_PHRASE_CUES, t, { fps: 30 });
    getCatTurnsBackSceneTimingState(ctx1.sceneId as CatTurnsBackSceneId, ctx1);
    const ctx2 = resolveSceneTimingContext(CAT_FLEHMEN_PHRASE_CUES, t, { fps: 30 });
    getCatFlehmenSceneTimingState(ctx2.sceneId as CatFlehmenResponseSceneId, ctx2);
  }

  assert.equal(JSON.stringify(CAT_TURNS_BACK_PHRASE_CUES), ctbSnapshot);
  assert.equal(JSON.stringify(CAT_FLEHMEN_PHRASE_CUES), cfrSnapshot);
});

// T16: Normalized animation phase evaluation
test('T16: evaluateNormalizedPhase & resolveScenePhaseProgress support all 6 phase names', () => {
  const schedule = {
    entrance: { start: 0.0, end: 0.1 },
    anticipation: { start: 0.1, end: 0.25 },
    mainAction: { start: 0.25, end: 0.6 },
    explanation: { start: 0.4, end: 0.8 },
    hold: { start: 0.8, end: 0.92 },
    exit: { start: 0.92, end: 1.0 },
  };
  const ctxMid = resolveSceneTimingContext(
    buildSyntheticCues(['CTB1_HOOK'], 10),
    5.0,
    { fps: 30 }
  );
  assert.equal(resolveScenePhaseProgress(ctxMid, schedule, 'entrance').completed, true);
  assert.equal(resolveScenePhaseProgress(ctxMid, schedule, 'anticipation').progress, 1);
  const main = resolveScenePhaseProgress(ctxMid, schedule, 'mainAction');
  assert.equal(main.active, true);
  assert.ok(Math.abs(main.progress - (0.5 - 0.25) / 0.35) < 1e-9);
  assert.equal(resolveScenePhaseProgress(ctxMid, schedule, 'hold').started, false);
  assert.equal(resolveScenePhaseProgress(ctxMid, schedule, 'exit').progress, 0);

  const custom = evaluateNormalizedPhase(0.5, { start: 0.2, end: 0.8 });
  assert.equal(custom.phase, 'custom');
  assert.ok(Math.abs(custom.progress - 0.5) < 1e-9);
});

// T17: Invalid phase interval rejection
test('T17: invalid phase intervals (reversed, zero-span, out-of-range, NaN) throw explicitly', () => {
  const badRanges = [
    { start: 0.6, end: 0.4 },
    { start: 0.5, end: 0.5 },
    { start: -0.1, end: 0.5 },
    { start: 0.2, end: 1.2 },
    { start: Number.NaN, end: 0.5 },
  ];
  for (const range of badRanges) {
    assert.throws(
      () => evaluateNormalizedPhase(0.5, range, 'mainAction'),
      (err: unknown) => hasDiagnosticCode(err, 'invalid_phase_interval')
    );
  }
  assert.throws(
    () => evaluateNormalizedPhase(Number.NaN, { start: 0, end: 1 }, 'entrance'),
    (err: unknown) => hasDiagnosticCode(err, 'out_of_range_progress')
  );
});

// T18: Physical animation frequency preservation
test('T18: physical globalTime cycle remains decoupled from scene duration scaling', () => {
  // Two scenes at different durations evaluated at the exact same globalTime t=12.0s
  const cuesA: PhraseCue[] = [{ index: 0, id: 'a', sceneId: 'CTB4_TRUST_SIGN', start: 10, end: 14, text: 'A', keyword: 'A', location: 'livingRoom', cameraNote: 'static', sfxLabel: '', timingSource: 'manual' }];
  const cuesB: PhraseCue[] = [{ index: 0, id: 'b', sceneId: 'CTB4_TRUST_SIGN', start: 8, end: 16, text: 'B', keyword: 'B', location: 'livingRoom', cameraNote: 'static', sfxLabel: '', timingSource: 'manual' }];
  const ctxA = resolveSceneTimingContext(cuesA, 12, { fps: 30 });
  const ctxB = resolveSceneTimingContext(cuesB, 12, { fps: 30 });

  assert.equal(ctxA.globalTime, 12);
  assert.equal(ctxB.globalTime, 12);
  assert.equal(ctxA.normalizedProgress, 0.5);
  assert.equal(ctxB.normalizedProgress, 0.5);
  assert.equal(ctxA.sceneDuration, 4);
  assert.equal(ctxB.sceneDuration, 8);
  // Same physical time drives identical sine frequency phase even though localTime differs (2s vs 4s)
  assert.equal(Math.sin(ctxA.globalTime * 6), Math.sin(ctxB.globalTime * 6));
  assert.notEqual(ctxA.localTime, ctxB.localTime);
});

// T19: catTurnsBackRenderer timing migration across all 8 scenes
test('T19: all 8 catTurnsBack scenes expose valid phase schedules and scale identically at normalized checkpoints', () => {
  const orig = CAT_TURNS_BACK_PHRASE_CUES;
  const scaled = scaleCues(orig, 1.35);
  for (let i = 0; i < CTB_SCENE_IDS.length; i++) {
    const sid = CTB_SCENE_IDS[i];
    assert.ok(CAT_TURNS_BACK_PHASE_SCHEDULES[sid], `missing schedule for ${sid}`);
    for (const p of [0, 0.25, 0.5, 0.75, 0.99]) {
      const c1 = resolveSceneTimingContext(orig, orig[i].start + (orig[i].end - orig[i].start) * p, { fps: 30 });
      const c2 = resolveSceneTimingContext(scaled, scaled[i].start + (scaled[i].end - scaled[i].start) * p, { fps: 30 });
      const s1 = getCatTurnsBackSceneTimingState(sid, c1);
      const s2 = getCatTurnsBackSceneTimingState(sid, c2);
      assert.ok(Math.abs(s1.entranceProgress - s2.entranceProgress) < 1e-4);
      assert.equal(s1.revealOpposite, s2.revealOpposite);
      assert.equal(s1.ctaPulseActive, s2.ctaPulseActive);
      assert.deepEqual(s1.warningRowsActive, s2.warningRowsActive);
    }
  }
  assert.equal(CTB_WARNING_ROW_THRESHOLDS.length, 3);
});

// T20: catFlehmenResponseRenderer timing migration across all 8 scenes
test('T20: all 8 catFlehmenResponse scenes expose valid phase schedules and scale identically at normalized checkpoints', () => {
  const orig = CAT_FLEHMEN_PHRASE_CUES;
  const scaled = scaleCues(orig, 0.72);
  for (let i = 0; i < CFR_SCENE_IDS.length; i++) {
    const sid = CFR_SCENE_IDS[i];
    assert.ok(CAT_FLEHMEN_PHASE_SCHEDULES[sid], `missing schedule for ${sid}`);
    for (const p of [0, 0.25, 0.5, 0.75, 0.99]) {
      const c1 = resolveSceneTimingContext(orig, orig[i].start + (orig[i].end - orig[i].start) * p, { fps: 30 });
      const c2 = resolveSceneTimingContext(scaled, scaled[i].start + (scaled[i].end - scaled[i].start) * p, { fps: 30 });
      const s1 = getCatFlehmenSceneTimingState(sid, c1);
      const s2 = getCatFlehmenSceneTimingState(sid, c2);
      assert.ok(Math.abs(s1.entranceProgress - s2.entranceProgress) < 1e-4);
      assert.ok(Math.abs(s1.timerBarFraction - s2.timerBarFraction) < 1e-4);
      assert.equal(s1.urgentPulseActive, s2.urgentPulseActive);
      assert.equal(s1.ctaPulseActive, s2.ctaPulseActive);
      assert.deepEqual(s1.warningRowsActive, s2.warningRowsActive);
    }
  }
  assert.equal(CFR_WARNING_ROW_THRESHOLDS.length, 3);
});

// T21: V3.6 legacy compatibility (omitted timingMode === 'v36_legacy')
test('T21: omitted timingMode and explicit v36_legacy produce byte-identical frames for both pilots', () => {
  const ctbDefault = renderPilotBuffer(
    CAT_TURNS_BACK_PHRASE_CUES,
    VIDEO_PROJECTS.catTurnsBack.duration,
    4.5,
    undefined
  );
  const ctbLegacy = renderPilotBuffer(
    CAT_TURNS_BACK_PHRASE_CUES,
    VIDEO_PROJECTS.catTurnsBack.duration,
    4.5,
    'v36_legacy'
  );
  assert.equal(Buffer.compare(ctbDefault, ctbLegacy), 0);

  const cfrDefault = renderPilotBuffer(
    CAT_FLEHMEN_PHRASE_CUES,
    VIDEO_PROJECTS.catFlehmenResponse.duration,
    16.2,
    undefined
  );
  const cfrLegacy = renderPilotBuffer(
    CAT_FLEHMEN_PHRASE_CUES,
    VIDEO_PROJECTS.catFlehmenResponse.duration,
    16.2,
    'v36_legacy'
  );
  assert.equal(Buffer.compare(cfrDefault, cfrLegacy), 0);
  assert.ok(ctbDefault.byteLength > 5_000);
  assert.ok(cfrDefault.byteLength > 5_000);
});

// T22: 25–35s timeline compatibility
test('T22: synthetic 25s, 28s, 30s, and 35s timelines resolve cleanly for both pilot scene sets', () => {
  for (const dur of [25, 28, 30, 35]) {
    for (const sceneIds of [CTB_SCENE_IDS, CFR_SCENE_IDS]) {
      const cues = buildSyntheticCues(sceneIds, dur);
      const val = validateCueTimeline(cues, { fps: 30, duration: dur });
      assert.equal(val.valid, true, `duration=${dur} failed validation`);
      for (let f = 0; f <= dur * 30; f += 15) {
        const t = Math.min(dur, f / 30);
        const ctx = resolveSceneTimingContext(cues, t, { fps: 30, duration: dur });
        assert.ok(Number.isFinite(ctx.normalizedProgress));
        assert.ok(ctx.normalizedProgress >= 0 && ctx.normalizedProgress <= 1);
      }
      const endCtx = resolveSceneTimingContext(cues, dur, { fps: 30, duration: dur });
      assert.equal(endCtx.isFinalFrame, true);
      assert.equal(endCtx.normalizedProgress, 1);
    }
  }
});

// T23: 35–48s timeline compatibility
test('T23: synthetic 40s, 42s, and 48s timelines resolve cleanly for both pilot scene sets', () => {
  for (const dur of [40, 42, 48]) {
    for (const sceneIds of [CTB_SCENE_IDS, CFR_SCENE_IDS]) {
      const cues = buildSyntheticCues(sceneIds, dur);
      const val = validateCueTimeline(cues, { fps: 30, duration: dur });
      assert.equal(val.valid, true, `duration=${dur} failed validation`);
      for (let f = 0; f <= dur * 30; f += 15) {
        const t = Math.min(dur, f / 30);
        const ctx = resolveSceneTimingContext(cues, t, { fps: 30, duration: dur });
        assert.ok(Number.isFinite(ctx.normalizedProgress));
        assert.ok(ctx.normalizedProgress >= 0 && ctx.normalizedProgress <= 1);
      }
      const endCtx = resolveSceneTimingContext(cues, dur, { fps: 30, duration: dur });
      assert.equal(endCtx.isFinalFrame, true);
      assert.equal(endCtx.normalizedProgress, 1);
    }
  }
});

// T24: Preview and exporter timing contract consistency
test('T24: preview (App.tsx) and exporter (mp4Exporter.ts) forward identical timingMode/fps contract into renderVetNotFrame', () => {
  const appSource = fs.readFileSync(path.join(process.cwd(), 'src', 'App.tsx'), 'utf8');
  const exporterSource = fs.readFileSync(path.join(process.cwd(), 'src', 'engine', 'mp4Exporter.ts'), 'utf8');
  assert.ok(appSource.includes('timingMode: s.timingMode'));
  assert.ok(appSource.includes('timingMode: activeTimingMode'));
  assert.ok(exporterSource.includes('timingMode?: SceneTimingMode'));
  assert.ok(exporterSource.includes('timingMode,\n        fps,') || exporterSource.includes('timingMode,'));

  // renderVetNotFrame in v37_cue_relative mode strictly rejects invalid timelines instead of silently drawing NaN
  const invalidCues = buildSyntheticCues(['CTB1_HOOK'], 5);
  invalidCues[0].end = invalidCues[0].start;
  assert.throws(
    () => renderPilotBuffer(invalidCues, 5, 1, 'v37_cue_relative', 180, 320),
    (err: unknown) => hasDiagnosticCode(err, 'zero_duration_scene')
  );
});

// T25: Zero NaN or Infinity across densely sampled 30fps timelines for both pilot topics
test('T25: zero NaN or Infinity values across every 30fps frame of both pilot topics', () => {
  const pilots: Array<{
    name: string;
    cues: PhraseCue[];
    duration: number;
    kind: 'ctb' | 'cfr';
  }> = [
    { name: 'catTurnsBack', cues: CAT_TURNS_BACK_PHRASE_CUES, duration: VIDEO_PROJECTS.catTurnsBack.duration, kind: 'ctb' },
    { name: 'catFlehmenResponse', cues: CAT_FLEHMEN_PHRASE_CUES, duration: VIDEO_PROJECTS.catFlehmenResponse.duration, kind: 'cfr' },
  ];
  for (const pilot of pilots) {
    const totalFrames = Math.ceil(pilot.duration * 30);
    for (let f = 0; f <= totalFrames; f++) {
      const t = Math.min(pilot.duration, f / 30);
      const ctx = resolveSceneTimingContext(pilot.cues, t, { fps: 30, duration: pilot.duration });
      assert.ok(Number.isFinite(ctx.globalTime), `${pilot.name} f=${f} globalTime`);
      assert.ok(Number.isFinite(ctx.localTime), `${pilot.name} f=${f} localTime`);
      assert.ok(Number.isFinite(ctx.sceneDuration) && ctx.sceneDuration > 0, `${pilot.name} f=${f} sceneDuration`);
      assert.ok(Number.isFinite(ctx.normalizedProgress) && ctx.normalizedProgress >= 0 && ctx.normalizedProgress <= 1, `${pilot.name} f=${f} progress`);

      const state =
        pilot.kind === 'ctb'
          ? getCatTurnsBackSceneTimingState(ctx.sceneId as CatTurnsBackSceneId, ctx)
          : getCatFlehmenSceneTimingState(ctx.sceneId as CatFlehmenResponseSceneId, ctx);
      assert.ok(Number.isFinite(state.entranceProgress), `${pilot.name} f=${f} entranceProgress`);
      assert.ok(Number.isFinite(state.entryFadeProgress), `${pilot.name} f=${f} entryFadeProgress`);
    }
  }
});

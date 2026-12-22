import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  ALL_CANONICAL_DIRECTIONS,
  CANONICAL_DIRECTION_ANGLES,
  CharacterDirectionError,
  getCatBaseViewMapping,
  getCatPoseDirectionCapability,
  isRearDirection,
  normalizeDirectionAngle,
  resolveCanonicalDirection,
  resolveCanonicalDirectionFromAngle,
  resolveCatDirectionalRenderPlan,
  validateBodyHeadCompatibility,
} from '../characters/direction/characterDirectionContract';
import { CHARACTER_REGISTRY } from '../characters/registry/characterRegistry';
import { evaluateAnimalActing } from '../characters/animations/actingEngine';
import { drawCatHead, drawVetNotCatV361 } from '../characters/renderers/catRenderer';
import { renderVetNotFrame } from './canvasRenderer';
import {
  drawAnimatedVetNotCat,
  evaluateCatMotion,
  getCharacterDirectionMode,
  resolveMotionEngineCatRenderPlan,
  setCharacterDirectionMode,
} from './motionEngine';
import { cloneProjectCues, VIDEO_PROJECTS } from './timelineData';
import { DEFAULT_TEXT_STYLE } from './types';

const ROOT = process.cwd();
const M2_DIR = path.join(ROOT, 'output', 'v37-m2-character');
const BASELINE_MANIFEST_PATH = path.join(M2_DIR, 'M2_BASELINE_MANIFEST.json');

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function getRawRgba(canvas: { width: number; height: number; getContext(id: '2d'): { getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray } } }): Uint8ClampedArray {
  const ctx = canvas.getContext('2d');
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function pixelDiffRatio(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  assert.equal(a.length, b.length);
  let diff = 0;
  const totalPixels = a.length / 4;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) {
      diff++;
    }
  }
  return diff / totalPixels;
}

function countNonTransparentPixels(rgba: Uint8ClampedArray): number {
  let count = 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] > 16) count++;
  }
  return count;
}

function renderCatToCanvas(params: {
  width?: number;
  height?: number;
  bodyDirection: (typeof ALL_CANONICAL_DIRECTIONS)[number];
  animation?: string;
  expression?: string;
  t?: number;
  scale?: number;
  lookX?: number;
  lookY?: number;
}) {
  const w = params.width ?? 360;
  const h = params.height ?? 420;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d') as unknown as CanvasRenderingContext2D;
  const plan = resolveCatDirectionalRenderPlan({
    characterId: 'VETNOT_CAT_01',
    bodyDirection: params.bodyDirection,
    pose: params.animation ?? 'sit',
    lookX: params.lookX,
    lookY: params.lookY,
  });
  const anchors = drawVetNotCatV361(ctx, {
    x: w / 2,
    groundY: Math.round(h * 0.84),
    scale: params.scale ?? 1.8,
    view: plan.baseView,
    bodyDirection: plan.bodyDirection,
    headDirection: plan.headDirection,
    mirrorX: plan.mirrorX,
    animation: params.animation ?? 'sit',
    expression: params.expression ?? 'neutral',
    t: params.t ?? 0.4,
    quality: 'standard',
    lookX: plan.effectiveLookX,
    lookY: plan.effectiveLookY,
  });
  return { canvas, anchors, plan };
}

function hasAllFiniteAnchors(obj: unknown): boolean {
  if (typeof obj === 'number') return Number.isFinite(obj);
  if (Array.isArray(obj)) return obj.every(hasAllFiniteAnchors);
  if (obj && typeof obj === 'object') {
    return Object.values(obj).every(hasAllFiniteAnchors);
  }
  return true;
}

// T01: Canonical 8 direction types and labels
test('T01: 8 canonical directions are defined with unique angles 0..315', () => {
  assert.equal(ALL_CANONICAL_DIRECTIONS.length, 8);
  const angles = ALL_CANONICAL_DIRECTIONS.map((d) => CANONICAL_DIRECTION_ANGLES[d]);
  assert.deepEqual(angles, [0, 45, 90, 135, 180, 225, 270, 315]);
  assert.equal(new Set(angles).size, 8);
});

// T02: Angle normalization
test('T02: angle normalization wraps negatives and >360 and rejects non-finite values', () => {
  assert.equal(normalizeDirectionAngle(0), 0);
  assert.equal(normalizeDirectionAngle(360), 0);
  assert.equal(normalizeDirectionAngle(-45), 315);
  assert.equal(normalizeDirectionAngle(765), 45);
  assert.equal(resolveCanonicalDirectionFromAngle(182), 'back');
  assert.equal(resolveCanonicalDirectionFromAngle(-90), 'leftSide');
  assert.equal(resolveCanonicalDirectionFromAngle(134), 'rearThreeQuarterRight');
  assert.throws(() => normalizeDirectionAngle(Number.NaN), CharacterDirectionError);
  assert.throws(() => normalizeDirectionAngle(Number.POSITIVE_INFINITY), CharacterDirectionError);
});

// T03: Front direction rendering
test('T03: front direction resolves canonically and allows facial overlays', () => {
  const plan = resolveCatDirectionalRenderPlan({ bodyDirection: 'front', pose: 'sit', lookX: 0.4 });
  assert.equal(plan.baseView, 'front');
  assert.equal(plan.mirrorX, false);
  assert.equal(plan.viewVariantSource, 'canonical_drawn');
  assert.equal(plan.allowFacialOverlays, true);
  assert.equal(plan.allowBlinkOverlay, true);
  assert.equal(plan.effectiveLookX, 0.4);
});

// T04: Side directions (rightSide canonical, leftSide mirrored)
test('T04: rightSide is canonical drawn and leftSide is explicitly marked mirrored_variant', () => {
  const right = resolveCatDirectionalRenderPlan({ bodyDirection: 'rightSide', pose: 'sit' });
  const left = resolveCatDirectionalRenderPlan({ bodyDirection: 'leftSide', pose: 'sit' });
  assert.equal(right.baseView, 'sideRight');
  assert.equal(right.mirrorX, false);
  assert.equal(right.viewVariantSource, 'canonical_drawn');
  assert.equal(left.baseView, 'sideRight');
  assert.equal(left.mirrorX, true);
  assert.equal(left.viewVariantSource, 'mirrored_variant');
});

// T05: Rear three-quarter directions
test('T05: rear three-quarter directions suppress facial/blink/gaze overlays', () => {
  for (const dir of ['rearThreeQuarterRight', 'rearThreeQuarterLeft'] as const) {
    const plan = resolveCatDirectionalRenderPlan({ bodyDirection: dir, pose: 'sit', lookX: 0.8, lookY: -0.4 });
    assert.equal(isRearDirection(dir), true);
    assert.equal(plan.allowFacialOverlays, false);
    assert.equal(plan.allowBlinkOverlay, false);
    assert.equal(plan.allowsEyeGaze, false);
    assert.equal(plan.effectiveLookX, 0);
    assert.equal(plan.effectiveLookY, 0);
  }
});

// T06: Back direction rendering
test('T06: back direction is canonical_drawn and strictly suppresses facial overlays', () => {
  const plan = resolveCatDirectionalRenderPlan({ bodyDirection: 'back', pose: 'sit', lookX: 1, lookY: 1 });
  assert.equal(plan.baseView, 'back');
  assert.equal(plan.mirrorX, false);
  assert.equal(plan.viewVariantSource, 'canonical_drawn');
  assert.equal(plan.allowFacialOverlays, false);
  assert.equal(plan.allowBlinkOverlay, false);
  assert.equal(plan.allowsEyeGaze, false);
});

// T07: Honest 5 canonical + 3 mirrored variant mapping
test('T07: exactly 5 canonical drawn views and 3 mirrored variants are declared', () => {
  const mappings = ALL_CANONICAL_DIRECTIONS.map((d) => ({ dir: d, ...getCatBaseViewMapping(d) }));
  const canonical = mappings.filter((m) => m.viewVariantSource === 'canonical_drawn');
  const mirrored = mappings.filter((m) => m.viewVariantSource === 'mirrored_variant');
  assert.equal(canonical.length, 5);
  assert.equal(mirrored.length, 3);
  assert.deepEqual(
    mirrored.map((m) => m.dir).sort(),
    ['frontThreeQuarterLeft', 'leftSide', 'rearThreeQuarterLeft'].sort()
  );
  // Mirroring must NEVER be used to fake front -> back!
  for (const m of mirrored) {
    assert.notEqual(m.dir, 'back');
  }
});

// T08: Invalid direction rejection
test('T08: invalid direction strings throw CharacterDirectionError explicitly', () => {
  assert.throws(() => resolveCanonicalDirection('upsideDown'), (err: unknown) => {
    return err instanceof CharacterDirectionError && err.code === 'invalid_direction_input';
  });
  assert.throws(() => resolveCatDirectionalRenderPlan({ bodyDirection: 'backwards_ish' }), CharacterDirectionError);
});

// T09: motionEngine direction forwarding
test('T09: motionEngine forwards canonical directions and pose mapping accurately', () => {
  const pose = evaluateCatMotion('sit', 1.25, ['earTwitch', 'tailSway']);
  const plan = resolveMotionEngineCatRenderPlan(pose, {
    bodyDirection: 'rearThreeQuarterLeft',
    pose: 'sit',
  });
  assert.equal(plan.bodyDirection, 'rearThreeQuarterLeft');
  assert.equal(plan.baseView, 'rearThreeQuarter');
  assert.equal(plan.mirrorX, true);
  assert.equal(plan.allowFacialOverlays, false);
});

// T10: Real pixel difference between back, rear3Q, side, and front via drawAnimatedVetNotCat
test('T10: drawAnimatedVetNotCat produces distinct pixels for front, side, rear3Q, and back', () => {
  const pose = evaluateCatMotion('sit', 0.8, ['tailSway']);
  const render = (bodyDirection: (typeof ALL_CANONICAL_DIRECTIONS)[number]) => {
    const c = createCanvas(360, 420);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    drawAnimatedVetNotCat(ctx, 180, 355, 1.5, 1, pose, {
      bodyDirection,
      pose: 'sit',
      renderTime: 0.8,
    });
    return getRawRgba(c);
  };
  const front = render('front');
  const side = render('rightSide');
  const rear3q = render('rearThreeQuarterRight');
  const back = render('back');
  assert.ok(pixelDiffRatio(front, back) > 0.03, 'back must visibly differ from front');
  assert.ok(pixelDiffRatio(side, back) > 0.05, 'back must visibly differ from side');
  assert.ok(pixelDiffRatio(rear3q, back) > 0.02, 'rear3Q must visibly differ from back');
  assert.ok(pixelDiffRatio(front, rear3q) > 0.04, 'rear3Q must visibly differ from front');
});

// T11: Sitting pose works across all 8 directions
test('T11: sit pose renders visible non-empty silhouettes across all 8 directions', () => {
  for (const dir of ALL_CANONICAL_DIRECTIONS) {
    assert.equal(getCatPoseDirectionCapability(dir, 'sit'), 'SUPPORTED');
    const { canvas, anchors } = renderCatToCanvas({ bodyDirection: dir, animation: 'sit' });
    assert.ok(countNonTransparentPixels(getRawRgba(canvas)) > 5000, `sit ${dir} should have visible pixels`);
    assert.ok(hasAllFiniteAnchors(anchors), `sit ${dir} anchors must be finite`);
  }
});

// T12: Standing pose works across all 8 directions and is distinct from sitting
test('T12: stand pose renders across all 8 directions and differs from sit pose', () => {
  for (const dir of ALL_CANONICAL_DIRECTIONS) {
    assert.equal(getCatPoseDirectionCapability(dir, 'stand'), 'SUPPORTED');
    const sit = renderCatToCanvas({ bodyDirection: dir, animation: 'sit', t: 0.4 });
    const stand = renderCatToCanvas({ bodyDirection: dir, animation: 'stand', t: 0.4 });
    assert.ok(countNonTransparentPixels(getRawRgba(stand.canvas)) > 5000, `stand ${dir} should have visible pixels`);
    assert.ok(
      pixelDiffRatio(getRawRgba(sit.canvas), getRawRgba(stand.canvas)) > 0.02,
      `stand ${dir} must be anatomically distinct from sit ${dir}`
    );
    assert.ok(hasAllFiniteAnchors(stand.anchors), `stand ${dir} anchors must be finite`);
  }
});

// T13: Unsupported pose diagnostics
test('T13: unsupported pose/direction combinations throw explicit diagnostics', () => {
  assert.equal(getCatPoseDirectionCapability('back', 'walk'), 'UNSUPPORTED');
  assert.equal(getCatPoseDirectionCapability('back', 'sniff'), 'UNSUPPORTED');
  assert.throws(
    () => resolveCatDirectionalRenderPlan({ bodyDirection: 'back', pose: 'walk' }),
    (err: unknown) => err instanceof CharacterDirectionError && err.code === 'unsupported_direction_pose_combination'
  );
  assert.throws(
    () => resolveCatDirectionalRenderPlan({ bodyDirection: 'front', pose: 'flehmen_full_3d' }),
    (err: unknown) => err instanceof CharacterDirectionError && err.code === 'unsupported_pose'
  );
});

// T14: Body/head compatibility check
test('T14: incompatible body/head yaw combinations are blocked explicitly', () => {
  assert.doesNotThrow(() => validateBodyHeadCompatibility('front', 'frontThreeQuarterRight'));
  assert.doesNotThrow(() => validateBodyHeadCompatibility('back', 'rearThreeQuarterLeft'));
  assert.throws(
    () => validateBodyHeadCompatibility('back', 'front'),
    (err: unknown) => err instanceof CharacterDirectionError && err.code === 'invalid_body_head_combination'
  );
  assert.throws(
    () => validateBodyHeadCompatibility('rearThreeQuarterRight', 'rightSide'),
    (err: unknown) => err instanceof CharacterDirectionError && err.code === 'invalid_body_head_combination'
  );
});

// T15: Rear facial overlay prevention (no green cat iris pixels on back/rearThreeQuarter)
test('T15: back and rearThreeQuarter heads render zero front eye iris green pixels', () => {
  const countIrisGreen = (rgba: Uint8ClampedArray) => {
    let green = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      const a = rgba[i + 3];
      // VETNOT_CAT_01 iris uses #A3D977 / #D8F28B / #5E8D3A (strongly green-dominant)
      if (a > 120 && g > r + 28 && g > b + 35) {
        green++;
      }
    }
    return green;
  };
  const renderHead = (view: 'front' | 'back' | 'rearThreeQuarter') => {
    const c = createCanvas(260, 260);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    const pose = evaluateAnimalActing('feline', 'sit', 'curiosity', 0.25);
    drawCatHead(ctx, 130, 145, view, { ...pose, blinkOpen: 1 }, 'standard', 1.8);
    return getRawRgba(c);
  };
  assert.ok(countIrisGreen(renderHead('front')) > 100, 'front cat head must display green irises');
  assert.equal(countIrisGreen(renderHead('back')), 0, 'back cat head must not render eye irises');
  assert.equal(countIrisGreen(renderHead('rearThreeQuarter')), 0, 'rear3Q cat head must not render eye irises');
});

// T16: Rear blink overlay prevention (byte-identical PNG between blinkOpen 0 and 1 on rear views)
test('T16: blinkOpen/eyeOpen changes produce zero pixel difference on back and rearThreeQuarter heads', () => {
  for (const view of ['back', 'rearThreeQuarter'] as const) {
    const render = (blinkOpen: number, eyeOpen: number) => {
      const c = createCanvas(260, 260);
      const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
      const base = evaluateAnimalActing('feline', 'sit', 'curiosity', 0.3);
      drawCatHead(
        ctx,
        130,
        145,
        view,
        {
          ...base,
          blinkOpen,
          lookX: blinkOpen === 1 ? -0.9 : 0.9,
          lookY: blinkOpen === 1 ? 0.8 : -0.8,
          expression: { ...base.expression, eyeOpen },
        },
        'standard',
        1.8
      );
      return Buffer.from(c.toBuffer('image/png'));
    };
    const closed = render(0, 0);
    const open = render(1, 1);
    assert.equal(Buffer.compare(closed, open), 0, `${view} head must be byte-identical across blink/gaze states`);
  }
});

// T17: Identity metadata lock
test('T17: VETNOT_CAT_01 approved palette tokens remain intact', () => {
  const p = CHARACTER_REGISTRY.VETNOT_CAT_01.colorPalette;
  assert.equal(p.furPrimary, '#8A94A6');
  assert.equal(p.furStripe, '#576070');
  assert.equal(p.furShadow, '#6C7688');
  assert.equal(p.furLight, '#F5F7FA');
  assert.equal(p.eyeIris, '#A3D977');
  assert.equal(p.collar, '#0F766E');
  assert.equal(p.medallion, '#FBBF24');
});

// T18: Approved character asset hashes match M2_BASELINE_MANIFEST.json
test('T18: approved character assets remain byte-identical to M2_BASELINE_MANIFEST.json', () => {
  const manifest = JSON.parse(fs.readFileSync(BASELINE_MANIFEST_PATH, 'utf8'));
  const assets: Array<{ path: string; sha256: string }> = manifest.approvedAssetHashes;
  assert.ok(assets.length >= 10, 'baseline manifest should list approved character assets');
  for (const asset of assets) {
    const abs = path.join(ROOT, asset.path);
    assert.ok(fs.existsSync(abs), `Asset missing: ${asset.path}`);
    assert.equal(sha256Buffer(fs.readFileSync(abs)), asset.sha256, `Asset hash drifted: ${asset.path}`);
  }
});

// T19: Registry rear-view accuracy
test('T19: characterRegistry reports truthful rear-view status without false claims', () => {
  assert.equal(CHARACTER_REGISTRY.VETNOT_CAT_01.rearViewStatus, 'SUPPORTED');
  assert.equal(CHARACTER_REGISTRY.VETNOT_DOG_01.rearViewStatus, 'NOT_VERIFIED');
  assert.equal(CHARACTER_REGISTRY.VETNOT_VET_FEMALE_01.rearViewStatus, 'UNSUPPORTED');
  assert.equal(CHARACTER_REGISTRY.VETNOT_OWNER_FEMALE_01.rearViewStatus, 'UNSUPPORTED');
  assert.equal(CHARACTER_REGISTRY.VETNOT_OWNER_MALE_01.rearViewStatus, 'UNSUPPORTED');
  assert.ok(!CHARACTER_REGISTRY.VETNOT_DOG_01.supportedViews.includes('back'));
  assert.ok(!CHARACTER_REGISTRY.VETNOT_VET_FEMALE_01.supportedViews.includes('back'));
  assert.ok(!CHARACTER_REGISTRY.VETNOT_OWNER_FEMALE_01.supportedViews.includes('back'));
  assert.ok(!CHARACTER_REGISTRY.VETNOT_OWNER_MALE_01.supportedViews.includes('back'));
});

// T20: Deterministic repeated rendering
test('T20: repeated directional rendering produces byte-identical PNG output', () => {
  const a = Buffer.from(renderCatToCanvas({ bodyDirection: 'rearThreeQuarterRight', animation: 'stand', t: 1.2 }).canvas.toBuffer('image/png'));
  const b = Buffer.from(renderCatToCanvas({ bodyDirection: 'rearThreeQuarterRight', animation: 'stand', t: 1.2 }).canvas.toBuffer('image/png'));
  assert.equal(Buffer.compare(a, b), 0);
});

// T21: V3.6 legacy compatibility (omitted characterDirectionMode === 'v36_legacy')
test('T21: omitted characterDirectionMode matches explicit v36_legacy frame byte-for-byte', () => {
  assert.equal(getCharacterDirectionMode(), 'v36_legacy');
  const proj = VIDEO_PROJECTS.catTurnsBack;
  const cues = cloneProjectCues('catTurnsBack');
  const render = (mode?: 'v36_legacy' | 'v37_directional') => {
    const c = createCanvas(540, 960);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    renderVetNotFrame(ctx, 1.2, 540, 960, {
      cues,
      duration: proj.duration,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle: DEFAULT_TEXT_STYLE,
      channelDataRules: proj.channelDataRules,
      disclaimerPosition: proj.disclaimerPosition,
      disclaimerText: proj.disclaimer,
      ...(mode ? { characterDirectionMode: mode } : {}),
    });
    return Buffer.from(c.toBuffer('image/png'));
  };
  assert.equal(Buffer.compare(render(undefined), render('v36_legacy')), 0);
  assert.equal(getCharacterDirectionMode(), 'v36_legacy');
});

// T22: V3.7 opt-in behavior (Pilot A CTB1 visibly activates back-view cat in v37_directional mode)
test('T22: v37_directional opt-in visibly changes Pilot A frame and restores legacy mode state', () => {
  setCharacterDirectionMode('v36_legacy');
  const proj = VIDEO_PROJECTS.catTurnsBack;
  const cues = cloneProjectCues('catTurnsBack');
  const render = (mode: 'v36_legacy' | 'v37_directional') => {
    const c = createCanvas(540, 960);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    renderVetNotFrame(ctx, 1.2, 540, 960, {
      cues,
      duration: proj.duration,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle: DEFAULT_TEXT_STYLE,
      channelDataRules: proj.channelDataRules,
      disclaimerPosition: proj.disclaimerPosition,
      disclaimerText: proj.disclaimer,
      characterDirectionMode: mode,
    });
    return getRawRgba(c);
  };
  const legacy = render('v36_legacy');
  const dir = render('v37_directional');
  assert.ok(pixelDiffRatio(legacy, dir) > 0.01, 'v37_directional must visibly update Pilot A character direction');
  assert.equal(getCharacterDirectionMode(), 'v36_legacy', 'renderVetNotFrame must restore previous mode');
});

// T23: M1 timing compatibility
test('T23: v37_cue_relative timing mode and v37_directional mode work seamlessly together', () => {
  const proj = VIDEO_PROJECTS.catFlehmenResponse;
  const cues = cloneProjectCues('catFlehmenResponse');
  const render = (t: number) => {
    const c = createCanvas(540, 960);
    const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
    renderVetNotFrame(ctx, t, 540, 960, {
      cues,
      duration: proj.duration,
      showSubtitles: true,
      showSafeGuides: false,
      textStyle: DEFAULT_TEXT_STYLE,
      channelDataRules: proj.channelDataRules,
      disclaimerPosition: proj.disclaimerPosition,
      disclaimerText: proj.disclaimer,
      timingMode: 'v37_cue_relative',
      characterDirectionMode: 'v37_directional',
    });
    return Buffer.from(c.toBuffer('image/png'));
  };
  const f1 = render(1.2);
  const f2 = render(1.2);
  assert.equal(Buffer.compare(f1, f2), 0);
  assert.ok(f1.byteLength > 10_000);
});

// T24: Preview & PNG config consistency in App.tsx
test('T24: App.tsx derives activeCharacterDirectionMode once and forwards to preview and PNG export', () => {
  const appSource = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.ok(appSource.includes('activeCharacterDirectionMode'), 'App.tsx must define activeCharacterDirectionMode');
  assert.ok(appSource.includes("isExperimentalMode ? 'v37_directional' as const : 'v36_legacy' as const"));
  const occurrences = appSource.match(/characterDirectionMode:\s*state\.characterDirectionMode|characterDirectionMode:\s*activeCharacterDirectionMode/g) ?? [];
  assert.ok(occurrences.length >= 2, 'App.tsx must wire characterDirectionMode into both preview/PNG and MP4 export');
});

// T25: MP4 exporter config forwarding
test('T25: mp4Exporter.ts declares and forwards characterDirectionMode to renderVetNotFrame', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'engine', 'mp4Exporter.ts'), 'utf8');
  assert.ok(src.includes('characterDirectionMode?: CharacterDirectionMode;'));
  assert.ok(src.includes('characterDirectionMode,'));
});

// T26: Unsupported character protection
test('T26: rear direction requests for dog, vet, and owners are explicitly rejected', () => {
  for (const id of ['VETNOT_DOG_01', 'VETNOT_VET_FEMALE_01', 'VETNOT_OWNER_FEMALE_01', 'VETNOT_OWNER_MALE_01'] as const) {
    assert.throws(
      () => resolveCatDirectionalRenderPlan({ characterId: id, bodyDirection: 'back', pose: 'sit' }),
      (err: unknown) => err instanceof CharacterDirectionError && err.code === 'unsupported_character_direction'
    );
  }
});

// T27: Zero NaN/Infinity across all 8 directions x sit/stand/idle/relaxedSit
test('T27: zero NaN/Infinity in rendered anchors across 8 directions and 4 M2 poses', () => {
  for (const dir of ALL_CANONICAL_DIRECTIONS) {
    for (const anim of ['sit', 'stand', 'idle', 'relaxedSit']) {
      const { anchors } = renderCatToCanvas({ bodyDirection: dir, animation: anim, t: 0.75 });
      assert.ok(hasAllFiniteAnchors(anchors), `Non-finite anchor detected for ${dir}/${anim}`);
    }
  }
});

// T28: Generated diagnostic PNGs exist, are readable, and have non-zero dimensions
test('T28: generated model sheets and 16 individual pose PNGs exist and are readable', async () => {
  const expectedSheets = [
    'model-sheets/CAT_DIRECTION_MODEL_SHEET.png',
    'model-sheets/CAT_SITTING_POSE_SHEET.png',
    'model-sheets/CAT_STANDING_POSE_SHEET.png',
    'model-sheets/CAT_REAR_ANATOMY_DETAIL.png',
    'model-sheets/CAT_LEGACY_IDENTITY_COMPARISON.png',
    'model-sheets/CAT_IDLE_MOTION_CONTACT_SHEET.png',
  ];
  const expectedIndividuals = [
    'individual-poses/CAT_SIT_FRONT.png',
    'individual-poses/CAT_SIT_FRONT_3Q_RIGHT.png',
    'individual-poses/CAT_SIT_SIDE_RIGHT.png',
    'individual-poses/CAT_SIT_REAR_3Q_RIGHT.png',
    'individual-poses/CAT_SIT_BACK.png',
    'individual-poses/CAT_SIT_REAR_3Q_LEFT.png',
    'individual-poses/CAT_SIT_SIDE_LEFT.png',
    'individual-poses/CAT_SIT_FRONT_3Q_LEFT.png',
    'individual-poses/CAT_STAND_FRONT.png',
    'individual-poses/CAT_STAND_FRONT_3Q_RIGHT.png',
    'individual-poses/CAT_STAND_SIDE_RIGHT.png',
    'individual-poses/CAT_STAND_REAR_3Q_RIGHT.png',
    'individual-poses/CAT_STAND_BACK.png',
    'individual-poses/CAT_STAND_REAR_3Q_LEFT.png',
    'individual-poses/CAT_STAND_SIDE_LEFT.png',
    'individual-poses/CAT_STAND_FRONT_3Q_LEFT.png',
  ];
  for (const rel of [...expectedSheets, ...expectedIndividuals]) {
    const abs = path.join(M2_DIR, rel);
    assert.ok(fs.existsSync(abs), `Missing generated image: ${rel}`);
    const stat = fs.statSync(abs);
    assert.ok(stat.size > 4000, `Image unexpectedly tiny: ${rel} (${stat.size} bytes)`);
    const img = await loadImage(abs);
    assert.ok(img.width >= 300 && img.height >= 300, `Invalid dimensions for ${rel}: ${img.width}x${img.height}`);
  }
});

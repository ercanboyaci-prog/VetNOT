import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { evaluateAnimalActing } from '../characters/animations/actingEngine';
import {
  drawCatHead,
  drawVetNotCatV361,
} from '../characters/renderers/catRenderer';
import {
  getCatBaseViewMapping,
  type CanonicalCharacterDirection,
} from '../characters/direction/characterDirectionContract';

const M2_DIR = path.resolve('output/v37-m2-character');
const M21_DIR = path.resolve('output/v37-m21-character-refinement');

function sha256File(p: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function sha256Buf(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function renderCatPoseBuffer(
  direction: CanonicalCharacterDirection,
  animation: 'sit' | 'stand',
  t = 0.35
): Buffer {
  const c = createCanvas(420, 480);
  const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
  const spec = getCatBaseViewMapping(direction);
  drawVetNotCatV361(ctx, {
    x: 210,
    groundY: 420,
    scale: 1.9,
    view: spec.baseView,
    mirrorX: spec.mirrorX,
    bodyDirection: direction,
    animation,
    expression: 'curiosity',
    t,
    quality: 'cinematic',
  });
  return c.toBuffer('image/png');
}

test('M21-T01: Front-seated identity lock is byte-identical to M2 baseline', () => {
  const m2Path = path.join(M2_DIR, 'individual-poses', 'CAT_SIT_FRONT.png');
  const m21Path = path.join(M21_DIR, 'individual-poses', 'CAT_SIT_FRONT.png');
  assert.ok(fs.existsSync(m2Path), 'M2 front-seated baseline missing');
  assert.ok(fs.existsSync(m21Path), 'M2.1 front-seated output missing');
  assert.equal(
    sha256File(m21Path),
    sha256File(m2Path),
    'Front-seated identity drifted from locked M2 baseline'
  );
});

test('M21-T02: Rear views contain zero gold medallion pixels in sit and stand', () => {
  const rearDirs = ['back', 'rearThreeQuarterRight', 'rearThreeQuarterLeft'] as const;
  for (const dir of rearDirs) {
    for (const anim of ['sit', 'stand'] as const) {
      const c = createCanvas(420, 480);
      const ctx = c.getContext('2d') as unknown as CanvasRenderingContext2D;
      const spec = getCatBaseViewMapping(dir);
      drawVetNotCatV361(ctx, {
        x: 210,
        groundY: 420,
        scale: 1.9,
        view: spec.baseView,
        mirrorX: spec.mirrorX,
        bodyDirection: dir,
        animation: anim,
        expression: 'curiosity',
        t: 0.2,
        quality: 'cinematic',
      });
      const data = c.getContext('2d').getImageData(0, 0, 420, 480).data;
      let goldPixels = 0;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a > 200 && r > 220 && g > 165 && g < 235 && b < 95) {
          goldPixels++;
        }
      }
      assert.equal(goldPixels, 0, `Unexpected medallion/gold pixels in ${dir} ${anim}: ${goldPixels}`);
    }
  }
});

test('M21-T03: Rear eye blink and gaze changes produce zero pixel diff on back and rearThreeQuarter heads', () => {
  const basePose = evaluateAnimalActing('feline', 'idle', 'curiosity', 0.25);
  for (const view of ['back', 'rearThreeQuarter'] as const) {
    const c1 = createCanvas(260, 260);
    const c2 = createCanvas(260, 260);
    drawCatHead(
      c1.getContext('2d') as unknown as CanvasRenderingContext2D,
      130,
      140,
      view,
      { ...basePose, blinkOpen: 0, lookX: -1, lookY: -1 },
      'cinematic',
      1.6
    );
    drawCatHead(
      c2.getContext('2d') as unknown as CanvasRenderingContext2D,
      130,
      140,
      view,
      { ...basePose, blinkOpen: 1, lookX: 1, lookY: 1 },
      'cinematic',
      1.6
    );
    assert.equal(
      sha256Buf(c1.toBuffer('image/png')),
      sha256Buf(c2.toBuffer('image/png')),
      `Rear head ${view} leaked blink/gaze pixels`
    );
  }
});

test('M21-T04: Refined standing and side/rear-3Q seated poses materially differ from M2 baseline', () => {
  const refinedPairs: Array<[string, string]> = [
    ['CAT_STAND_FRONT.png', 'CAT_STAND_FRONT.png'],
    ['CAT_STAND_FRONT_3Q_RIGHT.png', 'CAT_STAND_FRONT_3Q_RIGHT.png'],
    ['CAT_STAND_SIDE_RIGHT.png', 'CAT_STAND_SIDE_RIGHT.png'],
    ['CAT_STAND_REAR_3Q_RIGHT.png', 'CAT_STAND_REAR_3Q_RIGHT.png'],
    ['CAT_STAND_BACK.png', 'CAT_STAND_BACK.png'],
    ['CAT_SIT_SIDE_RIGHT.png', 'CAT_SIT_SIDE_RIGHT.png'],
    ['CAT_SIT_REAR_3Q_RIGHT.png', 'CAT_SIT_REAR_3Q_RIGHT.png'],
    ['CAT_SIT_BACK.png', 'CAT_SIT_BACK.png'],
    ['CAT_SIT_FRONT_3Q_RIGHT.png', 'CAT_SIT_FRONT_3Q_RIGHT.png'],
  ];
  for (const [m2Name, m21Name] of refinedPairs) {
    const m2Hash = sha256File(path.join(M2_DIR, 'individual-poses', m2Name));
    const m21Hash = sha256File(path.join(M21_DIR, 'individual-poses', m21Name));
    assert.notEqual(m21Hash, m2Hash, `Expected refined M2.1 change for ${m21Name}`);
  }
});

test('M21-T05: Rendering is strictly deterministic across repeated calls', () => {
  const dirs: CanonicalCharacterDirection[] = ['front', 'rightSide', 'rearThreeQuarterRight', 'back'];
  for (const dir of dirs) {
    for (const anim of ['sit', 'stand'] as const) {
      const a = renderCatPoseBuffer(dir, anim, 0.42);
      const b = renderCatPoseBuffer(dir, anim, 0.42);
      assert.equal(sha256Buf(a), sha256Buf(b), `Non-deterministic render for ${dir} ${anim}`);
    }
  }
});

test('M21-T06: All 33 required M2.1 PNG deliverables exist and decode cleanly', async () => {
  const sheets = [
    'CAT_DIRECTION_MODEL_SHEET_REFINED.png',
    'CAT_SITTING_POSE_SHEET_REFINED.png',
    'CAT_STANDING_POSE_SHEET_REFINED.png',
    'CAT_REAR_ANATOMY_DETAIL_REFINED.png',
    'CAT_IDENTITY_COMPARISON_REFINED.png',
    'CAT_IDLE_MOTION_CONTACT_SHEET_REFINED.png',
    'CAT_STANDING_BEFORE_AFTER.png',
    'CAT_SIDE_SITTING_BEFORE_AFTER.png',
    'CAT_REAR_3Q_BEFORE_AFTER.png',
    'CAT_ALL_DIRECTIONS_BEFORE_AFTER.png',
  ];
  for (const f of sheets) {
    const p = path.join(M21_DIR, 'model-sheets', f);
    assert.ok(fs.existsSync(p), `Missing sheet: ${f}`);
    const img = await loadImage(p);
    assert.ok(img.width > 0 && img.height > 0, `Unreadable sheet: ${f}`);
  }

  const posesDir = path.join(M21_DIR, 'individual-poses');
  const poses = fs.readdirSync(posesDir).filter((f) => f.endsWith('.png'));
  assert.equal(poses.length, 16, `Expected 16 individual poses, got ${poses.length}`);
  for (const f of poses) {
    const img = await loadImage(path.join(posesDir, f));
    assert.ok(img.width === 420 && img.height === 480, `Unexpected pose dimensions for ${f}`);
  }

  const pilotDir = path.join(M21_DIR, 'pilot-frames');
  const pilots = fs.readdirSync(pilotDir).filter((f) => f.endsWith('.png'));
  assert.equal(pilots.length, 7, `Expected 7 pilot frames, got ${pilots.length}`);
  for (const f of pilots) {
    const img = await loadImage(path.join(pilotDir, f));
    assert.ok(img.width > 0 && img.height > 0, `Unreadable pilot frame: ${f}`);
  }
});

test('M21-T07: Legacy V3.6 regression report confirms 5/5 byte-identical legacy frames', () => {
  const reportPath = path.join(M21_DIR, 'M21_LEGACY_REGRESSION_REPORT.json');
  assert.ok(fs.existsSync(reportPath), 'Missing M21_LEGACY_REGRESSION_REPORT.json');
  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  assert.equal(report.allByteIdentical, true, 'Legacy V3.6 frames regressed');
  assert.ok(Array.isArray(report.comparisons), 'Expected comparisons array');
  assert.equal(report.comparisons.length, 5, 'Expected 5 checked legacy frames');
  assert.ok(report.comparisons.every((c: { byteIdentical: boolean }) => c.byteIdentical));
});

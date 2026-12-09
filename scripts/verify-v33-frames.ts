import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderVetNotFrame } from '../src/engine/canvasRenderer';
import { BATHROOM_PHRASE_CUES } from '../src/engine/timelineData';
import { DEFAULT_TEXT_STYLE } from '../src/engine/types';

const DURATION = 47.568938;
const W = 1080;
const H = 1920;

interface TransformState {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  rot: number;
}

function createRecordingCtx() {
  const stack: TransformState[] = [];
  let state: TransformState = { tx: 0, ty: 0, sx: 1, sy: 1, rot: 0 };
  let drawCalls = 0;
  let fillTextCalls: Array<{ text: string; state: TransformState; alpha: number }> = [];
  const geoOps: string[] = [];
  const rec: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '900 32px sans-serif',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    save() {
      stack.push({ ...state });
    },
    restore() {
      const prev = stack.pop();
      if (prev) state = prev;
    },
    translate(x: number, y: number) {
      state.tx += x * state.sx;
      state.ty += y * state.sy;
      geoOps.push(`T:${x.toFixed(1)},${y.toFixed(1)}`);
    },
    scale(x: number, y: number) {
      state.sx *= x;
      state.sy *= y;
      geoOps.push(`S:${x.toFixed(3)},${y.toFixed(3)}`);
    },
    rotate(a: number) {
      state.rot += a;
      geoOps.push(`R:${a.toFixed(3)}`);
    },
    setTransform(a: number, _b: number, _c: number, d: number, e: number, f: number) {
      state = { tx: e, ty: f, sx: a, sy: d, rot: 0 };
    },
    resetTransform() {
      state = { tx: 0, ty: 0, sx: 1, sy: 1, rot: 0 };
    },
    beginPath() {
      geoOps.push('BP');
    },
    closePath() {
      geoOps.push('CP');
    },
    moveTo(x: number, y: number) {
      geoOps.push(`M:${x.toFixed(1)},${y.toFixed(1)}`);
    },
    lineTo(x: number, y: number) {
      geoOps.push(`L:${x.toFixed(1)},${y.toFixed(1)}`);
    },
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
      geoOps.push(`Q:${cpx.toFixed(1)},${cpy.toFixed(1)},${x.toFixed(1)},${y.toFixed(1)}`);
    },
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) {
      geoOps.push(
        `B:${cp1x.toFixed(1)},${cp1y.toFixed(1)},${cp2x.toFixed(1)},${cp2y.toFixed(1)},${x.toFixed(1)},${y.toFixed(1)}`
      );
    },
    arc(x: number, y: number, r: number, s: number, e: number) {
      geoOps.push(`A:${x.toFixed(1)},${y.toFixed(1)},${r.toFixed(1)},${s.toFixed(2)},${e.toFixed(2)}`);
    },
    ellipse(x: number, y: number, rx: number, ry: number, rot: number) {
      geoOps.push(`E:${x.toFixed(1)},${y.toFixed(1)},${rx.toFixed(1)},${ry.toFixed(1)},${rot.toFixed(2)}`);
    },
    rect(x: number, y: number, w: number, h: number) {
      geoOps.push(`RC:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`);
    },
    roundRect(x: number, y: number, w: number, h: number, r: number) {
      geoOps.push(`RR:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)},${String(r)}`);
    },
    clip() {
      drawCalls++;
    },
    fill() {
      drawCalls++;
    },
    stroke() {
      drawCalls++;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      drawCalls++;
      geoOps.push(`FR:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`);
    },
    strokeRect(x: number, y: number, w: number, h: number) {
      drawCalls++;
      geoOps.push(`SR:${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)},${h.toFixed(1)}`);
    },
    clearRect() {
      drawCalls++;
    },
    setLineDash() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    measureText(text: string) {
      const m = /([0-9.]+)px/.exec(String(rec.font));
      const sz = m ? Number(m[1]) : 32;
      return { width: text.length * sz * 0.56 };
    },
    fillText(text: string, x: number, y: number) {
      drawCalls++;
      fillTextCalls.push({
        text: String(text),
        state: { ...state },
        alpha: Number(rec.globalAlpha),
      });
      geoOps.push(`FT:${text}@${x.toFixed(0)},${y.toFixed(0)}`);
    },
    strokeText(text: string, x: number, y: number) {
      drawCalls++;
      geoOps.push(`ST:${text}@${x.toFixed(0)},${y.toFixed(0)}`);
    },
  };

  return {
    ctx: rec as unknown as CanvasRenderingContext2D,
    summary() {
      const hash = createHash('sha256').update(geoOps.join('|')).digest('hex').slice(0, 16);
      return {
        drawCalls,
        geoOpCount: geoOps.length,
        hash,
        unbalancedStack: stack.length,
        watermarkTexts: fillTextCalls.filter((f) => f.text.includes('VET NOT')),
        subtitleAlphaMin: fillTextCalls
          .filter((f) => !f.text.includes('VET NOT') && f.text.length > 2)
          .reduce((mn, f) => Math.min(mn, f.alpha), 1),
      };
    },
  };
}

function getSceneAt(t: number): string {
  const cue =
    BATHROOM_PHRASE_CUES.find((c) => t >= c.start && t < c.end) ??
    BATHROOM_PHRASE_CUES[BATHROOM_PHRASE_CUES.length - 1];
  return cue.sceneId;
}

function renderOne(t: number) {
  const recorder = createRecordingCtx();
  renderVetNotFrame(recorder.ctx, t, W, H, {
    duration: DURATION,
    cues: BATHROOM_PHRASE_CUES,
    showSubtitles: true,
    showSafeGuides: false,
    textStyle: DEFAULT_TEXT_STYLE,
  });
  return { t, sceneId: getSceneAt(t), ...recorder.summary() };
}

const keyTimestamps = [0, 1, 2, 3, 5, 10, 15, 20, 25, 30, 47.56];
const keyResults = keyTimestamps.map((t) => renderOne(t));

const burstRanges = [
  { label: 'T1_hook_motion', times: [0.0, 0.2, 0.4, 0.6, 0.8, 1.0] },
  { label: 'T2_under_door_paw', times: [4.0, 4.2, 4.4, 4.6, 4.8, 5.0] },
  { label: 'T4_follow_walk', times: [14.0, 14.2, 14.4, 14.6, 14.8, 15.0] },
  { label: 'T5_leg_rub_pet', times: [20.0, 20.2, 20.4, 20.6, 20.8, 21.0] },
  { label: 'T6B_faucet_drops', times: [29.0, 29.2, 29.4, 29.6, 29.8, 30.0] },
  { label: 'T9_loop_bridge', times: [46.5, 46.7, 46.9, 47.1, 47.3, 47.55] },
];

const burstResults = burstRanges.map((b) => {
  const frames = b.times.map((t) => renderOne(t));
  const uniqueHashes = new Set(frames.map((f) => f.hash)).size;
  return {
    label: b.label,
    frameCount: frames.length,
    uniqueHashes,
    allMoving: uniqueHashes === frames.length,
    minDrawCalls: Math.min(...frames.map((f) => f.drawCalls)),
  };
});

const blankFrames = keyResults.filter((r) => r.drawCalls < 40).length;
const unbalancedFrames = keyResults.filter((r) => r.unbalancedStack !== 0).length;
const watermarkIdentityOk = keyResults.every((r) =>
  r.watermarkTexts.every((w) => Math.abs(w.state.sx - 1) < 1e-3 && Math.abs(w.state.sy - 1) < 1e-3 && Math.abs(w.state.rot) < 1e-3)
);

const report = {
  videoId: 'bathroom',
  engineVersion: '3.3.0',
  durationSec: DURATION,
  sceneCount: BATHROOM_PHRASE_CUES.length,
  pixelScreenshotInspection: 'NOT_TESTED',
  pixelScreenshotNote: 'No headless Chromium, Chrome, or Playwright binary is installed in this container.',
  checks: {
    exceptionsThrown: 0,
    blankFrames,
    unbalancedCanvasStacks: unbalancedFrames,
    watermarkOutsideCameraTransform: watermarkIdentityOk,
    allMotionBurstsDynamic: burstResults.every((b) => b.allMoving),
  },
  keyFrames: keyResults.map((r) => ({
    t: r.t,
    sceneId: r.sceneId,
    drawCalls: r.drawCalls,
    geoOpCount: r.geoOpCount,
    hash: r.hash,
    unbalancedStack: r.unbalancedStack,
    watermarkCount: r.watermarkTexts.length,
  })),
  motionBursts: burstResults,
};

const outPath = resolve('public/frame-audit-bathroom-v33.json');
writeFileSync(outPath, JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify(report.checks, null, 2));
console.log(`Key frames audited: ${keyResults.length}, Motion bursts: ${burstResults.length}`);
console.log(`Saved audit report to ${outPath}`);

if (blankFrames > 0 || unbalancedFrames > 0 || !watermarkIdentityOk || !report.checks.allMotionBurstsDynamic) {
  process.exit(1);
}

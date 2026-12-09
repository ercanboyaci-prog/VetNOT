import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import { drawAnimatedVetNotDog, evaluateDogMotion } from './dogRig';
import {
  drawClinicCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawWallFrameAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateHumanMotion,
} from './motionEngine';
import type { DogPoopWatchSceneId, SceneId, TextStyleSettings } from './types';
import {
  renderContactShadow,
  renderSoftDirectionalLight,
  renderWindowLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

const W = 1080;
const H = 1920;

const FONT_STACKS: Record<TextStyleSettings['fontPreset'], string> = {
  sans: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  rounded: 'ui-rounded, "Trebuchet MS", "Avenir Next", "Segoe UI", Verdana, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

const DOG_POOP_SCENE_SET = new Set<string>([
  'DP1_HOOK',
  'DP2_CURIOSITY',
  'DP3_VULNERABILITY',
  'DP4_GUARD_CHECK',
  'DP5_SOCIAL_REF',
  'DP6_HABIT_REWARD',
  'DP7_PAYOFF',
  'DP8_CLINICAL_NOTE',
]);

export function isDogPoopWatchScene(sceneId: SceneId): sceneId is DogPoopWatchSceneId {
  return DOG_POOP_SCENE_SET.has(sceneId);
}

export const DOG_POOP_WATCH_BOTTOM_CALLOUTS: Record<
  DogPoopWatchSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  DP1_HOOK: {
    line1: 'Köpeğiniz tuvaletini yaparken',
    highlight: 'gözünü sizden ayırmıyor mu?',
    variant: 'info',
  },
  DP2_CURIOSITY: {
    line1: 'Bu garip değil;',
    highlight: 'arkasında üç doğal neden var!',
    variant: 'info',
  },
  DP3_VULNERABILITY: {
    line1: '1. Savunmasızlık & Güven ·',
    highlight: 'Çömelirken daha korumasızdır',
    variant: 'info',
  },
  DP4_GUARD_CHECK: {
    line1: 'Çevrede tehlike var mı diye',
    highlight: 'sizi gözetleyerek kontrol eder',
    variant: 'info',
  },
  DP5_SOCIAL_REF: {
    line1: '2. Tepkinizi okumak · Sakin',
    highlight: 'duruşunuz güven hissettirir',
    variant: 'info',
  },
  DP6_HABIT_REWARD: {
    line1: '3. Öğrenilmiş alışkanlık ·',
    highlight: 'Övgü ve ödül için onay bekler',
    variant: 'info',
  },
  DP7_PAYOFF: {
    line1: 'Yani o bakış, size duyduğu',
    highlight: 'derin güvenin işaretidir',
    variant: 'safe',
  },
  DP8_CLINICAL_NOTE: {
    line1: 'Aşırı ıkınma, ağrı veya kan varsa',
    highlight: 'veteriner hekime başvurun',
    variant: 'warning',
  },
};

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOut(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}
function backOut(t: number): number {
  const x = clamp(t);
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function fontStr(style: TextStyleSettings, weight: number, px: number): string {
  const fam = FONT_STACKS[style.fontPreset] ?? FONT_STACKS.rounded;
  return `${weight} ${Math.round(px * style.textScale)}px ${fam}`;
}

function drawInkCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke: string = P.ink,
  lineWidth = 4.5,
  shadowOffset = 7
): void {
  if (shadowOffset > 0) {
    ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
    roundedRectPath(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function drawTopSceneTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  bg: string,
  fg: string,
  style: TextStyleSettings
): void {
  withSafeContext(ctx, (c) => {
    c.font = fontStr(style, 800, 24);
    const tw = c.measureText(label).width;
    const pw = Math.max(210, tw + 56);
    const ph = 48;
    const x = (W - pw) / 2;
    const y = 136;
    drawInkCard(c, x, y, pw, ph, 24, bg, P.ink, 3.5, 4);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, W / 2, y + ph / 2 + 1);
  });
}

function drawCloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc: number): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(sc, sc);
    c.fillStyle = 'rgba(255, 255, 255, 0.92)';
    c.strokeStyle = 'rgba(11, 47, 58, 0.14)';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(-44, 8, 28, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(-14, -12, 34, Math.PI, Math.PI * 1.9);
    c.arc(28, -4, 30, Math.PI * 1.15, Math.PI * 1.95);
    c.arc(54, 10, 24, Math.PI * 1.35, Math.PI * 0.5);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawParkTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  sc: number,
  foliageMain = '#4FA67A',
  foliageHi = '#73C699'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(x, groundY);
    c.scale(sc, sc);

    // Trunk
    c.fillStyle = '#8A5D3B';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    roundedRectPath(c, -18, -190, 36, 195, 10);
    c.fill();
    c.stroke();

    // Subtle bark highlight
    c.fillStyle = 'rgba(255,244,224,0.22)';
    roundedRectPath(c, -9, -172, 10, 155, 5);
    c.fill();

    // Layered canopy
    c.fillStyle = foliageMain;
    c.beginPath();
    c.arc(0, -238, 86, 0, Math.PI * 2);
    c.arc(-62, -195, 58, 0, Math.PI * 2);
    c.arc(64, -198, 60, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Sunlit inner puff
    c.fillStyle = foliageHi;
    c.beginPath();
    c.arc(-18, -262, 46, 0, Math.PI * 2);
    c.arc(34, -232, 34, 0, Math.PI * 2);
    c.fill();
  });
}

function drawDaisy(ctx: CanvasRenderingContext2D, x: number, y: number, r = 7): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      c.beginPath();
      c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.62, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(x, y, r * 0.55, 0, Math.PI * 2);
    c.fill();
  });
}

/**
 * Bright, family-friendly morning park backdrop (Vet Not V3.6 flat-vector palette).
 */
function drawMorningParkBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  floorY: number,
  opts?: { goldenHour?: boolean; coolScientific?: boolean; withBench?: boolean; panX?: number }
): void {
  const pan = opts?.panX ?? 0;
  withSafeContext(ctx, (c) => {
    // Sky gradient
    const sky = c.createLinearGradient(0, 0, 0, floorY);
    if (opts?.goldenHour) {
      sky.addColorStop(0, '#D8F1F0');
      sky.addColorStop(0.5, '#FBF3DC');
      sky.addColorStop(1, '#FDE8C4');
    } else if (opts?.coolScientific) {
      sky.addColorStop(0, '#D9EEF2');
      sky.addColorStop(0.65, '#EDF7F6');
      sky.addColorStop(1, '#F8F6EC');
    } else {
      sky.addColorStop(0, '#CDEBF0');
      sky.addColorStop(0.55, '#EAF7F5');
      sky.addColorStop(1, '#FFF8E7');
    }
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // Soft morning sun + beams (top right)
    const sunX = 910 - pan * 0.15;
    const sunY = 230;
    const sunGlow = c.createRadialGradient(sunX, sunY, 18, sunX, sunY, 310);
    sunGlow.addColorStop(0, opts?.goldenHour ? 'rgba(251, 191, 36, 0.55)' : 'rgba(255, 224, 130, 0.48)');
    sunGlow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    c.fillStyle = sunGlow;
    c.fillRect(0, 0, W, floorY);

    c.fillStyle = opts?.goldenHour ? '#FBBF24' : '#FDE68A';
    c.beginPath();
    c.arc(sunX, sunY, 54, 0, Math.PI * 2);
    c.fill();

    // Gently drifting clouds
    const drift = (t * 8) % (W + 320);
    drawCloud(c, ((210 + drift * 0.45) % (W + 260)) - 130, 290, 1.05);
    drawCloud(c, ((720 + drift * 0.3) % (W + 260)) - 130, 380, 0.78);
    drawCloud(c, ((460 + drift * 0.22) % (W + 260)) - 130, 235, 0.65);

    // Distant rolling park hill
    c.fillStyle = opts?.coolScientific ? '#B4D9CB' : '#B7E1C7';
    c.beginPath();
    c.moveTo(0, floorY);
    c.quadraticCurveTo(280 - pan * 0.25, floorY - 260, 590 - pan * 0.25, floorY - 175);
    c.quadraticCurveTo(860 - pan * 0.25, floorY - 105, W, floorY - 210);
    c.lineTo(W, floorY);
    c.closePath();
    c.fill();

    // Mid-ground rolling hill
    c.fillStyle = opts?.coolScientific ? '#8EC4AE' : '#8CCF9F';
    c.beginPath();
    c.moveTo(0, floorY - 90);
    c.quadraticCurveTo(240 - pan * 0.4, floorY - 175, 540 - pan * 0.4, floorY - 110);
    c.quadraticCurveTo(840 - pan * 0.4, floorY - 45, W, floorY - 130);
    c.lineTo(W, floorY);
    c.lineTo(0, floorY);
    c.closePath();
    c.fill();

    // Background trees
    drawParkTree(c, 118 - pan * 0.5, floorY - 105, 0.92, '#4BA07A', '#6EC498');
    drawParkTree(c, 955 - pan * 0.5, floorY - 112, 0.86, '#3D8E71', '#62B892');
    drawParkTree(c, 535 - pan * 0.35, floorY - 138, 0.58, '#5EB189', '#83D1AA');

    // Low wooden park fence along horizon
    const fenceY = floorY - 108;
    c.strokeStyle = 'rgba(11, 47, 58, 0.22)';
    c.fillStyle = '#EFE6D5';
    c.lineWidth = 2.5;
    c.fillRect(0, fenceY + 14, W, 8);
    c.fillRect(0, fenceY + 38, W, 8);
    for (let fx = -20 - (pan * 0.55) % 90; fx < W + 40; fx += 90) {
      roundedRectPath(c, fx, fenceY, 14, 62, 4);
      c.fill();
      c.stroke();
    }

    // Optional wooden park bench
    if (opts?.withBench) {
      const bx = 465 - pan * 0.6;
      const by = floorY - 76;
      c.fillStyle = '#4B6470';
      c.fillRect(bx + 18, by + 26, 10, 44);
      c.fillRect(bx + 152, by + 26, 10, 44);
      c.fillStyle = '#C48A5A';
      c.strokeStyle = P.ink;
      c.lineWidth = 3;
      roundedRectPath(c, bx, by - 14, 180, 18, 5);
      c.fill();
      c.stroke();
      roundedRectPath(c, bx, by + 10, 180, 18, 5);
      c.fill();
      c.stroke();
      roundedRectPath(c, bx - 6, by + 32, 192, 14, 5);
      c.fill();
      c.stroke();
    }

    // Main lush lawn ground
    const lawn = c.createLinearGradient(0, floorY - 60, 0, H);
    lawn.addColorStop(0, '#72C289');
    lawn.addColorStop(0.28, '#5CAE76');
    lawn.addColorStop(1, '#3D8359');
    c.fillStyle = lawn;
    c.fillRect(0, floorY - 62, W, H - (floorY - 62));

    // Horizon grass border
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, floorY - 62);
    c.lineTo(W, floorY - 62);
    c.stroke();

    // Warm sandy walking path on left/center
    const pathGrad = c.createLinearGradient(0, floorY - 40, 0, floorY + 260);
    pathGrad.addColorStop(0, '#F5E7CC');
    pathGrad.addColorStop(1, '#E6D0AC');
    c.fillStyle = pathGrad;
    c.beginPath();
    c.moveTo(0, floorY - 12);
    c.quadraticCurveTo(380, floorY - 30, 560, floorY + 35);
    c.quadraticCurveTo(640, floorY + 120, 480, H);
    c.lineTo(0, H);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(138, 93, 59, 0.25)';
    c.lineWidth = 3;
    c.stroke();

    // Subtle decorative daisies on grass
    drawDaisy(c, 648, floorY + 28, 6.5);
    drawDaisy(c, 920, floorY + 18, 7);
    drawDaisy(c, 845, floorY + 75, 5.5);
    drawDaisy(c, 128, floorY - 36, 5);
    drawDaisy(c, 710, floorY - 30, 5.5);

    // Darken lower subtitle strip softly for readability
    const subShade = c.createLinearGradient(0, 1280, 0, H);
    subShade.addColorStop(0, 'rgba(11, 47, 58, 0)');
    subShade.addColorStop(0.45, 'rgba(11, 47, 58, 0.22)');
    subShade.addColorStop(1, 'rgba(11, 47, 58, 0.42)');
    c.fillStyle = subShade;
    c.fillRect(0, 1280, W, H - 1280);

    renderSoftDirectionalLight(c, 180, -0.05, opts?.goldenHour ? 0.16 : 0.1);
  });
}

/**
 * Tasteful low park bush + grass blades used to keep squatting scenes 100% family-friendly.
 */
function drawNeatGrassBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);

    // Ground shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.18)';
    c.beginPath();
    c.ellipse(0, 8, 125, 18, 0, 0, Math.PI * 2);
    c.fill();

    // Back bush puffs
    c.fillStyle = '#3C8E64';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-108, 6);
    c.arc(-70, -18, 42, Math.PI * 0.85, Math.PI * 1.85);
    c.arc(-16, -42, 48, Math.PI * 1.05, Math.PI * 1.9);
    c.arc(44, -34, 44, Math.PI * 1.05, Math.PI * 1.92);
    c.arc(82, -14, 34, Math.PI * 1.15, Math.PI * 0.15);
    c.lineTo(108, 6);
    c.closePath();
    c.fill();
    c.stroke();

    // Front sunlit leaf puffs
    c.fillStyle = '#5CB983';
    c.beginPath();
    c.arc(-48, -12, 28, Math.PI, Math.PI * 2);
    c.arc(4, -22, 34, Math.PI, Math.PI * 2);
    c.arc(54, -10, 26, Math.PI, Math.PI * 2);
    c.closePath();
    c.fill();

    // Tiny decorative daisies on bush
    drawDaisy(c, -46, -24, 5.5);
    drawDaisy(c, 50, -20, 5.5);
    drawDaisy(c, 10, -40, 4.8);
  });
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  alpha = 1
): void {
  withSafeContext(ctx, (c) => {
    c.globalAlpha = clamp(alpha);
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = Math.max(2, size * 0.14);
    c.beginPath();
    c.moveTo(0, size * 0.35);
    c.bezierCurveTo(-size * 0.9, -size * 0.2, -size * 0.55, -size * 0.95, 0, -size * 0.38);
    c.bezierCurveTo(size * 0.55, -size * 0.95, size * 0.9, -size * 0.2, 0, size * 0.35);
    c.closePath();
    c.fill();
    c.stroke();
  });
}

function drawBoneIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.rotate(-0.22);
    c.scale(sc, sc);
    c.fillStyle = '#FFF6DE';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(-30, -10, 12, 0, Math.PI * 2);
    c.arc(-30, 10, 12, 0, Math.PI * 2);
    c.arc(30, -10, 12, 0, Math.PI * 2);
    c.arc(30, 10, 12, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillRect(-28, -9, 56, 18);
    c.beginPath();
    c.moveTo(-22, -9);
    c.lineTo(22, -9);
    c.moveTo(-22, 9);
    c.lineTo(22, 9);
    c.stroke();
  });
}

function drawShieldBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  fill: string,
  checkColor = '#FFFFFF'
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = fill;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -r);
    c.lineTo(r * 0.86, -r * 0.62);
    c.quadraticCurveTo(r * 0.86, r * 0.42, 0, r);
    c.quadraticCurveTo(-r * 0.86, r * 0.42, -r * 0.86, -r * 0.62);
    c.closePath();
    c.fill();
    c.stroke();

    c.strokeStyle = checkColor;
    c.lineWidth = Math.max(4, r * 0.16);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-r * 0.34, r * 0.02);
    c.lineTo(-r * 0.06, r * 0.3);
    c.lineTo(r * 0.38, -r * 0.24);
    c.stroke();
  });
}

// ============================================================================
// SCENE 1 — DP1_HOOK (0.00 – 3.77s)
// "Köpeğiniz tuvaletini yaparken gözünü sizden hiç ayırmıyor mu?"
// ============================================================================
function renderDP1Hook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 3.77);
  const cam = evaluateCamera(
    { type: 'pushIn', fromZoom: 1.0, toZoom: 1.07, fromPanY: 0, toPanY: -18 },
    sceneP,
    t
  );

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1245;
    drawMorningParkBackdrop(c, t, floorY, { withBench: true, panX: sceneP * 18 });

    // Owner on left holding leash, surprised by dog's intense gaze
    renderContactShadow(c, 285, floorY + 8, 92, 18, 0.24);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 285, floorY + 4, 1.04, 1, humanPose);

    // Curved leash from owner's hand to dog's collar
    const handX = 330;
    const handY = floorY - 135 + Math.sin(t * 2.1) * 3;
    const collarX = 724;
    const collarY = floorY - 88 + Math.sin(t * 2.5) * 2;
    c.save();
    c.strokeStyle = P.ink;
    c.lineWidth = 10;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(handX, handY);
    c.quadraticCurveTo(530, floorY - 22, collarX, collarY);
    c.stroke();
    c.strokeStyle = '#E05A4F';
    c.lineWidth = 5;
    c.stroke();
    c.restore();

    // Cute dog behind neat low park bush (tasteful squatting silhouette, zero gross details)
    renderContactShadow(c, 775, floorY + 12, 110, 18, 0.2);
    const dogPose = evaluateDogMotion('sitCalm', t, 'curiosity', { lookX: -0.95, lookY: -0.55 });
    withSafeContext(c, (dc) => {
      dc.translate(0, 18); // Slightly lower tucked posture behind bush
      drawAnimatedVetNotDog(dc, 770, floorY, 1.02, -1, dogPose);
    });
    // Low manicured bush covers lower hindquarters & paws tastefully
    drawNeatGrassBush(c, 804, floorY + 26, 1.06);

    // Golden dashed eye-contact gaze line between dog and owner
    const eyeDogX = 716;
    const eyeDogY = floorY - 128;
    const eyeHumX = 318;
    const eyeHumY = floorY - 246;
    const lineReveal = easeOut(clamp(sceneP * 2.2));
    const curX = lerp(eyeDogX, eyeHumX, lineReveal);
    const curY = lerp(eyeDogY, eyeHumY, lineReveal);

    c.save();
    c.setLineDash([16, 14]);
    c.lineDashOffset = -t * 58;
    c.strokeStyle = P.gold;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(eyeDogX, eyeDogY);
    c.lineTo(curX, curY);
    c.stroke();
    c.setLineDash([]);

    // Soft focus rings on dog's gaze
    const ringPulse = 1 + Math.sin(t * 6) * 0.14;
    c.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    c.lineWidth = 4;
    c.beginPath();
    c.arc(eyeDogX, eyeDogY, 24 * ringPulse, 0, Math.PI * 2);
    c.stroke();
    c.restore();

    // Bouncing "?" curiosity badge floating along the gaze line
    const qScale = backOut(clamp((sceneP - 0.08) * 3.2));
    const qBob = Math.sin(t * 4.5) * 9;
    withSafeContext(c, (qc) => {
      qc.translate(532, 855 + qBob);
      qc.scale(qScale, qScale);
      drawInkCard(qc, -56, -56, 112, 112, 56, P.gold, P.ink, 5, 7);
      qc.fillStyle = P.ink;
      qc.font = fontStr(style, 900, 68);
      qc.textAlign = 'center';
      qc.textBaseline = 'middle';
      qc.fillText('?', 0, 3);
    });

    // Small comic eye-sparkle near owner
    const spAlpha = 0.6 + 0.4 * Math.sin(t * 5);
    withSafeContext(c, (sc) => {
      sc.globalAlpha = spAlpha;
      sc.strokeStyle = P.teal;
      sc.lineWidth = 5;
      sc.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = -2.35 + i * 0.35;
        sc.beginPath();
        sc.moveTo(255 + Math.cos(a) * 36, floorY - 282 + Math.sin(a) * 36);
        sc.lineTo(255 + Math.cos(a) * 58, floorY - 282 + Math.sin(a) * 58);
        sc.stroke();
      }
    });
  });

  // First-frame hook headline card (top safe area)
  const cardPop = backOut(clamp(sceneP * 3.8 + 0.15));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 342);
    c.scale(cardPop, cardPop);
    drawInkCard(c, -415, -86, 830, 172, 30, '#FFFFFF', P.ink, 5, 9);
    c.fillStyle = P.teal;
    c.font = fontStr(style, 900, 32);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('YÜRÜYÜŞTEKİ O MEŞHUR BAKIŞ', 0, -34);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 50);
    c.fillText('Neden Gözünü Ayırmıyor?', 0, 26);
  });

  drawTopSceneTag(ctx, 'SABAH YÜRÜYÜŞÜ', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 2 — DP2_CURIOSITY (3.77 – 7.29s)
// "Bu garip değil; arkasında üç doğal neden var."
// ============================================================================
function renderDP2Curiosity(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 3.77) / (7.29 - 3.77));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.04 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1265;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 220, 255, 310, { arched: true, withCurtains: true });
    renderWindowLight(c, 872, 520, 320, 740, 0.12);
    drawPlantAsset(c, 130, floorY, 0.92);
    drawRugAsset(c, W / 2, floorY + 22, 340, 42);

    // Header pill
    const hPop = backOut(clamp(sceneP * 3.5));
    withSafeContext(c, (hc) => {
      hc.translate(W / 2, 290);
      hc.scale(hPop, hPop);
      drawInkCard(hc, -390, -58, 780, 116, 28, P.gold, P.ink, 5, 8);
      hc.fillStyle = P.ink;
      hc.font = fontStr(style, 900, 42);
      hc.textAlign = 'center';
      hc.textBaseline = 'middle';
      hc.fillText('GARİP DEĞİL · 3 DOĞAL NEDEN', 0, 2);
    });

    // Three staggered numbered reason cards
    const items = [
      {
        num: '1',
        title: 'Savunmasızlık & Güven',
        sub: 'Çömelirken çevreyi sizinle kontrol eder',
        badgeBg: P.teal,
        delay: 0.14,
      },
      {
        num: '2',
        title: 'Tepkinizi Okumak',
        sub: 'Sakin duruşunuzdan güven sinyali alır',
        badgeBg: '#2E8B57',
        delay: 0.34,
      },
      {
        num: '3',
        title: 'Öğrenilmiş Alışkanlık',
        sub: 'Yavruluktaki övgü ve ödül beklentisi',
        badgeBg: '#D97706',
        delay: 0.54,
      },
    ];

    items.forEach((it, i) => {
      const p = clamp((sceneP - it.delay) / 0.28);
      const sc = backOut(p);
      if (p <= 0.01) return;
      const cy = 472 + i * 168;
      withSafeContext(c, (ic) => {
        ic.translate(W / 2, cy);
        ic.scale(sc, sc);
        drawInkCard(ic, -415, -66, 830, 132, 26, '#FFFFFF', P.ink, 4.5, 7);

        // Number circle
        drawInkCard(ic, -382, -40, 80, 80, 40, it.badgeBg, P.ink, 4, 3);
        ic.fillStyle = '#FFFFFF';
        ic.font = fontStr(style, 900, 42);
        ic.textAlign = 'center';
        ic.textBaseline = 'middle';
        ic.fillText(it.num, -342, 2);

        // Text
        ic.textAlign = 'left';
        ic.fillStyle = P.ink;
        ic.font = fontStr(style, 900, 36);
        ic.fillText(it.title, -276, -16);
        ic.fillStyle = '#3B5C66';
        ic.font = fontStr(style, 600, 26);
        ic.fillText(it.sub, -276, 26);
      });
    });

    // Cute curious dog tilting head at bottom center
    renderContactShadow(c, W / 2, floorY + 8, 128, 22, 0.22);
    const dogPose = evaluateDogMotion('headTilt', t, 'curiosity', { lookX: 0.1, lookY: -0.7 });
    drawAnimatedVetNotDog(c, W / 2, floorY, 1.12, 1, dogPose);
  });

  if (t < 4.12) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 3.77) / 0.35), P.cream, 0.45);
  }
  drawTopSceneTag(ctx, 'BİLİMSEL AÇIKLAMA', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — DP3_VULNERABILITY (7.29 – 12.87s)
// "İlki savunmasızlık ve güven. Çömeldiği anda kendini daha korumasız hisseder;"
// ============================================================================
function renderDP3Vulnerability(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 7.29) / (12.87 - 7.29));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.06 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1260;
    drawMorningParkBackdrop(c, t, floorY, { coolScientific: true, panX: sceneP * 14 });

    // Scientific 360° vulnerability radar card
    const cardX = 95;
    const cardY = 238;
    const cardW = 890;
    const cardH = 620;
    drawInkCard(c, cardX, cardY, cardW, cardH, 32, '#FFFFFF', P.ink, 5, 9);

    // Card header bar
    drawInkCard(c, cardX + 24, cardY + 22, cardW - 48, 70, 18, P.navy, P.ink, 3.5, 0);
    c.fillStyle = P.gold;
    c.font = fontStr(style, 900, 30);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('1. NEDEN · 360° ÇEVRE TARAMASI', W / 2, cardY + 58);

    // Radar center
    const rx = W / 2;
    const ry = cardY + 345;
    const maxR = 192;

    // Concentric rings
    [maxR, maxR * 0.68, maxR * 0.36].forEach((rr, idx) => {
      c.fillStyle = idx === 0 ? '#EBF7F6' : idx === 1 ? '#D6EFEA' : '#BFE6DE';
      c.beginPath();
      c.arc(rx, ry, rr, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(15, 118, 110, 0.35)';
      c.lineWidth = 2.5;
      c.setLineDash(idx === 1 ? [8, 8] : []);
      c.stroke();
      c.setLineDash([]);
    });

    // Crosshairs
    c.strokeStyle = 'rgba(15, 118, 110, 0.28)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(rx - maxR, ry);
    c.lineTo(rx + maxR, ry);
    c.moveTo(rx, ry - maxR);
    c.lineTo(rx, ry + maxR);
    c.stroke();

    // Rotating radar sweep cone
    const sweepAngle = t * 1.9;
    c.save();
    c.translate(rx, ry);
    c.rotate(sweepAngle);
    const sweepGrad = c.createRadialGradient(0, 0, 10, 0, 0, maxR);
    sweepGrad.addColorStop(0, 'rgba(15, 118, 110, 0.42)');
    sweepGrad.addColorStop(1, 'rgba(15, 118, 110, 0.05)');
    c.fillStyle = sweepGrad;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, maxR, -0.52, 0.12);
    c.closePath();
    c.fill();
    c.strokeStyle = P.teal;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(maxR * Math.cos(0.12), maxR * Math.sin(0.12));
    c.stroke();
    c.restore();

    // Restricted mobility amber arc around center
    c.save();
    c.strokeStyle = '#E05A4F';
    c.lineWidth = 10;
    c.setLineDash([14, 10]);
    c.beginPath();
    c.arc(rx, ry, 72, 0, Math.PI * 2 * easeOut(clamp(sceneP * 1.8)));
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // Center paw/dog icon badge
    drawInkCard(c, rx - 38, ry - 38, 76, 76, 38, P.gold, P.ink, 4, 3);
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(rx, ry + 8, 16, 13, 0, 0, Math.PI * 2);
    c.fill();
    [-16, -6, 6, 16].forEach((ox, idx) => {
      c.beginPath();
      c.arc(rx + ox, ry - 10 - (idx === 1 || idx === 2 ? 5 : 0), 5.5, 0, Math.PI * 2);
      c.fill();
    });

    // Animated alert pings on perimeter
    const pings = [
      { a: -2.45, label: 'SES?' },
      { a: -0.58, label: 'HAREKET?' },
      { a: 0.72, label: 'KOKU?' },
    ];
    pings.forEach((pg, idx) => {
      const px = rx + Math.cos(pg.a) * (maxR - 22);
      const py = ry + Math.sin(pg.a) * (maxR - 22);
      const pulse = (t * 1.4 + idx * 0.35) % 1;
      c.strokeStyle = `rgba(224, 90, 79, ${(1 - pulse) * 0.85})`;
      c.lineWidth = 3.5;
      c.beginPath();
      c.arc(px, py, 10 + pulse * 24, 0, Math.PI * 2);
      c.stroke();

      c.fillStyle = '#E05A4F';
      c.beginPath();
      c.arc(px, py, 9, 0, Math.PI * 2);
      c.fill();

      const lx = rx + Math.cos(pg.a) * (maxR + 68);
      const ly = ry + Math.sin(pg.a) * (maxR + 30);
      drawInkCard(c, lx - 66, ly - 18, 132, 36, 12, '#FEF2F2', '#E05A4F', 2.5, 0);
      c.fillStyle = '#B91C1C';
      c.font = fontStr(style, 800, 19);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(pg.label, lx, ly + 1);
    });

    // Bottom legend inside card
    drawInkCard(c, cardX + 75, cardY + cardH - 68, cardW - 150, 48, 16, '#FFF7E0', P.ink, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 24);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Çömelme anında kaçış & hareket hızı düşer', W / 2, cardY + cardH - 43);

    // Alert dog scanning left & right behind soft grass tuft
    const scanX = Math.sin(t * 2.4) * 0.85;
    renderContactShadow(c, W / 2, floorY + 10, 118, 20, 0.22);
    const dogPose = evaluateDogMotion('alertSit', t, 'alert', { lookX: scanX, lookY: -0.25 });
    drawAnimatedVetNotDog(c, W / 2, floorY + 6, 1.06, 1, dogPose);
    drawNeatGrassBush(c, W / 2 - 42, floorY + 26, 0.92);
  });

  if (t < 7.64) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 7.29) / 0.35), P.teal, 0.35);
  }
  drawTopSceneTag(ctx, '1. SAVUNMASIZLIK & GÜVEN', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — DP4_GUARD_CHECK (12.87 – 16.23s)
// "bu yüzden çevrede tehlike var mı diye sizi gözetler."
// ============================================================================
function renderDP4GuardCheck(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 12.87) / (16.23 - 12.87));
  const cam = evaluateCamera(
    { type: 'pan', fromPanX: -12, toPanX: 14, fromZoom: 1.02, toZoom: 1.05 },
    sceneP,
    t
  );

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1255;
    drawMorningParkBackdrop(c, t, floorY, { withBench: false, panX: sceneP * 26 });

    // Top diagram strip: Guard shield vs distant park noise
    drawInkCard(c, 110, 260, 860, 215, 28, '#FFFFFF', P.ink, 4.5, 8);
    drawShieldBadge(c, 222, 368, 56, P.teal);
    c.fillStyle = P.ink;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.font = fontStr(style, 900, 34);
    c.fillText('SİZ = GÜVENLİ NÖBETÇİ', 306, 332);
    c.fillStyle = '#3B5C66';
    c.font = fontStr(style, 600, 25);
    c.fillText('Sürü içgüdüsüyle çevreyi sizin', 306, 378);
    c.fillText('tepkileriniz üzerinden kontrol eder.', 306, 412);

    // Subtle external sound-wave icon top-right inside park sky
    const distAlpha = 0.72 + 0.2 * Math.sin(t * 5);
    withSafeContext(c, (dc) => {
      dc.globalAlpha = distAlpha;
      drawInkCard(dc, 760, 565, 225, 118, 22, '#FEF2F2', '#E05A4F', 3.5, 5);
      dc.strokeStyle = '#E05A4F';
      dc.lineWidth = 4;
      dc.lineCap = 'round';
      for (let i = 1; i <= 3; i++) {
        dc.beginPath();
        dc.arc(816, 624, i * 13, -0.7, 0.7);
        dc.stroke();
      }
      dc.fillStyle = '#B91C1C';
      dc.font = fontStr(style, 800, 21);
      dc.textAlign = 'left';
      dc.textBaseline = 'middle';
      dc.fillText('DIŞ SES', 874, 610);
      dc.font = fontStr(style, 600, 18);
      dc.fillText('BİSİKLET', 874, 638);
    });

    // Protective glowing aura behind calm owner
    const auraR = 235 + Math.sin(t * 3.2) * 10;
    const aura = c.createRadialGradient(290, floorY - 220, 40, 290, floorY - 220, auraR);
    aura.addColorStop(0, 'rgba(15, 118, 110, 0.24)');
    aura.addColorStop(1, 'rgba(15, 118, 110, 0)');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(290, floorY - 220, auraR, 0, Math.PI * 2);
    c.fill();

    // Owner standing calm & observant
    renderContactShadow(c, 290, floorY + 8, 92, 18, 0.24);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'relaxed');
    drawAnimatedVetNotHuman(c, 290, floorY + 4, 1.06, 1, humanPose);

    // Floating shield pill above owner
    drawInkCard(c, 160, floorY - 372, 260, 54, 27, '#0F766E', P.ink, 3.5, 4);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 24);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('✓ GÜVENDEYİZ', 290, floorY - 344);

    // Dog looking up toward owner behind neat bush
    renderContactShadow(c, 770, floorY + 12, 110, 18, 0.2);
    const dogPose = evaluateDogMotion('watchTrack', t, 'curiosity', { lookX: -0.95, lookY: -0.5 });
    withSafeContext(c, (dc) => {
      dc.translate(0, 14);
      drawAnimatedVetNotDog(dc, 765, floorY, 1.02, -1, dogPose);
    });
    drawNeatGrassBush(c, 800, floorY + 26, 1.04);

    // Glowing teal dashed link from dog to owner + shield mid-badge
    c.save();
    c.setLineDash([16, 12]);
    c.lineDashOffset = -t * 62;
    c.strokeStyle = P.teal;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(714, floorY - 128);
    c.quadraticCurveTo(525, floorY - 260, 336, floorY - 246);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    const sPop = backOut(clamp(sceneP * 2.8));
    withSafeContext(c, (sc) => {
      sc.translate(534, floorY - 224);
      sc.scale(sPop, sPop);
      drawShieldBadge(sc, 0, 0, 42, P.gold, P.ink);
    });
  });

  if (t < 13.2) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 12.87) / 0.33), P.cream, 0.35);
  }
  drawTopSceneTag(ctx, 'SÜRÜ KORUMA İÇGÜDÜSÜ', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — DP5_SOCIAL_REF (16.23 – 22.18s)
// "İkincisi sizin tepkinizi okumak. Sakin duruşunuz ona güvende olduğunu hissettirir."
// ============================================================================
function renderDP5SocialRef(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 16.23) / (22.18 - 16.23));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.045 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1258;
    drawMorningParkBackdrop(c, t, floorY, { goldenHour: false, panX: sceneP * 10 });

    // Main Social Referencing Scientific Card
    const cx = 86;
    const cy = 240;
    const cw = 908;
    const ch = 560;
    drawInkCard(c, cx, cy, cw, ch, 32, '#FFFFFF', P.ink, 5, 9);

    drawInkCard(c, cx + 24, cy + 22, cw - 48, 68, 18, '#2E8B57', P.ink, 3.5, 0);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 29);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('2. NEDEN · SOSYAL REFERANS (TEPKİ OKUMA)', W / 2, cy + 56);

    // Left sub-card: Calm Owner Face Icon
    drawInkCard(c, cx + 36, cy + 122, 330, 316, 24, '#F0FDF4', P.ink, 3.5, 4);
    const fx = cx + 201;
    const fy = cy + 250;
    c.fillStyle = '#FCD9B6';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(fx, fy, 74, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Hair arc
    c.fillStyle = '#5B3A29';
    c.beginPath();
    c.arc(fx, fy - 14, 75, Math.PI * 1.05, Math.PI * 1.95);
    c.closePath();
    c.fill();
    c.stroke();
    // Relaxed smiling eyes
    c.strokeStyle = P.ink;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(fx - 26, fy - 2, 11, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    c.beginPath();
    c.arc(fx + 26, fy - 2, 11, Math.PI * 1.1, Math.PI * 1.9);
    c.stroke();
    // Warm smile
    c.beginPath();
    c.arc(fx, fy + 16, 22, 0.2, Math.PI - 0.2);
    c.stroke();
    // Blush
    c.fillStyle = 'rgba(244, 114, 182, 0.32)';
    c.beginPath();
    c.ellipse(fx - 40, fy + 14, 12, 7, 0, 0, Math.PI * 2);
    c.ellipse(fx + 40, fy + 14, 12, 7, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 27);
    c.textAlign = 'center';
    c.fillText('SAKİN DURUŞ', fx, cy + 368);
    c.fillStyle = '#2E8B57';
    c.font = fontStr(style, 700, 21);
    c.fillText('Yumuşak yüz & ses', fx, cy + 402);

    // Animated chevron arrows in center
    for (let i = 0; i < 3; i++) {
      const wave = clamp(Math.sin(t * 5 - i * 0.9) * 0.5 + 0.5);
      const ax = cx + 412 + i * 32;
      const ay = cy + 280;
      c.strokeStyle = `rgba(15, 118, 110, ${0.35 + wave * 0.65})`;
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(ax - 12, ay - 22);
      c.lineTo(ax + 12, ay);
      c.lineTo(ax - 12, ay + 22);
      c.stroke();
    }

    // Right sub-card: Dog Stress / Calmness Meter dropping to calm green
    drawInkCard(c, cx + 528, cy + 122, 344, 316, 24, '#F8FAFC', P.ink, 3.5, 4);
    const calmP = easeOut(clamp((sceneP - 0.12) / 0.62));
    const rx = cx + 700;

    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 24);
    c.textAlign = 'center';
    c.fillText('KÖPEK STRES SEVİYESİ', rx, cy + 162);

    // Meter bar background
    const barX = cx + 566;
    const barY = cy + 196;
    const barW = 268;
    const barH = 38;
    drawInkCard(c, barX, barY, barW, barH, 19, '#E2E8F0', P.ink, 3, 0);

    // Animated meter fill shrinking from amber (82%) to calm emerald (24%)
    const fillFrac = lerp(0.82, 0.24, calmP);
    const barColor = calmP < 0.45 ? '#F59E0B' : '#10B981';
    c.fillStyle = barColor;
    roundedRectPath(c, barX + 4, barY + 4, (barW - 8) * fillFrac, barH - 8, 15);
    c.fill();

    // Live calming heartbeat / ECG line
    const ecgY = cy + 300;
    c.strokeStyle = barColor;
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    const freq = lerp(0.085, 0.042, calmP);
    const amp = lerp(28, 13, calmP);
    for (let px = 0; px <= 264; px += 4) {
      const phase = (px * freq - t * lerp(5.2, 2.8, calmP)) % (Math.PI * 2);
      const spike = Math.abs(phase) < 0.45 ? Math.sin(phase * 7) * amp : Math.sin(phase * 2) * 3;
      const gx = barX + 2 + px;
      const gy = ecgY - spike;
      if (px === 0) c.moveTo(gx, gy);
      else c.lineTo(gx, gy);
    }
    c.stroke();

    // Status pill inside right sub-card
    const isCalm = calmP > 0.55;
    drawInkCard(
      c,
      rx - 108,
      cy + 362,
      216,
      50,
      25,
      isCalm ? '#10B981' : '#F59E0B',
      P.ink,
      3,
      0
    );
    c.fillStyle = isCalm ? '#FFFFFF' : P.ink;
    c.font = fontStr(style, 900, 23);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isCalm ? '✓ RAHATLADI' : 'TETİKTE...', rx, cy + 388);

    // Bottom caption inside main card
    drawInkCard(c, cx + 68, cy + ch - 82, cw - 136, 54, 18, '#E6F4F1', P.ink, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 24);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('Köpekler yüz ifadenizi ve beden dilinizi aktif okur', W / 2, cy + ch - 54);

    // Characters below: calm smiling owner & relaxed seated dog
    renderContactShadow(c, 335, floorY + 8, 92, 18, 0.22);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 335, floorY + 4, 1.0, 1, humanPose);

    renderContactShadow(c, 735, floorY + 10, 114, 18, 0.22);
    const dogPose = evaluateDogMotion('sitCalm', t, isCalm ? 'relaxed' : 'curiosity', {
      lookX: -0.8,
      lookY: -0.35,
    });
    drawAnimatedVetNotDog(c, 735, floorY, 1.04, -1, dogPose);

    if (isCalm) {
      const hFloat = Math.sin(t * 3.8) * 10;
      drawHeart(c, 540, floorY - 260 + hFloat, 26, '#F472B6', clamp((calmP - 0.55) * 3));
    }
  });

  if (t < 16.58) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 16.23) / 0.35), P.cream, 0.35);
  }
  drawTopSceneTag(ctx, '2. TEPKİNİZİ OKUMAK', '#2E8B57', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — DP6_HABIT_REWARD (22.18 – 29.14s)
// "Üçüncüsü öğrenilmiş alışkanlık. Yavruluktan beri övgü veya ödül aldığı için sizden onay bekler."
// ============================================================================
function renderDP6HabitReward(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 22.18) / (29.14 - 22.18));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1265;
    drawMorningParkBackdrop(c, t, floorY, { goldenHour: true, panX: sceneP * 14 });

    // Soft golden bokeh circles
    for (let i = 0; i < 6; i++) {
      const bx = 140 + i * 165;
      const by = 290 + Math.sin(t * 1.1 + i * 1.4) * 35;
      c.fillStyle = 'rgba(255, 250, 230, 0.32)';
      c.beginPath();
      c.arc(bx, by, 28 + (i % 3) * 12, 0, Math.PI * 2);
      c.fill();
    }

    // Header card
    drawInkCard(c, 130, 238, 820, 96, 26, '#D97706', P.ink, 4.5, 7);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 34);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('YAVRULUK EĞİTİMİ & POZİTİF ONAY', W / 2, 287);

    // 3 flashback reward cards
    const cards = [
      { title: '“AFERİN!”', sub: 'Sözlü Övgü', bg: '#FEF3C7', accent: '#D97706', delay: 0.03, kind: 'speech' as const },
      { title: 'ÖDÜL MAMASI', sub: 'Lezzetli Pekiştirme', bg: '#E6F4F1', accent: P.teal, delay: 0.22, kind: 'bone' as const },
      { title: 'SEVGİ & İLGİ', sub: 'Onay & Okşama', bg: '#FCE7F3', accent: '#DB2777', delay: 0.41, kind: 'heart' as const },
    ];

    cards.forEach((cd, idx) => {
      const p = clamp((sceneP - cd.delay) / 0.25);
      if (p <= 0.01) return;
      const sc = backOut(p);
      const colX = 210 + idx * 330;
      const cardY = 560 + Math.sin(t * 2.5 + idx) * 6;
      withSafeContext(c, (cc) => {
        cc.translate(colX, cardY);
        cc.scale(sc, sc);
        drawInkCard(cc, -148, -172, 296, 344, 28, '#FFFFFF', P.ink, 4.5, 8);
        drawInkCard(cc, -124, -146, 248, 178, 22, cd.bg, cd.accent, 3, 0);

        if (cd.kind === 'speech') {
          drawInkCard(cc, -86, -102, 172, 84, 22, P.gold, P.ink, 3.5, 3);
          cc.fillStyle = P.ink;
          cc.font = fontStr(style, 900, 30);
          cc.textAlign = 'center';
          cc.textBaseline = 'middle';
          cc.fillText('AFERİN!', 0, -59);
        } else if (cd.kind === 'bone') {
          drawBoneIcon(cc, 0, -56, 1.42);
        } else {
          drawHeart(cc, 0, -48, 56, '#EC4899', 1);
        }

        cc.fillStyle = P.ink;
        cc.font = fontStr(style, 900, 27);
        cc.textAlign = 'center';
        cc.textBaseline = 'middle';
        cc.fillText(cd.title, 0, 74);

        cc.fillStyle = '#3B5C66';
        cc.font = fontStr(style, 600, 21);
        cc.fillText(cd.sub, 0, 114);
      });
    });

    // Bottom approval pill
    const pillPop = backOut(clamp((sceneP - 0.6) / 0.25));
    if (pillPop > 0.02) {
      withSafeContext(c, (pc) => {
        pc.translate(W / 2, 812);
        pc.scale(pillPop, pillPop);
        drawInkCard(pc, -290, -34, 580, 68, 34, P.gold, P.ink, 4, 5);
        pc.fillStyle = P.ink;
        pc.font = fontStr(style, 900, 28);
        pc.textAlign = 'center';
        pc.textBaseline = 'middle';
        pc.fillText('★  “DOĞRU YAPTIM MI?” BAKIŞI', 0, 1);
      });
    }

    // Happy proud dog wagging tail
    renderContactShadow(c, W / 2, floorY + 10, 132, 22, 0.24);
    const dogPose = evaluateDogMotion('happyWag', t, 'happiness', { lookX: 0.05, lookY: -0.55 });
    drawAnimatedVetNotDog(c, W / 2, floorY, 1.14, 1, dogPose);
  });

  if (t < 22.52) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 22.18) / 0.34), '#FFF7E0', 0.4);
  }
  drawTopSceneTag(ctx, '3. ÖĞRENİLMİŞ ALIŞKANLIK', '#D97706', '#FFFFFF', style);
}

// ============================================================================
// SCENE 7 — DP7_PAYOFF (29.14 – 32.46s)
// "Yani o bakış, size duyduğu güvenin işaretidir."
// ============================================================================
function renderDP7Payoff(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 29.14) / (32.46 - 29.14));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1255;
    drawMorningParkBackdrop(c, t, floorY, { goldenHour: true, withBench: true });

    // Golden payoff summary card
    const pop = backOut(clamp(sceneP * 3.0 + 0.1));
    withSafeContext(c, (sc) => {
      sc.translate(W / 2, 470);
      sc.scale(pop, pop);
      drawInkCard(sc, -430, -210, 860, 420, 34, '#FFFFFF', P.ink, 5, 10);

      // Top ribbon
      drawInkCard(sc, -270, -172, 540, 62, 31, P.teal, P.ink, 3.5, 0);
      sc.fillStyle = '#FFFFFF';
      sc.font = fontStr(style, 900, 28);
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillText('ÖZETLE · GARİP DEĞİL!', 0, -140);

      // Big headline
      sc.fillStyle = P.ink;
      sc.font = fontStr(style, 900, 46);
      sc.fillText('Size Duyduğu Güvenin', 0, -34);
      sc.fillStyle = P.teal;
      sc.font = fontStr(style, 900, 48);
      sc.fillText('En Net İşareti!', 0, 28);

      // Two clean summary pills (ALWAYS reset fillStyle after drawInkCard!)
      drawInkCard(sc, -366, 94, 342, 74, 37, '#10B981', P.ink, 3.5, 4);
      sc.fillStyle = '#FFFFFF';
      sc.font = fontStr(style, 900, 27);
      sc.fillText('✓  GÜVEN & BAĞ', -195, 132);

      drawInkCard(sc, 24, 94, 342, 74, 37, P.gold, P.ink, 3.5, 4);
      sc.fillStyle = P.ink;
      sc.font = fontStr(style, 900, 27);
      sc.fillText('✓  DOĞAL İÇGÜDÜ', 195, 132);
    });

    // Happy owner + joyful wagging dog side by side
    renderContactShadow(c, 355, floorY + 8, 96, 18, 0.24);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 355, floorY + 4, 1.04, 1, humanPose);

    renderContactShadow(c, 710, floorY + 10, 124, 20, 0.24);
    const dogPose = evaluateDogMotion('happyWag', t, 'happiness', { lookX: -0.75, lookY: -0.45 });
    drawAnimatedVetNotDog(c, 710, floorY, 1.1, -1, dogPose);

    // Rising celebratory hearts between owner and dog
    for (let i = 0; i < 4; i++) {
      const hp = (sceneP * 1.4 + i * 0.24) % 1;
      const hx = 528 + Math.sin(hp * Math.PI * 2 + i) * 34;
      const hy = lerp(floorY - 190, floorY - 430, hp);
      const alpha = Math.sin(hp * Math.PI);
      drawHeart(c, hx, hy, 22 + (i % 2) * 8, i % 2 === 0 ? '#F43F5E' : P.gold, alpha);
    }
  });

  if (t < 29.48) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 29.14) / 0.34), '#FFF7E0', 0.38);
  }
  drawTopSceneTag(ctx, 'GÜVEN & BAĞ', '#10B981', '#FFFFFF', style);
}

// ============================================================================
// SCENE 8 — DP8_CLINICAL_NOTE (32.46 – 37.8775s)
// "Ancak aşırı ıkınma, ağrı ya da dışkıda kan görürseniz veteriner hekime başvurun."
// ============================================================================
function renderDP8ClinicalNote(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 37.8775 - 32.46;
  const sceneP = clamp((t - 32.46) / sceneDur);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.03 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY, wainscoting: true });
    drawClinicCabinetAsset(c, 62, floorY - 220, 240, 148);
    drawWallFrameAsset(c, 815, 250, 175, 130, P.teal);
    drawPlantAsset(c, 955, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 20, 360, 42);

    // Clinical warning card (red medical cross accent)
    const cx = 105;
    const cy = 236;
    const cw = 870;
    const ch = 490;
    drawInkCard(c, cx, cy, cw, ch, 30, '#FFFFFF', '#DC2626', 5, 9);

    // Header bar
    drawInkCard(c, cx + 22, cy + 22, cw - 44, 78, 20, '#FEF2F2', '#DC2626', 3, 0);
    // Medical cross badge
    drawInkCard(c, cx + 44, cy + 35, 52, 52, 14, '#DC2626', P.ink, 2.5, 0);
    c.fillStyle = '#FFFFFF';
    c.fillRect(cx + 64, cy + 46, 12, 30);
    c.fillRect(cx + 55, cy + 55, 30, 12);

    c.fillStyle = '#991B1B';
    c.font = fontStr(style, 900, 34);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('NE ZAMAN VETERİNER HEKİM?', cx + 118, cy + 62);

    // 3 synced symptom warning rows
    const signs = [
      { text: 'Aşırı ıkınma veya zorlanma', revealT: 32.46 },
      { text: 'Ağrı belirtisi veya inleme', revealT: 33.95 },
      { text: 'Dışkıda kan veya mukus', revealT: 34.85 },
    ];
    signs.forEach((sg, idx) => {
      const p = easeOut(clamp((t - sg.revealT) / 0.35));
      const ry = cy + 162 + idx * 102;
      withSafeContext(c, (rc) => {
        rc.globalAlpha = Math.max(0.28, p);
        drawInkCard(
          rc,
          cx + 42,
          ry - 38,
          cw - 84,
          76,
          18,
          p > 0.7 ? '#FFF5F5' : '#F8FAFC',
          p > 0.7 ? '#DC2626' : '#CBD5E1',
          3,
          3
        );
        rc.fillStyle = '#DC2626';
        rc.beginPath();
        rc.arc(cx + 88, ry, 18, 0, Math.PI * 2);
        rc.fill();
        rc.fillStyle = '#FFFFFF';
        rc.font = fontStr(style, 900, 24);
        rc.textAlign = 'center';
        rc.textBaseline = 'middle';
        rc.fillText('!', cx + 88, ry + 1);

        rc.fillStyle = P.ink;
        rc.font = fontStr(style, 800, 32);
        rc.textAlign = 'left';
        rc.fillText(sg.text, cx + 128, ry + 1);
      });
    });

    // Vet + calm seated dog cleanly above subtitle safe zone
    renderContactShadow(c, 355, floorY + 8, 102, 18, 0.24);
    drawAnimatedVetNotVet(c, 355, floorY, 1.04, t);

    renderContactShadow(c, 735, floorY + 10, 118, 20, 0.24);
    const dogPose = evaluateDogMotion('sitCalm', t, 'relaxed', { lookX: -0.7, lookY: -0.35 });
    drawAnimatedVetNotDog(c, 735, floorY, 0.98, -1, dogPose);
  });

  // Footer clinical disclaimer strip (below subtitle safe zone)
  withSafeContext(ctx, (c) => {
    drawInkCard(c, 92, 1656, W - 184, 58, 16, 'rgba(11, 47, 58, 0.92)', P.gold, 2.5, 0);
    c.fillStyle = '#FFF8E6';
    c.font = fontStr(style, 600, 21);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(
      'Genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize danışın.',
      W / 2,
      1685
    );
  });

  // Gentle loop bridge in final 0.35s
  if (sceneP > 0.93) {
    const lp = clamp((sceneP - 0.93) / 0.07);
    ctx.save();
    ctx.fillStyle = '#EAF7F5';
    ctx.globalAlpha = lp * 0.42;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 32.82) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 32.46) / 0.36), P.cream, 0.4);
  }
  drawTopSceneTag(ctx, 'ÖNEMLİ HATIRLATMA', P.gold, P.ink, style);
}

export function renderDogPoopWatchScene(
  ctx: CanvasRenderingContext2D,
  sceneId: DogPoopWatchSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'DP1_HOOK':
      renderDP1Hook(ctx, progress, t, style);
      break;
    case 'DP2_CURIOSITY':
      renderDP2Curiosity(ctx, progress, t, style);
      break;
    case 'DP3_VULNERABILITY':
      renderDP3Vulnerability(ctx, progress, t, style);
      break;
    case 'DP4_GUARD_CHECK':
      renderDP4GuardCheck(ctx, progress, t, style);
      break;
    case 'DP5_SOCIAL_REF':
      renderDP5SocialRef(ctx, progress, t, style);
      break;
    case 'DP6_HABIT_REWARD':
      renderDP6HabitReward(ctx, progress, t, style);
      break;
    case 'DP7_PAYOFF':
      renderDP7Payoff(ctx, progress, t, style);
      break;
    case 'DP8_CLINICAL_NOTE':
      renderDP8ClinicalNote(ctx, progress, t, style);
      break;
  }
}

import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import {
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawWallFrameAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  drawAnimatedVetNotCat,
  drawAnimatedVetNotHuman,
  evaluateCatMotion,
  evaluateHumanMotion,
} from './motionEngine';
import type { CatZoomiesSceneId, SceneId, TextStyleSettings } from './types';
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

const CAT_ZOOMIES_SCENE_SET = new Set<string>([
  'CZ1_CLOCK_HOOK',
  'CZ2_HALLWAY_ZOOM',
  'CZ3_NOT_ANGRY',
  'CZ4_BIO_CLOCK',
  'CZ5_ENERGY_PLAY',
  'CZ6_ROUTINE_CLOSE',
]);

export function isCatZoomiesScene(sceneId: SceneId): sceneId is CatZoomiesSceneId {
  return CAT_ZOOMIES_SCENE_SET.has(sceneId);
}

export const CAT_ZOOMIES_BOTTOM_CALLOUTS: Record<
  CatZoomiesSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  CZ1_CLOCK_HOOK: {
    line1: 'Saat gece 03:00 ·',
    highlight: 'Evde kim koşuyor?',
    variant: 'info',
  },
  CZ2_HALLWAY_ZOOM: {
    line1: 'Koridordan rüzgar gibi geçtiyse',
    highlight: 'sebebi tanıdık: Zoomies!',
    variant: 'info',
  },
  CZ3_NOT_ANGRY: {
    line1: 'Kediniz size kızgın değil;',
    highlight: 'bu tamamen doğal bir içgüdü',
    variant: 'safe',
  },
  CZ4_BIO_CLOCK: {
    line1: 'Doğası gereği gece ve şafak',
    highlight: 'saatlerinde daha aktiftir',
    variant: 'info',
  },
  CZ5_ENERGY_PLAY: {
    line1: 'Biriken enerjisini atmak ya da',
    highlight: 'oyun oynamak istiyor olabilir',
    variant: 'info',
  },
  CZ6_ROUTINE_CLOSE: {
    line1: '10 dk oyun + küçük bir öğün',
    highlight: 'gece maratonunu azaltır',
    variant: 'safe',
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
    ctx.fillStyle = 'rgba(11, 47, 58, 0.18)';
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

function drawCrescentMoon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.fillStyle = color;
    c.beginPath();
    c.arc(0, 0, r, 0.35, Math.PI * 1.85);
    c.quadraticCurveTo(-r * 0.25, -r * 0.05, Math.cos(0.35) * r, Math.sin(0.35) * r);
    c.closePath();
    c.fill();
  });
}

function drawNightRoomBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  floorY: number,
  opts?: { withDoor?: boolean; withWindow?: boolean }
): void {
  withSafeContext(ctx, (c) => {
    // Deep cozy teal-navy night wall
    const wall = c.createLinearGradient(0, 0, 0, floorY);
    wall.addColorStop(0, '#0B2430');
    wall.addColorStop(0.55, '#133A4B');
    wall.addColorStop(1, '#1C4D61');
    c.fillStyle = wall;
    c.fillRect(0, 0, W, floorY);

    // Subtle wainscoting
    c.fillStyle = '#0E2E3D';
    c.fillRect(0, floorY - 220, W, 220);
    c.fillStyle = '#255F75';
    c.fillRect(0, floorY - 226, W, 10);

    // Moonlit window (optional)
    if (opts?.withWindow !== false) {
      const wx = 720;
      const wy = 285;
      const ww = 250;
      const wh = 340;
      drawInkCard(c, wx - 12, wy - 12, ww + 24, wh + 24, 24, '#244F61', '#071B24', 5, 0);
      const sky = c.createLinearGradient(wx, wy, wx, wy + wh);
      sky.addColorStop(0, '#071724');
      sky.addColorStop(1, '#1A3E59');
      c.fillStyle = sky;
      roundedRectPath(c, wx, wy, ww, wh, 16);
      c.fill();

      // Twinkling stars
      const stars = [
        [wx + 48, wy + 68],
        [wx + 115, wy + 46],
        [wx + 205, wy + 132],
        [wx + 74, wy + 160],
        [wx + 168, wy + 210],
      ];
      stars.forEach(([sx, sy], idx) => {
        const a = 0.45 + 0.5 * Math.sin(t * 2.5 + idx * 1.4);
        c.fillStyle = `rgba(255, 248, 220, ${a})`;
        c.beginPath();
        c.arc(sx, sy, idx % 2 === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
        c.fill();
      });

      // Glowing crescent moon
      drawCrescentMoon(c, wx + 185, wy + 78, 34, '#FDE68A');

      // Window mullions
      c.strokeStyle = '#244F61';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(wx + ww / 2, wy);
      c.lineTo(wx + ww / 2, wy + wh);
      c.moveTo(wx, wy + wh * 0.55);
      c.lineTo(wx + ww, wy + wh * 0.55);
      c.stroke();

      // Soft diagonal moonlight beam
      const beam = c.createLinearGradient(wx + ww * 0.4, wy + wh, wx - 220, floorY + 120);
      beam.addColorStop(0, 'rgba(186, 230, 253, 0.14)');
      beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
      c.fillStyle = beam;
      c.beginPath();
      c.moveTo(wx, wy + wh);
      c.lineTo(wx + ww, wy + wh);
      c.lineTo(wx - 40, floorY + 200);
      c.lineTo(wx - 340, floorY + 200);
      c.closePath();
      c.fill();
    }

    // Optional bedroom doorway on left
    if (opts?.withDoor) {
      drawInkCard(c, 58, floorY - 520, 250, 520, 12, '#0A1E28', '#06151C', 5, 0);
      c.fillStyle = '#1D495C';
      c.strokeStyle = '#06151C';
      c.lineWidth = 5;
      roundedRectPath(c, 58, floorY - 520, 145, 520, 6);
      c.fill();
      c.stroke();
      // Doorknob
      c.fillStyle = P.gold;
      c.beginPath();
      c.arc(182, floorY - 255, 9, 0, Math.PI * 2);
      c.fill();
    }

    // Dark wooden floor
    const fl = c.createLinearGradient(0, floorY, 0, H);
    fl.addColorStop(0, '#1B3A47');
    fl.addColorStop(0.5, '#122833');
    fl.addColorStop(1, '#091820');
    c.fillStyle = fl;
    c.fillRect(0, floorY, W, H - floorY);

    // Baseboard line
    c.fillStyle = '#2B5B6F';
    c.fillRect(0, floorY - 18, W, 18);
    c.strokeStyle = '#06151C';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, floorY);
    c.lineTo(W, floorY);
    c.stroke();

    // Subtle floorboard planks
    c.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    c.lineWidth = 2;
    for (let y = floorY + 48; y < H; y += 64) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.stroke();
    }
  });
}

function drawFoodBowl(ctx: CanvasRenderingContext2D, cx: number, groundY: number, sc = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(sc, sc);
    // Kibble pile
    c.fillStyle = '#8B5A2B';
    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    [-18, -8, 4, 15, -12, 0, 10].forEach((kx, i) => {
      c.beginPath();
      c.arc(kx, -24 - (i >= 4 ? 7 : 0), 7, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    });
    // Ceramic teal bowl
    c.fillStyle = P.teal;
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-36, -24);
    c.lineTo(36, -24);
    c.lineTo(44, 2);
    c.quadraticCurveTo(0, 12, -44, 2);
    c.closePath();
    c.fill();
    c.stroke();
    // Tiny paw dot
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(0, -10, 6, 0, Math.PI * 2);
    c.fill();
  });
}

function drawFeatherWandIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, sc = 1, sway = 0): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, cy);
    c.scale(sc, sc);
    // Stick
    c.strokeStyle = '#92400E';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-46, 38);
    c.lineTo(18, -32);
    c.stroke();
    // String
    c.strokeStyle = '#64748B';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(18, -32);
    c.quadraticCurveTo(36 + sway * 10, -4, 28 + sway * 16, 18);
    c.stroke();
    // Bright feather tuft
    c.save();
    c.translate(28 + sway * 16, 22);
    c.rotate(sway * 0.35);
    c.fillStyle = '#F43F5E';
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(0, 12, 13, 20, -0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.gold;
    c.beginPath();
    c.ellipse(9, 10, 10, 16, 0.3, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  });
}

// ============================================================================
// SCENE 1 — CZ1_CLOCK_HOOK (0.00 – 1.42s)
// "Saat gece 3."
// ============================================================================
function renderCZ1ClockHook(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp(t / 1.42);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.09 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1265;
    drawNightRoomBackdrop(c, t, floorY, { withWindow: true });

    // Wooden nightstand center-bottom
    const tableX = W / 2 - 220;
    const tableY = floorY - 310;
    drawInkCard(c, tableX, tableY, 440, 310, 18, '#5C3D2E', '#071B24', 5, 10);
    drawInkCard(c, tableX - 24, tableY - 22, 488, 34, 12, '#7C533D', '#071B24', 5, 0);
    drawInkCard(c, tableX + 34, tableY + 42, 372, 105, 12, '#4A3124', '#071B24', 3.5, 0);
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(W / 2, tableY + 94, 10, 0, Math.PI * 2);
    c.fill();
    drawInkCard(c, tableX + 34, tableY + 172, 372, 105, 12, '#4A3124', '#071B24', 3.5, 0);
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(W / 2, tableY + 224, 10, 0, Math.PI * 2);
    c.fill();

    // Big glowing digital alarm clock showing 03:00
    const pulse = 1 + Math.sin(t * 7) * 0.025;
    withSafeContext(c, (cc) => {
      cc.translate(W / 2, tableY - 122);
      cc.scale(pulse, pulse);

      // Teal-cyan glow behind clock
      const glow = cc.createRadialGradient(0, 0, 40, 0, 0, 290);
      glow.addColorStop(0, 'rgba(45, 212, 191, 0.36)');
      glow.addColorStop(1, 'rgba(45, 212, 191, 0)');
      cc.fillStyle = glow;
      cc.beginPath();
      cc.arc(0, 0, 290, 0, Math.PI * 2);
      cc.fill();

      drawInkCard(cc, -218, -104, 436, 208, 32, '#0B1F29', '#051117', 6, 8);
      drawInkCard(cc, -192, -78, 384, 156, 22, '#07151C', '#2DD4BF', 3.5, 0);

      const blinkColon = Math.floor(t * 3.5) % 2 === 0;
      cc.fillStyle = '#5EEAD4';
      cc.font = fontStr(style, 900, 118);
      cc.textAlign = 'center';
      cc.textBaseline = 'middle';
      cc.fillText(blinkColon ? '03:00' : '03 00', 0, 6);
    });

    // Glowing mischievous cat eyes peeking from the dark corner behind nightstand
    const eyeAlpha = easeOut(clamp(sceneP * 2.2));
    withSafeContext(c, (ec) => {
      ec.globalAlpha = eyeAlpha;
      const ex = 212;
      const ey = floorY - 118;
      ec.fillStyle = '#071720';
      ec.beginPath();
      ec.arc(ex, ey + 14, 54, Math.PI, 0);
      ec.fill();
      // Pointy ears
      ec.beginPath();
      ec.moveTo(ex - 48, ey - 10);
      ec.lineTo(ex - 36, ey - 54);
      ec.lineTo(ex - 12, ey - 28);
      ec.moveTo(ex + 48, ey - 10);
      ec.lineTo(ex + 36, ey - 54);
      ec.lineTo(ex + 12, ey - 28);
      ec.fill();

      // Luminous lime-gold eyes
      [-20, 20].forEach((ox) => {
        ec.fillStyle = '#BEF264';
        ec.beginPath();
        ec.ellipse(ex + ox, ey, 11, 13, 0, 0, Math.PI * 2);
        ec.fill();
        ec.fillStyle = '#07151C';
        ec.beginPath();
        ec.ellipse(ex + ox, ey, 3.8, 10, 0, 0, Math.PI * 2);
        ec.fill();
        ec.fillStyle = '#FFFFFF';
        ec.beginPath();
        ec.arc(ex + ox - 3, ey - 4, 2.5, 0, Math.PI * 2);
        ec.fill();
      });
    });

    // Subtle floating "Zzz" from sleeping room
    c.fillStyle = 'rgba(226, 232, 240, 0.52)';
    c.font = fontStr(style, 800, 38);
    c.textAlign = 'center';
    c.fillText('z', 855, floorY - 210 - (t * 20) % 40);
    c.font = fontStr(style, 800, 48);
    c.fillText('Z', 895, floorY - 260 - (t * 24) % 45);
  });

  // First-frame hook headline card
  const pop = backOut(clamp(sceneP * 4.0 + 0.25));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 340);
    c.scale(pop, pop);
    drawInkCard(c, -415, -86, 830, 172, 30, '#0F2B38', P.gold, 5, 9);
    c.fillStyle = P.gold;
    c.font = fontStr(style, 900, 31);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('HER KEDİ SAHİBİNİN BİLDİĞİ O AN', 0, -34);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 48);
    c.fillText('Gece 03:00’te Neden Koşuyor?', 0, 26);
  });

  drawTopSceneTag(ctx, 'GECE 03:00', P.gold, P.ink, style);
}

// ============================================================================
// SCENE 2 — CZ2_HALLWAY_ZOOM (1.42 – 6.08s)
// "Tam uyurken koridordan bir rüzgar geçtiyse, sebebi tanıdık olabilir."
// ============================================================================
function renderCZ2HallwayZoom(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const localT = Math.max(0, t - 1.42);
  const sceneDur = 6.08 - 1.42;
  const sceneP = clamp(localT / sceneDur);
  const cam = evaluateCamera(
    { type: 'pan', fromPanX: -14, toPanX: 16, fromZoom: 1.0, toZoom: 1.05 },
    sceneP,
    t
  );

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1255;
    drawNightRoomBackdrop(c, t, floorY, { withDoor: true, withWindow: true });

    // Corridor rug
    drawRugAsset(c, 590, floorY + 26, 390, 40);
    drawPlantAsset(c, 965, floorY, 0.88);
    drawWallFrameAsset(c, 420, 430, 185, 130, '#5EEAD4');

    // Sleepy surprised owner peeking in from left doorway
    renderContactShadow(c, 222, floorY + 8, 86, 16, 0.28);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'surprise');
    drawAnimatedVetNotHuman(c, 222, floorY + 4, 1.0, 1, humanPose);

    // High-speed streaking Vet Not cat doing ping-pong sprint across corridor!
    const sprintCycle = (localT * 0.78) % 2;
    const goingRight = sprintCycle < 1;
    const runFrac = goingRight ? sprintCycle : 2 - sprintCycle;
    const catX = lerp(310, 915, easeOut(runFrac));
    const facing: 1 | -1 = goingRight ? 1 : -1;

    // Comic horizontal wind/speed lines trailing behind cat
    c.save();
    c.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const ly = floorY - 190 + i * 32;
      const len = 95 + (i % 3) * 65;
      const startX = catX - facing * (68 + (i % 2) * 35);
      c.lineWidth = 4 + (i % 2) * 3;
      c.beginPath();
      c.moveTo(startX, ly);
      c.lineTo(startX - facing * len, ly);
      c.stroke();
    }

    // Little dust puffs kicked up behind running paws
    for (let i = 0; i < 3; i++) {
      const dp = (localT * 3.6 + i * 0.33) % 1;
      const px = catX - facing * (75 + dp * 130);
      const py = floorY - 10 - dp * 28;
      c.fillStyle = `rgba(226, 232, 240, ${(1 - dp) * 0.55})`;
      c.beginPath();
      c.arc(px, py, 14 + dp * 16, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();

    // Running cat with lively runCycle!
    renderContactShadow(c, catX, floorY + 10, 92, 16, 0.25);
    const catPose = evaluateCatMotion('runCycle', t * 1.9, ['tailSway'], {
      expression: 'happiness',
      gazeX: facing * 0.85,
      gazeY: -0.1,
    });
    drawAnimatedVetNotCat(c, catX, floorY, 1.05, facing, catPose);

    // Subtle "VUUUŞ!" comic motion badge
    const wooshAlpha = 0.55 + 0.35 * Math.sin(t * 9);
    withSafeContext(c, (wc) => {
      wc.globalAlpha = wooshAlpha;
      wc.translate(585, floorY - 305);
      wc.rotate(goingRight ? -0.08 : 0.08);
      wc.fillStyle = '#5EEAD4';
      wc.font = fontStr(style, 900, 44);
      wc.textAlign = 'center';
      wc.fillText(goingRight ? 'VUUUŞ! »' : '« VUUUŞ!', 0, 0);
    });
  });

  // Top floating badge pops in nicely; updates on "sebebi tanıdık olabilir." (4.46s+)
  const isReveal = t >= 4.35;
  const rPop = backOut(clamp(isReveal ? (t - 4.35) / 0.35 : sceneP * 3.5 + 0.1));
  withSafeContext(ctx, (c) => {
    c.translate(W / 2, 310);
    c.scale(rPop, rPop);
    if (!isReveal) {
      drawInkCard(c, -360, -64, 720, 128, 28, '#133A4B', '#5EEAD4', 4.5, 8);
      c.fillStyle = '#5EEAD4';
      c.font = fontStr(style, 900, 28);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('KORİDORDAKİ GİZEMLİ RÜZGAR', 0, -24);
      c.fillStyle = '#FFFFFF';
      c.font = fontStr(style, 900, 42);
      c.fillText('Hız: Maksimum! ⚡', 0, 24);
    } else {
      drawInkCard(c, -395, -72, 790, 144, 28, P.gold, P.ink, 5, 9);
      c.fillStyle = P.ink;
      c.font = fontStr(style, 900, 26);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('BİLİMSEL ADI · FRAP', 0, -30);
      c.fillStyle = P.ink;
      c.font = fontStr(style, 900, 44);
      c.fillText('“ZOOMIES” (Ani Enerji Patlaması)', 0, 22);
    }
  });

  if (t < 1.72) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 1.42) / 0.3), '#0B2430', 0.4);
  }
  drawTopSceneTag(ctx, 'GECE MARATONU', '#0F766E', '#FFFFFF', style);
}

// ============================================================================
// SCENE 3 — CZ3_NOT_ANGRY (6.08 – 7.88s)
// "Kediniz size kızgın değil."
// ============================================================================
function renderCZ3NotAngry(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 6.08) / (7.88 - 6.08));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1265;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 745, 225, 250, 305, { arched: true, withCurtains: true });
    renderWindowLight(c, 870, 520, 320, 740, 0.14);
    drawPlantAsset(c, 132, floorY, 0.94);
    drawRugAsset(c, W / 2, floorY + 24, 350, 44);

    // Big myth-busting card
    const pop = backOut(clamp(sceneP * 3.2 + 0.15));
    withSafeContext(c, (mc) => {
      mc.translate(W / 2, 510);
      mc.scale(pop, pop);
      drawInkCard(mc, -420, -210, 840, 420, 34, '#FFFFFF', P.ink, 5, 10);

      // Top badge
      drawInkCard(mc, -250, -172, 500, 62, 31, '#10B981', P.ink, 3.5, 0);
      mc.fillStyle = '#FFFFFF';
      mc.font = fontStr(style, 900, 28);
      mc.textAlign = 'center';
      mc.textBaseline = 'middle';
      mc.fillText('RAHAT OLUN!', 0, -140);

      // Headline
      mc.fillStyle = P.ink;
      mc.font = fontStr(style, 900, 52);
      mc.fillText('Size Kızgın Değil!', 0, -34);

      // Myth vs Fact pills side by side
      drawInkCard(mc, -365, 56, 338, 92, 22, '#FEF2F2', '#DC2626', 3.5, 4);
      mc.fillStyle = '#DC2626';
      mc.font = fontStr(style, 900, 27);
      mc.fillText('✗  İNAT / KIZGINLIK', -196, 103);

      drawInkCard(mc, 27, 56, 338, 92, 22, '#ECFDF5', '#10B981', 3.5, 4);
      mc.fillStyle = '#047857';
      mc.font = fontStr(style, 900, 27);
      mc.fillText('✓  DOĞAL İÇGÜDÜ', 196, 103);
    });

    // Innocent adorable cat tilting head with floating pink hearts
    renderContactShadow(c, W / 2, floorY + 10, 122, 20, 0.22);
    const catPose = evaluateCatMotion('headTilt', t, ['blink', 'tailSway'], {
      expression: 'happiness',
      gazeX: 0,
      gazeY: -0.35,
    });
    drawAnimatedVetNotCat(c, W / 2, floorY, 1.24, 1, catPose);

    const hBob = Math.sin(t * 5) * 10;
    drawHeart(c, W / 2 + 125, floorY - 220 + hBob, 30, '#F43F5E', 0.95);
    drawHeart(c, W / 2 - 135, floorY - 185 - hBob * 0.7, 22, '#F472B6', 0.85);
  });

  if (t < 6.4) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 6.08) / 0.32), P.cream, 0.45);
  }
  drawTopSceneTag(ctx, 'YANLIŞ BİLİNEN', '#10B981', '#FFFFFF', style);
}

// ============================================================================
// SCENE 4 — CZ4_BIO_CLOCK (7.88 – 12.38s)
// "Sadece doğası gereği gece ve şafak saatlerinde daha aktif olabilir."
// ============================================================================
function renderCZ4BioClock(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 7.88) / (12.38 - 7.88));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.055 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1260;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawPlantAsset(c, 120, floorY, 0.88);
    drawPlantAsset(c, 960, floorY, 0.86);
    drawRugAsset(c, W / 2, floorY + 22, 390, 44);
    renderSoftDirectionalLight(c, 220, -0.06, 0.12);

    // 24-Hour Crepuscular Biological Clock Card
    const cardX = 95;
    const cardY = 238;
    const cardW = 890;
    const cardH = 605;
    drawInkCard(c, cardX, cardY, cardW, cardH, 32, '#FFFFFF', P.ink, 5, 9);

    drawInkCard(c, cardX + 24, cardY + 22, cardW - 48, 70, 18, P.navy, P.ink, 3.5, 0);
    c.fillStyle = P.gold;
    c.font = fontStr(style, 900, 29);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('DOĞAL RİTİM · 24 SAATLİK BİYOLOJİK SAAT', W / 2, cardY + 58);

    const cx = W / 2;
    const cy = cardY + 314;
    const outerR = 166;
    const innerR = 100;

    // Base rest ring (24h sleep/calm)
    c.fillStyle = '#E2EEF2';
    c.beginPath();
    c.arc(cx, cy, outerR, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.stroke();

    // Helper: 24h hour -> angle (-PI/2 is 00:00 top)
    const hrAngle = (hr: number) => -Math.PI / 2 + (hr / 24) * Math.PI * 2;

    // Active peak #1: Dawn 03:00–06:30 (golden-orange highlight!)
    const arcProg = easeOut(clamp(sceneP * 1.9));
    c.fillStyle = P.gold;
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, outerR - 3, hrAngle(2.5), hrAngle(lerp(2.5, 6.5, arcProg)));
    c.closePath();
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 3;
    c.stroke();

    // Active peak #2: Dusk 19:00–22:00 (teal highlight)
    c.fillStyle = '#2DD4BF';
    c.beginPath();
    c.moveTo(cx, cy);
    c.arc(cx, cy, outerR - 3, hrAngle(19), hrAngle(lerp(19, 22, arcProg)));
    c.closePath();
    c.fill();
    c.stroke();

    // Inner white face
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(cx, cy, innerR, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.stroke();

    // Hour labels around dial
    [
      { h: 0, t: '00:00' },
      { h: 3, t: '03:00' },
      { h: 6, t: '06:00' },
      { h: 12, t: '12:00' },
      { h: 18, t: '18:00' },
      { h: 21, t: '21:00' },
    ].forEach((mk) => {
      const a = hrAngle(mk.h);
      const tx = cx + Math.cos(a) * (outerR + 40);
      const ty = cy + Math.sin(a) * (outerR + 28);
      c.fillStyle = mk.h === 3 ? '#B45309' : P.ink;
      c.font = fontStr(style, mk.h === 3 ? 900 : 700, mk.h === 3 ? 25 : 21);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(mk.t, tx, ty);
    });

    // Animated clock hand sweeping into 03:00–05:30 peak
    const handHr = lerp(0.5, 4.2, easeOut(sceneP));
    const ha = hrAngle(handHr);
    c.strokeStyle = '#DC2626';
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(ha) * (outerR - 20), cy + Math.sin(ha) * (outerR - 20));
    c.stroke();

    // Center hub + label
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(cx, cy, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = P.teal;
    c.font = fontStr(style, 900, 21);
    c.textAlign = 'center';
    c.fillText('KREPÜSKÜLER', cx, cy - 36);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 20);
    c.fillText('Gece & Şafak', cx, cy + 44);

    // Legend pills at bottom of card
    drawInkCard(c, cardX + 64, cardY + cardH - 68, 360, 48, 24, P.gold, P.ink, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 22);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('☀ ŞAFAK ZİRVESİ (03-06)', cardX + 244, cardY + cardH - 43);

    drawInkCard(c, cardX + 466, cardY + cardH - 68, 360, 48, 24, '#2DD4BF', P.ink, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 22);
    c.fillText('☾ AKŞAM ZİRVESİ (19-22)', cardX + 646, cardY + cardH - 43);

    // Energetic cat strolling steadily across the rug below
    const catX = lerp(330, 750, sceneP);
    renderContactShadow(c, catX, floorY + 10, 108, 18, 0.22);
    const catPose = evaluateCatMotion('walkCycle', t * 1.25, ['earTwitch', 'tailSway'], {
      expression: 'curiosity',
      gazeX: 0.7,
      gazeY: -0.2,
    });
    drawAnimatedVetNotCat(c, catX, floorY, 1.12, 1, catPose);
  });

  if (t < 8.2) {
    renderEntryTransition(ctx, 'scientificFocusZoom', clamp((t - 7.88) / 0.32), P.teal, 0.35);
  }
  drawTopSceneTag(ctx, 'DOĞAL RİTİM', P.teal, '#FFFFFF', style);
}

// ============================================================================
// SCENE 5 — CZ5_ENERGY_PLAY (12.38 – 17.05s)
// "Gün boyu biriken enerjisini atmak ya da sizinle oyun oynamak istiyor olabilir."
// ============================================================================
function renderCZ5EnergyPlay(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneP = clamp((t - 12.38) / (17.05 - 12.38));
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.05 }, sceneP, t);

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1260;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 92, 230, 225, 280, { arched: true, withCurtains: true });
    drawPlantAsset(c, 960, floorY, 0.9);
    drawRugAsset(c, W / 2, floorY + 24, 370, 44);

    // Dual visual proof cards (Energy Battery + Play Invite)
    const leftPop = backOut(clamp(sceneP * 3.4 + 0.1));
    withSafeContext(c, (lc) => {
      lc.translate(310, 505);
      lc.scale(leftPop, leftPop);
      drawInkCard(lc, -208, -238, 416, 476, 30, '#FFFFFF', P.ink, 5, 9);

      drawInkCard(lc, -172, -204, 344, 58, 18, '#D97706', P.ink, 3, 0);
      lc.fillStyle = '#FFFFFF';
      lc.font = fontStr(style, 900, 24);
      lc.textAlign = 'center';
      lc.textBaseline = 'middle';
      lc.fillText('BİRİKEN ENERJİ', 0, -174);

      // Battery icon filling to 100%
      drawInkCard(lc, -38, -118, 76, 22, 8, '#94A3B8', P.ink, 3.5, 0);
      drawInkCard(lc, -78, -98, 156, 212, 20, '#F1F5F9', P.ink, 4.5, 0);

      const charge = easeOut(clamp(sceneP * 1.85 + 0.15));
      const fillH = Math.round(190 * charge);
      const bColor = charge > 0.78 ? '#10B981' : '#F59E0B';
      lc.fillStyle = bColor;
      roundedRectPath(lc, -67, 103 - fillH, 134, fillH, 12);
      lc.fill();

      // Lightning bolt text
      lc.fillStyle = P.ink;
      lc.font = fontStr(style, 900, 44);
      lc.fillText(`%${Math.round(charge * 100)}`, 0, 8);

      lc.fillStyle = P.ink;
      lc.font = fontStr(style, 800, 25);
      lc.fillText('~16 Saat Uyku', 0, 154);
      lc.fillStyle = '#3B5C66';
      lc.font = fontStr(style, 600, 20);
      lc.fillText('Kısa & yoğun deşarj!', 0, 190);
    });

    const rightPop = backOut(clamp((sceneP - 0.25) * 3.4));
    if (rightPop > 0.02) {
      withSafeContext(c, (rc) => {
        rc.translate(770, 505);
        rc.scale(rightPop, rightPop);
        drawInkCard(rc, -208, -238, 416, 476, 30, '#FFFFFF', P.ink, 5, 9);

        drawInkCard(rc, -172, -204, 344, 58, 18, P.teal, P.ink, 3, 0);
        rc.fillStyle = '#FFFFFF';
        rc.font = fontStr(style, 900, 24);
        rc.textAlign = 'center';
        rc.textBaseline = 'middle';
        rc.fillText('OYUN & İLGİ', 0, -174);

        // Soft icon frame
        drawInkCard(rc, -144, -110, 288, 224, 24, '#FCE7F3', '#EC4899', 3.5, 0);
        drawFeatherWandIcon(rc, 0, -8, 1.9, Math.sin(t * 5));

        rc.fillStyle = P.ink;
        rc.font = fontStr(style, 800, 25);
        rc.fillText('Av İçgüdüsü', 0, 154);
        rc.fillStyle = '#3B5C66';
        rc.font = fontStr(style, 600, 20);
        rc.fillText('Sizinle oynamak ister', 0, 190);
      });
    }

    // Playful cat swatting at a swaying hanging feather toy!
    const sway = Math.sin(t * 4.5);
    const toyX = W / 2 + 125 + sway * 34;
    const toyY = floorY - 235 + Math.abs(sway) * 14;
    c.strokeStyle = '#64748B';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(W / 2 + 165, 765);
    c.quadraticCurveTo(W / 2 + 150 + sway * 20, floorY - 340, toyX, toyY);
    c.stroke();
    c.fillStyle = '#F43F5E';
    c.strokeStyle = P.ink;
    c.lineWidth = 3.5;
    c.beginPath();
    c.ellipse(toyX, toyY + 14, 18, 28, sway * 0.4, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(toyX, toyY - 4, 10, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    renderContactShadow(c, W / 2 - 20, floorY + 10, 122, 20, 0.22);
    const catPose = evaluateCatMotion('pawReach', t, ['tailSway'], {
      expression: 'happiness',
      gazeX: 0.85,
      gazeY: -0.65,
    });
    drawAnimatedVetNotCat(c, W / 2 - 20, floorY, 1.2, 1, catPose);
  });

  if (t < 12.7) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 12.38) / 0.32), P.cream, 0.36);
  }
  drawTopSceneTag(ctx, 'ENERJİ & OYUN İSTEĞİ', '#D97706', '#FFFFFF', style);
}

// ============================================================================
// SCENE 6 — CZ6_ROUTINE_CLOSE (17.05 – 23.640813s)
// "Yatmadan önce 10 dakika oyun oynatıp küçük bir öğün vermek, gece maratonunu azaltmaya yardımcı olabilir."
// ============================================================================
function renderCZ6RoutineClose(
  ctx: CanvasRenderingContext2D,
  _progress: number,
  t: number,
  style: TextStyleSettings
): void {
  const sceneDur = 23.640813 - 17.05;
  const sceneP = clamp((t - 17.05) / sceneDur);
  const cam = evaluateCamera({ type: 'pushIn', fromZoom: 1.0, toZoom: 1.035 }, sceneP, t);
  const isSleepPhase = t >= 20.6;

  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    const floorY = 1236;
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 770, 220, 225, 275, { arched: true, withCurtains: true });
    drawPlantAsset(c, 118, floorY, 0.88);
    drawRugAsset(c, W / 2, floorY + 20, 390, 44);

    // Subtle calming evening warm-teal wash
    const tint = c.createLinearGradient(0, 0, 0, H);
    tint.addColorStop(0, isSleepPhase ? 'rgba(15, 43, 56, 0.16)' : 'rgba(251, 191, 36, 0.08)');
    tint.addColorStop(1, 'rgba(15, 43, 56, 0.12)');
    c.fillStyle = tint;
    c.fillRect(0, 0, W, H);

    // Header card: AVLA → YE → UYU
    drawInkCard(c, 120, 232, 840, 88, 24, P.teal, P.ink, 4.5, 7);
    c.fillStyle = '#FFFFFF';
    c.font = fontStr(style, 900, 34);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ÇÖZÜM FORMÜLÜ · AVLA → YE → UYU', W / 2, 277);

    // 3 step cards synced to narration!
    const steps = [
      { num: '1', title: '10 DK OYUN', sub: 'Enerjiyi boşalt', bg: '#FCE7F3', accent: '#DB2777', showT: 17.05, kind: 'play' as const },
      { num: '2', title: 'KÜÇÜK ÖĞÜN', sub: 'Tokluk & huzur', bg: '#E6F4F1', accent: P.teal, showT: 18.85, kind: 'meal' as const },
      { num: '3', title: 'SAKİN GECE', sub: 'Daha az koşu ✓', bg: '#FEF3C7', accent: '#D97706', showT: 20.6, kind: 'sleep' as const },
    ];

    steps.forEach((st, idx) => {
      const p = easeOut(clamp((t - st.showT) / 0.35));
      const sc = lerp(0.88, 1, p);
      const colX = 210 + idx * 330;
      const cy = 528;
      withSafeContext(c, (scCtx) => {
        scCtx.globalAlpha = Math.max(0.32, p);
        scCtx.translate(colX, cy);
        scCtx.scale(sc, sc);
        drawInkCard(scCtx, -148, -162, 296, 324, 28, '#FFFFFF', p > 0.6 ? st.accent : '#94A3B8', 4.5, 7);
        drawInkCard(scCtx, -124, -138, 248, 162, 20, st.bg, st.accent, 3, 0);

        if (st.kind === 'play') {
          drawFeatherWandIcon(scCtx, 0, -56, 1.25, Math.sin(t * 4.2));
        } else if (st.kind === 'meal') {
          drawFoodBowl(scCtx, 0, -34, 1.55);
        } else {
          drawCrescentMoon(scCtx, -12, -56, 44, '#D97706');
          scCtx.fillStyle = P.navy;
          scCtx.font = fontStr(style, 900, 30);
          scCtx.textAlign = 'center';
          scCtx.fillText('Zzz', 38, -76);
        }

        scCtx.fillStyle = P.ink;
        scCtx.font = fontStr(style, 900, 26);
        scCtx.textAlign = 'center';
        scCtx.textBaseline = 'middle';
        scCtx.fillText(st.title, 0, 68);

        scCtx.fillStyle = '#3B5C66';
        scCtx.font = fontStr(style, 600, 21);
        scCtx.fillText(st.sub, 0, 108);
      });
    });

    // Happy relaxed owner + cute food bowl + cat transitioning to peaceful sleep!
    renderContactShadow(c, 325, floorY + 8, 92, 18, 0.22);
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['blink'], sceneP, 'happiness');
    drawAnimatedVetNotHuman(c, 325, floorY + 4, 1.0, 1, humanPose);

    drawFoodBowl(c, 545, floorY + 8, 1.15);

    // Cozy cushion under cat
    c.fillStyle = '#FDE68A';
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(755, floorY + 8, 132, 26, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    const catPose = isSleepPhase
      ? evaluateCatMotion('lieDown', t, ['idleBreathing'], { expression: 'relaxed', gazeX: -0.2, gazeY: 0 })
      : evaluateCatMotion('sit', t, ['blink', 'tailSway'], { expression: 'happiness', gazeX: -0.7, gazeY: -0.2 });
    drawAnimatedVetNotCat(c, 755, floorY - 2, 1.08, -1, catPose);

    if (isSleepPhase) {
      const zp = (t - 20.6) * 0.9;
      c.fillStyle = P.navy;
      c.font = fontStr(style, 900, 34);
      c.textAlign = 'center';
      c.fillText('z', 832, floorY - 125 - (zp * 24) % 36);
      c.font = fontStr(style, 900, 46);
      c.fillText('Z', 874, floorY - 175 - (zp * 28) % 44);
    }
  });

  // Clean Vet Not footer disclaimer strip (below subtitle safe zone)
  withSafeContext(ctx, (c) => {
    drawInkCard(c, 92, 1656, W - 184, 58, 16, 'rgba(11, 47, 58, 0.92)', P.gold, 2.5, 0);
    c.fillStyle = '#FFF8E6';
    c.font = fontStr(style, 600, 21);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(
      'Genel bilgilendirme amaçlıdır; ani davranış değişiminde veteriner hekime danışın.',
      W / 2,
      1685
    );
  });

  // Seamless loop bridge back to dark night bedroom (0.35s fade)
  if (sceneP > 0.94) {
    const lp = clamp((sceneP - 0.94) / 0.06);
    ctx.save();
    ctx.fillStyle = '#0B2430';
    ctx.globalAlpha = lp * 0.55;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (t < 17.38) {
    renderEntryTransition(ctx, 'softMask', clamp((t - 17.05) / 0.33), P.cream, 0.38);
  }
  drawTopSceneTag(ctx, 'AKŞAM RUTİNİ İPUCU', '#10B981', '#FFFFFF', style);
}

export function renderCatZoomiesScene(
  ctx: CanvasRenderingContext2D,
  sceneId: CatZoomiesSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'CZ1_CLOCK_HOOK':
      renderCZ1ClockHook(ctx, progress, t, style);
      break;
    case 'CZ2_HALLWAY_ZOOM':
      renderCZ2HallwayZoom(ctx, progress, t, style);
      break;
    case 'CZ3_NOT_ANGRY':
      renderCZ3NotAngry(ctx, progress, t, style);
      break;
    case 'CZ4_BIO_CLOCK':
      renderCZ4BioClock(ctx, progress, t, style);
      break;
    case 'CZ5_ENERGY_PLAY':
      renderCZ5EnergyPlay(ctx, progress, t, style);
      break;
    case 'CZ6_ROUTINE_CLOSE':
      renderCZ6RoutineClose(ctx, progress, t, style);
      break;
  }
}

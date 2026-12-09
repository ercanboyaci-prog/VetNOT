import { VET_NOT_PALETTE as P } from './brandPalette';
import { applyCameraTransform, evaluateCamera, renderEntryTransition } from './cameraEngine';
import { drawAnimatedVetNotDog, drawDogNoseCloseUp, evaluateDogMotion } from './dogRig';
import {
  drawClinicCabinetAsset,
  drawPlantAsset,
  drawRoomBackdropAsset,
  drawRugAsset,
  drawSofaAsset,
  drawWallFrameAsset,
  drawWindowAsset,
} from './environmentAssets';
import {
  deterministicBlink,
  drawAnimatedVetNotHuman,
  drawAnimatedVetNotVet,
  evaluateHumanMotion,
} from './motionEngine';
import { renderScientificGraphic } from './scientificGraphics';
import type { DogDiseaseSceneId, SceneId, TextStyleSettings } from './types';
import {
  applyCentralStroke,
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

const DOG_SCENE_SET = new Set<string>([
  'DD1_HOOK',
  'DD2_CURIOSITY',
  'DD3_OLFACTION',
  'DD4_VOCS',
  'DD5_STUDIES',
  'DD6_BEHAVIOR_CUES',
  'DD7_PAYOFF',
  'DD8_CLINICAL_NOTE',
]);

export function isDogDiseaseScene(sceneId: SceneId): sceneId is DogDiseaseSceneId {
  return DOG_SCENE_SET.has(sceneId);
}

export const DOG_DISEASE_BOTTOM_CALLOUTS: Record<
  DogDiseaseSceneId,
  { line1: string; highlight: string; variant: 'warning' | 'info' | 'safe' }
> = {
  DD1_HOOK: {
    line1: 'Kendinizi hasta hissettiğinizde',
    highlight: 'köpeğiniz yanınızdan ayrılmıyor mu?',
    variant: 'info',
  },
  DD2_CURIOSITY: {
    line1: 'Bu altıncı his değil;',
    highlight: 'iki güçlü biyolojik nedeni var!',
    variant: 'info',
  },
  DD3_OLFACTION: {
    line1: '1. Koku duyusu · Köpek burnunda',
    highlight: '300 milyona kadar koku alıcısı',
    variant: 'info',
  },
  DD4_VOCS: {
    line1: 'Nefes, ter ve idrardaki',
    highlight: 'uçucu koku molekülleri (VOC)',
    variant: 'info',
  },
  DD5_STUDIES: {
    line1: 'Eğitimli köpeklerde düşük kan şekeri',
    highlight: 've bazı kokular araştırılıyor',
    variant: 'info',
  },
  DD6_BEHAVIOR_CUES: {
    line1: '2. Gözlem · Ses tonu, duruş',
    highlight: 've rutindeki değişimler',
    variant: 'info',
  },
  DD7_PAYOFF: {
    line1: 'Bazı değişimleri koku ve',
    highlight: 'davranış ipuçlarıyla algılayabilirler',
    variant: 'safe',
  },
  DD8_CLINICAL_NOTE: {
    line1: 'Köpekler tanı testi değildir;',
    highlight: 'şüphede doktora başvurun',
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
function easeInOut(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}
function backOut(t: number): number {
  const x = clamp(t);
  const c1 = 1.5;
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
  strokeW = 5,
  shadow = 7
) {
  if (shadow > 0) {
    ctx.fillStyle = P.ink;
    roundedRectPath(ctx, x + shadow, y + shadow, w, h, r);
    ctx.fill();
  }
  ctx.fillStyle = fill;
  roundedRectPath(ctx, x, y, w, h, r);
  ctx.fill();
  if (strokeW > 0) {
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }
}

function drawTopSceneTag(
  ctx: CanvasRenderingContext2D,
  label: string,
  bg: string,
  fg: string,
  style: TextStyleSettings,
  y = 196
) {
  withSafeContext(ctx, (c) => {
    const text = style.textCase === 'upper' ? label.toLocaleUpperCase('tr-TR') : label;
    c.font = fontStr(style, 800, 26);
    const tw = c.measureText(text).width;
    const bw = Math.min(820, tw + 56);
    const bh = 56;
    drawInkCard(c, W * 0.5 - bw * 0.5, y - bh * 0.5, bw, bh, 18, bg, 4, 5);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, W * 0.5, y + 1);
  });
}

/**
 * Draws the seated owner wrapped in a cozy sky-blue blanket on the sofa (for DD1_HOOK & loop bridge).
 */
function drawSeatedSickOwner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  seatY: number,
  scale: number,
  t: number
) {
  const breath = Math.sin(t * 2.1) * 2.2;
  const blink = deterministicBlink(t, 4.2, 1.1);

  withSafeContext(ctx, (c) => {
    c.translate(cx, seatY);
    c.scale(scale, scale);

    // Slippers / feet resting on floor below sofa seat
    c.fillStyle = P.teal;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.ellipse(-28, 72, 24, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(26, 72, 24, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Cozy folded sky-blue blanket draped over lap & shoulders
    c.fillStyle = P.sky;
    applyCentralStroke(c, { tier: 'outer', entityScale: scale });
    c.beginPath();
    c.moveTo(-66, -110 + breath);
    c.quadraticCurveTo(0, -132 + breath, 68, -108 + breath);
    c.bezierCurveTo(84, -40, 86, 20, 62, 58);
    c.lineTo(-56, 58);
    c.bezierCurveTo(-84, 22, -80, -45, -66, -110 + breath);
    c.closePath();
    c.fill();
    c.stroke();

    // Subtle blanket stripe pattern
    c.strokeStyle = 'rgba(15, 118, 110, 0.28)';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-62, -16 + breath * 0.5);
    c.quadraticCurveTo(0, -4 + breath * 0.5, 64, -16 + breath * 0.5);
    c.moveTo(-60, 22);
    c.quadraticCurveTo(0, 32, 60, 22);
    c.stroke();

    // Teal sweater collar peeking above blanket
    c.fillStyle = P.teal;
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });
    c.beginPath();
    c.ellipse(0, -112 + breath, 30, 14, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Neck
    c.fillStyle = P.skin;
    c.beginPath();
    c.roundRect(-14, -138 + breath, 28, 30, 10);
    c.fill();
    c.stroke();

    // Head tilted gently tired toward dog (+x)
    withSafeContext(c, (hc) => {
      hc.translate(2, -172 + breath);
      hc.rotate(0.08 + Math.sin(t * 1.4) * 0.025);

      // Back hair
      hc.fillStyle = P.hair;
      applyCentralStroke(hc, { tier: 'outer', entityScale: scale });
      hc.beginPath();
      hc.arc(-2, -6, 48, Math.PI * 0.75, Math.PI * 2.15);
      hc.fill();
      hc.stroke();

      // Face
      hc.fillStyle = P.skin;
      hc.beginPath();
      hc.ellipse(0, 4, 42, 46, 0, 0, Math.PI * 2);
      hc.fill();
      hc.stroke();

      // Hair fringe
      hc.fillStyle = P.hair;
      hc.beginPath();
      hc.moveTo(-42, -10);
      hc.quadraticCurveTo(-18, -50, 22, -44);
      hc.quadraticCurveTo(44, -36, 42, -8);
      hc.quadraticCurveTo(18, -22, -4, -16);
      hc.quadraticCurveTo(-24, -22, -42, -10);
      hc.closePath();
      hc.fill();
      hc.stroke();

      // Soft warm feverish cheek blush
      hc.fillStyle = 'rgba(239, 68, 68, 0.24)';
      hc.beginPath();
      hc.ellipse(-20, 16, 10, 6, 0, 0, Math.PI * 2);
      hc.ellipse(22, 16, 10, 6, 0, 0, Math.PI * 2);
      hc.fill();

      // Tired droopy eyes looking softly toward the dog on the right
      applyCentralStroke(hc, { tier: 'facial', entityScale: scale });
      const drawTiredEye = (ex: number, ey: number) => {
        if (blink < 0.2) {
          hc.beginPath();
          hc.moveTo(ex - 7, ey);
          hc.lineTo(ex + 7, ey);
          hc.stroke();
        } else {
          hc.fillStyle = P.ink;
          hc.beginPath();
          hc.arc(ex + 2, ey + 1, 4.4, 0, Math.PI * 2);
          hc.fill();
          // Soft tired upper lid
          hc.beginPath();
          hc.moveTo(ex - 8, ey - 3);
          hc.quadraticCurveTo(ex, ey - 1, ex + 8, ey - 4);
          hc.stroke();
        }
      };
      drawTiredEye(-14, 0);
      drawTiredEye(16, 0);

      // Gentle slightly worried eyebrows
      hc.beginPath();
      hc.moveTo(-22, -10);
      hc.lineTo(-8, -14);
      hc.moveTo(10, -14);
      hc.lineTo(24, -10);
      hc.stroke();

      // Soft small tired mouth
      hc.beginPath();
      hc.moveTo(-8, 24);
      hc.quadraticCurveTo(2, 20, 12, 25);
      hc.stroke();
    });

    // Warm tea mug held in front of chest + gentle rising steam
    withSafeContext(c, (mc) => {
      mc.translate(22, -52 + breath);
      mc.fillStyle = P.cream;
      applyCentralStroke(mc, { tier: 'inner', entityScale: scale });
      mc.beginPath();
      mc.roundRect(-18, -16, 36, 36, 8);
      mc.fill();
      mc.stroke();
      mc.beginPath();
      mc.arc(18, 2, 9, -Math.PI * 0.45, Math.PI * 0.45);
      mc.stroke();

      // Hands wrapping mug
      mc.fillStyle = P.skin;
      mc.beginPath();
      mc.ellipse(-18, 4, 11, 13, 0.2, 0, Math.PI * 2);
      mc.ellipse(14, 8, 10, 12, -0.2, 0, Math.PI * 2);
      mc.fill();
      mc.stroke();

      // Delicate steam curls
      mc.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      mc.lineWidth = 3;
      for (let i = 0; i < 2; i++) {
        const phase = (t * 0.7 + i * 0.5) % 1;
        const sy = -22 - phase * 28;
        mc.globalAlpha = Math.sin(phase * Math.PI) * 0.85;
        mc.beginPath();
        mc.moveTo(-6 + i * 12, sy + 12);
        mc.quadraticCurveTo(-12 + i * 12, sy + 4, -4 + i * 12, sy - 6);
        mc.stroke();
      }
      mc.globalAlpha = 1;
    });

    // Subtle floating thermometer badge above-left showing "feeling unwell" silently on Frame 0!
    withSafeContext(c, (tc) => {
      const fy = -258 + Math.sin(t * 2.8) * 5;
      tc.translate(-74, fy);
      tc.fillStyle = P.white;
      applyCentralStroke(tc, { tier: 'inner', entityScale: scale });
      tc.beginPath();
      tc.arc(0, 0, 26, 0, Math.PI * 2);
      tc.fill();
      tc.stroke();

      // Thermometer stem
      tc.rotate(0.55);
      tc.fillStyle = P.cream;
      tc.beginPath();
      tc.roundRect(-5, -16, 10, 24, 5);
      tc.fill();
      tc.stroke();
      // Red bulb + mercury
      tc.fillStyle = P.red;
      tc.beginPath();
      tc.arc(0, 10, 7, 0, Math.PI * 2);
      tc.fill();
      tc.fillRect(-2.4, -8, 4.8, 18);
    });
  });
}

/** Scene 1: Warm sunlit living room hook — sick owner on sofa, dog approaches and gently sniffs near knee. */
function renderDD1Hook(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const cam = evaluateCamera(
    {
      type: 'focusZoom',
      fromZoom: 1.0,
      toZoom: 1.08,
      focusX: 520,
      focusY: 940,
    },
    progress,
    t
  );

  const floorY = 1230;
  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 84, 300, 250, 340, {
      arched: true,
      withCurtains: true,
      castBeam: true,
      beamBottomY: floorY + 60,
    });
    drawWallFrameAsset(c, 742, 340, 200, 150, P.mint, 'paw');
    drawRugAsset(c, 540, floorY + 26, 405, 58);
    drawPlantAsset(c, 920, floorY, 1.06);

    // Cozy teal sofa on the left-center
    drawSofaAsset(c, 88, floorY, 540, 260);

    // Seated owner wrapped in cozy blanket
    drawSeatedSickOwner(c, 368, floorY - 118, 1.58, t);

    // Subtle rising scent particles near owner right from frame 0
    renderScientificGraphic(
      c,
      {
        type: 'scentParticles',
        startTime: 0,
        endTime: 10,
        x: 492,
        y: 880,
        scale: 1.12,
        color: P.tealBright,
        secondaryColor: P.gold,
        opacity: 0.78,
      },
      t
    );

    // Articulated dog walks smoothly toward owner (0..0.46) then rests chin/sniffs attentively beside knee (0.46..1.0)
    const walkP = easeOut(clamp(progress / 0.46));
    const isWalking = progress < 0.46;
    const dogX = lerp(780, 622, walkP);
    const dogPose = evaluateDogMotion(
      isWalking ? 'walkApproach' : 'chinRest',
      t,
      isWalking ? 'curiosity' : 'worry',
      { lookX: 0.45, lookY: -0.35 }
    );
    const anchors = drawAnimatedVetNotDog(c, dogX, floorY + 12, 1.34, -1, dogPose);

    // Gentle scent trail curving toward dog's sniffing nose once settled
    if (progress > 0.35) {
      const a = easeOut((progress - 0.35) / 0.25);
      c.save();
      c.globalAlpha = a * 0.85;
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.85 + i * 0.25) % 1;
        const px = lerp(475, anchors.noseWorld.x, ph);
        const py = lerp(890, anchors.noseWorld.y, ph) - Math.sin(ph * Math.PI) * 32;
        c.fillStyle = i % 2 === 0 ? P.gold : P.mint;
        c.beginPath();
        c.arc(px, py, 7 - ph * 2.5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = P.ink;
        c.lineWidth = 2;
        c.stroke();
      }
      c.restore();
    }

    renderWindowLight(c, 210, 320, 620, floorY + 40, 0.12);
    renderSoftDirectionalLight(c, 260, 420, 560, 'rgba(255, 248, 230, 0.14)', 'rgba(167, 243, 208, 0.04)');
  });

  drawTopSceneTag(ctx, 'HASTA OLDUĞUNUZDA', P.gold, P.ink, style);
}

/** Scene 2: Myth vs Fact — "Bu altıncı his değil. İki güçlü nedeni var." */
function renderDD2Curiosity(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const floorY = 1245;
  withSafeContext(ctx, (c) => {
    // Clean warm cream backdrop with gentle mint radial spotlight
    c.fillStyle = P.cream;
    c.fillRect(0, 0, W, H);
    const grad = c.createRadialGradient(W * 0.5, 680, 60, W * 0.5, 680, 560);
    grad.addColorStop(0, 'rgba(167, 243, 208, 0.42)');
    grad.addColorStop(1, 'rgba(255, 248, 230, 0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);

    // Subtle warm floor line
    c.fillStyle = P.creamWarm;
    c.fillRect(0, floorY, W, H - floorY);
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, floorY);
    c.lineTo(W, floorY);
    c.stroke();

    drawRugAsset(c, W * 0.5, floorY + 24, 310, 44);

    // Beat A (0..0.44): "6. HİS?" crossed out cleanly
    const mythFade = progress < 0.42 ? 1 : clamp(1 - (progress - 0.42) / 0.14);
    if (mythFade > 0.02) {
      withSafeContext(c, (mc) => {
        mc.globalAlpha = mythFade;
        const sc = backOut(clamp(progress / 0.18));
        mc.translate(W * 0.5, 495);
        mc.scale(sc, sc);
        drawInkCard(mc, -250, -96, 500, 192, 30, P.white, 6, 8);

        // Sparkle / question icon
        mc.fillStyle = P.gold;
        mc.beginPath();
        mc.arc(-155, 0, 46, 0, Math.PI * 2);
        mc.fill();
        mc.strokeStyle = P.ink;
        mc.lineWidth = 4;
        mc.stroke();
        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 900, 52);
        mc.textAlign = 'center';
        mc.textBaseline = 'middle';
        mc.fillText('?', -155, 3);

        mc.fillStyle = P.ink;
        mc.font = fontStr(style, 900, 50);
        mc.fillText('6. HİS Mİ?', 45, 2);

        // Crisp coral diagonal slash crossing out the myth
        const slashP = easeOut(clamp((progress - 0.16) / 0.18));
        if (slashP > 0.01) {
          mc.strokeStyle = P.red;
          mc.lineWidth = 14;
          mc.lineCap = 'round';
          mc.beginPath();
          mc.moveTo(-215, 72);
          mc.lineTo(lerp(-215, 215, slashP), lerp(72, -72, slashP));
          mc.stroke();
        }
      });
    }

    // Beat B (0.44..1.0): Two crisp Vet Not reason cards pop in sequentially
    if (progress >= 0.4) {
      const p1 = backOut(clamp((progress - 0.4) / 0.22));
      const p2 = backOut(clamp((progress - 0.56) / 0.22));

      // Card 1: KOKU DUYUSU
      withSafeContext(c, (c1) => {
        c1.translate(300, 500);
        c1.scale(p1, p1);
        drawInkCard(c1, -200, -135, 400, 270, 28, P.mint, 6, 8);
        // Number badge
        drawInkCard(c1, -172, -108, 60, 60, 16, P.teal, 4, 0);
        c1.fillStyle = P.white;
        c1.font = fontStr(style, 900, 34);
        c1.textAlign = 'center';
        c1.textBaseline = 'middle';
        c1.fillText('1', -142, -77);

        // Stylized dog nose icon
        c1.fillStyle = P.ink;
        c1.beginPath();
        c1.ellipse(15, -24, 42, 30, 0, 0, Math.PI * 2);
        c1.fill();
        c1.fillStyle = 'rgba(255,255,255,0.55)';
        c1.beginPath();
        c1.ellipse(1, -34, 14, 7, -0.25, 0, Math.PI * 2);
        c1.fill();
        // Scent dots
        c1.fillStyle = P.teal;
        c1.beginPath();
        c1.arc(82, -46, 8, 0, Math.PI * 2);
        c1.arc(102, -22, 6, 0, Math.PI * 2);
        c1.arc(78, 0, 5, 0, Math.PI * 2);
        c1.fill();

        c1.fillStyle = P.ink;
        c1.font = fontStr(style, 900, 38);
        c1.fillText('KOKU', 0, 62);
        c1.font = fontStr(style, 700, 24);
        c1.fillText('Molekül değişimi', 0, 102);
      });

      // Card 2: GÖZLEM GÜCÜ
      withSafeContext(c, (c2) => {
        c2.translate(780, 500);
        c2.scale(p2, p2);
        drawInkCard(c2, -200, -135, 400, 270, 28, P.sky, 6, 8);
        drawInkCard(c2, -172, -108, 60, 60, 16, P.ink, 4, 0);
        c2.fillStyle = P.white;
        c2.font = fontStr(style, 900, 34);
        c2.textAlign = 'center';
        c2.textBaseline = 'middle';
        c2.fillText('2', -142, -77);

        // Stylized observant eye icon
        c2.fillStyle = P.white;
        c2.strokeStyle = P.ink;
        c2.lineWidth = 5;
        c2.beginPath();
        c2.moveTo(-48, -22);
        c2.quadraticCurveTo(10, -68, 68, -22);
        c2.quadraticCurveTo(10, 24, -48, -22);
        c2.closePath();
        c2.fill();
        c2.stroke();
        c2.fillStyle = P.teal;
        c2.beginPath();
        c2.arc(10, -22, 18, 0, Math.PI * 2);
        c2.fill();
        c2.fillStyle = P.ink;
        c2.beginPath();
        c2.arc(10, -22, 9, 0, Math.PI * 2);
        c2.fill();
        c2.fillStyle = P.white;
        c2.beginPath();
        c2.arc(5, -27, 4, 0, Math.PI * 2);
        c2.fill();

        c2.fillStyle = P.ink;
        c2.font = fontStr(style, 900, 38);
        c2.fillText('GÖZLEM', 0, 62);
        c2.font = fontStr(style, 700, 24);
        c2.fillText('Ses, duruş, rutin', 0, 102);
      });
    }

    // Center hero dog sitting with adorable curious head tilt
    const dogPose = evaluateDogMotion('headTilt', t, 'curiosity', {
      lookX: progress > 0.56 ? 0.35 : -0.15,
      lookY: -0.35,
    });
    drawAnimatedVetNotDog(c, W * 0.5 - 10, floorY + 12, 1.92, 1, dogPose);

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.12)', 'rgba(167, 243, 208, 0.04)');
  });

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.12);
  drawTopSceneTag(
    ctx,
    progress < 0.42 ? 'ALTINCI HİS DEĞİL' : '2 GÜÇLÜ NEDEN',
    progress < 0.42 ? P.white : P.mint,
    P.ink,
    style
  );
}

/** Scene 3: Olfactory receptor comparison (~5M human vs ~300M dog) + stylized dog nose close-up. */
function renderDD3Olfaction(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  withSafeContext(ctx, (c) => {
    c.fillStyle = P.cream;
    c.fillRect(0, 0, W, H);

    // Subtle scientific dot grid
    c.fillStyle = 'rgba(15, 118, 110, 0.08)';
    for (let gx = 48; gx < W; gx += 54) {
      for (let gy = 220; gy < 1340; gy += 54) {
        c.beginPath();
        c.arc(gx, gy, 3, 0, Math.PI * 2);
        c.fill();
      }
    }

    // Main comparison panel
    const cardP = easeOut(clamp(progress / 0.22));
    c.save();
    c.globalAlpha = cardP;
    drawInkCard(c, 84, 275, 912, 470, 32, P.white, 6, 8);

    c.fillStyle = P.ink;
    c.font = fontStr(style, 800, 28);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KOKU ALICISI KARŞILAŞTIRMASI', W * 0.5, 330);

    const barBaseY = 640;
    const maxBarH = 235;
    const humanGrow = easeOut(clamp((progress - 0.14) / 0.25));
    const dogGrow = easeOut(clamp((progress - 0.24) / 0.36));

    // Baseline
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(165, barBaseY);
    c.lineTo(915, barBaseY);
    c.stroke();

    // Human bar (~5M — exaggerated slightly for visibility while labeled truthfully)
    const humanH = Math.max(8, 28 * humanGrow);
    c.fillStyle = P.sky;
    roundedRectPath(c, 250, barBaseY - humanH, 190, humanH, 10);
    c.fill();
    c.stroke();
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 34);
    c.fillText('~5 MİLYON', 345, barBaseY - humanH - 28);
    c.font = fontStr(style, 800, 26);
    c.fillStyle = P.slateMuted;
    c.fillText('İNSAN', 345, barBaseY + 38);

    // Dog bar (~300M!)
    const dogH = Math.max(12, maxBarH * dogGrow);
    const dogBarGrad = c.createLinearGradient(0, barBaseY - maxBarH, 0, barBaseY);
    dogBarGrad.addColorStop(0, P.gold);
    dogBarGrad.addColorStop(1, P.tealBright);
    c.fillStyle = dogBarGrad;
    roundedRectPath(c, 610, barBaseY - dogH, 210, dogH, 16);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4.5;
    c.stroke();

    const displayedM = Math.round(300 * dogGrow);
    c.fillStyle = P.teal;
    c.font = fontStr(style, 900, 42);
    c.fillText(`~${displayedM} MİLYON`, 715, barBaseY - dogH - 32);
    c.font = fontStr(style, 800, 26);
    c.fillStyle = P.ink;
    c.fillText('KÖPEK', 715, barBaseY + 38);

    // Compact "60×’a kadar" callout chip once dog bar peaks
    if (progress > 0.52) {
      const chipS = backOut(clamp((progress - 0.52) / 0.2));
      withSafeContext(c, (cc) => {
        cc.translate(492, 470);
        cc.scale(chipS, chipS);
        drawInkCard(cc, -72, -34, 144, 68, 18, P.gold, 4, 4);
        cc.fillStyle = P.ink;
        cc.font = fontStr(style, 900, 30);
        cc.fillText('~60×', 0, 1);
      });
    }
    c.restore();

    // Stylized dog snout close-up showing glowing olfactory receptors
    const noseZoom = lerp(1.62, 1.76, easeInOut(progress));
    drawDogNoseCloseUp(c, W * 0.5, 1020, noseZoom, t);

    // Small clean caption tag directly under snout window
    drawInkCard(c, 290, 1255, 500, 48, 14, P.teal, 3.5, 0);
    c.fillStyle = P.white;
    c.font = fontStr(style, 700, 22);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KOKU ALICI BÖLGESİ (ŞEMATİK)', W * 0.5, 1280);

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  renderEntryTransition(ctx, 'scientificFocusZoom', progress, P.mint, 0.12);
  drawTopSceneTag(ctx, '1. NEDEN · KOKU DUYUSU', P.mint, P.ink, style);
}

/** Scene 4: VOCs from breath, sweat, and urine entering dog's sniffing nose -> neural signal. */
function renderDD4Vocs(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const floorY = 1235;
  withSafeContext(ctx, (c) => {
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    // Soft translucent cream overlay so scientific VOC graphics pop cleanly
    c.fillStyle = 'rgba(255, 248, 230, 0.62)';
    c.fillRect(0, 0, W, floorY);

    // Three VOC source badges timed directly to spoken words ("nefes", "ter", "idrar")
    const sources: Array<{
      label: string;
      appear: number;
      y: number;
      bg: string;
      kind: 'breath' | 'sweat' | 'urine';
    }> = [
      { label: 'NEFES', appear: 0.14, y: 400, bg: P.sky, kind: 'breath' },
      { label: 'TER', appear: 0.30, y: 605, bg: P.mint, kind: 'sweat' },
      { label: 'İDRAR', appear: 0.44, y: 810, bg: P.gold, kind: 'urine' },
    ];

    for (const src of sources) {
      const sp = backOut(clamp((progress - src.appear) / 0.18));
      if (sp <= 0.01) continue;
      withSafeContext(c, (sc) => {
        sc.translate(225, src.y);
        sc.scale(sp, sp);
        drawInkCard(sc, -135, -72, 270, 144, 24, src.bg, 5, 6);

        // Clean flat icon
        sc.strokeStyle = P.ink;
        sc.lineWidth = 5;
        sc.lineCap = 'round';
        if (src.kind === 'breath') {
          sc.beginPath();
          sc.moveTo(-88, -12);
          sc.quadraticCurveTo(-56, -28, -32, -12);
          sc.moveTo(-94, 8);
          sc.quadraticCurveTo(-56, -4, -22, 8);
          sc.moveTo(-80, 26);
          sc.quadraticCurveTo(-52, 18, -34, 28);
          sc.stroke();
        } else {
          sc.fillStyle = P.white;
          sc.beginPath();
          sc.moveTo(-62, -32);
          sc.bezierCurveTo(-36, -2, -36, 28, -62, 30);
          sc.bezierCurveTo(-88, 28, -88, -2, -62, -32);
          sc.closePath();
          sc.fill();
          sc.stroke();
        }

        sc.fillStyle = P.ink;
        sc.font = fontStr(style, 900, 32);
        sc.textAlign = 'left';
        sc.textBaseline = 'middle';
        sc.fillText(src.label, -8, 2);
      });
    }

    // Dog on the right deeply sniffing incoming VOC molecules
    const dogPose = evaluateDogMotion('sniffDeep', t, 'curiosity', { lookX: 0.5, lookY: -0.1 });
    const anchors = drawAnimatedVetNotDog(c, 785, floorY + 10, 1.72, -1, dogPose);

    // Floating hexagon VOC molecule particles curving from each active source to dog's nose
    for (let sIdx = 0; sIdx < sources.length; sIdx++) {
      const src = sources[sIdx];
      if (progress < src.appear) continue;
      for (let m = 0; m < 3; m++) {
        const ph = ((t * 0.58 + sIdx * 0.27 + m * 0.33) % 1);
        const mx = lerp(360, anchors.noseWorld.x + 8, easeInOut(ph));
        const my =
          lerp(src.y, anchors.noseWorld.y, easeInOut(ph)) +
          Math.sin(ph * Math.PI * 2 + sIdx) * 28;
        const r = 16 - ph * 5;
        withSafeContext(c, (mc) => {
          mc.globalAlpha = Math.sin(ph * Math.PI) * 0.95;
          mc.translate(mx, my);
          mc.rotate(t * 1.1 + m);
          mc.fillStyle = src.bg;
          mc.strokeStyle = P.ink;
          mc.lineWidth = 3;
          mc.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (k * Math.PI) / 3;
            const hx = Math.cos(ang) * r;
            const hy = Math.sin(ang) * r;
            if (k === 0) mc.moveTo(hx, hy);
            else mc.lineTo(hx, hy);
          }
          mc.closePath();
          mc.fill();
          mc.stroke();
        });
      }
    }

    // Small clean "VOC" legend badge floating in upper right
    if (progress > 0.42) {
      const vp = backOut(clamp((progress - 0.42) / 0.2));
      withSafeContext(c, (vc) => {
        vc.translate(760, 420);
        vc.scale(vp, vp);
        drawInkCard(vc, -185, -72, 370, 144, 24, P.white, 5, 6);
        vc.fillStyle = P.teal;
        vc.font = fontStr(style, 900, 40);
        vc.textAlign = 'center';
        vc.textBaseline = 'middle';
        vc.fillText('VOC', 0, -20);
        vc.fillStyle = P.ink;
        vc.font = fontStr(style, 700, 23);
        vc.fillText('Uçucu Koku Molekülleri', 0, 28);
      });
    }

    // Neural signal impulse from nose toward head/brain
    renderScientificGraphic(
      c,
      {
        type: 'neuralSignal',
        startTime: 0,
        endTime: 10,
        x: anchors.noseWorld.x,
        y: anchors.noseWorld.y,
        target: { x: anchors.headWorld.x + 24, y: anchors.headWorld.y - 36 },
        color: P.gold,
        secondaryColor: P.tealBright,
        scale: 1.0,
      },
      t
    );

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.12)', 'rgba(167, 243, 208, 0.04)');
  });

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.12);
  drawTopSceneTag(ctx, 'UÇUCU KOKU MOLEKÜLLERİ', P.gold, P.ink, style);
}

/** Scene 5: Trained diabetic-alert dog + controlled research scent cones. */
function renderDD5Studies(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const floorY = 1235;
  withSafeContext(ctx, (c) => {
    drawRoomBackdropAsset(c, W, H, 'tile', { floorY, wainscoting: false });
    c.fillStyle = 'rgba(255, 248, 230, 0.45)';
    c.fillRect(0, 0, W, floorY);

    // Top-left card: Glucose drop illustration (DÜŞÜK KAN ŞEKERİ)
    const gP = backOut(clamp(progress / 0.22));
    withSafeContext(c, (gc) => {
      gc.translate(295, 455);
      gc.scale(gP, gP);
      drawInkCard(gc, -210, -145, 420, 290, 26, P.white, 5, 7);

      // Stylized glucometer screen
      drawInkCard(gc, -172, -108, 344, 130, 18, P.cream, 3.5, 0);
      // Trend line sloping gently down
      gc.strokeStyle = P.teal;
      gc.lineWidth = 6;
      gc.lineCap = 'round';
      gc.beginPath();
      gc.moveTo(-136, -68);
      gc.lineTo(-52, -56);
      gc.lineTo(20, -28);
      gc.lineTo(106, -4);
      gc.stroke();
      // Amber pulse dot at low end
      const pulse = 1 + Math.sin(t * 6) * 0.2;
      gc.fillStyle = P.gold;
      gc.beginPath();
      gc.arc(106, -4, 11 * pulse, 0, Math.PI * 2);
      gc.fill();
      gc.strokeStyle = P.ink;
      gc.lineWidth = 3;
      gc.stroke();

      gc.fillStyle = P.ink;
      gc.font = fontStr(style, 900, 27);
      gc.textAlign = 'center';
      gc.textBaseline = 'middle';
      gc.fillText('DÜŞÜK KAN ŞEKERİ', 0, 68);
      gc.fillStyle = P.slateMuted;
      gc.font = fontStr(style, 700, 20);
      gc.fillText('Diyabet uyarı eğitimi', 0, 106);
    });

    // Top-right card: Controlled lab double-blind scent jars (ARAŞTIRMA)
    const lP = backOut(clamp((progress - 0.28) / 0.22));
    withSafeContext(c, (lc) => {
      lc.translate(785, 455);
      lc.scale(lP, lP);
      drawInkCard(lc, -210, -145, 420, 290, 26, P.white, 5, 7);

      // Three neat lab scent sample cones on a tray
      for (let i = 0; i < 3; i++) {
        const sx = -112 + i * 112;
        const isTarget = i === 1;
        lc.fillStyle = isTarget ? P.mint : P.cream;
        lc.strokeStyle = P.ink;
        lc.lineWidth = 4;
        lc.beginPath();
        lc.moveTo(sx - 30, 12);
        lc.lineTo(sx - 18, -68);
        lc.lineTo(sx + 18, -68);
        lc.lineTo(sx + 30, 12);
        lc.closePath();
        lc.fill();
        lc.stroke();

        // Top opening ring
        lc.fillStyle = isTarget ? P.tealBright : P.sky;
        lc.beginPath();
        lc.ellipse(sx, -68, 18, 7, 0, 0, Math.PI * 2);
        lc.fill();
        lc.stroke();

        if (isTarget) {
          // Subtle check ring above middle sample
          lc.fillStyle = P.teal;
          lc.beginPath();
          lc.arc(sx, -102, 16, 0, Math.PI * 2);
          lc.fill();
          lc.strokeStyle = P.white;
          lc.lineWidth = 3.5;
          lc.beginPath();
          lc.moveTo(sx - 7, -102);
          lc.lineTo(sx - 1, -96);
          lc.lineTo(sx + 8, -108);
          lc.stroke();
        }
      }

      lc.fillStyle = P.ink;
      lc.font = fontStr(style, 900, 27);
      lc.textAlign = 'center';
      lc.textBaseline = 'middle';
      lc.fillText('LAB. ARAŞTIRMALARI', 0, 68);
      lc.fillStyle = P.slateMuted;
      lc.font = fontStr(style, 700, 20);
      lc.fillText('Kontrollü numune testleri', 0, 106);
    });

    // Main stage: Owner standing calm on the left, trained dog wearing teal vest alerting with gentle paw-tap!
    const humanPose = evaluateHumanMotion('idleBreathing', t, ['lookAtCat'], progress, 'curiosity');
    drawAnimatedVetNotHuman(c, 335, floorY, 1.56, 1, humanPose);

    const dogPose = evaluateDogMotion('alertSit', t, 'alert', {
      lookX: 0.4,
      lookY: -0.48,
      serviceVest: true,
    });
    const anchors = drawAnimatedVetNotDog(c, 675, floorY + 8, 1.4, -1, dogPose);

    // Subtle golden alert ripple at dog's lifted paw when tapping
    const tapWave = Math.max(0, Math.sin(t * 3.4));
    if (tapWave > 0.55) {
      const rp = (tapWave - 0.55) / 0.45;
      c.save();
      c.strokeStyle = P.gold;
      c.lineWidth = 5;
      c.globalAlpha = 1 - rp;
      c.beginPath();
      c.arc(anchors.pawWorld.x - 16, anchors.pawWorld.y - 12, 18 + rp * 34, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }

    // Small clean pill labeling the trained vest dog
    drawInkCard(c, 555, floorY + 26, 260, 44, 14, P.teal, 3, 0);
    c.fillStyle = P.white;
    c.font = fontStr(style, 800, 20);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('EĞİTİMLİ KÖPEK', 685, floorY + 49);

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  renderEntryTransition(ctx, 'cameraPush', progress, P.cream, 0.12);
  drawTopSceneTag(ctx, 'BİLİMSEL ARAŞTIRMALAR', P.sky, P.ink, style);
}

/** Scene 6: Second reason — Observation (voice tone, posture, daily routine). */
function renderDD6BehaviorCues(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const floorY = 1235;
  withSafeContext(ctx, (c) => {
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 740, 300, 230, 310, { arched: false, withCurtains: true, castBeam: false });
    drawWallFrameAsset(c, 120, 355, 190, 140, P.sky, 'hills');
    drawRugAsset(c, 530, floorY + 26, 400, 56);
    drawPlantAsset(c, 960, floorY, 0.95);

    // Three cue badges popping in on spoken words: "ses tonu", "duruş", "rutin"
    const cues: Array<{ text: string; appear: number; x: number; bg: string }> = [
      { text: 'SES TONU', appear: 0.25, x: 215, bg: P.mint },
      { text: 'DURUŞ', appear: 0.44, x: 525, bg: P.gold },
      { text: 'RUTİN', appear: 0.60, x: 825, bg: P.sky },
    ];
    for (const item of cues) {
      const s = backOut(clamp((progress - item.appear) / 0.16));
      if (s <= 0.01) continue;
      withSafeContext(c, (bc) => {
        bc.translate(item.x, 340);
        bc.scale(s, s);
        drawInkCard(bc, -124, -40, 248, 80, 20, item.bg, 4.5, 5);
        bc.fillStyle = P.ink;
        bc.font = fontStr(style, 900, 28);
        bc.textAlign = 'center';
        bc.textBaseline = 'middle';
        bc.fillText(item.text, 0, 1);
      });
    }

    // Owner walking slowly left-to-center looking slightly tired
    const walkX = lerp(225, 435, easeInOut(clamp(progress / 0.85)));
    const humanPose = evaluateHumanMotion('walk', t * 0.65, [], progress, 'worry');
    drawAnimatedVetNotHuman(c, walkX, floorY, 1.56, 1, humanPose);

    // Sound wave emanating near owner's voice when "ses tonu" hits
    if (progress > 0.22) {
      renderScientificGraphic(
        c,
        {
          type: 'soundWave',
          startTime: 0,
          endTime: 10,
          x: walkX + 86,
          y: floorY - 520,
          angle: 0.12,
          scale: 1.05,
          color: P.tealBright,
          opacity: 0.9,
        },
        t
      );
    }

    // Mini clock icon floating for "rutin"
    if (progress > 0.56) {
      const cp = backOut(clamp((progress - 0.56) / 0.18));
      withSafeContext(c, (kc) => {
        kc.translate(540, 560);
        kc.scale(cp, cp);
        kc.fillStyle = P.white;
        applyCentralStroke(kc, { tier: 'outer' });
        kc.beginPath();
        kc.arc(0, 0, 44, 0, Math.PI * 2);
        kc.fill();
        kc.stroke();
        kc.lineWidth = 5;
        kc.beginPath();
        kc.moveTo(0, 0);
        kc.lineTo(0, -24);
        kc.moveTo(0, 0);
        kc.lineTo(Math.cos(t * 2.5) * 20, Math.sin(t * 2.5) * 20);
        kc.stroke();
      });
    }

    // Dog seated attentively on the right, tracking owner with eyes & perked ears
    const lookY = lerp(-0.35, -0.45, progress);
    const dogPose = evaluateDogMotion('watchTrack', t, 'curiosity', { lookX: 0.45, lookY });
    const anchors = drawAnimatedVetNotDog(c, 775, floorY + 12, 1.4, -1, dogPose);

    // Subtle dotted observation sight-line from dog's eyes toward owner
    c.save();
    c.strokeStyle = 'rgba(15, 118, 110, 0.35)';
    c.lineWidth = 4;
    c.setLineDash([10, 10]);
    c.beginPath();
    c.moveTo(anchors.headWorld.x - 36, anchors.headWorld.y - 12);
    c.lineTo(walkX + 60, floorY - 490);
    c.stroke();
    c.restore();

    renderSoftDirectionalLight(c, 260, 420, 540, 'rgba(255, 248, 230, 0.12)', 'rgba(167, 243, 208, 0.04)');
  });

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.12);
  drawTopSceneTag(ctx, '2. NEDEN · GÖZLEM GÜCÜ', P.sky, P.ink, style);
}

/** Scene 7: Warm payoff — "Yani bazı değişimleri koku ve davranış ipuçlarıyla algılayabilirler." */
function renderDD7Payoff(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const cam = evaluateCamera(
    {
      type: 'pullOut',
      fromZoom: 1.07,
      toZoom: 1.0,
      focusX: 540,
      focusY: 940,
    },
    progress,
    t
  );

  const floorY = 1235;
  withSafeContext(ctx, (c) => {
    applyCameraTransform(c, cam);
    drawRoomBackdropAsset(c, W, H, 'wood', { floorY, wainscoting: true });
    drawWindowAsset(c, 110, 300, 240, 330, {
      arched: true,
      withCurtains: true,
      castBeam: true,
      beamBottomY: floorY + 50,
    });
    drawWallFrameAsset(c, 730, 355, 200, 145, P.mint, 'leaf');
    drawRugAsset(c, 540, floorY + 24, 385, 56);
    drawPlantAsset(c, 925, floorY, 1.04);

    // Warm soft mint & gold halo uniting owner and dog
    const haloR = lerp(240, 320, easeOut(progress)) + Math.sin(t * 2.4) * 10;
    const halo = c.createRadialGradient(540, 960, 40, 540, 960, haloR);
    halo.addColorStop(0, 'rgba(167, 243, 208, 0.65)');
    halo.addColorStop(0.65, 'rgba(251, 191, 36, 0.20)');
    halo.addColorStop(1, 'rgba(255, 248, 230, 0)');
    c.fillStyle = halo;
    c.beginPath();
    c.arc(540, 960, haloR, 0, Math.PI * 2);
    c.fill();

    // Two clean summary icons joining together above them
    const joinP = easeOut(clamp(progress / 0.35));
    const leftX = lerp(260, 390, joinP);
    const rightX = lerp(820, 690, joinP);

    drawInkCard(c, leftX - 130, 465, 260, 82, 22, P.mint, 4.5, 5);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 28);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KOKU İPUCU', leftX, 507);

    drawInkCard(c, rightX - 130, 465, 260, 82, 22, P.sky, 4.5, 5);
    c.fillStyle = P.ink;
    c.fillText('DAVRANIŞ', rightX, 507);

    // Plus circle in center
    drawInkCard(c, 512, 478, 56, 56, 28, P.gold, 4, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 900, 36);
    c.fillText('+', 540, 507);

    // Smiling owner & happy wagging dog side by side
    const humanPose = evaluateHumanMotion('petCat', t, [], progress, 'happiness');
    drawAnimatedVetNotHuman(c, 420, floorY, 1.56, 1, humanPose);

    const dogPose = evaluateDogMotion('happyWag', t, 'happiness', { lookX: 0.35, lookY: -0.35 });
    drawAnimatedVetNotDog(c, 650, floorY + 12, 1.4, -1, dogPose);

    // Floating warm heart badge
    const hy = 690 - Math.sin(t * 2.6) * 8;
    withSafeContext(c, (hc) => {
      hc.translate(540, hy);
      hc.fillStyle = P.gold;
      hc.strokeStyle = P.ink;
      hc.lineWidth = 4;
      hc.beginPath();
      hc.moveTo(0, 14);
      hc.bezierCurveTo(-24, -4, -22, -26, 0, -10);
      hc.bezierCurveTo(22, -26, 24, -4, 0, 14);
      hc.closePath();
      hc.fill();
      hc.stroke();
    });

    renderWindowLight(c, 230, 320, 620, floorY + 40, 0.12);
    renderSoftDirectionalLight(c, 260, 420, 540, 'rgba(255, 248, 230, 0.12)', 'rgba(167, 243, 208, 0.04)');
  });

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.12);
  drawTopSceneTag(ctx, 'DOĞAL BİYOLOJİK ALGI', P.mint, P.ink, style);
}

/** Scene 8: Safe clinical boundary — "Ancak köpekler tanı testi değildir. Şüphede doktora başvurun." */
function renderDD8ClinicalNote(
  ctx: CanvasRenderingContext2D,
  progress: number,
  t: number,
  style: TextStyleSettings
) {
  const floorY = 1230;
  withSafeContext(ctx, (c) => {
    drawRoomBackdropAsset(c, W, H, 'clinic', { floorY });
    drawClinicCabinetAsset(c, 110, floorY, 0.9);
    drawPlantAsset(c, 920, floorY, 0.96);
    renderContactShadow(c, 540, floorY + 6, 320, 16, 0.12);

    // Crisp, calm, authoritative top notice card (non-alarmist)
    const cp = backOut(clamp(progress / 0.22));
    withSafeContext(c, (cc) => {
      cc.translate(W * 0.5, 420);
      cc.scale(cp, cp);
      drawInkCard(cc, -400, -120, 800, 240, 30, P.white, 6, 8);

      // Medical cross circle on left
      cc.fillStyle = P.teal;
      cc.strokeStyle = P.ink;
      cc.lineWidth = 4.5;
      cc.beginPath();
      cc.arc(-280, 0, 64, 0, Math.PI * 2);
      cc.fill();
      cc.stroke();
      cc.fillStyle = P.white;
      cc.fillRect(-306, -12, 52, 24);
      cc.fillRect(-292, -26, 24, 52);

      cc.textAlign = 'left';
      cc.textBaseline = 'middle';
      cc.fillStyle = P.red;
      cc.font = fontStr(style, 900, 36);
      cc.fillText('TANI TESTİ DEĞİLDİR', -182, -32);
      cc.fillStyle = P.ink;
      cc.font = fontStr(style, 700, 28);
      cc.fillText('Sağlık şüphesinde doktora,', -182, 18);
      cc.fillText('hayvanınız için veterinere danışın.', -182, 54);
    });

    // Subtle warning pulse accent
    renderScientificGraphic(
      c,
      {
        type: 'warningPulse',
        startTime: 0,
        endTime: 10,
        x: 260,
        y: 420,
        scale: 1.0,
        color: P.gold,
        opacity: 0.45,
      },
      t
    );

    // Friendly clinician/vet beside calm seated dog
    drawAnimatedVetNotVet(c, 405, floorY, 1.54, t);
    const dogPose = evaluateDogMotion('sitCalm', t, 'relaxed', { lookX: -0.25, lookY: -0.25 });
    drawAnimatedVetNotDog(c, 690, floorY + 12, 1.38, -1, dogPose);

    // Clean footer disclaimer strip safely below subtitles zone edge
    drawInkCard(c, 84, 1656, 912, 76, 16, P.cream, 3, 0);
    c.fillStyle = P.ink;
    c.font = fontStr(style, 700, 23);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(
      'Genel bilgilendirme amaçlıdır; tıbbi tanı ve tedavi yerine geçmez.',
      W * 0.5,
      1695
    );

    renderSoftDirectionalLight(c, 260, 420, 520, 'rgba(255, 248, 230, 0.10)', 'rgba(167, 243, 208, 0.03)');
  });

  // Gentle warm cream bridge in final 0.35s for seamless Shorts loop back to DD1_HOOK
  if (progress > 0.91) {
    const lp = clamp((progress - 0.91) / 0.09);
    ctx.save();
    ctx.fillStyle = P.cream;
    ctx.globalAlpha = lp * 0.45;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  renderEntryTransition(ctx, 'softMask', progress, P.cream, 0.12);
  drawTopSceneTag(ctx, 'ÖNEMLİ HATIRLATMA', P.gold, P.ink, style);
}

export function renderDogDiseaseScene(
  ctx: CanvasRenderingContext2D,
  sceneId: DogDiseaseSceneId,
  progress: number,
  t: number,
  style: TextStyleSettings
): void {
  switch (sceneId) {
    case 'DD1_HOOK':
      renderDD1Hook(ctx, progress, t, style);
      break;
    case 'DD2_CURIOSITY':
      renderDD2Curiosity(ctx, progress, t, style);
      break;
    case 'DD3_OLFACTION':
      renderDD3Olfaction(ctx, progress, t, style);
      break;
    case 'DD4_VOCS':
      renderDD4Vocs(ctx, progress, t, style);
      break;
    case 'DD5_STUDIES':
      renderDD5Studies(ctx, progress, t, style);
      break;
    case 'DD6_BEHAVIOR_CUES':
      renderDD6BehaviorCues(ctx, progress, t, style);
      break;
    case 'DD7_PAYOFF':
      renderDD7Payoff(ctx, progress, t, style);
      break;
    case 'DD8_CLINICAL_NOTE':
      renderDD8ClinicalNote(ctx, progress, t, style);
      break;
  }
}

import type { CharacterQuality } from '../registry/characterRegistry';

/**
 * Vet Not v3.6.1 — Shared 10-Layer Premium Eye Renderer
 *
 * Implements all 10 mandated eye layers for expressive cinematic cartoon eyes:
 *   1. Eye shape (almond/oval clip)
 *   2. Sclera (warm-white base, never harsh flat blue-white)
 *   3. Iris base color
 *   4. Layered iris gradient (outer rim -> main iris -> bright lower bounce ring)
 *   5. Species-appropriate pupil (feline vertical oval / canine & human round, dilation-aware)
 *   6. Upper eyelid (blink, sleepy, relaxed, worried, determined tilt)
 *   7. Lower eyelid (smile cheek push / discomfort squint / happy crescent)
 *   8. Primary specular highlight (top-left key light catchlight)
 *   9. Secondary specular highlight (bottom-right warm bounce catchlight)
 *  10. Subtle upper-lid cast eye shadow over sclera & iris
 */

export interface PremiumEyeParams {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  species: 'feline' | 'canine' | 'human';
  irisColor: string;
  irisInnerColor: string;
  irisRimColor?: string;
  outlineColor?: string;
  /** Normalized gaze vector (-1..1). Independent of head rotation. */
  lookX: number;
  lookY: number;
  /** 0 = fully closed blink, 1 = fully open. */
  openAmount: number;
  /** 0..0.75 upper lid droop (sleepy/relaxed/serious). */
  upperLidDroop?: number;
  /** Radians angle tilt on upper lid (+ slopes down toward center for serious/alert). */
  upperLidTilt?: number;
  /** 0..0.75 lower lid push up (smiling/squint/discomfort). */
  lowerLidLift?: number;
  /** Pupil dilation factor (0.55 constricted .. 1.35 dilated in curiosity/fear). */
  pupilScale?: number;
  /** Special closed-eye happy arch (^^) or tight squint (><) for expressive beats. */
  closedMode?: 'normal' | 'happyArch' | 'relaxedCurve' | 'tightSquint';
  /** Eyelash flair for female human characters or expressive top rim. */
  lashes?: 'none' | 'subtle' | 'feminine';
  /** Which side of face (+1 right eye on screen, -1 left eye on screen) for lash flair. */
  side?: 1 | -1;
  quality: CharacterQuality;
}

export function drawPremiumEye(ctx: CanvasRenderingContext2D, p: PremiumEyeParams): void {
  const outline = p.outlineColor ?? '#0B2F3A';
  const side = p.side ?? 1;
  const open = Math.max(0, Math.min(1.18, p.openAmount));

  ctx.save();
  ctx.translate(p.cx, p.cy);

  // Special fully-closed expressive curves (happy arch, calm reassuring curve, pain squint)
  if (open < 0.16 || p.closedMode === 'happyArch' || p.closedMode === 'relaxedCurve' || p.closedMode === 'tightSquint') {
    ctx.strokeStyle = outline;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2.6, p.rx * 0.28);
    ctx.beginPath();
    if (p.closedMode === 'happyArch') {
      ctx.moveTo(-p.rx * 0.92, p.ry * 0.18);
      ctx.quadraticCurveTo(0, -p.ry * 0.72, p.rx * 0.92, p.ry * 0.18);
    } else if (p.closedMode === 'tightSquint') {
      // Species-appropriate discomfort squint
      ctx.moveTo(-p.rx * 0.85 * side, -p.ry * 0.35);
      ctx.lineTo(p.rx * 0.55 * side, p.ry * 0.08);
      ctx.lineTo(-p.rx * 0.75 * side, p.ry * 0.42);
    } else {
      // Relaxed/blink soft downward arc
      ctx.moveTo(-p.rx * 0.9, -p.ry * 0.04);
      ctx.quadraticCurveTo(0, p.ry * 0.36, p.rx * 0.9, -p.ry * 0.04);
    }
    ctx.stroke();

    // Subtle lash flick on closed feminine eye
    if (p.lashes === 'feminine') {
      ctx.lineWidth = Math.max(2.0, p.rx * 0.18);
      ctx.beginPath();
      ctx.moveTo(side * p.rx * 0.78, p.closedMode === 'happyArch' ? p.ry * 0.06 : p.ry * 0.02);
      ctx.lineTo(side * p.rx * 1.12, p.closedMode === 'happyArch' ? -p.ry * 0.14 : -p.ry * 0.18);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const effRy = p.ry * Math.min(1.12, open);

  // Layer 1: Eye shape path (slightly almond for feline/human, warm rounded oval for canine)
  const traceEyeShape = () => {
    ctx.beginPath();
    if (p.species === 'feline') {
      ctx.moveTo(-p.rx, effRy * 0.08);
      ctx.bezierCurveTo(-p.rx * 0.92, -effRy * 1.05, p.rx * 0.92, -effRy * 1.05, p.rx, effRy * 0.04);
      ctx.bezierCurveTo(p.rx * 0.86, effRy * 1.02, -p.rx * 0.86, effRy * 1.02, -p.rx, effRy * 0.08);
      ctx.closePath();
    } else {
      ctx.ellipse(0, 0, p.rx, effRy, 0, 0, Math.PI * 2);
    }
  };

  // Clip interior for Layers 2..10
  ctx.save();
  traceEyeShape();
  ctx.clip();

  // Layer 2: Warm Sclera
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(-p.rx * 1.3, -p.ry * 1.3, p.rx * 2.6, p.ry * 2.6);

  // Gaze offset clamped smoothly inside eye bounds
  const maxGx = p.rx * 0.28;
  const maxGy = effRy * 0.22;
  const gx = Math.max(-1, Math.min(1, p.lookX)) * maxGx;
  const gy = Math.max(-1, Math.min(1, p.lookY)) * maxGy;

  const irisRx = p.rx * (p.species === 'feline' ? 0.76 : 0.68);
  const irisRy = p.ry * (p.species === 'feline' ? 0.84 : 0.78);

  // Layer 3 & 4: Iris base + layered gradient (rim -> base -> warm lower bounce)
  if (p.quality === 'preview') {
    ctx.fillStyle = p.irisColor;
  } else {
    const ig = ctx.createRadialGradient(
      gx,
      gy + irisRy * 0.34,
      irisRx * 0.12,
      gx,
      gy,
      Math.max(irisRx, irisRy) * 1.05
    );
    ig.addColorStop(0, p.irisInnerColor);
    ig.addColorStop(0.58, p.irisColor);
    ig.addColorStop(1, p.irisRimColor ?? outline);
    ctx.fillStyle = ig;
  }
  ctx.beginPath();
  ctx.ellipse(gx, gy, irisRx, irisRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle iris outer ring definition in cinematic mode
  if (p.quality === 'cinematic') {
    ctx.strokeStyle = p.irisRimColor ?? outline;
    ctx.lineWidth = Math.max(1.1, p.rx * 0.08);
    ctx.stroke();
  }

  // Layer 5: Species-appropriate pupil
  const dil = Math.max(0.55, Math.min(1.38, p.pupilScale ?? 1.0));
  const pupilRx =
    p.species === 'feline' ? irisRx * 0.48 * dil : irisRx * 0.56 * dil;
  const pupilRy =
    p.species === 'feline' ? irisRy * 0.74 * Math.min(1.2, dil) : irisRy * 0.58 * dil;

  ctx.fillStyle = '#091B22';
  ctx.beginPath();
  ctx.ellipse(gx, gy, pupilRx, pupilRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layer 10: Subtle upper-lid cast shadow over sclera & upper iris (gives 2.5D depth!)
  if (p.quality !== 'preview') {
    const sg = ctx.createLinearGradient(0, -effRy, 0, -effRy * 0.05);
    sg.addColorStop(0, 'rgba(11, 47, 58, 0.32)');
    sg.addColorStop(1, 'rgba(11, 47, 58, 0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-p.rx * 1.2, -effRy * 1.1, p.rx * 2.4, effRy * 1.15);
  }

  // Layer 8: Primary specular highlight (bright crisp top-left catchlight)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(
    gx - irisRx * 0.32,
    gy - irisRy * 0.32,
    irisRx * 0.30,
    irisRy * 0.25,
    -0.35,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Layer 9: Secondary specular highlight (soft bottom-right bounce dot)
  if (p.quality !== 'preview') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(gx + irisRx * 0.30, gy + irisRy * 0.32, irisRx * 0.13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 6: Upper eyelid droop / emotional tilt
  const droop = Math.max(0, Math.min(0.78, p.upperLidDroop ?? 0));
  const tilt = p.upperLidTilt ?? 0;
  if (droop > 0.02 || Math.abs(tilt) > 0.02) {
    ctx.save();
    ctx.rotate(tilt);
    const lidY = -effRy + droop * effRy * 1.75;
    ctx.fillStyle = 'rgba(11, 47, 58, 0.14)';
    ctx.fillRect(-p.rx * 1.4, -effRy * 1.6, p.rx * 2.8, lidY + effRy * 1.6 + 2.5);
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2.2, p.rx * 0.2);
    ctx.beginPath();
    ctx.moveTo(-p.rx * 1.3, lidY);
    ctx.lineTo(p.rx * 1.3, lidY);
    ctx.stroke();
    ctx.restore();
  }

  // Layer 7: Lower eyelid lift (happy cheek push / squint)
  const lift = Math.max(0, Math.min(0.65, p.lowerLidLift ?? 0));
  if (lift > 0.02) {
    const lowY = effRy - lift * effRy * 1.25;
    ctx.fillStyle = '#FDFBF7';
    ctx.globalAlpha = 0.01; // keep clipped cleanly
    ctx.fillRect(-p.rx * 1.2, lowY, p.rx * 2.4, effRy * 1.4);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.8, p.rx * 0.14);
    ctx.beginPath();
    ctx.moveTo(-p.rx * 1.1, lowY + 2);
    ctx.quadraticCurveTo(0, lowY - p.ry * 0.14, p.rx * 1.1, lowY + 2);
    ctx.stroke();
  }

  ctx.restore(); // end interior clip

  // Crisp outer contour & thick expressive upper lash rim (signature style in all 4 reference sheets!)
  traceEyeShape();
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.5, p.rx * 0.12);
  ctx.stroke();

  // Thick upper eyelash line
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(2.6, p.rx * (p.lashes === 'feminine' ? 0.30 : 0.24));
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-p.rx * 0.96, -effRy * 0.06);
  ctx.bezierCurveTo(-p.rx * 0.72, -effRy * 1.06, p.rx * 0.72, -effRy * 1.06, p.rx * 0.96, -effRy * 0.06);
  ctx.stroke();

  // Expressive outer eyelash wing(s) for female vet & owner
  if (p.lashes === 'feminine') {
    ctx.lineWidth = Math.max(2.0, p.rx * 0.18);
    ctx.beginPath();
    ctx.moveTo(side * p.rx * 0.86, -effRy * 0.22);
    ctx.quadraticCurveTo(side * p.rx * 1.14, -effRy * 0.38, side * p.rx * 1.22, -effRy * 0.52);
    ctx.stroke();
    if (p.quality === 'cinematic') {
      ctx.lineWidth = Math.max(1.4, p.rx * 0.12);
      ctx.beginPath();
      ctx.moveTo(side * p.rx * 0.92, -effRy * 0.02);
      ctx.lineTo(side * p.rx * 1.15, -effRy * 0.14);
      ctx.stroke();
    }
  }

  // Delicate upper eyelid crease line in cinematic mode
  if (p.quality === 'cinematic' && p.species === 'human') {
    ctx.strokeStyle = 'rgba(11, 47, 58, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-p.rx * 0.65, -effRy * 1.18);
    ctx.quadraticCurveTo(0, -effRy * 1.38, p.rx * 0.65, -effRy * 1.18);
    ctx.stroke();
  }

  ctx.restore();
}

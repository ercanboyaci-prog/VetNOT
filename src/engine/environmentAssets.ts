import { VET_NOT_PALETTE as P } from './brandPalette';
import {
  computeBowlAnchor,
  computeDoorAnchors,
  computeExamTableAnchor,
  computeFaucetAnchors,
  type DoorAnchorSet,
  type FaucetAnchorSet,
  type WorldAnchor,
} from './interactionPhysics';
import {
  applyCentralStroke,
  renderAmbientLight,
  renderContactShadow,
  renderSoftCastShadow,
  renderSubtleHighlight,
  renderWindowLight,
  roundedRectPath,
  withSafeContext,
} from './visualStyleEngine';

/**
 * Vet Not v3.4 — Reusable Environment Asset Library (Canvas 2D Vector)
 *
 * Categories:
 * 1. Home: doorway, window (w/ curtains), sofa, rug, coffeeTable, plant, bed, cabinet, hallwayBaseboard
 * 2. Bathroom: tiledWallAndFloor, sinkAndFaucet, towelRack, mirror, bathroomDoorway
 * 3. Pet Equipment: petBowl (food/water), litterBox, carrier, catToy, scratchingPost
 * 4. Vet Clinic: examTable, patientMonitor, ultrasound, clinicCabinet, examLamp, clinicStethoscope
 *
 * Every interactive prop returns exact world-space Interaction Anchors so characters
 * attach cleanly via Contact Constraint / 2-Bone IK without hardcoded screen coordinates.
 */

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ============================================================================
// SHARED ARCHITECTURAL BACKDROPS (Cached / Multi-Layer Friendly)
// ============================================================================

export function drawRoomBackdropAsset(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: 'wood' | 'tile' | 'clinic',
  options: { withRug?: boolean; panX?: number; floorY?: number; wainscoting?: boolean } = {}
): void {
  const floorY = options.floorY ?? 1140;
  const panX = options.panX ?? 0;

  withSafeContext(ctx, (c) => {
    // Wall fill
    c.fillStyle = style === 'clinic' ? '#F3FBF8' : P.cream;
    c.fillRect(-300, -100, width + 600, height + 200);

    c.translate(panX, 0);

    // Subtle organic mint brand corner accent (top-right)
    c.fillStyle = style === 'clinic' ? 'rgba(167, 243, 208, 0.42)' : 'rgba(167, 243, 208, 0.48)';
    c.beginPath();
    c.moveTo(745, -20);
    c.quadraticCurveTo(805, 82, 918, 66);
    c.quadraticCurveTo(1015, 52, 1110, 178);
    c.lineTo(1220, -20);
    c.closePath();
    c.fill();

    // Subtle secondary wall wainscoting / molding for architectural polish
    if (style === 'wood') {
      c.fillStyle = 'rgba(246, 222, 192, 0.28)';
      c.fillRect(-320, floorY - 190, width + 640, 190);
      // Chair rail molding
      c.fillStyle = '#EFE3C8';
      c.fillRect(-320, floorY - 196, width + 640, 12);
      c.strokeStyle = 'rgba(11, 47, 58, 0.14)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-320, floorY - 196);
      c.lineTo(width + 320, floorY - 196);
      c.moveTo(-320, floorY - 184);
      c.lineTo(width + 320, floorY - 184);
      c.stroke();

      // Subtle vertical panel recesses
      c.strokeStyle = 'rgba(11, 47, 58, 0.06)';
      c.lineWidth = 2.5;
      for (let px = -180; px < width + 240; px += 220) {
        roundedRectPath(c, px, floorY - 166, 178, 122, 8);
        c.stroke();
      }
    } else if (style === 'tile') {
      const bandTop = options.wainscoting ? 640 : 760;
      c.fillStyle = '#E8F6F2';
      c.fillRect(-320, bandTop, width + 640, floorY - bandTop);
      // Clean beveled subway ceramic tile joints
      c.strokeStyle = 'rgba(15, 118, 110, 0.12)';
      c.lineWidth = 2.2;
      const rowH = 54;
      const colW = 116;
      for (let row = 0, ty = bandTop; ty < floorY; row++, ty += rowH) {
        c.beginPath();
        c.moveTo(-320, ty);
        c.lineTo(width + 320, ty);
        c.stroke();
        const offset = row % 2 === 0 ? 0 : colW * 0.5;
        for (let tx = -320 + offset; tx < width + 320; tx += colW) {
          c.beginPath();
          c.moveTo(tx, ty);
          c.lineTo(tx, Math.min(floorY, ty + rowH));
          c.stroke();
        }
      }
      // Subtle top bullnose trim rail
      c.fillStyle = P.mint;
      c.fillRect(-320, bandTop - 12, width + 640, 14);
      c.strokeStyle = 'rgba(11, 47, 58, 0.25)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-320, bandTop - 12);
      c.lineTo(width + 320, bandTop - 12);
      c.moveTo(-320, bandTop + 2);
      c.lineTo(width + 320, bandTop + 2);
      c.stroke();
    } else if (style === 'clinic') {
      c.fillStyle = '#E2F5EE';
      c.fillRect(-320, floorY - 260, width + 640, 260);
      c.fillStyle = P.teal;
      c.globalAlpha = 0.18;
      c.fillRect(-320, floorY - 268, width + 640, 10);
      c.globalAlpha = 1;
    }

    // Crisp baseboard trim
    c.fillStyle = style === 'wood' ? '#FBF3E0' : '#D4ECE6';
    c.fillRect(-320, floorY - 26, width + 640, 26);
    c.strokeStyle = 'rgba(11, 47, 58, 0.22)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(-320, floorY - 26);
    c.lineTo(width + 320, floorY - 26);
    c.stroke();

    // Floor surface
    if (style === 'wood') {
      const fGrad = c.createLinearGradient(0, floorY, 0, height);
      fGrad.addColorStop(0, '#F3D6B3');
      fGrad.addColorStop(0.25, P.creamWarm);
      fGrad.addColorStop(1, '#EED0AA');
      c.fillStyle = fGrad;
      c.fillRect(-320, floorY, width + 640, height - floorY + 100);

      // Perspective-spaced horizontal wood planks & subtle stagger joints
      c.strokeStyle = P.woodLine;
      c.lineWidth = 3;
      const plankYs = [floorY + 62, floorY + 132, floorY + 210, floorY + 296, floorY + 390, floorY + 492, floorY + 602, floorY + 720];
      for (let i = 0; i < plankYs.length; i++) {
        const py = plankYs[i];
        c.beginPath();
        c.moveTo(-320, py);
        c.lineTo(width + 320, py);
        c.stroke();
        const prevY = i === 0 ? floorY : plankYs[i - 1];
        const jointShift = (i * 173) % 340;
        for (let jx = -240 + jointShift; jx < width + 240; jx += 340) {
          c.beginPath();
          c.moveTo(jx, prevY);
          c.lineTo(jx, py);
          c.stroke();
        }
      }
    } else {
      const tGrad = c.createLinearGradient(0, floorY, 0, height);
      tGrad.addColorStop(0, style === 'clinic' ? '#DCEFE9' : '#DCF0EC');
      tGrad.addColorStop(0.5, '#E8F6F3');
      tGrad.addColorStop(1, '#D3E8E3');
      c.fillStyle = tGrad;
      c.fillRect(-320, floorY, width + 640, height - floorY + 100);

      // Perspective ceramic floor tiles fanning gently from horizon center
      c.strokeStyle = 'rgba(15, 118, 110, 0.16)';
      c.lineWidth = 2.8;
      const rowYs = [floorY + 56, floorY + 120, floorY + 194, floorY + 278, floorY + 372, floorY + 478, floorY + 596, floorY + 726];
      for (const ry of rowYs) {
        c.beginPath();
        c.moveTo(-320, ry);
        c.lineTo(width + 320, ry);
        c.stroke();
      }
      const center = width * 0.5;
      for (let k = -6; k <= 6; k++) {
        const topX = center + k * 125;
        const botX = center + k * 192;
        c.beginPath();
        c.moveTo(topX, floorY);
        c.lineTo(botX, height + 60);
        c.stroke();
      }
      // Subtle glossy alternating tile sheen
      c.fillStyle = 'rgba(255, 255, 255, 0.22)';
      for (let k = -4; k <= 3; k += 2) {
        const x1 = center + k * 125;
        const x2 = center + (k + 1) * 125;
        const bx1 = center + k * 138;
        const bx2 = center + (k + 1) * 138;
        c.beginPath();
        c.moveTo(x1, floorY);
        c.lineTo(x2, floorY);
        c.lineTo(bx2, floorY + 120);
        c.lineTo(bx1, floorY + 120);
        c.closePath();
        c.fill();
      }
    }

    // Soft wall-floor contact ambient occlusion line
    renderSoftCastShadow(c, -320, floorY, width + 640, 26, 0, 0.11);
    c.strokeStyle = 'rgba(11, 47, 58, 0.34)';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(-320, floorY);
    c.lineTo(width + 320, floorY);
    c.stroke();

    if (options.withRug) {
      drawRugAsset(c, width * 0.5, floorY + 148, 445, 102);
    }
  });

  // Gentle top-left ambient light tint
  renderAmbientLight(
    ctx,
    width,
    height,
    style === 'tile' ? 'coolBathroom' : style === 'clinic' ? 'clinic' : 'warmHome',
    0.9
  );
}

// ============================================================================
// 1. HOME ASSETS
// ============================================================================

/** Frameless soft #67B7B0 teal oval rug with subtle woven concentric highlight rings. */
export function drawRugAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  withSafeContext(ctx, (c) => {
    // Soft floor contact shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.08)';
    c.beginPath();
    c.ellipse(cx + 6, cy + 7, rx * 1.01, ry * 1.02, 0, 0, Math.PI * 2);
    c.fill();

    // Main brand RugTeal (#67B7B0) oval — no dark outer outline overlap
    c.fillStyle = P.rugTeal;
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.fill();

    // Subtle woven inner stripe bands
    c.strokeStyle = 'rgba(255, 248, 230, 0.28)';
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(cx, cy, rx * 0.84, ry * 0.8, 0, 0, Math.PI * 2);
    c.stroke();

    c.strokeStyle = 'rgba(15, 118, 110, 0.16)';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(cx, cy, rx * 0.66, ry * 0.62, 0, 0, Math.PI * 2);
    c.stroke();
  });
}

/**
 * Architectural Bathroom / Room Doorway with beveled panels, plinth blocks, hinges,
 * escutcheon plate, gold doorknob, WC plaque, interior tile reveal & warm light spill.
 * Returns exact world-space Interaction Anchors (`doorHandle`, `doorBottom`, `floorContact`).
 */
export function drawDoorwayAsset(
  ctx: CanvasRenderingContext2D,
  frameX: number,
  frameY: number,
  frameW: number,
  frameH: number,
  openRatio: number,
  font: string,
  options: { label?: string; textScale?: number; doorColor?: string } = {}
): DoorAnchorSet {
  const anchors = computeDoorAnchors(frameX, frameY, frameW, frameH, openRatio);
  const open = clamp(openRatio);
  const doorColor = options.doorColor ?? P.sky;
  const label = options.label ?? 'WC';

  withSafeContext(ctx, (c) => {
    // Soft cast shadow on floor in front of doorway
    renderSoftCastShadow(c, frameX + 8, frameY + frameH - 4, frameW - 12, 46, 36, 0.14);

    // Outer architectural door casing
    c.fillStyle = P.navy;
    roundedRectPath(c, frameX, frameY, frameW, frameH, 18);
    c.fill();
    applyCentralStroke(c, { tier: 'outer' });
    c.stroke();

    // Subtle bevel highlight on top-left jamb
    c.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(frameX + 8, frameY + frameH - 22);
    c.lineTo(frameX + 8, frameY + 14);
    c.lineTo(frameX + frameW - 18, frameY + 14);
    c.stroke();

    // Base plinth blocks on jambs
    c.fillStyle = '#08242D';
    c.fillRect(frameX - 4, frameY + frameH - 36, 22, 36);
    c.fillRect(frameX + frameW - 18, frameY + frameH - 36, 22, 36);

    // Interior revealed tiled bathroom recess
    c.fillStyle = '#E4F4F0';
    c.fillRect(frameX + 16, frameY + 16, frameW - 32, frameH - 20);
    c.strokeStyle = 'rgba(15, 118, 110, 0.15)';
    c.lineWidth = 2;
    for (let gy = frameY + 68; gy < frameY + frameH - 6; gy += 54) {
      c.beginPath();
      c.moveTo(frameX + 16, gy);
      c.lineTo(frameX + frameW - 16, gy);
      c.stroke();
    }
    for (let gx = frameX + 68; gx < frameX + frameW - 20; gx += 68) {
      c.beginPath();
      c.moveTo(gx, frameY + 16);
      c.lineTo(gx, frameY + frameH - 4);
      c.stroke();
    }
    // Interior depth shadow along upper lintel
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    c.fillRect(frameX + 16, frameY + 16, frameW - 32, 26);

    // Warm interior light spill onto hallway floor when door is open
    if (open > 0.04) {
      const beamGrad = c.createLinearGradient(
        frameX + frameW * 0.6,
        frameY + 40,
        frameX + frameW * 0.6,
        frameY + frameH + 85
      );
      beamGrad.addColorStop(0, `rgba(251, 191, 36, ${(0.2 * open).toFixed(3)})`);
      beamGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      c.fillStyle = beamGrad;
      c.beginPath();
      c.moveTo(frameX + 14 + anchors.doorWidth, frameY + 18);
      c.lineTo(frameX + frameW - 18, frameY + 18);
      c.lineTo(frameX + frameW + 96 * open, frameY + frameH + 74);
      c.lineTo(frameX + 14 + anchors.doorWidth - 65 * open, frameY + frameH + 74);
      c.closePath();
      c.fill();
    }

    // Swinging door slab
    const slabX = frameX + 14;
    const slabY = frameY + 14;
    const slabW = anchors.doorWidth;
    const slabH = frameH - 18;

    // Slight vertical gradient for flat-vector volume (top-left light)
    const dGrad = c.createLinearGradient(slabX, slabY, slabX + slabW, slabY + slabH);
    dGrad.addColorStop(0, '#A8D0FE');
    dGrad.addColorStop(0.55, doorColor);
    dGrad.addColorStop(1, '#7DB5FA');
    c.fillStyle = dGrad;
    roundedRectPath(c, slabX, slabY, slabW, slabH, 9);
    c.fill();

    // Visible door edge thickness when partially swung open
    if (open > 0.08) {
      const edgeW = Math.min(14, 4 + open * 11);
      c.fillStyle = '#6AA5EE';
      c.fillRect(slabX + slabW - edgeW, slabY + 3, edgeW, slabH - 6);
    }

    applyCentralStroke(c, { tier: 'outer', entityScale: 1.15 });
    roundedRectPath(c, slabX, slabY, slabW, slabH, 9);
    c.stroke();

    // Metallic hinges along left edge
    c.fillStyle = '#CBD5E1';
    applyCentralStroke(c, { tier: 'background' });
    for (const hyFrac of [0.18, 0.5, 0.82]) {
      roundedRectPath(c, slabX - 3, slabY + slabH * hyFrac - 18, 10, 36, 4);
      c.fill();
      c.stroke();
    }

    // Recessed molded cartoon door panels with top-left shadow & bottom-right highlight
    if (slabW > 92) {
      const px = slabX + 24;
      const pw = Math.max(24, slabW - 48);
      const panels: Array<[number, number]> = [
        [slabY + 46, slabH * 0.34],
        [slabY + slabH * 0.46, slabH * 0.4],
      ];
      for (const [py, ph] of panels) {
        c.fillStyle = 'rgba(255, 248, 230, 0.52)';
        roundedRectPath(c, px, py, pw, ph, 10);
        c.fill();
        applyCentralStroke(c, { tier: 'inner' });
        c.stroke();
        // Inner bevel inset line
        if (pw > 36) {
          c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
          c.lineWidth = 2.5;
          roundedRectPath(c, px + 8, py + 8, pw - 16, ph - 16, 6);
          c.stroke();
        }
      }
    }

    // Brass escutcheon backplate + gold doorknob EXACTLY at anchors.doorHandle
    const hx = anchors.doorHandle.x;
    const hy = anchors.doorHandle.y;
    c.fillStyle = '#D97706';
    roundedRectPath(c, hx - 12, hy - 28, 24, 56, 10);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();

    // Keyhole detail
    c.fillStyle = P.ink;
    c.beginPath();
    c.arc(hx, hy + 15, 2.8, 0, Math.PI * 2);
    c.fill();

    // Gold doorknob with specular crescent
    c.fillStyle = P.gold;
    applyCentralStroke(c, { tier: 'inner', entityScale: 0.85 });
    c.beginPath();
    c.arc(hx, hy, 15.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    renderSubtleHighlight(c, hx - 5, hy - 5, 5, 3.2, -0.6, 0.68);

    // Transom plaque (e.g. WC)
    if (label) {
      const pw = 124;
      const ph = 56;
      const px = frameX + frameW / 2 - pw / 2;
      const py = frameY - 78;
      c.fillStyle = 'rgba(11, 47, 58, 0.22)';
      roundedRectPath(c, px + 4, py + 5, pw, ph, 15);
      c.fill();
      c.fillStyle = P.white;
      roundedRectPath(c, px, py, pw, ph, 15);
      c.fill();
      applyCentralStroke(c, { tier: 'inner', entityScale: 0.9 });
      c.stroke();

      c.fillStyle = P.teal;
      c.font = `900 ${Math.round(28 * (options.textScale ?? 1))}px ${font}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(label, frameX + frameW / 2, py + ph / 2 + 1);
    }
  });

  return anchors;
}

/** Canonical living-room window placement so room continuity stays consistent across scenes. */
export const HOME_WINDOW_RECT = { x: 745, y: 225, w: 235, h: 285 } as const;

/** Sunlit arched or rectangular window matching the clean Vet Not vector frame style. */
export function drawWindowAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  options: { arched?: boolean; withCurtains?: boolean; castBeam?: boolean; beamBottomY?: number } = {}
): void {
  const isArched = options.arched !== false;
  const archR = isArched ? w * 0.5 : 18;
  const framePad = 12;

  const traceArchWindowPath = (
    c: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    ww: number,
    wh: number,
    topR: number
  ) => {
    if (!isArched) {
      roundedRectPath(c, wx, wy, ww, wh, topR);
      return;
    }
    const r = Math.min(topR, ww * 0.5, wh * 0.65);
    const botR = 6;
    c.beginPath();
    c.moveTo(wx, wy + wh - botR);
    c.lineTo(wx, wy + r);
    c.arc(wx + ww * 0.5, wy + r, ww * 0.5, Math.PI, 0, false);
    c.lineTo(wx + ww, wy + wh - botR);
    c.quadraticCurveTo(wx + ww, wy + wh, wx + ww - botR, wy + wh);
    c.lineTo(wx + botR, wy + wh);
    c.quadraticCurveTo(wx, wy + wh, wx, wy + wh - botR);
    c.closePath();
  };

  if (options.castBeam) {
    renderWindowLight(ctx, x + 16, y + 30, w - 32, options.beamBottomY ?? y + h + 640, 260, 0.13, 'gold');
  }

  withSafeContext(ctx, (c) => {
    // Subtle outer wall drop shadow on right/bottom edge
    c.fillStyle = 'rgba(11, 47, 58, 0.12)';
    traceArchWindowPath(c, x + 5, y + 5, w, h, archR);
    c.fill();

    // Outer crisp white window casing
    c.fillStyle = P.white;
    traceArchWindowPath(c, x, y, w, h, archR);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 4.6;
    c.stroke();

    // Inner glass opening geometry
    const gx = x + framePad;
    const gy = y + framePad;
    const gw = Math.max(24, w - framePad * 2);
    const gh = Math.max(24, h - framePad * 2);
    const innerArchR = isArched ? gw * 0.5 : 10;

    // Sky glass gradient (clean sky blue top to pale morning blue bottom)
    const sky = c.createLinearGradient(gx, gy, gx, gy + gh);
    sky.addColorStop(0, '#72B2F5');
    sky.addColorStop(0.55, '#B6DCFE');
    sky.addColorStop(1, '#E3F2FE');
    c.fillStyle = sky;
    traceArchWindowPath(c, gx, gy, gw, gh, innerArchR);
    c.fill();

    // Clipped fluffy clouds & diagonal glass sheen (no curtains)
    c.save();
    traceArchWindowPath(c, gx, gy, gw, gh, innerArchR);
    c.clip();

    // Soft overlapping clouds matching reference
    c.fillStyle = 'rgba(255, 255, 255, 0.86)';
    // Upper-left cloud cluster
    c.beginPath();
    c.arc(gx + gw * 0.36, gy + gh * 0.35, gw * 0.14, 0, Math.PI * 2);
    c.arc(gx + gw * 0.24, gy + gh * 0.39, gw * 0.11, 0, Math.PI * 2);
    c.arc(gx + gw * 0.48, gy + gh * 0.39, gw * 0.11, 0, Math.PI * 2);
    c.fill();

    // Lower-right cloud cluster
    c.beginPath();
    c.arc(gx + gw * 0.72, gy + gh * 0.58, gw * 0.13, 0, Math.PI * 2);
    c.arc(gx + gw * 0.61, gy + gh * 0.61, gw * 0.1, 0, Math.PI * 2);
    c.arc(gx + gw * 0.83, gy + gh * 0.61, gw * 0.1, 0, Math.PI * 2);
    c.fill();

    // Diagonal glass reflection streak
    c.fillStyle = 'rgba(255, 255, 255, 0.28)';
    c.beginPath();
    c.moveTo(gx + gw * 0.14, gy + gh);
    c.lineTo(gx + gw * 0.3, gy + gh);
    c.lineTo(gx + gw * 0.64, gy);
    c.lineTo(gx + gw * 0.48, gy);
    c.closePath();
    c.fill();

    // White framed cross mullions inside the glass pane
    const barW = 9;
    const midX = gx + gw * 0.5;
    const midY = gy + gh * 0.56;

    // Vertical center mullion
    c.fillStyle = P.white;
    c.strokeStyle = P.ink;
    c.lineWidth = 3.2;
    c.fillRect(midX - barW / 2, gy - 2, barW, gh + 4);
    c.strokeRect(midX - barW / 2, gy - 2, barW, gh + 4);

    // Horizontal cross mullion
    c.fillRect(gx - 2, midY - barW / 2, gw + 4, barW);
    c.strokeRect(gx - 2, midY - barW / 2, gw + 4, barW);

    // Seamless cross intersection fill
    c.fillRect(midX - barW / 2 + 1.5, midY - barW / 2 + 1.5, barW - 3, barW - 3);
    c.restore();

    // Crisp inner glass frame stroke
    c.strokeStyle = P.ink;
    c.lineWidth = 3.8;
    traceArchWindowPath(c, gx, gy, gw, gh, innerArchR);
    c.stroke();

    // Crisp white window sill at bottom
    c.fillStyle = P.white;
    roundedRectPath(c, x - 12, y + h - 8, w + 24, 22, 8);
    c.fill();
    c.lineWidth = 4.2;
    c.strokeStyle = P.ink;
    c.stroke();
  });
}

/** Plush flat-vector living-room sofa with cushions, throw pillow & angled wooden legs. */
export function drawSofaAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w = 480,
  h = 225
): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, x + w * 0.5, groundY, w * 0.49, 15, 0.16);

    // Tapered wooden legs
    c.fillStyle = P.amberDeep;
    applyCentralStroke(c, { tier: 'background' });
    for (const lx of [x + 36, x + w - 54]) {
      roundedRectPath(c, lx, groundY - 34, 18, 34, 5);
      c.fill();
      c.stroke();
    }

    // Backrest
    const topY = groundY - h;
    c.fillStyle = '#CBECE3';
    roundedRectPath(c, x + 22, topY, w - 44, h - 78, 32);
    c.fill();
    applyCentralStroke(c, { tier: 'inner', entityScale: 0.9 });
    c.stroke();

    // Back cushion seam
    c.strokeStyle = 'rgba(11, 47, 58, 0.25)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + w * 0.5, topY + 14);
    c.lineTo(x + w * 0.5, topY + h - 92);
    c.stroke();

    // Throw pillow (brand gold accent)
    c.save();
    c.translate(x + 110, topY + 86);
    c.rotate(-0.14);
    c.fillStyle = P.gold;
    roundedRectPath(c, -42, -36, 84, 72, 18);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.stroke();
    renderSubtleHighlight(c, -14, -14, 18, 7, -0.35, 0.35);
    c.restore();

    // Seat cushions
    c.fillStyle = P.rugTeal;
    const seatW = (w - 86) / 2;
    for (let i = 0; i < 2; i++) {
      roundedRectPath(c, x + 43 + i * seatW, groundY - 114, seatW - 2, 54, 16);
      c.fill();
      applyCentralStroke(c, { tier: 'inner', entityScale: 0.95 });
      c.stroke();
    }

    // Base apron
    c.fillStyle = P.teal;
    roundedRectPath(c, x + 20, groundY - 64, w - 40, 38, 12);
    c.fill();
    c.stroke();

    // Rounded armrests
    c.fillStyle = '#B8E5D9';
    roundedRectPath(c, x, groundY - 146, 52, 114, 24);
    c.fill();
    c.stroke();
    roundedRectPath(c, x + w - 52, groundY - 146, 52, 114, 24);
    c.fill();
    c.stroke();
  });
}

/** Minimalist low coffee table. */
export function drawCoffeeTableAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  w = 220,
  h = 84
): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, cx, groundY, w * 0.46, 10, 0.14);
    applyCentralStroke(c, { tier: 'inner' });
    c.fillStyle = P.amberDeep;
    roundedRectPath(c, cx - w * 0.38, groundY - h + 14, 16, h - 14, 5);
    c.fill();
    c.stroke();
    roundedRectPath(c, cx + w * 0.38 - 16, groundY - h + 14, 16, h - 14, 5);
    c.fill();
    c.stroke();
    c.fillStyle = P.creamWarm;
    roundedRectPath(c, cx - w / 2, groundY - h, w, 24, 10);
    c.fill();
    c.stroke();
  });
}

/** Potted houseplant with veined leaves, ceramic planter rim, highlight & saucer. */
export function drawPlantAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  sc = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(sc, sc);
    renderContactShadow(c, 0, 2, 48, 11, 0.16);

    const leaves: Array<[number, number, number, number, number, string]> = [
      [-40, -148, -0.92, 36, 16, P.leafDark],
      [38, -138, 0.85, 34, 16, P.leafDark],
      [-34, -212, -0.45, 42, 19, P.leafLight],
      [6, -246, -0.06, 44, 19, P.leafLight],
      [48, -200, 0.52, 38, 17, P.leafLight],
    ];

    // Stems
    c.strokeStyle = P.leafDark;
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, -76);
    c.quadraticCurveTo(-4, -150, 4, -230);
    c.moveTo(0, -76);
    c.quadraticCurveTo(-22, -130, -34, -192);
    c.moveTo(0, -76);
    c.quadraticCurveTo(22, -130, 40, -182);
    c.stroke();

    for (const [lx, ly, rot, rx, ry, col] of leaves) {
      c.save();
      c.translate(lx, ly);
      c.rotate(rot);
      c.fillStyle = col;
      applyCentralStroke(c, { tier: 'background' });
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Central leaf vein highlight
      c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(-rx * 0.6, 0);
      c.lineTo(rx * 0.65, 0);
      c.stroke();
      c.restore();
    }

    // Saucer
    c.fillStyle = '#E2E8F0';
    applyCentralStroke(c, { tier: 'inner', entityScale: sc });
    roundedRectPath(c, -44, -10, 88, 12, 6);
    c.fill();
    c.stroke();

    // Ceramic pot body
    c.fillStyle = P.white;
    c.beginPath();
    c.moveTo(-48, -74);
    c.lineTo(48, -74);
    c.lineTo(36, -6);
    c.lineTo(-36, -6);
    c.closePath();
    c.fill();
    c.stroke();

    // Subtle decorative teal band & pot shadow
    c.fillStyle = P.mint;
    c.fillRect(-40, -42, 80, 14);
    c.fillStyle = 'rgba(11, 47, 58, 0.08)';
    c.beginPath();
    c.moveTo(16, -74);
    c.lineTo(48, -74);
    c.lineTo(36, -6);
    c.lineTo(12, -6);
    c.closePath();
    c.fill();

    // Pot lip rim
    c.fillStyle = P.white;
    roundedRectPath(c, -55, -86, 110, 20, 8);
    c.fill();
    c.stroke();
  });
}

/** Framed wall art with subtle mat border, inner icon & soft drop shadow. */
export function drawWallFrameAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string = P.mint,
  motif: 'paw' | 'leaf' | 'hills' = 'paw'
): void {
  withSafeContext(ctx, (c) => {
    // Wall cast shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.13)';
    roundedRectPath(c, x + 6, y + 8, w, h, 14);
    c.fill();

    // Frame outer
    c.fillStyle = P.white;
    roundedRectPath(c, x, y, w, h, 14);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.lineWidth = 4.2;
    c.stroke();

    // Art mat
    c.fillStyle = accent;
    roundedRectPath(c, x + 16, y + 16, w - 32, h - 32, 8);
    c.fill();

    const cx = x + w / 2;
    const cy = y + h / 2;
    if (motif === 'paw') {
      c.fillStyle = 'rgba(15, 118, 110, 0.45)';
      c.beginPath();
      c.ellipse(cx, cy + 8, 13, 10, 0, 0, Math.PI * 2);
      c.fill();
      for (const [tx, ty] of [[-12, -5], [-4, -12], [4, -12], [12, -5]]) {
        c.beginPath();
        c.arc(cx + tx, cy + ty, 4.4, 0, Math.PI * 2);
        c.fill();
      }
    } else if (motif === 'leaf') {
      c.fillStyle = 'rgba(15, 118, 110, 0.45)';
      c.beginPath();
      c.ellipse(cx, cy, 18, 34, 0.35, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.6)';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx - 10, cy + 24);
      c.lineTo(cx + 10, cy - 24);
      c.stroke();
    } else {
      c.fillStyle = 'rgba(15, 118, 110, 0.32)';
      c.beginPath();
      c.moveTo(x + 16, y + h - 16);
      c.quadraticCurveTo(cx - 12, cy - 10, x + w - 16, y + h - 16);
      c.fill();
      c.fillStyle = 'rgba(255, 248, 230, 0.72)';
      c.beginPath();
      c.arc(cx + w * 0.14, cy - h * 0.14, 14, 0, Math.PI * 2);
      c.fill();
    }

    // Subtle glass sheen
    c.fillStyle = 'rgba(255, 255, 255, 0.25)';
    c.beginPath();
    c.moveTo(x + 22, y + 16);
    c.lineTo(x + 48, y + 16);
    c.lineTo(x + 16, y + 66);
    c.lineTo(x + 16, y + 40);
    c.closePath();
    c.fill();
  });
}

/** Cozy home bed asset (reusable for sleep/nighttime videos). */
export function drawBedAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w = 420,
  h = 180
): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, x + w / 2, groundY, w * 0.48, 14, 0.15);
    applyCentralStroke(c, { tier: 'inner' });
    c.fillStyle = P.amberDeep;
    roundedRectPath(c, x, groundY - h, 36, h, 14);
    c.fill();
    c.stroke();
    c.fillStyle = P.white;
    roundedRectPath(c, x + 36, groundY - 98, w - 42, 62, 16);
    c.fill();
    c.stroke();
    c.fillStyle = P.mint;
    roundedRectPath(c, x + 135, groundY - 102, w - 140, 70, 18);
    c.fill();
    c.stroke();
    c.fillStyle = P.cream;
    roundedRectPath(c, x + 46, groundY - 126, 86, 36, 14);
    c.fill();
    c.stroke();
  });
}

/** Minimalist hallway or home storage cabinet. */
export function drawCabinetAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w = 210,
  h = 185
): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, x + w / 2, groundY, w * 0.48, 12, 0.14);
    applyCentralStroke(c, { tier: 'inner' });
    c.fillStyle = P.white;
    roundedRectPath(c, x, groundY - h, w, h - 18, 16);
    c.fill();
    c.stroke();
    c.fillStyle = P.teal;
    roundedRectPath(c, x - 8, groundY - h - 10, w + 16, 22, 8);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(x + w / 2, groundY - h + 16);
    c.lineTo(x + w / 2, groundY - 22);
    c.stroke();
    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(x + w / 2 - 14, groundY - h * 0.5, 5, 0, Math.PI * 2);
    c.arc(x + w / 2 + 14, groundY - h * 0.5, 5, 0, Math.PI * 2);
    c.fill();
  });
}

/** Cozy wooden home bookshelf with colorful books and decorative vase. */
export function drawBookshelfAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  w = 190,
  h = 330
): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, x + w / 2, groundY, w * 0.48, 13, 0.14);
    applyCentralStroke(c, { tier: 'inner' });

    // Outer wooden cabinet frame
    c.fillStyle = '#D99B58';
    roundedRectPath(c, x, groundY - h, w, h - 14, 14);
    c.fill();
    c.stroke();

    // Inner recessed backing
    c.fillStyle = '#F7E7CE';
    roundedRectPath(c, x + 14, groundY - h + 14, w - 28, h - 42, 8);
    c.fill();
    c.stroke();

    // 3 interior shelves + neat colorful books
    const shelfCount = 3;
    const innerTop = groundY - h + 18;
    const innerH = h - 50;
    const shelfStep = innerH / shelfCount;
    const bookColors = [P.teal, P.gold, '#60A5FA', '#FB7185', '#10B981', '#818CF8'];

    for (let s = 0; s < shelfCount; s++) {
      const sy = innerTop + (s + 1) * shelfStep;
      // Books sitting on shelf s
      let bx = x + 22;
      for (let b = 0; b < 5; b++) {
        const bw = 18 + ((s * 5 + b * 7) % 10);
        const bh = Math.min(shelfStep - 16, 46 + ((s * 11 + b * 13) % 24));
        if (bx + bw > x + w - 22) break;
        c.fillStyle = bookColors[(s * 2 + b) % bookColors.length];
        roundedRectPath(c, bx, sy - bh, bw, bh, 4);
        c.fill();
        c.lineWidth = 2.6;
        c.stroke();
        bx += bw + 4;
      }

      // Shelf plank
      if (s < shelfCount - 1) {
        c.fillStyle = '#C98744';
        roundedRectPath(c, x + 12, sy, w - 24, 12, 4);
        c.fill();
        c.lineWidth = 3;
        c.stroke();
      }
    }

    // Small ceramic vase on top of bookshelf
    const vx = x + w * 0.72;
    const vy = groundY - h;
    c.fillStyle = P.teal;
    roundedRectPath(c, vx - 18, vy - 38, 36, 38, 12);
    c.fill();
    c.lineWidth = 3.2;
    c.stroke();
  });
}

/** Mid-century standing floor lamp casting a subtle warm glow. */
export function drawFloorLampAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  scale = 1
): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 52, 10, 0.14);

    // Subtle warm lamp cone glow
    const glow = c.createRadialGradient(0, -340, 18, 0, -300, 175);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.18)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    c.fillStyle = glow;
    c.beginPath();
    c.arc(0, -300, 175, 0, Math.PI * 2);
    c.fill();

    applyCentralStroke(c, { tier: 'inner', entityScale: scale });

    // Base disc
    c.fillStyle = P.navy;
    roundedRectPath(c, -42, -16, 84, 16, 8);
    c.fill();
    c.stroke();

    // Tall slender wooden stem
    c.fillStyle = P.amberDeep;
    roundedRectPath(c, -7, -330, 14, 316, 6);
    c.fill();
    c.stroke();

    // Warm fabric drum lampshade
    c.fillStyle = '#FEF3C7';
    c.beginPath();
    c.moveTo(-42, -412);
    c.lineTo(42, -412);
    c.lineTo(58, -326);
    c.lineTo(-58, -326);
    c.closePath();
    c.fill();
    c.stroke();

    // Teal trim ribbon on lampshade
    c.fillStyle = P.teal;
    c.fillRect(-52, -340, 104, 10);
  });
}

/** Minimalist framed round wall clock. */
export function drawWallClockAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r = 52
): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.12)';
    c.beginPath();
    c.arc(cx + 5, cy + 6, r + 3, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = P.white;
    c.strokeStyle = P.ink;
    c.lineWidth = 4.2;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    c.strokeStyle = P.teal;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(cx, cy, r - 10, 0, Math.PI * 2);
    c.stroke();

    // Hour tick dots
    c.fillStyle = P.ink;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      c.beginPath();
      c.arc(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16), 3, 0, Math.PI * 2);
      c.fill();
    }

    // Clock hands
    c.strokeStyle = P.ink;
    c.lineWidth = 4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx, cy - r * 0.48);
    c.moveTo(cx, cy);
    c.lineTo(cx + r * 0.36, cy + r * 0.12);
    c.stroke();

    c.fillStyle = P.gold;
    c.beginPath();
    c.arc(cx, cy, 4.5, 0, Math.PI * 2);
    c.fill();
  });
}

export type HomeDecorPreset =
  | 'bookshelfCorner'
  | 'lampAndCabinet'
  | 'sideboardArt'
  | 'catTowerCorner'
  | 'sofaCorner'
  | 'minimalCabinet';

/** Places cozy residential furniture and wall decor in background zones (window-free). */
export function drawHomeDecorBackdrop(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  preset: HomeDecorPreset = 'bookshelfCorner'
): void {
  switch (preset) {
    case 'bookshelfCorner':
      drawBookshelfAsset(ctx, 815, floorY, 185, 330);
      drawWallFrameAsset(ctx, 105, 620, 150, 120, P.mint, 'paw');
      drawFloorLampAsset(ctx, 130, floorY, 0.96);
      break;
    case 'lampAndCabinet':
      drawCabinetAsset(ctx, 790, floorY, 205, 175);
      drawWallFrameAsset(ctx, 812, floorY - 355, 160, 128, P.creamWarm, 'leaf');
      drawFloorLampAsset(ctx, 135, floorY, 0.98);
      break;
    case 'sideboardArt':
      drawCabinetAsset(ctx, 795, floorY, 205, 175);
      drawPlantAsset(ctx, 898, floorY - 175, 0.56);
      drawWallClockAsset(ctx, 165, 680, 52);
      drawWallFrameAsset(ctx, 815, 760, 160, 125, P.mint, 'hills');
      break;
    case 'catTowerCorner':
      drawScratchingPostAsset(ctx, 905, floorY, 1.05);
      drawCabinetAsset(ctx, 75, floorY, 185, 165);
      drawWallFrameAsset(ctx, 815, 625, 155, 124, P.mint, 'paw');
      break;
    case 'sofaCorner':
      drawSofaAsset(ctx, 560, floorY, 445, 205);
      drawWallFrameAsset(ctx, 785, 760, 165, 130, P.creamWarm, 'hills');
      drawFloorLampAsset(ctx, 125, floorY, 0.96);
      break;
    case 'minimalCabinet':
    default:
      drawCabinetAsset(ctx, 805, floorY, 195, 168);
      drawWallFrameAsset(ctx, 822, floorY - 345, 160, 126, P.mint, 'leaf');
      break;
  }
}

// ============================================================================
// 2. BATHROOM ASSETS
// ============================================================================

/** Framed circular bathroom mirror with soft rim, sky-tint reflection & specular streaks. */
export function drawMirrorAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r = 162
): void {
  withSafeContext(ctx, (c) => {
    // Wall drop shadow
    c.fillStyle = 'rgba(11, 47, 58, 0.13)';
    c.beginPath();
    c.arc(cx + 8, cy + 10, r + 6, 0, Math.PI * 2);
    c.fill();

    // Outer metallic frame
    c.fillStyle = P.navy;
    c.beginPath();
    c.arc(cx, cy, r + 10, 0, Math.PI * 2);
    c.fill();

    // Mirror glass gradient
    const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, '#F0F9FF');
    g.addColorStop(0.55, '#E0F2FE');
    g.addColorStop(1, '#BAE6FD');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, r - 2, 0, Math.PI * 2);
    c.fill();

    // Clipped reflection bands
    c.save();
    c.beginPath();
    c.arc(cx, cy, r - 4, 0, Math.PI * 2);
    c.clip();
    c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c.lineWidth = 18;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - r * 0.56, cy - r * 0.36);
    c.lineTo(cx - r * 0.08, cy - r * 0.84);
    c.moveTo(cx - r * 0.58, cy + r * 0.18);
    c.lineTo(cx + r * 0.42, cy - r * 0.82);
    c.stroke();
    c.restore();

    applyCentralStroke(c, { tier: 'outer', entityScale: 1.25 });
    c.beginPath();
    c.arc(cx, cy, r - 2, 0, Math.PI * 2);
    c.stroke();
  });
}

/** Wall-mounted towel rail with folded layered mint/teal bath towel & stitched border. */
export function drawTowelRackAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w = 224
): void {
  withSafeContext(ctx, (c) => {
    // Wall shadow behind towel
    c.fillStyle = 'rgba(11, 47, 58, 0.12)';
    roundedRectPath(c, x + 30, y + 28, w - 44, 248, 20);
    c.fill();

    // Back towel layer
    c.fillStyle = '#7FD9BE';
    roundedRectPath(c, x + 32, y + 22, w - 58, 256, 18);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.stroke();

    // Chrome rail brackets & bar
    c.fillStyle = P.navy;
    roundedRectPath(c, x, y, w, 22, 10);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.28)';
    roundedRectPath(c, x + 8, y + 4, w - 16, 5, 2);
    c.fill();

    // Front draped towel
    c.fillStyle = P.mint;
    roundedRectPath(c, x + 22, y + 18, w - 44, 232, 20);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();

    // Soft top fold highlight
    c.fillStyle = 'rgba(255, 255, 255, 0.42)';
    roundedRectPath(c, x + 30, y + 24, w - 60, 18, 8);
    c.fill();

    // Stitched waffle border stripes
    c.strokeStyle = P.teal;
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(x + 36, y + 196);
    c.lineTo(x + w - 36, y + 196);
    c.lineWidth = 2.6;
    c.moveTo(x + 36, y + 208);
    c.lineTo(x + w - 36, y + 208);
    c.stroke();
  });
}

/**
 * Porcelain bathroom vanity sink + chrome gooseneck faucet with aerator, lever handle,
 * drain ring, animated shimmering water stream, falling droplets & splash ripples.
 * Returns exact `FaucetAnchorSet` matching `computeFaucetAnchors(spoutX, spoutY, basinY, t)`.
 */
export function drawSinkAndFaucetAsset(
  ctx: CanvasRenderingContext2D,
  t: number,
  spoutX = 392,
  spoutY = 635,
  basinY = 1142
): FaucetAnchorSet {
  const anchors = computeFaucetAnchors(spoutX, spoutY, basinY, t);

  withSafeContext(ctx, (c) => {
    // Under-counter vanity cabinet depth hint
    c.fillStyle = '#DCECE8';
    c.fillRect(72, 1345, 936, 120);
    c.strokeStyle = 'rgba(11, 47, 58, 0.16)';
    c.lineWidth = 3;
    c.strokeRect(72, 1345, 936, 120);

    // Porcelain sink counter with subtle front bevel shadow
    const counterGrad = c.createLinearGradient(0, 1072, 0, 1390);
    counterGrad.addColorStop(0, '#FFFFFF');
    counterGrad.addColorStop(0.55, '#F4F8FB');
    counterGrad.addColorStop(1, '#DCE6EE');
    c.fillStyle = counterGrad;
    roundedRectPath(c, 40, 1076, 1000, 314, 42);
    c.fill();
    applyCentralStroke(c, { tier: 'outer' });
    c.stroke();

    // Countertop glossy lip highlight
    c.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(92, 1090);
    c.lineTo(988, 1090);
    c.stroke();

    // Recessed porcelain basin outer rim
    c.fillStyle = '#E2EDF5';
    c.beginPath();
    c.ellipse(370, basinY - 2, 248, 65, 0, 0, Math.PI * 2);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();

    // Water pool inside basin
    const poolGrad = c.createRadialGradient(355, basinY - 12, 18, 370, basinY, 232);
    poolGrad.addColorStop(0, '#E0F2FE');
    poolGrad.addColorStop(0.65, '#BFDBFE');
    poolGrad.addColorStop(1, '#93C5FD');
    c.fillStyle = poolGrad;
    c.beginPath();
    c.ellipse(370, basinY + 2, 224, 52, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Metallic drain strainer
    c.fillStyle = '#94A3B8';
    c.beginPath();
    c.ellipse(spoutX, basinY + 6, 26, 7.5, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = P.ink;
    c.lineWidth = 2.5;
    c.stroke();

    // Subtle soap dispenser on far left edge for bathroom authenticity
    c.fillStyle = P.mint;
    roundedRectPath(c, 68, 988, 54, 88, 16);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.stroke();
    c.fillStyle = '#CBD5E1';
    roundedRectPath(c, 84, 968, 22, 22, 5);
    c.fill();
    c.stroke();

    // Chrome faucet escutcheon base & lever handle
    renderContactShadow(c, 188, 1090, 56, 12, 0.16);
    const baseGrad = c.createLinearGradient(145, 960, 231, 960);
    baseGrad.addColorStop(0, '#F1F5F9');
    baseGrad.addColorStop(0.55, '#CBD5E1');
    baseGrad.addColorStop(1, '#94A3B8');
    c.fillStyle = baseGrad;
    roundedRectPath(c, 144, 956, 88, 134, 22);
    c.fill();
    applyCentralStroke(c, { tier: 'outer', entityScale: 1.1 });
    c.stroke();

    // Chrome temperature lever handle on right of base
    c.fillStyle = '#E2E8F0';
    roundedRectPath(c, 224, 992, 52, 18, 9);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();
    // Tiny blue/red cold-hot indicator dots
    c.fillStyle = P.sky;
    c.beginPath();
    c.arc(176, 1002, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = P.red;
    c.beginPath();
    c.arc(200, 1002, 5, 0, Math.PI * 2);
    c.fill();

    // Gooseneck curved pipe (outer ink, chrome body, dark inner shade, specular white highlight)
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const tracePipe = () => {
      c.beginPath();
      c.moveTo(188, 960);
      c.lineTo(188, 574);
      c.bezierCurveTo(188, 426, spoutX, 426, spoutX, 564);
      c.lineTo(spoutX, spoutY - 16);
    };
    c.strokeStyle = P.ink;
    c.lineWidth = 50;
    tracePipe();
    c.stroke();

    c.strokeStyle = '#CBD5E1';
    c.lineWidth = 37;
    tracePipe();
    c.stroke();

    c.strokeStyle = '#E2E8F0';
    c.lineWidth = 26;
    tracePipe();
    c.stroke();

    // Crisp specular highlight arc
    c.strokeStyle = '#FFFFFF';
    c.lineWidth = 7.5;
    c.beginPath();
    c.moveTo(176, 922);
    c.lineTo(176, 574);
    c.bezierCurveTo(176, 458, spoutX - 58, 452, spoutX - 22, 514);
    c.stroke();

    // Nozzle aerator collar right above spoutY
    c.fillStyle = '#94A3B8';
    roundedRectPath(c, spoutX - 24, spoutY - 22, 48, 22, 6);
    c.fill();
    applyCentralStroke(c, { tier: 'inner' });
    c.stroke();

    // Animated translucent running water stream (centerline matches anchors.waterStreamAtY)
    const streamW = 19 + Math.sin(t * 14) * 2.8;
    const swayMid = Math.sin(t * 11) * 2.5;
    const streamGrad = c.createLinearGradient(spoutX - streamW, spoutY, spoutX + streamW, basinY);
    streamGrad.addColorStop(0, 'rgba(147, 197, 253, 0.94)');
    streamGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.85)');
    streamGrad.addColorStop(1, 'rgba(96, 165, 250, 0.92)');
    c.fillStyle = streamGrad;
    c.beginPath();
    c.moveTo(spoutX - streamW * 0.56, spoutY);
    c.quadraticCurveTo(spoutX + swayMid - streamW * 0.72, (spoutY + basinY) * 0.5, spoutX - streamW * 0.62, basinY);
    c.lineTo(spoutX + streamW * 0.62, basinY);
    c.quadraticCurveTo(spoutX + swayMid + streamW * 0.72, (spoutY + basinY) * 0.5, spoutX + streamW * 0.56, spoutY);
    c.closePath();
    c.fill();

    // Inner bright flow filament ribbons
    c.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(spoutX - 3, spoutY + 8);
    c.quadraticCurveTo(spoutX + swayMid - 4, (spoutY + basinY) * 0.5, spoutX - 2, basinY - 6);
    c.stroke();

    // Falling shimmering droplets
    for (let d = 0; d < 4; d++) {
      const dc = (t * 1.9 + d * 0.25) % 1;
      const dy = lerp(spoutY + 18, basinY - 14, dc * dc);
      const dx = spoutX + (d % 2 === 0 ? -13 : 13) + Math.sin(t * 9 + d) * 2;
      c.fillStyle = '#FFFFFF';
      c.strokeStyle = '#60A5FA';
      c.lineWidth = 2.6;
      c.beginPath();
      c.ellipse(dx, dy, 5.5, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Concentric expanding basin ripples
    for (let r = 0; r < 3; r++) {
      const rc = (t * 2.1 + r * 0.33) % 1;
      c.strokeStyle = `rgba(15, 118, 110, ${((1 - rc) * 0.48).toFixed(3)})`;
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(spoutX, basinY + 2, 22 + rc * 145, 7 + rc * 34, 0, 0, Math.PI * 2);
      c.stroke();
    }
  });

  return anchors;
}

// ============================================================================
// 3. PET EQUIPMENT ASSETS (with Interaction Anchors)
// ============================================================================

export function drawPetBowlAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  kind: 'foodBowl' | 'waterBowl' = 'waterBowl',
  scale = 1
): WorldAnchor {
  const rimH = 34 * scale;
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 52, 10, 0.16);
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });

    c.fillStyle = kind === 'waterBowl' ? P.sky : P.teal;
    c.beginPath();
    c.moveTo(-40, -34);
    c.lineTo(40, -34);
    c.lineTo(48, 0);
    c.lineTo(-48, 0);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = kind === 'waterBowl' ? '#DBEAFE' : P.amberDeep;
    c.beginPath();
    c.ellipse(0, -34, 38, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
  return computeBowlAnchor(cx, groundY, rimH, kind);
}

export function drawLitterBoxAsset(ctx: CanvasRenderingContext2D, cx: number, groundY: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 118, 16, 0.16);
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });
    c.fillStyle = P.creamWarm;
    c.beginPath();
    c.ellipse(0, -56, 98, 22, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = P.sky;
    roundedRectPath(c, -108, -58, 216, 58, 16);
    c.fill();
    c.stroke();
    c.fillStyle = P.white;
    roundedRectPath(c, -116, -68, 232, 18, 9);
    c.fill();
    c.stroke();
  });
}

export function drawCarrierAsset(ctx: CanvasRenderingContext2D, cx: number, groundY: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 108, 15, 0.18);
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });
    c.fillStyle = P.teal;
    roundedRectPath(c, -96, -124, 192, 124, 28);
    c.fill();
    c.stroke();
    c.fillStyle = P.white;
    roundedRectPath(c, -86, -110, 82, 86, 16);
    c.fill();
    c.stroke();
    c.strokeStyle = P.navy;
    c.lineWidth = 4;
    for (const gx of [-66, -45, -24]) {
      c.beginPath();
      c.moveTo(gx, -108);
      c.lineTo(gx, -26);
      c.stroke();
    }
    c.strokeStyle = P.ink;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, -124, 28, Math.PI, 0);
    c.stroke();
  });
}

export function drawCatToyAsset(ctx: CanvasRenderingContext2D, cx: number, groundY: number): void {
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, cx, groundY, 22, 6, 0.14);
    c.fillStyle = P.gold;
    applyCentralStroke(c, { tier: 'background' });
    c.beginPath();
    c.arc(cx, groundY - 16, 16, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = P.teal;
    c.beginPath();
    c.ellipse(cx + 22, groundY - 24, 14, 6, -0.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  });
}

export function drawScratchingPostAsset(ctx: CanvasRenderingContext2D, cx: number, groundY: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(cx, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 72, 12, 0.16);
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });
    c.fillStyle = P.rugTeal;
    roundedRectPath(c, -64, -24, 128, 24, 10);
    c.fill();
    c.stroke();
    c.fillStyle = '#E8C8A0';
    roundedRectPath(c, -22, -210, 44, 188, 10);
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(180, 83, 9, 0.35)';
    c.lineWidth = 3;
    for (let sy = -196; sy < -32; sy += 16) {
      c.beginPath();
      c.moveTo(-20, sy);
      c.lineTo(20, sy + 5);
      c.stroke();
    }
    c.fillStyle = P.rugTeal;
    applyCentralStroke(c, { tier: 'inner', entityScale: scale });
    roundedRectPath(c, -56, -228, 112, 22, 10);
    c.fill();
    c.stroke();
  });
}

// ============================================================================
// 4. VETERINARY CLINIC ASSETS (with Interaction Anchors)
// ============================================================================

/** Stainless-top veterinary examination table with teal storage base. Returns `examinationTable` anchor. */
export function drawExamTableAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  w = 340,
  h = 200
): WorldAnchor {
  const topY = groundY - h;
  withSafeContext(ctx, (c) => {
    renderContactShadow(c, cx, groundY, w * 0.44, 14, 0.16);
    applyCentralStroke(c, { tier: 'inner' });

    // Central hydraulic pedestal & base
    c.fillStyle = '#CBD5E1';
    roundedRectPath(c, cx - 96, groundY - 22, 192, 22, 8);
    c.fill();
    c.stroke();

    c.fillStyle = P.teal;
    roundedRectPath(c, cx - 54, topY + 26, 108, h - 46, 12);
    c.fill();
    c.stroke();
    // Subtle drawer lines on pedestal
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(cx - 38, topY + 86);
    c.lineTo(cx + 38, topY + 86);
    c.stroke();

    // Stainless steel table surface
    const topGrad = c.createLinearGradient(cx - w / 2, topY, cx - w / 2, topY + 32);
    topGrad.addColorStop(0, '#F8FAFC');
    topGrad.addColorStop(1, '#CBD5E1');
    c.fillStyle = topGrad;
    applyCentralStroke(c, { tier: 'outer', entityScale: 1.25 });
    roundedRectPath(c, cx - w / 2, topY, w, 32, 12);
    c.fill();
    c.stroke();

    // Soft mint non-slip examination mat
    c.fillStyle = P.mint;
    roundedRectPath(c, cx - w * 0.4, topY - 8, w * 0.8, 12, 6);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.stroke();
  });
  return computeExamTableAnchor(cx, topY - 8);
}

/** Wall-mounted or bedside patient monitor with live deterministic ECG trace. */
export function drawPatientMonitorAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w = 186,
  h = 126,
  t = 0
): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.14)';
    roundedRectPath(c, x + 5, y + 6, w, h, 16);
    c.fill();

    c.fillStyle = P.white;
    roundedRectPath(c, x, y, w, h, 16);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.lineWidth = 4;
    c.stroke();

    c.fillStyle = P.navy;
    roundedRectPath(c, x + 12, y + 12, w - 24, h - 32, 10);
    c.fill();

    // Deterministic ECG trace
    c.save();
    roundedRectPath(c, x + 14, y + 14, w - 28, h - 36, 8);
    c.clip();
    c.strokeStyle = P.mint;
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.beginPath();
    const midY = y + h * 0.44;
    const shift = (t * 48) % 64;
    for (let sx = -64; sx < w + 64; sx += 4) {
      const local = ((sx + shift) % 64 + 64) % 64;
      let dy = 0;
      if (local > 22 && local < 28) dy = -5;
      else if (local >= 28 && local < 32) dy = 6;
      else if (local >= 32 && local < 36) dy = -22;
      else if (local >= 36 && local < 40) dy = 11;
      else if (local >= 46 && local < 54) dy = -4;
      if (sx === -64) c.moveTo(x + 14 + sx, midY + dy);
      else c.lineTo(x + 14 + sx, midY + dy);
    }
    c.stroke();
    c.restore();

    // Small status indicator buttons (brand dots)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 0 ? P.mint : i === 1 ? P.gold : P.sky;
      c.beginPath();
      c.arc(x + 26 + i * 18, y + h - 10, 4, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Portable veterinary ultrasound cart asset. */
export function drawUltrasoundAsset(ctx: CanvasRenderingContext2D, x: number, groundY: number, scale = 1): void {
  withSafeContext(ctx, (c) => {
    c.translate(x, groundY);
    c.scale(scale, scale);
    renderContactShadow(c, 0, 2, 54, 10, 0.14);
    applyCentralStroke(c, { tier: 'background' });
    c.fillStyle = P.white;
    roundedRectPath(c, -42, -148, 84, 134, 14);
    c.fill();
    c.stroke();
    c.fillStyle = P.navy;
    roundedRectPath(c, -48, -236, 96, 74, 12);
    c.fill();
    c.stroke();
    c.strokeStyle = P.sky;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, -172, 34, Math.PI * 1.18, Math.PI * 1.82);
    c.stroke();
  });
}

/** Clean overhead wall-mounted clinic supply cabinet with subtle glass windows. */
export function drawClinicCabinetAsset(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w = 240,
  h = 148
): void {
  withSafeContext(ctx, (c) => {
    c.fillStyle = 'rgba(11, 47, 58, 0.1)';
    roundedRectPath(c, x + 5, y + 7, w, h, 14);
    c.fill();

    c.fillStyle = P.white;
    roundedRectPath(c, x, y, w, h, 14);
    c.fill();
    applyCentralStroke(c, { tier: 'background' });
    c.lineWidth = 4;
    c.stroke();

    const dw = (w - 30) / 2;
    for (let i = 0; i < 2; i++) {
      const dx = x + 10 + i * (dw + 10);
      c.fillStyle = '#E0F2FE';
      roundedRectPath(c, dx, y + 12, dw, h - 24, 8);
      c.fill();
      c.stroke();
      // Subtle bottle silhouettes
      c.fillStyle = i === 0 ? P.mint : P.gold;
      roundedRectPath(c, dx + 14, y + h - 54, 18, 34, 4);
      c.fill();
      c.fillStyle = P.teal;
      roundedRectPath(c, dx + 38, y + h - 44, 16, 24, 4);
      c.fill();
    }
  });
}

/** Articulated overhead examination lamp casting a gentle soft cone of clean white light. */
export function drawExamLampAsset(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  headY: number,
  withLightCone = true
): void {
  withSafeContext(ctx, (c) => {
    if (withLightCone) {
      const cone = c.createLinearGradient(cx, headY + 18, cx, headY + 460);
      cone.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      cone.addColorStop(0.6, 'rgba(167, 243, 208, 0.12)');
      cone.addColorStop(1, 'rgba(255, 255, 255, 0)');
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(cx - 58, headY + 14);
      c.lineTo(cx + 58, headY + 14);
      c.lineTo(cx + 210, headY + 460);
      c.lineTo(cx - 210, headY + 460);
      c.closePath();
      c.fill();
    }

    // Ceiling rod
    c.strokeStyle = P.ink;
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(cx, topY);
    c.lineTo(cx, headY - 12);
    c.stroke();
    c.strokeStyle = '#CBD5E1';
    c.lineWidth = 5;
    c.stroke();

    // Dome head
    c.fillStyle = P.white;
    applyCentralStroke(c, { tier: 'inner' });
    c.beginPath();
    c.arc(cx, headY + 12, 62, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = P.mint;
    c.beginPath();
    c.ellipse(cx, headY + 12, 54, 9, 0, 0, Math.PI * 2);
    c.fill();
  });
}

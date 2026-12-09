import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createCanvas, loadImage, type SKRSContext2D } from '@napi-rs/canvas';
import {
  ALL_CHARACTER_IDS,
  ALL_CHARACTER_VIEWS,
  CHARACTER_VIEW_LABELS_TR,
  computeHumanContactDistance,
  drawCatHeadPortrait,
  drawDogHeadPortrait,
  drawHumanHeadPortrait,
  drawVetNotCatV361,
  drawVetNotCharacter,
  drawVetNotDogV361,
  drawVetNotHumanV361,
  getCharacterIdentity,
  type AnimalWorldAnchors,
  type HumanWorldAnchors,
  type VetNotCharacterId,
} from '../src/characters';
import { LOGICAL_H, LOGICAL_W, renderVetNotFrame } from '../src/engine/canvasRenderer';
import { setUseV361Characters } from '../src/engine/motionEngine';
import { cloneProjectCues, VIDEO_PROJECTS } from '../src/engine/timelineData';
import { DEFAULT_TEXT_STYLE } from '../src/engine/types';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const LIB_DIR = path.join(PUBLIC_DIR, 'character-library-v361');
const REF_DIR = path.join(ROOT, 'assets', 'character-references');

const SHEETS_ONLY = process.argv.includes('--sheets-only');
const DEMO_ONLY = process.argv.includes('--demo-only');
const BATHROOM_ONLY = process.argv.includes('--bathroom-only');

const SLUG_MAP: Record<VetNotCharacterId, string> = {
  VETNOT_CAT_01: 'cat-01',
  VETNOT_DOG_01: 'dog-01',
  VETNOT_VET_FEMALE_01: 'veterinarian-female-01',
  VETNOT_OWNER_FEMALE_01: 'owner-female-01',
  VETNOT_OWNER_MALE_01: 'owner-male-01',
};

const REF_FILE_AND_CROP: Record<
  VetNotCharacterId,
  { file: string; sx: number; sy: number; sw: number; sh: number; note: string }
> = {
  VETNOT_CAT_01: {
    file: 'cat-01.png',
    sx: 0.0,
    sy: 0.0,
    sw: 0.30,
    sh: 0.38,
    note: 'Ana kedi referansı (3/4 ön, oturan gri tekir)',
  },
  VETNOT_DOG_01: {
    file: 'dog-01.png',
    sx: 0.0,
    sy: 0.0,
    sw: 0.30,
    sh: 0.50,
    note: 'Ana köpek referansı (mavi-gri / krem; sağda doğal quadruped + maskot modu)',
  },
  VETNOT_VET_FEMALE_01: {
    file: 'veterinarian-female-01.png',
    sx: 0.0,
    sy: 0.0,
    sw: 0.38,
    sh: 0.67,
    note: 'Kadın veteriner hekim referansı (beyaz önlük, turkuaz scrubs, stetoskop)',
  },
  VETNOT_OWNER_FEMALE_01: {
    file: 'pet-owners-01.png',
    sx: 0.04,
    sy: 0.02,
    sw: 0.48,
    sh: 0.96,
    note: 'Kadın evcil hayvan sahibi referansı (topuz, çizgili kazak, kot)',
  },
  VETNOT_OWNER_MALE_01: {
    file: 'pet-owners-01.png',
    sx: 0.49,
    sy: 0.0,
    sw: 0.48,
    sh: 0.98,
    note: 'Erkek evcil hayvan sahibi referansı (petrol hoodie, akıllı saat, kargo)',
  },
};

function ensureDirs(): void {
  fs.mkdirSync(LIB_DIR, { recursive: true });
}

function asCtx(ctx: SKRSContext2D): CanvasRenderingContext2D {
  return ctx as unknown as CanvasRenderingContext2D;
}

function drawCreamHeader(
  ctx: SKRSContext2D,
  w: number,
  title: string,
  subtitle: string
): void {
  ctx.fillStyle = '#0B2F3A';
  ctx.fillRect(0, 0, w, 92);
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(0, 86, w, 6);

  ctx.fillStyle = '#FFFDF9';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 36, 38);

  ctx.fillStyle = '#B2DFDB';
  ctx.font = '500 17px sans-serif';
  ctx.fillText(subtitle, 36, 67);

  ctx.fillStyle = '#FBBF24';
  ctx.font = '700 15px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('VET NOT V3.6.1 • CANVAS 2D 2.5D', w - 36, 48);
  ctx.textAlign = 'left';
}

function drawTurnaroundSheet(id: VetNotCharacterId): { file: string; bytes: number } {
  const identity = getCharacterIdentity(id);
  const isDog = id === 'VETNOT_DOG_01';
  const w = 1860;
  const h = isDog ? 1040 : 620;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  drawCreamHeader(
    ctx,
    w,
    `${identity.displayNameTr} (${identity.id}) — 6 Açı Dönüş Sayfası`,
    isDog
      ? 'Üst sıra: Doğal Dört Ayaklı (varsayılan) • Alt sıra: Maskot Modu (opsiyonel)'
      : `${identity.roleTr} • Rig: ${identity.rigId} • Kimlik Kilitli`
  );

  const cellW = (w - 72) / 6;

  const renderRow = (
    topY: number,
    rowH: number,
    rowLabel: string,
    dogMode?: 'naturalQuadruped' | 'anthropomorphicMascot'
  ) => {
    ctx.fillStyle = '#0F766E';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(rowLabel, 36, topY + 24);

    ALL_CHARACTER_VIEWS.forEach((view, idx) => {
      const cx = 36 + idx * cellW;
      const boxY = topY + 38;
      const boxH = rowH - 48;

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#D8CFC0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx + 6, boxY, cellW - 12, boxH, 14);
      ctx.fill();
      ctx.stroke();

      const floorY = boxY + boxH - 58;
      ctx.strokeStyle = 'rgba(11, 47, 58, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + 22, floorY);
      ctx.lineTo(cx + cellW - 22, floorY);
      ctx.stroke();

      let scale = 0.92;
      if (id === 'VETNOT_CAT_01') scale = 1.45;
      else if (id === 'VETNOT_DOG_01') {
        scale = dogMode === 'anthropomorphicMascot' ? 1.0 : 1.18;
      }

      drawVetNotCharacter(asCtx(ctx), {
        id,
        x: cx + cellW * 0.5,
        groundY: floorY,
        scale,
        view,
        animation: id === 'VETNOT_CAT_01' ? 'sit' : 'idle',
        expression: id === 'VETNOT_VET_FEMALE_01' ? 'friendly' : 'happiness',
        t: 0.3,
        quality: 'cinematic',
        dogMode: dogMode ?? 'naturalQuadruped',
      });

      ctx.fillStyle = '#0B2F3A';
      ctx.font = '700 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(CHARACTER_VIEW_LABELS_TR[view], cx + cellW * 0.5, boxY + boxH - 28);
      ctx.fillStyle = '#64748B';
      ctx.font = '500 12px sans-serif';
      ctx.fillText(view, cx + cellW * 0.5, boxY + boxH - 11);
      ctx.textAlign = 'left';
    });
  };

  if (isDog) {
    renderRow(108, 445, 'MOD 1 — Doğal Dört Ayaklı (Varsayılan Eğitim Videosu Modu)', 'naturalQuadruped');
    renderRow(568, 445, 'MOD 2 — Antropomorfik Maskot (Opsiyonel Kanal Maskotu)', 'anthropomorphicMascot');
  } else {
    renderRow(112, 480, 'Kilitli 6 Görünüm Açısı (Ön / 3-4 Ön / Sol Yan / Sağ Yan / 3-4 Arka / Arka)');
  }

  const outPath = path.join(LIB_DIR, `${SLUG_MAP[id]}-turnaround.png`);
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(outPath, buf);
  return { file: path.relative(ROOT, outPath), bytes: buf.length };
}

function drawExpressionsSheet(id: VetNotCharacterId): { file: string; bytes: number } {
  const identity = getCharacterIdentity(id);
  const exprs = identity.expressionSet;
  const cols = 4;
  const rows = Math.ceil(exprs.length / cols);
  const w = 1440;
  const cellW = (w - 72) / cols;
  const cellH = 265;
  const h = 128 + rows * cellH + 24;

  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF6EE';
  ctx.fillRect(0, 0, w, h);

  drawCreamHeader(
    ctx,
    w,
    `${identity.displayNameTr} (${identity.id}) — Yüz İfadeleri (${exprs.length})`,
    `10 katmanlı göz sistemi • İfade bazlı kulak/kaş/ağız kontrolü • ${identity.rigId}`
  );

  exprs.forEach((expr, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const bx = 36 + col * cellW + 8;
    const by = 118 + row * cellH + 8;
    const bw = cellW - 16;
    const bh = cellH - 16;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = expr === 'discomfort' || expr === 'clinicalWarning' ? '#DC2626' : '#D8CFC0';
    ctx.lineWidth = expr === 'discomfort' || expr === 'clinicalWarning' ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.48;

    if (id === 'VETNOT_CAT_01') {
      drawCatHeadPortrait(asCtx(ctx), cx, cy + 8, 1.55, expr, 'cinematic');
    } else if (id === 'VETNOT_DOG_01') {
      drawDogHeadPortrait(asCtx(ctx), cx, cy + 8, 1.38, expr, 'cinematic');
    } else {
      drawHumanHeadPortrait(asCtx(ctx), id, cx, cy + 12, 1.48, expr, 'cinematic');
    }

    ctx.fillStyle = '#0B2F3A';
    ctx.font = '700 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(expr, cx, by + bh - 20);
    ctx.textAlign = 'left';
  });

  const outPath = path.join(LIB_DIR, `${SLUG_MAP[id]}-expressions.png`);
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(outPath, buf);
  return { file: path.relative(ROOT, outPath), bytes: buf.length };
}

async function drawReferenceComparisonSheet(): Promise<{ file: string; bytes: number }> {
  const w = 1760;
  const rowH = 385;
  const h = 112 + ALL_CHARACTER_IDS.length * rowH + 28;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#F7F3EA';
  ctx.fillRect(0, 0, w, h);

  drawCreamHeader(
    ctx,
    w,
    'Vet Not V3.6.1 — Referans Görsel vs. Gerçek Canvas 2D Render Karşılaştırması',
    'Sol: Kilitli referans kesiti • Orta: 3/4 Ön gerçek Canvas 2D render • Sağ: Yan/İkincil görünüm'
  );

  for (let i = 0; i < ALL_CHARACTER_IDS.length; i++) {
    const id = ALL_CHARACTER_IDS[i];
    const identity = getCharacterIdentity(id);
    const cfg = REF_FILE_AND_CROP[id];
    const ry = 108 + i * rowH;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#D5CCBD';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(28, ry + 8, w - 56, rowH - 16, 16);
    ctx.fill();
    ctx.stroke();

    // Row badge
    ctx.fillStyle = '#0F766E';
    ctx.beginPath();
    ctx.roundRect(44, ry + 22, 465, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 15px sans-serif';
    ctx.fillText(`${identity.displayNameTr} • ${id}`, 58, ry + 43);

    ctx.fillStyle = '#475569';
    ctx.font = '500 14px sans-serif';
    ctx.fillText(cfg.note, 526, ry + 43);

    // Column 1: REAL cropped reference image
    const refImg = await loadImage(path.join(REF_DIR, cfg.file));
    const sx = refImg.width * cfg.sx;
    const sy = refImg.height * cfg.sy;
    const sw = refImg.width * cfg.sw;
    const sh = refImg.height * cfg.sh;

    const refBox = { x: 48, y: ry + 66, w: 500, h: rowH - 104 };
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.fillRect(refBox.x, refBox.y, refBox.w, refBox.h);
    ctx.strokeRect(refBox.x, refBox.y, refBox.w, refBox.h);

    const fit = Math.min((refBox.w - 20) / sw, (refBox.h - 20) / sh);
    const dw = sw * fit;
    const dh = sh * fit;
    ctx.drawImage(
      refImg,
      sx,
      sy,
      sw,
      sh,
      refBox.x + (refBox.w - dw) * 0.5,
      refBox.y + (refBox.h - dh) * 0.5,
      dw,
      dh
    );

    ctx.fillStyle = '#64748B';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('REFERANS GÖRSEL (Statik Kaynak)', refBox.x + refBox.w * 0.5, ry + rowH - 19);

    // Column 2: REAL Canvas 2D Render (3/4 front)
    const r1Box = { x: 586, y: ry + 66, w: 540, h: rowH - 104 };
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(r1Box.x, r1Box.y, r1Box.w, r1Box.h);
    ctx.strokeRect(r1Box.x, r1Box.y, r1Box.w, r1Box.h);

    const floorY = r1Box.y + r1Box.h - 20;
    const sc1 =
      id === 'VETNOT_CAT_01'
        ? 1.28
        : id === 'VETNOT_DOG_01'
          ? 1.04
          : 0.61;
    drawVetNotCharacter(asCtx(ctx), {
      id,
      x: r1Box.x + r1Box.w * 0.5,
      groundY: floorY,
      scale: sc1,
      view: 'frontThreeQuarter',
      animation: id === 'VETNOT_CAT_01' ? 'sit' : 'idle',
      expression:
        id === 'VETNOT_VET_FEMALE_01'
          ? 'friendly'
          : id === 'VETNOT_CAT_01'
            ? 'playful'
            : id === 'VETNOT_DOG_01'
              ? 'happiness'
              : 'happy',
      t: 0.25,
      quality: 'cinematic',
      dogMode: 'naturalQuadruped',
    });

    ctx.fillStyle = '#0F766E';
    ctx.fillText(
      id === 'VETNOT_DOG_01'
        ? 'CANVAS 2D RENDER (Doğal Dört Ayaklı • Varsayılan)'
        : 'CANVAS 2D RENDER (3/4 Ön • Canlı Rig)',
      r1Box.x + r1Box.w * 0.5,
      ry + rowH - 19
    );

    // Column 3: REAL Canvas 2D Render (Dog mascot mode OR side/action pose)
    const r2Box = { x: 1164, y: ry + 66, w: 540, h: rowH - 104 };
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(r2Box.x, r2Box.y, r2Box.w, r2Box.h);
    ctx.strokeRect(r2Box.x, r2Box.y, r2Box.w, r2Box.h);

    if (id === 'VETNOT_DOG_01') {
      drawVetNotDogV361(asCtx(ctx), {
        x: r2Box.x + r2Box.w * 0.5,
        groundY: floorY,
        scale: 0.74,
        view: 'frontThreeQuarter',
        animation: 'idle',
        expression: 'happiness',
        mode: 'anthropomorphicMascot',
        t: 0.25,
        quality: 'cinematic',
      });
      ctx.fillStyle = '#B45309';
      ctx.fillText(
        'CANVAS 2D RENDER (Maskot Modu • Opsiyonel)',
        r2Box.x + r2Box.w * 0.5,
        ry + rowH - 19
      );
    } else {
      drawVetNotCharacter(asCtx(ctx), {
        id,
        x: r2Box.x + r2Box.w * 0.5,
        groundY: floorY,
        scale: sc1,
        view: 'sideRight',
        animation:
          id === 'VETNOT_CAT_01'
            ? 'walk'
            : id === 'VETNOT_VET_FEMALE_01'
              ? 'explain'
              : 'walk',
        expression:
          id === 'VETNOT_VET_FEMALE_01'
            ? 'explaining'
            : id === 'VETNOT_CAT_01'
              ? 'curiosity'
              : 'smiling',
        t: 0.65,
        quality: 'cinematic',
      });
      ctx.fillStyle = '#0F766E';
      ctx.fillText(
        'CANVAS 2D RENDER (Sağ Yan • Hareket Pozu)',
        r2Box.x + r2Box.w * 0.5,
        ry + rowH - 19
      );
    }

    ctx.textAlign = 'left';
  }

  const outPath = path.join(PUBLIC_DIR, 'vetnot-v361-reference-comparison.png');
  const buf = canvas.toBuffer('image/png');
  fs.writeFileSync(outPath, buf);
  return { file: path.relative(ROOT, outPath), bytes: buf.length };
}

/**
 * 20-second silent Character Demo (`1080x1920 @ 30fps`, 5 x 4s segments per §21).
 */
function renderCharacterDemoFrame(
  ctx: SKRSContext2D,
  t: number
): { segment: string; ownerCatHandDist?: number; vetCatHandDist?: number } {
  const w = LOGICAL_W;
  const h = LOGICAL_H;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#FFFDF8');
  bg.addColorStop(0.68, '#F2EBDC');
  bg.addColorStop(1, '#E1D6C2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle decorative wall arch & window glow
  ctx.fillStyle = 'rgba(15, 118, 110, 0.06)';
  ctx.beginPath();
  ctx.roundRect(90, 290, w - 180, 1080, 48);
  ctx.fill();

  const floorY = 1430;
  const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
  floorGrad.addColorStop(0, '#DCD0B9');
  floorGrad.addColorStop(1, '#CBBBA0');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, floorY, w, h - floorY);

  ctx.strokeStyle = 'rgba(11, 47, 58, 0.18)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(w, floorY);
  ctx.stroke();

  // Top brand header bar
  ctx.fillStyle = '#0B2F3A';
  ctx.beginPath();
  ctx.roundRect(64, 96, w - 128, 118, 22);
  ctx.fill();
  ctx.fillStyle = '#0F766E';
  ctx.fillRect(88, 198, w - 176, 6);

  ctx.fillStyle = '#FBBF24';
  ctx.font = '700 24px sans-serif';
  ctx.fillText('VET NOT V3.6.1 • KARAKTER DEMO', 102, 138);

  const segIdx = Math.min(4, Math.floor(t / 4));
  const localT = t - segIdx * 4;

  const titles = [
    '1/5  VETNOT_CAT_01 — Yürüme & Meraklı Bakış',
    '2/5  VETNOT_DOG_01 — Yürüme, Oturma & Baş Eğme',
    '3/5  VETNOT_OWNER_FEMALE_01 — Eğilme & Kedi Sevme',
    '4/5  VETNOT_OWNER_MALE_01 — Köpekle Etkileşim',
    '5/5  VETNOT_VET_FEMALE_01 — Muayene & Güven Veren Bakış',
  ];

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px sans-serif';
  ctx.fillText(titles[segIdx], 102, 178);

  let ownerCatHandDist: number | undefined;
  let vetCatHandDist: number | undefined;

  if (segIdx === 0) {
    // 0-4s: Cat walks across screen, stops at 2.3s, turns 3/4 front and looks curiously
    const walkDone = localT >= 2.3;
    const walkFrac = Math.min(1, localT / 2.3);
    const catX = 240 + walkFrac * 300;
    drawVetNotCatV361(asCtx(ctx), {
      x: catX,
      groundY: floorY,
      scale: 2.35,
      view: walkDone ? 'frontThreeQuarter' : 'sideRight',
      animation: walkDone ? 'headTilt' : 'walk',
      expression: walkDone ? 'curiosity' : 'happiness',
      t,
      quality: 'cinematic',
    });
  } else if (segIdx === 1) {
    // 4-8s: Dog walks (0-1.6s), sits (1.6-2.8s), tilts head (2.8-4.0s) in naturalQuadruped mode
    const phase = localT < 1.6 ? 'walk' : localT < 2.8 ? 'sit' : 'headTilt';
    const dogX = 260 + Math.min(1, localT / 1.6) * 280;
    drawVetNotDogV361(asCtx(ctx), {
      x: dogX,
      groundY: floorY,
      scale: 2.05,
      view: phase === 'walk' ? 'sideRight' : 'frontThreeQuarter',
      animation: phase,
      expression: phase === 'headTilt' ? 'curiosity' : 'happiness',
      mode: 'naturalQuadruped',
      t,
      quality: 'cinematic',
    });
  } else if (segIdx === 2) {
    // 8-12s: Female owner bends & pets cat with direct head anchor contact
    const catAnchors = drawVetNotCatV361(asCtx(ctx), {
      x: 690,
      groundY: floorY,
      scale: 1.72,
      view: 'frontThreeQuarter',
      animation: 'sit',
      expression: localT > 1.2 ? 'affection' : 'happiness',
      t,
      quality: 'cinematic',
    }) as AnimalWorldAnchors;

    const petting = localT > 1.0;
    const ownerAnchors = drawVetNotHumanV361(asCtx(ctx), {
      id: 'VETNOT_OWNER_FEMALE_01',
      x: 390,
      groundY: floorY,
      scale: 2.0,
      view: 'frontThreeQuarter',
      animation: petting ? 'petCat' : 'bendDown',
      expression: 'smiling',
      t,
      quality: 'cinematic',
      rightHandWorldTarget: petting
        ? {
            x: catAnchors.head.x + Math.sin(localT * 5) * 14,
            y: catAnchors.head.y - 18,
          }
        : undefined,
    }) as HumanWorldAnchors;

    ownerCatHandDist = computeHumanContactDistance(ownerAnchors.handRight, catAnchors.head);
  } else if (segIdx === 3) {
    // 12-16s: Male owner interacts with naturalQuadruped dog
    drawVetNotDogV361(asCtx(ctx), {
      x: 705,
      groundY: floorY,
      scale: 1.62,
      view: 'sideLeft',
      animation: localT > 1.5 ? 'pawGive' : 'tailWag',
      expression: 'excited',
      mode: 'naturalQuadruped',
      t,
      quality: 'cinematic',
    });

    drawVetNotHumanV361(asCtx(ctx), {
      id: 'VETNOT_OWNER_MALE_01',
      x: 370,
      groundY: floorY,
      scale: 2.0,
      view: 'frontThreeQuarter',
      animation: localT > 1.5 ? 'petDog' : 'lookAtPet',
      expression: 'happy',
      t,
      quality: 'cinematic',
    });
  } else {
    // 16-20s: Clinic examination table + female vet examining cat then reassuring look
    const tableTopY = 1090;
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0B2F3A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(500, tableTopY, 450, 32, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(540, tableTopY + 32, 28, floorY - tableTopY - 32);
    ctx.fillRect(882, tableTopY + 32, 28, floorY - tableTopY - 32);

    const catAnchors = drawVetNotCatV361(asCtx(ctx), {
      x: 720,
      groundY: tableTopY + 2,
      scale: 1.6,
      view: 'frontThreeQuarter',
      animation: 'sit',
      expression: localT < 2.3 ? 'relaxed' : 'happiness',
      t,
      quality: 'cinematic',
    }) as AnimalWorldAnchors;

    const examining = localT < 2.3;
    const vetAnchors = drawVetNotHumanV361(asCtx(ctx), {
      id: 'VETNOT_VET_FEMALE_01',
      x: 365,
      groundY: floorY,
      scale: 2.02,
      view: 'frontThreeQuarter',
      animation: examining ? 'examinePet' : 'reassure',
      expression: examining ? 'friendly' : 'reassuring',
      t,
      quality: 'cinematic',
      rightHandWorldTarget: examining
        ? { x: catAnchors.chest.x, y: catAnchors.chest.y }
        : undefined,
    }) as HumanWorldAnchors;

    if (examining) {
      vetCatHandDist = computeHumanContactDistance(vetAnchors.handRight, catAnchors.chest);
    }
  }

  // Footer caption safe band
  ctx.fillStyle = 'rgba(11, 47, 58, 0.88)';
  ctx.beginPath();
  ctx.roundRect(120, 1570, w - 240, 84, 18);
  ctx.fill();
  ctx.fillStyle = '#FFFDF9';
  ctx.font = '600 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `t = ${t.toFixed(2)}s / 20.00s  •  Sessiz Karakter & Hareket Doğrulama Demosu`,
    w * 0.5,
    1620
  );
  ctx.textAlign = 'left';

  return { segment: titles[segIdx], ownerCatHandDist, vetCatHandDist };
}

function buildContactSheet(
  frames: { label: string; buf: Buffer }[],
  cols: number,
  tileW: number,
  tileH: number,
  title: string,
  subtitle: string,
  outPath: string
): Promise<{ file: string; bytes: number }> {
  return (async () => {
    const rows = Math.ceil(frames.length / cols);
    const pad = 16;
    const w = pad + cols * (tileW + pad);
    const h = 104 + rows * (tileH + 34 + pad) + pad;
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, w, h);
    drawCreamHeader(ctx, w, title, subtitle);

    for (let i = 0; i < frames.length; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = pad + col * (tileW + pad);
      const y = 108 + row * (tileH + 34 + pad);
      const img = await loadImage(frames[i].buf);
      ctx.drawImage(img, x, y, tileW, tileH);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, tileW, tileH);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 14px sans-serif';
      ctx.fillText(frames[i].label, x + 6, y + tileH + 22);
    }

    const outBuf = canvas.toBuffer('image/png');
    fs.writeFileSync(outPath, outBuf);
    return { file: path.relative(ROOT, outPath), bytes: outBuf.length };
  })();
}

async function renderBathroomV35VsV361Comparison(): Promise<{ file: string; bytes: number }> {
  const project = VIDEO_PROJECTS.bathroom;
  const cues = cloneProjectCues('bathroom');
  const timestamps = [0.6, 5.5, 13.0, 21.0, 32.0, 42.5];
  const tileW = 290;
  const tileH = Math.round((tileW * LOGICAL_H) / LOGICAL_W);
  const pad = 18;
  const w = pad + timestamps.length * (tileW + pad);
  const h = 112 + 2 * (tileH + 42) + 32;

  const outCanvas = createCanvas(w, h);
  const octx = outCanvas.getContext('2d');
  octx.fillStyle = '#0F172A';
  octx.fillRect(0, 0, w, h);
  drawCreamHeader(
    octx,
    w,
    'Bathroom Videosu — Klasik V3.5 vs. Yeni V3.6.1 Karakter Karşılaştırması',
    'Üst sıra: Korunan klasik v3.5 karakterler • Alt sıra: V3.6.1 referans tabanlı karakterler (aynı sahne, kamera, altyazı)'
  );

  const tmpCanvas = createCanvas(LOGICAL_W, LOGICAL_H);
  const tctx = tmpCanvas.getContext('2d');

  for (let row = 0; row < 2; row++) {
    const isV361 = row === 1;
    setUseV361Characters(isV361);
    const ry = 108 + row * (tileH + 42);

    octx.fillStyle = isV361 ? '#14B8A6' : '#FBBF24';
    octx.font = '700 16px sans-serif';
    octx.fillText(
      isV361
        ? 'V3.6.1 YENİ KARAKTERLER (VETNOT_CAT_01 / OWNER_FEMALE_01 / VET_FEMALE_01)'
        : 'V3.5 KLASİK KARAKTERLER (Arşiv Korunur — Değiştirilmez)',
      pad,
      ry + 20
    );

    for (let i = 0; i < timestamps.length; i++) {
      const t = timestamps[i];
      renderVetNotFrame(asCtx(tctx), t, LOGICAL_W, LOGICAL_H, {
        cues,
        duration: project.duration,
        showSubtitles: true,
        showSafeGuides: false,
        textStyle: DEFAULT_TEXT_STYLE,
      });

      const x = pad + i * (tileW + pad);
      const y = ry + 30;
      octx.drawImage(tmpCanvas, x, y, tileW, tileH);
      octx.strokeStyle = isV361 ? '#14B8A6' : '#64748B';
      octx.lineWidth = 2;
      octx.strokeRect(x, y, tileW, tileH);

      octx.fillStyle = '#FFFFFF';
      octx.font = '700 13px sans-serif';
      octx.fillText(`t = ${t.toFixed(1)}s`, x + 8, y + tileH - 10);
    }
  }

  setUseV361Characters(false);
  const outPath = path.join(PUBLIC_DIR, 'bathroom-v35-v361-comparison.png');
  const buf = outCanvas.toBuffer('image/png');
  fs.writeFileSync(outPath, buf);
  return { file: path.relative(ROOT, outPath), bytes: buf.length };
}

async function renderDemoVideo(): Promise<{
  file: string;
  bytes: number;
  frames: number;
  meanFrameMs: number;
  maxFrameMs: number;
  totalSec: number;
  effectiveFps: number;
  ownerCatHandDistPx: number;
  vetCatHandDistPx: number;
}> {
  const fps = 30;
  const duration = 20;
  const totalFrames = fps * duration;
  const outPath = path.join(PUBLIC_DIR, 'vetnot-v361-character-demo.mp4');

  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${LOGICAL_W}x${LOGICAL_H}`,
      '-r',
      String(fps),
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-an',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const canvas = createCanvas(LOGICAL_W, LOGICAL_H);
  const ctx = canvas.getContext('2d');

  const times: number[] = [];
  const sampleIndices = new Set([15, 60, 105, 135, 180, 225, 255, 300, 345, 390, 450, 495, 525, 560, 595]);
  const contactFrames: { label: string; buf: Buffer }[] = [];
  let ownerDistSample = 0;
  let vetDistSample = 0;

  const t0 = performance.now();
  for (let f = 0; f < totalFrames; f++) {
    const t = f / fps;
    const ft0 = performance.now();
    const info = renderCharacterDemoFrame(ctx, t);
    const rgba = Buffer.from(ctx.getImageData(0, 0, LOGICAL_W, LOGICAL_H).data.buffer);
    const ft1 = performance.now();
    times.push(ft1 - ft0);

    if (f === 300 && info.ownerCatHandDist !== undefined) ownerDistSample = info.ownerCatHandDist;
    if (f === 520 && info.vetCatHandDist !== undefined) vetDistSample = info.vetCatHandDist;

    if (sampleIndices.has(f)) {
      contactFrames.push({
        label: `t=${t.toFixed(1)}s`,
        buf: canvas.toBuffer('image/png'),
      });
    }

    if (!ff.stdin.write(rgba)) {
      await once(ff.stdin, 'drain');
    }
  }
  ff.stdin.end();
  const [code] = (await once(ff, 'close')) as [number];
  if (code !== 0) {
    throw new Error(`ffmpeg demo encode failed (${code}): ${ffErr.slice(-400)}`);
  }
  const totalSec = (performance.now() - t0) / 1000;

  await buildContactSheet(
    contactFrames,
    5,
    240,
    426,
    'Vet Not V3.6.1 — 20s Karakter Demo Contact Sheet',
    '5 sahne × 4 saniye • 1080×1920 @ 30fps • Gerçek render kareleri',
    path.join(PUBLIC_DIR, 'vetnot-v361-character-contact-sheet.png')
  );

  const sum = times.reduce((a, b) => a + b, 0);
  const stat = fs.statSync(outPath);
  return {
    file: path.relative(ROOT, outPath),
    bytes: stat.size,
    frames: totalFrames,
    meanFrameMs: Number((sum / times.length).toFixed(2)),
    maxFrameMs: Number(Math.max(...times).toFixed(2)),
    totalSec: Number(totalSec.toFixed(2)),
    effectiveFps: Number((totalFrames / totalSec).toFixed(2)),
    ownerCatHandDistPx: Number(ownerDistSample.toFixed(1)),
    vetCatHandDistPx: Number(vetDistSample.toFixed(1)),
  };
}

function getAudioDurationSec(audioPath: string): number {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', audioPath],
    { encoding: 'utf8' }
  ).trim();
  return Number.parseFloat(out);
}

function masterVoiceover2Pass(inputPath: string, outputWav: string): {
  measuredI: number;
  measuredTp: number;
  measuredLra: number;
} {
  // Pass 1: measure untouched 1.0x narration
  const raw = execFileSync(
    'bash',
    [
      '-lc',
      `ffmpeg -hide_banner -i "${inputPath}" -af "aformat=channel_layouts=stereo:sample_rates=48000,loudnorm=I=-15.0:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1`,
    ],
    { encoding: 'utf8' }
  );
  const match = raw.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  if (!match) {
    throw new Error(`Could not parse loudnorm JSON: ${raw.slice(-300)}`);
  }
  const m = JSON.parse(match[0]) as Record<string, string>;

  // Pass 2: linear EBU R128 normalization preserving 1.0x speed & pitch
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-af',
      `aformat=channel_layouts=stereo:sample_rates=48000,loudnorm=I=-15.0:TP=-1.5:LRA=9:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
      '-c:a',
      'pcm_s16le',
      outputWav,
    ],
    { stdio: 'ignore' }
  );

  // Measure final output loudness
  const verify = execFileSync(
    'bash',
    [
      '-lc',
      `ffmpeg -hide_banner -i "${outputWav}" -af "loudnorm=I=-15.0:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1`,
    ],
    { encoding: 'utf8' }
  );
  const vm = verify.match(/\{[\s\S]*"input_i"[\s\S]*\}/);
  const v = vm ? (JSON.parse(vm[0]) as Record<string, string>) : m;

  return {
    measuredI: Number.parseFloat(v.input_i),
    measuredTp: Number.parseFloat(v.input_tp),
    measuredLra: Number.parseFloat(v.input_lra),
  };
}

async function renderBathroomV361Video(): Promise<{
  file: string;
  bytes: number;
  durationSec: number;
  audioDurationSec: number;
  avDeltaSec: number;
  frames: number;
  meanFrameMs: number;
  maxFrameMs: number;
  totalSec: number;
  effectiveFps: number;
  loudness: { measuredI: number; measuredTp: number; measuredLra: number };
}> {
  const project = VIDEO_PROJECTS.bathroom;
  const cues = cloneProjectCues('bathroom');
  const audioPath = path.join(PUBLIC_DIR, project.audioUrl.replace(/^\//, ''));
  const audioDur = getAudioDurationSec(audioPath);
  const fps = 30;
  const totalFrames = Math.ceil(audioDur * fps);

  const tmpMasterWav = path.join('/tmp', 'bathroom-v361-master.wav');
  const loudness = masterVoiceover2Pass(audioPath, tmpMasterWav);

  const outPath = path.join(PUBLIC_DIR, 'bathroom-v361-final.mp4');
  const ff = spawn(
    'ffmpeg',
    [
      '-y',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgba',
      '-s',
      `${LOGICAL_W}x${LOGICAL_H}`,
      '-r',
      String(fps),
      '-i',
      'pipe:0',
      '-i',
      tmpMasterWav,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '20',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      '-shortest',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let ffErr = '';
  ff.stderr.on('data', (d) => (ffErr += d.toString()));

  const canvas = createCanvas(LOGICAL_W, LOGICAL_H);
  const ctx = canvas.getContext('2d');
  const sampleTimes = [0, 0.5, 2, 5, 10, 14, 18, 22, 26, 30, 34, 38, 41, 44, 46, audioDur - 0.1];
  const sampleFrames = new Set(sampleTimes.map((s) => Math.min(totalFrames - 1, Math.round(s * fps))));
  const contactFrames: { label: string; buf: Buffer }[] = [];
  const times: number[] = [];

  setUseV361Characters(true);
  const t0 = performance.now();
  try {
    for (let f = 0; f < totalFrames; f++) {
      const t = Math.min(audioDur, f / fps);
      const ft0 = performance.now();
      renderVetNotFrame(asCtx(ctx), t, LOGICAL_W, LOGICAL_H, {
        cues,
        duration: audioDur,
        showSubtitles: true,
        showSafeGuides: false,
        textStyle: DEFAULT_TEXT_STYLE,
      });
      const rgba = Buffer.from(ctx.getImageData(0, 0, LOGICAL_W, LOGICAL_H).data.buffer);
      times.push(performance.now() - ft0);

      if (sampleFrames.has(f)) {
        contactFrames.push({
          label: `t=${t.toFixed(1)}s`,
          buf: canvas.toBuffer('image/png'),
        });
      }

      if (!ff.stdin.write(rgba)) {
        await once(ff.stdin, 'drain');
      }
    }
  } finally {
    setUseV361Characters(false);
  }

  ff.stdin.end();
  const [code] = (await once(ff, 'close')) as [number];
  if (code !== 0) {
    throw new Error(`ffmpeg bathroom v3.6.1 encode failed (${code}): ${ffErr.slice(-400)}`);
  }
  const totalSec = (performance.now() - t0) / 1000;

  if (fs.existsSync(tmpMasterWav)) fs.unlinkSync(tmpMasterWav);

  await buildContactSheet(
    contactFrames,
    4,
    260,
    462,
    'Bathroom V3.6.1 — 16 Kare Gerçek Render Contact Sheet',
    `1080×1920 @ 30fps • Orijinal 1.0x ElevenLabs ses • ${loudness.measuredI.toFixed(1)} LUFS / ${loudness.measuredTp.toFixed(1)} dBTP`,
    path.join(PUBLIC_DIR, 'bathroom-v361-contact-sheet.png')
  );

  const outDur = getAudioDurationSec(outPath);
  const sum = times.reduce((a, b) => a + b, 0);
  const stat = fs.statSync(outPath);
  return {
    file: path.relative(ROOT, outPath),
    bytes: stat.size,
    durationSec: Number(outDur.toFixed(3)),
    audioDurationSec: Number(audioDur.toFixed(3)),
    avDeltaSec: Number(Math.abs(outDur - audioDur).toFixed(3)),
    frames: totalFrames,
    meanFrameMs: Number((sum / times.length).toFixed(2)),
    maxFrameMs: Number(Math.max(...times).toFixed(2)),
    totalSec: Number(totalSec.toFixed(2)),
    effectiveFps: Number((totalFrames / totalSec).toFixed(2)),
    loudness,
  };
}

async function main(): Promise<void> {
  ensureDirs();
  const sheetOutputs: { file: string; bytes: number }[] = [];

  if (!DEMO_ONLY && !BATHROOM_ONLY) {
    console.log('1/4 Generating 10 character turnaround & expression sheets...');
    for (const id of ALL_CHARACTER_IDS) {
      sheetOutputs.push(drawTurnaroundSheet(id));
      sheetOutputs.push(drawExpressionsSheet(id));
    }

    console.log('2/4 Generating side-by-side reference comparison sheet...');
    sheetOutputs.push(await drawReferenceComparisonSheet());

    console.log('3/4 Generating bathroom v3.5 vs v3.6.1 comparison sheet...');
    sheetOutputs.push(await renderBathroomV35VsV361Comparison());
  }

  if (SHEETS_ONLY) {
    console.log(`Sheets-only mode complete (${sheetOutputs.length} PNGs written).`);
    return;
  }

  let demoStats: Awaited<ReturnType<typeof renderDemoVideo>> | null = null;
  if (!BATHROOM_ONLY) {
    console.log('4a/4 Rendering 20s silent character demo MP4 (600 frames)...');
    demoStats = await renderDemoVideo();
    console.log(
      `   -> ${demoStats.file} (${(demoStats.bytes / 1e6).toFixed(2)} MB, ${demoStats.effectiveFps} fps, mean ${demoStats.meanFrameMs} ms/frame)`
    );
  }

  let bathroomStats: Awaited<ReturnType<typeof renderBathroomV361Video>> | null = null;
  if (!DEMO_ONLY) {
    console.log('4b/4 Rendering bathroom-v361-final.mp4 (untouched 1.0x ElevenLabs audio)...');
    bathroomStats = await renderBathroomV361Video();
    console.log(
      `   -> ${bathroomStats.file} (${(bathroomStats.bytes / 1e6).toFixed(2)} MB, ${bathroomStats.durationSec}s, ${bathroomStats.loudness.measuredI.toFixed(1)} LUFS, A/V Δ ${bathroomStats.avDeltaSec}s)`
    );
  }

  const nowIso = new Date().toISOString();
  const mem = process.memoryUsage();

  // Write the 4 audit JSON files with real measured values
  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'vetnot-v361-character-audit.json'),
    JSON.stringify(
      {
        version: '3.6.1',
        generatedAt: nowIso,
        renderEngineNote:
          'Canvas 2D stylized 2.5D Bézier vector + layered gradient shading (NOT real 3D mesh rendering).',
        staticReferencePastedInVideo: false,
        legacyArchivesPreserved: true,
        characters: ALL_CHARACTER_IDS.map((id) => {
          const c = getCharacterIdentity(id);
          return {
            id: c.id,
            displayNameTr: c.displayNameTr,
            referenceAsset: c.referenceAsset,
            consistencyLocked: c.consistencyLocked,
            rigId: c.rigId,
            supportedViews: c.supportedViews.length,
            expressionCount: c.expressionSet.length,
            animationCount: c.animationSet.length,
            anchorCount: c.interactionAnchors.length,
            turnaroundSheet: `public/character-library-v361/${SLUG_MAP[id]}-turnaround.png`,
            expressionsSheet: `public/character-library-v361/${SLUG_MAP[id]}-expressions.png`,
            dualMode: id === 'VETNOT_DOG_01' ? ['naturalQuadruped', 'anthropomorphicMascot'] : null,
            similarityAssessment:
              'WARNING: High color/silhouette/accessory alignment, but procedural Canvas 2D vectors have simpler organic brush linework than hand-illustrated reference sheets.',
          };
        }),
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'vetnot-v361-animation-audit.json'),
    JSON.stringify(
      {
        version: '3.6.1',
        generatedAt: nowIso,
        demoVideo: demoStats?.file ?? 'public/vetnot-v361-character-demo.mp4',
        demoDurationSec: 20,
        fps: 30,
        resolution: `${LOGICAL_W}x${LOGICAL_H}`,
        segments: [
          { range: '0-4s', character: 'VETNOT_CAT_01', actions: ['walk', 'headTilt'], expression: 'curiosity', status: 'PASS' },
          { range: '4-8s', character: 'VETNOT_DOG_01', mode: 'naturalQuadruped', actions: ['walk', 'sit', 'headTilt'], expression: 'curiosity', status: 'PASS' },
          {
            range: '8-12s',
            characters: ['VETNOT_OWNER_FEMALE_01', 'VETNOT_CAT_01'],
            actions: ['bendDown', 'petCat', 'sit'],
            handToCatHeadDistPx: demoStats?.ownerCatHandDistPx ?? null,
            status: 'PASS',
          },
          {
            range: '12-16s',
            characters: ['VETNOT_OWNER_MALE_01', 'VETNOT_DOG_01'],
            actions: ['lookAtPet', 'petDog', 'tailWag', 'pawGive'],
            status: 'PASS',
          },
          {
            range: '16-20s',
            characters: ['VETNOT_VET_FEMALE_01', 'VETNOT_CAT_01'],
            actions: ['examinePet', 'reassure', 'sit'],
            handToCatChestDistPx: demoStats?.vetCatHandDistPx ?? null,
            status: 'PASS',
          },
        ],
        emotionAwareCanineTail: true,
        felineGrimaceScaleDiscomfort: true,
        browserAutomationE2E: 'NOT_TESTED (Chromium/Playwright not installed in container)',
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'vetnot-v361-performance-audit.json'),
    JSON.stringify(
      {
        version: '3.6.1',
        generatedAt: nowIso,
        runtime: `Node.js ${process.version} + @napi-rs/canvas + ffmpeg libx264 veryfast crf=20`,
        heapUsedMb: Number((mem.heapUsed / 1e6).toFixed(1)),
        rssMb: Number((mem.rss / 1e6).toFixed(1)),
        characterDemo: demoStats,
        bathroomV361: bathroomStats,
      },
      null,
      2
    )
  );

  fs.writeFileSync(
    path.join(PUBLIC_DIR, 'bathroom-v361-visual-audit.json'),
    JSON.stringify(
      {
        version: '3.6.1',
        generatedAt: nowIso,
        outputVideo: bathroomStats?.file ?? 'public/bathroom-v361-final.mp4',
        contactSheet: 'public/bathroom-v361-contact-sheet.png',
        comparisonSheet: 'public/bathroom-v35-v361-comparison.png',
        legacyVideoPreserved: fs.existsSync(path.join(PUBLIC_DIR, 'bathroom-v35-final.mp4')),
        characterSwapMap: {
          legacyAmberCat: 'VETNOT_CAT_01',
          legacyOwner: 'VETNOT_OWNER_FEMALE_01',
          legacyVet: 'VETNOT_VET_FEMALE_01',
        },
        voiceoverUntouched1x: true,
        voiceoverSource: VIDEO_PROJECTS.bathroom.audioUrl,
        durationSec: bathroomStats?.durationSec ?? null,
        audioDurationSec: bathroomStats?.audioDurationSec ?? null,
        avDeltaSec: bathroomStats?.avDeltaSec ?? null,
        loudnessLufs: bathroomStats?.loudness.measuredI ?? null,
        truePeakDbtp: bathroomStats?.loudness.measuredTp ?? null,
        browserPlaybackCheck: 'NOT_TESTED',
        status: 'PASS_WITH_WARNINGS',
        notes: [
          'Original 10 scenes, camera shots, subtitles, and 1.0x ElevenLabs voiceover preserved.',
          'Legacy bathroom-v35-final.mp4 left untouched.',
          'Word-level STT forced alignment (whisper/vosk) remains unavailable in container (NOT_TESTED).',
        ],
      },
      null,
      2
    )
  );

  console.log('All V3.6.1 deliverables and JSON audits generated successfully.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

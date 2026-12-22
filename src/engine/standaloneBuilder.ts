import { FONT_STACKS } from './fontCatalog';
import type { SoundMixSettings } from './sfxAndMusic';
import { DEFAULT_TEXT_STYLE, type PhraseCue, type TextStyleSettings } from './types';

export interface StandaloneBuildParams {
  title: string;
  duration: number;
  cues: PhraseCue[];
  audioDataUrl: string; // base64 data:audio/... URL so file:// works completely offline
  mix: SoundMixSettings;
  showSubtitles: boolean;
  textStyle?: TextStyleSettings;
}

export function arrayBufferToBase64DataUrl(buffer: ArrayBuffer, mimeType = 'audio/mpeg'): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return `data:${mimeType};base64,${btoa(parts.join(''))}`;
}

function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/<\//g, '<\\/');
}

export function buildStandaloneHtml(params: StandaloneBuildParams): string {
  const configJson = escapeJsonForScript({
    title: params.title,
    duration: params.duration,
    cues: params.cues,
    audioDataUrl: params.audioDataUrl,
    mix: params.mix,
    showSubtitles: params.showSubtitles,
    textStyle: params.textStyle ?? DEFAULT_TEXT_STYLE,
  });

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Vet Not — ${params.title.replace(/</g, '&lt;')}</title>
<style>
  :root {
    --bg: #0f172a;
    --panel: #17243a;
    --border: #2b3b57;
    --text: #f8fafc;
    --muted: #94a3b8;
    --cream: #fff8e6;
    --ink: #0b2f3a;
    --sky: #93c5fd;
    --green: #0f766e;
    --mint: #a7f3d0;
    --red: #ef4444;
    --gold: #fbbf24;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.45;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 24px;
    border-bottom: 1px solid var(--border);
    background: #111c30;
  }
  .brand { font-weight: 800; font-size: 18px; letter-spacing: -0.01em; }
  .meta-line { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
  button, label.btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--text);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  button:hover, label.btn:hover { background: #1f304d; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  button.primary { background: var(--green); color: #ffffff; border-color: var(--green); }
  button.primary:hover { filter: brightness(1.06); }
  button.danger { background: var(--red); color: #fff; border-color: var(--red); }
  .layout {
    max-width: 1320px;
    margin: 0 auto;
    padding: 20px;
    display: grid;
    grid-template-columns: 390px 1fr;
    gap: 24px;
    align-items: start;
  }
  @media (max-width: 960px) {
    .layout { grid-template-columns: 1fr; }
  }
  .stage-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 16px;
  }
  .canvas-wrap {
    width: 100%;
    aspect-ratio: 9 / 16;
    background: #0b1220;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid var(--border);
  }
  canvas { width: 100%; height: 100%; display: block; }
  .transport {
    margin-top: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .transport-row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .time-readout {
    margin-left: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--cream);
  }
  input[type="range"] { width: 100%; accent-color: var(--sky); cursor: pointer; }
  .panel-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 18px;
    margin-bottom: 16px;
  }
  .panel-title {
    margin: 0 0 12px 0;
    font-size: 15px;
    font-weight: 700;
  }
  .status-box {
    padding: 10px 14px;
    border-radius: 8px;
    background: #101a2c;
    border: 1px solid var(--border);
    font-size: 13px;
    margin-bottom: 14px;
  }
  .status-box.error { border-color: var(--red); color: #fecaca; }
  .mix-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
  }
  .mix-item {
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: 10px;
    background: #121e33;
    font-size: 12px;
  }
  .mix-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    font-weight: 600;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12.5px;
  }
  th, td {
    text-align: left;
    padding: 8px 6px;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
  }
  th { color: var(--muted); font-weight: 600; }
  tr.active-row { background: rgba(127, 200, 248, 0.12); }
  input.t-input {
    width: 68px;
    padding: 4px 6px;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: #0f172a;
    color: var(--text);
    font-variant-numeric: tabular-nums;
    font-size: 12px;
  }
  .note-footer {
    font-size: 12px;
    color: var(--muted);
    margin-top: 8px;
  }
</style>
</head>
<body>
<header>
  <div>
    <div class="brand">Vet Not · Tek Dosya Video Stüdyosu</div>
    <div class="meta-line" id="headerMeta">9:16 Dikey Shorts (1080×1920 · 30 fps)</div>
  </div>
  <div class="actions">
    <label class="btn">
      Ses Yükle / Değiştir
      <input type="file" id="audioInput" accept=".mp3,.wav,.m4a,audio/*" hidden />
    </label>
    <button id="btnDraftMp4">720p Taslak MP4</button>
    <button id="btnFullMp4" class="primary">MP4 indir</button>
    <button id="btnDownloadHtml">HTML indir</button>
  </div>
</header>

<main class="layout">
  <section class="stage-card">
    <div class="canvas-wrap">
      <canvas id="previewCanvas" width="1080" height="1920"></canvas>
    </div>
    <div class="transport">
      <input type="range" id="scrubber" min="0" max="50.76" step="0.01" value="0" />
      <div class="transport-row">
        <button id="btnPlay" class="primary">Oynat</button>
        <button id="btnRestart">Başa Dön</button>
        <button id="btnMute">Sessiz</button>
        <span class="time-readout" id="timeReadout">00.00 / 00.00 sn</span>
      </div>
    </div>
  </section>

  <section>
    <div id="statusBox" class="status-box">Ses ve sahne motoru hazırlanıyor...</div>

    <div class="panel-card">
      <h2 class="panel-title">Ses Tasarımı ve Görüntü Seçenekleri</h2>
      <div class="mix-grid">
        <div class="mix-item">
          <div class="mix-head">
            <span>Anlatım Sesi</span>
            <span id="lblNarVol">100%</span>
          </div>
          <input type="range" id="rngNarVol" min="0" max="1" step="0.05" value="1" />
        </div>
        <div class="mix-item">
          <div class="mix-head">
            <label><input type="checkbox" id="chkMusic" checked /> Fon Müziği</label>
            <span id="lblMusVol">75%</span>
          </div>
          <input type="range" id="rngMusVol" min="0" max="1" step="0.05" value="0.75" />
        </div>
        <div class="mix-item">
          <div class="mix-head">
            <label><input type="checkbox" id="chkSfx" checked /> Ses Efektleri</label>
            <span id="lblSfxVol">85%</span>
          </div>
          <input type="range" id="rngSfxVol" min="0" max="1" step="0.05" value="0.85" />
        </div>
        <div class="mix-item">
          <div class="mix-head">
            <label><input type="checkbox" id="chkSubs" /> Altyazı Göster</label>
          </div>
          <div class="mix-head" style="margin-bottom:0;margin-top:8px;">
            <label><input type="checkbox" id="chkGuides" /> Shorts Güvenli Alan</label>
          </div>
        </div>
      </div>
      <div id="exportProgressRow" style="display:none; margin-top:12px;">
        <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
          <span id="exportLabel">Hazırlanıyor...</span>
          <button id="btnCancelExport" class="danger" style="padding:3px 10px; font-size:11px;">İptal</button>
        </div>
        <progress id="exportBar" value="0" max="100" style="width:100%; height:10px;"></progress>
      </div>
    </div>

    <div class="panel-card">
      <h2 class="panel-title">İfade Zamanlama Tablosu (Düzenlenebilir)</h2>
      <div style="overflow-x:auto;">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Başlangıç</th>
              <th>Bitiş</th>
              <th>İfade & Anahtar</th>
              <th>Durum</th>
            </tr>
          </thead>
          <tbody id="cueBody"></tbody>
        </table>
      </div>
      <p class="note-footer">
        Bilgilendirme: Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize başvurun.
      </p>
    </div>
  </section>
</main>

<script>
(() => {
  const INITIAL = ${configJson};
  const LOGICAL_W = 1080;
  const LOGICAL_H = 1920;
  const FONT_STACKS = ${JSON.stringify(FONT_STACKS)};
  const TEXT_STYLE = Object.assign({
    fontPreset: 'rounded',
    fontWeight: 900,
    labelStyle: 'card',
    textCase: 'natural',
    textScale: 1.0,
    subtitleAnim: 'karaoke',
    subtitleAppearance: 'outlined',
    subtitleOutlineWidth: 15,
    subtitleFontPreset: 'poppins',
    subtitleTextCase: 'lower',
    subtitleFontSize: 58,
    subtitlePosition: 'bottom',
    subtitleWordsPerBlock: 3,
    subtitleAccentColor: '#FBBF24'
  }, INITIAL.textStyle || {});
  const FONT = FONT_STACKS[TEXT_STYLE.fontPreset] || FONT_STACKS.rounded;
  const SUB_FONT = (TEXT_STYLE.subtitleFontPreset && TEXT_STYLE.subtitleFontPreset !== 'inherit' && FONT_STACKS[TEXT_STYLE.subtitleFontPreset]) || FONT;
  const SUB_W = Math.max(400, Math.min(900, Math.round((Number(TEXT_STYLE.fontWeight) || 900) / 100) * 100));
  function fontW(baseW) {
    return Math.max(400, Math.min(900, Math.round((baseW + (SUB_W - 900)) / 100) * 100));
  }
  const LOWER_TR = new Set(['ve', 'veya', 'ile', 'mı?', 'mi?', 'mu?', 'mü?', 'mı', 'mi', 'mu', 'mü', 'için', 'ya', 'da', 'de']);
  function applyCase(txt, mode) {
    const s = String(txt || '');
    if (!mode || mode === 'natural') return s;
    if (mode === 'upper') return s.toLocaleUpperCase('tr-TR');
    if (mode === 'lower') return s.toLocaleLowerCase('tr-TR');
    return s.toLocaleLowerCase('tr-TR').split(/(\\s+|·|\\/|–|-)/).map((part, idx) => {
      if (!part || /^(\\s+|·|\\/|–|-)$/.test(part)) return part;
      if (idx > 0 && LOWER_TR.has(part)) return part;
      const ch = Array.from(part); ch[0] = ch[0].toLocaleUpperCase('tr-TR'); return ch.join('');
    }).join('');
  }
  function fmtLabel(txt) {
    return applyCase(txt, TEXT_STYLE.textCase);
  }
  function isLightHex(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length !== 6) return true;
    const r = parseInt(clean.slice(0, 2), 16), g = parseInt(clean.slice(2, 4), 16), b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 155;
  }
  const PAL = {
    ink: '#0B2F3A', navy: '#0B2F3A', teal: '#0F766E', tealBright: '#159A8C',
    mint: '#A7F3D0', rugTeal: '#67B7B0', cream: '#FFF8E6', creamWarm: '#F6DEC0',
    woodLine: '#E8C8A0', gold: '#FBBF24', red: '#EF4444', sky: '#93C5FD',
    skyLight: '#CBE6FE', slate: '#64748B', green: '#22C55E',
    leafLight: '#52B788', leafDark: '#2D8A61', amberCat: '#F59E0B', amberDeep: '#B45309',
    lime: '#A7F3D0', white: '#FFFFFF', skin: '#FCD5B5', hair: '#2D221D',
    bladderFill: '#FDBA9B', bladderRim: '#9A3412'
  };

  let state = {
    duration: INITIAL.duration,
    cues: JSON.parse(JSON.stringify(INITIAL.cues)),
    audioDataUrl: INITIAL.audioDataUrl,
    mix: Object.assign({}, INITIAL.mix),
    showSubtitles: !!INITIAL.showSubtitles,
    showSafeGuides: false,
    playing: false,
    currentTime: 0,
    audioCtx: null,
    audioBuffer: null,
    activeNodes: [],
    playStartCtxTime: 0,
    playStartOffset: 0,
    rafId: 0,
    exportAbort: null
  };

  const canvas = document.getElementById('previewCanvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const scrubber = document.getElementById('scrubber');
  const timeReadout = document.getElementById('timeReadout');
  const statusBox = document.getElementById('statusBox');
  const headerMeta = document.getElementById('headerMeta');
  const btnPlay = document.getElementById('btnPlay');
  const btnMute = document.getElementById('btnMute');
  const cueBody = document.getElementById('cueBody');

  function setStatus(msg, isError) {
    statusBox.textContent = msg;
    statusBox.className = isError ? 'status-box error' : 'status-box';
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, mn = 0, mx = 1) { return Math.max(mn, Math.min(mx, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { const x = clamp(t); return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(t) { const x = clamp(t); return x < 0.5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2; }

  let paperTile = null;
  function getPaperTile() {
    if (paperTile) return paperTile;
    const t = document.createElement('canvas');
    t.width = 256; t.height = 256;
    const tc = t.getContext('2d');
    tc.fillStyle = PAL.cream;
    tc.fillRect(0, 0, 256, 256);
    const rand = mulberry32(20261204);
    for (let i = 0; i < 650; i++) {
      tc.fillStyle = rand() > 0.5 ? 'rgba(24,22,27,0.035)' : 'rgba(242,193,78,0.06)';
      tc.beginPath();
      tc.arc(rand()*256, rand()*256, 0.6 + rand()*1.4, 0, Math.PI*2);
      tc.fill();
    }
    paperTile = t;
    return t;
  }

  function fillPaper(c, tint) {
    const pat = c.createPattern(getPaperTile(), 'repeat');
    c.fillStyle = pat || PAL.cream;
    c.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    if (tint) { c.fillStyle = tint; c.fillRect(0, 0, LOGICAL_W, LOGICAL_H); }
  }

  function rrPath(c, x, y, w, h, r) {
    const rr = Math.min(r, w/2, h/2);
    c.beginPath();
    c.moveTo(x+rr, y); c.lineTo(x+w-rr, y); c.quadraticCurveTo(x+w, y, x+w, y+rr);
    c.lineTo(x+w, y+h-rr); c.quadraticCurveTo(x+w, y+h, x+w-rr, y+h);
    c.lineTo(x+rr, y+h); c.quadraticCurveTo(x, y+h, x, y+h-rr);
    c.lineTo(x, y+rr); c.quadraticCurveTo(x, y, x+rr, y);
    c.closePath();
  }

  function inkCard(c, x, y, w, h, r, fill, sw = 5, sh = 8) {
    if (sh > 0) {
      c.fillStyle = PAL.ink;
      rrPath(c, x+sh, y+sh, w, h, r);
      c.fill();
    }
    c.fillStyle = fill;
    rrPath(c, x, y, w, h, r);
    c.fill();
    c.lineWidth = sw;
    c.strokeStyle = PAL.ink;
    c.stroke();
  }

  function wrapLines(c, text, maxW) {
    const words = String(text).trim().split(/\\s+/);
    const lines = []; let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > maxW && line) { lines.push(line); line = w; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function drawWrapped(c, text, cx, y, maxW, lh, color, font) {
    c.save();
    c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'top';
    const lines = wrapLines(c, text, maxW);
    for (let i = 0; i < lines.length; i++) c.fillText(lines[i], cx, y + i * lh);
    c.restore();
  }

  function drawBadge(c, rawText, cx, cy, maxW, opts) {
    const o = opts || {};
    const text = fmtLabel(rawText);
    const tail = o.tail || '';
    const full = tail ? text + ' ' + tail : text;
    const padX = o.padX || 22, padY = o.padY || 12, rad = o.rad || 14;
    let sz = Math.round((o.size || 24) * (TEXT_STYLE.textScale || 1));
    c.save();
    c.font = fontW(800) + ' ' + sz + 'px ' + FONT;
    let tw = c.measureText(full).width;
    if (tw > maxW - padX*2) { sz = Math.max(15, Math.floor(sz * ((maxW - padX*2) / tw))); c.font = fontW(800) + ' ' + sz + 'px ' + FONT; tw = c.measureText(full).width; }
    const bw = tw + padX*2, bh = sz + padY*2, x = cx - bw/2, y = cy - bh/2;
    if (TEXT_STYLE.labelStyle === 'card') {
      const sh = o.shadow != null ? o.shadow : 5;
      if (sh > 0) { c.fillStyle = PAL.ink; rrPath(c, x+sh, y+sh, bw, bh, rad); c.fill(); }
      c.fillStyle = o.bg || PAL.white; rrPath(c, x, y, bw, bh, rad); c.fill();
      c.lineWidth = 3.5; c.strokeStyle = o.border || PAL.ink; c.stroke();
    } else if (TEXT_STYLE.labelStyle === 'soft') {
      c.fillStyle = o.bg || 'rgba(255,246,220,0.96)'; rrPath(c, x, y, bw, bh, rad); c.fill();
      c.lineWidth = 2; c.strokeStyle = 'rgba(24,22,27,0.28)'; c.stroke();
    } else {
      c.lineJoin = 'round'; c.lineWidth = Math.max(7, sz*0.34); c.strokeStyle = PAL.cream;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(full, cx, cy+1);
    }
    c.textBaseline = 'middle';
    if (tail) {
      const pre = text + ' ', pw = c.measureText(pre).width, tlw = c.measureText(tail).width;
      const sx = cx - (pw + tlw)/2;
      c.textAlign = 'left'; c.fillStyle = o.fg || PAL.navy; c.fillText(pre, sx, cy+1);
      c.fillStyle = o.tailColor || PAL.red; c.fillText(tail, sx + pw, cy+1);
    } else {
      c.textAlign = 'center'; c.fillStyle = o.fg || PAL.navy; c.fillText(text, cx, cy+1);
    }
    c.restore();
  }

  function drawPaw(c, cx, cy, sc, color, alpha) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    c.globalAlpha = alpha != null ? alpha : 1;
    c.fillStyle = color;
    c.beginPath(); c.ellipse(0, 7, 13, 10, 0, 0, Math.PI*2); c.fill();
    const toes = [[-13,-5,-0.32],[-4.8,-12,-0.1],[4.8,-12,0.1],[13,-5,0.32]];
    for (const [tx,ty,rot] of toes) {
      c.save(); c.translate(tx, ty); c.rotate(rot);
      c.beginPath(); c.ellipse(0, 0, 4.4, 6, 0, 0, Math.PI*2); c.fill();
      c.restore();
    }
    c.restore();
  }

  function drawRays(c, x, y, color, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    c.strokeStyle = color; c.lineWidth = 7; c.lineCap = 'round';
    const rays = [[-0.55,14,34],[0,16,40],[0.55,14,32]];
    for (const [a, r1, r2] of rays) {
      c.beginPath(); c.moveTo(Math.cos(a)*r1, Math.sin(a)*r1); c.lineTo(Math.cos(a)*r2, Math.sin(a)*r2); c.stroke();
    }
    c.restore();
  }

  function drawWarnTri(c, cx, cy, sz) {
    c.save(); c.translate(cx, cy);
    const h = sz * 0.88;
    c.beginPath();
    c.moveTo(0, -h*0.58); c.lineTo(sz*0.54, h*0.42); c.lineTo(-sz*0.54, h*0.42); c.closePath();
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = PAL.white; c.stroke();
    c.fillStyle = PAL.red; c.fill();
    c.lineWidth = 5; c.strokeStyle = PAL.red; c.stroke();
    c.fillStyle = PAL.white;
    rrPath(c, -4.5, -h*0.24, 9, h*0.36, 4.5); c.fill();
    c.beginPath(); c.arc(0, h*0.24, 5.5, 0, Math.PI*2); c.fill();
    c.restore();
  }

  function drawCheckCirc(c, cx, cy, r) {
    c.save(); c.translate(cx, cy);
    c.fillStyle = PAL.green;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI*2); c.fill();
    c.lineWidth = 6; c.strokeStyle = PAL.white; c.stroke();
    c.strokeStyle = PAL.white; c.lineWidth = 9; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-r*0.36, 0); c.lineTo(-r*0.08, r*0.3); c.lineTo(r*0.4, -r*0.26); c.stroke();
    c.restore();
  }

  const CALLOUTS = {
    S1_LITTER_STRAIN: { l1: 'Kum kabında ıkınma, idrar çıkmaması', hi: 'ciddi bir sağlık sorunu olabilir!', v: 'warning' },
    S2_CONSTIPATION_MYTH: { l1: 'Yalnızca kabızlık sanıp beklemek', hi: 'hayati tıkanıklığı gizleyebilir!', v: 'warning' },
    S3_EMERGENCY_CLINIC: { l1: 'İdrar yapamama acil bir durumdur,', hi: 'gecikmeden veteriner kliniğine gidin!', v: 'warning' },
    S4_URETHRA_BLOCKAGE: { l1: 'Erkek kedilerde dar idrar kanalı', hi: 'tıkaç veya kristalle kapanabilir.', v: 'info' },
    S5_BLADDER_DISTENSION: { l1: 'İdrar dışarı atılamadığında', hi: 'mesane hızla dolar ve gerginleşir!', v: 'warning' },
    S6_TIMELINE_TOXINS: { l1: 'Biriken atıklar ve elektrolit bozukluğu', hi: '24–48 saatte hayati risk oluşturur!', v: 'warning' },
    S7_SIGNS_LITTER_VOCAL: { l1: 'Kumda ıslak topak olmaması ve', hi: 'ıkınırken acılı ses uyarı işaretidir!', v: 'warning' },
    S8_SIGNS_LICK_HIDE: { l1: 'Genital bölgeyi yoğun yalama ve', hi: 'saklanma davranışı dikkate alınmalı.', v: 'info' },
    S9_NO_MEDS_NO_PRESSURE: { l1: 'Evde ilaç kullanmayın ve', hi: 'karın bölgesine baskı uygulamayın!', v: 'warning' },
    S10_CARRIER_VET_END: { l1: 'Kedinizi strese sokmadan taşıyıp', hi: 'acil veteriner hekime ulaştırın.', v: 'safe' },
    T1_DOOR_PEEK: { l1: 'Kapıyı kapatır kapatmaz peşinizde mi?', hi: 'Bunun bilimsel nedenleri var!', v: 'info' },
    T2_THREE_INSTINCTS: { l1: 'Merak etmeyin, bu davranışın arkasında', hi: '3 doğal kedi içgüdüsü bulunur.', v: 'info' },
    T3_TERRITORY_HOME: { l1: 'Kediler yaşadıkları tüm evi', hi: 'kendi güvenli bölgeleri olarak görür.', v: 'info' },
    T4_CLOSED_DOOR: { l1: 'Kapalı bir kapı, kediniz için', hi: 'kontrol edemediği bir alan demektir!', v: 'info' },
    T5_SOCIAL_BOND: { l1: 'Yanınızda durarak hem sizi gözler', hi: 'hem de kendini güvende hisseder.', v: 'safe' },
    T6_BATHROOM_APPEAL: { l1: 'Serin fayanslar kediniz için', hi: 'rahatlatıcı bir dinlenme alanıdır.', v: 'info' },
    T6B_FAUCET_WATER: { l1: 'Akan su sesi ve bölünmemiş ilginiz', hi: 'banyoyu çok cazip kılar.', v: 'info' },
    T7_TRUST_SUMMARY: { l1: 'Tuvalete peşinizden gelmesi çoğu zaman', hi: 'güçlü güven ve merak işaretidir!', v: 'safe' },
    T8_WATCH_CHANGES: { l1: 'Aniden başlayan aşırı yapışkanlık,', hi: 'huzursuzluk veya sık miyavlama varsa:', v: 'warning' },
    T9_VET_CLOSING: { l1: 'Stres ya da sağlık sorunları için', hi: 'veteriner hekiminize danışın.', v: 'safe' }
  };

  function drawBottomBanner(c, spec, cy) {
    c.save();
    const hasIcon = spec.v === 'warning' || spec.v === 'safe';
    const bw = hasIcon ? 840 : 880, bh = 162;
    const bx = hasIcon ? 168 : (LOGICAL_W - bw)/2, by = (cy || 1525) - bh/2;
    c.fillStyle = 'rgba(255, 248, 230, 0.94)';
    rrPath(c, bx, by, bw, bh, 46); c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(11, 47, 58, 0.1)'; c.stroke();
    const textCx = bx + bw/2;
    let sz1 = Math.round(35 * (TEXT_STYLE.textScale || 1));
    c.font = fontW(800) + ' ' + sz1 + 'px ' + FONT;
    const w1 = c.measureText(spec.l1).width;
    if (w1 > bw - 68) { sz1 = Math.max(22, Math.floor(sz1 * ((bw - 68) / w1))); c.font = fontW(800) + ' ' + sz1 + 'px ' + FONT; }
    c.fillStyle = PAL.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(spec.l1, textCx, by + 50);

    let sz2 = Math.round(34 * (TEXT_STYLE.textScale || 1));
    c.font = fontW(800) + ' ' + sz2 + 'px ' + FONT;
    const w2 = c.measureText(spec.hi).width;
    if (w2 > bw - 108) { sz2 = Math.max(21, Math.floor(sz2 * ((bw - 108) / w2))); c.font = fontW(800) + ' ' + sz2 + 'px ' + FONT; }
    const tw2 = c.measureText(spec.hi).width;
    const pw = Math.min(bw - 44, tw2 + 52), ph = sz2 + 24;
    c.fillStyle = spec.v === 'safe' ? PAL.mint : PAL.gold;
    rrPath(c, textCx - pw/2, by + 112 - ph/2, pw, ph, ph/2); c.fill();
    c.fillStyle = PAL.ink;
    c.fillText(spec.hi, textCx, by + 113);

    if (spec.v === 'warning') {
      c.save(); c.translate(bx - 42, (cy || 1525) + 4); c.rotate(-0.08);
      drawWarnTri(c, 0, 0, 118);
      c.restore();
    } else if (spec.v === 'safe') {
      drawCheckCirc(c, bx - 44, (cy || 1525) + 2, 48);
    }
    drawRays(c, bx + bw + 6, by + bh - 34, PAL.gold, 0.25);
    c.restore();
  }

  function topTag(c, label, bg, fg, pulse = 0) {
    const disp = fmtLabel(label).replace(/\\s*·\\s*/g, ' – ');
    c.save();
    let sz = Math.round(35 * (TEXT_STYLE.textScale || 1));
    c.font = fontW(900) + ' ' + sz + 'px ' + FONT;
    const tw = c.measureText(disp).width;
    if (tw > 800) { sz = Math.max(22, Math.floor(sz * (800 / tw))); c.font = fontW(900) + ' ' + sz + 'px ' + FONT; }
    const w = Math.min(890, c.measureText(disp).width + 82);
    const h = Math.max(82, sz + 44); const x = (LOGICAL_W - w)/2; const y = 148 - pulse*4;
    const isDark = bg === PAL.navy || bg === PAL.ink;
    c.fillStyle = bg;
    rrPath(c, x, y, w, h, 36); c.fill();
    c.lineWidth = isDark ? 0 : 4;
    if (!isDark) { c.strokeStyle = PAL.ink; c.stroke(); }
    c.textBaseline = 'middle';
    const dashIdx = disp.indexOf(' – ');
    if (isDark && dashIdx !== -1) {
      const left = disp.slice(0, dashIdx + 3);
      const right = disp.slice(dashIdx + 3);
      const lw = c.measureText(left).width;
      const rw = c.measureText(right).width;
      const sx = LOGICAL_W/2 - (lw + rw)/2;
      c.textAlign = 'left';
      c.fillStyle = PAL.white; c.fillText(left, sx, y + h/2 + 2);
      c.fillStyle = PAL.gold; c.fillText(right, sx + lw, y + h/2 + 2);
    } else {
      c.fillStyle = fg; c.textAlign = 'center';
      c.fillText(disp, LOGICAL_W/2, y + h/2 + 2);
    }
    drawRays(c, x + w + 2, y + 6, PAL.gold, -0.78);
    c.restore();
  }

  function drawHome(c, panX = 0, shadow = 0) {
    fillPaper(c);
    c.save(); c.translate(panX, 0);
    // Soft mint organic blob at top right
    c.fillStyle = 'rgba(167, 243, 208, 0.48)';
    c.beginPath();
    c.moveTo(760, -10); c.quadraticCurveTo(815, 78, 920, 62);
    c.quadraticCurveTo(1015, 50, 1095, 165); c.lineTo(1160, -10); c.closePath(); c.fill();
    // Subtle mint paw prints on wall
    drawPaw(c, 1005, 295, 1.05, PAL.teal, 0.25);
    drawPaw(c, 520, 445, 0.92, PAL.teal, 0.24);
    drawPaw(c, 425, 545, 0.92, PAL.teal, 0.24);
    // Warm wooden floor + plank lines
    c.fillStyle = PAL.creamWarm;
    c.fillRect(-300, 1140, LOGICAL_W + 600, 780);
    c.strokeStyle = PAL.woodLine; c.lineWidth = 3;
    for (let fy = 1225; fy < LOGICAL_H; fy += 88) {
      c.beginPath(); c.moveTo(-300, fy); c.lineTo(LOGICAL_W + 300, fy); c.stroke();
    }
    c.strokeStyle = 'rgba(11, 47, 58, 0.28)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-300, 1140); c.lineTo(LOGICAL_W+300, 1140); c.stroke();
    // Window with sky, cloud & green bushes
    c.save();
    rrPath(c, 64, 330, 268, 344, 16); c.clip();
    c.fillStyle = PAL.skyLight; c.fillRect(64, 330, 268, 344);
    c.fillStyle = PAL.white;
    c.beginPath(); c.ellipse(158, 420, 56, 22, 0, 0, Math.PI*2); c.ellipse(172, 404, 32, 24, 0, 0, Math.PI*2); c.fill();
    c.fillStyle = PAL.leafLight;
    c.beginPath(); c.arc(98, 665, 86, Math.PI, 0); c.arc(178, 675, 68, Math.PI, 0); c.arc(298, 650, 96, Math.PI, 0); c.fill();
    c.restore();
    c.strokeStyle = PAL.ink; c.lineWidth = 5;
    rrPath(c, 64, 330, 268, 344, 16); c.stroke();
    c.beginPath(); c.moveTo(198, 330); c.lineTo(198, 674); c.moveTo(64, 502); c.lineTo(332, 502); c.stroke();
    // Framed bladder illustration on right wall
    c.fillStyle = PAL.white; rrPath(c, 718, 355, 236, 232, 20); c.fill();
    c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    c.strokeStyle = PAL.bladderRim; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(770, 404); c.quadraticCurveTo(775, 444, 804, 456); c.moveTo(902, 404); c.quadraticCurveTo(897, 444, 868, 456); c.stroke();
    c.fillStyle = PAL.bladderFill;
    c.beginPath(); c.moveTo(836, 434); c.bezierCurveTo(780, 434, 770, 496, 816, 526);
    c.quadraticCurveTo(828, 536, 826, 550); c.quadraticCurveTo(836, 558, 846, 550);
    c.quadraticCurveTo(844, 536, 856, 526); c.bezierCurveTo(902, 496, 892, 434, 836, 434); c.fill();
    c.lineWidth = 4.5; c.strokeStyle = PAL.bladderRim; c.stroke();
    c.strokeStyle = PAL.red; c.lineWidth = 5;
    c.beginPath(); c.moveTo(796, 530); c.lineTo(772, 540); c.moveTo(804, 542); c.lineTo(786, 558);
    c.moveTo(876, 530); c.lineTo(900, 540); c.moveTo(868, 542); c.lineTo(886, 558); c.stroke();
    // Potted leafy plant on left
    c.fillStyle = PAL.leafLight;
    const leaves = [[92,930,-0.45,38,18],[132,900,-0.08,42,18],[172,940,0.52,36,16],[84,995,-0.92,34,15],[162,1005,0.85,32,15]];
    for (const [lx,ly,rot,rx,ry] of leaves) {
      c.save(); c.translate(lx, ly); c.rotate(rot);
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI*2); c.fill();
      c.restore();
    }
    c.strokeStyle = PAL.leafDark; c.lineWidth = 5;
    c.beginPath(); c.moveTo(126, 1072); c.lineTo(130, 916); c.moveTo(126, 1072); c.lineTo(92, 955); c.moveTo(126, 1072); c.lineTo(164, 965); c.stroke();
    c.fillStyle = PAL.white;
    c.beginPath(); c.moveTo(74, 1068); c.lineTo(178, 1068); c.lineTo(164, 1142); c.lineTo(88, 1142); c.closePath();
    c.fill(); c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    // Frameless soft-teal oval rug (no dark outline colliding with labels)
    c.fillStyle = PAL.rugTeal;
    c.beginPath(); c.ellipse(540, 1288, 455, 104, 0, 0, Math.PI*2); c.fill();
    if (shadow > 0) {
      c.fillStyle = 'rgba(11,47,58,' + (0.2*shadow) + ')';
      c.fillRect(-300, 0, LOGICAL_W + 600, LOGICAL_H);
    }
    c.restore();
  }

  function drawClinic(c, panX = 0) {
    fillPaper(c, 'rgba(167,243,208,0.12)');
    c.save(); c.translate(panX, 0);
    c.fillStyle = 'rgba(167,243,208,0.42)';
    c.beginPath(); c.moveTo(780, -10); c.quadraticCurveTo(840, 80, 940, 62); c.quadraticCurveTo(1030, 48, 1095, 155); c.lineTo(1160, -10); c.closePath(); c.fill();
    c.fillStyle = '#E6F4F1';
    c.fillRect(-200, 1040, LOGICAL_W + 400, 880);
    c.strokeStyle = PAL.ink; c.lineWidth = 5;
    c.beginPath(); c.moveTo(-200, 1040); c.lineTo(LOGICAL_W+200, 1040); c.stroke();
    inkCard(c, 110, 350, 240, 300, 14, PAL.white, 4, 5);
    c.fillStyle = PAL.teal; c.fillRect(132, 372, 196, 48);
    c.fillStyle = PAL.white; c.font = '700 20px ' + FONT; c.textAlign = 'center';
    c.fillText('VETERİNER KLİNİĞİ', 230, 403);
    c.fillStyle = PAL.tealBright;
    c.fillRect(214, 470, 32, 96); c.fillRect(182, 502, 96, 32);
    inkCard(c, 430, 1080, 520, 46, 10, PAL.white, 5, 0);
    c.fillStyle = PAL.navy;
    c.fillRect(500, 1126, 40, 240); c.fillRect(840, 1126, 40, 240);
    c.strokeStyle = PAL.ink; c.lineWidth = 4;
    c.strokeRect(500, 1126, 40, 240); c.strokeRect(840, 1126, 40, 240);
    c.restore();
  }

  function drawLitter(c, cx, cy, sc = 1, disturb = 0) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    // Teal tray body
    c.fillStyle = PAL.tealBright;
    c.beginPath();
    c.moveTo(-194, -40); c.lineTo(194, -40);
    c.quadraticCurveTo(188, 68, 148, 78); c.lineTo(-148, 78);
    c.quadraticCurveTo(-188, 68, -194, -40); c.closePath();
    c.fill(); c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    // Sky-blue outer rim
    c.fillStyle = PAL.sky;
    c.beginPath(); c.ellipse(0, -45, 206, 48, 0, 0, Math.PI*2); c.fill();
    c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    // Warm cream litter sand
    c.fillStyle = '#F3E5C8';
    c.beginPath(); c.ellipse(0, -47, 178, 34, 0, 0, Math.PI*2); c.fill();
    c.lineWidth = 3.5; c.strokeStyle = PAL.ink; c.stroke();
    if (disturb > 0.02) {
      c.fillStyle = '#D4BE8D';
      for (let i = 0; i < 8; i++) {
        const ph = (disturb*2 + i*0.21) % 1;
        c.beginPath(); c.arc(-95 - ph*65 + (i%3)*14, -55 - Math.sin(ph*Math.PI)*52, 4, 0, Math.PI*2); c.fill();
      }
    }
    // Compact badge centered cleanly on front tray face
    drawBadge(c, 'Islak Topak:', 0, 26, 260, { size: 20, padX: 16, padY: 7, rad: 12, shadow: 0, bg: 'rgba(255,248,230,0.95)', fg: PAL.ink, tail: '0', tailColor: PAL.red });
    c.restore();
  }

  function drawScoopProp(c, x, y, ang, sift) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.strokeStyle = PAL.ink; c.lineWidth = 10; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0,0); c.lineTo(110,-70); c.stroke();
    c.strokeStyle = PAL.green; c.lineWidth = 6; c.stroke();
    c.fillStyle = PAL.white; rrPath(c, -68, -22, 74, 48, 12); c.fill();
    c.lineWidth = 4; c.strokeStyle = PAL.ink; c.stroke();
    if (sift > 0.05) {
      c.fillStyle = '#D9C38C';
      for (let i = 0; i < 10; i++) {
        const p = (sift*1.8 + i*0.17) % 1;
        c.globalAlpha = 1 - p;
        c.beginPath(); c.arc(-56 + (i%4)*14, 26 + p*78, 3.5, 0, Math.PI*2); c.fill();
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }

  function drawCatHeadFn(c, hx, hy, sc, earDrop, squint, voc, wt) {
    c.save(); c.translate(hx, hy); c.scale(sc, sc);
    const ea = earDrop * 0.42;
    for (const dir of [-1, 1]) {
      c.save(); c.translate(dir*26, -26); c.rotate(dir*ea);
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.moveTo(-14,6); c.lineTo(dir*4,-36); c.lineTo(16,4); c.closePath(); c.fill();
      c.lineWidth = 4; c.strokeStyle = PAL.ink; c.stroke();
      c.restore();
    }
    c.fillStyle = PAL.amberCat;
    c.beginPath(); c.ellipse(0, 0, 44, 37, 0, 0, Math.PI*2); c.fill();
    c.lineWidth = 4.5; c.strokeStyle = PAL.ink; c.stroke();
    c.fillStyle = PAL.cream;
    c.beginPath(); c.ellipse(-9,13,12,9,0,0,Math.PI*2); c.ellipse(9,13,12,9,0,0,Math.PI*2); c.fill();
    for (const dir of [-1, 1]) {
      const ex = dir*16, ey = -4;
      if (squint > 0.65) {
        c.strokeStyle = PAL.ink; c.lineWidth = 4.2; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(ex - dir*7, ey - 6); c.lineTo(ex + dir*5, ey); c.lineTo(ex - dir*7, ey + 6);
        c.stroke();
      } else if (squint > 0.55) {
        c.strokeStyle = PAL.ink; c.lineWidth = 4;
        c.beginPath(); c.moveTo(ex-8,ey+2); c.quadraticCurveTo(ex,ey-3,ex+8,ey+2); c.stroke();
      } else {
        c.fillStyle = PAL.lime;
        c.beginPath(); c.ellipse(ex, ey, 7.5, 7.5*(1-squint*0.55), 0, 0, Math.PI*2); c.fill();
        c.lineWidth = 2.5; c.strokeStyle = PAL.ink; c.stroke();
        c.fillStyle = PAL.ink;
        c.beginPath(); c.ellipse(ex, ey, 2.3, 5.2, 0, 0, Math.PI*2); c.fill();
      }
    }
    c.fillStyle = '#E58B8B';
    c.beginPath(); c.moveTo(-6,5); c.lineTo(6,5); c.lineTo(0,12); c.closePath(); c.fill();
    if (voc) {
      c.fillStyle = '#B84A52';
      c.beginPath(); c.ellipse(0, 20, 7, 6 + Math.sin(wt*12)*1.5, 0, 0, Math.PI*2); c.fill(); c.stroke();
      c.strokeStyle = PAL.red; c.lineWidth = 3.5;
      for (let r = 0; r < 3; r++) {
        const pu = (wt*2.4 + r*0.33) % 1;
        c.globalAlpha = 1 - pu;
        c.beginPath(); c.arc(46, 10, 16 + pu*36, -0.55, 0.55); c.stroke();
      }
      c.globalAlpha = 1;
    }
    c.strokeStyle = PAL.ink; c.lineWidth = 2;
    for (const dir of [-1, 1]) {
      for (let wi = -1; wi <= 1; wi++) {
        c.beginPath(); c.moveTo(dir*20, 12+wi*4);
        c.quadraticCurveTo(dir*38, 10+wi*6, dir*56, 12+wi*8+(earDrop>0.5?2:8)); c.stroke();
      }
    }
    c.restore();
  }

  function drawCatBody(c, cx, cy, pose, time, sc = 1, flipX = false, voc = false) {
    c.save(); c.translate(cx, cy); c.scale(flipX ? -sc : sc, sc);
    const br = Math.sin(time*4.5);
    if (pose === 'straining') {
      const sp = 0.5 + 0.5*Math.sin(time*5.2);
      c.strokeStyle = PAL.ink; c.lineWidth = 17; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-62,-18); c.bezierCurveTo(-110,-24,-125,10+sp*8,-96,18); c.stroke();
      c.strokeStyle = PAL.amberCat; c.lineWidth = 10; c.stroke();
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.ellipse(-6,-26-sp*4,68,36+sp*2,-0.14,0,Math.PI*2); c.fill();
      c.lineWidth = 4.5; c.strokeStyle = PAL.ink; c.stroke();
      // Crouched hind leg + planted front white paws
      c.fillStyle = PAL.amberDeep; c.beginPath(); c.ellipse(-42, 4, 24, 15, -0.25, 0, Math.PI*2); c.fill(); c.stroke();
      c.fillStyle = PAL.white;
      rrPath(c, 22, -10, 18, 30, 8); c.fill(); c.stroke();
      rrPath(c, 42, -10, 18, 30, 8); c.fill(); c.stroke();
      // Red strain ticks above arched back
      c.strokeStyle = PAL.red; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-42, -72 - sp*4); c.lineTo(-58, -86 - sp*5);
      c.moveTo(-24, -78 - sp*4); c.lineTo(-32, -98 - sp*5);
      c.moveTo(-6, -80 - sp*4); c.lineTo(-6, -100 - sp*5);
      c.stroke();
      drawCatHeadFn(c, 56, -54 + sp*4, 0.92, 0.85, 0.78, voc, time);
    } else if (pose === 'grooming_genital') {
      const lb = Math.sin(time*9.5)*6;
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.ellipse(-6,-14,48,42,-0.2,0,Math.PI*2); c.fill();
      c.lineWidth = 4.5; c.strokeStyle = PAL.ink; c.stroke();
      c.save(); c.translate(-34,-18); c.rotate(-0.62);
      rrPath(c, -12, -74, 24, 78, 12); c.fill(); c.stroke();
      c.fillStyle = PAL.white; c.beginPath(); c.arc(0, -72, 11, 0, Math.PI*2); c.fill(); c.stroke();
      c.restore();
      c.fillStyle = PAL.white;
      rrPath(c, 10, 10, 24, 15, 7); c.fill(); c.stroke();
      rrPath(c, -22, 12, 24, 15, 7); c.fill(); c.stroke();
      drawCatHeadFn(c, -2, -46+lb, 0.88, 0.5, 0.72, false, time);
    } else if (pose === 'hiding') {
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.ellipse(0,-14,62,32,0,0,Math.PI*2); c.fill();
      c.lineWidth = 4.5; c.strokeStyle = PAL.ink; c.stroke();
      // Tucked hind & front white paws
      c.fillStyle = PAL.white;
      rrPath(c, -42, 2, 24, 14, 7); c.fill(); c.stroke();
      rrPath(c, 8, 2, 22, 14, 7); c.fill(); c.stroke();
      rrPath(c, 28, 2, 22, 14, 7); c.fill(); c.stroke();
      drawCatHeadFn(c, 42, -26+br, 0.88, 0.92, 0.72, false, time);
    } else {
      c.strokeStyle = PAL.ink; c.lineWidth = 15; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-36,-4); c.quadraticCurveTo(-76,-6,-70,-36); c.stroke();
      c.strokeStyle = PAL.amberCat; c.lineWidth = 9; c.stroke();
      // Hind haunch + grounded hind white paw
      c.fillStyle = PAL.amberDeep; c.beginPath(); c.ellipse(-26, -12, 24, 24, 0.15, 0, Math.PI*2); c.fill();
      c.lineWidth = 4.2; c.strokeStyle = PAL.ink; c.stroke();
      c.fillStyle = PAL.white; rrPath(c, -44, 2, 26, 16, 8); c.fill(); c.stroke();
      // Sitting body + chest
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.ellipse(-4,-34,40,46,0.08,0,Math.PI*2); c.fill();
      c.lineWidth = 4.5; c.strokeStyle = PAL.ink; c.stroke();
      c.fillStyle = PAL.cream; c.beginPath(); c.ellipse(10,-30,17,28,0.06,0,Math.PI*2); c.fill();
      // Two front vertical legs + grounded white paws
      c.fillStyle = PAL.amberCat;
      rrPath(c, -14, -26, 18, 36, 8); c.fill(); c.stroke();
      rrPath(c, 10, -26, 18, 36, 8); c.fill(); c.stroke();
      c.fillStyle = PAL.white;
      rrPath(c, -16, 2, 24, 16, 8); c.fill(); c.stroke();
      rrPath(c, 9, 2, 24, 16, 8); c.fill(); c.stroke();
      drawCatHeadFn(c, 14, -92+br*1.5, 0.92, pose==='sitting_uneasy'?0.45:0.15, pose==='sitting_uneasy'?0.35:0.05, voc, time);
    }
    c.restore();
  }

  function drawOwner(c, x, y, sc, mood, time, flipX) {
    c.save(); c.translate(x, y); c.scale(flipX ? -sc : sc, sc);
    const bob = Math.sin(time*3.5)*3;
    c.fillStyle = PAL.navy;
    c.fillRect(-34,-120,28,112); c.fillRect(6,-120,28,112);
    c.lineWidth = 4.5; c.strokeStyle = PAL.ink;
    c.strokeRect(-34,-120,28,112); c.strokeRect(6,-120,28,112);
    // White sneakers
    c.fillStyle = PAL.white;
    rrPath(c, -40, -14, 40, 18, 9); c.fill(); c.stroke();
    rrPath(c, 4, -14, 40, 18, 9); c.fill(); c.stroke();
    // Teal sweater + white paw chest emblem
    inkCard(c, -48, -250+bob, 96, 138, 28, PAL.tealBright, 5, 0);
    drawPaw(c, -16, -206+bob, 0.56, PAL.white, 0.95);
    c.fillStyle = PAL.skin;
    c.beginPath(); c.arc(0, -304+bob, 50, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = PAL.hair;
    c.beginPath(); c.arc(0, -314+bob, 52, Math.PI*0.98, Math.PI*2.05); c.fill();
    c.fillStyle = PAL.ink;
    c.beginPath(); c.arc(14,-302+bob,4.5,0,Math.PI*2); c.arc(34,-302+bob,4.5,0,Math.PI*2); c.fill();
    c.strokeStyle = PAL.ink; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(16,-280+bob); c.quadraticCurveTo(24,-286+bob,32,-280+bob); c.stroke();
    // Floating teal question bubble when curious (un-flipped so '?' reads right)
    if (mood === 'curious') {
      c.save(); c.translate(-78, -365 + Math.sin(time*3)*4);
      if (flipX) c.scale(-1, 1);
      c.fillStyle = PAL.teal;
      c.beginPath(); c.arc(0, 0, 29, 0, Math.PI*2); c.fill();
      c.lineWidth = 4; c.strokeStyle = PAL.white; c.stroke();
      c.fillStyle = PAL.white; c.font = '900 34px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('?', 0, 2);
      c.restore();
    }
    c.restore();
  }

  function drawVet(c, x, y, sc, time) {
    c.save(); c.translate(x, y); c.scale(sc, sc);
    const bob = Math.sin(time*2.8)*2.5;
    c.fillStyle = PAL.navy;
    c.fillRect(-32,-120,26,120); c.fillRect(6,-120,26,120);
    inkCard(c, -50, -252+bob, 100, 148, 22, PAL.white, 5, 0);
    c.fillStyle = '#F7D7B8';
    c.beginPath(); c.arc(0, -306+bob, 48, 0, Math.PI*2); c.fill(); c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    c.fillStyle = '#3B2F2F';
    c.beginPath(); c.arc(44,-334+bob,18,0,Math.PI*2); c.fill(); c.stroke();
    c.beginPath(); c.arc(0,-314+bob,50,Math.PI*0.9,Math.PI*2.08); c.fill();
    c.strokeStyle = PAL.sky; c.lineWidth = 7;
    c.beginPath(); c.moveTo(-22,-252+bob); c.quadraticCurveTo(-24,-192+bob,0,-182+bob); c.quadraticCurveTo(24,-192+bob,22,-252+bob); c.stroke();
    c.restore();
  }

  function drawCarrierProp(c, cx, cy, sc, doorOpen, showCat) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    inkCard(c, -165, -135, 330, 210, 28, PAL.sky, 5, 6);
    c.fillStyle = PAL.creamWarm;
    rrPath(c, -165, -35, 330, 110, 22); c.fill(); c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    c.fillStyle = '#1E293B';
    rrPath(c, -110, -95, 220, 145, 18); c.fill(); c.stroke();
    if (showCat) {
      c.fillStyle = PAL.amberCat;
      c.beginPath(); c.ellipse(-6, 8, 56, 30, 0, 0, Math.PI*2); c.fill(); c.stroke();
      drawCatHeadFn(c, 26, -22, 0.72, 0, 0.15, false, 0);
    }
    const ds = Math.max(0.12, 1 - doorOpen*0.88);
    c.save(); c.translate(-110, -95); c.scale(ds, 1);
    c.strokeStyle = PAL.white; c.lineWidth = 4;
    for (let gx = 32; gx < 200; gx += 34) { c.beginPath(); c.moveTo(gx,8); c.lineTo(gx,138); c.stroke(); }
    c.strokeStyle = PAL.ink; c.lineWidth = 5; c.strokeRect(0, 0, 220, 145);
    c.restore();
    c.restore();
  }

  function drawUrinarySchema(c, cx, cy, sc, fill, plugP, backP, time) {
    c.save(); c.translate(cx, cy); c.scale(sc, sc);
    c.fillStyle = 'rgba(242,193,78,0.14)'; c.strokeStyle = 'rgba(24,22,27,0.32)'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0,-10,290,220,0,0,Math.PI*2); c.fill(); c.stroke();
    for (const kx of [-125, -45]) {
      c.fillStyle = backP ? '#E06D6D' : '#D98E73';
      c.beginPath(); c.ellipse(kx, -145, 36, 24, kx < -80 ? 0.35 : -0.25, 0, Math.PI*2); c.fill();
      c.lineWidth = 4; c.strokeStyle = PAL.ink; c.stroke();
    }
    c.strokeStyle = backP ? PAL.red : PAL.sky; c.lineWidth = 7;
    c.beginPath(); c.moveTo(-115,-124); c.quadraticCurveTo(-90,-70,-45,-24); c.moveTo(-45,-122); c.quadraticCurveTo(-30,-70,-18,-28); c.stroke();
    const rx = lerp(52, 108, fill), ry = lerp(42, 86, fill);
    c.fillStyle = fill > 0.78 ? '#E8736D' : fill > 0.55 ? PAL.gold : PAL.sky;
    c.beginPath(); c.ellipse(-20, 12, rx, ry, -0.1, 0, Math.PI*2); c.fill();
    c.lineWidth = 5; c.strokeStyle = PAL.ink; c.stroke();
    c.fillStyle = PAL.sky;
    c.beginPath(); c.moveTo(rx*0.68,2); c.quadraticCurveTo(135,6,225,22); c.lineTo(225,34); c.quadraticCurveTo(135,26,rx*0.62,34); c.closePath();
    c.fill(); c.lineWidth = 4.5; c.stroke();
    const plugX = lerp(95, 198, easeOutCubic(plugP));
    const rand = mulberry32(4421);
    for (let i = 0; i < 9; i++) {
      const ox = (rand()-0.5)*28, oy = (rand()-0.5)*14;
      c.fillStyle = i % 2 === 0 ? PAL.gold : PAL.red;
      c.beginPath(); c.arc(plugX+ox, 25+oy, 6, 0, Math.PI*2); c.fill(); c.lineWidth=2; c.stroke();
    }
    c.fillStyle = PAL.ink; c.font = '800 21px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(fmtLabel('MESANE'), -20, 12);
    c.strokeStyle = PAL.ink; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(155, -18); c.lineTo(155, 6); c.stroke();
    drawBadge(c, 'DAR İDRAR KANALI', 155, -42, 235, { size: 18, padX: 14, padY: 7, rad: 10, shadow: 3 });
    if (plugP > 0.7) {
      c.strokeStyle = PAL.red; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(plugX, 42); c.lineTo(175, 62); c.stroke();
      drawBadge(c, 'TIKAÇ / KRİSTAL', 175, 84, 220, { size: 19, bg: '#FDF2F2', fg: PAL.red, border: PAL.red, padX: 14, padY: 8, rad: 10, shadow: 3 });
    }
    c.restore();
  }

  function drawHeartJS(c, cx, cy, sz, fill) {
    c.save(); c.translate(cx, cy); c.scale(sz/36, sz/36);
    c.fillStyle = fill;
    c.beginPath(); c.moveTo(0,14);
    c.bezierCurveTo(-24,-4,-22,-22,-8,-22); c.bezierCurveTo(-1,-22,0,-14,0,-14);
    c.bezierCurveTo(0,-14,1,-22,8,-22); c.bezierCurveTo(22,-22,24,-4,0,14);
    c.closePath(); c.fill(); c.lineWidth = 3.5; c.strokeStyle = PAL.ink; c.stroke();
    c.restore();
  }

  function drawBathFloor(c, withRug) {
    fillPaper(c);
    c.fillStyle = 'rgba(167,243,208,0.48)';
    c.beginPath(); c.moveTo(760,-10); c.quadraticCurveTo(815,78,920,62); c.quadraticCurveTo(1015,50,1095,165); c.lineTo(1160,-10); c.closePath(); c.fill();
    drawPaw(c, 1005, 295, 1.0, PAL.teal, 0.24);
    c.fillStyle = '#E6F4F1'; c.fillRect(0, 1140, LOGICAL_W, 780);
    c.strokeStyle = 'rgba(15,118,110,0.14)'; c.lineWidth = 3;
    for (let fy = 1220; fy < LOGICAL_H; fy += 90) { c.beginPath(); c.moveTo(0,fy); c.lineTo(LOGICAL_W,fy); c.stroke(); }
    for (let fx = 0; fx < LOGICAL_W; fx += 140) { c.beginPath(); c.moveTo(fx,1140); c.lineTo(fx,LOGICAL_H); c.stroke(); }
    c.strokeStyle = 'rgba(11,47,58,0.28)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0,1140); c.lineTo(LOGICAL_W,1140); c.stroke();
    if (withRug) { c.fillStyle = PAL.rugTeal; c.beginPath(); c.ellipse(540, 1288, 445, 102, 0, 0, Math.PI*2); c.fill(); }
  }

  function renderBathroomJS(c, sceneId, p, t) {
    const scT = TEXT_STYLE.textScale || 1;
    if (sceneId === 'T1_DOOR_PEEK') {
      const z = 1.03 + clamp(p) * 0.13;
      c.save(); c.translate(540, 980); c.scale(z, z); c.translate(-540, -980);
      drawHome(c);
      inkCard(c, 560, 390, 415, 890, 18, PAL.navy, 6, 0);
      c.fillStyle = '#E6F4F1'; c.fillRect(578, 408, 379, 868);
      const openR = p < 0.58 ? lerp(0.84, 0.16, easeInOutCubic(p/0.58)) : lerp(0.16, 0.24, Math.sin(((p-0.58)/0.42)*Math.PI)*0.5);
      const dw = lerp(387, 174, openR);
      c.fillStyle = PAL.sky; rrPath(c, 574, 404, dw, 872, 10); c.fill(); c.lineWidth=5; c.strokeStyle=PAL.ink; c.stroke();
      c.fillStyle = PAL.gold; c.beginPath(); c.arc(574+dw-26, 845, 15, 0, Math.PI*2); c.fill(); c.stroke();
      inkCard(c, 710, 312, 116, 56, 14, PAL.white, 4, 4);
      c.fillStyle = PAL.teal; c.font = '900 28px ' + FONT; c.textAlign='center'; c.textBaseline='middle'; c.fillText('WC', 768, 340);
      drawOwner(c, lerp(700, 742, easeOutCubic(clamp(p*1.15))), 1300, 1.6, 'curious', t, true);
      const px = p < 0.22 ? 240 : lerp(240, 520, easeInOutCubic(clamp((p-0.22)/0.5)));
      drawCatBody(c, px, 1288, 'sitting_uneasy', t, 1.78, false, false);
      c.restore();
    } else if (sceneId === 'T2_THREE_INSTINCTS') {
      const z = 1.04 + clamp(p) * 0.14;
      c.save(); c.translate(540, 1120); c.scale(z, z); c.translate(-540, -1120);
      drawBathFloor(c, false);
      const lg = c.createLinearGradient(0, 1020, 0, 1460);
      lg.addColorStop(0, 'rgba(251,191,36,0.42)'); lg.addColorStop(1, 'rgba(251,191,36,0)');
      c.fillStyle = lg; c.beginPath(); c.moveTo(118,1025); c.lineTo(962,1025); c.lineTo(1060,1460); c.lineTo(20,1460); c.closePath(); c.fill();
      c.fillStyle = PAL.navy; c.fillRect(108, 962, 864, 76);
      const sway = Math.sin(t*2.4)*95, reach = lerp(110, 232, easeOutCubic(clamp(p*1.7))) + Math.sin(t*3.1)*18;
      const tipX = 575 + sway, tipY = 1018 + reach;
      c.fillStyle = 'rgba(11,47,58,0.22)'; c.beginPath(); c.ellipse(tipX, tipY+14, 72, 22, 0, 0, Math.PI*2); c.fill();
      c.fillStyle = '#F59E0B'; c.strokeStyle = PAL.ink; c.lineWidth = 7;
      c.beginPath(); c.moveTo(519,1012); c.lineTo(tipX-56, tipY-22); c.lineTo(tipX+56, tipY-22); c.lineTo(631,1012); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFFDF8'; c.beginPath(); c.ellipse(tipX, tipY-6, 70, 50, 0, 0, Math.PI*2); c.fill(); c.stroke();
      [-44,-15,15,44].forEach((dx, i) => {
        const dy = i===1||i===2 ? 30 : 20;
        c.fillStyle='#FFFDF8'; c.beginPath(); c.ellipse(tipX+dx, tipY+dy, 20, 22, 0, 0, Math.PI*2); c.fill(); c.stroke();
        c.fillStyle='#F9A8B8'; c.beginPath(); c.ellipse(tipX+dx, tipY+dy+3, 10, 10, 0, 0, Math.PI*2); c.fill();
      });
      c.fillStyle='#F9A8B8'; c.beginPath(); c.ellipse(tipX, tipY-2, 30, 20, 0, 0, Math.PI*2); c.fill();
      c.fillStyle = PAL.sky; c.fillRect(112, 40, 856, 938); c.lineWidth=7; c.strokeStyle=PAL.ink; c.strokeRect(112, 40, 856, 938);
      c.fillStyle = 'rgba(255,248,230,0.46)'; rrPath(c, 184, 340, 712, 520, 18); c.fill(); c.stroke();
      c.restore();
    } else if (sceneId === 'T3_TERRITORY_HOME') {
      drawHome(c);
      inkCard(c, 745, 420, 300, 820, 16, PAL.sky, 6, 6);
      const tx = lerp(140, 560, easeOutCubic(clamp(p/0.65)));
      c.save(); c.strokeStyle = PAL.gold; c.lineWidth = 7; c.setLineDash([18,14]);
      c.beginPath(); c.moveTo(110, 1285); c.quadraticCurveTo(340, 1255, tx, 1280); c.stroke(); c.setLineDash([]); c.restore();
      const cx = lerp(185, 510, easeInOutCubic(clamp(p/0.65)));
      drawCatBody(c, cx, 1282, 'sitting_uneasy', t, 1.72, false, false);
      topTag(c, '1. BÖLGE HİSSİ', PAL.navy, PAL.white);
    } else if (sceneId === 'T4_CLOSED_DOOR') {
      drawHome(c);
      inkCard(c, 780, 410, 290, 845, 16, PAL.sky, 6, 8);
      const wp = easeInOutCubic(clamp(p/0.8));
      drawOwner(c, lerp(425, 695, wp), 1300, 1.58, 'curious', t, false);
      drawCatBody(c, lerp(165, 465, wp), 1292, 'sitting_uneasy', t, 1.68, false, false);
    } else if (sceneId === 'T5_SOCIAL_BOND') {
      drawHome(c);
      c.fillStyle = 'rgba(251,191,36,0.22)'; c.beginPath(); c.arc(540, 990, 380, 0, Math.PI*2); c.fill();
      drawOwner(c, 690, 1315, 1.68, 'happy', t, true);
      drawCatBody(c, 470 + Math.sin(t*2.5)*18, 1310, 'on_exam_table', t, 1.82, false, false);
      drawHeartJS(c, 520, 920 + Math.sin(t*3)*14, 34, PAL.gold);
      drawHeartJS(c, 440, 820 + Math.cos(t*2.5)*14, 26, PAL.red);
      topTag(c, '2. GÜVEN BAĞI', PAL.teal, PAL.white);
    } else if (sceneId === 'T6_BATHROOM_APPEAL') {
      drawBathFloor(c, false);
      c.fillStyle = PAL.skyLight; c.beginPath(); c.arc(760, 540, 128, 0, Math.PI*2); c.fill(); c.lineWidth=6; c.strokeStyle=PAL.navy; c.stroke();
      inkCard(c, 152, 578, 146, 210, 18, PAL.mint, 4.5, 4);
      c.fillStyle = PAL.rugTeal; rrPath(c, -40, 1345, 310, 110, 32); c.fill();
      drawCatBody(c, 540, 1260, 'hiding', t, 1.88, false, false);
      topTag(c, '3. BANYO ORTAMI', PAL.navy, PAL.white);
    } else if (sceneId === 'T6B_FAUCET_WATER') {
      drawBathFloor(c, false);
      c.fillStyle = '#F8FAFC'; c.strokeStyle = PAL.ink; c.lineWidth = 6; rrPath(c, 40, 1080, 1000, 310, 42); c.fill(); c.stroke();
      c.fillStyle = '#DBEAFE'; c.beginPath(); c.ellipse(370, 1142, 235, 58, 0, 0, Math.PI*2); c.fill(); c.stroke();
      c.strokeStyle = PAL.ink; c.lineWidth = 46; c.lineCap = 'round';
      c.beginPath(); c.moveTo(188, 965); c.lineTo(188, 575); c.bezierCurveTo(188, 430, 392, 430, 392, 565); c.lineTo(392, 620); c.stroke();
      c.strokeStyle = '#E2E8F0'; c.lineWidth = 34; c.stroke();
      c.fillStyle = 'rgba(147,197,253,0.88)'; c.fillRect(382, 635, 20, 507);
      for (let d = 0; d < 3; d++) {
        const dc = (t*1.9 + d*0.33)%1;
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(392 + (d-1)*12, lerp(655, 1126, dc*dc), 7, 13, 0, 0, Math.PI*2); c.fill();
      }
      drawCatBody(c, 735, 1160, 'on_exam_table', t, 1.88, true, false);
    } else if (sceneId === 'T7_TRUST_SUMMARY') {
      drawHome(c);
      c.fillStyle = 'rgba(167,243,208,0.42)'; c.beginPath(); c.arc(540, 860, 360, 0, Math.PI*2); c.fill();
      drawOwner(c, 685, 1310, 1.64, 'happy', t, true);
      drawCatBody(c, 395, 1300, 'on_exam_table', t, 1.78, false, false);
      drawHeartJS(c, 535, 820 + Math.sin(t*2.8)*10, 30, PAL.gold);
    } else if (sceneId === 'T8_WATCH_CHANGES') {
      drawHome(c);
      c.fillStyle = 'rgba(239,68,68,0.12)'; c.beginPath(); c.arc(405, 1080, 310, 0, Math.PI*2); c.fill();
      drawCatBody(c, 400, 1295, 'sitting_uneasy', t, 1.82, false, true);
      drawOwner(c, 720, 1300, 1.6, 'worried', t, true);
      inkCard(c, 611, 731, 68, 68, 34, PAL.red, 4.5, 4);
      c.fillStyle = PAL.white; c.font = '900 38px ' + FONT; c.textAlign='center'; c.textBaseline='middle'; c.fillText('!', 645, 767);
      topTag(c, 'NE ZAMAN DİKKAT?', PAL.red, PAL.white);
    } else {
      drawClinic(c, 0);
      drawVet(c, 465, 1290, 1.56, t);
      drawCatBody(c, 775, 1285, 'on_exam_table', t, 1.6, true, false);
      const loopRaw = state.duration > 1.35 ? clamp((t - (state.duration - 1.35)) / 1.35) : 0;
      const loopW = loopRaw * loopRaw * (3 - 2 * loopRaw);
      if (loopW > 0.01) {
        c.save(); c.globalAlpha = loopW;
        drawHome(c);
        inkCard(c, 560, 390, 415, 890, 18, PAL.navy, 6, 0);
        c.fillStyle = '#E6F4F1'; c.fillRect(578, 408, 379, 868);
        const dw0 = lerp(387, 174, 0.84);
        c.fillStyle = PAL.sky; rrPath(c, 574, 404, dw0, 872, 10); c.fill(); c.lineWidth=5; c.strokeStyle=PAL.ink; c.stroke();
        drawOwner(c, 700, 1300, 1.6, 'curious', 0, true);
        drawCatBody(c, 240, 1288, 'sitting_uneasy', 0, 1.78, false, false);
        c.restore();
      }
      c.fillStyle = 'rgba(11,47,58,0.94)'; rrPath(c, 86, 1510, 908, 86, 20); c.fill(); c.lineWidth=3; c.strokeStyle=PAL.cream; c.stroke();
      c.fillStyle = PAL.cream; c.font = '700 22px ' + FONT; c.textAlign='center'; c.textBaseline='middle';
      c.fillText('Genel bilgilendirme amaçlıdır; ani davranış değişiminde veteriner hekime danışın.', 540, 1554);
      topTag(c, 'VETERİNER HEKİME – DANIŞIN', PAL.navy, PAL.white);
    }
  }

  function renderScene(c, sceneId, p, t) {
    if (String(sceneId).startsWith('T')) { renderBathroomJS(c, sceneId, p, t); return; }
    if (sceneId === 'S1_LITTER_STRAIN') {
      const z = lerp(1, 1.08, easeInOutCubic(p));
      c.save(); c.translate(540,1020); c.scale(z,z); c.translate(-540,-1020);
      drawHome(c);
      drawLitter(c, 470, 1265, 1.08, p < 0.5 ? 0.6 : 0);
      if (p < 0.55) drawCatBody(c, 465, 1188, 'straining', t, 1.38, false, false);
      else drawCatBody(c, lerp(465,250,easeOutCubic((p-0.55)/0.45)), 1245, 'sitting_uneasy', t, 1.28, true, false);
      drawOwner(c, 815, 1340, 1.48, 'curious', t, true);
      if (p > 0.45) drawScoopProp(c, lerp(695,515,clamp((p-0.45)*2.5)), 1050, -0.25, (p-0.45)/0.55);
      c.restore();
      topTag(c, 'KUMDA IKINMA · İDRAR YOK?', PAL.navy, PAL.white, easeOutCubic(p*3));
    } else if (sceneId === 'S2_CONSTIPATION_MYTH') {
      const pan = lerp(0, -45, easeInOutCubic(p));
      drawHome(c, pan);
      drawLitter(c, 320+pan, 1275, 0.95, 0);
      drawCatBody(c, 290+pan, 1210, 'sitting_uneasy', t, 1.25, false, false);
      drawOwner(c, 780+pan, 1340, 1.5, 'worried', t, true);
      const pop = easeOutCubic(clamp(p*2.4));
      c.save(); c.translate(540,610); c.scale(pop,pop);
      inkCard(c, -430,-220,860,390,28,PAL.white,5,8);
      c.fillStyle = PAL.creamWarm; rrPath(c,-395,-185,370,320,20); c.fill(); c.lineWidth=3; c.strokeStyle=PAL.ink; c.stroke();
      c.fillStyle = PAL.ink; c.font = '800 34px ' + FONT; c.textAlign = 'center'; c.fillText('Kabızlık mı?', -210, -130);
      c.font = '900 96px ' + FONT; c.fillStyle = PAL.slate; c.fillText('?', -210, -15);
      if (p > 0.38) {
        const sp = easeOutCubic((p-0.38)/0.25);
        c.strokeStyle = PAL.red; c.lineWidth = 14; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-340,-140); c.lineTo(lerp(-340,-80,sp), lerp(-140,90,sp)); c.stroke();
      }
      c.fillStyle = '#E8F5FE'; rrPath(c,25,-185,370,320,20); c.fill(); c.lineWidth=4; c.strokeStyle=PAL.ink; c.stroke();
      c.fillStyle = PAL.sky; c.beginPath(); c.arc(210,-55,46,0,Math.PI*2); c.fill(); c.stroke();
      c.fillStyle = PAL.red; c.font = '800 32px ' + FONT; c.fillText('İDRAR TIKANIKLIĞI?', 210, 82);
      c.restore();
      topTag(c, 'YALNIZCA KABIZLIK SANMAYIN', PAL.gold, PAL.ink);
    } else if (sceneId === 'S3_EMERGENCY_CLINIC') {
      if (p < 0.38) {
        const sp = p / 0.38;
        c.fillStyle = PAL.navy; c.fillRect(0,0,LOGICAL_W,LOGICAL_H);
        const sc = easeOutCubic(clamp(sp*2.4));
        c.save(); c.translate(540,880); c.scale(sc,sc);
        inkCard(c,-400,-280,800,560,32,PAL.cream,6,10);
        inkCard(c,-270,-220,540,110,20,PAL.red,5,0);
        c.fillStyle = PAL.white; c.font = '900 44px ' + FONT; c.textAlign='center'; c.textBaseline='middle';
        c.fillText('ACİL DURUM', 0, -165);
        c.fillStyle = PAL.white; c.beginPath(); c.arc(0,20,115,0,Math.PI*2); c.fill(); c.lineWidth=7; c.strokeStyle=PAL.ink; c.stroke();
        const ang = -Math.PI/2 + sp*Math.PI*1.4;
        c.strokeStyle = PAL.red; c.lineWidth = 8; c.beginPath(); c.moveTo(0,20); c.lineTo(Math.cos(ang)*76, 20+Math.sin(ang)*76); c.stroke();
        c.fillStyle = PAL.ink; c.font = '800 36px ' + FONT; c.fillText('İDRAR YAPAMAMA BEKLETİLMEZ', 0, 195);
        c.restore();
      } else {
        const sp = (p-0.38)/0.62;
        const whip = sp < 0.14 ? lerp(900, 0, easeOutCubic(sp/0.14)) : 0;
        drawClinic(c, whip);
        const wx = lerp(-80, 285, easeOutCubic(clamp(sp*1.3)));
        drawOwner(c, wx+whip, 1340, 1.45, 'carrying', t, false);
        drawCarrierProp(c, wx+145+whip, 1215, 0.62, 0, true);
        drawVet(c, 795+whip, 1340, 1.48, t);
        topTag(c, 'GECİKMEDEN VETERİNER KLİNİĞİNE', PAL.red, PAL.white);
      }
    } else if (sceneId === 'S4_URETHRA_BLOCKAGE') {
      drawClinic(c, -40);
      drawVet(c, 900, 1365, 1.3, t);
      c.save(); c.translate(510, 810); c.scale(lerp(0.95,1.03,easeOutCubic(p)), lerp(0.95,1.03,easeOutCubic(p)));
      inkCard(c, -430,-410,860,770,28,PAL.cream,5,10);
      c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
      c.fillText('ERKEK KEDİ İDRAR YOLU ŞEMASI', 0, -345);
      drawUrinarySchema(c, 0, -25, 1.15, lerp(0.28,0.56,easeInOutCubic(p)), clamp((p-0.35)/0.55), false, t);
      c.restore();
      topTag(c, 'DAR KANAL · TIKAÇ VE KRİSTALLER', PAL.navy, PAL.white);
    } else if (sceneId === 'S5_BLADDER_DISTENSION') {
      fillPaper(c);
      inkCard(c, 70, 310, 940, 990, 32, PAL.white, 5, 10);
      c.fillStyle = PAL.navy; c.font = '800 36px ' + FONT; c.textAlign='center';
      c.fillText('İDRAR ÇIKAMADIĞINDA MESANE', 540, 385);
      const fill = lerp(0.56, 0.98, easeOutCubic(p));
      drawUrinarySchema(c, 515, 770, 1.32, fill, 1, p > 0.5, t);
      c.fillStyle = PAL.creamWarm; rrPath(c,170,1170,740,44,14); c.fill(); c.lineWidth=4; c.strokeStyle=PAL.ink; c.stroke();
      c.fillStyle = fill > 0.8 ? PAL.red : PAL.gold; rrPath(c,174,1174,732*fill,36,10); c.fill();
      c.fillStyle = PAL.ink; c.font = '800 26px ' + FONT; c.fillText('MESANE İÇ BASINCI ARTIYOR', 540, 1146);
      topTag(c, 'MESANE HIZLA GERGİNLEŞİR', PAL.red, PAL.white);
    } else if (sceneId === 'S6_TIMELINE_TOXINS') {
      fillPaper(c, 'rgba(23,36,58,0.05)');
      inkCard(c, 75, 290, 930, 560, 28, PAL.white, 5, 8);
      c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
      c.fillText('METABOLİK ATIKLAR & ELEKTROLİT DENGESİZLİĞİ', 540, 348);
      inkCard(c, 135, 420, 360, 360, 22, PAL.creamWarm, 4, 0);
      c.fillStyle = '#D96B6B'; c.beginPath(); c.ellipse(315,565,68,46,0.3,0,Math.PI*2); c.fill(); c.stroke();
      c.fillStyle = PAL.ink; c.font = '800 28px ' + FONT; c.fillText('BÖBREK YÜKÜ', 315, 718);
      inkCard(c, 585, 420, 360, 360, 22, '#FDF2F2', 4, 0);
      c.fillStyle = PAL.red; c.beginPath(); c.arc(765, 550, 48 + Math.abs(Math.sin(t*5))*4, 0, Math.PI*2); c.fill(); c.stroke();
      c.fillStyle = PAL.ink; c.font = '800 28px ' + FONT; c.fillText('KALP RİTMİ RİSKİ', 765, 718);
      inkCard(c, 75, 900, 930, 430, 28, PAL.navy, 5, 8);
      c.fillStyle = PAL.white; c.font = '800 38px ' + FONT; c.fillText('ZAMAN KRİTİKTİR', 540, 965);
      c.fillStyle = '#2A3B59'; rrPath(c,145,1095,790,38,19); c.fill();
      const tp = easeInOutCubic(clamp((p-0.1)/0.85));
      c.fillStyle = tp > 0.5 ? PAL.red : PAL.gold; rrPath(c,145,1095,Math.max(44,790*tp),38,19); c.fill();
      c.fillStyle = PAL.white; c.font = '700 32px ' + FONT; c.fillText('24–48 SAAT İÇİNDE HAYATİ RİSK OLUŞABİLİR', 540, 1265);
      topTag(c, '24–48 SAAT HAYATİ RİSK PENCERESİ', PAL.red, PAL.white);
    } else if (sceneId === 'S7_SIGNS_LITTER_VOCAL') {
      drawHome(c);
      if (p < 0.52) {
        const sp = p/0.52;
        inkCard(c, 110, 320, 860, 880, 30, PAL.white, 5, 10);
        c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
        c.fillText('BELİRTİ 1: KUMDA ISLAK TOPAK YOK', 540, 395);
        inkCard(c, 220, 470, 640, 470, 24, PAL.sky, 5, 0);
        c.fillStyle = '#E8D8B0'; rrPath(c,250,500,580,410,18); c.fill(); c.stroke();
        drawScoopProp(c, 560, 690 + Math.sin(sp*Math.PI*2)*35, -0.35, sp);
        c.fillStyle = PAL.red; c.font = '900 42px ' + FONT; c.fillText('ISLAK TOPAK: 0', 540, 1085);
      } else {
        drawLitter(c, 540, 1270, 1.15, 0);
        drawCatBody(c, 520, 1185, 'straining', t, 1.55, false, true);
        inkCard(c, 130, 340, 820, 150, 22, PAL.cream, 5, 8);
        c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
        c.fillText('BELİRTİ 2: IKINIRKEN SES ÇIKARMA', 540, 405);
      }
      topTag(c, 'BU UYARI İŞARETLERİNE DİKKAT', PAL.navy, PAL.white);
    } else if (sceneId === 'S8_SIGNS_LICK_HIDE') {
      if (p < 0.48) {
        drawHome(c, 0);
        drawCatBody(c, 530, 1245, 'grooming_genital', t, 1.65, false, false);
        inkCard(c, 130, 340, 820, 150, 22, PAL.white, 5, 8);
        c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
        c.fillText('BELİRTİ 3: GENİTAL BÖLGEYİ YOĞUN YALAMA', 540, 405);
      } else {
        const pan = lerp(0, -80, easeInOutCubic((p-0.48)/0.52));
        drawHome(c, pan, 0.6);
        inkCard(c, 80+pan, 860, 560, 320, 24, '#3A4A63', 5, 0);
        drawCatBody(c, 330+pan, 1280, 'hiding', t, 1.35, false, false);
        drawOwner(c, 860+pan, 1340, 1.45, 'worried', t, true);
        inkCard(c, 130, 340, 820, 150, 22, PAL.white, 5, 8);
        c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
        c.fillText('BELİRTİ 4: SAKLANMA VE İÇE KAPANMA', 540, 405);
      }
      topTag(c, 'YALAMA VE SAKLANMA İPUÇLARI', PAL.navy, PAL.white);
    } else if (sceneId === 'S9_NO_MEDS_NO_PRESSURE') {
      fillPaper(c);
      const p1 = easeOutCubic(clamp(p/0.45));
      const p2 = easeOutCubic(clamp((p-0.45)/0.45));
      inkCard(c, 90, 310, 900, 460, 28, PAL.white, 5, 8);
      c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT; c.textAlign='center';
      c.fillText('EVDE İLAÇ KULLANMAYIN', 540, 375);
      inkCard(c, 410, 455, 130, 175, 16, PAL.sky, 4, 0);
      if (p1 > 0.15) {
        c.strokeStyle = PAL.red; c.lineWidth = 18; c.lineCap = 'round';
        c.beginPath(); c.arc(540, 540, 145, 0, Math.PI*2*p1); c.stroke();
        if (p1 > 0.5) {
          c.beginPath(); c.moveTo(440,440); c.lineTo(640,640); c.moveTo(640,440); c.lineTo(440,640); c.stroke();
        }
      }
      inkCard(c, 90, 830, 900, 480, 28, PAL.white, 5, 8);
      c.fillStyle = PAL.navy; c.font = '800 34px ' + FONT;
      c.fillText('KARIN BÖLGESİNE BASKI UYGULAMAYIN', 540, 895);
      c.fillStyle = PAL.amberCat; c.beginPath(); c.ellipse(540,1095,120,60,0,0,Math.PI*2); c.fill(); c.stroke();
      if (p2 > 0.1) {
        c.strokeStyle = PAL.red; c.lineWidth = 18;
        c.beginPath(); c.arc(540, 1075, 130, 0, Math.PI*2*p2); c.stroke();
        if (p2 > 0.5) {
          c.beginPath(); c.moveTo(450,985); c.lineTo(630,1165); c.moveTo(630,985); c.lineTo(450,1165); c.stroke();
        }
      }
      topTag(c, 'BUNLARI ASLA UYGULAMAYIN', PAL.red, PAL.white);
    } else {
      if (p < 0.45) {
        const sp = p/0.45;
        drawHome(c);
        drawCarrierProp(c, 430, 1205, 1.32, clamp(1-sp*1.3), sp > 0.35);
        drawOwner(c, 815, 1340, 1.48, 'carrying', t, true);
        topTag(c, 'STRESE SOKMADAN TAŞIMA ÇANTASIYLA', PAL.green, PAL.ink);
      } else {
        drawClinic(c);
        drawVet(c, 790, 1340, 1.48, t);
        drawCatBody(c, 560, 1080, 'on_exam_table', t, 1.15, false, false);
        drawOwner(c, 215, 1340, 1.45, 'curious', t, false);
        inkCard(c, 90, 320, 900, 320, 28, PAL.navy, 5, 8);
        c.fillStyle = PAL.gold; c.font = '900 44px ' + FONT; c.textAlign='center';
        c.fillText('İDRAR YOKSA ACİL VETERİNER', 540, 410);
        drawWrapped(c, 'Erken müdahale hayat kurtarır. Kedinizi sarsmadan kliniğe ulaştırın.', 540, 475, 780, 40, PAL.white, '600 30px ' + FONT);
        c.fillStyle = 'rgba(255,246,220,0.94)'; rrPath(c, 110, 1525, 860, 82, 14); c.fill(); c.lineWidth=2.5; c.strokeStyle=PAL.ink; c.stroke();
        drawWrapped(c, 'Bu içerik genel bilgilendirme amaçlıdır; tanı ve tedavi için veteriner hekiminize başvurun.', 540, 1545, 810, 28, PAL.ink, '600 22px ' + FONT);
        topTag(c, 'ACİL VETERİNER DEĞERLENDİRMESİ', PAL.green, PAL.ink);
      }
    }
  }

  function renderFrameTo(targetCtx, rawTime, w, h, withGuides) {
    const dur = Math.max(0.1, state.duration);
    const t = clamp(rawTime, 0, dur);
    let cue = state.cues[state.cues.length - 1];
    for (let i = 0; i < state.cues.length; i++) {
      if (t >= state.cues[i].start && (t < state.cues[i].end || i === state.cues.length - 1)) {
        cue = state.cues[i];
        break;
      }
    }
    const p = clamp((t - cue.start) / Math.max(0.05, cue.end - cue.start));
    targetCtx.save();
    targetCtx.clearRect(0, 0, w, h);
    targetCtx.scale(w / LOGICAL_W, h / LOGICAL_H);
    renderScene(targetCtx, cue.sceneId, p, t);
    const darkBg = cue.sceneId === 'S3_EMERGENCY_CLINIC' && p < 0.38;
    // Vet Not brand watermark: teal paw + bold wordmark + curved underline
    drawPaw(targetCtx, 82, 82, 0.95, darkBg ? PAL.mint : PAL.teal, 0.96);
    targetCtx.font = '900 32px ' + FONT;
    targetCtx.textAlign = 'left'; targetCtx.textBaseline = 'middle';
    targetCtx.fillStyle = darkBg ? PAL.cream : PAL.ink;
    targetCtx.fillText('VET NOT', 114, 79);
    targetCtx.strokeStyle = darkBg ? PAL.mint : PAL.teal;
    targetCtx.lineWidth = 4.5; targetCtx.lineCap = 'round';
    targetCtx.beginPath(); targetCtx.moveTo(116, 100); targetCtx.quadraticCurveTo(186, 94, 256, 101); targetCtx.stroke();

    const isEndDisc = (cue.sceneId === 'S10_CARRIER_VET_END' && p >= 0.45) || cue.sceneId === 'T9_VET_CLOSING';
    if (state.showSubtitles && cue.text) {
      const subCase = (!TEXT_STYLE.subtitleTextCase || TEXT_STYLE.subtitleTextCase === 'inherit') ? TEXT_STYLE.textCase : TEXT_STYLE.subtitleTextCase;
      const words = applyCase(cue.text, subCase).trim().split(/\\s+/).filter(Boolean);
      if (words.length > 0) {
        const animMode = TEXT_STYLE.subtitleAnim || 'karaoke';
        const appearance = TEXT_STYLE.subtitleAppearance || 'outlined';
        const isOutlined = appearance === 'outlined';
        const isSoftBand = appearance === 'softBand';
        const accentColor = TEXT_STYLE.subtitleAccentColor || '#FBBF24';
        const accentInk = isLightHex(accentColor) ? '#0B2F3A' : '#FFFFFF';
        const outlineW = clamp(TEXT_STYLE.subtitleOutlineWidth || 15, 8, 30);
        const effSubWeight = isOutlined ? Math.min(SUB_W, 800) : SUB_W;
        const cueDur = Math.max(0.05, cue.end - cue.start);
        let spans = [];
        if (Array.isArray(cue.wordTimestamps) && cue.wordTimestamps.length === words.length) {
          spans = cue.wordTimestamps.map((ts) => {
            const s = clamp((ts.start - cue.start) / cueDur, 0, 0.99);
            const e = clamp(Math.max(s + 0.015, (ts.end - cue.start) / cueDur), 0.01, 1);
            return { start: s, end: e };
          });
        } else {
          const wts = words.map((w) => {
            const vw = w.match(/[aeıioöuüAEIİOÖUÜ0-9]/g);
            const syl = Math.max(1, vw ? vw.length : 1);
            const pa = /[.!?…]$/.test(w) ? 1.55 : /[,;:]$/.test(w) ? 1.15 : 0;
            return syl + pa;
          });
          const totW = wts.reduce((a, b) => a + b, 0) || 1;
          let acc = 0;
          for (let i = 0; i < words.length; i++) {
            const s = 0.015 + (acc / totW) * 0.955; acc += wts[i];
            spans.push({ start: s, end: 0.015 + (acc / totW) * 0.955 });
          }
        }
        let aIdx = 0;
        for (let i = 0; i < spans.length; i++) if (p >= spans[i].start) aIdx = i;
        const innerMaxW = isOutlined ? 854 : 834;
        const tScale = TEXT_STYLE.textScale || 1;
        const customSz = Number(TEXT_STYLE.subtitleFontSize);
        const prefSz = Number.isFinite(customSz) && customSz > 0
          ? Math.round(clamp(customSz * tScale, 36, 94))
          : animMode === 'static'
            ? Math.round(clamp(54 * tScale, 46, 66))
            : Math.round(clamp((words.length <= 7 ? 74 : words.length <= 11 ? 68 : 64) * tScale, 64, 80));
        const wordsPerBlock = Number(TEXT_STYLE.subtitleWordsPerBlock) || 3;
        const isSingleLineMode = wordsPerBlock <= 3 && animMode !== 'static';
        const maxPerLine = animMode === 'static' ? Math.max(4, Math.ceil(wordsPerBlock / 2) + 1) : isSingleLineMode ? wordsPerBlock : Math.max(2, Math.round(wordsPerBlock / 2));
        let sz = prefSz, spW = 16, allLines = [];
        for (let trySz = prefSz; trySz >= 34; trySz -= 2) {
          sz = trySz;
          targetCtx.font = effSubWeight + ' ' + sz + 'px ' + SUB_FONT;
          spW = targetCtx.measureText(' ').width + (isOutlined ? 7 : 10);
          const cand = []; let curL = []; let curW = 0;
          for (let i = 0; i < words.length; i++) {
            const ww = targetCtx.measureText(words[i]).width;
            const prevClause = curL.length >= 2 && /[,.;:!?]$/.test(curL[curL.length - 1].w);
            if ((curL.length && curW + spW + ww > innerMaxW) || curL.length >= maxPerLine || prevClause) {
              cand.push(curL); curL = [{ w: words[i], idx: i, m: ww }]; curW = ww;
            } else {
              curL.push({ w: words[i], idx: i, m: ww }); curW = curL.length === 1 ? ww : curW + spW + ww;
            }
          }
          if (curL.length) cand.push(curL);
          const widest = Math.max(0, ...cand.map((ln) => ln.reduce((s, it) => s + it.m, 0) + Math.max(0, ln.length - 1) * spW));
          allLines = cand;
          if (widest <= innerMaxW && (animMode !== 'static' || cand.length <= 3)) break;
        }
        let vis = allLines;
        const maxVisLines = isSingleLineMode ? 1 : 2;
        if (allLines.length > maxVisLines) {
          let aLi = 0;
          for (let li = 0; li < allLines.length; li++) if (allLines[li].some((it) => it.idx === aIdx)) { aLi = li; break; }
          const ps = Math.floor(aLi / maxVisLines) * maxVisLines;
          vis = allLines.slice(ps, ps + maxVisLines);
        }
        targetCtx.font = effSubWeight + ' ' + sz + 'px ' + SUB_FONT;
        const lineH = Math.round(sz * (isOutlined ? 1.24 : 1.28)), padX = isOutlined ? 16 : isSoftBand ? 38 : 34, padY = isOutlined ? 12 : isSoftBand ? 18 : 20;
        const lws = vis.map((ln) => ln.reduce((s, it) => s + it.m, 0) + Math.max(0, ln.length - 1) * spW);
        const widestVis = Math.max(0, ...lws);
        const bw = Math.min(952, Math.max(320, widestVis + padX * 2 + 28));
        const fitSc = widestVis > bw - padX * 2 - 12 ? (bw - padX * 2 - 12) / widestVis : 1;
        const bh = vis.length * lineH + padY * 2 + 6;
        const posMode = TEXT_STYLE.subtitlePosition || 'bottom';
        let rawBaseCy =
          typeof TEXT_STYLE.subtitleY === 'number' && Number.isFinite(TEXT_STYLE.subtitleY)
            ? clamp(TEXT_STYLE.subtitleY, 1100, 1520)
            : isEndDisc ? (isOutlined ? 1440 : 1390) : (isOutlined ? 1495 : 1485);
        if (posMode === 'middle') rawBaseCy = 960;
        else if (posMode === 'top') rawBaseCy = 305;
        const baseCy = clamp(rawBaseCy, 142 + bh / 2, 1608 - bh / 2);
        const x = (LOGICAL_W - bw) / 2, y = baseCy - bh / 2;
        targetCtx.save();
        targetCtx.globalAlpha = 1;
        if (isSoftBand) {
          targetCtx.fillStyle = 'rgba(11,20,32,0.72)'; rrPath(targetCtx, x, y, bw, bh, 24); targetCtx.fill();
          targetCtx.lineWidth = 2; targetCtx.strokeStyle = 'rgba(255,255,255,0.16)'; targetCtx.stroke();
          if (animMode !== 'static') {
            targetCtx.fillStyle = 'rgba(255,255,255,0.14)'; rrPath(targetCtx, x + 28, y + bh - 9, bw - 56, 4, 2); targetCtx.fill();
            targetCtx.fillStyle = accentColor; rrPath(targetCtx, x + 28, y + bh - 9, Math.max(0, (bw - 56) * clamp(p)), 4, 2); targetCtx.fill();
          }
        } else if (!isOutlined) {
          targetCtx.fillStyle = 'rgba(11,47,58,0.34)'; rrPath(targetCtx, x + 5, y + 7, bw, bh, 30); targetCtx.fill();
          targetCtx.fillStyle = 'rgba(11,47,58,0.94)'; rrPath(targetCtx, x, y, bw, bh, 30); targetCtx.fill();
          targetCtx.lineWidth = 4; targetCtx.strokeStyle = PAL.cream; targetCtx.stroke();
          if (animMode !== 'static') {
            targetCtx.fillStyle = 'rgba(255,248,230,0.18)'; rrPath(targetCtx, x + 32, y + bh - 11, bw - 64, 5, 2.5); targetCtx.fill();
            targetCtx.fillStyle = accentColor; rrPath(targetCtx, x + 32, y + bh - 11, Math.max(0, (bw - 64) * clamp(p)), 5, 2.5); targetCtx.fill();
          }
        }
        const drawOutlined = (word, wx, wy, fillHex) => {
          targetCtx.save();
          targetCtx.lineJoin = 'round'; targetCtx.lineCap = 'round'; targetCtx.miterLimit = 2;
          targetCtx.strokeStyle = '#000000';
          targetCtx.lineWidth = Math.round(outlineW * (sz / 58));
          targetCtx.shadowColor = 'rgba(0,0,0,0.55)'; targetCtx.shadowBlur = 6; targetCtx.shadowOffsetX = 0; targetCtx.shadowOffsetY = 4;
          targetCtx.strokeText(word, wx, wy);
          targetCtx.shadowColor = 'transparent'; targetCtx.shadowBlur = 0; targetCtx.shadowOffsetY = 0;
          targetCtx.fillStyle = fillHex;
          targetCtx.fillText(word, wx, wy);
          targetCtx.restore();
        };
        targetCtx.textAlign = 'center'; targetCtx.textBaseline = 'middle';
        for (let li = 0; li < vis.length; li++) {
          const ln = vis[li]; const rcy = y + padY + li * lineH + lineH / 2 - 2;
          targetCtx.save();
          targetCtx.translate(540, rcy);
          if (fitSc < 1) targetCtx.scale(fitSc, fitSc);
          let cx = -lws[li] / 2;
          for (const it of ln) {
            const wx = cx + it.m / 2; cx += it.m + spW;
            if (animMode === 'reveal' && it.idx > aIdx) continue;
            if (isOutlined) {
              if (it.idx === aIdx && animMode !== 'static') {
                const wp = clamp((p - spans[it.idx].start) / Math.max(0.015, spans[it.idx].end - spans[it.idx].start));
                const pt = clamp(wp * 5.6);
                const sc = 1 + Math.sin(pt * Math.PI) * 0.045;
                targetCtx.save(); targetCtx.translate(wx, -Math.sin(pt * Math.PI) * 1.8); targetCtx.scale(sc, sc);
                drawOutlined(it.w, 0, 2, accentColor);
                targetCtx.restore();
              } else {
                drawOutlined(it.w, wx, 2, '#FFFFFF');
              }
              continue;
            }
            if (isSoftBand) {
              if (it.idx === aIdx && animMode !== 'static') {
                const wp = clamp((p - spans[it.idx].start) / Math.max(0.015, spans[it.idx].end - spans[it.idx].start));
                const pt = clamp(wp * 5.6);
                const sc = 1 + Math.sin(pt * Math.PI) * 0.055;
                targetCtx.save(); targetCtx.translate(wx, -Math.sin(pt * Math.PI) * 2.0); targetCtx.scale(sc, sc);
                targetCtx.fillStyle = accentColor;
                targetCtx.shadowColor = 'rgba(0,0,0,0.45)'; targetCtx.shadowBlur = 8;
                targetCtx.fillText(it.w, 0, 2);
                targetCtx.restore();
              } else {
                targetCtx.save();
                targetCtx.globalAlpha = (animMode === 'static' ? 1 : it.idx < aIdx ? 0.96 : 0.86);
                targetCtx.fillStyle = '#FFFFFF';
                targetCtx.fillText(it.w, wx, 2);
                targetCtx.restore();
              }
              continue;
            }
            if (it.idx === aIdx && animMode !== 'static') {
              const wp = clamp((p - spans[it.idx].start) / Math.max(0.015, spans[it.idx].end - spans[it.idx].start));
              const pt = clamp(wp * 5.6);
              if (animMode === 'semanticKinetic') {
                const st = it.w.replace(/^[.,;:!?…"“”'‘’()[\]{}–—-]+|[.,;:!?…"“”'‘’()[\]{}–—-]+$/g, '').split("'")[0].toLocaleLowerCase('tr-TR');
                const isDanger = /^(acil|hayati|risk|tıkan|aşırı|yapışkanlık|huzursuzluk|miyavlama|stres|sağlık|sorunlarına|aniden|sık|ilaç|baskı)/.test(st);
                const isPos = /^(güven|sakin|duruşunuz|rahat|huzur|merak|işaretidir|endişelenmeyin|doğal|veteriner|hekiminize|danışmayı|cazip)/.test(st);
                const isSci = /^(içgüdü|bölge|hissidir|alanları|kontrol|edemedikleri|göremedikleri|sosyal|bağ|davranış|alışkanlık|banyo|ortamıdır|serin|fayanslar|akan|su|sesleri|mesane|üretra)/.test(st);
                const isKey = /^(kapıyı|kapalı|kapı|kediniz|kediler|tuvalete|üç|evi|oda|yanınızda|gözleriyle|kum|idrar|24|48|saat)/.test(st);
                const emph = isDanger || isPos || isSci || isKey;
                const sc = emph ? 1 + Math.sin(pt * Math.PI) * 0.055 : 1;
                targetCtx.save(); targetCtx.translate(wx, emph ? -Math.sin(pt * Math.PI) * 2.4 : 0); targetCtx.scale(sc, sc);
                const pw = it.m + 24, ph = Math.round(sz * 1.1);
                if (isDanger) { targetCtx.fillStyle = PAL.red; rrPath(targetCtx, -pw / 2, -ph / 2 + 1, pw, ph, 18); targetCtx.fill(); targetCtx.fillStyle = PAL.cream; }
                else if (isPos) { targetCtx.fillStyle = PAL.mint; rrPath(targetCtx, -pw / 2, -ph / 2 + 1, pw, ph, 18); targetCtx.fill(); targetCtx.fillStyle = PAL.ink; }
                else if (isSci) { targetCtx.fillStyle = 'rgba(15,118,110,0.92)'; rrPath(targetCtx, -pw / 2, -ph / 2 + 1, pw, ph, 18); targetCtx.fill(); targetCtx.fillStyle = accentColor; rrPath(targetCtx, -it.m / 2, ph / 2 - 7, it.m, 4.5, 2.25); targetCtx.fill(); targetCtx.fillStyle = PAL.cream; }
                else if (isKey) { targetCtx.fillStyle = accentColor; rrPath(targetCtx, -pw / 2, -ph / 2 + 1, pw, ph, 18); targetCtx.fill(); targetCtx.fillStyle = accentInk; }
                else { targetCtx.fillStyle = accentColor; rrPath(targetCtx, -it.m / 2, Math.round(sz * 0.52), it.m, 4, 2); targetCtx.fill(); targetCtx.fillStyle = PAL.cream; }
                targetCtx.fillText(it.w, 0, 2);
                targetCtx.restore();
              } else {
                const sc = 1 + Math.sin(pt * Math.PI) * 0.065;
                targetCtx.save(); targetCtx.translate(wx, -Math.sin(pt * Math.PI) * 3.0); targetCtx.scale(sc, sc);
                if (animMode === 'karaoke') {
                  const pw = it.m + 26, ph = Math.round(sz * 1.12);
                  targetCtx.fillStyle = accentColor; rrPath(targetCtx, -pw / 2, -ph / 2 + 1, pw, ph, 18); targetCtx.fill();
                  targetCtx.fillStyle = accentInk;
                } else {
                  targetCtx.fillStyle = accentColor;
                }
                targetCtx.fillText(it.w, 0, 2);
                targetCtx.restore();
              }
            } else {
              targetCtx.save();
              targetCtx.globalAlpha = (animMode === 'static' ? 1 : it.idx < aIdx ? 0.96 : 0.88);
              targetCtx.fillStyle = PAL.cream;
              targetCtx.fillText(it.w, wx, 2);
              targetCtx.restore();
            }
          }
          targetCtx.restore();
        }
        targetCtx.restore();
      }
    } else if (!darkBg && !isEndDisc) {
      const spec = CALLOUTS[cue.sceneId];
      if (spec) drawBottomBanner(targetCtx, spec, 1525);
    }
    if (withGuides) {
      targetCtx.strokeStyle = 'rgba(147,197,253,0.65)'; targetCtx.setLineDash([12,10]); targetCtx.lineWidth = 3;
      targetCtx.strokeRect(56, 130, 895, 1490); targetCtx.setLineDash([]);
    }
    targetCtx.restore();
  }

  // Expose required deterministic global API
  Object.defineProperty(window, 'DURATION', { get: () => state.duration });
  window.renderAt = function (t) {
    state.currentTime = clamp(Number(t) || 0, 0, state.duration);
    renderFrameTo(ctx, state.currentTime, LOGICAL_W, LOGICAL_H, state.showSafeGuides);
    updateUiClock();
  };

  function updateUiClock() {
    scrubber.max = String(state.duration);
    scrubber.value = String(state.currentTime);
    timeReadout.textContent = state.currentTime.toFixed(2).padStart(5, '0') + ' / ' + state.duration.toFixed(2).padStart(5, '0') + ' sn';
    const rows = cueBody.querySelectorAll('tr');
    state.cues.forEach((cue, idx) => {
      const tr = rows[idx];
      if (!tr) return;
      const active = state.currentTime >= cue.start && (state.currentTime < cue.end || idx === state.cues.length - 1);
      tr.className = active ? 'active-row' : '';
    });
  }

  function renderCueTable() {
    cueBody.innerHTML = '';
    state.cues.forEach((cue, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + (idx + 1) + '</td>' +
        '<td><input class="t-input" type="number" step="0.05" min="0" value="' + cue.start.toFixed(2) + '" data-field="start" data-idx="' + idx + '" /></td>' +
        '<td><input class="t-input" type="number" step="0.05" min="0.1" value="' + cue.end.toFixed(2) + '" data-field="end" data-idx="' + idx + '" /></td>' +
        '<td><strong>' + cue.keyword + '</strong><br/><span style="color:#cbd5e1">' + cue.text + '</span></td>' +
        '<td>' + (cue.timingSource === 'measured' ? 'Ölçülen' : cue.timingSource === 'estimated' ? 'Tahmini' : 'Manuel') + '</td>';
      tr.addEventListener('click', (e) => {
        if (e.target.tagName === 'INPUT') return;
        seekTo(cue.start);
      });
      cueBody.appendChild(tr);
    });
    cueBody.querySelectorAll('input.t-input').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        const val = Math.max(0, Math.min(state.duration, Number(e.target.value) || 0));
        state.cues[idx][field] = Number(val.toFixed(2));
        state.cues[idx].timingSource = 'manual';
        window.renderAt(state.currentTime);
      });
    });
  }

  function stopAudioNodes() {
    state.activeNodes.forEach((n) => { try { if (n.stop) n.stop(); n.disconnect(); } catch (_) {} });
    state.activeNodes = [];
  }

  function scheduleAllAudio(audioCtx, dest, offsetSec, durSec, mix) {
    const nodes = [];
    if (!state.audioBuffer || mix.muted) return nodes;
    const now = audioCtx.currentTime;
    const voice = audioCtx.createBufferSource();
    voice.buffer = state.audioBuffer;
    const vGain = audioCtx.createGain();
    vGain.gain.value = mix.narrationVolume;
    voice.connect(vGain); vGain.connect(dest);
    voice.start(now, Math.max(0, offsetSec));
    nodes.push(voice, vGain);

    if (mix.musicEnabled && mix.musicVolume > 0) {
      const mGain = audioCtx.createGain();
      mGain.gain.value = 0.11 * mix.musicVolume;
      mGain.connect(dest);
      nodes.push(mGain);
      const roots = [174.61, 220.0, 196.0, 261.63];
      for (let s = Math.floor(offsetSec / 0.75); s < Math.ceil(durSec / 0.75); s++) {
        const tAbs = s * 0.75;
        if (tAbs < offsetSec - 0.05) continue;
        const w = now + Math.max(0, tAbs - offsetSec);
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        const iv = [1, 1.25, 1.5, 1.25][s % 4];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(roots[Math.floor(s/4)%4] * iv * (s%8===0?1:2), w);
        env.gain.setValueAtTime(0.0001, w);
        env.gain.linearRampToValueAtTime(0.28, w + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, w + 0.68);
        osc.connect(env); env.connect(mGain);
        osc.start(w); osc.stop(w + 0.7);
        nodes.push(osc, env);
      }
    }
    if (mix.sfxEnabled && mix.sfxVolume > 0) {
      const sGain = audioCtx.createGain();
      sGain.gain.value = 0.36 * mix.sfxVolume;
      sGain.connect(dest);
      nodes.push(sGain);
      const addPurr = (absStart, absEnd, peak) => {
        if (absEnd <= offsetSec + 0.05) return;
        const totalDur = Math.max(0.25, absEnd - absStart);
        const effStart = Math.max(absStart, offsetSec);
        const trimOffset = effStart - absStart;
        const playDur = Math.max(0.08, absEnd - effStart);
        const w = now + (effStart - offsetSec);
        const sr = audioCtx.sampleRate;
        const count = Math.max(256, Math.floor(sr * totalDur));
        const buf = audioCtx.createBuffer(1, count, sr);
        const ch = buf.getChannelData(0);
        let seed = 4242 + Math.floor((w + trimOffset) * 97);
        let lp = 0, hpIn = 0, hpOut = 0, phase = 0;
        const lpC = Math.exp((-2 * Math.PI * 360) / sr);
        const hpC = Math.exp((-2 * Math.PI * 85) / sr);
        const fIn = Math.min(0.18, totalDur * 0.22);
        const fOut = Math.min(0.24, totalDur * 0.25);
        for (let i = 0; i < count; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const white = (seed / 0xffffffff) * 2 - 1;
          lp = lp * lpC + white * (1 - lpC);
          const hp = hpC * (hpOut + lp - hpIn);
          hpIn = lp; hpOut = hp;
          const bMod = Math.sin(2 * Math.PI * 0.45 * t);
          const inTilt = 0.5 + 0.5 * bMod;
          const bSwell = 0.42 + 0.58 * Math.pow(Math.sin(Math.PI * ((t * 0.9) % 1)), 0.65);
          phase += (2 * Math.PI * (25.6 + 1.3 * bMod)) / sr;
          const h1 = Math.sin(phase);
          const body = 0.22 * h1 + 0.34 * Math.sin(2 * phase) + 0.40 * Math.sin(3 * phase) + 0.36 * Math.sin(4 * phase) + (0.20 + 0.10 * inTilt) * Math.sin(5 * phase) + (0.10 + 0.08 * inTilt) * Math.sin(6 * phase);
          const flutter = Math.pow(0.5 + 0.5 * h1, 1.5);
          const throat = hp * (0.22 + 0.78 * flutter) * 4.2;
          let env = 1.0;
          if (t < fIn) env *= t / Math.max(0.001, fIn);
          if (t > totalDur - fOut) env *= Math.max(0, (totalDur - t) / Math.max(0.001, fOut));
          ch[i] = Math.max(-0.98, Math.min(0.98, (body * 0.44 + throat) * bSwell * env));
        }
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const flt = audioCtx.createBiquadFilter();
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(440, w);
        flt.Q.setValueAtTime(0.7, w);
        const eg = audioCtx.createGain();
        if (trimOffset > 0.02) {
          eg.gain.setValueAtTime(0.0001, w);
          eg.gain.linearRampToValueAtTime(peak, w + 0.04);
        } else {
          eg.gain.setValueAtTime(peak, w);
        }
        src.connect(flt); flt.connect(eg); eg.connect(sGain);
        src.start(w, trimOffset, playDur);
        src.stop(w + playDur + 0.02);
        nodes.push(src, flt, eg);
      };
      const addTone = (absTime, f0, f1, dur, type, peak) => {
        if (absTime < offsetSec - 0.02) return;
        const w = now + (absTime - offsetSec);
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(f0, w);
        if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), w + dur);
        env.gain.setValueAtTime(0.0001, w);
        env.gain.linearRampToValueAtTime(peak, w + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0001, w + dur);
        osc.connect(env); env.connect(sGain);
        osc.start(w); osc.stop(w + dur + 0.02);
        nodes.push(osc, env);
      };
      state.cues.forEach((cue) => {
        const sid = cue.sceneId;
        if (sid === 'CLR1_HOOK') {
          addPurr(cue.start + 0.12, cue.end - 0.1, 0.42);
        } else if (sid === 'CLR4_SAFE_MARKING') {
          addPurr(cue.start + 0.06, cue.end - 0.06, 0.44);
          if (cue.index === 5 || (cue.keyword || '').indexOf('GÜVENLİ') !== -1) addTone(cue.start + 0.18, 523.25, 659.25, 0.28, 'sine', 0.15);
        } else if (sid === 'CLR5_DOOR_RETURN') {
          addTone(cue.start + 0.12, 440, 290, 0.09, 'triangle', 0.16);
          addPurr(cue.start + 0.42, cue.end - 0.1, 0.42);
        } else if (sid === 'CLR6_FAMILY_BOND') {
          addTone(cue.start + 0.2, 392, 523.25, 0.45, 'sine', 0.14);
          addPurr(cue.start + 0.25, cue.end - 0.18, 0.30);
        } else if (sid === 'CLR8_INTERACTIVE_CTA' && (cue.keyword || '').indexOf('EVE DÖNÜNCE') !== -1) {
          addPurr(cue.start + 0.06, cue.end - 0.06, 0.38);
          addTone(cue.start + 0.12, 659.25, 783.99, 0.16, 'sine', 0.14);
        } else if (sid === 'CLR2_MYTH_BREAK' || sid === 'CLR3_SCENT_GLANDS' || sid === 'CLR7_CLINICAL_NOTE' || sid === 'CLR8_INTERACTIVE_CTA') {
          addTone(cue.start + 0.18, 523.25, 659.25, 0.2, 'sine', 0.14);
        } else if (sid.indexOf('CV') === 0 || sid.indexOf('CA') === 0 || sid.indexOf('CF') === 0) {
          addTone(cue.start + 0.18, (sid === 'CV7_CLINICAL_WARNING' || sid === 'CA3_HOME_HAZARDS' || sid === 'CF6_NO_HUMAN_FOOD' || sid === 'CF7_CLINICAL_WARNING') ? 480 : 587.33, (sid === 'CV7_CLINICAL_WARNING' || sid === 'CA3_HOME_HAZARDS' || sid === 'CF6_NO_HUMAN_FOOD' || sid === 'CF7_CLINICAL_WARNING') ? 410 : 659.25, 0.22, 'sine', 0.14);
        } else {
          addTone(cue.start + 0.15, sid === 'S3_EMERGENCY_CLINIC' ? 880 : 420, sid === 'S3_EMERGENCY_CLINIC' ? 880 : 420, 0.18, 'triangle', 0.22);
        }
      });
    }
    return nodes;
  }

  function pausePlayback() {
    state.playing = false;
    cancelAnimationFrame(state.rafId);
    stopAudioNodes();
    btnPlay.textContent = 'Oynat';
  }

  async function startPlayback() {
    if (!state.audioBuffer) return;
    pausePlayback();
    if (!state.audioCtx) state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (state.audioCtx.state === 'suspended') await state.audioCtx.resume();
    if (state.currentTime >= state.duration - 0.05) state.currentTime = 0;
    state.playStartCtxTime = state.audioCtx.currentTime;
    state.playStartOffset = state.currentTime;
    state.activeNodes = scheduleAllAudio(state.audioCtx, state.audioCtx.destination, state.currentTime, state.duration, state.mix);
    state.playing = true;
    btnPlay.textContent = 'Duraklat';
    const tick = () => {
      if (!state.playing) return;
      const elapsed = state.audioCtx.currentTime - state.playStartCtxTime;
      const nextT = state.playStartOffset + elapsed;
      if (nextT >= state.duration) {
        window.renderAt(state.duration);
        pausePlayback();
        return;
      }
      window.renderAt(nextT);
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function seekTo(t) {
    const wasPlaying = state.playing;
    if (wasPlaying) pausePlayback();
    window.renderAt(t);
    if (wasPlaying) startPlayback();
  }

  async function loadAudioFromDataUrl(dataUrl, reAnalyze) {
    setStatus('Ses dosyası çözümleniyor...', false);
    const resp = await fetch(dataUrl);
    const ab = await resp.arrayBuffer();
    if (!state.audioCtx) state.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await state.audioCtx.decodeAudioData(ab.slice(0));
    state.audioBuffer = decoded;
    state.duration = decoded.duration;
    if (reAnalyze) {
      // 10ms RMS speech analysis + adaptive threshold
      const ch = decoded.getChannelData(0);
      const win = Math.max(1, Math.floor(decoded.sampleRate * 0.01));
      const rms = []; let mx = 1e-6;
      for (let w = 0; w < Math.ceil(ch.length/win); w++) {
        let s = 0, st = w*win, en = Math.min(ch.length, st+win);
        for (let i = st; i < en; i++) s += ch[i]*ch[i];
        const r = Math.sqrt(s/Math.max(1,en-st)); rms.push(r); if (r > mx) mx = r;
      }
      const sorted = [...rms].sort((a,b)=>a-b);
      const nf = sorted[Math.floor(sorted.length*0.15)] || 0;
      const th = Math.max(nf*2.4, mx*0.12, 0.008);
      const segs = []; let inS = false, s0 = 0;
      rms.forEach((r, idx) => {
        const t = idx * 0.01;
        if (r >= th && !inS) { inS = true; s0 = t; }
        else if (r < th && inS) { inS = false; segs.push({start:s0, end:t}); }
      });
      if (inS) segs.push({start:s0, end:decoded.duration});
      const merged = [];
      for (const seg of segs) {
        if (!merged.length || seg.start - merged[merged.length-1].end >= 0.12) merged.push({...seg});
        else merged[merged.length-1].end = seg.end;
      }
      const totalSpeech = Math.max(0.5, merged.reduce((a,b)=>a+(b.end-b.start), 0));
      const weights = state.cues.map((c) => Math.max(4, (c.text.match(/[aeıioöuüAEIİOÖUÜ]/g)||[]).length));
      const totW = weights.reduce((a,b)=>a+b, 0);
      const mapPos = (off) => {
        let rem = clamp(off, 0, totalSpeech);
        for (const sg of merged) {
          const l = sg.end - sg.start;
          if (rem <= l) return sg.start + rem;
          rem -= l;
        }
        return decoded.duration;
      };
      let acc = 0;
      state.cues.forEach((c, i) => {
        const s = i === 0 ? 0 : mapPos((acc/totW)*totalSpeech);
        acc += weights[i];
        const e = i === state.cues.length-1 ? decoded.duration : mapPos((acc/totW)*totalSpeech);
        c.start = Number(s.toFixed(2));
        c.end = Number(Math.max(s+0.4, e).toFixed(2));
        c.timingSource = 'estimated';
      });
    } else {
      state.cues[state.cues.length - 1].end = decoded.duration;
    }
    headerMeta.textContent = '9:16 Dikey Shorts (1080×1920 · 30 fps · ' + decoded.duration.toFixed(2) + ' sn)';
    renderCueTable();
    window.renderAt(0);
    setStatus('Ses hazır (' + decoded.duration.toFixed(2) + ' sn · ' + Math.ceil(decoded.duration*30) + ' kare).', false);
    window.__VET_NOT_READY__ = true;
    window.dispatchEvent(new CustomEvent('vetnot:ready'));
  }

  async function runMp4Export(w, h) {
    if (!state.audioBuffer) { setStatus('Önce geçerli bir ses dosyası yükleyin.', true); return; }
    pausePlayback();
    const progRow = document.getElementById('exportProgressRow');
    const progBar = document.getElementById('exportBar');
    const progLabel = document.getElementById('exportLabel');
    state.exportAbort = new AbortController();
    progRow.style.display = 'block';
    progBar.value = 2;
    progLabel.textContent = 'MP4 kodekleri kontrol ediliyor...';

    try {
      if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
        throw new Error('Tarayıcı WebCodecs (H.264/AAC) desteklemiyor.');
      }
      const mod = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/build/mp4-muxer.mjs');
      const offline = new OfflineAudioContext(2, Math.ceil(state.duration*48000), 48000);
      scheduleAllAudio(offline, offline.destination, 0, state.duration, state.mix);
      const mixed = await offline.startRendering();

      const target = new mod.ArrayBufferTarget();
      const muxer = new mod.Muxer({
        target,
        video: { codec: 'avc', width: w, height: h },
        audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 },
        fastStart: 'in-memory'
      });

      const vEnc = new VideoEncoder({
        output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
        error: (e) => { throw e; }
      });
      const aEnc = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (e) => { throw e; }
      });

      vEnc.configure({ codec: 'avc1.4d002a', width: w, height: h, bitrate: w >= 1080 ? 5500000 : 2800000, framerate: 30 });
      aEnc.configure({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate: 48000, bitrate: 192000 });

      const left = mixed.getChannelData(0), right = mixed.getChannelData(1);
      for (let off = 0; off < mixed.length; off += 1024) {
        if (state.exportAbort.signal.aborted) throw new Error('İptal edildi.');
        const cnt = Math.min(1024, mixed.length - off);
        const pl = new Float32Array(cnt * 2);
        pl.set(left.subarray(off, off+cnt), 0);
        pl.set(right.subarray(off, off+cnt), cnt);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: cnt, numberOfChannels: 2, timestamp: Math.round((off/48000)*1e6), data: pl });
        aEnc.encode(ad); ad.close();
      }

      const offC = document.createElement('canvas'); offC.width = w; offC.height = h;
      const oCtx = offC.getContext('2d', { alpha: false });
      const totalF = Math.ceil(state.duration * 30);
      for (let i = 0; i < totalF; i++) {
        if (state.exportAbort.signal.aborted) throw new Error('İptal edildi.');
        renderFrameTo(oCtx, i / 30, w, h, false);
        const vf = new VideoFrame(offC, { timestamp: Math.round((i/30)*1e6), duration: Math.round((1/30)*1e6) });
        vEnc.encode(vf, { keyFrame: i % 60 === 0 }); vf.close();
        if (i % 15 === 0) {
          progBar.value = 15 + Math.round((i / totalF) * 80);
          progLabel.textContent = 'Kare ' + (i+1) + ' / ' + totalF;
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      await vEnc.flush(); await aEnc.flush();
      muxer.finalize();
      const blob = new Blob([target.buffer], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'vet-not-kumda-sessiz-tehlike-' + w + 'x' + h + '.mp4';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      progBar.value = 100; progLabel.textContent = 'MP4 indirildi.';
      setStatus('MP4 dışa aktarma tamamlandı (' + w + '×' + h + ', 30 fps).', false);
    } catch (err) {
      setStatus('MP4 dışa aktarma hatası: ' + (err.message || err), true);
    } finally {
      state.exportAbort = null;
    }
  }

  // Event wiring
  btnPlay.addEventListener('click', () => state.playing ? pausePlayback() : startPlayback());
  document.getElementById('btnRestart').addEventListener('click', () => { pausePlayback(); window.renderAt(0); });
  btnMute.addEventListener('click', () => {
    state.mix.muted = !state.mix.muted;
    btnMute.textContent = state.mix.muted ? 'Sesi Aç' : 'Sessiz';
    if (state.playing) startPlayback();
  });
  scrubber.addEventListener('input', (e) => seekTo(Number(e.target.value)));
  document.getElementById('rngNarVol').addEventListener('input', (e) => {
    state.mix.narrationVolume = Number(e.target.value);
    document.getElementById('lblNarVol').textContent = Math.round(state.mix.narrationVolume*100) + '%';
    if (state.playing) startPlayback();
  });
  document.getElementById('chkMusic').addEventListener('change', (e) => { state.mix.musicEnabled = e.target.checked; if (state.playing) startPlayback(); });
  document.getElementById('rngMusVol').addEventListener('input', (e) => {
    state.mix.musicVolume = Number(e.target.value);
    document.getElementById('lblMusVol').textContent = Math.round(state.mix.musicVolume*100) + '%';
    if (state.playing) startPlayback();
  });
  document.getElementById('chkSfx').addEventListener('change', (e) => { state.mix.sfxEnabled = e.target.checked; if (state.playing) startPlayback(); });
  document.getElementById('rngSfxVol').addEventListener('input', (e) => {
    state.mix.sfxVolume = Number(e.target.value);
    document.getElementById('lblSfxVol').textContent = Math.round(state.mix.sfxVolume*100) + '%';
    if (state.playing) startPlayback();
  });
  document.getElementById('chkSubs').addEventListener('change', (e) => { state.showSubtitles = e.target.checked; window.renderAt(state.currentTime); });
  document.getElementById('chkGuides').addEventListener('change', (e) => { state.showSafeGuides = e.target.checked; window.renderAt(state.currentTime); });

  document.getElementById('audioInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    pausePlayback();
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        state.audioDataUrl = reader.result;
        await loadAudioFromDataUrl(state.audioDataUrl, true);
      } catch (err) {
        setStatus('Ses dosyası okunamadı. Geçerli bir MP3, WAV veya M4A dosyası seçin.', true);
      }
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('btnDraftMp4').addEventListener('click', () => runMp4Export(720, 1280));
  document.getElementById('btnFullMp4').addEventListener('click', () => runMp4Export(1080, 1920));
  document.getElementById('btnCancelExport').addEventListener('click', () => { if (state.exportAbort) state.exportAbort.abort(); });
  document.getElementById('btnDownloadHtml').addEventListener('click', () => {
    const html = '<!DOCTYPE html>\\n' + document.documentElement.outerHTML;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'vet-not-kumda-sessiz-tehlike.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });

  // Init
  document.getElementById('chkSubs').checked = state.showSubtitles;
  loadAudioFromDataUrl(state.audioDataUrl, false).catch((err) => {
    setStatus('Ses yüklenirken hata oluştu: ' + (err.message || err), true);
  });
})();
</script>
</body>
</html>`;
}

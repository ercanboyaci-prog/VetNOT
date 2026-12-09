import { VET_NOT_PALETTE as P } from './brandPalette';
import {
  CANVAS_WIDTH,
  COMPOSITION_ZONES,
  MOBILE_SCALE_GUIDELINES,
  SHORTS_SAFE_AREA,
} from './sceneCompositionEngine';
import { classifyTurkishSemanticWord } from './turkishTextNormalizer';
import type { PhraseCue, SemanticWordRole, SubtitleAnimationMode, TextStyleSettings, WordTimestamp } from './types';

/**
 * Vet Not — Kinetic Subtitle Engine v3.0
 * - Preserves karaoke, reveal, and static modes.
 * - Default karaoke mode: 64–80 px auto-sized, max 2 lines, ~3–5 words/line.
 * - Active word in #FBBF24 gold capsule with #0B2F3A ink text & elastic spring pop.
 * - Normal text in #FFF8E6 cream.
 * - Turkish character safe, semantic phrase grouping, automatic overflow guard.
 * - Priority timing: ElevenLabs alignment / wordTimestamps -> fallback silence + Turkish syllable weight.
 */

const FONT_STACKS: Record<TextStyleSettings['fontPreset'], string> = {
  sans: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  rounded: 'ui-rounded, "Trebuchet MS", "Avenir Next", "Segoe UI", Verdana, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
};

/** Short Turkish connectors kept with adjacent words when grouping subtitle lines. */
const TR_GLUE_WORDS = new Set([
  've',
  'veya',
  'ile',
  'bir',
  'bu',
  'da',
  'de',
  'ki',
  'mi',
  'mı',
  'mu',
  'mü',
  'mi?',
  'mı?',
  'mu?',
  'mü?',
  'ya',
  'ise',
  'en',
  'çok',
  'için',
  'gibi',
  'ama',
]);

export interface WordSpan {
  word: string;
  /** Normalized progress within cue [0..1] */
  start: number;
  end: number;
  source: 'alignment' | 'syllable';
}

export interface SubtitleLayoutResult {
  fontSizePx: number;
  lines: Array<Array<{ word: string; idx: number; width: number }>>;
  overflowsSafeArea: boolean;
  boxWidth: number;
  boxHeight: number;
  timingSource: 'alignment' | 'syllable';
}

function clamp(v: number, mn = 0, mx = 1): number {
  return Math.max(mn, Math.min(mx, v));
}

function easeOutCubic(t: number): number {
  const x = clamp(t);
  return 1 - Math.pow(1 - x, 3);
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function countTurkishWordWeight(word: string): number {
  const vowels = (word.match(/[aeıioöuüAEIİOÖUÜ0-9]/g) || []).length;
  const syl = Math.max(1, vowels);
  const pause = /[.!?…]$/.test(word) ? 1.55 : /[,;:]$/.test(word) ? 1.15 : 0;
  return syl + pause;
}

/**
 * Resolves per-word normalized cue spans [0..1].
 * Prioritizes ElevenLabs word-level alignment timestamps when provided on the cue;
 * falls back cleanly to Turkish syllable + punctuation weighting.
 */
export function resolveWordSpans(
  text: string,
  cueStartSec: number,
  cueEndSec: number,
  wordTimestamps?: WordTimestamp[]
): WordSpan[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const cueDur = Math.max(0.05, cueEndSec - cueStartSec);

  if (wordTimestamps && wordTimestamps.length === words.length) {
    return words.map((word, i) => {
      const ts = wordTimestamps[i];
      const s = clamp((ts.start - cueStartSec) / cueDur, 0, 0.99);
      const e = clamp(Math.max(s + 0.015, (ts.end - cueStartSec) / cueDur), 0.01, 1);
      return { word, start: s, end: e, source: 'alignment' };
    });
  }

  const weights = words.map(countTurkishWordWeight);
  const totalW = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return words.map((word, i) => {
    const start = 0.015 + (acc / totalW) * 0.955;
    acc += weights[i];
    const end = 0.015 + (acc / totalW) * 0.955;
    return { word, start, end, source: 'syllable' };
  });
}

/**
 * Groups words into semantic, balanced lines targeting 3–5 words per line
 * without leaving trailing orphan Turkish connectors or breaking punctuation clusters.
 */
export function groupWordsIntoSemanticLines(
  words: string[],
  measureWord: (w: string) => number,
  spaceW: number,
  maxLineW: number,
  maxWordsPerLine = 4
): Array<Array<{ word: string; idx: number; width: number }>> {
  const items = words.map((word, idx) => ({ word, idx, width: measureWord(word) }));
  const lines: Array<Array<{ word: string; idx: number; width: number }>> = [];
  let cur: Array<{ word: string; idx: number; width: number }> = [];
  let curW = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const nextW = cur.length === 0 ? it.width : curW + spaceW + it.width;
    const prevEndsClause = cur.length >= 2 && /[,.;:!?]$/.test(cur[cur.length - 1].word);
    const exceedsWidth = cur.length > 0 && nextW > maxLineW;
    const exceedsCount = cur.length >= maxWordsPerLine;

    if (exceedsWidth || exceedsCount || prevEndsClause) {
      lines.push(cur);
      cur = [it];
      curW = it.width;
    } else {
      cur.push(it);
      curW = nextW;
    }
  }
  if (cur.length > 0) lines.push(cur);

  // Pull a trailing single short glue word from previous line if it fits cleanly
  for (let li = 0; li < lines.length - 1; li++) {
    const ln = lines[li];
    const nxt = lines[li + 1];
    if (ln.length >= 3 && nxt.length < maxWordsPerLine) {
      const last = ln[ln.length - 1];
      const lower = last.word.toLocaleLowerCase('tr-TR');
      if (TR_GLUE_WORDS.has(lower)) {
        const nxtW = nxt.reduce((s, x) => s + x.width, 0) + nxt.length * spaceW + last.width;
        if (nxtW <= maxLineW) {
          nxt.unshift(ln.pop()!);
        }
      }
    }
  }

  // Avoid single-word orphan page when previous line has >= 3 words and sharing fits
  for (let li = 1; li < lines.length; li++) {
    const prev = lines[li - 1];
    const curLn = lines[li];
    if (curLn.length === 1 && prev.length >= 3) {
      const moved = prev[prev.length - 1];
      const testW = moved.width + spaceW + curLn[0].width;
      if (testW <= maxLineW) {
        curLn.unshift(prev.pop()!);
      }
    }
  }

  return lines;
}

/**
 * Pure width estimator used by QualityControlEngine when no Canvas 2D context is present (Node CLI).
 */
export function estimateSubtitleOverflowInNode(cue: PhraseCue, textScale = 1.0): {
  estimatedFontPx: number;
  maxLineWidthPx: number;
  maxAllowedWidthPx: number;
  overflows: boolean;
  pageCount: number;
} {
  const words = cue.text.trim().split(/\s+/).filter(Boolean);
  const safeMaxW = COMPOSITION_ZONES.subtitleMaxWidth - 88; // inner card width
  const baseTarget = clamp(
    Math.round(70 * textScale),
    MOBILE_SCALE_GUIDELINES.minSubtitleFontPx,
    MOBILE_SCALE_GUIDELINES.maxSubtitleFontPx
  );

  // Try sizes from 74 down to 64 (and lower only if a single gigantic word requires it)
  let chosen = baseTarget;
  let maxW = 0;
  let pages = 1;
  for (let sz = chosen; sz >= 48; sz -= 2) {
    const charW = sz * 0.56;
    const spW = sz * 0.28 + 8;
    const lines = groupWordsIntoSemanticLines(words, (w) => w.length * charW, spW, safeMaxW, 4);
    const widest = Math.max(
      0,
      ...lines.map((ln) => ln.reduce((s, it) => s + it.width, 0) + Math.max(0, ln.length - 1) * spW)
    );
    chosen = sz;
    maxW = Math.round(widest);
    pages = Math.ceil(lines.length / 2);
    if (widest <= safeMaxW) break;
  }

  return {
    estimatedFontPx: chosen,
    maxLineWidthPx: maxW,
    maxAllowedWidthPx: safeMaxW,
    overflows: maxW > SHORTS_SAFE_AREA.width - 40,
    pageCount: pages,
  };
}

/**
 * Renders v3.0 kinetic subtitles OUTSIDE any virtual camera transform so text
 * always remains razor-sharp and locked inside the YouTube Shorts safe area.
 */
export function renderKineticSubtitles(
  ctx: CanvasRenderingContext2D,
  cue: PhraseCue,
  progress: number,
  textStyle: TextStyleSettings,
  isEndDisclaimer = false
): void {
  const words = cue.text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const animMode: SubtitleAnimationMode = textStyle.subtitleAnim ?? 'karaoke';
  const appearance = textStyle.subtitleAppearance ?? 'outlined';
  const isOutlined = appearance === 'outlined';
  const outlineWidth = clamp(
    textStyle.subtitleOutlineWidth ?? Math.round(70 * 0.26 * textStyle.textScale),
    8,
    30
  );
  const fontFamily = FONT_STACKS[textStyle.fontPreset ?? 'rounded'];
  const spans = resolveWordSpans(cue.text, cue.start, cue.end, cue.wordTimestamps);

  // Active word index
  let activeIdx = 0;
  for (let i = 0; i < spans.length; i++) {
    if (progress >= spans[i].start) activeIdx = i;
  }

  ctx.save();

  const innerMaxW = COMPOSITION_ZONES.subtitleMaxWidth - (isOutlined ? 56 : 76);
  // Auto-size karaoke/reveal between 64–80 px (compact slightly for static multi-line fallback if > 2 lines)
  const preferredSize =
    animMode === 'static'
      ? Math.round(clamp(54 * textStyle.textScale, 46, 66))
      : Math.round(
          clamp(
            (words.length <= 7 ? 74 : words.length <= 11 ? 68 : 64) * textStyle.textScale,
            MOBILE_SCALE_GUIDELINES.minSubtitleFontPx,
            MOBILE_SCALE_GUIDELINES.maxSubtitleFontPx
          )
        );

  let fontSize = preferredSize;
  let spaceW = 18;
  let allLines: Array<Array<{ word: string; idx: number; width: number }>> = [];

  for (let sz = preferredSize; sz >= 44; sz -= 2) {
    fontSize = sz;
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    spaceW = ctx.measureText(' ').width + (isOutlined ? 15 : 10);
    const candidate = groupWordsIntoSemanticLines(
      words,
      (w) => ctx.measureText(w).width,
      spaceW,
      innerMaxW,
      animMode === 'static' ? 5 : isOutlined ? 3 : 4
    );
    const widest = Math.max(
      0,
      ...candidate.map(
        (ln) => ln.reduce((s, it) => s + it.width, 0) + Math.max(0, ln.length - 1) * spaceW
      )
    );
    allLines = candidate;
    if (widest <= innerMaxW && (animMode !== 'static' || candidate.length <= 3)) {
      break;
    }
  }

  // Chunk into 2-line windows centered on active spoken word (max 2 lines)
  let visibleLines = allLines;
  if (allLines.length > 2) {
    let activeLineIdx = 0;
    for (let li = 0; li < allLines.length; li++) {
      if (allLines[li].some((item) => item.idx === activeIdx)) {
        activeLineIdx = li;
        break;
      }
    }
    const pageStart = Math.floor(activeLineIdx / 2) * 2;
    visibleLines = allLines.slice(pageStart, pageStart + 2);
  }

  ctx.font = `900 ${fontSize}px ${fontFamily}`;
  const lineH = Math.round(fontSize * (isOutlined ? 1.24 : 1.28));
  const padX = isOutlined ? 16 : 34;
  const padY = isOutlined ? 12 : 20;
  const lineWidths = visibleLines.map(
    (ln) => ln.reduce((s, it) => s + it.width, 0) + Math.max(0, ln.length - 1) * spaceW
  );
  const widestLine = Math.max(0, ...lineWidths);

  // Horizontal overflow safety guard inside SHORTS_SAFE_AREA
  const maxBoxW = SHORTS_SAFE_AREA.width - 16; // 952px
  const rawBoxW = widestLine + padX * 2 + 28;
  const boxW = Math.min(maxBoxW, Math.max(320, rawBoxW));
  const contentFitScale = widestLine > boxW - padX * 2 - 12 ? (boxW - padX * 2 - 12) / widestLine : 1;
  const boxH = visibleLines.length * lineH + padY * 2 + 6;

  // Keep subtitle centered in safe zone (no box fade-in/out so legibility stays crisp)
  const targetCenterY = isEndDisclaimer
    ? COMPOSITION_ZONES.subtitleDisclaimerY
    : isOutlined
      ? 1515
      : COMPOSITION_ZONES.subtitleCenterY;
  const clampedCenterY = clamp(
    targetCenterY,
    SHORTS_SAFE_AREA.top + boxH / 2 + 12,
    SHORTS_SAFE_AREA.bottom - boxH / 2 - 12
  );

  const x = (CANVAS_WIDTH - boxW) / 2;
  const y = clampedCenterY - boxH / 2;

  ctx.globalAlpha = 1;

  if (!isOutlined) {
    // Hard offset shadow + dark petrol brand capsule
    ctx.fillStyle = 'rgba(11, 47, 58, 0.34)';
    roundRectPath(ctx, x + 5, y + 7, boxW, boxH, 30);
    ctx.fill();

    ctx.fillStyle = 'rgba(11, 47, 58, 0.94)';
    roundRectPath(ctx, x, y, boxW, boxH, 30);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = P.cream;
    ctx.stroke();

    // Golden phrase progress accent bar along bottom inner edge
    if (animMode !== 'static') {
      const barPad = 32;
      const barFull = boxW - barPad * 2;
      const barW = Math.max(0, barFull * clamp(progress, 0, 1));
      ctx.fillStyle = 'rgba(255, 248, 230, 0.18)';
      roundRectPath(ctx, x + barPad, y + boxH - 11, barFull, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = P.gold;
      roundRectPath(ctx, x + barPad, y + boxH - 11, barW, 5, 2.5);
      ctx.fill();
    }
  }

  const drawOutlinedWord = (word: string, wx: number, wy: number, fillHex: string) => {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = '#14181F';
    ctx.lineWidth = Math.round(outlineWidth * (fontSize / 70));
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 4;
    ctx.strokeText(word, wx, wy);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = fillHex;
    ctx.fillText(word, wx, wy);
    ctx.restore();
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let li = 0; li < visibleLines.length; li++) {
    const ln = visibleLines[li];
    const lw = lineWidths[li];
    const rowCy = y + padY + li * lineH + lineH / 2 - 2;

    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, rowCy);
    if (contentFitScale < 1) {
      ctx.scale(contentFitScale, contentFitScale);
    }

    let cursorX = -lw / 2;
    for (const item of ln) {
      const wx = cursorX + item.width / 2;
      cursorX += item.width + spaceW;

      const sp = spans[item.idx];
      const wordP = clamp((progress - sp.start) / Math.max(0.015, sp.end - sp.start), 0, 1);
      const isSpoken = item.idx < activeIdx;
      const isActive = item.idx === activeIdx && animMode !== 'static';

      if (animMode === 'reveal' && item.idx > activeIdx) {
        continue;
      }

      if (isOutlined) {
        const role: SemanticWordRole =
          animMode === 'semanticKinetic'
            ? classifyTurkishSemanticWord(item.word, cue.sceneId)
            : 'normal';
        if (isActive) {
          const popT = clamp(wordP * 5.6, 0, 1);
          const spring = 1 + Math.sin(popT * Math.PI) * 0.068;
          const liftY = -Math.sin(popT * Math.PI) * 2.5;
          let activeColor = '#FACC15'; // Warm golden-yellow highlight matching reference video
          if (animMode === 'semanticKinetic') {
            if (role === 'clinicalDanger') activeColor = '#F87171';
            else if (role === 'positiveOutcome') activeColor = '#4ADE80';
          }
          ctx.save();
          ctx.translate(wx, liftY);
          ctx.scale(spring, spring);
          drawOutlinedWord(item.word, 0, 2, activeColor);
          ctx.restore();
        } else {
          let restColor = '#FFFFFF';
          if (animMode === 'semanticKinetic' && isSpoken) {
            if (role === 'clinicalDanger') restColor = '#FECACA';
            else if (role === 'positiveOutcome') restColor = '#DCFCE7';
          }
          drawOutlinedWord(item.word, wx, 2, restColor);
        }
        continue;
      }

      if (isActive) {
        if (animMode === 'semanticKinetic') {
          const role: SemanticWordRole = classifyTurkishSemanticWord(item.word, cue.sceneId);
          const isEmphasis =
            role === 'keyInfo' ||
            role === 'scientificTerm' ||
            role === 'positiveOutcome' ||
            role === 'clinicalDanger';
          const popT = clamp(wordP * 5.8, 0, 1);
          // Controlled micro-pop ONLY on meaningful words; connectors/helpers stay calm
          const spring = isEmphasis ? 1 + Math.sin(popT * Math.PI) * 0.055 : 1.0;
          const liftY = isEmphasis ? -Math.sin(popT * Math.PI) * 2.4 : 0;

          ctx.save();
          ctx.translate(wx, liftY);
          ctx.scale(spring, spring);

          const pillW = item.width + 24;
          const pillH = Math.round(fontSize * 1.1);

          if (role === 'clinicalDanger') {
            ctx.fillStyle = P.red;
            roundRectPath(ctx, -pillW / 2, -pillH / 2 + 1, pillW, pillH, 18);
            ctx.fill();
            ctx.fillStyle = P.cream;
          } else if (role === 'positiveOutcome') {
            ctx.fillStyle = P.mint;
            roundRectPath(ctx, -pillW / 2, -pillH / 2 + 1, pillW, pillH, 18);
            ctx.fill();
            ctx.fillStyle = P.ink;
          } else if (role === 'scientificTerm') {
            ctx.fillStyle = 'rgba(15, 118, 110, 0.92)';
            roundRectPath(ctx, -pillW / 2, -pillH / 2 + 1, pillW, pillH, 18);
            ctx.fill();
            ctx.fillStyle = P.gold;
            roundRectPath(ctx, -item.width / 2, pillH / 2 - 7, item.width, 4.5, 2.25);
            ctx.fill();
            ctx.fillStyle = P.cream;
          } else if (role === 'keyInfo') {
            ctx.fillStyle = P.gold;
            roundRectPath(ctx, -pillW / 2, -pillH / 2 + 1, pillW, pillH, 18);
            ctx.fill();
            ctx.fillStyle = P.ink;
          } else {
            // Connector / helper / normal word: subtle crisp underline instead of heavy capsule or bounce
            ctx.fillStyle = 'rgba(251, 191, 36, 0.72)';
            roundRectPath(ctx, -item.width / 2, Math.round(fontSize * 0.52), item.width, 4, 2);
            ctx.fill();
            ctx.fillStyle = P.cream;
          }
          ctx.fillText(item.word, 0, 2);
          ctx.restore();
        } else {
          // Short, subtle, crisp pop on active spoken word (karaoke / reveal preserved)
          const popT = clamp(wordP * 5.5, 0, 1);
          const spring = 1 + Math.sin(popT * Math.PI) * 0.065;
          const liftY = -Math.sin(popT * Math.PI) * 3.0;

          ctx.save();
          ctx.translate(wx, liftY);
          ctx.scale(spring, spring);

          if (animMode === 'karaoke') {
            const pillW = item.width + 26;
            const pillH = Math.round(fontSize * 1.12);
            ctx.fillStyle = P.gold;
            roundRectPath(ctx, -pillW / 2, -pillH / 2 + 1, pillW, pillH, 18);
            ctx.fill();
            ctx.fillStyle = P.ink;
          } else {
            ctx.fillStyle = P.gold;
          }
          ctx.fillText(item.word, 0, 2);
          ctx.restore();
        }
      } else {
        ctx.save();
        const role: SemanticWordRole =
          animMode === 'semanticKinetic'
            ? classifyTurkishSemanticWord(item.word, cue.sceneId)
            : 'normal';
        ctx.globalAlpha = animMode === 'static' ? 1 : isSpoken ? 0.98 : 0.88;
        if (animMode === 'semanticKinetic' && isSpoken && role === 'clinicalDanger') {
          ctx.fillStyle = '#FCA5A5';
        } else if (animMode === 'semanticKinetic' && isSpoken && role === 'positiveOutcome') {
          ctx.fillStyle = P.mint;
        } else {
          ctx.fillStyle = P.cream;
        }
        ctx.fillText(item.word, wx, 2);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  ctx.restore();
}

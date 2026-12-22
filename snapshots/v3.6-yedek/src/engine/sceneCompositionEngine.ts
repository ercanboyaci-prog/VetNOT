/**
 * Vet Not — Scene Composition Engine v3.0
 * Centralizes mobile-first YouTube Shorts (1080x1920) safe areas,
 * character scale guidelines, ground lines, and card/character overlap checks.
 */

export const CANVAS_WIDTH = 1080;
export const CANVAS_HEIGHT = 1920;
export const TARGET_FPS = 30;

export interface SafeAreaRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  /** Additional right margin occupied by YouTube Shorts like/comment/share buttons. */
  youtubeActionColumnX: number;
  /** Top boundary of YouTube Shorts bottom title/channel overlay. */
  youtubeBottomOverlayY: number;
}

export const SHORTS_SAFE_AREA: SafeAreaRect = {
  left: 56,
  right: 1024,
  top: 130,
  bottom: 1620,
  width: 968,
  height: 1490,
  youtubeActionColumnX: 936,
  youtubeBottomOverlayY: 1620,
};

/** Canonical vertical zones on the 1080x1920 frame for mobile-first readability. */
export const COMPOSITION_ZONES = {
  watermark: { x: 48, y: 120, w: 300, h: 90 },
  topHookBanner: { cx: 540, y: 245, maxW: 920 },
  heroCenterY: 900,
  heroStage: { top: 340, bottom: 1315, left: 64, right: 980 },
  groundLineDefault: 1265,
  groundLineCloseUp: 1300,
  subtitleCenterY: 1485,
  subtitleDisclaimerY: 1390,
  disclaimerCardY: 1515,
  subtitleMaxWidth: 910,
} as const;

export const MOBILE_SCALE_GUIDELINES = {
  minCatScaleStandard: 1.08,
  minCatScaleCloseUp: 1.28,
  minHumanScaleStandard: 0.92,
  minSubtitleFontPx: 64,
  maxSubtitleFontPx: 80,
} as const;

export interface BoundsRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function isInsideSafeArea(rect: BoundsRect, area: SafeAreaRect = SHORTS_SAFE_AREA): boolean {
  return (
    rect.x >= area.left &&
    rect.y >= area.top &&
    rect.x + rect.w <= area.right &&
    rect.y + rect.h <= area.bottom
  );
}

export function rectsOverlap(a: BoundsRect, b: BoundsRect, padding = 0): boolean {
  return !(
    a.x + a.w + padding <= b.x ||
    b.x + b.w + padding <= a.x ||
    a.y + a.h + padding <= b.y ||
    b.y + b.h + padding <= a.y
  );
}

export function clampRectToSafeArea(rect: BoundsRect, area: SafeAreaRect = SHORTS_SAFE_AREA): BoundsRect {
  const w = Math.min(rect.w, area.width);
  const h = Math.min(rect.h, area.height);
  const x = Math.max(area.left, Math.min(area.right - w, rect.x));
  const y = Math.max(area.top, Math.min(area.bottom - h, rect.y));
  return { x, y, w, h };
}

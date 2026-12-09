// The Websites index (docs/superpowers/specs/2026-12-09-websites-index-design.md): a site's row text, the
// desktop columns, the open row's settled top, the window's glide and the list's glides. Pure:
// home/index-view.js draws and moves what these functions plan.

// The soft in-out curve, cubic-bezier(.65,0,.35,1), for motion driven from script (the list's glides).
export const SOFT = 'cubic-bezier(.65,0,.35,1)';
export const soft = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// ---------- a row ----------
// "Fysio Jaap: Brand, Website & SEO" -> { client: 'Fysio Jaap', work: 'Brand, Website & SEO' }.
export function clientWork(subtitle) {
  const s = String(subtitle ?? ''), i = s.indexOf(': ');
  return i < 0 ? { client: s, work: '' } : { client: s.slice(0, i), work: s.slice(i + 2) };
}

// "https://www.burnout-help.nl/" -> "burnout-help.nl".
export function domainOf(url) {
  return String(url ?? '').replace(/^[a-z][a-z\d+.-]*:\/\//i, '').replace(/^www\./i, '').replace(/[/?#].*$/, '');
}

export const number = (i) => String(i + 1).padStart(2, '0');

// ---------- the desktop columns (3.1, 3.7) ----------
// W x H: the stage at rest (the Explore rail narrows it as it opens, which narrows the window only);
// vw: the window's width. The list is 500 px or 40% of the stage, the gap 60 px (40 px in windows
// under 1100 px), the window the rest at 16:10, capped so that it and its result line fit the stage:
// the page itself never scrolls for the window. chrome: the bar and the result line with its gap, as
// measured on the page (the constants are their heights in Nunito).
export const LIST = 500, LIST_SHARE = 0.4, GAP = 60, GAP_NARROW = 40, NARROW = 1100;
export const TOP = 48, TOP_SHORT = 28, SHORT = 640;      // the list's header and the window's top under the stage's top
export const BAR = 30, UNDER = 24, RESULT = 51, FOOT = 16; // the window's bar, the result line (its gap, height) and room under it
export function indexGeom({ W, H, vw = W, chrome = BAR + UNDER + RESULT }) {
  const L = Math.min(LIST, Math.round(LIST_SHARE * W));
  const G = vw < NARROW ? GAP_NARROW : GAP;
  const T = H < SHORT ? TOP_SHORT : TOP;
  const cap = (H - T - chrome - FOOT) * 1.6;
  return { L, G, T, win: Math.max(0, Math.floor(Math.min(W - L - G, cap))) };
}

// Phones: the window's screen is 16:10, or 2:1 where the stage is under 600 px tall (4.1).
export const PHONE_SHORT = 600;

// ---------- the open row (3.2) ----------
// The open row's top once the list has settled: only that row open, so above it only closed rows.
// closed: each row's height without its open text; start: the first row's top.
export function openTop(closed, i, start = 0) {
  let y = start;
  for (let j = 0; j < i; j++) y += closed[j];
  return y;
}

// ---------- the window at rest (3.4) ----------
// The glide down a full-page capture of ratio h / w in a screen W wide (16:10 unless H is given):
// the smaller of (page - screen) and 3.5 screens, at about 140 px/s, 6 to 14 s. `share`: the distance
// as a part of the page's height, so the glide is a translateY(-share * 100%) that follows a resize.
export const GLIDE_SCREENS = 3.5, GLIDE_SPEED = 140, GLIDE_MIN = 6, GLIDE_MAX = 14;
export function glidePlan(ratio, W, H = W / 1.6) {
  const page = W * ratio, dist = Math.max(0, Math.min(page - H, GLIDE_SCREENS * H));
  return { dist, dur: Math.min(GLIDE_MAX, Math.max(GLIDE_MIN, dist / GLIDE_SPEED)), share: page > 0 ? dist / page : 0 };
}

// ---------- the list's glides ----------
// Keys (3.5): the scroll that keeps a row (top, height h) in view, at least 40 px from the top and 96 px
// from the bottom of a view vh tall at scroll y; its top wins when it cannot have both. null: in view.
export const KEEP_TOP = 40, KEEP_BOTTOM = 96;
export function revealTarget({ top, h, y, vh, max = Infinity }) {
  let to = null;
  if (top < y + KEEP_TOP) to = top - KEEP_TOP;
  else if (top + h > y + vh - KEEP_BOTTOM) to = Math.min(top - KEEP_TOP, top + h - vh + KEEP_BOTTOM);
  if (to === null) return null;
  to = Math.max(0, Math.min(max, to));
  return Math.abs(to - y) < 1 ? null : to;
}

// Phone taps (4.3): the tapped row's top glides to the top of the list tile, unless it is already in
// the tile's upper 30%. null: it stays.
export const TAP_ZONE = 0.3;
export function tapTarget({ top, y, vh, max = Infinity }) {
  const v = top - y;
  if (v >= 0 && v <= vh * TAP_ZONE) return null;
  const to = Math.max(0, Math.min(max, top));
  return Math.abs(to - y) < 1 ? null : to;
}

// The About page's numbers (docs/superpowers/specs/2026-12-09-about-page-experience-design.md): which layout a
// stage gets (5.8), the essay box's width at rest (5.1), the chapter you are reading (5.3), where a dot scrolls to
// (5.2) and the mail Contact me opens (5.7). Pure: home/about-view.js applies them. Nothing here touches the DOM.

export const STACK_H = 480;      // a stage shorter than this stacks (Photography's phone switch, home/tess.js)
export const STACK_W = 940;      // a stage narrower than this stacks: about 420 px for the box, 450 for the drawing
export const BOX_MAX = 640, BOX_SHARE = 0.46, INSET = 28;
export const FOCUS_LINE = 0.4;   // a chapter is current once its top has passed 40% of the essay's height
export const DOT_AT = 0.12;      // a dot scrolls its chapter to 12% from the essay's top
export const LEAD = 450;         // the text comes into focus first; the drawing follows this many ms later

// The stacked layout (the drawing on top, the essay below): phones, short stages, upright stages, and stages too
// narrow for the box and the drawing side by side. W and H: the stage at rest (the Explore rail closed).
export const aboutStacked = ({ W, H, narrow = false }) => narrow || H < STACK_H || W < H || W < STACK_W;

// The box's width at rest, in px: it keeps it while the Explore rail narrows the stage, so the essay never re-wraps.
export const boxWidth = (W) => Math.round(Math.min(BOX_SHARE * W, BOX_MAX));

// tops: each chapter's top minus the essay's visible top, in order. Chapter 1 at the start, the ask at the end.
export function currentChapter(tops, viewH, atEnd) {
  if (atEnd) return tops.length;
  let k = 1;
  tops.forEach((t, i) => { if (t <= FOCUS_LINE * viewH) k = i + 1; });
  return k;
}

export const dotTop = (offsetTop, viewH) => Math.max(0, offsetTop - viewH * DOT_AT);

// The keys the essay takes on About (5.7); null for any other key (Esc, F, M stay the app's). With the focus in the
// essay they scroll it natively; on a button or link of the essay's box Space and Enter press it and the scroll keys
// scroll the essay; on the site's own controls (top bar, Explore, trail) Space, Enter and the side arrows stay theirs
// and the scroll keys scroll the essay; with nothing focused the scroll keys and Space scroll it, the rest do nothing.
// where: 'essay', 'control' (the box's), 'chrome' (the site's) or 'outside' (nothing focused).
// Returns null, { native }, { none }, { by: px } or { to: 'top' | 'bottom' }.
const STEP = 40, PAGE = 0.9;
export function essayKey(key, where, viewH) {
  const scroll = { ArrowDown: { by: STEP }, ArrowUp: { by: -STEP }, PageDown: { by: PAGE * viewH }, PageUp: { by: -PAGE * viewH },
    Home: { to: 'top' }, End: { to: 'bottom' } }[key];
  const press = key === ' ' || key === 'Enter', side = key === 'ArrowLeft' || key === 'ArrowRight';
  if (!scroll && !press && !side) return null;
  if (where === 'essay') return { native: true };
  if (where === 'control') return scroll || { native: true };
  if (where === 'chrome') return scroll || null;
  if (key === ' ') return { by: PAGE * viewH };
  return scroll || { none: true };
}

// A wheel over the drawing, in px for the essay (lines and pages as the browser counts them); null for a sideways
// swipe (the browser's back and forward) and a pinch zoom (ctrl), which stay the browser's.
export function wheelPx(e, viewH) {
  if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return null;
  return e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * viewH : e.deltaY;
}

// The site's mailto link as served (Cloudflare may rewrite it after load), with the subject and the body.
export function mailtoHref(href, { subject, body }) {
  const to = String(href || 'mailto:').split('?')[0];
  return `${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.join('\r\n'))}`;
}

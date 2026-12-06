// The Explore rail (docs/superpowers/specs/2026-12-06-explore-rail-design.md): on desktop the
// column on the right is a dot per item at rest, and a teal dash where you are. Pointing at it or
// at the menu button, Tab, a tap or M opens it: the pictures make room and the labels unroll to the
// left of their dots. The numbers are the approved mockup's
// (2026-12-06-explore-rail-styles-reference.html, style 3 "Labels from dots", 1 s).
// The column's markup stays render.js's; home.css draws the rail from the custom properties set here.

import { ease2 } from './trail.js';

// The pictures' right edge at rest (the menu button's left edge) and open; the open rail's strip.
export const REST = 62, OPEN = 240, ZONE = 252;
export const OPEN_AFTER = 120, CLOSE_AFTER = 500;  // the history trail's hover delays
const W_HOVER = 9 / 1.3, W_MOVE = 9;               // the trail's speeds: opening on hover, the dash's slide (1 s)
const LAG = 0.035;                                 // each item unrolls this much later than the one above it

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const lerp = (a, b, t) => a + (b - a) * t;

// How far item j of n has unrolled with the rail o open: top to bottom, the last done at o = 1.
export function unrolled(o, j, n) {
  const lag = n > 1 ? Math.min(LAG, 0.5 / (n - 1)) : 0;
  return clamp01((o - j * lag) / (1 - (n - 1) * lag));
}
export const labelAlpha = (e) => clamp01(e * 1.6 - 0.2);   // a label fades in as it unrolls
export const edge = (o) => lerp(REST, OPEN, o);              // the pictures' right edge, in px from the window's

// Whether a pointer at (x, y) is on the rail: the right strip, as wide as the rail has opened,
// from just above the pictures' top to just below their bottom (never the history trail's bar).
export function onRail(x, y, o, { width, top, bottom }) {
  return x >= width - lerp(REST, ZONE, o) && y >= top - 12 && y <= bottom + 8;
}

// The rail is open when kept open (the button, M, a tap), pointed at or holding keyboard focus.
export const wants = ({ kept, hover, focus }) => !!(kept || hover || focus);

// The menu button's glyph: a panel whose divider moves left as the rail opens, its column filling teal.
export const divider = (o) => lerp(15.5, 12.5, o);

export function mountRail({ nav, button, stage, blocked = () => false, phone = '(max-width: 760px)' }) {
  const phoneQuery = matchMedia(phone);
  const isPhone = () => phoneQuery.matches;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const O = { o: 0, o1: 0, vo: 0, vo1: 0 };            // how far open, 0 to 1
  const M = { y: 0, y1: 0, vy: 0, vy1: 0, ty: 0, on: false };   // the teal dash
  let kept = false, keptBy = '', hover = false, focus = false, open = false, timer = 0;

  const mark = document.createElement('i');
  mark.className = 'rail-mark';
  mark.setAttribute('aria-hidden', 'true');
  const fill = button.querySelector('.rail-fill'), line = button.querySelector('.rail-line');

  // ---------- open or closed ----------
  // A change waits the trail's delays, except a kept rail, a key and keyboard focus: at once.
  function want(now = false) {
    const w = !isPhone() && wants({ kept, hover, focus });
    clearTimeout(timer); timer = 0;
    if (w === open) return;
    const set = () => { timer = 0; open = w; button.setAttribute('aria-expanded', String(open)); kick(); };
    if (now) set(); else timer = setTimeout(set, w ? OPEN_AFTER : CLOSE_AFTER);
  }
  function keep(v, by = 'mouse') { kept = v; keptBy = v ? by : ''; want(true); }

  // ---------- pointer, touch, focus ----------
  let box = { top: 0, bottom: 0 };
  const measure = () => { const r = stage.getBoundingClientRect(); box = { top: r.top, bottom: r.bottom }; };
  const width = () => document.documentElement.clientWidth;
  // While the loader, the lightbox or the phone list covers the page, the rail keeps its state:
  // the pictures never move under them (the loader measures the tiles it lands on).
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || blocked()) return;
    const on = !isPhone() && (button.contains(e.target) || onRail(e.clientX, e.clientY, O.o, { width: width(), ...box }));
    if (on !== hover) { hover = on; want(); }
  }, { passive: true });
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget && hover && !blocked()) { hover = false; want(); } });   // out of the window
  // Touch has no hover: a tap on the strip keeps the rail open, a tap elsewhere lets it close.
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || isPhone() || blocked()) return;
    if (button.contains(e.target) || (open && nav.contains(e.target))) return;
    if (onRail(e.clientX, e.clientY, 0, { width: width(), ...box })) keep(true, 'touch');
    else if (kept && keptBy === 'touch') keep(false);
  }, { passive: true });
  let pressedBy = 'mouse';
  button.addEventListener('pointerdown', (e) => { pressedBy = e.pointerType; });
  button.addEventListener('click', () => { keep(!kept, pressedBy === 'touch' ? 'touch' : 'mouse'); pressedBy = 'mouse'; });
  // Keyboard focus opens the rail at once; the focus a click leaves on a link does not hold it open.
  nav.addEventListener('focusin', (e) => { focus = e.target.matches(':focus-visible'); want(focus); });
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) { focus = false; want(); } });

  // ---------- the items: render.js replaces them on every view ----------
  let items = [];
  function target() {
    const on = nav.querySelector('.pill.on');
    if (!on) { M.on = false; return; }
    const y = on.offsetTop + on.offsetHeight / 2 - 1;
    if (!M.on) Object.assign(M, { y, y1: y, vy: 0, vy1: 0 });   // where there was none: in place, no slide
    M.on = true; M.ty = y;
  }
  function sync() {
    items = [...nav.querySelectorAll('.pill')];
    nav.append(mark);
    target();
    draw();
    kick();
  }
  new MutationObserver(() => { if (nav.lastElementChild !== mark) sync(); }).observe(nav, { childList: true });

  // ---------- drawing and motion ----------
  function draw() {
    const o = clamp01(O.o);
    stage.style.right = isPhone() || o === 0 ? '' : `${edge(o).toFixed(2)}px`;   // at rest home.css's --right
    nav.style.setProperty('--o', o.toFixed(3));
    nav.classList.toggle('live', o > 0.6);
    items.forEach((el, j) => {
      const e = unrolled(o, j, items.length);
      el.style.setProperty('--e', e.toFixed(3));
      el.style.setProperty('--t', labelAlpha(e).toFixed(3));
    });
    mark.style.transform = `translateY(${M.y.toFixed(2)}px)`;
    mark.style.opacity = M.on ? '1' : '0';
    const x = divider(o);
    if (line) line.setAttribute('d', `M${x.toFixed(2)} 5v14`);
    if (fill) { fill.setAttribute('x', x.toFixed(2)); fill.setAttribute('width', (20.5 - x).toFixed(2)); fill.setAttribute('opacity', (0.85 * o).toFixed(3)); }
  }
  const near = (a, b) => Math.abs(a - b) < 0.002;
  function moving(to) {
    if (!near(O.o, to) || !near(O.o1, to) || Math.abs(O.vo) > 0.005) return true;
    return M.on && (Math.abs(M.y - M.ty) > 0.05 || Math.abs(M.y1 - M.ty) > 0.05 || Math.abs(M.vy) > 0.05);
  }
  function snap(to) {
    Object.assign(O, { o: to, o1: to, vo: 0, vo1: 0 });
    if (M.on) Object.assign(M, { y: M.ty, y1: M.ty, vy: 0, vy1: 0 });
  }
  let raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden) return;   // paused; visibilitychange starts it again
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    const to = open && !isPhone() ? 1 : 0;
    if (reduced()) snap(to);
    else { ease2(O, 'o', to, dt, W_HOVER); if (M.on) ease2(M, 'y', M.ty, dt, W_MOVE); }
    if (moving(to)) { draw(); raf = requestAnimationFrame(frame); } else { snap(to); draw(); }   // land exactly
  }
  function kick() {
    if (raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  // The dash moved by a new layout, not by a pick: in place, no slide.
  function settleMark() {
    target();
    if (M.on) Object.assign(M, { y: M.ty, y1: M.ty, vy: 0, vy1: 0 });
    draw();
  }
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { measure(); settleMark(); });
  phoneQuery.addEventListener('change', () => {
    kept = false; hover = false; focus = false; clearTimeout(timer); timer = 0; open = false;
    button.setAttribute('aria-expanded', 'false');
    snap(0); measure(); settleMark();
  });
  if (document.fonts) document.fonts.ready.then(settleMark);   // the rows' heights in Nunito

  measure();
  sync();
  return {
    toggle() { keep(!kept, 'key'); },
    close() { keep(false); },
    kept: () => kept,
    isOpen: () => open,
  };
}

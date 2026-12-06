// The lightbox (spec 5.3, 9.6, 10): a modal dialog over the page. Esc closes, Left and Right step
// (wrapping), Tab stays inside, the rest of the page is inert while it is open, and focus returns
// to the tile it was opened from. The route never changes; a route change closes it (app.js).
// One item: no Previous and Next, Tab stays on Close. The caption is a polite live region, so a
// screen reader hears each step.

import { UI } from './content.js';

// The index after stepping by d (1 or -1) through n items, wrapping at both ends.
export const stepIndex = (i, d, n) => (i + d + n) % n;

// "3 of 12. Urban": the 1-based place, then the sub when there is one.
export const captionLine = (i, n, sub) => `${i + 1} of ${n}${sub ? `. ${sub}` : ''}`;

let box = null;        // the dialog element while open
let state = null;      // { items, index, returnTo }
let inerted = [];      // the page's elements this lightbox made inert

export const isLightboxOpen = () => box !== null;

function button(cls, text) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `pill ${cls}`;
  b.textContent = text;
  return b;
}

function show() {
  const it = state.items[state.index];
  const img = document.createElement('img');   // a fresh element restarts the entrance
  img.alt = it.title;
  img.draggable = false;
  img.addEventListener('error', () => { img.hidden = true; });   // no broken-image icon
  img.src = it.src;
  const old = box.querySelector('img');
  if (old) old.replaceWith(img); else box.querySelector('.lbcap').before(img);
  const cap = box.querySelector('.lbcap');
  const b = document.createElement('b');
  const span = document.createElement('span');
  b.textContent = it.title;
  span.textContent = captionLine(state.index, state.items.length, it.sub);
  cap.replaceChildren(b, span);
  box.setAttribute('aria-label', it.title);
}

function step(d) {
  if (state.items.length < 2) return;
  state.index = stepIndex(state.index, d, state.items.length);
  show();
}

function onKeydown(e) {
  // A held Enter or Space opened the lightbox from a tile: its repeats must not press Close.
  if ((e.key === 'Enter' || e.key === ' ') && e.repeat) e.preventDefault();
  else if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'Tab') {
    const ring = [...box.querySelectorAll('button:not([hidden])')];
    const at = ring.indexOf(document.activeElement);
    e.preventDefault();
    ring[(at + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus();
  }
}

export function openLightbox(items, index, returnTo) {
  if (box || !items || !items.length) return;
  state = { items, index: Math.min(Math.max(index | 0, 0), items.length - 1), returnTo };
  box = document.createElement('div');
  box.className = 'lightbox on';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const close = button('close', UI.close);
  const prev = button('nav prev', UI.previous);
  const next = button('nav next', UI.nextPhoto);
  prev.hidden = next.hidden = items.length < 2;
  const cap = document.createElement('div');
  cap.className = 'lbcap';
  cap.setAttribute('aria-live', 'polite');
  box.append(close, prev, next, cap);
  close.addEventListener('click', closeLightbox);
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  box.addEventListener('click', (e) => { if (e.target === box) closeLightbox(); });
  show();
  inerted = [...document.body.children].filter((el) => !el.inert && el.tagName !== 'SCRIPT');
  for (const el of inerted) el.inert = true;
  document.body.append(box);
  document.addEventListener('keydown', onKeydown);
  close.focus({ preventScroll: true });
}

export function closeLightbox() {
  if (!box) return;
  document.removeEventListener('keydown', onKeydown);
  box.remove();
  for (const el of inerted) el.inert = false;
  const back = state.returnTo;
  box = null;
  state = null;
  inerted = [];
  if (back && back.isConnected) back.focus({ preventScroll: true });
}

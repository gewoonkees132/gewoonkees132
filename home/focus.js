// Visual focus (spec 6.2): the focused tile in color and lifted, its picture drifting, the others
// gray, its label in the caption. Hover and focusin move it; arrow keys move real focus with it
// among the picture tiles (spec 10). Text tiles are reached with Tab.

import { nearest } from './layout.js';
import { setCaption } from './render.js';

const $ = (id) => document.getElementById(id);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pictures = () => [...$('stage').querySelectorAll('.tile:not(.flat)')];
// Layout boxes in the stage's scroll space (no transforms, so the lift and the entrance do not count).
const box = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });

let current = null;   // the tile with the visual focus

// The tile with the visual focus, if it is still on the stage.
export function focusedTile() {
  return current && current.isConnected ? current : null;
}

// Scroll the tile's screen into view; on a phone, where a screen can be taller than the stage, the tile.
function bringIntoView(el) {
  const stage = $('stage'), page = el.closest('.page'), top = stage.scrollTop, h = stage.clientHeight;
  let to = null;
  if (page && page.offsetHeight <= h + 1) { if (Math.abs(page.offsetTop - top) > 4) to = page.offsetTop; }
  else if (el.offsetTop < top) to = el.offsetTop;
  else if (el.offsetTop + el.offsetHeight > top + h) to = el.offsetTop + el.offsetHeight - h;
  if (to !== null) stage.scrollTo({ top: to, behavior: reduced() ? 'auto' : 'smooth' });
}

export function setFocus(el, { quiet = false } = {}) {
  const stage = $('stage');
  if (!el || !stage.contains(el)) return;
  if (current && current !== el) current.classList.remove('focus');
  current = el;
  el.classList.add('focus');
  stage.classList.add('has-focus');
  setCaption(el._tile);
  if (!quiet) bringIntoView(el);
}

// Spatial move from the visual focus (a text tile too, after Tab); with none yet, the first picture.
export function moveFocus(key) {
  const tiles = pictures();
  if (!tiles.length) return;
  const from = focusedTile();
  let to = tiles[0];
  if (from) {
    const list = tiles.includes(from) ? tiles : [...tiles, from];
    const i = nearest(list.map(box), list.indexOf(from), key);
    if (i < 0) return;
    to = list[i];
  }
  setFocus(to);
  to.focus({ preventScroll: true });
}

// After a navigation: the first picture tile gets real and visual focus (spec 10).
export function focusFirst() {
  const el = pictures()[0];
  if (!el) return;
  setFocus(el, { quiet: true });
  el.focus({ preventScroll: true });
}

// Hover (picture tiles, as in the draft) and focusin (any tile) move the visual focus. Called once.
// Hover listens to mousemove, not mouseover: a scroll or a new view under a resting pointer fires
// mouseover too, which would take the visual focus away from the tile the arrow keys chose.
let tracking = false;
export function trackFocus() {
  if (tracking) return;
  tracking = true;
  const stage = $('stage');
  stage.addEventListener('mousemove', (e) => {
    const t = e.target.closest('.tile');
    if (t && !t.classList.contains('flat') && t !== current) setFocus(t, { quiet: true });
  });
  stage.addEventListener('focusin', (e) => {
    const t = e.target.closest('.tile');
    if (t && t !== current) setFocus(t);
  });
}

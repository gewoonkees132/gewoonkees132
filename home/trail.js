// The history trail (docs/superpowers/specs/2026-12-06-history-trail-design.md): where the visitor
// has been in this tab, at the bottom right on desktop and as a list behind the K on phones.
// The model below is pure (node tests in home/test/trail.test.mjs); the view comes after it.
//
// A model: { v: 1, origin: 'k' | 'link', asked, prefix, seq, cur, entries }, one entry per history
// entry of this visit: { id, hash, label, name, hidden, gap }. Ids are the prefix and a number. The app tags each history entry with its
// entry's id in history.state.kl, so Back and Forward find their entry again.

import { UI } from './content.js';
import { isHome } from './visit.js';

export const KEY = 'kl-trail', MAX = 5, CUT = 20;

// A label of at most `max` characters stays; a longer one is cut at a word, with "...".
export function cut(label, max = CUT) {
  const s = String(label ?? '');
  if (s.length <= max) return s;
  const i = s.slice(0, max + 1).lastIndexOf(' ');
  return (i > 0 ? s.slice(0, i) : s.slice(0, max)).replace(/[\s:,;.-]+$/, '') + '...';
}

// A new tab's trail. How the visitor got here is decided once, at the tab's first page: the bare
// homepage (the loader, a skip, or a returning visitor) is the K, any other page a shared link.
export function createTrail(hash, prefix = 'e') {
  const origin = isHome(hash) ? 'k' : 'link';
  return { v: 1, origin, asked: origin === 'k', prefix, seq: 0, cur: -1, entries: [] };
}

// An id this trail made (and may have dropped as a page ahead), not one of another document's.
function ownId(model, id) {
  const prefix = model.prefix ?? 'e', n = id.slice(prefix.length);
  return id.startsWith(prefix) && /^\d+$/.test(n) && +n <= model.seq;
}

// The browser landed on an entry. `fresh`: false inside one document, 'reload', or 'other' (this
// document was entered from another one: a link, Back or Forward, a bfcache return). A known id
// becomes current; coming back from another document, the pages ahead are gone (the browser
// dropped them if the visitor left by a link). Anything else is a new entry after the current
// one, the later ones dropped as the browser drops Forward. A gap the history cannot step across
// comes before an entry that opens a new document after earlier ones, and before an entry tagged
// by another document (sessionStorage blocked, or tagged before the app started): its place in
// the browser's history is unknown.
export function landed(model, { id, hash, label, name }, { hidden = false, fresh = false } = {}) {
  const at = id ? model.entries.findIndex((e) => e.id === id) : -1;
  if (at >= 0) {
    const entries = model.entries.slice(0, fresh === 'other' ? at + 1 : undefined)
      .map((e, i) => (i === at ? { ...e, hash, label, name, hidden } : e));
    return { model: { ...model, entries, cur: at }, id };
  }
  const seq = id ? model.seq : model.seq + 1;
  const tag = id || `${model.prefix ?? 'e'}${seq}`;
  const kept = model.entries.slice(0, model.cur + 1);
  const gap = model.entries.length > 0 && (!!fresh || (!!id && !ownId(model, id)));
  const entry = { id: tag, hash, label, name, hidden, gap };
  return { model: { ...model, seq, entries: [...kept, entry], cur: kept.length }, id: tag };
}

// The loader opened: from now on it asks what the visitor wants to see next.
export function opened(model) {
  return { ...model, asked: true };
}

export function question(model) {
  return model.asked ? UI.ask.next : UI.ask.first;
}

// The entries the visitor saw, oldest first.
export function items(model) {
  return model.entries.map((e, index) => ({ e, index })).filter(({ e }) => !e.hidden)
    .map(({ e, index }, k) => ({
      id: e.id, index, hash: e.hash, label: cut(e.label), name: e.name,
      current: index === model.cur, ahead: index > model.cur, first: k === 0,
    }));
}

// At most `max` pages, the newest normally; stepping back past them shifts the window to keep the
// current page in view.
export function windowOf(count, cur, max = MAX) {
  const start = Math.max(0, Math.min(cur, count - max));
  const end = Math.min(count, start + max);
  return { start, end, before: start, after: count - end };
}

// The desktop bar, left to right: the K, +n (to the newest hidden earlier page), the pages, +n
// (to the oldest hidden later page).
export function barItems(model, max = MAX) {
  const list = items(model);
  const at = list.findIndex((it) => it.current);
  const w = windowOf(list.length, at >= 0 ? at : list.length - 1, max);
  const more = (key, it, n) => ({ key, kind: 'more', n, to: it.index, hash: it.hash });
  return [
    { key: 'origin', kind: 'origin', glyph: model.origin },
    ...(w.before ? [more('before', list[w.start - 1], w.before)] : []),
    ...list.slice(w.start, w.end).map((it) => ({
      key: it.id, kind: 'page', label: it.label, name: it.name, hash: it.hash, to: it.index, current: it.current, ahead: it.ahead,
    })),
    ...(w.after ? [more('after', list[w.end], w.after)] : []),
  ];
}

// A click on an entry: Back or Forward that many steps, or, across an entry that came in from
// outside this document (where the steps are unknown), that page as a new entry.
export function moveTo(model, index) {
  const { cur, entries } = model;
  if (index === cur || !entries[index]) return null;
  const lo = Math.min(index, cur), hi = Math.max(index, cur);
  if (entries.slice(lo + 1, hi + 1).some((e) => e.gap)) return { hash: entries[index].hash };
  return { go: index - cur };
}

const valid = (m) => m && m.v === 1 && (m.origin === 'k' || m.origin === 'link') && Array.isArray(m.entries)
  && (m.prefix === undefined || typeof m.prefix === 'string')
  && m.entries.every((e) => e && typeof e.id === 'string' && typeof e.hash === 'string')
  && Number.isInteger(m.cur) && m.cur >= -1 && m.cur < m.entries.length;

// The trail lasts for the browser tab (sessionStorage); anything unreadable starts fresh.
export function loadTrail(storage, hash, prefix = 'e') {
  try {
    const m = JSON.parse(storage.getItem(KEY));
    if (valid(m)) return m;
  } catch { /* blocked or unreadable */ }
  return createTrail(hash, prefix);
}

export function saveTrail(storage, model) {
  try { storage.setItem(KEY, JSON.stringify(model)); } catch { /* blocked: the trail lives in this document only */ }
}

// Two critically damped stages in a row: a soft start and a soft landing, never an overshoot
// (the reference's ease2, verbatim).
export function ease2(o, k, target, dt, w) {
  const a1 = w * w * (target - o[k + '1']) - 2 * w * o['v' + k + '1']; o['v' + k + '1'] += a1 * dt; o[k + '1'] += o['v' + k + '1'] * dt;
  const a = w * w * (o[k + '1'] - o[k]) - 2 * w * o['v' + k]; o['v' + k] += a * dt; o[k] += o['v' + k] * dt;
}

/* ---------- The view: the desktop bar (spec 5) ---------- */
// The reference's numbers (docs/superpowers/specs/2026-12-06-history-trail-reference.html, Kees's
// settings: the whole bar parts, the marker slides, 1 s).
const H = 34, R = 11, PADX = 15, TW = 900, T = 1, NECK = 36, HIT = 14;
const W_MOVE = 9 / T, W_HOVER = 9 / 1.3, HV_TAU = 0.3, OPEN_AFTER = 120, CLOSE_AFTER = 500;
const COUNT_GAP = 16, CAPTION_MIN = 240;   // the count sits 16 px left of the bar; the caption keeps 240 px
const TEAL = '#0E8192';
const K_GLYPH = `<svg class="kg" viewBox="0 0 52.16 61.46" fill="${TEAL}" aria-hidden="true" focusable="false"><path d="M18.5,23.97c9.94-.87,12.45-15.95,23.11-22.78,2.99-1.92,7.08-1.36,9.21,1.49,2.39,3.21,1.49,7.7-1.84,9.76-4.18,2.58-11.25,7.98-14.79,11.49-3.53,3.52-3.53,5.16-3.53,6.8s0,3.28,3.53,6.79c3.47,3.46,10.36,8.73,14.57,11.36,3.08,1.92,4.33,5.95,2.56,9.12-1.88,3.37-6.16,4.46-9.41,2.46-10.81-6.67-13.33-21.8-23.13-22.94-.68-.08-1.19-.64-1.19-1.33v-11.23c0-.52.39-.95.91-1Z"/><rect width="13.44" height="61.46" rx="3.66"/></svg>`;
const LINK_GLYPH = `<svg class="kg" viewBox="0 0 24 24" fill="none" stroke="${TEAL}" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>`;
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inOut = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A rounded rect, its corners never wider than half of it.
function rr(x, w, y, h, rad) {
  if (w < 0.3 || h < 0.3) return '';
  const r = Math.min(rad, w / 2, h / 2);
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}`
    + `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}
// The neck between two pills: full height when they touch, pinched as they part, gone past 36 px.
function bridge(a, b) {
  const xa = a.x + a.w, xb = b.x, g = xb - xa;
  if (g >= NECK || a.w < 6 || b.w < 6) return '';
  const cy = H / 2, n = Math.max(0.3, cy * Math.pow(Math.max(0, 1 - Math.max(0, g) / NECK), 1.35));
  const x0 = xa - R, x1 = xb + R, m = (xa + xb) / 2, c = Math.max(3, g * 0.38 + 3);
  return `M${x0} 0C${x0 + R} 0 ${m - c} ${cy - n} ${m} ${cy - n}C${m + c} ${cy - n} ${x1 - R} 0 ${x1} 0`
    + `V${H}C${x1 - R} ${H} ${m + c} ${cy + n} ${m} ${cy + n}C${m - c} ${cy + n} ${x0 + R} ${H} ${x0} ${H}Z`;
}

const glyphOf = (origin) => (origin === 'link' ? LINK_GLYPH : K_GLYPH);
const htmlOf = (d) => (d.kind === 'origin' ? glyphOf(d.glyph) : d.kind === 'more' ? `+${d.n}` : esc(d.label));

// The trail in the page: `storage` keeps it for the tab, `hash` is the tab's first hash if it is
// new, `onMenu` opens the loader, `k` is the top-left K (on phones it opens the history list).
// Returns the handle app.js drives.
export function mountTrail({ storage, hash, onMenu, k = null }) {
  // A new trail's ids get a prefix of their own: without storage, each document starts a new trail,
  // and its ids must not match the tags an earlier document left on the history entries.
  let model = loadTrail(storage, hash, `e${Math.random().toString(36).slice(2, 7)}.`);
  let pending = 0;                      // a history move on its way: further clicks wait for it
  let mounted = false;                  // nothing is drawn before the first landing, which draws at rest

  const nav = document.createElement('nav');
  nav.className = 'trail';
  nav.id = 'trail';
  nav.setAttribute('aria-label', UI.trail.label);
  nav.innerHTML = '<div class="hit"></div><svg aria-hidden="true" focusable="false"><g class="shape"><path class="necks"/>'
    + '<path class="pills"/></g><path class="mark"/></svg><ol></ol><span class="meas" aria-hidden="true"></span>';
  const status = document.querySelector('.statusbar');
  if (status) status.after(nav); else document.body.append(nav);
  const [hit, ol, meas] = ['.hit', 'ol', '.meas'].map((s) => nav.querySelector(s));
  const [necks, pills, mark] = ['.necks', '.pills', '.mark'].map((s) => nav.querySelector(s));
  const count = document.getElementById('count');
  const root = document.documentElement;

  // ---------- widths ----------
  const widths = new Map();   // label markup -> natural width
  function natural(html) {
    if (html.startsWith('<svg')) return H;   // the K: glyph plus 12 px each side, at least 34
    if (widths.has(html)) return widths.get(html);
    meas.innerHTML = html;
    const w = meas.offsetWidth;
    if (!w) return 2 * PADX;                 // not rendered (phone): measured again when it shows
    widths.set(html, Math.max(H, w + 2 * PADX));
    return widths.get(html);
  }
  const countW = () => (count ? count.offsetWidth : 0);
  // The most pages that fit next to the count and a caption of 240 px (spec 9); at least one.
  function fitMax() {
    const room = innerWidth - 2 * 24 - CAPTION_MIN - COUNT_GAP - countW();
    for (let m = MAX; m > 1; m--) if (barItems(model, m).reduce((s, d) => s + natural(htmlOf(d)), 0) <= room) return m;
    return 1;
  }

  // ---------- items ----------
  const nodes = new Map();    // key -> node: element, eased x and w, targets, hover
  let order = [];
  function make(d, list, k) {
    const li = document.createElement('li');
    const el = document.createElement(d.kind === 'origin' ? 'button' : 'a');
    if (d.kind === 'origin') el.type = 'button';
    li.append(el);
    const before = k > 0 ? nodes.get(list[k - 1].key) : null;
    const x = before ? before.x + before.w : TW;   // a new item grows out of the right edge of the one before it
    const nd = { key: d.key, li, el, x, x1: x, vx: 0, vx1: 0, w: 0, w1: 0, vw: 0, vw1: 0, tx: x, tw: 0, hv: 0, html: '' };
    el._nd = nd;
    nodes.set(d.key, nd);
    return nd;
  }
  function update(nd, d) {
    Object.assign(nd, { kind: d.kind, to: d.to, current: !!d.current, dying: false });
    const html = htmlOf(d);
    if (nd.html !== html) { nd.html = html; nd.el.innerHTML = `<span>${html}</span>`; }
    nd.natural = natural(html);
    const el = nd.el;
    el.className = `tn ${d.kind === 'page' ? '' : d.kind}${d.current ? ' cur' : ''}${d.ahead ? ' fwd' : ''}`.replace('  ', ' ');
    el.removeAttribute('tabindex');
    nd.li.removeAttribute('aria-hidden');
    const name = d.kind === 'origin' ? question(model)
      : d.kind === 'more' ? `${d.key === 'before' ? UI.trail.earlier : UI.trail.later}, ${d.n}` : d.name;
    el.setAttribute('aria-label', name);
    el.title = name;
    if (d.kind !== 'origin') el.setAttribute('href', d.hash);
    if (d.current) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  }
  function sync(rest = false) {
    if (!mounted) return;
    const list = barItems(model, fitMax());
    const keys = new Set(list.map((d) => d.key));
    for (const nd of nodes.values()) {
      if (keys.has(nd.key) || nd.dying) continue;
      nd.dying = true;
      nd.el.setAttribute('tabindex', '-1');
      nd.li.setAttribute('aria-hidden', 'true');
    }
    list.forEach((d, k) => update(nodes.get(d.key) || make(d, list, k), d));
    order = list.map((d) => d.key);
    order.forEach((key, i) => { const li = nodes.get(key).li; if (ol.children[i] !== li) ol.insertBefore(li, ol.children[i] || null); });
    if (rest) settle();
    kick();
  }

  // ---------- hover and focus: the bar parts a moment after the pointer arrives ----------
  const O = { o: 0, o1: 0, vo: 0, vo1: 0 };   // how far the bar has parted, 0 to 1
  let hoverIn = false, focusIn = false, open = false, timer = 0, hov = null;
  function want() {
    const w = hoverIn || focusIn;
    clearTimeout(timer);
    if (w !== open) timer = setTimeout(() => { open = w; kick(); }, w ? OPEN_AFTER : CLOSE_AFTER);
  }
  nav.addEventListener('mouseenter', () => { hoverIn = true; want(); });
  nav.addEventListener('mouseleave', () => { hoverIn = false; hov = null; want(); kick(); });
  nav.addEventListener('mouseover', (e) => { const el = e.target.closest('.tn'); hov = el ? el._nd.key : null; kick(); });
  // Keyboard focus opens the bar; the focus a mouse click leaves on a link does not hold it open.
  nav.addEventListener('focusin', (e) => { focusIn = e.target.matches(':focus-visible'); want(); });
  nav.addEventListener('focusout', (e) => { if (!nav.contains(e.relatedTarget)) { focusIn = false; want(); } });

  // ---------- clicks: a page is Back or Forward that many steps ----------
  function goTo(index) {
    if (pending) return;
    const move = moveTo(model, index);
    if (!move) return;
    pending = setTimeout(() => { pending = 0; }, 1000);
    if (move.go) history.go(move.go); else location.hash = move.hash;
  }
  nav.addEventListener('click', (e) => {
    const el = e.target.closest('.tn');
    const nd = el && el._nd;
    if (!nd) return;
    if (nd.dying) { e.preventDefault(); return; }
    if (nd.kind === 'origin') { onMenu(); return; }
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab stays native
    e.preventDefault();
    goTo(nd.to);
  });

  // ---------- layout and motion ----------
  // At rest every gap is 0: one bar with a straight top and bottom. Open, the gaps grow with the
  // hover amount: 4 px, 12 more around the current page, 6 more around the pointed item, 6 after the K.
  function layout() {
    const list = order.map((key) => nodes.get(key));
    const o = O.o;
    let right = TW;
    for (let k = list.length - 1; k >= 0; k--) {
      const nd = list[k];
      nd.tw = nd.natural; nd.tx = right - nd.tw;
      if (k === 0) break;
      const prev = list[k - 1], hv = Math.max(nd.hv, prev.hv);
      right = nd.tx - o * (4 + (nd.current || prev.current ? 12 : 0) + 6 * hv + (prev.kind === 'origin' ? 6 : 0));
    }
    for (const nd of nodes.values()) if (nd.dying) { nd.tx = nd.x + nd.w / 2; nd.tw = 0; }   // shrink to nothing where it is
  }
  // The marker: a teal line under the label you are on; it slides in 1 s, from wherever it is.
  const M = { to: null, from: null, t0: -1e9, snap: null, l: 0, r: 0, done: true };
  const spanOf = (nd) => { const cx = nd.x + nd.w / 2; return [cx - 8, cx + 8]; };
  function marker(c, now, still) {
    if (!c) return null;
    if (c.key !== M.to) {
      M.snap = M.done ? null : [M.l, M.r];
      M.from = M.to; M.to = c.key; M.t0 = now;
    }
    const p = (now - M.t0) / (T * 1000);
    const to = spanOf(c);
    const fromNode = M.from ? nodes.get(M.from) : null;
    const from = M.snap || (fromNode && !fromNode.dying ? spanOf(fromNode) : null);
    M.done = p >= 1 || !from || still;
    if (M.done) { M.l = to[0]; M.r = to[1]; return M; }
    M.l = lerp(from[0], to[0], inOut(p)); M.r = lerp(from[1], to[1], inOut(p));
    return M;
  }
  function snapNode(nd) {
    Object.assign(nd, { x: nd.tx, x1: nd.tx, vx: 0, vx1: 0, w: nd.tw, w1: nd.tw, vw: 0, vw1: 0 });
  }
  // Everything at its place at once: the first draw, a return to this document.
  function settle() {
    for (const nd of [...nodes.values()]) if (nd.dying) { nd.li.remove(); nodes.delete(nd.key); }
    layout();
    for (const nd of nodes.values()) snapNode(nd);
    const c = order.map((key) => nodes.get(key)).find((nd) => nd.current);
    Object.assign(M, { to: c ? c.key : null, from: null, t0: -1e9, snap: null, done: true });
  }
  function draw(now, still) {
    const list = order.map((key) => nodes.get(key)).filter(Boolean);
    const all = [...nodes.values()].sort((a, b) => a.x - b.x);
    pills.setAttribute('d', all.map((nd) => rr(nd.x, nd.w, 0, H, R)).join(''));
    necks.setAttribute('d', list.slice(1).map((nd, k) => bridge(list[k], nd)).join(''));
    for (const nd of nodes.values()) {
      nd.el.style.transform = `translateX(${nd.x}px)`;
      nd.el.style.width = `${Math.max(0, nd.w)}px`;
      nd.el.style.opacity = nd.tw > 0 ? clamp01((nd.w / nd.tw - 0.6) / 0.35) : Math.max(0, nd.w / 40 - 0.3);   // labels fade in over the last 40 %
    }
    const first = list[0];
    const left = first ? first.x : TW;
    Object.assign(hit.style, { left: `${left - HIT}px`, width: `${TW - left + HIT + 8}px` });
    const m = marker(list.find((nd) => nd.current), now, still);
    mark.setAttribute('d', m ? rr(m.l, Math.max(0, m.r - m.l), H - 9, 2, 1) : '');
    // The count rides the bar's left edge; the caption gives way to both (spec 9).
    const barW = TW - left;
    if (count) count.style.transform = `translateX(${-(barW + COUNT_GAP)}px)`;
    const tw = Math.round(barW + COUNT_GAP + countW());
    if (tw !== trailW) { trailW = tw; root.style.setProperty('--trail-w', `${tw}px`); }
  }
  let trailW = -1;
  const near = (a, b) => Math.abs(a - b) < 0.05;
  function moving() {
    if (!M.done) return true;
    if (!near(L.o, listIsOpen ? 1 : 0) || !near(L.o1, L.o) || (!listIsOpen && !list.hidden)) return true;
    if (!near(O.o, open && !reducedMotion() ? 1 : 0) || !near(O.o1, O.o) || Math.abs(O.vo) > 0.01) return true;
    for (const nd of nodes.values()) {
      if (nd.dying) return true;
      if (!near(nd.x, nd.tx) || !near(nd.x1, nd.tx) || !near(nd.w, nd.tw) || !near(nd.w1, nd.tw)) return true;
      if (Math.abs(nd.hv - (hov === nd.key ? 1 : 0)) > 0.01) return true;
    }
    return false;
  }

  const phoneQuery = matchMedia('(max-width: 760px)');
  const isPhone = () => phoneQuery.matches;

  let raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden) return;   // paused; visibilitychange starts it again
    const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
    last = now;
    const still = reducedMotion();
    if (still) Object.assign(O, { o: 0, o1: 0, vo: 0, vo1: 0 });
    else ease2(O, 'o', open ? 1 : 0, dt, W_HOVER);
    for (const nd of nodes.values()) {   // the item under the pointer, eased on its own so a passing pointer stays calm
      const w = !nd.dying && hov === nd.key ? 1 : 0;
      nd.hv += (w - nd.hv) * (1 - Math.exp(-dt / HV_TAU));
    }
    layout();
    for (const nd of nodes.values()) {
      if (still) snapNode(nd);
      else { ease2(nd, 'x', nd.tx, dt, W_MOVE); ease2(nd, 'w', nd.tw, dt, W_MOVE); nd.w = Math.max(0, nd.w); }
    }
    for (const nd of [...nodes.values()]) if (nd.dying && (still || nd.w < 0.8)) { nd.li.remove(); nodes.delete(nd.key); }
    if (still) Object.assign(L, { o: +listIsOpen, o1: +listIsOpen, vo: 0, vo1: 0 });
    else ease2(L, 'o', listIsOpen ? 1 : 0, dt, W_MOVE);
    drawList();
    draw(now, still);
    if (moving()) raf = requestAnimationFrame(frame);
    else { layout(); for (const nd of nodes.values()) snapNode(nd); draw(now, still); }   // land exactly: a straight bar
  }
  function kick() {
    if (raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => sync());
  // The count's text comes with the view, after the landing: the fit is measured again.
  if (count) new MutationObserver(() => sync()).observe(count, { childList: true, characterData: true, subtree: true });
  // Widths measured before Nunito arrived, or while the bar was hidden on a phone, are measured again.
  const remeasure = () => { widths.clear(); sync(); };
  if (document.fonts) document.fonts.ready.then(remeasure);
  phoneQuery.addEventListener('change', () => { closeList(); refreshK(); remeasure(); });

  // ---------- phones: the history list behind the K (spec 8) ----------
  // It unfolds down from under the top bar, adds no history entry, and closes on the K, a tap
  // outside, Esc, the back gesture (CloseWatcher, where there is one) or any landing.
  const list = document.createElement('section');
  list.className = 'trail-list';
  list.id = 'trail-list';
  list.hidden = true;
  list.setAttribute('aria-label', UI.trail.label);
  list.innerHTML = '<button type="button" class="tl-ask"></button><ol></ol>';
  document.body.append(list);
  const ask = list.querySelector('.tl-ask'), rows = list.querySelector('ol');
  const L = { o: 0, o1: 0, vo: 0, vo1: 0 };   // how far the list has unfolded, 0 to 1
  let listIsOpen = false, watcher = null;
  // Newest first; the bottom row is the visit's first page, with how the visitor got here.
  function fillList() {
    ask.textContent = question(model);
    rows.innerHTML = items(model).reverse().map((it) => `<li><a class="tl-row${it.current ? ' cur' : ''}${it.ahead ? ' fwd' : ''}"`
      + ` href="${esc(it.hash)}" data-to="${it.index}" title="${esc(it.name)}" aria-label="${esc(it.name)}"${it.current ? ' aria-current="page"' : ''}>`
      + `${it.first ? glyphOf(model.origin) : ''}<span>${esc(it.label)}</span></a></li>`).join('');
  }
  function drawList() {
    if (!listIsOpen && L.o < 0.01 && !list.hidden) { list.hidden = true; Object.assign(L, { o: 0, o1: 0, vo: 0, vo1: 0 }); }
    list.style.clipPath = `inset(0 0 ${((1 - clamp01(L.o)) * 100).toFixed(2)}% 0)`;
  }
  function openList() {
    if (listIsOpen) return;
    listIsOpen = true;
    fillList();
    list.hidden = false;
    drawList();
    refreshK();
    if ('CloseWatcher' in window) {
      try { watcher = new CloseWatcher(); watcher.onclose = () => { watcher = null; closeList(true); }; } catch { watcher = null; }
    }
    ask.focus({ preventScroll: true });
    kick();
  }
  // `refocus`: back to the K (not when a landing closes it: the app moves focus then).
  function closeList(refocus = false) {
    if (!listIsOpen) return;
    listIsOpen = false;
    if (watcher) { const w = watcher; watcher = null; w.onclose = null; w.destroy(); }
    refreshK();
    if (refocus && k) k.focus({ preventScroll: true });
    kick();
  }
  // The top-left K: on phones a button for the list; on desktop the link or loader the render named.
  function refreshK() {
    if (!k) return;
    if (isPhone()) {
      k.setAttribute('role', 'button');
      k.setAttribute('aria-controls', 'trail-list');
      k.setAttribute('aria-expanded', String(listIsOpen));
      k.setAttribute('aria-label', UI.trail.label);
    } else {
      for (const a of ['role', 'aria-controls', 'aria-expanded']) k.removeAttribute(a);
      if (k.dataset.label) k.setAttribute('aria-label', k.dataset.label);
    }
  }
  if (k) {
    k.addEventListener('click', (e) => {
      if (!isPhone()) return;
      e.preventDefault();
      if (listIsOpen) closeList(true); else openList();
    });
    k.addEventListener('keydown', (e) => {   // a button opens on Space too
      if (e.key === ' ' && isPhone()) { e.preventDefault(); k.click(); }
    });
  }
  ask.addEventListener('click', () => { closeList(); onMenu(); });
  rows.addEventListener('click', (e) => {
    const a = e.target.closest('a.tl-row');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const index = +a.dataset.to;
    closeList(!moveTo(model, index));   // the page you are on: only closes, focus back to the K
    goTo(index);
  });
  document.addEventListener('pointerdown', (e) => {
    if (listIsOpen && !list.contains(e.target) && !(k && k.contains(e.target))) closeList();   // the tap itself takes focus
  }, true);
  document.addEventListener('keydown', (e) => {   // before the app's keys: Esc closes the list, not the level
    if (listIsOpen && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeList(true); }
  }, true);

  return {
    // The browser landed on an entry (app.js landHere); returns the id to tag history.state.kl with.
    land(entry, opts = {}) {
      clearTimeout(pending); pending = 0;
      closeList();
      const r = landed(model, entry, opts);
      model = r.model;
      saveTrail(storage, model);
      const rest = !mounted || !!opts.fresh;   // the first draw, and a return to this document, are at rest
      mounted = true;
      sync(rest);
      return r.id;
    },
    // The loader opened: it asks what to see next from now on.
    opened() {
      model = opened(model);
      saveTrail(storage, model);
      sync();
    },
    question: () => question(model),
    listOpen: () => listIsOpen,
    refreshK,
  };
}

// The history trail (docs/superpowers/specs/2026-12-06-history-trail-design.md, changed by
// 2026-12-06-cv-history-design.md): the pages this tab has been to, each once, in the order the
// visitor was last on them, the page they are on at the end. Shown at the bottom right of the
// homepage, as a quiet footer in the CV's sidebar, and as a list behind the logo on phones.
// The model below is pure (node tests in home/test/trail.test.mjs); the view comes after it.
//
// A model: { v: 2, origin: 'k' | 'link', asked, seq, pages }, a page { url, label, name, hidden, n }
// (`n`: the seq at which it last moved to the end). Each browser entry carries a tag,
// history.state.kl = { prev }: the URL of the page the entry before it holds, where the history
// knows it, so a click on that page can be Back.

import { UI } from './content.js';

export const KEY = 'kl-trail', HERE = 'kl-here', MAX = 5, CUT = 20, CUT_BACK = 14;

// A label of at most `max` characters stays; a longer one is cut at a word, with "...".
export function cut(label, max = CUT) {
  const s = String(label ?? '');
  if (s.length <= max) return s;
  const i = s.slice(0, max + 1).lastIndexOf(' ');
  return (i > 0 ? s.slice(0, i) : s.slice(0, max)).replace(/[\s:,;.-]+$/, '') + '...';
}

// A page's identity: its path, with the hash route on the homepage. Scheme, host and query go;
// '/index.html' is '/', '/cv' and '/cv/index.html' are '/cv/', a trailing '.html' goes (Cloudflare
// Pages serves the portfolio both ways). Elsewhere the hash is a place on the page (a CV section, a
// portfolio filter), not another page.
export function keyOf(url) {
  const rest = String(url ?? '').replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, '');
  const at = rest.indexOf('#');
  const hash = at >= 0 ? rest.slice(at) : '';
  let path = (at >= 0 ? rest.slice(0, at) : rest).replace(/\?.*$/, '').replace(/\/index\.html$/, '/');
  if (path === '') path = '/';
  if (path === '/cv') path = '/cv/';
  path = path.replace(/\.html$/, '');
  if (path === '/') return '/' + (hash === '' || hash === '#' ? '#/' : hash);
  return path;
}

export const isCv = (url) => keyOf(url).startsWith('/cv/');

// The document a URL loads: the key without the homepage's hash route. Browsers drop the fragment
// from document.referrer, so a referrer is compared by its document.
const docOf = (url) => keyOf(url).replace(/^\/#.*$/, '/');

const lastOf = (model) => model.pages[model.pages.length - 1] || null;

// A new tab's history. How the visitor got here is decided once, at the tab's first page: the bare
// homepage (the loader, a skip, or a returning visitor) is the K, any other page a shared link.
export function createTrail(url) {
  const origin = keyOf(url) === '/#/' ? 'k' : 'link';
  return { v: 2, origin, asked: origin === 'k', seq: 0, pages: [] };
}

// The visitor is on a page. The page they were already on takes its new URL and names and keeps
// its place; any other page moves to the end (or is added there), with the next seq.
export function landed(model, { url, label, name }, { hidden = false } = {}) {
  const key = keyOf(url), last = lastOf(model);
  if (last && keyOf(last.url) === key) {
    return { ...model, pages: [...model.pages.slice(0, -1), { ...last, url, label, name, hidden }] };
  }
  const seq = model.seq + 1;
  return { ...model, seq, pages: [...model.pages.filter((p) => keyOf(p.url) !== key), { url, label, name, hidden, n: seq }] };
}

// The loader opened: from now on it asks what the visitor wants to see next.
export function opened(model) {
  return { ...model, asked: true };
}

export function question(model) {
  return model.asked ? UI.ask.next : UI.ask.first;
}

// The pages the visitor saw, oldest first; the last one is the page they are on.
export function items(model) {
  const last = lastOf(model);
  return model.pages.filter((p) => !p.hidden).map((p) => ({
    key: 'p' + p.n, url: p.url, label: cut(p.label), name: p.name, current: p === last,
  }));
}

// The newest `max` pages; older ones fold into +n.
export function windowOf(count, max = MAX) {
  const start = Math.max(0, count - max);
  return { start, end: count, before: start };
}

const originItem = (model) => ({ key: 'origin', kind: 'origin', glyph: model.origin });

// The homepage's bar, left to right: the K, +n (to the newest hidden page), the newest pages.
export function barItems(model, max = MAX) {
  const list = items(model);
  const w = windowOf(list.length, max);
  return [
    originItem(model),
    ...(w.before ? [{ key: 'before', kind: 'more', n: w.before, url: list[w.start - 1].url }] : []),
    ...list.slice(w.start, w.end).map((it) => ({ kind: 'page', ...it })),
  ];
}

// The way back from the CV and the portfolio: the newest page that is neither.
export function wayBack(model) {
  const p = [...model.pages].reverse().find((x) => !x.hidden && !isCv(x.url));
  if (!p) return null;
  return { key: 'w' + keyOf(p.url), url: p.url, label: cut(p.label, CUT_BACK), name: `${UI.trail.back} ${p.name}`, current: false };
}

// The CV's footer: the K, and the way back while the visitor is on the CV or the portfolio.
export function footerItems(model) {
  const last = lastOf(model);
  const back = last && isCv(last.url) ? wayBack(model) : null;
  return [originItem(model), ...(back ? [{ kind: 'page', back: true, ...back }] : [])];
}

// The phone list's rows under the question: the bar's pages newest first, or the footer's way back.
export function listItems(model, style) {
  return style === 'footer' ? footerItems(model).slice(1) : items(model).reverse();
}

// A click on a page: nothing for the page you are on, Back when it is the entry before this one
// (`prev`, from this entry's tag), else that page as a new entry.
export function moveTo(model, url, prev) {
  const last = lastOf(model), key = keyOf(url);
  if (last && keyOf(last.url) === key) return null;
  if (prev != null && keyOf(prev) === key) return { back: true };
  return { url };
}

// This browser entry's tag ({ prev }: the page of the entry before it). An entry tagged before
// keeps its tag. Else, with `before` the history as it was before this landing: a new entry in this
// document follows the page the history was on, unless index.html tagged it before the app started
// (a string); a new document follows the page the last one was on when it was left (`here`, noted
// on pagehide; else the history's last page) when the link came from that page's document
// (`referrer`, same-origin only); a reload or a step through the browser's history knows nothing.
export function entryTag(kl, before, how, referrer = '', here = null) {
  if (kl && typeof kl === 'object' && 'prev' in kl) return kl;
  const last = lastOf(before) ? lastOf(before).url : null;
  if (how === 'same') return { prev: typeof kl === 'string' ? null : last };
  const from = here ?? last;
  if (how === 'navigate') return { prev: referrer && from != null && docOf(referrer) === docOf(from) ? from : null };
  return { prev: null };
}

// How the homepage's first landing counts: an entry index.html tagged after this document's own
// load (a tap on the static page before the app started) is a step inside this document.
export function startHow(kl, loadTag, how) {
  return typeof kl === 'string' && kl !== loadTag ? 'same' : how;
}

// Both URLs are pages of the homepage's document: a move between them changes only the hash.
export const inPage = (url, current) => docOf(url) === '/' && docOf(current) === '/';

// A page replays the step that led to it after a step into this document, never on a reload, a
// return from the bfcache, or the tab's first page.
export function replays(how, before) {
  return (how === 'navigate' || how === 'back_forward') && before.pages.length > 0;
}

const validV2 = (m) => m && m.v === 2 && (m.origin === 'k' || m.origin === 'link') && Number.isInteger(m.seq)
  && Array.isArray(m.pages) && m.pages.every((p) => p && typeof p === 'object' && typeof p.url === 'string' && Number.isInteger(p.n));

const validV1 = (m) => m && m.v === 1 && (m.origin === 'k' || m.origin === 'link') && Array.isArray(m.entries)
  && (m.prefix === undefined || typeof m.prefix === 'string')
  && m.entries.every((e) => e && typeof e.id === 'string' && typeof e.hash === 'string')
  && Number.isInteger(m.cur) && m.cur >= -1 && m.cur < m.entries.length;

// A trail stored before pages had URLs (one entry per browser entry): homepage pages, each once,
// the current one last.
function fromV1(m) {
  const order = m.entries.filter((e, i) => i !== m.cur).concat(m.cur >= 0 ? [m.entries[m.cur]] : []);
  const pages = order.map((e) => ({ url: '/' + e.hash, label: e.label, name: e.name, hidden: !!e.hidden }))
    .filter((p, i, all) => !all.slice(i + 1).some((q) => keyOf(q.url) === keyOf(p.url)))
    .map((p, i) => ({ ...p, n: i + 1 }));
  return { v: 2, origin: m.origin, asked: !!m.asked, seq: pages.length, pages };
}

// The history lasts for the browser tab (sessionStorage); anything unreadable is null.
export function readTrail(storage) {
  try {
    const m = JSON.parse(storage.getItem(KEY));
    if (validV2(m)) return m;
    if (validV1(m)) return fromV1(m);
  } catch { /* blocked or unreadable */ }
  return null;
}

export function loadTrail(storage, url) {
  return readTrail(storage) ?? createTrail(url);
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
// The way back's "<": drawn, in the label's color.
const CHEVRON = '<svg class="chev" viewBox="0 0 6 10" aria-hidden="true" focusable="false"><path d="M5 1 1 5l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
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
const htmlOf = (d) => (d.kind === 'origin' ? glyphOf(d.glyph) : d.kind === 'more' ? `+${d.n}` : (d.back ? CHEVRON : '') + esc(d.label));

// How this document was entered: a link or a typed URL ('navigate'), a reload, or Back or Forward.
export function arrival() {
  const nav = performance.getEntriesByType('navigation')[0];
  const type = nav && nav.type;
  return type === 'reload' || type === 'back_forward' ? type : 'navigate';
}

const fontsReady = () => (document.fonts ? document.fonts.ready : Promise.resolve());

// The trail in the page: `storage` keeps it for the tab, `url` is this page's URL (the tab's first
// page if the history is new), `onMenu` opens the loader, `k` is the top-left logo (under `phone`,
// a media query, it opens the history list). `style`: 'bar', the homepage's, at the bottom right;
// 'footer', the CV's, the K and the way back in `mount`, left-anchored and quiet until hover.
// Returns the handle the page drives.
export function mountTrail({ storage, url, onMenu, k = null, style = 'bar', mount = null, phone = '(max-width: 760px)' }) {
  const footer = style === 'footer';
  let model = loadTrail(storage, url);
  let shown = model;                    // the history drawn: the one before the step during a replay
  let pending = 0;                      // a history move on its way: further clicks wait for it
  let mounted = false;                  // nothing is drawn before the first landing

  const nav = document.createElement('nav');
  nav.className = footer ? 'trail footer' : 'trail';
  nav.id = 'trail';
  nav.setAttribute('aria-label', UI.trail.label);
  nav.innerHTML = '<div class="hit"></div><svg aria-hidden="true" focusable="false"><g class="shape"><path class="necks"/>'
    + '<path class="pills"/></g><path class="mark"/></svg><ol></ol><span class="meas" aria-hidden="true"></span>';
  const status = document.querySelector('.statusbar');
  if (footer) mount.append(nav); else if (status) status.after(nav); else document.body.append(nav);
  const [hit, ol, meas] = ['.hit', 'ol', '.meas'].map((s) => nav.querySelector(s));
  const [shape, necks, pills, mark] = ['.shape', '.necks', '.pills', '.mark'].map((s) => nav.querySelector(s));
  const count = document.getElementById('count');
  const root = document.documentElement;

  // ---------- widths ----------
  const widths = new Map();   // label markup -> natural width
  function natural(html) {
    if (html.startsWith('<svg class="kg"')) return H;   // the K: glyph plus 12 px each side, at least 34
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
    for (let m = MAX; m > 1; m--) if (barItems(shown, m).reduce((s, d) => s + natural(htmlOf(d)), 0) <= room) return m;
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
    const x = before ? before.x + before.w : footer ? 0 : TW;   // a new item grows out of the right edge of the one before it
    const nd = { key: d.key, li, el, x, x1: x, vx: 0, vx1: 0, w: 0, w1: 0, vw: 0, vw1: 0, tx: x, tw: 0, hv: 0, html: '' };
    el._nd = nd;
    nodes.set(d.key, nd);
    return nd;
  }
  function update(nd, d) {
    Object.assign(nd, { kind: d.kind, url: d.url, current: !!d.current, dying: false });
    const html = htmlOf(d);
    if (nd.html !== html) { nd.html = html; nd.el.innerHTML = `<span>${html}</span>`; }
    nd.natural = natural(html);
    const el = nd.el;
    el.className = `tn ${d.kind === 'page' ? '' : d.kind}${d.current ? ' cur' : ''}`.replace('  ', ' ');
    el.removeAttribute('tabindex');
    nd.li.removeAttribute('aria-hidden');
    const name = d.kind === 'origin' ? question(model)
      : d.kind === 'more' ? `${UI.trail.earlier}, ${d.n}` : d.name;
    el.setAttribute('aria-label', name);
    el.title = name;
    if (d.kind !== 'origin') el.setAttribute('href', d.url);
    if (d.current) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  }
  function sync(rest = false) {
    if (!mounted) return;
    const list = footer ? footerItems(shown) : barItems(shown, fitMax());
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

  // ---------- clicks: a page is Back when it is the entry before this one, else a new entry ----------
  const prevOf = () => (history.state && history.state.kl && history.state.kl.prev) ?? null;
  function goTo(url) {
    if (pending) return;
    const move = moveTo(model, url, prevOf());
    if (!move) return;
    pending = setTimeout(() => { pending = 0; }, 1000);
    if (move.back) history.back();
    else if (inPage(move.url, location.href)) location.hash = move.url.slice(move.url.indexOf('#'));   // a query stays, no reload
    else location.assign(move.url);
  }
  nav.addEventListener('click', (e) => {
    const el = e.target.closest('.tn');
    const nd = el && el._nd;
    if (!nd) return;
    if (nd.dying) { e.preventDefault(); return; }
    if (nd.kind === 'origin') { onMenu(); return; }
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab stays native
    e.preventDefault();
    goTo(nd.url);
  });

  // ---------- layout and motion ----------
  // At rest every gap is 0: one bar with a straight top and bottom. Open, the gaps grow with the
  // hover amount: 4 px, 12 more around the current page, 6 more around the pointed item, 6 after the K.
  // The footer: anchored left, the same gaps without the current page's (nothing in it is current).
  function layout() {
    const list = order.map((key) => nodes.get(key));
    const o = O.o;
    if (footer) {
      let left = 0;
      list.forEach((nd, k) => {
        nd.tw = nd.natural; nd.tx = left;
        const next = list[k + 1];
        if (next) left = nd.tx + nd.tw + o * (4 + 6 * Math.max(nd.hv, next.hv) + (nd.kind === 'origin' ? 6 : 0));
      });
    }
    let right = TW;
    for (let k = list.length - 1; k >= 0 && !footer; k--) {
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
    const m = marker(list.find((nd) => nd.current), now, still);
    mark.setAttribute('d', m ? rr(m.l, Math.max(0, m.r - m.l), H - 9, 2, 1) : '');
    if (footer) {   // the bar shows only as it parts: its opacity follows the hover (spec 5.3)
      shape.style.opacity = String(Math.min(1, 1.25 * O.o));
      const right = list.reduce((r, nd) => Math.max(r, nd.x + nd.w), 0);
      Object.assign(hit.style, { left: `${-HIT}px`, width: `${right + 2 * HIT}px` });
      return;
    }
    const first = list[0];
    const left = first ? first.x : TW;
    Object.assign(hit.style, { left: `${left - HIT}px`, width: `${TW - left + HIT + 8}px` });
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

  const phoneQuery = matchMedia(phone);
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
  // The question with how the visitor got here, then the pages newest first (the footer: the way back).
  function fillList() {
    ask.innerHTML = `${glyphOf(model.origin)}<span>${esc(question(model))}</span>`;
    rows.innerHTML = listItems(model, style).map((it) => `<li><a class="tl-row${it.current ? ' cur' : ''}"`
      + ` href="${esc(it.url)}" data-url="${esc(it.url)}" title="${esc(it.name)}" aria-label="${esc(it.name)}"${it.current ? ' aria-current="page"' : ''}>`
      + `${it.back ? CHEVRON : ''}<span>${esc(it.label)}</span></a></li>`).join('');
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
    const url = a.dataset.url;
    closeList(!moveTo(model, url, prevOf()));   // the page you are on: only closes, focus back to the K
    goTo(url);
  });
  document.addEventListener('pointerdown', (e) => {
    if (listIsOpen && !list.contains(e.target) && !(k && k.contains(e.target))) closeList();   // the tap itself takes focus
  }, true);
  document.addEventListener('keydown', (e) => {   // before the app's keys: Esc closes the list, not the level
    if (listIsOpen && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeList(true); }
  }, true);

  refreshK();
  // The page this document is on when it is left: the next document's entry follows it (entryTag).
  addEventListener('pagehide', () => {
    const last = lastOf(model);
    if (mounted && last) try { storage.setItem(HERE, last.url); } catch { /* blocked */ }
  });

  return {
    // The browser landed on a page (`how`: 'same' inside this document, else this document's arrival
    // or 'bfcache'). Tags the browser entry, and on a new page replays the step that led to it.
    land(page, { hidden = false, how = 'same' } = {}) {
      clearTimeout(pending); pending = 0;
      closeList();
      const before = readTrail(storage) || model;   // another page of this tab may have moved the history on
      model = landed(before, page, { hidden });
      const kl = history.state && history.state.kl;
      const ref = history.length > 1 && document.referrer.startsWith(location.origin + '/') ? document.referrer : '';
      let here = null;   // the page the last document was on when it was left (pagehide, below and index.html)
      if (how === 'navigate') try { here = storage.getItem(HERE); } catch { /* blocked: the history's last page */ }
      const tag = entryTag(kl, before, how, ref, here);
      if (tag !== kl) history.replaceState({ ...history.state, kl: tag }, '', location.href);
      saveTrail(storage, model);
      const first = !mounted;
      mounted = true;
      if (first && replays(how, before) && !reducedMotion()) {
        shown = before; sync(true);                 // the history as it was before the step, at rest
        fontsReady().then(() => {                   // then the step, with the widths of the real font
          if (shown !== before) return;             // a later landing already drew the newer history
          widths.clear(); sync(true); shown = model; sync();
        });
      } else { shown = model; sync(first || how === 'bfcache'); }
    },
    // The loader opened: it asks what to see next from now on.
    opened() {
      const was = model;
      model = opened(model);
      if (shown === was) shown = model;
      saveTrail(storage, model);
      sync();
    },
    question: () => question(model),
    listOpen: () => listIsOpen,
    refreshK,
  };
}

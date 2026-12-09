// The Websites index on the page (docs/superpowers/specs/2026-12-09-websites-index-design.md): numbered rows
// on the left with one open, and a window on the right that shows the open site whole. Here: the markup
// (pure strings, every data value escaped), and how it moves: hover, rest and leave (3.4), click and keys
// (3.5), scrolling (3.6), phone taps (4.3) and the loader's landing in the window (5). The numbers it moves
// by are planned in home/index-plan.js. Nothing here runs at import: render.js loads it in node tests too.

import { UI } from './content.js';
import { indexGeom, openTop, glidePlan, revealTarget, tapTarget, soft, SOFT, PHONE_SHORT } from './index-plan.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

// ---------- markup ----------
const metricHTML = (m) => `<div class="metric">${m ? `<b>${esc(m.primary)}</b><span>${esc(m.secondary)}</span>` : ''}</div>`;
const resHTML = (m, on) => `<div class="metric${on ? ' on' : ''}"${on ? '' : ' aria-hidden="true"'}>`
  + `${m ? `<b>${esc(m.primary)}</b><span>${esc(m.secondary)}</span>` : ''}</div>`;
const visitHTML = (url) => `<a class="pill on visit" href="${esc(url)}" target="_blank" rel="noopener"${url ? '' : ' hidden'}>${esc(UI.visit)}</a>`;

// A row is a list item; its name is the link, stretched over the row. The open part (the description, and
// on phones the result and "Visit the site") is real text, folded away while the row is closed.
function rowHTML(t, i, open, d) {
  const s = t.site;
  return `<li class="row${open ? ' on open' : ''}" data-i="${i}"${d}>`
    + `<span class="num" aria-hidden="true">${esc(s.n)}</span>`
    + `<div class="body"><a class="name" href="${esc(t.hash)}">${esc(t.label)}</a>`
    + `<div class="meta"><span class="cw">${esc(s.work ? `${s.client} / ${s.work}` : s.client)}</span><span class="yr">${esc(s.year)}</span></div>`
    + `<div class="dom">${esc(s.domain)}</div></div>`
    + `<div class="dw"><div><div class="in"><p class="d">${esc(s.description)}</p>`
    + `<div class="foot">${metricHTML(s.metric)}${visitHTML(s.url)}</div></div></div></div></li>`;
}

// The window's picture of site i: its cover, whole at 16:10 (the same src the loader flies, so it lands on it).
const layerHTML = (t, i) => `<div class="layer on" data-i="${i}"><img class="cover" src="${esc(t.img.src)}" alt="${esc(t.alt)}"`
  + ' decoding="async" draggable="false" onerror="this.hidden=true"></div>';

// held: the loader is moving in (5); still: no entrance (the first render). The tab order: the rows, the
// window's "Visit the site", then "Ask me about a website" (placed under the rows by the grid).
export function indexHTML(view, { still = false, held = false, mail = '' } = {}) {
  const open = view.open || 0, t = view.tiles[open], n = view.tiles.length;
  const d = (k) => (still || held || !k ? '' : ` style="animation-delay:${Math.min(k, 12) * 45}ms"`);
  const ask = view.next.find((x) => x.mail);
  return `<div class="ix${still ? ' static' : ''}${held ? ' held landing' : ''}"><div class="cols">`
    + '<div class="lt"><div class="list">'
    + `<div class="head" aria-hidden="true"><span>${esc(UI.index.no)}</span><span>${esc(UI.index.site)}</span><span>${esc(UI.index.year)}</span></div>`
    + `<span class="dash" aria-hidden="true"${d(open + 1)}></span>`
    + `<ol class="rows">${view.tiles.map((x, i) => rowHTML(x, i, i === open, d(i + 1))).join('')}</ol>`
    + '</div></div>'
    + '<div class="side"><div class="pin"><div class="win"><div class="frame"></div>'
    + `<div class="bar"><span>${esc(t.site.domain)}</span></div><div class="screen">${layerHTML(t, open)}</div></div>`
    + `<div class="under"><div class="res">${view.tiles.map((x, i) => resHTML(x.site.metric, i === open)).join('')}</div>`
    + `${visitHTML(t.site.url)}</div></div></div>`
    + (ask ? `<a class="pill ext ask" href="${esc(mail)}" data-mail${d(n + 1)}>${esc(ask.label)}</a>` : '')
    + '</div></div>';
}

// ---------- the page ----------
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => matchMedia('(max-width: 760px)').matches;
const sim = () => document.documentElement.classList.contains('sim');   // the fake clock: no motion of its own
const still = () => reduced() || sim();
const HOVER_IN = 120, LEAVE = 500, REST = 1400, REST_AGAIN = 600, XFADE = 800, BACK = 1200, CUT_IN = 400, STEP = 3000;
const KEY_GLIDE = 900, TAP_GLIDE = 1000, SETTLE = 150;   // the list's glides, and frames that hold the end while rows still open
const DASH = { desk: 35, phone: 27 };                     // the dash under the row's top: level with the name
const px = (v) => `${+v.toFixed(2)}px`;

// What the page lends the index: navigation (home/app.js) and the caption and mail link (home/render.js).
const hooks = { go: () => {}, caption: () => {}, mail: () => '' };
export function setIndexHooks(h) { Object.assign(hooks, h); }

let cur = null;   // the index on the stage
const live = () => (cur && cur.root.isConnected ? cur : null);

// Run fn when the picture can show (decoded), or has failed.
function whenReady(img, fn) {
  if (img.complete) { fn(); return; }
  (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(fn, fn);
}
function picture(cls, src, alt = '') {
  const img = document.createElement('img');
  img.className = cls; img.alt = alt; img.decoding = 'async'; img.draggable = false;
  img.addEventListener('error', () => { img.hidden = true; });
  img.src = src;
  return img;
}

// The window's screen: a layer per site, made when first shown, the new one fading in over the old (0.8 s).
// At rest the open layer comes to life once (3.4): Burnout Help and B&L glide down a full-page capture, L2
// steps through its pages, others drift. It never loops; it eases back when the pointer leaves.
class Screen {
  constructor(el, tiles, i) {
    this.el = el; this.tiles = tiles; this.i = i;
    this.layers = new Map([[i, el.querySelector('.layer')]]);
    this.hideT = 0;
  }
  current() { return this.layers.get(this.i) || null; }
  make(i) {
    let L = this.layers.get(i);
    if (L) return L;
    L = document.createElement('div');
    L.className = 'layer'; L.dataset.i = i;
    L.append(picture('cover', this.tiles[i].img.src, this.tiles[i].alt));
    this.layers.set(i, L);
    return L;
  }
  show(i) {
    if (i === this.i) return;
    this.stop(this.current(), { freeze: true });   // the old site stays where it was, under the new one
    const L = this.make(i);
    this.i = i;
    for (const [j, x] of this.layers) { if (j === i) x.removeAttribute('aria-hidden'); else x.setAttribute('aria-hidden', 'true'); }
    clearTimeout(this.hideT);
    // The layers under the new one go when it has faded in.
    const done = () => {
      this.hideT = setTimeout(() => {
        for (const [j, x] of this.layers) if (j !== this.i && x.classList.contains('on')) { x.classList.remove('on'); this.reset(x); }
      }, still() ? 0 : XFADE + 50);
    };
    if (L.classList.contains('on')) {   // a quick way back: it still shows under the newer ones, which fade out over it
      let above = false;
      for (const x of [...this.el.children]) { if (x === L) above = true; else if (above) x.classList.remove('on'); }
      this.stop(L, { force: true });   // and it eases back from where it stopped
      done();
      return;
    }
    this.reset(L);   // out of sight: back to its start
    this.el.append(L);   // on top
    whenReady(L.querySelector('.cover'), () => {
      if (this.i !== i) return;
      void L.offsetWidth;
      L.classList.add('on');
      done();
    });
  }
  later(L, ms, fn) { L._t = L._t || []; L._t.push(setTimeout(fn, ms)); }
  rest() {
    const L = this.current(), m = this.tiles[this.i].site.motion;
    if (!L || L._rest || still()) return;
    L._rest = true;
    if (m.kind === 'glide') this.glide(L, m.src);
    else if (m.kind === 'steps') this.steps(L, m.srcs.slice(1));
    else L.classList.add('drift');
  }
  // The capture loads on the first rest; its top frames the page as the cover does, and it fades in over
  // the cover (0.4 s) before it glides, so a capture that differs a little does not jump.
  glide(L, src) {
    let full = L.querySelector('.full');
    if (!full) { full = picture('full', src); L.append(full); }
    whenReady(full, () => {
      if (!L._rest || !full.naturalWidth) return;
      const { share, dur } = glidePlan(full.naturalHeight / full.naturalWidth, L.clientWidth, L.clientHeight);
      full.style.transition = `opacity ${CUT_IN}ms ${SOFT}`;
      full.classList.add('on');
      this.later(L, CUT_IN, () => {
        full.style.transition = `transform ${dur.toFixed(2)}s ${SOFT}`;
        full.style.transform = `translateY(${(-share * 100).toFixed(3)}%)`;
      });
    });
  }
  // L2: its pages 3 s each, each fading in over the last (0.8 s); it stops at the last.
  steps(L, srcs) {
    let imgs = [...L.querySelectorAll('.step')];
    if (!imgs.length) imgs = srcs.map((src) => { const im = picture('step', src); L.append(im); return im; });
    let j = 0;
    const next = () => {
      if (!L._rest || j >= imgs.length) return;
      const im = imgs[j++];
      whenReady(im, () => {
        if (!L._rest) return;
        im.style.transition = '';
        im.classList.add('on');
        this.later(L, STEP, next);
      });
    };
    this.later(L, STEP, next);
  }
  // Leave and scroll: the motion eases back (1.2 s, soft). freeze: it stops where it is (a site fading out);
  // force: it eases back even when not resting (a frozen site shown again).
  stop(L, { freeze = false, force = false } = {}) {
    if (!L) return;
    (L._t || []).forEach(clearTimeout); L._t = [];
    if (!L._rest && !freeze && !force) return;
    L._rest = false;
    const full = L.querySelector('.full'), cover = L.querySelector('.cover');
    if (freeze) {
      for (const el of [full, cover]) if (el) { const t = getComputedStyle(el).transform; el.style.transition = 'none'; el.style.transform = t === 'none' ? '' : t; }
      return;
    }
    if (full && full.classList.contains('on')) {
      full.style.transition = `transform ${BACK}ms ${SOFT}`;
      full.style.transform = 'translateY(0)';
      this.later(L, BACK, () => { full.style.transition = `opacity ${CUT_IN}ms ${SOFT}`; full.classList.remove('on'); });
    }
    if (cover) { cover.style.transition = ''; cover.style.transform = ''; }   // back to the stylesheet's 1.2 s, soft
    for (const im of L.querySelectorAll('.step.on')) { im.style.transition = `opacity ${BACK}ms ${SOFT}`; im.classList.remove('on'); }
    L.classList.remove('drift');
  }
  calm() { this.stop(this.current()); }
  // A layer out of sight goes back to its start at once.
  reset(L) {
    (L._t || []).forEach(clearTimeout); L._t = [];
    L._rest = false;
    const els = [...L.querySelectorAll('img')];
    els.forEach((el) => { el.style.transition = 'none'; el.style.transform = ''; if (!el.classList.contains('cover')) el.classList.remove('on'); });
    L.classList.remove('drift');
    void L.offsetWidth;
    els.forEach((el) => { el.style.transition = ''; });
  }
  destroy() { clearTimeout(this.hideT); for (const L of this.layers.values()) (L._t || []).forEach(clearTimeout); }
}

class Index {
  constructor(view, stage) {
    this.view = view; this.stage = stage;
    const root = this.root = stage.querySelector('.ix');
    const q = (s) => root.querySelector(s);
    this.lt = q('.lt'); this.list = q('.list'); this.dash = q('.dash'); this.pin = q('.pin'); this.win = q('.win'); this.bar = q('.bar span');
    this.rows = [...root.querySelectorAll('.row')];
    this.metrics = [...root.querySelectorAll('.res .metric')];
    this.visit = q('.under .visit');
    this.sel = view.open || 0; this.pend = -1;
    this.t = { pick: 0, leave: 0, rest: 0 };
    this.glideRaf = 0; this.fadeRaf = 0; this.downAt = -1e9; this.downType = 'mouse'; this.ptr = ''; this.focusing = false;
    this.screen = new Screen(q('.screen'), view.tiles, this.sel);
    stage.classList.add('ix-on');
    this.layout();
    this.wire();
    hooks.caption(view.tiles[this.sel]);
    this.toOpen();   // Back from a project page: its row in view
    this.mode = phone() ? 'phone' : 'desk';
  }

  // ---------- geometry ----------
  // The columns from the stage at rest (the Explore rail narrows the window only), the short phone, the dash.
  // The window's cap takes its bar and result line as drawn, measured again once the window has its width
  // (a narrower window can wrap the result line): the window and its result line always fit the stage.
  layout() {
    const root = document.documentElement, cs = getComputedStyle(root);
    const v = (name) => parseFloat(cs.getPropertyValue(name)) || 0;
    const W = root.clientWidth - v('--left') - v('--right'), H = this.stage.clientHeight;
    const chrome = () => this.pin.offsetHeight - this.screen.el.offsetHeight;
    let c = chrome();
    for (let k = 0; k < 2; k++) {
      const g = indexGeom({ W, H, vw: innerWidth, chrome: c });
      for (const [n, x] of [['--ixL', g.L], ['--ixG', g.G], ['--ixT', g.T], ['--ixW', g.win]]) this.stage.style.setProperty(n, `${x}px`);
      const now = chrome();
      if (Math.abs(now - c) < 0.5) break;
      c = now;
    }
    this.root.classList.toggle('short', phone() && H < PHONE_SHORT);
    if (phone()) { this.setGray(false); this.stage.scrollTop = 0; }   // on a phone only the list scrolls, in its tile
    this.room();
    this.placeDash(true);
    this.fades();
  }
  // The list's room under its last row (to lift it clear of the bottom fade) only when it can scroll.
  room() {
    if (phone()) return;
    const ask = this.root.querySelector('.ask');
    const most = Math.max(...this.rows.map((_, i) => this.textH(i)));
    const need = this.list.offsetHeight - this.openH() + most + (ask ? ask.offsetHeight + 26 : 0) + 24;
    this.root.classList.toggle('fits', parseFloat(this.stage.style.getPropertyValue('--ixT')) + need <= this.stage.clientHeight);
  }
  closed() { return this.rows.map((r) => r.offsetHeight - r.querySelector('.dw').offsetHeight); }
  textH(i) { return this.rows[i].querySelector('.in').offsetHeight; }
  openH() { return this.rows.reduce((s, r) => s + r.querySelector('.dw').offsetHeight, 0); }
  scroller() { return phone() ? this.list : this.stage; }
  // Row i once the list has settled (only it open), in its scroller's scroll space; and the furthest scroll then.
  settled(i, sc) {
    const closed = this.closed();
    const base = this.rows[0].offsetTop + (sc === this.list ? 0 : this.list.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop);
    return {
      top: openTop(closed, i, base), h: closed[i] + this.textH(i),
      max: Math.max(0, sc.scrollHeight - sc.clientHeight - this.openH() + this.textH(i)),
    };
  }
  placeDash(instant = false) {
    if (!this.rows.length) return;
    const y = openTop(this.closed(), this.sel, this.rows[0].offsetTop) + (phone() ? DASH.phone : DASH.desk);
    if (instant) this.dash.style.transition = 'none';
    this.dash.style.transform = `translateY(${px(y)})`;
    if (instant) { void this.dash.offsetWidth; this.dash.style.transition = ''; }
  }
  // A fade only on an edge with more rows beyond it (3.6, 4.1).
  fades() {
    const s = this.stage, l = this.list, desk = !phone();
    s.classList.toggle('ix-top', desk && s.scrollTop > 1);
    s.classList.toggle('ix-bottom', desk && s.scrollTop < s.scrollHeight - s.clientHeight - 1);
    l.classList.toggle('more', !desk && l.scrollTop < l.scrollHeight - l.clientHeight - 1);
  }
  onScroll() {
    if (this.fadeRaf) return;
    this.fadeRaf = requestAnimationFrame(() => { this.fadeRaf = 0; this.fades(); });
  }
  resized() {
    const was = this.mode;
    this.layout();
    this.mode = phone() ? 'phone' : 'desk';
    if (this.mode === 'phone') this.screen.calm();
    if (was && was !== this.mode) this.toOpen();   // across the breakpoint the list scrolls in another box
  }

  // ---------- input ----------
  wire() {
    const { root, lt, list, win } = this;
    root.addEventListener('pointerdown', (e) => { this.downAt = performance.now(); this.downType = this.ptr = e.pointerType; }, true);
    root.addEventListener('pointermove', (e) => { this.ptr = e.pointerType; }, { capture: true, passive: true });
    lt.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') this.preload(); });
    lt.addEventListener('pointermove', (e) => this.onMove(e));
    lt.addEventListener('pointerleave', (e) => this.onLeave(e));
    win.addEventListener('pointerenter', (e) => this.onWin(e));
    win.addEventListener('pointerleave', (e) => this.onLeave(e));
    list.addEventListener('click', (e) => this.onClick(e));
    list.addEventListener('focusin', (e) => this.onFocusIn(e));
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) this.leaveSoon(); });
    list.addEventListener('scroll', () => this.onScroll(), { passive: true });   // phones: the list scrolls in its tile
    list.addEventListener('touchmove', () => this.userScroll(), { passive: true });
    for (const a of root.querySelectorAll('[data-mail]')) a.addEventListener('click', () => { a.href = hooks.mail(); });
  }
  // The covers, once the pointer comes to the list, so the window's crossfades find them ready.
  preload() {
    if (this.preloaded) return;
    this.preloaded = true;
    for (const t of this.view.tiles) { const im = new Image(); im.decoding = 'async'; im.src = t.img.src; }
  }
  // Pointing picks a row after 120 ms. This listens to pointer moves, as home/focus.js does: a scroll under a
  // resting pointer picks nothing (3.4, 3.6).
  onMove(e) {
    if (e.pointerType !== 'mouse' || phone()) return;
    clearTimeout(this.t.leave);
    const row = e.target.closest('.row');
    if (!row) return;
    const i = +row.dataset.i;
    if (i === this.pend) return;
    this.pend = i;
    clearTimeout(this.t.pick);
    this.t.pick = setTimeout(() => this.point(i), HOVER_IN);
  }
  point(i) {
    this.setGray(true);
    if (i !== this.sel) this.select(i); else this.restSoon(REST_AGAIN);
  }
  onWin(e) {
    if (e.pointerType !== 'mouse' || phone()) return;
    clearTimeout(this.t.leave);
    this.restSoon(REST_AGAIN);
  }
  onLeave(e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(this.t.pick); this.pend = -1;
    this.leaveSoon();
  }
  // 500 ms after the pointer has left the list and the window (and keyboard focus has left the rows): the gray
  // lifts and the window's motion eases back. The window keeps its site and its row stays open.
  leaveSoon() {
    clearTimeout(this.t.leave);
    this.t.leave = setTimeout(() => { if (!this.hovered() && !this.keyed()) this.calm(); }, LEAVE);
  }
  hovered() { return this.lt.matches(':hover') || this.win.matches(':hover'); }
  keyed() { const a = document.activeElement; return !!a && this.list.contains(a) && a.matches(':focus-visible'); }
  calm() { this.setGray(false); clearTimeout(this.t.rest); this.screen.calm(); }
  setGray(on) { this.root.classList.toggle('hovering', on && !phone()); }
  restSoon(ms) { clearTimeout(this.t.rest); this.t.rest = setTimeout(() => this.rest(), ms); }
  // Only a mouse rests: touch screens have no hover (a tap leaves :hover behind), so their window stays still.
  rest() { if (!phone() && this.ptr === 'mouse' && this.hovered()) this.screen.rest(); }
  // Scrolling alone changes nothing: the window and the open row keep their site; the gray lifts so the whole
  // list reads, and any rest motion eases back. Moving the pointer then picks again (3.6).
  userScroll() {
    cancelAnimationFrame(this.glideRaf); this.glideRaf = 0;
    clearTimeout(this.t.pick); clearTimeout(this.t.rest); this.pend = -1;
    this.setGray(false); this.screen.calm();
  }
  // A click opens the project page. A tap (phones, and touch screens without hover) opens the row first;
  // a second tap on the open row opens the page (4.3).
  onClick(e) {
    const a = e.target.closest('a.name');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab etc. stays native
    e.preventDefault();
    const i = +a.closest('.row').dataset.i;
    const tap = e.detail !== 0 && (phone() || (this.downType !== 'mouse' && performance.now() - this.downAt < 1500));
    if (tap && i !== this.sel) this.select(i, { tap: true });
    else this.open(i);
  }
  // The project page, grown from the window when it shows that site (as a tile's picture grows today).
  open(i) {
    hooks.go(this.view.tiles[i].hash, { from: i === this.sel ? this.screen.current() : null });
  }
  // Tab reaches the rows: a row with keyboard focus looks like a hovered one, with the focus ring.
  onFocusIn(e) {
    const a = e.target.closest('a.name');
    if (!a || this.focusing || performance.now() - this.downAt < 600) return;   // a click or tap acts on its own
    clearTimeout(this.t.leave);
    const i = +a.closest('.row').dataset.i, kb = a.matches(':focus-visible');
    if (kb) this.setGray(true);
    if (i !== this.sel) this.select(i, { reveal: true });
    else if (kb) this.reveal(i);
  }
  // Arrow up and down: the next row, with the same changes as hover; the list glides to keep it in view (3.5).
  key(k) {
    if (k !== 'ArrowUp' && k !== 'ArrowDown') return;
    const i = Math.max(0, Math.min(this.rows.length - 1, this.sel + (k === 'ArrowDown' ? 1 : -1)));
    clearTimeout(this.t.pick); this.pend = -1;
    this.setGray(true);
    if (i !== this.sel) this.select(i, { reveal: true }); else this.reveal(i);
    this.focusRow(i);
  }
  focusRow(i) {
    const a = this.rows[i] && this.rows[i].querySelector('a.name');
    if (!a) return;
    this.focusing = true;
    a.focus({ preventScroll: true });
    this.focusing = false;
  }

  // ---------- the open row ----------
  // Row i opens and the old one closes, together: the dash moves, the window and the result line crossfade
  // (3.2 to 3.4). An open row above the view closes at once and the scroll makes up for its height, so the
  // rows in view do not jump and the name under the pointer stays where it is (3.6).
  select(i, { reveal = false, tap = false } = {}) {
    const old = this.sel;
    if (i === old || !this.rows[i]) return;
    const sc = this.scroller(), a = this.rows[old], b = this.rows[i];
    cancelAnimationFrame(this.glideRaf); this.glideRaf = 0;
    if (old < i && a.getBoundingClientRect().bottom <= sc.getBoundingClientRect().top + 0.5) {
      const h = a.querySelector('.dw').offsetHeight;
      this.instantly(a, () => a.classList.remove('open'));
      this.setScroll(sc, sc.scrollTop - h);
    } else a.classList.remove('open');
    a.classList.remove('on');
    b.classList.add('on', 'open');
    this.sel = i;
    this.placeDash();
    this.show(i);
    if (reveal) this.reveal(i);
    else if (tap) this.glide(sc, this.tapTo(i, sc), TAP_GLIDE);
    this.restSoon(REST);
  }
  instantly(row, fn) {
    const els = [row.querySelector('.dw'), row.querySelector('.in')];
    els.forEach((el) => { el.style.transition = 'none'; });
    fn();
    void row.offsetHeight;
    els.forEach((el) => { el.style.transition = ''; });
  }
  show(i) {
    const t = this.view.tiles[i];
    this.screen.show(i);
    this.metrics.forEach((m, j) => { m.classList.toggle('on', j === i); if (j === i) m.removeAttribute('aria-hidden'); else m.setAttribute('aria-hidden', 'true'); });
    this.bar.textContent = t.site.domain;
    if (this.visit) { this.visit.href = t.site.url || '#'; this.visit.hidden = !t.site.url; }
    hooks.caption(t);
  }
  // A tap: on a phone the row glides to the top of the list tile; on a touch screen the keys' rule.
  tapTo(i, sc) {
    const g = this.settled(i, sc);
    return phone() ? tapTarget({ top: g.top, y: sc.scrollTop, vh: sc.clientHeight, max: g.max })
      : revealTarget({ top: g.top, h: g.h, y: sc.scrollTop, vh: sc.clientHeight, max: g.max });
  }
  reveal(i, ms = KEY_GLIDE) {
    const sc = this.scroller(), g = this.settled(i, sc);
    this.glide(sc, revealTarget({ top: g.top, h: g.h, y: sc.scrollTop, vh: sc.clientHeight, max: g.max }), ms);
  }
  // At once, the open row in view: after Back from its project page, or a pick of a row further down. A row
  // whose name already shows with room under it stays where it is (the first row rests unscrolled).
  toOpen() {
    const sc = this.scroller(), g = this.settled(this.sel, sc), y = sc.scrollTop, vh = sc.clientHeight;
    const shows = g.top >= y && g.top + Math.min(g.h, vh / 3) <= y + vh;
    const to = shows ? null : this.tapTo(this.sel, sc);
    if (to != null) this.setScroll(sc, to);
    this.fades();
  }
  setScroll(sc, y) { sc.scrollTop = y; }
  // The list's glide on the soft curve; it holds the end a moment longer, while the rows finish opening.
  glide(sc, to, ms) {
    cancelAnimationFrame(this.glideRaf); this.glideRaf = 0;
    if (to == null) return;
    if (still()) { this.setScroll(sc, to); return; }
    const y0 = sc.scrollTop, t0 = performance.now();
    const step = (now) => {
      const t = now - t0;
      this.setScroll(sc, y0 + (to - y0) * soft(t / ms));
      this.glideRaf = t < ms + SETTLE ? requestAnimationFrame(step) : 0;
    };
    this.glideRaf = requestAnimationFrame(step);
  }

  destroy() {
    Object.values(this.t).forEach(clearTimeout);
    cancelAnimationFrame(this.glideRaf); cancelAnimationFrame(this.fadeRaf);
    this.screen.destroy();
    this.stage.classList.remove('ix-on', 'ix-top', 'ix-bottom');
    for (const k of ['--ixL', '--ixG', '--ixT', '--ixW']) this.stage.style.removeProperty(k);
  }
}

// The stage outlives the views: its listeners are added once and go to the index on it, if any.
let wired = false;
function wireStage(stage) {
  if (wired) return;
  wired = true;
  const to = (fn) => () => { const x = live(); if (x) fn(x); };
  stage.addEventListener('wheel', to((x) => x.userScroll()), { passive: true });   // the wheel scrolls the list, over the window too
  stage.addEventListener('touchmove', to((x) => x.userScroll()), { passive: true });
  stage.addEventListener('scroll', to((x) => x.onScroll()), { passive: true });
  document.addEventListener('keydown', (e) => { if (/^(PageUp|PageDown|Home|End)$/.test(e.key)) to((x) => x.userScroll())(); }, true);
  addEventListener('resize', to((x) => x.resized()));
  if (document.fonts) document.fonts.ready.then(to((x) => x.layout()));   // the rows' heights in Nunito
}

// ---------- for home/render.js and home/app.js ----------
// After stageHTML has written the index: its behavior. Returns the tiles the loader may land on: the
// window's screen (5).
export function mountIndex(view, stage) {
  unmountIndex();
  wireStage(stage);
  cur = new Index(view, stage);
  return { tiles: [cur.screen.el] };
}
export function unmountIndex() {
  if (cur) cur.destroy();
  cur = null;
}
// The loader's revealTiles() (0.45 s): the rows come in 45 ms apart with the tiles' entrance; the window's
// frame, bar and result line fade in with them. The screen is the loader's: it shows at 0.72 s.
export function revealIndex() {
  const x = live();
  if (!x || !x.root.classList.contains('held')) return;
  x.rows.forEach((r, i) => { r.style.animationDelay = `${Math.min(i + 1, 12) * 45}ms`; });
  const ask = x.root.querySelector('.ask');
  if (ask) ask.style.animationDelay = `${Math.min(x.rows.length + 1, 12) * 45}ms`;
  x.root.classList.remove('held');
}
// Arrow keys and Enter or Space, from home/app.js; false when no index is on the stage.
export function indexKey(k) {
  const x = live();
  if (!x) return false;
  x.key(k);
  return true;
}
export function indexActivate(e) {
  const x = live(), t = e.target;
  if (!x) return false;
  const a = t instanceof Element ? t.closest('a.name') : null;
  if (a && x.list.contains(a)) { e.preventDefault(); x.open(+a.closest('.row').dataset.i); return true; }
  if (t === document.body || t === document.documentElement) { e.preventDefault(); x.open(x.sel); return true; }
  return false;
}
// After a navigation: real focus on the open row's link (no gray: that is for hover and keys).
export function indexFocus() {
  const x = live();
  if (x) x.focusRow(x.sel);
}
// For the loader's hand-off: where focus goes once it has landed.
export function indexFocusTarget() {
  const x = live();
  return x ? x.rows[x.sel].querySelector('a.name') : null;
}

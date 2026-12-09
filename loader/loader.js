// The homepage loader of keesleemeijer.com: one question, four ways in, and one move into the
// homepage. Plain ES module, no dependencies, no build step. It loads loader.css itself.
//
//   import { openLoader } from '/loader/loader.js';
//   openLoader({ choices, firstVisit, preload, onPick, onSkip, question });
//
//   question: the heading; default 'What brings you here?' (a reopen asks another).
//   choices: four of { id, label, quote?, pictures:[{ src, caption?, focus? }] }. The quote shows
//   under the row once the bird has landed on that choice (round 10).
//
// The contract with the homepage (design doc, section 7.3):
//
//   onPick(id, picture)  Render that branch in place, without its own zoom, with `picture` (same
//                        src, cropped around the same focus with object-fit: cover and
//                        object-position at the focus) as the first, focused tile. Hold back the
//                        chrome (path, side buttons, caption, status bar) and the other tiles.
//                        Return { firstTile, logo, path, revealChrome, revealTiles, focus? }.
//                        firstTile is the box the picture lands in: a branch may give its own box
//                        instead of a tile (the homepage's Websites index gives its window's
//                        screen, the picture whole at 16:10, and the picked site keeps its place
//                        in the list). The copy lands on that box's own crop (its img's
//                        object-fit: cover and object-position).
//   onSkip(pictures)     The same for Home, with the four pictures the blocks were showing (row
//                        order) as the branch covers where it can. Return
//                        { tiles: [four branch tiles, null where there is none], logo, path,
//                          revealChrome, revealTiles, focus? }.
//
//   The loader hides firstTile (or tiles) and logo while it moves into them and shows them at
//   0.72 s; the homepage renders them as they will finally look. It calls revealChrome() at 0.35 s
//   and revealTiles() at 0.45 s. It wraps the path's letters in spans for the bird's walk and
//   unwraps them when the bird has left. Focus then moves to `focus`, or the first tile.
//
// The returned handle: { close(), done } (done resolves when the loader and the bird are gone),
// plus `sim`, the fake clock the demo uses to render exact frames.

import { Bird, svgEl, n2, clamp, clamp01, lerp, easeSine, backOut, spring, S0, seeded } from './bird.js';

/* ---------- The references' numbers ---------- */
const VB = [-44, -236, 578, 290];                         // the row's drawing box (desktop reference)
export const ROW = { W:490, GAP:10, OPEN:214, NARROW:(490 - 3 * 10 - 214) / 3, EVEN:(490 - 3 * 10) / 4, H:140, H_OPEN:180 };
export const STACK = { GAP:6, H_OPEN:178, H_NAR:58, LAB:21, LEDGE:56, TOP:64 };   // LAB 19 to 21 for the larger labels (round 10)
const BIRD_H = 35.2;          // the bird's height at scale 1, feet to the top of its head
const RADIUS = 10, DIP = 3.2, SLIDE = 4800, XFADE = .3, WAIT = 250, SPEED = .85;
const MAX_SCALE = 2;          // px per row unit at most (9.7)
const STACK_BELOW = 600;      // viewports narrower than this get the phone stack
const MOVE = 700, MOVE_END = 720, SWAP_AT = 640, CHROME_AT = 350, TILES_AT = 450, TEXT_FADE = 250;
const BIRD_ROW = .85, BIRD_STACK = .78;   // the bird's scale on the row and on the stack (round 10)
// The quote under the row (round 10): it comes after the bird lands, word by word.
const QUOTE_DELAY = 350, QUOTE_OUT = 250, WORD_START = 120, WORD_GAP = 45, WORD_FADE = 600, WORD_RISE = 700, RULE_IN = 800;
const K_ARM = 'M18.5,23.97c9.94-.87,12.45-15.95,23.11-22.78,2.99-1.92,7.08-1.36,9.21,1.49,2.39,3.21,1.49,7.7-1.84,9.76-4.18,2.58-11.25,7.98-14.79,11.49-3.53,3.52-3.53,5.16-3.53,6.8s0,3.28,3.53,6.79c3.47,3.46,10.36,8.73,14.57,11.36,3.08,1.92,4.33,5.95,2.56,9.12-1.88,3.37-6.16,4.46-9.41,2.46-10.81-6.67-13.33-21.8-23.13-22.94-.68-.08-1.19-.64-1.19-1.33v-11.23c0-.52.39-.95.91-1Z';
const TEXT = { kicker:'Kees Leemeijer', question:'What brings you here?', skip:'Skip, show me everything' };

/* ---------- Pure helpers (unit tested in loader/test) ---------- */
// The loader's text: a non-empty `question` option replaces the default question.
export function loaderText(o = {}) {
  const q = o.question;
  return { ...TEXT, question: typeof q === 'string' && q.trim() ? q : TEXT.question };
}
// The homepage's ease, cubic-bezier(.2,.7,.2,1), so the move matches its own animations.
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 6; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; } return Y(clamp01(t)); };
}
export const EASE = bezier(.2, .7, .2, 1);
const CSS_EASE = bezier(.25, .1, .25, 1);
const inOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// The row: target width and height of each block (all equal before the first one opens).
export function rowTargets(openK, n = 4) {
  return Array.from({ length:n }, (_, k) => openK < 0 ? { w:ROW.EVEN, h:ROW.H } : { w:k === openK ? ROW.OPEN : ROW.NARROW, h:k === openK ? ROW.H_OPEN : ROW.H });
}
// The stack's picture heights, shrunk to fit a short screen (never below 55 %).
export function stackFit(availH, n = 4) {
  const fixed = STACK.LEDGE + n * (STACK.LAB + STACK.GAP), pics = STACK.H_OPEN + (n - 1) * STACK.H_NAR;
  const k = clamp((availH - fixed) / pics, .55, 1);
  return { hOpen:STACK.H_OPEN * k, hNar:STACK.H_NAR * k, hEq:pics * k / n };
}
// The stack: target height of each picture and of the ledge above it (where the bird stands).
export function stackTargets(openK, birdK, fit, n = 4) {
  return Array.from({ length:n }, (_, k) => ({ h:openK < 0 ? fit.hEq : k === openK ? fit.hOpen : fit.hNar, ledge:k === birdK ? STACK.LEDGE : 0 }));
}
// The quote's word i at t ms after it starts: opacity, blur (px) and rise (px). Each word comes
// into focus 45 ms after the one before; with reduced motion the whole quote just fades in.
export function quoteWord(t, i, reduced = false) {
  if (reduced) return { o:clamp01(t / 300), blur:0, y:0 };
  const u = t - WORD_START - i * WORD_GAP, f = CSS_EASE(clamp01(u / WORD_FADE));
  return { o:f, blur:5 * (1 - f), y:5 * (1 - EASE(clamp01(u / WORD_RISE))) };
}
export function quoteDone(t, n, reduced = false) {
  return reduced ? t >= 300 : t >= Math.max(RULE_IN, WORD_START + Math.max(0, n - 1) * WORD_GAP + WORD_RISE);
}
// Cover the box (x, y, w, h) with a picture of aspect ar, keeping the focus point in view.
export function coverBox(ar, focus, x, y, w, h, z = 1) {
  const [fx, fy] = focus || [.5, .5];
  const iw = Math.max(w, h * ar) * z, ih = iw / ar;
  return { x:clamp(x + w / 2 - fx * iw, x + w - iw, x), y:clamp(y + h / 2 - fy * ih, y + h - ih, y), w:iw, h:ih };
}

/* ---------- Small DOM helpers ---------- */
const CSS_HREF = new URL('./loader.css', import.meta.url).href;
function ensureCss() {
  let link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l => l.href === CSS_HREF);
  if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = CSS_HREF; document.head.appendChild(link); }
  if (link.sheet) return Promise.resolve();
  return new Promise(res => { link.addEventListener('load', res, { once:true }); link.addEventListener('error', res, { once:true }); setTimeout(res, 3000); });
}
// The box the K is drawn in (an SVG with the K's viewBox, fitted with "meet").
function drawnBox(el) {
  const svg = el.tagName.toLowerCase() === 'svg' ? el : el.querySelector('svg');
  const r = (svg || el).getBoundingClientRect(), vb = svg && svg.viewBox && svg.viewBox.baseVal;
  const aw = vb && vb.width ? vb.width : 52.16, ah = vb && vb.height ? vb.height : 61.46;
  const sc = Math.min(r.width / aw, r.height / ah), w = aw * sc, h = ah * sc;
  return { x:r.left + (r.width - w) / 2, y:r.top + (r.height - h) / 2, w, h };
}
const setT = (el, v) => { if (el._t !== v) { el._t = v; el.style.transform = v; } };
const setO = (el, v) => { v = n2(v); if (el._o !== v) { el._o = v; el.style.opacity = v; } };
const setA = (el, k, v) => { v = typeof v === 'number' ? n2(v) : v; if (el['_' + k] !== v) { el['_' + k] = v; el.setAttribute(k, v); } };

let SEQ = 0;

class Loader {
  constructor(o) {
    this.o = o; this.id = ++SEQ;
    this.choices = o.choices.slice(0, 4); this.n = this.choices.length;
    this.text = loaderText(o);
    this.first = o.firstVisit !== false;
    this.reduced = o.reducedMotion != null ? !!o.reducedMotion : matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.manual = !!o.manualClock;
    this.rnd = this.manual ? seeded(7) : Math.random;
    Object.assign(this, {
      now:0, openK:-1, openedAt:-1e9, keySug:null, ptr:null, ptrType:'mouse', movedAt:0, sug:{ k:null, since:0 }, down:null, ptrClearAt:null, suppressClick:false,
      Tb:null, fullAt:0, pS:S0(), inputReady:false, birdIn:false, picked:false, move:null, fading:null, res:null, letters:[], hidden:new Map(), dead:false,
      pics:new Map(), loadN:0, loadTotal:0, raf:0, last:0, started:false
    });
    this.done = new Promise(r => { this.resolveDone = r; });
    // Cover the page at once; the content comes when the stylesheet is in.
    const root = this.root = document.createElement('div');
    root.className = 'kl-loader';
    root.style.cssText = 'position:fixed;inset:0;z-index:1000;background:#f7f8f9';
    if (!this.first) root.style.opacity = 0;
    document.body.appendChild(root);
    this.htmlOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    this.preload();
    this.ready = Promise.all([ensureCss(), document.fonts ? document.fonts.ready : null]).then(() => {
      if (this.dead) return;
      this.build(); this.measure(); this.started = true;
      if (!this.manual) this.startLoop();
    });
    this.allLoaded = this.ready.then(() => Promise.all([...this.pics.values()].map(p => p.wait)));
  }

  /* ---------- Pictures and the K bar's progress (8.1) ---------- */
  pic(src) {
    let p = this.pics.get(src);
    if (p) return p;
    p = { src, ar:0, at:null };
    const im = new Image();
    p.wait = new Promise(res => {
      im.onload = () => { p.ar = im.naturalWidth / im.naturalHeight || 1.5; p.at = this.now; res(); this.counted(p); };
      im.onerror = () => { p.failed = true; res(); this.counted(p); };
    });
    im.decoding = 'async'; im.src = src; p.img = im;
    this.pics.set(src, p);
    return p;
  }
  preload() {
    // The bar counts the first picture of each choice plus `preload`; the others load after.
    const firsts = this.choices.map(c => c.pictures && c.pictures[0] && c.pictures[0].src).filter(Boolean);
    const counted = [...new Set([...firsts, ...(this.o.preload || [])])];
    this.loadTotal = counted.length;
    counted.forEach(src => { this.pic(src).counts = true; });
    this.choices.forEach(c => (c.pictures || []).forEach(q => this.pic(q.src)));
  }
  counted(p) {
    if (!p.counts || p.done) return;
    p.done = true; this.loadN++;
    if (this.loadN >= this.loadTotal) this.fullAt = this.now;
  }
  picAlpha(p) { return p.at == null ? 0 : this.reduced ? 1 : clamp01((this.now - p.at) / 400); }

  /* ---------- The DOM ---------- */
  build() {
    const id = this.id, root = this.root;
    root.removeAttribute('style');
    if (!this.first) root.style.opacity = 0;
    Object.assign(root, { tabIndex:-1 });
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', `kl-q${id}`);
    root.innerHTML = `
      <div class="kl-top">
        <svg class="kl-k" viewBox="0 0 52.16 61.46" aria-hidden="true" focusable="false"><rect class="kl-k-bg" width="13.44" height="61.46" rx="3.66"/><rect class="kl-k-bar" width="13.44" height="61.46" rx="3.66"/><path class="kl-k-arm" d="${K_ARM}"/></svg>
        <p class="kl-kick">${TEXT.kicker}</p>
        <h2 class="kl-q" id="kl-q${id}"></h2>
      </div>
      <div class="kl-stage">
        <svg class="kl-art" aria-hidden="true" focusable="false"></svg>
        <div class="kl-choices"></div>
      </div>
      <div class="kl-under">
        <figure class="kl-quote" aria-hidden="true"><span class="kl-qrule"></span><span class="kl-qt"></span></figure>
        <button type="button" class="kl-skip">${TEXT.skip}</button>
      </div>`;
    const $ = s => root.querySelector(s);
    Object.assign(this, { kEl:$('.kl-k'), kBar:$('.kl-k-bar'), kArm:$('.kl-k-arm'), kick:$('.kl-kick'), q:$('.kl-q'), stage:$('.kl-stage'), art:$('.kl-art'), list:$('.kl-choices'), under:$('.kl-under'), skipBtn:$('.kl-skip'), quoteEl:$('.kl-quote'), qRule:$('.kl-qrule'), qText:$('.kl-qt'), qWords:[], qt:null, qNext:null });
    this.q.textContent = this.text.question;   // the question as text, never parsed as HTML
    setT(this.kBar, 'scaleY(0)'); setO(this.kArm, 0);
    [this.kick, this.q, this.skipBtn].forEach(e => setO(e, 0));
    setT(this.qRule, 'scaleX(0)');
    const art = this.art, defs = svgEl('defs', {}, art);
    // Narrow blocks: a cool gray duotone, #4a525a to #eceff2 (the CV's grays).
    const duo = svgEl('filter', { id:`kl-duo${id}`, 'color-interpolation-filters':'sRGB' }, defs);
    svgEl('feColorMatrix', { type:'matrix', values:'.3 .55 .15 0 0 .3 .55 .15 0 0 .3 .55 .15 0 0 0 0 0 1 0' }, duo);
    const ct = svgEl('feComponentTransfer', {}, duo);
    svgEl('feFuncR', { type:'table', tableValues:'.290 .925' }, ct); svgEl('feFuncG', { type:'table', tableValues:'.322 .937' }, ct); svgEl('feFuncB', { type:'table', tableValues:'.353 .949' }, ct);
    this.blocks = this.choices.map((c, k) => {
      const pics = c.pictures || [];
      const b = { k, c, pics, w:ROW.EVEN, wS:S0(ROW.EVEN), hS:S0(ROW.H), ledS:S0(0), x:0, top0:0, lab0:0, H:ROW.H, rise:0, dip:0, v:0, target:0, cur:0, shown:null, slideT0:0, capIdx:-1, topIdx:-1, z:[] };
      b.g = svgEl('g', { class:'kl-blk' }, art);
      b.mv = svgEl('g', {}, b.g);
      b.face = svgEl('path', { class:'kl-face' }, b.mv);
      const cp = svgEl('clipPath', { id:`kl-c${id}-${k}` }, defs); b.clip = svgEl('path', {}, cp);
      b.duoG = svgEl('g', { 'clip-path':`url(#kl-c${id}-${k})` }, b.mv);
      b.duo = svgEl('image', { preserveAspectRatio:'none', filter:`url(#kl-duo${id})` }, b.duoG);
      b.picG = svgEl('g', { 'clip-path':`url(#kl-c${id}-${k})` }, b.mv);
      b.imgs = pics.map(q => svgEl('image', { href:q.src, preserveAspectRatio:'none' }, b.picG));
      // The real, focusable button (9.6). Its labels are drawn inside it, at fixed sizes (9.7).
      const btn = b.btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'kl-choice'; btn.tabIndex = -1; btn.setAttribute('aria-label', c.label);
      btn.innerHTML = `<span class="kl-n" aria-hidden="true"><span class="kl-n-t"></span></span><span class="kl-o" aria-hidden="true"><i class="kl-dot"></i><span class="kl-o-t"></span><span class="kl-cap" id="kl-cap${id}-${k}"></span></span><span class="kl-sr" id="kl-qd${id}-${k}"></span>`;
      b.labN = btn.querySelector('.kl-n'); b.labNt = btn.querySelector('.kl-n-t'); b.labO = btn.querySelector('.kl-o'); b.cap = btn.querySelector('.kl-cap');
      b.labNt.textContent = c.label; btn.querySelector('.kl-o-t').textContent = c.label;
      b.qd = btn.querySelector('.kl-sr'); b.qd.textContent = c.quote || '';
      btn.addEventListener('click', e => this.onChoiceClick(k, e));
      btn.addEventListener('focus', () => this.onChoiceFocus(k));
      this.list.appendChild(btn);
      return b;
    });
    this.bird = new Bird({ parent:art, rnd:this.rnd, reduced:this.reduced, speed:SPEED });
    this.bird.perch = k => this.perch(k);
    this.bird.onTakeOff = k => { const b = this.blocks[k]; if (b && !this.reduced) { b.target = 0; b.v -= 26; } };
    this.bird.onLand = (k, now) => {
      const b = this.blocks[k]; if (!b) return;
      if (!this.reduced) { b.v += 44; b.target = DIP; }
      if (this.openK < 0) this.setOpen(k, now);
      if (k === this.openK && !this.picked) this.showQuote(k, now);   // the quote waits for the bird
    };
    // Input.
    root.addEventListener('pointermove', e => this.onPointerMove(e));
    root.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') this.ptr = null; });
    root.addEventListener('pointerdown', e => this.onPointerDown(e));
    this.onUp = e => this.onPointerUp(e);
    window.addEventListener('pointerup', this.onUp); window.addEventListener('pointercancel', this.onUp);
    root.addEventListener('keydown', e => this.onKey(e));
    this.skipBtn.addEventListener('click', () => this.skip());
    this.onResize = () => this.resized();
    window.addEventListener('resize', this.onResize);
    if (document.fonts) document.fonts.addEventListener('loadingdone', this.onResize); // label widths
    this.onVis = () => { if (document.hidden) this.stopLoop(); else if (!this.manual && this.alive()) this.startLoop(); };
    document.addEventListener('visibilitychange', this.onVis);
    // A dialog that keeps focus (9.6): the rest of the page is inert while it is open.
    this.live = document.createElement('div');
    this.live.className = 'kl-sr'; this.live.setAttribute('aria-live', 'polite');
    document.body.appendChild(this.live);
    this.inerted = [...document.body.children].filter(el => el !== root && el !== this.live && !el.inert && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName) && !el.classList.contains('kl-birds') && !el.classList.contains('kl-sr'));
    this.inerted.forEach(el => { el.inert = true; });
    this.prevFocus = document.activeElement;
    root.focus({ preventScroll:true });
  }

  /* ---------- Geometry: row units or stack pixels to screen pixels ---------- */
  measure() {
    if (!this.blocks || !this.root.isConnected) return;
    const stack = innerWidth < STACK_BELOW, changed = this.mode !== (stack ? 'stack' : 'row');
    this.mode = stack ? 'stack' : 'row';
    this.root.classList.toggle('kl-stack', stack);
    const r = this.stage.getBoundingClientRect(), W = r.width, H = r.height;
    if (!stack) {
      const s = Math.max(.1, Math.min(W / VB[2], H / VB[3], MAX_SCALE));
      this.geo = { s, vbx:VB[0] - (W / s - VB[2]) / 2, vby:VB[1] - (H / s - VB[3]) / 2, left:r.left, top:r.top };
      this.art.setAttribute('viewBox', `${n2(this.geo.vbx)} ${n2(this.geo.vby)} ${n2(W / s)} ${n2(H / s)}`);
    } else {
      this.SW = W; this.fit = stackFit(H - STACK.TOP, this.n);
      this.geo = { s:1, vbx:0, vby:-STACK.TOP, left:r.left, top:r.top };
      this.art.setAttribute('viewBox', `0 ${-STACK.TOP} ${n2(W)} ${n2(H)}`);
    }
    const s = this.geo.s;
    this.blocks.forEach(b => {
      b.labN.style.width = stack ? '' : `${n2(ROW.NARROW * s - 4)}px`;
      b.labN.style.transform = 'none'; b.labN._t = null;
      b.labNW = b.labNt.getBoundingClientRect().width || 60;
    });
    const B = this.bird;
    B.scale = stack ? BIRD_STACK : BIRD_ROW; B.topFeet = stack ? -60 : -200;
    if (changed && this.started) {
      // Rotated across the breakpoint: everything takes its place at once.
      this.layout(0, true);
      if (B.shown && B.mode === 'row') { B.fl = null; B.crouch = null; B.k = this.openK >= 0 ? this.openK : 0; B.landT = -1e9; [B.x, B.y] = this.perch(B.k); }
    }
  }
  resized() {
    if (this.root.isConnected && !this.move && !this.fading && this.started) {
      this.measure();
      // Place the labels and buttons again now (the loop may be paused, or on the fake clock).
      this.blocks.forEach(b => this.drawBlock(b, this.now));
      if (this.bird.shown && this.bird.mode === 'row') this.bird.step(this.now, 0, { ptr:this.ptr, movedAt:this.movedAt });
    }
    if (this.layer && this.res && this.res.logo) { this.exitK(); this.bird.remeasure(); }
  }
  toPx(x, y) { const g = this.geo; return [(x - g.vbx) * g.s, (y - g.vby) * g.s]; }
  toClient(x, y) { const g = this.geo, p = this.toPx(x, y); return [p[0] + g.left, p[1] + g.top]; }
  toUnits(e) { const g = this.geo; return { x:(e.clientX - g.left) / g.s + g.vbx, y:(e.clientY - g.top) / g.s + g.vby }; }

  /* ---------- The row and the stack ---------- */
  hasBird(b) {
    const B = this.bird;
    return B.shown && B.mode === 'row' && (B.k === b.k || (B.fl && B.fl.k === b.k) || (B.crouch && B.k === b.k));
  }
  layout(dt, snap) {
    const sn = snap || this.reduced;
    if (this.mode === 'row') {
      const T = rowTargets(this.openK, this.n);
      let x = 0;
      this.blocks.forEach(b => {
        const t = T[b.k];
        if (sn) { b.wS = S0(t.w); b.hS = S0(t.h); } else { spring(b.wS, t.w, 7.5, dt); spring(b.hS, t.h, 7.5, dt); }
        b.w = b.wS.x; b.H = b.hS.x; b.x = x; x += b.w + ROW.GAP;
      });
    } else {
      const F = this.fit, bk = this.blocks.findIndex(b => this.hasBird(b)), T = stackTargets(this.openK, bk, F, this.n);
      let y = 0;
      this.blocks.forEach(b => {
        const t = T[b.k];
        if (sn) { b.hS = S0(t.h); b.ledS = S0(t.ledge); } else { spring(b.hS, t.h, 7.5, dt); spring(b.ledS, t.ledge, 7.5, dt); }
        y += b.ledS.x; b.top0 = y; b.H = b.hS.x; y += b.H; b.lab0 = y; y += STACK.LAB + STACK.GAP;
      });
    }
  }
  openness(b) {
    return this.mode === 'row' ? clamp01((b.w - ROW.NARROW) / (ROW.OPEN - ROW.NARROW)) : clamp01((b.H - this.fit.hNar) / (this.fit.hOpen - this.fit.hNar));
  }
  rise(b) { return this.reduced ? 1 : backOut(b.rise); }
  top(b) { return this.mode === 'row' ? -b.H * this.rise(b) + b.dip : b.top0 + b.dip; }
  perch(k) {
    const b = this.blocks[k];
    if (!b) return [0, 0];
    if (this.mode === 'row') { const o = this.openness(b); return [b.x + b.w * (.5 + .16 * o), this.top(b)]; }
    return [this.SW * .72, this.top(b)];
  }
  // The block's visible rectangle, in its own units.
  blockBox(b) {
    if (this.mode === 'row') { const e = this.rise(b); return { x:b.x, y:-b.H * e + b.dip, w:b.w, h:b.H }; }
    const ty = this.reduced ? b.dip : 26 * (1 - backOut(b.rise)) + b.dip;
    return { x:0, y:b.top0 + ty, w:this.SW, h:b.H, ty };
  }
  drawBlock(b, now) {
    const row = this.mode === 'row', o = this.openness(b), s = this.geo.s, isOpen = b.k === this.openK;
    let x, y, w, h, ty;
    if (row) { ty = b.H * (1 - this.rise(b)) + b.dip; x = b.x; y = -b.H; w = b.w; h = b.H; }
    else { ty = this.blockBox(b).ty; x = 0; y = b.top0; w = this.SW; h = b.H; }
    setA(b.mv, 'transform', `translate(0,${n2(ty)})`);
    const gOp = this.reduced || !row ? clamp01(b.rise * (this.reduced ? 1 : 1.6)) : 1;
    setO(b.mv, gOp);
    const d = rrect(x, y, w, h, RADIUS);
    setA(b.face, 'd', d); setA(b.clip, 'd', d);
    // Open: the branch's pictures fill the block in color, cross-fading every 4.8 s with a slow zoom.
    const fadeO = this.reduced ? (isOpen ? clamp01((now - this.openedAt) / 250) : 0) : clamp01((o - .3) / .5);
    setO(b.picG, fadeO);
    b.picG.style.display = fadeO > 0 ? '' : 'none';
    const n = b.pics.length;
    let ci = b.cur;
    if (fadeO > 0 && n) {
      const t = now - b.slideT0;
      let i = b.cur, f = 0, nx = -1, xf = 0;
      if (!this.reduced) { i = (b.cur + Math.floor(t / SLIDE)) % n; f = (t % SLIDE) / SLIDE; if (n > 1) { nx = (i + 1) % n; xf = easeSine((f - (1 - XFADE)) / XFADE); } }
      b.imgs.forEach((im, j) => {
        const P = this.pic(b.pics[j].src), life = j === i ? f : 0;
        const op = (j === i ? 1 : j === nx ? xf : 0) * this.picAlpha(P);
        setO(im, op);
        b.z[j] = this.reduced ? 1 : 1.06 - .06 * easeSine(life);
        if (op > 0 && P.ar) placeImage(im, coverBox(P.ar, b.pics[j].focus, x, y, w, h, b.z[j]));
      });
      if (nx >= 0 && b.topIdx !== nx) { b.topIdx = nx; b.picG.appendChild(b.imgs[nx]); }
      ci = xf > .5 ? nx : i;
      if (isOpen) b.shown = ci;
    }
    // Narrow: the picture the block last showed, toned, cropped around its subject.
    if (n) {
      const P = this.pic(b.pics[b.cur].src);
      if (b.duoSrc !== b.cur) { b.duoSrc = b.cur; b.duo.setAttribute('href', P.src); }
      setO(b.duo, this.picAlpha(P));
      if (P.ar) placeImage(b.duo, coverBox(P.ar, b.pics[b.cur].focus, x, y, w, h));
      if (ci !== b.capIdx) { b.capIdx = ci; b.cap.textContent = b.pics[ci].caption || ''; }
    }
    // The button over the block, and the labels under it (fixed sizes, placed from the geometry).
    let nOp = 1 - clamp01((o - .1) / .3), oOp = clamp01((o - .5) / .4);
    if (this.reduced) { const t = isOpen ? now - this.openedAt : 1e9; oOp = isOpen ? clamp01((t - 125) / 125) : 0; nOp = this.openK < 0 ? .5 : isOpen ? 1 - clamp01(t / 125) : 1; }
    const btn = b.btn;
    if (row) {
      const [px, py] = this.toPx(x, y + ty), base = this.toPx(0, 0)[1], show = this.reduced ? b.rise : clamp01((b.rise - .6) / .4);
      setT(btn, `translate(${n2(px)}px,${n2(py)}px)`);
      if (btn._w !== n2(w * s)) { btn._w = n2(w * s); btn.style.width = btn._w + 'px'; }
      if (btn._h !== n2(h * s)) { btn._h = n2(h * s); btn.style.height = btn._h + 'px'; }
      const lx = n2(s);
      setT(b.labN, `translate(${lx}px,${n2(base + Math.max(6, 17 * s - 14) - py)}px) scale(${n2(Math.min(1, (w * s - 4) / b.labNW))})`);
      setT(b.labO, `translate(${lx}px,${n2(base + Math.max(4, 17 * s - 16.5) - py)}px)`);
      if (b.labO._mw !== n2(ROW.OPEN * s)) { b.labO._mw = n2(ROW.OPEN * s); b.labO.style.maxWidth = b.labO._mw + 'px'; }
      setO(b.labN, nOp * show); setO(b.labO, oOp * show);
      setO(btn, 1);
    } else {
      const [px, py] = this.toPx(0, b.top0 + ty), hh = b.lab0 + STACK.LAB - b.top0, base = b.lab0 + STACK.LAB - 7 + ty;
      setT(btn, `translate(${n2(px)}px,${n2(py)}px)`);
      if (btn._w !== n2(w)) { btn._w = n2(w); btn.style.width = btn._w + 'px'; }
      if (btn._h !== n2(hh)) { btn._h = n2(hh); btn.style.height = btn._h + 'px'; }
      setT(b.labN, `translate(2px,${n2(this.toPx(0, base)[1] - 13.3 - py)}px)`);
      setT(b.labO, `translate(0px,${n2(this.toPx(0, base)[1] - 15 - py)}px)`);
      if (b.labO._mw !== n2(w)) { b.labO._mw = n2(w); b.labO.style.maxWidth = b.labO._mw + 'px'; }
      setO(b.labN, nOp); setO(b.labO, oOp); setO(btn, gOp);
    }
    b.g.style.visibility = b.rise > 0 ? 'visible' : 'hidden';
  }
  setOpen(k, now) {
    if (k === this.openK || !this.blocks[k]) return;
    // The block that closes keeps the picture it was showing, now toned.
    if (this.openK >= 0) { const ob = this.blocks[this.openK]; if (ob.shown != null) ob.cur = ob.shown; }
    this.openK = k; this.openedAt = now;
    if (!this.qt || this.qt.k !== k) this.hideQuote(now);
    const b = this.blocks[k];
    b.slideT0 = now; b.capIdx = -1; b.shown = b.cur;
    this.roving();
    // Focus follows the suggestion (9.6).
    if (this.blocks.some(o => o.btn === document.activeElement)) this.focusChoice(k);
  }
  roving() {
    const on = this.inputReady ? (this.openK >= 0 ? this.openK : 0) : -1;
    this.blocks.forEach(b => {
      b.btn.tabIndex = b.k === on ? 0 : -1;
      if (b.k === this.openK) b.btn.setAttribute('aria-describedby', b.c.quote ? `${b.cap.id} ${b.qd.id}` : b.cap.id); else b.btn.removeAttribute('aria-describedby');
    });
  }
  /* ---------- The quote (round 10): after the bird lands on the open block ---------- */
  showQuote(k, now) {
    const q = this.qt;
    if (q && q.k === k && q.out == null) return;                   // already there (a second landing)
    if (q) { this.hideQuote(now); this.qNext = { k, at:now + QUOTE_DELAY }; return; }
    this.buildQuote(k, now + QUOTE_DELAY);
  }
  buildQuote(k, at) {
    const text = (this.choices[k] && this.choices[k].quote) || '';
    this.qText.textContent = ''; this.qWords = [];
    if (!text) return;
    const words = text.split(/\s+/).filter(Boolean);
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'kl-qw'; s.textContent = w; setO(s, 0);
      this.qText.appendChild(s); this.qWords.push(s);
      if (i < words.length - 1) this.qText.appendChild(document.createTextNode(' '));
    });
    setT(this.qRule, 'scaleX(0)'); setO(this.quoteEl, 1);
    this.qt = { k, at, out:null, done:false };
  }
  hideQuote(now) {
    this.qNext = null;
    if (this.qt && this.qt.out == null) this.qt.out = now;
  }
  drawQuote(now) {
    const q = this.qt;
    if (!q) return;
    if (q.out != null) {
      const a = 1 - clamp01((now - q.out) / QUOTE_OUT);
      setO(this.quoteEl, a);
      if (a > 0) return;
      this.qt = null; this.qText.textContent = ''; this.qWords = [];
      const nx = this.qNext; this.qNext = null;
      if (nx && nx.k === this.openK && !this.picked) this.buildQuote(nx.k, Math.max(nx.at, now));
      return;
    }
    if (q.done) return;
    const t = now - q.at;
    setT(this.qRule, `scaleX(${n2(this.reduced ? (t >= 0 ? 1 : 0) : EASE(clamp01(t / RULE_IN)))})`);
    this.qWords.forEach((s, i) => {
      const w = quoteWord(t, i, this.reduced), f = w.blur > .02 ? `blur(${n2(w.blur)}px)` : 'none';
      setO(s, w.o);
      if (s._f !== f) { s._f = f; s.style.filter = f; }
      setT(s, w.y > .02 ? `translateY(${n2(w.y)}px)` : 'none');
    });
    if (quoteDone(t, this.qWords.length, this.reduced)) q.done = true;
  }
  focusChoice(k) { this.focusing = true; this.blocks[k].btn.focus({ preventScroll:true }); this.focusing = false; }

  /* ---------- Input (5.3, 5.6, 5.7, 8.2) ---------- */
  setPtr(q) {
    if (!q) { this.ptr = null; return; }
    const o = this.ptr;
    if (!o || Math.hypot(q.x - o.x, q.y - o.y) > 1.5) this.movedAt = this.now;
    this.ptr = q;
  }
  onPointerMove(e) {
    if (!this.geo) return;
    this.ptrType = e.pointerType;
    if (e.pointerType !== 'touch') { this.setPtr(this.toUnits(e)); if (this.mode === 'row') this.keySug = null; return; }
    const d = this.down;
    if (d && e.pointerId === d.id) { const q = this.toUnits(e); if (Math.hypot(q.x - d.q.x, q.y - d.q.y) > 8) d.moved = true; this.setPtr(q); }
  }
  onPointerDown(e) {
    if (!this.geo) return;
    this.ptrType = e.pointerType; this.suppressClick = false;
    if (e.pointerType === 'touch') { const q = this.toUnits(e); this.down = { id:e.pointerId, t:this.now, q, moved:false }; this.setPtr(q); this.ptrClearAt = null; }
  }
  onPointerUp(e) {
    const d = this.down;
    if (!d || e.pointerId !== d.id) return;
    this.down = null; this.ptrClearAt = this.now + 500;
    // A tap on the bird: it turns to look at you.
    if (!d.moved && this.now - d.t < 400 && this.inputReady && !this.picked && this.bird.hit(d.q)) { this.ptr = d.q; this.movedAt = this.now; this.ptrClearAt = this.now + 3200; this.suppressClick = true; }
  }
  onChoiceClick(k, e) {
    if (this.suppressClick) { this.suppressClick = false; return; }
    if (!this.inputReady || this.picked) return;
    // Touch (and the stack): a tap opens a picture, a tap on the open one picks it. A mouse click
    // or a key picks at once.
    const tapLike = e.detail !== 0 && (this.ptrType === 'touch' || this.mode === 'stack');
    if (tapLike && k !== this.openK) { this.keySug = k; return; }
    return this.pick(k);
  }
  onChoiceFocus(k) {
    if (this.focusing || !this.inputReady || this.picked) return;
    if (k !== this.openK) this.keySug = k;
  }
  onKey(e) {
    if (this.picked) return;
    const key = e.key;
    if (key === 'Escape') { e.preventDefault(); return this.skip(); }
    if (key === 'Tab') { this.trapTab(e); return; }
    if (!this.inputReady) return;
    const n = this.n, g = this.bird.goal();
    const base = this.keySug != null ? this.keySug : this.openK >= 0 ? this.openK : typeof g === 'number' ? g : 0;
    let k = null;
    if (key.length === 1 && key >= '1' && key <= String(n)) k = +key - 1;
    else if (key === 'ArrowRight' || key === 'ArrowDown') k = Math.min(n - 1, base + 1);
    else if (key === 'ArrowLeft' || key === 'ArrowUp') k = Math.max(0, base - 1);
    else if (key === 'Enter' && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); return this.pick(this.openK >= 0 ? this.openK : 0); }
    if (k != null) { e.preventDefault(); this.keySug = k; this.ptr = null; this.focusChoice(k); }
  }
  trapTab(e) {
    const list = [...this.root.querySelectorAll('button')].filter(b => b.tabIndex >= 0);
    e.preventDefault();
    if (!list.length) return;
    const i = list.indexOf(document.activeElement), m = list.length;
    list[i < 0 ? (e.shiftKey ? m - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + m) % m].focus({ preventScroll:true });
  }
  pointerSug() {
    const p = this.ptr;
    if (!p || this.mode !== 'row' || this.ptrType === 'touch') return null;
    // The pointer's column counts, anywhere above the row; left of it is the first, right the last.
    for (const b of this.blocks) if (p.x >= b.x - ROW.GAP / 2 && p.x < b.x + b.w + ROW.GAP / 2) return b.k;
    return p.x < 0 ? 0 : this.n - 1;
  }
  think(now) {
    if (this.picked || !this.inputReady) return;
    const s = this.keySug != null ? this.keySug : this.pointerSug();
    if (s !== this.sug.k) this.sug = { k:s, since:now };
    if (s == null) return;
    this.setOpen(s, now);                                   // opens as soon as you point
    const wait = this.keySug != null ? 0 : WAIT;            // the bird waits a moment for the pointer
    if (now - this.sug.since >= wait) this.bird.want(s, now);
  }

  /* ---------- The intro (5.1, 8.1, 8.2) ---------- */
  stepIntro(now, dt) {
    const f = this.first ? 1 : 2, t = now, barDur = 900 / f;
    if (!this.first) setO(this.root, clamp01(t / 400));      // coming back: fades in over the page (9.2)
    setO(this.skipBtn, clamp01(t / 400));                    // skip works from the start
    const prog = this.loadTotal ? (t >= 4000 ? 1 : this.loadN / this.loadTotal) : 1;
    if (t <= 0 && prog >= 1) this.pS.x = 1; else spring(this.pS, prog, 10, dt);
    if (this.Tb == null && t >= barDur && (prog >= 1)) this.Tb = this.loadN >= this.loadTotal ? Math.max(barDur, this.fullAt) : 4000;
    setT(this.kBar, `scaleY(${Math.min(inOutCubic(clamp01(t / barDur)), this.Tb != null ? 1 : this.pS.x).toFixed(4)})`);
    if (this.Tb == null) return;
    const te = t - this.Tb;
    if (te > 2300 / f && this.introDone) return;
    const at = clamp01((te - 50 / f) / (450 / f)), ae = 1 - Math.pow(1 - at, 3);
    setO(this.kArm, ae);
    setT(this.kArm, this.reduced ? 'none' : `translateX(${(-10 * (1 - ae)).toFixed(2)}px) scaleX(${(.55 + .45 * ae).toFixed(3)})`);
    const tq = CSS_EASE(clamp01((te - 400 / f) / (800 / f)));
    [this.kick, this.q].forEach(e => setO(e, tq));
    this.blocks.forEach(b => { b.rise = clamp01((te - (550 + b.k * 160) / f) / (900 / f)); });
    if (!this.inputReady && te >= 1400 / f) { this.inputReady = true; this.root.classList.add('kl-ready'); this.roving(); }
    if (!this.birdIn && te > 1800 / f) {
      this.birdIn = true;
      const k = this.keySug != null ? this.keySug : this.openK >= 0 ? this.openK : 0;
      if (this.reduced) this.bird.appearOn(k, now);
      else this.bird.flyIn(this.mode === 'row' ? [ROW.W + 90, -200] : [this.SW + 50, -56], k, now);
    }
    if (te > 2300 / f) this.introDone = true;
  }

  /* ---------- The loop: one clock for the loader, the move and the bird ---------- */
  startLoop() {
    if (this.raf || this.manual) return;
    this.last = performance.now();
    const frame = ts => {
      this.raf = 0;
      const dt = Math.min(40, Math.max(0, ts - this.last)); this.last = ts;
      this.tick(dt);
      if (this.alive() && !document.hidden) this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stopLoop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; }
  alive() { return !this.dead && (this.root.isConnected || !!this.layer); }
  tick(dtMs) { this.now += dtMs; this.step(this.now, dtMs / 1000); }
  step(now, dt) {
    if (!this.started || this.dead) return;
    if (this.fading) this.stepFade(now);
    else if (this.move) { if (!this.move.done) this.stepMove(now); }
    else if (this.root.isConnected) {
      if (this.ptrClearAt != null && now > this.ptrClearAt && !this.down) { this.ptr = null; this.ptrClearAt = null; }
      this.stepIntro(now, dt);
      this.layout(dt);
      this.blocks.forEach(b => {
        const a = -140 * (b.dip - b.target) - 17 * b.v; b.v += a * dt; b.dip += b.v * dt;
        this.drawBlock(b, now);
      });
      this.think(now);                 // after the blocks, as in the reference (so frames match it)
      this.drawQuote(now);
    }
    const B = this.bird;
    if (B.mode === 'exit') B.step(now, dt);
    else if (B.shown && this.root.isConnected && !this.move) {
      const lean = this.sug.k != null && this.sug.k !== B.k && !this.picked;
      B.step(now, dt, { ptr:this.picked ? null : this.ptr, movedAt:this.movedAt, lean });
    }
  }

  /* ---------- The pick and the skip: one move into the homepage (6.1, 9.1) ---------- */
  async pick(k) {
    if (this.picked || !this.blocks || !this.blocks[k]) return;
    this.picked = true; this.setOpen(k, this.now);
    this.keySug = null; this.ptr = null; this.sug = { k:null, since:this.now };
    const b = this.blocks[k], c = this.choices[k], picture = b.pics[b.shown != null ? b.shown : b.cur] || null;
    let res = null;
    try { res = this.o.onPick ? await this.o.onPick(c.id, picture) : null; } catch (err) { console.error(err); }
    if (this.dead) return;
    this.announce = c.label;
    this.begin(res, 'pick', k, [picture]);
  }
  async skip() {
    if (this.picked || this.dead) return;
    this.picked = true; this.keySug = null; this.ptr = null;
    const pictures = this.blocks ? this.blocks.map(b => b.pics[b.k === this.openK && b.shown != null ? b.shown : b.cur] || null) : this.choices.map(c => (c.pictures || [])[0] || null);
    let res = null;
    try { res = this.o.onSkip ? await this.o.onSkip(pictures) : null; } catch (err) { console.error(err); }
    if (this.dead) return;
    this.announce = '';
    this.begin(res, 'skip', this.openK >= 0 ? this.openK : 0, pictures);
  }
  begin(res, kind, k, pictures) {
    const now = this.now;
    this.res = res;
    const ok = res && (kind === 'pick' ? res.firstTile : res.tiles && res.tiles.some(Boolean)) && this.started;
    this.root.classList.add('kl-going');
    if (this.reduced || !ok) { this.startFade(res, kind); return; }
    this.root.classList.add('kl-moving');
    // The loader's background fades with its texts, so nothing on the page pops in.
    this.backdrop = document.createElement('div'); this.backdrop.className = 'kl-backdrop';
    this.root.prepend(this.backdrop);
    const hide = el => { if (el && !this.hidden.has(el)) { this.hidden.set(el, el.style.visibility); el.style.visibility = 'hidden'; } };
    const vw = innerWidth, vh = innerHeight;
    // The pictures travel into their tiles; blocks without a tile on screen step down and fade.
    const targets = kind === 'pick' ? [{ b:this.blocks[k], tile:res.firstTile, pic:pictures[0] }] : this.blocks.map((b, i) => ({ b, tile:res.tiles[i] || null, pic:pictures[i] }));
    this.clones = [];
    targets.forEach(({ b, tile, pic }) => {
      if (!tile) return;
      const tr = tile.getBoundingClientRect();
      const onScreen = tr.width > 0 && tr.bottom > 0 && tr.top < vh && tr.right > 0 && tr.left < vw;
      hide(tile);
      if (onScreen && b.rise > .5 && pic) { this.clones.push(this.makeClone(b, tile, tr, pic, kind)); b.cloned = true; b.g.style.visibility = 'hidden'; }
    });
    // The K travels to the homepage's logo.
    let kd = null;
    if (res.logo) {
      const from = drawnBox(this.kEl), to = drawnBox(res.logo), E = this.kEl.getBoundingClientRect(), sc = to.w / from.w;
      kd = { sc, x:to.x - E.left - (from.x - E.left) * sc, y:to.y - E.top - (from.y - E.top) * sc };
      hide(res.logo);
    }
    this.wrapLetters(res.path);
    this.move = { t0:now, kind, k, kd, chrome:false, tiles:false, done:false };
    if (this.bird.shown) this.startExit(now);
    this.stepMove(now);
  }
  makeClone(b, tile, to, pic, kind) {
    const from = this.blockBox(b), [fx, fy] = this.toClient(from.x, from.y), s = this.geo.s;
    const fr = { x:fx, y:fy, w:from.w * s, h:from.h * s };
    const P = this.pic(pic.src), ar = P.ar || to.width / to.height, focus = pic.focus || [.5, .5];
    const isOpen = b.k === this.openK, z0 = isOpen ? (b.z[b.shown != null ? b.shown : b.cur] || 1) : 1;
    const box0 = coverBox(ar, focus, 0, 0, fr.w, fr.h, z0);
    // The tile's own crop: object-fit cover at its object-position (the focus, by contract).
    const img = tile.querySelector('img');
    let op = focus;
    if (img) { const m = getComputedStyle(img).objectPosition.match(/^([\d.]+)%\s+([\d.]+)%$/); if (m) op = [+m[1] / 100, +m[2] / 100]; }
    const iw = Math.max(to.width, to.height * ar), ih = iw / ar;
    const box1 = { x:(to.width - iw) * op[0], y:(to.height - ih) * op[1], w:iw, h:ih };
    // How it looks at both ends: the open block in color, narrow ones toned; the tile in color or gray.
    const tf = getComputedStyle(tile).filter + ' ' + (img ? getComputedStyle(img).filter : '');
    const endLook = /grayscale/.test(tf) ? 'grayscale(1)' : 'none', startLook = isOpen ? 'none' : `url(#kl-duo${this.id})`;
    const el = document.createElement('div');
    el.className = 'kl-clone';
    const mk = f => { const im = document.createElement('img'); im.src = pic.src; im.alt = ''; im.style.filter = f; el.appendChild(im); return im; };
    const imgs = [mk(endLook)], top = startLook !== endLook ? mk(startLook) : null;
    if (top) imgs.push(top);
    this.root.appendChild(el);
    const r1 = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 8;
    return { el, tile, imgs, top, fr, to:{ x:to.left, y:to.top, w:to.width, h:to.height }, box0, box1, r0:RADIUS * s, r1, shadow:kind === 'pick' };
  }
  stepMove(now) {
    const M = this.move, tp = now - M.t0, e = EASE(tp / MOVE), res = this.res;
    this.clones.forEach(C => {
      const L = k => lerp(C.fr[k], C.to[k], e), B = k => lerp(C.box0[k], C.box1[k], e);
      setT(C.el, `translate(${n2(L('x'))}px,${n2(L('y'))}px)`);
      C.el.style.width = n2(L('w')) + 'px'; C.el.style.height = n2(L('h')) + 'px';
      C.el.style.borderRadius = n2(lerp(C.r0, C.r1, e)) + 'px';
      if (C.shadow) C.el.style.boxShadow = `0 ${n2(14 * e)}px ${n2(34 * e)}px rgba(20,30,40,${n2(.16 * e)})`;
      C.imgs.forEach(im => { im.style.left = n2(B('x')) + 'px'; im.style.top = n2(B('y')) + 'px'; im.style.width = n2(B('w')) + 'px'; im.style.height = n2(B('h')) + 'px'; });
      if (C.top) setO(C.top, 1 - e);
    });
    if (M.kd) setT(this.kEl, `translate(${n2(M.kd.x * e)}px,${n2(M.kd.y * e)}px) scale(${n2(lerp(1, M.kd.sc, e))})`);
    // The question, the labels, the quote and skip fade at once.
    const fade = 1 - clamp01(tp / TEXT_FADE);
    [this.kick, this.q, this.under, this.list, this.backdrop].forEach(el => setO(el, fade));
    if (!M.kd) setO(this.kEl, fade);
    // The other blocks step down 26 units and fade, 40 ms apart by distance from the pick.
    this.blocks.forEach(b => {
      if (b.cloned) return;
      const es = EASE((tp - Math.abs(b.k - M.k) * 40) / 500);
      setT(b.g, `translate(0px,${n2(26 * es)}px)`); setO(b.g, 1 - es);
    });
    if (!M.chrome && tp >= CHROME_AT) { M.chrome = true; call(res.revealChrome); }
    if (!M.tiles && tp >= TILES_AT) { M.tiles = true; call(res.revealTiles); }
    // The last 80 ms: the homepage's own tiles show under the copies, which fade, so a tile's
    // label or overlay comes in softly instead of popping at 0.72 s.
    if (tp >= SWAP_AT) {
      if (!M.swapped) { M.swapped = true; this.clones.forEach(C => { if (this.hidden.has(C.tile)) { C.tile.style.visibility = this.hidden.get(C.tile); this.hidden.delete(C.tile); } }); }
      const k = clamp01((tp - SWAP_AT) / (MOVE_END - SWAP_AT));
      this.clones.forEach(C => setO(C.el, 1 - k));
    }
    if (tp >= MOVE_END) this.landed();
  }
  // 0.72 s: the homepage's own tiles and logo show; the loader layer goes. Only the bird remains.
  landed() {
    if (this.move) this.move.done = true;
    this.hidden.forEach((v, el) => { el.style.visibility = v; });
    this.hidden.clear();
    this.closeRoot();
    const res = this.res || {}, kind = this.move ? this.move.kind : this.fading && this.fading.kind;
    const target = res.focus || (kind === 'pick' ? res.firstTile : (res.tiles || []).find(Boolean));
    if (target) {
      if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll:true });
    } else if (this.prevFocus && this.prevFocus.focus) this.prevFocus.focus({ preventScroll:true });
    if (this.announce) this.live.textContent = this.announce;
    if (!this.layer) this.finish();
  }
  closeRoot() {
    if (this.root.isConnected) this.root.remove();
    (this.inerted || []).forEach(el => { el.inert = false; });
    this.inerted = [];
    document.documentElement.style.overflow = this.htmlOverflow || '';
    window.removeEventListener('pointerup', this.onUp); window.removeEventListener('pointercancel', this.onUp);
  }
  // Reduced motion, or a homepage that gave nothing to move into: a 0.3 s cross-fade (9.5).
  startFade(res, kind) {
    call(res && res.revealChrome); call(res && res.revealTiles);
    this.fading = { t0:this.now, kind };
    this.root.style.pointerEvents = 'none';
  }
  stepFade(now) {
    const t = now - this.fading.t0;
    setO(this.root, 1 - clamp01(t / 300));
    if (t >= 300 && this.root.isConnected) this.landed();
  }

  /* ---------- The bird's exit, in screen pixels above the page (6.2, 6.3, 9.3) ---------- */
  startExit(now) {
    const layer = this.layer = svgEl('svg', { class:'kl-birds', 'aria-hidden':'true', focusable:'false' });
    document.body.appendChild(layer);
    this.bird.rehome(layer, (x, y) => this.toClient(x, y), this.geo.s);
    this.exitK();
    this.kDip0 = this.res.logo ? this.res.logo.style.transform : '';
    this.bird.exit({
      k:() => this.kPt, kScale:this.kScale,
      kDip:px => this.dipLogo(px),
      walk:() => this.walkGeo(),
      dip:(i, px) => this.dipLetter(i, px),
      off:() => [innerWidth + 40, -36],
      onGone:() => this.birdGone()
    }, now);
    if (!this.res.logo) this.bird.flyOff(now);
    // Navigating while it is still on the K or walking: it flies off at once (9.3).
    this.onNav = () => this.bird.flyOff(this.now);
    ['pointerdown', 'keydown', 'wheel', 'scroll', 'touchmove'].forEach(t => window.addEventListener(t, this.onNav, { capture:true, passive:true }));
  }
  exitK() {
    if (!this.res.logo) { this.kPt = [24, 24]; this.kScale = .5; return; }
    const d = this.lastKDip || 0, K = drawnBox(this.res.logo);
    this.kPt = [K.x + K.w * .13, K.y - d + .6];                 // on top of the K's bar
    // About half the K's height; smaller (down to 70 %) where the top bar leaves too little room above the K.
    const kS = .5 * K.h / 34;
    this.kScale = clamp((this.kPt[1] - 1) / BIRD_H, kS * .7, kS);
  }
  dipLogo(px) {
    const L = this.res.logo;
    if (!L || Math.abs(px - (this.lastKDip || 0)) < .01) return;
    this.lastKDip = px;
    L.style.transform = px > .02 ? `translateY(${n2(px)}px)` : this.kDip0;
  }
  // The path's letters, one span each, so they can dip under the bird's feet.
  wrapLetters(path) {
    this.letters = [];
    if (!path) return;
    const w = document.createTreeWalker(path, NodeFilter.SHOW_TEXT), nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(tn => {
      const text = tn.nodeValue;
      if (!text || !text.trim()) return;
      const frag = document.createDocumentFragment();
      for (const ch of text) {
        if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); continue; }
        const sp = document.createElement('span'); sp.className = 'kl-l'; sp.textContent = ch;
        frag.appendChild(sp); this.letters.push(sp);
      }
      tn.replaceWith(frag);
    });
  }
  unwrapLetters() {
    const parents = new Set();
    this.letters.forEach(sp => { if (sp.isConnected) { parents.add(sp.parentNode); sp.replaceWith(sp.textContent); } });
    parents.forEach(p => p.normalize());
    this.letters = [];
  }
  dipLetter(i, px) {
    const sp = this.letters[i];
    if (!sp) return;
    setT(sp, px > .02 ? `translateY(${n2(px)}px)` : '');
  }
  // The walk: the tops of the letters that are fully visible (on a phone, only the part of the
  // path in the top bar). Fewer than four: no walk (6.3).
  walkGeo() {
    const path = this.res.path, L = this.letters.filter(sp => sp.isConnected);
    if (!path || L.length < 4) return { walk:false, letters:[] };
    const rects = L.map(sp => sp.getBoundingClientRect()), clip = path.getBoundingClientRect();
    const right = Math.min(clip.right, innerWidth) + .5, left = Math.max(clip.left, 0) - .5;
    const solid = rects.map((r, i) => i).filter(i => rects[i].width > 0 && rects[i].left >= left && rects[i].right <= right);
    if (solid.length < 4) return { walk:false, letters:[] };
    const first = L[solid[0]], mk = document.createElement('span');
    mk.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    first.after(mk); const bl = mk.getBoundingClientRect().top; mk.remove();
    const cs = getComputedStyle(first), fs = parseFloat(cs.fontSize) || 12, ls = parseFloat(cs.letterSpacing) || 0;
    const r0 = rects[solid[0]], r1 = rects[solid[solid.length - 1]];
    this.letters = L;
    return { walk:true, x0:r0.left + 3, x1:r1.right - ls - 3, cap:bl - fs * .7, letters:rects.map(r => ({ left:r.left, width:r.width })) };
  }
  birdGone() {
    this.unwrapLetters();
    if (this.res && this.res.logo) this.res.logo.style.transform = this.kDip0 || '';
    if (this.layer) this.layer.remove();
    this.layer = null;
    if (this.onNav) ['pointerdown', 'keydown', 'wheel', 'scroll', 'touchmove'].forEach(t => window.removeEventListener(t, this.onNav, { capture:true }));
    if (!this.root.isConnected) this.finish();
  }
  finish() {
    if (this.finished) return;
    this.finished = true;
    this.stopLoop();
    window.removeEventListener('resize', this.onResize);
    if (document.fonts) document.fonts.removeEventListener('loadingdone', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
    const live = this.live;
    setTimeout(() => live && live.remove(), 4000);
    this.resolveDone();
  }
  destroy() {
    if (this.dead) return;
    this.closeRoot();
    this.hidden.forEach((v, el) => { el.style.visibility = v; }); this.hidden.clear();
    if (this.layer) this.birdGone();
    this.dead = true;
    this.finish();
  }
}

function placeImage(im, r) { setA(im, 'x', r.x); setA(im, 'y', r.y); setA(im, 'width', r.w); setA(im, 'height', r.h); }
function rrect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const X = n2(x), Y = n2(y), R = n2(r), W = n2(x + w), H = n2(y + h);
  return `M${n2(x + r)},${Y}H${n2(x + w - r)}A${R},${R} 0 0 1 ${W},${n2(y + r)}V${n2(y + h - r)}A${R},${R} 0 0 1 ${n2(x + w - r)},${H}H${n2(x + r)}A${R},${R} 0 0 1 ${X},${n2(y + h - r)}V${n2(y + r)}A${R},${R} 0 0 1 ${n2(x + r)},${Y}Z`;
}
function call(fn) { try { if (typeof fn === 'function') fn(); } catch (err) { console.error(err); } }

let ACTIVE = null;
export function openLoader(options) {
  if (!options || !Array.isArray(options.choices) || !options.choices.length) throw new Error('openLoader: choices are required');
  if (ACTIVE && ACTIVE.root.isConnected) ACTIVE.destroy();
  const L = ACTIVE = new Loader(options);
  const at = t => { L.now = t; };
  return {
    close:() => L.destroy(),
    done:L.done,
    // The fake clock (demo and frame checks only): set the time, give input, step one frame.
    sim:{
      ready:L.allLoaded,
      setTime:at,
      step:(dt = .016) => L.step(L.now, dt),
      pointer:(x, y) => { L.ptrType = 'mouse'; L.setPtr(x == null ? null : { x, y }); if (L.mode === 'row') L.keySug = null; },
      suggest:k => { L.keySug = k; },
      key:key => L.onKey({ key, target:L.root, preventDefault() {}, shiftKey:false }),
      hold:(x, y, ms) => { L.ptrType = 'touch'; L.setPtr({ x, y }); L.ptrClearAt = L.now + ms; },
      tap:(x, y) => {
        const q = { x, y };
        L.ptrType = 'touch'; L.setPtr(q); L.ptrClearAt = L.now + 500;
        if (!L.inputReady || L.picked) return;
        if (L.bird.hit(q)) { L.ptr = q; L.movedAt = L.now; L.ptrClearAt = L.now + 3200; return; }
        const b = L.blocks.find(o => { const r = L.blockBox(o), bottom = L.mode === 'row' ? 40 : o.lab0 + STACK.LAB + STACK.GAP / 2; return q.x >= r.x && q.x <= r.x + r.w && q.y >= r.y - 2 && q.y <= bottom; });
        if (b) return L.onChoiceClick(b.k, { detail:1 });
      },
      pick:k => L.pick(k),
      skip:() => L.skip(),
      state:() => ({ now:L.now, mode:L.mode, openK:L.openK, bird:{ k:L.bird.k, fl:L.bird.fl && L.bird.fl.k, x:Math.round(L.bird.x), y:Math.round(L.bird.y), phase:L.bird.ex && L.bird.ex.phase, scale:n2(L.bird.scale), head:n2(L.bird.headS.x), att:n2(L.bird.att.x), yaw:n2(L.bird.yawS.x), pitch:n2(L.bird.pitchS.x), face:L.bird.face }, w:L.blocks && L.blocks.map(b => Math.round(L.mode === 'row' ? b.w : b.H)) })
    }
  };
}

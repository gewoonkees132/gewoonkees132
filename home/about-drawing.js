// The About page's drawing (docs/superpowers/specs/2026-12-09-about-page-experience-design.md, 5.4 to 5.9): the 25
// lines on a canvas and Kees's L2 bird (loader/bird.js, unchanged) in an SVG over them, both clipped to the drawing.
// It follows the reading: a new chapter morphs every line from where it is drawn now, 450 ms after the text came
// into focus, and the bird flies to the new perch; then everything is still. The mouse plays with the lines, a tap
// stands in for it. Ported from the approved mockup (.superpowers/about-preview/round5-essay); the scenes are
// home/about-scenes.js. home/about-view.js owns it. Nothing here runs at import.

import { Bird, S0, SHAPE, seeded } from '../loader/bird.js';
import { N, M, THREAD, MORPH, NP, scenes, sceneState, rescaleState, perchOf, clamp, lerp, ease, mix, rate } from './about-scenes.js';
import { LEAD } from './about-plan.js';

const SVG = 'http://www.w3.org/2000/svg';
const sim = () => document.documentElement.classList.contains('sim');   // the fake clock: no motion of its own
const FONTS = ['800 11px Nunito', '700 12px Nunito', '400 16px Nunito'], FONT_WAIT = 1500;   // the marks' labels are Nunito
const GATE_MAX = 12000;   // the loader's bird is gone in 6 to 8 s; the page's bird never waits longer than this
const WAIT7 = { box: 3400, stack: 2600 };   // Bird photography: the bird comes back after this long without scrolling

// The fonts the marks use, or FONT_WAIT ms, whichever comes first: a font that never loads never holds the page.
function fontsReady() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const wait = new Promise((done) => { setTimeout(done, FONT_WAIT); });
  return Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f))).catch(() => 0), wait]);
}

function stroke(ctx, ln) {
  const p = ln.pts;
  ctx.strokeStyle = `rgba(${ln.c[0] | 0},${ln.c[1] | 0},${ln.c[2] | 0},${ln.a})`; ctx.lineWidth = ln.w;
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let j = 1; j < M; j++) ctx.lineTo(p[2 * j], p[2 * j + 1]); ctx.stroke();
}

export class Drawing {
  // fig: the drawing's tile (.ab-fig, with .ab-draw > canvas + svg). stacked: the stacked layout (5.8).
  // onWheel(e): a wheel over the drawing, for the essay; true when taken. questionY(): the question's middle in px, or null.
  constructor({ fig, reduced = false, stacked = false, onWheel = () => {}, questionY = () => null }) {
    this.el = fig; this.area = fig.querySelector('.ab-draw');
    this.canvas = this.area.querySelector('canvas'); this.svg = this.area.querySelector('svg');
    this.ctx = this.canvas.getContext('2d');
    this.still = reduced || sim(); this.stacked = stacked; this.onWheel = onWheel; this.questionY = questionY;
    Object.assign(this, {
      W: 0, H: 0, from: 0, to: 0, anim: 1, t0: 0, P: { ...NP }, F: {}, Ff: {}, B: null, snap: null, fromLines: null, fromPerch: null,
      lastPerch: null, lookUntil: 0, came7: false, hotOn: false, gateOpen: true, started: false, pending: null, dead: false,
      fk: 0, fF: {}, ma: 1, pa: 1,   // the marks and post that fade out during a morph: their scene, its state, how visible
      busy: false, dirty: true, raf: 0, lastT: 0, lastType: 'mouse', t7a: 0, t7b: 0, tapT: 0, gateT: 0,
    });
    const g = this.svg.appendChild(document.createElementNS(SVG, 'g'));
    this.bird = new Bird({ parent: g, rnd: seeded(11), reduced: this.still, scale: stacked ? .95 : 1.15, speed: 1.1, topFeet: -9999 });
    this.bird.perch = (k) => this.perchFor(k);
    this.offs = [];
    this.wire();
    this.ro = new ResizeObserver(() => this.size());
    this.ro.observe(this.area);
  }

  // ---------- for home/about-view.js ----------
  // The first scene, from parallel lines (scene 0), once the fonts are ready; its morph starts `delay` ms later.
  start(k, delay = 300) {
    fontsReady().then(() => {
      if (this.dead || this.started) return;
      this.size();
      this.started = true;
      this.scene(this.pending || k, delay);
    });
  }
  // The chapter changed: the bird turns at once, the lines follow LEAD ms later (5.6).
  scene(k, delay = LEAD) {
    if (this.dead) return;
    if (!this.started) { this.pending = k; return; }
    if (k === this.to) return;
    const now = performance.now();
    // Still in the text's lead (the last change has not started to move, as in a jump across chapters): the drawing
    // still shows the old scene, so the morph keeps starting from it and its marks; only where it goes changes.
    if (!(this.anim === 0 && now < this.t0)) {
      // The marks and post that fade out next: the more visible of the two drawn now, from how visible they are
      // (a change in mid-morph never pops marks in or out; the less visible ones are nearly gone).
      const e = ease(this.anim), done = this.anim >= 1;
      const fv = Math.max(this.ma * Math.pow(1 - e, 2), this.pa * (1 - e));
      const tm = done ? 1 : ease(clamp((this.anim - .55) / .45, 0, 1)), tp = done ? 1 : e;
      if (done || Math.max(tm, tp) >= fv) { this.fk = this.to; this.fF = this.F; this.ma = tm; this.pa = tp; }
      else { this.ma *= Math.pow(1 - e, 2); this.pa *= 1 - e; }
      // While the text leads, a bird still on its way keeps the old scene's perch.
      this.fromPerch = this.to && this.B ? perchOf(this, this.to) : null;
      this.fromLines = this.snap; this.from = this.to; this.Ff = this.F;
    }
    this.to = k;
    this.F = this.state(k);
    this.measureQ();
    this.B = scenes[k].lines(this.W, this.H, NP, this.F);
    this.anim = this.still ? 1 : 0; this.t0 = now + (this.still ? 0 : delay);
    this.came7 = false;
    if (k === 7) this.arm7(); else this.clear7();
    this.busy = true; this.kick();
  }
  // The essay moved: Bird photography's wait starts again; the ending's point follows the question.
  scrolled() {
    if (this.to === 7 && !this.came7) this.arm7();
    if (this.to === 9) { this.measureQ(); this.busy = true; this.kick(); }
  }
  // Contact me hovered or focused: the point fills and the bird faces you.
  hot(on) { this.hotOn = on; this.busy = true; this.kick(); }
  layout(stacked) {
    if (stacked === this.stacked) return;
    this.stacked = stacked;
    this.bird.scale = stacked ? .95 : 1.15;
    this.F.mid = this.Ff.mid = this.fF.mid = stacked;
    this.measureQ();
    this.dirty = true; this.busy = true; this.kick();
  }
  // The page's bird arrives only once `promise` settles (the loader's bird has flown off, 5.10).
  wait(promise) {
    if (!promise || typeof promise.then !== 'function') return;
    this.gateOpen = false;
    const open = () => { clearTimeout(this.gateT); if (this.dead || this.gateOpen) return; this.gateOpen = true; this.busy = true; this.kick(); };
    promise.then(open, open);
    this.gateT = setTimeout(open, GATE_MAX);
  }
  destroy() {
    this.dead = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    [this.t7a, this.t7b, this.tapT, this.gateT].forEach(clearTimeout);
    this.offs.forEach((off) => off()); this.offs = [];
    this.ro.disconnect();
    this.svg.replaceChildren();
  }

  // ---------- the state of a scene, its size, the question ----------
  state(k) { return Object.assign(sceneState(k, this.W, this.H), { mid: this.stacked }); }
  measureQ() {
    if (this.stacked || this.to !== 9) return;
    const y = this.questionY();
    if (y == null || !Number.isFinite(y)) return;
    this.F.qyT = y;
    if (this.F.qy == null) this.F.qy = y;
  }
  // A new size redraws without losing anything (5.1): a morph in progress, the pushed point, the bird, all scaled.
  size() {
    const r = this.area.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height || (r.width === this.W && r.height === this.H)) return;
    const W0 = this.W, H0 = this.H;
    this.W = r.width; this.H = r.height;
    this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    if (!W0 || !H0) { this.F = this.state(this.to); this.Ff = this.state(this.from); } else {
      const sx = this.W / W0, sy = this.H / H0, xy = (p) => (p ? [p[0] * sx, p[1] * sy] : p);
      const scale = (L) => { if (L) for (const ln of L) for (let j = 0; j < ln.pts.length; j += 2) { ln.pts[j] *= sx; ln.pts[j + 1] *= sy; } };
      scale(this.fromLines);
      if (this.snap !== this.fromLines) scale(this.snap);
      rescaleState(this.F, sx, sy); rescaleState(this.Ff, sx, sy);
      if (this.fF !== this.F && this.fF !== this.Ff) rescaleState(this.fF, sx, sy);   // often the same object as Ff
      const P = this.P; P.x *= sx; P.rx *= sx; P.y *= sy; P.ry *= sy;
      const b = this.bird; b.x *= sx; b.y *= sy;
      if (b.fl) { b.fl.p0 = xy(b.fl.p0); b.fl.m0 = xy(b.fl.m0); b.fl.k1 *= sy; }
      this.fromPerch = xy(this.fromPerch); this.lastPerch = xy(this.lastPerch);
    }
    this.measureQ();
    // Draw now: sizing a canvas clears it, and this runs after the frame's animation callbacks (a ResizeObserver), so
    // waiting for the next frame would paint it empty for as long as the size changes (the Explore rail's ease).
    const now = performance.now();
    this.draw(now);
    if (this.bird.shown) this.bird.step(now, 0, { ptr: this.birdPtr(now), movedAt: this.P.last });
    this.dirty = true; this.kick();
  }

  // ---------- drawing ----------
  draw(now) {
    const { ctx, W, H } = this, P = this.still ? NP : this.P;
    ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    this.F.birdShown = this.came7;
    const S = scenes[this.to], e = ease(this.anim), B = S.lines(W, H, P, this.F);
    this.B = B;
    let L = B;
    if (this.anim < 1) {
      const A = this.fromLines || scenes[this.from].lines(W, H, NP, this.Ff);
      L = B.map((b, i) => {
        const a = A[i], pts = new Float32Array(2 * M);
        for (let j = 0; j < 2 * M; j++) pts[j] = lerp(a.pts[j], b.pts[j], e);
        return { pts, c: mix(a.c, b.c, e), a: lerp(a.a, b.a, e), w: lerp(a.w, b.w, e) };
      });
    }
    this.snap = L;
    for (let i = 0; i < N; i++) if (i !== THREAD) stroke(ctx, L[i]);
    stroke(ctx, L[THREAD]);
    const Sm = this.anim < 1 ? scenes[this.fk] : null;
    if (Sm && Sm.post) Sm.post(ctx, W, H, NP, this.fF, this.pa * (1 - e));
    if (S.post) S.post(ctx, W, H, P, this.F, e);
    if (Sm && Sm.marks) Sm.marks(ctx, W, H, NP, this.fF, this.ma * Math.pow(1 - e, 2), now);   // the old marks out quickly
    if (S.marks) S.marks(ctx, W, H, P, this.F, ease(clamp((this.anim - .55) / .45, 0, 1)), now);   // the new ones in over the last 45%
  }

  // ---------- the bird: it follows your reading from perch to perch, and is still at rest (5.5) ----------
  // The box is on the right, so the bird leaves and arrives over the top, never behind the box.
  perchFor(k) {
    if (k === 'away') return [this.W * .72, -80];
    if (k === this.to) return perchOf(this, k);
    if (k === this.from && this.fromPerch) return this.fromPerch;
    return this.lastPerch || [this.bird.x, this.bird.y];
  }
  target() { return !this.to ? null : this.to === 7 ? (this.came7 ? 7 : 'away') : this.to; }
  entryFor(t) { return t === 8 ? [-50, this.H * .3] : t === 7 ? [this.W * .62, -60] : [this.W * .45, -60]; }
  birdReset() { const b = this.bird; b.shown = false; b.setAlpha(0); b.fl = null; b.crouch = null; b.k = null; b.fade = null; b.youT = null; }
  flyFrom(from, k, t) {
    const b = this.bird;
    if (this.still) { b.appearOn(k, performance.now()); b.face = 1; b.faceS = S0(1); return; }   // no flights: a short fade on its perch
    [b.x, b.y] = from; b.vx = b.vy = 0; b.k = null; b.fl = null; b.crouch = null; b.fade = null;
    b.face = 1; b.faceS = S0(1); b.flapS = S0(1); b.legS = S0(1); b.wingS = S0(40); b.farS = S0(50);
    b.launch(k, t, 'intro');
    b.faceS = S0(b.face); b.shown = true;
    b.step(performance.now(), 0, {});
    b.setAlpha(1);
  }
  // A perched bird starts to turn as soon as the chapter changes, so it flies while the lines take their new shape.
  reconcile(now) {
    const b = this.bird, t = this.target();
    if (t == null) return;
    if (!b.shown) { if (t !== 'away' && now >= this.t0 && this.gateOpen) this.flyFrom(this.entryFor(t), t, now); return; }
    if (b.fade) return;
    if (b.fl) { if (b.fl.k !== t && (now - b.fl.t0) / b.fl.dur < .8) b.launch(t, now, 're'); return; }
    if (b.crouch) return;
    if (b.k === 'away') { this.birdReset(); return; }
    if (b.k !== t) b.want(t, now);
    else if (t === 6 && b.face !== -1 && now - b.landT > 700) b.face = -1;   // past the narrow point, it looks back
  }
  birdPtr(now) {
    if (this.still) return null;
    const b = this.bird;
    if ((this.to === 9 && this.hotOn) || now < this.lookUntil)
      return b.k != null && b.k !== 'away' ? { x: b.x + SHAPE.head[0] * .65 * b.face, y: b.y + SHAPE.head[1] * .7 } : null;
    return this.P.inside ? { x: this.P.rx, y: this.P.ry } : null;
  }
  // Still moving: flying, crouching, fading, watching the pointer, just landed, or a spring not yet settled. Only the
  // springs bird.js steps on a perch count: the wingbeat's (flapS) is stepped in flight only, and keeps its last speed.
  birdBusy(now, ptr) {
    const b = this.bird;
    if (b.fl || b.crouch || b.fade || ptr || now - b.landT < 2600) return true;
    const v = Math.abs(b.headS.v) + Math.abs(b.yawS.v) + Math.abs(b.pitchS.v) + Math.abs(b.wingS.v) + Math.abs(b.farS.v)
      + Math.abs(b.hxS.v) + Math.abs(b.hyS.v) + Math.abs(b.legS.v) + Math.abs(b.faceS.v);
    return v > .05;
  }
  // Bird photography: the bird leaves, and comes back after a while without scrolling, or to the pointer held still.
  clear7() { clearTimeout(this.t7a); clearTimeout(this.t7b); }
  arm7() {
    this.clear7();
    if (this.to !== 7 || this.came7) return;
    this.t7a = setTimeout(() => this.come7(null), this.stacked ? WAIT7.stack : WAIT7.box);
  }
  come7(x) {
    if (this.dead || this.to !== 7 || this.came7) return;
    this.clear7();
    this.F.landU = clamp(x == null ? .62 : x / this.W, .12, .88);
    this.B = scenes[7].lines(this.W, this.H, NP, this.F);
    this.came7 = true; this.busy = true; this.kick();
  }

  // ---------- the loop: it runs only while something moves (5.6) ----------
  step(now, dt) {
    let more = false;
    if (this.anim < 1) { this.anim = this.still ? 1 : clamp((now - this.t0) / MORPH, 0, 1); more = true; }
    if (!this.still) {
      const P = this.P, target = P.inside ? 1 : 0;
      P.h += (target - P.h) * rate(.045, dt);
      if (Math.abs(target - P.h) < .002) P.h = target; else more = true;
      const kp = rate(.07, dt); P.x += (P.rx - P.x) * kp; P.y += (P.ry - P.y) * kp;
      if (Math.hypot(P.rx - P.x, P.ry - P.y) > .3) more = true; else { P.x = P.rx; P.y = P.ry; }
    }
    this.F.hot = this.hotOn;
    const S = scenes[this.to];
    if (S.update && S.update(this.F, this.W, this.H, this.still ? NP : this.P, dt, now)) more = true;
    this.reconcile(now);
    const b = this.bird;
    if (b.k === this.to && !b.fl && !b.crouch) this.lastPerch = perchOf(this, this.to);
    if (b.shown) {
      const ptr = this.birdPtr(now);
      if (ptr) { if (b.blinkAt === Infinity) b.blinkAt = now + 1400; } else b.blinkAt = Infinity;   // no blinking at rest
      b.lookAt = Infinity; b.ruffleAt = Infinity;                                                      // no idle looks at rest
      b.step(now, Math.min(.04, dt / 1000), { ptr, movedAt: this.P.last });
      if (this.birdBusy(now, ptr)) more = true;
    }
    const t = this.target();
    if (t != null && t !== 'away' && b.k !== t && this.gateOpen) more = true;
    return more;
  }
  tick(now) {
    this.raf = 0;
    if (this.dead) return;
    const dt = this.lastT ? Math.min(64, now - this.lastT) : 16.7;
    this.lastT = now;
    let busy = false;
    if (this.dirty || this.busy) { busy = this.step(now, dt); this.draw(now); this.dirty = false; }
    this.busy = busy;
    if (busy) this.raf = requestAnimationFrame((t) => this.tick(t)); else this.lastT = 0;
  }
  kick() { if (!this.raf && !this.dead && this.W) this.raf = requestAnimationFrame((t) => this.tick(t)); }

  // ---------- input (5.7, 5.8) ----------
  wire() {
    const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); this.offs.push(() => el.removeEventListener(type, fn, opts)); };
    const el = this.el;
    // The drawing and the box are one tile: a wheel over the drawing scrolls the essay; onWheel says whether it took it
    // (a sideways swipe and a pinch zoom stay the browser's).
    on(el, 'wheel', (e) => { if (this.onWheel(e)) e.preventDefault(); }, { passive: false });
    on(el, 'mousedown', (e) => e.preventDefault());   // a click on the drawing leaves the focus in the essay
    on(el, 'pointerdown', (e) => { this.lastType = e.pointerType; }, { passive: true });
    // The mouse plays with the lines, in either layout; hover follows the pointer type, not the layout.
    on(el, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = this.canvas.getBoundingClientRect(), P = this.P, x = e.clientX - r.left, y = e.clientY - r.top;
      if (P.h < .02) { P.x = x; P.y = y; }
      P.rx = x; P.ry = y; P.inside = true; P.last = performance.now(); this.busy = true; this.kick();
      if (this.to === 7 && !this.came7) {
        this.arm7();
        this.t7b = setTimeout(() => { if (this.P.inside && performance.now() - this.P.last >= 1350) this.come7(this.P.rx); }, 1400);
      }
    });
    on(el, 'pointerleave', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.P.inside = false; this.busy = true; this.kick();
      if (this.to === 7) this.arm7();
    });
    // A tap stands in for the pointer for a moment; a tap on the bird makes it look at you; in Bird photography a tap
    // starts the wait again.
    on(el, 'click', (e) => {
      if (this.lastType === 'mouse' || this.still) return;
      const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
      if (this.bird.shown && this.bird.hit({ x, y })) { this.lookUntil = now + 3200; this.busy = true; this.kick(); return; }
      if (this.to === 7) { this.arm7(); return; }
      const P = this.P;
      if (P.h < .02) { P.x = x; P.y = y; }
      P.rx = x; P.ry = y; P.inside = true; P.last = now; this.busy = true; this.kick();
      clearTimeout(this.tapT);
      this.tapT = setTimeout(() => { P.inside = false; this.busy = true; this.kick(); }, 2400);
    });
  }
}

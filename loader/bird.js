// The L2 bird of the homepage loader: its drawing, its rig and how it behaves.
// Plain ES module, no dependencies, no build step.
//
// The bird takes everything from its caller: where it can perch (perch(k) gives the point
// its feet go to), where the pointer is, and, for its exit, the K and the letters of the
// path. It draws into any SVG group, in whatever units that group uses, so it can be reused.
//
// Geometry, timings and spring constants are ported from the approved references
// (docs/superpowers/specs/2026-12-05-homepage-loader-reference*.html, bird B, ending
// "Looks at you, then flies off"). Section numbers refer to the design doc next to them.

const NS = 'http://www.w3.org/2000/svg';
export function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/* ---------- Small math, shared with loader.js ---------- */
export const n2 = v => +(+v).toFixed(2);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const clamp01 = v => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeSine = t => .5 - .5 * Math.cos(Math.PI * clamp01(t));
export const backOut = t => { if (t <= 0) return 0; if (t >= 1) return 1; const c1 = 1.1, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// A critically damped spring (implicit, stable at any step). s = {x, v}.
export function spring(s, target, omega, dt) {
  const f = 1 + 2 * dt * omega, hoo = dt * omega * omega, hhoo = dt * hoo, inv = 1 / (f + hhoo);
  const x = (f * s.x + dt * s.v + hhoo * target) * inv;
  s.v = (s.v + hoo * (target - s.x)) * inv; s.x = x;
  return s.x;
}
export const S0 = (x = 0) => ({ x, v:0 });
// An underdamped spring (zeta < 1 overshoots a little).
export function spring2(s, target, omega, zeta, dt) { s.v += (-2 * zeta * omega * s.v - omega * omega * (s.x - target)) * dt; s.x += s.v * dt; return s.x; }
// A cubic Hermite curve: position and derivative (per unit of u) at u.
export function hermite(p0, m0, p1, m1, u) {
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const d00 = 6 * u2 - 6 * u, d10 = 3 * u2 - 4 * u + 1, d01 = -6 * u2 + 6 * u, d11 = 3 * u2 - 2 * u;
  return {
    p:[h00 * p0[0] + h10 * m0[0] + h01 * p1[0] + h11 * m1[0], h00 * p0[1] + h10 * m0[1] + h01 * p1[1] + h11 * m1[1]],
    d:[d00 * p0[0] + d10 * m0[0] + d01 * p1[0] + d11 * m1[0], d00 * p0[1] + d10 * m0[1] + d01 * p1[1] + d11 * m1[1]]
  };
}
// The references' seeded random numbers (fake clock), so idle moves repeat exactly.
export function seeded(seed = 7) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

/* ---------- The drawing (bird B, "closer to L2", on A's legs) ---------- */
const INK = '#1f2328', TEAL = '#0E8192', FAR = '#0A5F6B';
const D2R = Math.PI / 180;
const pc = (C, R, deg) => [C[0] + R * Math.cos(deg * D2R), C[1] + R * Math.sin(deg * D2R)];
const angOf = (C, Q) => Math.atan2(Q[1] - C[1], Q[0] - C[0]) / D2R;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const P = p => `${n2(p[0])},${n2(p[1])}`;
const norm = a => ((a % 360) + 360) % 360;
const tdir = a => [-Math.sin(a * D2R), Math.cos(a * D2R)]; // the clockwise tangent at angle a (y points down)
// The angle of the tangent point on circle (C, R) seen from the outside point Q; s picks the side.
function tanAng(Q, C, R, s) { const d = dist(Q, C); return angOf(C, Q) + s * Math.acos(Math.min(1, R / d)) / D2R; }
// A clockwise arc (angle increasing) on circle (C, R), from the current point to angle a1.
function arcCW(C, R, a0, a1) { const span = norm(a1 - a0); return `A${n2(R)},${n2(R)} 0 ${span > 180 ? 1 : 0} 1 ${P(pc(C, R, a1))}`; }

// Logo points (Kees's L2 logo) scaled .36 about its seat, raised onto the legs.
const B_DX = -3.5, B_DY = -4.2;
const L2 = (x, y) => [n2((x - 72) * .36 + B_DX), n2((y - 119.6) * .36 + B_DY)];
const WING = (() => {
  const p = [[21.2, 118.26], [75.97, 61.31], [76.21, 61.06], [76.59, 61.01], [76.88, 61.19], [77.69, 61.69], [78.84, 63.0], [79.22, 63.43], [89.85, 75.43], [89.36, 93.81], [78.95, 105.76], [64.12, 122.79], [42.12, 119.49], [21.72, 119.48], [21.08, 119.48], [20.76, 118.72], [21.2, 118.26]].map(q => P(L2(...q)));
  return `M${p[0]}L${p[1]}C${p[2]} ${p[3]} ${p[4]}C${p[5]} ${p[6]} ${p[7]}C${p[8]} ${p[9]} ${p[10]}C${p[11]} ${p[12]} ${p[13]}C${p[14]} ${p[15]} ${p[16]}Z`;
})();
// Feet at (0,0), facing right. Units: about one screen pixel at scale 1.
export const SHAPE = {
  head:[10.3 + B_DX, -23.0 + B_DY], rh:8, ws:L2(75.97, 61.31), tail:[-9.7 + B_DX, -.08 + B_DY],
  front:{ a:5, k:9.6, end:L2(75.61, 119.03), endH:[10.2, -1.26] },
  eyeLon:68, eyeLat:-16, eyeR:1.45, beak:{ gap:1.15, len:3.4, hh:1.55, dy:.1 }, gap:1.2,
  legs:{ w:1.35, hips:[[-.8, -5.6], [2.4, -5.8]], feet:[[-1.4, -.7], [2.7, -.7]], toe:1.6 }, pivot:[3 + B_DX, -11 + B_DY]
};
const Ch = SHAPE.head, Rh = SHAPE.rh, WS = SHAPE.ws, T0 = SHAPE.tail, G2 = SHAPE.gap * 2;

// The body is redrawn every frame from the head's current offset (hx, hy): tail point, wing
// root, the tangent onto the head, round the head, the breast and back to the tail. So head
// moves never kink the outline.
export function bodyPath(hx = 0, hy = 0) {
  const h = [Ch[0] + hx, Ch[1] + hy];
  let d = `M${P(T0)}`, aQ;
  if (dist(WS, h) > Rh + .02) { d += `L${P(WS)}`; aQ = tanAng(WS, h, Rh, 1); }
  else aQ = tanAng(T0, h, Rh, 1);
  d += `L${P(pc(h, Rh, aQ))}`;
  const f = SHAPE.front, A = pc(h, Rh, f.a);
  return d + arcCW(h, Rh, aQ, f.a) + `C${P(add(A, tdir(f.a), f.k))} ${P(add(f.end, f.endH))} ${P(f.end)}Z`;
}

/* The head turns like a ball: yaw 0 is profile, 90 faces you, 180 looks back (through -90, the
   back of the head). The beak and both eyes sit on the ball; the front beak is a small triangle
   pointing down. lead shifts the eyes (the eyes lead the head). */
const cphi = Math.cos(SHAPE.eyeLat * D2R), eyY = Rh * Math.sin(SHAPE.eyeLat * D2R);
export function headFeatures(yaw = 0, lead = [0, 0]) {
  const ys = Math.sin(yaw * D2R), yc = Math.cos(yaw * D2R), sq = 1 - .45 * Math.abs(ys), bk = SHAPE.beak;
  const xb = (Rh + bk.gap) * yc * sq, lx = bk.len * yc * sq, by = bk.dy;
  const prof = [[xb, by - bk.hh], [xb + lx, by], [xb, by + bk.hh]];
  const fy = Rh * .14, fw = Math.min(bk.hh * 1.2, Rh * .26), fl = Math.min(bk.len * .8, Rh * .42), front = [[fw, fy], [0, fy + fl], [-fw, fy]];
  const w = Math.pow(clamp01(ys), 1.5);
  const beak = prof.map((q, i) => [lerp(q[0], front[i][0], w), lerp(q[1], front[i][1], w)]);
  const eyes = [SHAPE.eyeLon, -SHAPE.eyeLon].map(L => { const t = (yaw + L) * D2R; return { x:Rh * cphi * Math.cos(t) * sq + lead[0], y:eyY + lead[1], z:cphi * Math.sin(t) }; });
  return { beak, back:ys < -.02, eyes, w };
}

// Every gap is a cut in the background color, one CSS variable, so a dark page later only
// changes --kl-bg (9.4).
const CUT = 'var(--kl-bg, #F2EEE5)';
function build(g) {
  const cut = el => { el.style.stroke = CUT; el.setAttribute('stroke-linejoin', 'round'); el.setAttribute('paint-order', 'stroke'); return el; };
  const far = svgEl('path', { d:WING, fill:FAR }, g);
  const legs = svgEl('path', { stroke:INK, 'stroke-width':SHAPE.legs.w, 'stroke-linecap':'round', 'stroke-linejoin':'round', fill:'none' }, g);
  const headB = svgEl('g', {}, g), beakB = cut(svgEl('path', { fill:INK, 'stroke-width':G2 * .8 }, headB)); // the beak when it is behind the head
  const body = svgEl('path', { fill:TEAL }, g);
  const wing = cut(svgEl('path', { d:WING, fill:INK, 'stroke-width':G2 }, g));
  const headT = svgEl('g', {}, g), beakF = cut(svgEl('path', { fill:INK, 'stroke-width':G2 * .8 }, headT));
  const eyes = [0, 1].map(() => svgEl('ellipse', { fill:INK }, headT));
  return { far, legs, body, wing, headB, beakB, headT, beakF, eyes };
}
// s: wing, far (deg), farOp, head (roll, deg, + beak down), yaw (deg), lead ([x,y]), hx, hy,
// blink (0 shut .. 1 open), leg (0 out, 1 tucked), step and stepAmp (walking).
function pose(Pt, s) {
  const [wx, wy] = WS;
  Pt.wing.setAttribute('transform', `rotate(${n2(s.wing)},${n2(wx)},${n2(wy)})`);
  Pt.far.setAttribute('transform', `translate(3.4,-1.4) rotate(${n2(s.far)},${n2(wx)},${n2(wy)}) translate(${n2(wx)},${n2(wy)}) scale(.92) translate(${n2(-wx)},${n2(-wy)})`);
  Pt.far.style.opacity = n2(s.farOp);
  Pt.body.setAttribute('d', bodyPath(s.hx, s.hy));
  const ht = `translate(${n2(s.hx)},${n2(s.hy)}) rotate(${n2(s.head)},${Ch[0]},${Ch[1]})`;
  Pt.headT.setAttribute('transform', ht); Pt.headB.setAttribute('transform', ht);
  const Fh = headFeatures(s.yaw || 0, s.lead || [0, 0]);
  const bd = 'M' + Fh.beak.map(q => P([Ch[0] + q[0], Ch[1] + q[1]])).join('L') + 'Z';
  Pt.beakF.setAttribute('d', Fh.back ? 'M0,0' : bd); Pt.beakB.setAttribute('d', Fh.back ? bd : 'M0,0');
  Pt.beakF.setAttribute('stroke-width', n2(G2 * .8 * (1 - .6 * Fh.w))); // a thinner cut when the beak sits on the face
  Fh.eyes.forEach((e, i) => {
    const E = Pt.eyes[i], vis = clamp01(e.z / .3);
    E.setAttribute('cx', n2(Ch[0] + e.x)); E.setAttribute('cy', n2(Ch[1] + e.y));
    E.setAttribute('rx', n2(SHAPE.eyeR * Math.sqrt(vis))); E.setAttribute('ry', n2(SHAPE.eyeR * s.blink));
    E.style.display = e.z > .02 ? '' : 'none';
  });
  const L = SHAPE.legs, k = s.leg;
  let d = '';
  L.hips.forEach((hp, i) => {
    // Walking: each foot swings forward while lifted, back while planted.
    let fx = L.feet[i][0], fy = L.feet[i][1];
    if (s.stepAmp) { const ph = (s.step || 0) + i * Math.PI; fx += 2.2 * s.stepAmp * Math.sin(ph); fy -= 1.8 * s.stepAmp * Math.max(0, Math.cos(ph)); }
    const ft = [lerp(fx, hp[0] - 1.8, k), lerp(fy, hp[1] + 1.6, k)];
    d += `M${P(hp)}L${P(ft)}l${n2(L.toe * (1 - k))},${n2(-.15 * L.toe * (1 - k))}`;
  });
  Pt.legs.setAttribute('d', d);
  Pt.legs.style.opacity = k > .92 ? 0 : 1;
}

/* ---------- Behavior ---------- */
const FLAP_HZ = 3;
const WALK_V = 85, WALK_MAX = 3000; // px per second, and the longest walk (6.2 step 4)

export class Bird {
  // parent: an SVG group to draw into. rnd: random numbers (seeded on the fake clock).
  // reduced: prefers-reduced-motion (9.5). scale: drawing scale in the parent's units.
  constructor({ parent, rnd = Math.random, reduced = false, scale = 1.3, speed = .85, topFeet = -200 }) {
    Object.assign(this, { rnd, reduced, scale, speed, topFeet });
    this.wrap = svgEl('g', { class:'kl-bird' }, parent);
    this.pos = svgEl('g', {}, this.wrap); this.sq = svgEl('g', {}, this.pos); this.pitch = svgEl('g', {}, this.sq);
    this.parts = build(this.pitch);
    // The caller's hooks: where perch k is, and what happens when the bird leaves or lands on it.
    this.perch = () => [0, 0]; this.onTakeOff = () => {}; this.onLand = () => {};
    Object.assign(this, {
      x:0, y:0, vx:0, vy:0, k:null, fl:null, crouch:null, face:1, faceS:S0(1), landT:-1e9,
      pitchS:S0(), headS:S0(), hxS:S0(), hyS:S0(), wingS:S0(), farS:S0(), yawS:S0(), leadX:S0(), leadY:S0(), yawLast:0, glanceT:-1e9, youT:null,
      att:S0(), flapS:S0(), legS:S0(), farT:0, blinkAt:1500, blinkN:0, lookAt:0, lookT:0, backUntil:0, ruffleAt:9000, ruffleT:-1e9, phase:0, behindT:null, sniffT:-1e9,
      mode:'row', shown:false, alpha:-1, fade:null
    });
    this.setAlpha(0);
  }
  setAlpha(a) { if (a !== this.alpha) { this.alpha = a; this.wrap.style.opacity = n2(a); } }
  // Where the bird is going, or where it is.
  goal() { return this.fl ? this.fl.k : this.crouch ? this.crouch.k : this.k; }

  // The intro: in from the given point, flying, toward perch k.
  flyIn(from, k, now) {
    [this.x, this.y] = from; this.face = -1; this.faceS = S0(-1); this.flapS = S0(1); this.legS = S0(1); this.wingS = S0(40);
    this.shown = true; this.setAlpha(1);
    this.launch(k, now, 'intro');
  }
  // Reduced motion: no flights, it is just there (with a short fade).
  appearOn(k, now) {
    this.shown = true; this.face = -1; this.faceS = S0(-1);
    this.k = k; this.landT = -1e9; [this.x, this.y] = this.perch(k);
    this.onLand(k, now);
    this.fade = { t0:now - 150, k, switched:true };
  }
  // Is q (in the parent's units) on the bird? For taps (5.6).
  hit(q) {
    const s = this.scale / 1.3;
    return this.shown && Math.hypot(q.x - (this.x + Ch[0] * .65 * this.face), q.y - (this.y + Ch[1] * .7 * s)) < 27 * s;
  }
  // Go to perch k: a perched bird turns, crouches and flies; a flying bird bends its path if it
  // is less than 80 % there.
  want(k, now) {
    if (this.mode !== 'row' || !this.shown) return;
    if (this.reduced) { if (k !== this.k && (!this.fade || this.fade.k !== k)) this.fade = { t0:now, k, switched:false }; return; }
    if (this.k != null && !this.crouch && k !== this.k) this.startTrip(k, now);
    else if (this.fl && k !== this.fl.k && (now - this.fl.t0) / this.fl.dur < .8) this.launch(k, now, 're');
  }
  startTrip(k, now) {
    const to = this.perch(k);
    if (Math.abs(to[0] - this.x) > 3) this.face = to[0] > this.x ? 1 : -1;
    this.crouch = { t0:null, k };
  }
  // A flight is a Hermite curve. A retarget starts a new curve from the bird's current speed, so
  // the path bends instead of restarting.
  launch(k, now, mode) {
    const fromK = this.k, re = mode === 're', intro = mode === 'intro';
    if (fromK != null) this.onTakeOff(fromK, now);
    const to = this.perch(k), dx = to[0] - this.x, dy = to[1] - this.y, d = Math.hypot(dx, dy);
    const hop = !re && !intro && typeof k === 'number' && typeof fromK === 'number' && Math.abs(k - fromK) === 1;
    const dur = (hop ? clamp(520 + d * 1.6, 600, 1400) : clamp(520 + d * 2.3, 800, 1800)) / this.speed;
    let apex = hop ? Math.min(26, 10 + d * .14) : Math.min(58, 22 + d * .22);
    apex = Math.max(6, Math.min(apex, Math.min(this.y, to[1]) - this.topFeet));
    const K = 4 * apex + 1.4 * Math.max(0, -dy);
    const m0 = re ? [this.vx * dur, this.vy * dur] : intro ? [dx * .5, -20] : [dx * .25, -K];
    this.k = null; this.crouch = null;
    this.fl = { p0:[this.x, this.y], k, t0:now, dur, hop, re:re || intro, m0, k1:K * .75 };
    if (Math.abs(dx) > 3) this.face = dx > 0 ? 1 : -1;
  }
  land(k, now) {
    this.fl = null; this.k = k; this.landT = now; this.vx = this.vy = 0;
    if (this.mode === 'exit') { this.face = 1; this.lookAt = now + 1800; this.ex.phase = 'onK'; this.ex.tK = now; return; }
    this.onLand(k, now);
    this.lookAt = now + 2600 + this.rnd() * 2000;
  }

  step(now, dt, ctx) {
    if (this.mode === 'exit') return this.stepExit(now, dt);
    if (!this.shown) return;
    this.stepRow(now, dt, ctx || {});
  }

  // On the row or the stack (5.5). ctx: { ptr: {x,y} or null, movedAt, lean }.
  stepRow(now, dt, ctx) {
    const p = ctx.ptr || null;
    let pitchT = 0, headT = 0, yawT = 0, youT = null, hxT = 0, hyT = 0, wingT = 0, legT = 0, sx = 1, sy = 1, wingW = 10, pitchW = 6, flying = false;
    // Attention: grows when the pointer moves near, fades slowly when it leaves.
    const near = !!p && Math.abs(p.x - this.x) < 280 && p.y > this.y - 160;
    spring(this.att, near ? 1 : 0, near ? 4.5 : 1.4, dt);
    const att = clamp01(this.att.x);
    if (this.fade) this.stepFade(now);
    if (this.crouch) {
      const c0 = this.crouch;
      [this.x, this.y] = this.perch(this.k);
      // Turn around first if needed, then crouch and go.
      if (c0.t0 == null && Math.abs(this.faceS.x - this.face) < .25) c0.t0 = now;
      const c = c0.t0 == null ? 0 : easeSine((now - c0.t0) / 260);
      sy = 1 - .08 * c; sx = 1 + .04 * c; pitchT = 11 * c; wingT = 14 * c; wingW = 14;
      if (c0.t0 != null && now - c0.t0 >= 260) { if (c0.go) { this.crouch = null; c0.go(now); } else this.launch(c0.k, now); }
    }
    if (this.fl) {
      const f = this.fl, to = this.perch(f.k);
      const t = clamp01((now - f.t0) / f.dur);
      if (f.scaleTo) this.scale = lerp(f.scaleFrom, f.scaleTo, easeSine(t));
      const u = f.re ? t + t * t - t * t * t : easeSine(t);
      const du = f.re ? 1 + 2 * t - 3 * t * t : Math.PI / 2 * Math.sin(Math.PI * t);
      const H = hermite(f.p0, f.m0, to, [(to[0] - f.p0[0]) * .25, f.k1], u);
      [this.x, this.y] = H.p; this.vx = H.d[0] * du / f.dur; this.vy = H.d[1] * du / f.dur;
      // Wingbeats in bursts with glides between, then a flare to land.
      const flapOn = f.hop ? t < .32 : t < .72 && (now - f.t0) % 1000 < 640;
      spring(this.flapS, flapOn ? 1 : 0, 9, dt);
      this.phase += 2 * Math.PI * FLAP_HZ * dt;
      const fa = clamp01(this.flapS.x), flare = easeSine((t - .8) / .2);
      wingT = lerp(lerp(40, 48, fa) + 64 * fa * Math.sin(this.phase), 104, flare);
      this.farT = lerp(lerp(54, 60, fa) + 56 * fa * Math.sin(this.phase - .55), 120, flare);
      const climb = clamp(Math.atan2(this.vy, Math.abs(this.vx) + 1e-6) * 180 / Math.PI * .25, -9, 9);
      pitchT = lerp(13 + climb, -12, flare); pitchW = 8; wingW = 34;
      legT = t > .12 && t < .8 ? 1 : 0;
      if (t < .78 && Math.abs(this.vx) > .03) this.face = this.vx > 0 ? 1 : -1;
      flying = true;
      if (t >= 1) this.land(f.k, now);
    } else if (this.k != null && !this.crouch) {
      [this.x, this.y] = this.perch(this.k);
      const since = now - this.landT;
      if (since < 380 && !this.reduced) { const q = since / 380, s = Math.sin(Math.PI * q) * (1 - q * .5); sy = 1 - .07 * s; sx = 1 + .035 * s; }
      if (this.reduced) {
        // Reduced motion: it stands still; blinks stay (9.5).
      } else {
        const hx = this.x + Ch[0] * this.scale * this.face, hy = this.y + Ch[1] * this.scale;
        const still = p ? now - (ctx.movedAt || 0) : 0;
        // The pointer resting on the bird itself.
        const onBird = !!p && Math.hypot(p.x - (this.x + Ch[0] * .65 * this.face), p.y - (this.y + Ch[1] * .7)) < 27;
        // Turn the body only when the pointer stays behind; the head turns to it first (move 4).
        let behind = false;
        if (p && !onBird) {
          const side = p.x > this.x + 8 ? 1 : p.x < this.x - 8 ? -1 : this.face;
          if (side !== this.face) {
            if (this.behindT == null) this.behindT = now;
            const held = now - this.behindT;
            behind = held > 140;
            if (held > 1000) { this.face = side; this.behindT = null; behind = false; }
          } else this.behindT = null;
        } else this.behindT = null;
        // Move 5, "looks at you": rest the pointer on the bird and it turns its face to you, then
        // tilts its head one way and the other.
        if (onBird) { if (this.youT == null) this.youT = now; } else this.youT = null;
        youT = this.youT != null && now - this.youT > 380 ? now - this.youT - 380 : null;
        if (youT != null) {
          yawT = 90;
          const c = youT % 4200;
          headT = c < 420 ? 0 : c < 1250 ? 15 : c < 2100 ? -11 : c < 3300 ? 4 : 0;
        } else if (p && att > .02) {
          // Look at the pointer with the head (over the shoulder when it is behind).
          const sg = behind ? -1 : 1, dxs = (p.x - hx) * this.face;
          const a = Math.atan2(p.y - hy, Math.max(10, sg * dxs)) * 180 / Math.PI;
          if (behind) yawT = -180;
          headT = sg * clamp(a * .6, -26, 28) * att;
          const dd = Math.hypot(p.x - hx, p.y - hy);
          if (still > 800) {
            // Move 2: a clear tilt with a little overshoot, a second look the other way, then a smaller tilt.
            const k = easeSine((still - 800) / 500), c = (still - 800) % 5200;
            headT += sg * (c < 1500 ? -20 : c < 2500 ? 9 : c < 4200 ? -13 : -4) * k;
            hyT -= .9 * k; hxT += .6 * k;
          }
          // Move 3: a pointer held above the bird makes it stretch up for a better look.
          if (!behind && p.y < hy - 12 && Math.abs(p.x - hx) < 120 && still > 300) {
            const k = easeSine((still - 300) / 650);
            hyT -= 3.2 * k; hxT += .9 * k; headT -= 6 * k;
          }
          // Close and still: two small lean-in bobs for a closer look.
          if (still > 700 && dd < 70 && !behind) {
            if (now - this.sniffT > 2600) this.sniffT = now;
            const st = now - this.sniffT;
            if (st < 880) { const bob = Math.max(0, Math.sin(st / 220 * Math.PI)); hxT += 2.2 * bob; pitchT += 8 * bob; }
          }
        } else {
          // Nothing to watch: look around now and then, sometimes back over the shoulder,
          // about one time in seven at you.
          if (now > this.lookAt) {
            this.lookAt = now + 2400 + this.rnd() * 2600;
            const r = this.rnd();
            if (r < .2) { this.backUntil = now + 1400; this.lookT = 0; }
            else if (r < .34) { this.glanceT = now; this.lookT = 0; }
            else this.lookT = [-12, -5, 7, 14, 0][Math.floor(this.rnd() * 5)];
          }
          headT = this.lookT;
          if (now < this.backUntil) yawT = -180;
          const gt = now - this.glanceT;
          if (gt >= 0 && gt < 2000) { yawT = 90; headT = gt > 520 && gt < 1350 ? 13 : 0; }
        }
        // Just landed: peek down at the block it chose.
        if (since > 420 && since < 1650 && youT == null && !(p && att > .5 && still < 800)) { pitchT += 13; headT = lerp(headT, 24, .85); hxT += .6; yawT = 0; }
        // Thinking about going: lean a little toward it.
        if (ctx.lean) pitchT += 6;
        // Rarely: settle the wing.
        if (now > this.ruffleAt) { this.ruffleAt = now + 9000 + this.rnd() * 6000; this.ruffleT = now; }
        if (now - this.ruffleT < 380) { wingT = 11; wingW = 16; }
        sy *= 1 + .012 * Math.sin(now / 3200 * Math.PI * 2);
      }
    }
    spring(this.pitchS, pitchT, pitchW, dt);
    // The head roll overshoots a little, which reads as playful.
    spring2(this.headS, headT, 7.5, .55, dt);
    spring(this.yawS, yawT, 8.5, dt);
    spring(this.hxS, hxT, 9, dt); spring(this.hyS, hyT, 9, dt);
    spring(this.wingS, wingT, wingW, dt);
    spring(this.farS, flying ? this.farT : wingT, wingW, dt);
    spring(this.legS, legT, 12, dt);
    spring(this.faceS, this.face, 11, dt);
    // Move 1, the eyes lead: they move toward where the head is going (and toward the pointer),
    // and settle as the head arrives.
    let lx = 0, ly = 0;
    if (!this.reduced) {
      lx = clamp(-(yawT - this.yawS.x) * .014, -1, 1); ly = clamp((headT - this.headS.x) * .05, -.9, .9);
      if (p && att > .02 && youT == null) {
        const dx = (p.x - (this.x + Ch[0] * this.scale * this.face)) * this.face, dy = p.y - (this.y + Ch[1] * this.scale), dl = Math.hypot(dx, dy) || 1;
        lx += .45 * att * dx / dl * (Math.cos(this.yawS.x * D2R) < 0 ? -1 : 1); ly += .45 * att * dy / dl;
      }
      // A big head turn gets a blink, as animals do.
      if (Math.abs(yawT - this.yawLast) > 60 && now - this.blinkAt > 500) { this.blinkAt = now + 40; this.blinkN = 0; }
    }
    this.yawLast = yawT;
    spring(this.leadX, lx, 20, dt); spring(this.leadY, ly, 20, dt);
    // Blink now and then, sometimes twice.
    if (now > this.blinkAt + 130) { if (this.blinkN > 0) { this.blinkN--; this.blinkAt = now + 120; } else { this.blinkAt = now + 2600 + this.rnd() * 3200; this.blinkN = this.rnd() < .2 ? 1 : 0; } }
    const bt = (now - this.blinkAt) / 130, blink = bt >= 0 && bt < 1 ? 1 - .88 * Math.sin(Math.PI * bt) : 1;
    this.render({ wing:this.wingS.x, far:this.farS.x, farOp:clamp01((this.farS.x - 14) / 22), head:this.headS.x, yaw:this.yawS.x, lead:[this.leadX.x, this.leadY.x], hx:this.hxS.x, hy:this.hyS.x, blink, leg:clamp01(this.legS.x) }, sx, sy);
  }
  // Reduced motion: a short cross-fade from one perch to the next.
  stepFade(now) {
    const F = this.fade, t = now - F.t0;
    if (!F.switched && t >= 150) {
      F.switched = true;
      if (this.k != null) this.onTakeOff(this.k, now);
      this.k = F.k; this.landT = now; this.onLand(F.k, now);
    }
    this.setAlpha(t < 150 ? 1 - t / 150 : clamp01((t - 150) / 150));
    if (t >= 300) this.fade = null;
  }
  render(s, sx = 1, sy = 1) {
    pose(this.parts, s);
    const fv = Math.abs(this.faceS.x) < .06 ? .06 * Math.sign(this.faceS.x || 1) : this.faceS.x;
    this.pos.setAttribute('transform', `translate(${n2(this.x)},${n2(this.y)}) scale(${n2(fv * this.scale)},${n2(this.scale)})`);
    this.sq.setAttribute('transform', `scale(${sx.toFixed(3)},${sy.toFixed(3)})`);
    this.pitch.setAttribute('transform', `rotate(${n2(this.pitchS.x)},${SHAPE.pivot[0]},${SHAPE.pivot[1]})`);
  }

  // Move into another drawing space (from the row's units into screen pixels at the pick).
  // map(x, y) gives the new point; s is the new units per old unit.
  rehome(parent, map, s) {
    [this.x, this.y] = map(this.x, this.y); this.vx *= s; this.vy *= s; this.scale *= s;
    parent.appendChild(this.wrap);
  }

  /* ---------- The exit (6.2): to the K, a rest, the drop, the walk, a look at you, and off ----------
     ex: {
       k()        feet on the K, [x, y]
       kScale     the bird's scale on the K (about half the K's height)
       kDip(px)   dip the K under the bird
       walk()     the walk: { walk, x0, x1, cap, letters:[{left, width}] } or { walk:false }
       dip(i, px) dip letter i under its feet
       off()      the point it flies off to, top right of the page
       onGone()   it has left
     } */
  exit(ex, now) {
    this.ex = Object.assign({ phase:'toK', tK:0, G:null, kDipS:S0(), dips:[] }, ex);
    this.mode = 'exit'; this.topFeet = -30;
    if (!this.shown) { this.ex.phase = 'gone'; ex.onGone(); return; }
    this.perch = key => key === 'K' ? add(ex.k(), [0, this.ex.kDipS.x]) : this.here;
    const wasFlying = !!this.fl;
    this.fl = null; this.fade = null;
    const go = (t, re) => {
      this.launch('K', t, re ? 're' : undefined);
      const f = this.fl, to = this.perch('K'), dx = to[0] - f.p0[0], dy = to[1] - f.p0[1];
      Object.assign(f, { dur:1250 / this.speed, scaleFrom:this.scale, scaleTo:ex.kScale, k1:22, re:false });
      if (!re) f.m0 = [dx * .35, dy * .95];
    };
    // Flying: the path bends toward the K. Perched: it crouches where it is, then goes.
    this.here = [this.x, this.y];
    if (wasFlying) { this.k = null; this.crouch = null; go(now, true); }
    else { this.k = 'here'; this.crouch = { t0:now, k:'K', go:t => go(t, false) }; }
  }
  // Re-measure the path (a resize).
  remeasure() { if (this.ex) this.ex.G = null; }
  // The visitor moved on (9.3): skip the rest and fly off from where it is.
  flyOff(now) {
    const E = this.ex;
    if (!E || E.phase === 'off' || E.phase === 'gone') return;
    const vel = this.fl ? [this.vx * 1400, this.vy * 1400] : null;
    this.fl = null; this.crouch = null;
    this.startOff(now, [this.x, this.y], vel);
  }
  startOff(t0, p0, vel) {
    const p1 = this.ex.off(), dx = p1[0] - p0[0];
    this.ex.phase = 'off';
    this.ex.off0 = { t0, p0, m0:vel || [dx * .25, -70] };
  }
  stepExit(now, dt) {
    const E = this.ex;
    if (E.phase === 'gone') return;
    // The K dips 1.3 px under the bird while it stands on it.
    const onK = E.phase === 'onK' || (E.phase === 'path' && E.G && !E.G.walk && now - E.tK < 700 + 1520);
    spring(E.kDipS, onK ? 1.3 : 0, 14, dt);
    E.kDip(E.kDipS.x);
    if (E.phase === 'onK' && now - E.tK >= 700) { E.phase = 'path'; E.kp = this.perch('K'); }
    if (E.phase === 'toK' || E.phase === 'onK') return this.stepRow(now, dt, {});
    if (E.phase === 'path') return this.stepPath(now, dt);
    if (E.phase === 'off') return this.stepOff(now, dt);
  }
  stepPath(now, dt) {
    const E = this.ex, t = now - E.tK;
    if (!E.G) E.G = E.walk() || { walk:false, letters:[] };
    const G = E.G, kp = E.kp, sK = E.kScale, sW = sK * .84;
    const T1 = 700, T2 = T1 + 560, Tw = G.walk ? Math.min(WALK_MAX, (G.x1 - G.x0) / WALK_V * 1000) : 0, T3 = G.walk ? T2 + Tw : T1;
    const end = G.walk ? [G.x1, G.cap] : [kp[0], kp[1] + E.kDipS.x];
    let x, y, sc = sK, wingT = 0, farT = 0, farOp = 0, pitchT = 0, headT = 0, stepAmp = 0, hx = 0, sy = 1, walking = false, yaw = 0, step = 0;
    if (G.walk && t < T2) {
      // A gentle drop from the K onto the first letter, wings half open, looking where it lands.
      const u = clamp01((t - T1) / (T2 - T1)), e = easeSine(u);
      x = lerp(kp[0], G.x0, e); y = lerp(kp[1], G.cap, e) - 6 * Math.sin(Math.PI * u);
      wingT = (40 + 10 * Math.sin(u * Math.PI * 5)) * Math.sin(Math.PI * Math.min(1, u * 1.15)); farT = wingT + 12; farOp = clamp01(wingT / 30);
      pitchT = lerp(-6, 3, e); headT = 14;
      if (u > .82) sy = 1 - .07 * Math.sin((u - .82) / .18 * Math.PI);
    } else if (G.walk && t < T3) {
      // Walking on the tops of the letters, small quick steps, the head bobbing like a pigeon's.
      const u = (t - T2) / Tw, ph = (t - T2) / 1000 * 2 * Math.PI * 3.2;
      x = lerp(G.x0, G.x1, u); stepAmp = Math.min(1, (t - T2) / 160, (T3 - t) / 160);
      y = G.cap - .6 * Math.abs(Math.sin(ph)) * stepAmp;
      const f = ((ph / Math.PI) % 1 + 1) % 1; hx = stepAmp * 1.8 * (f < .25 ? f / .25 : 1 - (f - .25) / .75);
      sc = lerp(sK, sW, u); pitchT = 5; headT = 6; walking = true; step = ph;
    } else {
      // On the last letter (or on the K, if there is no walk): it turns to look at you and tilts
      // its head, turns back, crouches and flies off over the top right of the page.
      const s = t - T3;
      [x, y] = end; sc = G.walk ? sW : sK;
      if (s < 1300) { yaw = s < 1050 ? 90 : 0; headT = s < 350 ? 0 : s < 750 ? 13 : s < 1050 ? -8 : 0; }
      else if (s < 1520) { const c = easeSine((s - 1300) / 220); sy = 1 - .08 * c; pitchT = 10 * c; wingT = 14 * c; }
      else { this.scale = sc; this.startOff(E.tK + T3 + 1520, end, null); return this.stepOff(now, dt); }
    }
    // Letters under its feet dip a little and spring back.
    let under = -1;
    G.letters.forEach((r, i) => {
      const on = walking && x >= r.left - 1 && x <= r.left + r.width + 1;
      if (on && under < 0) under = i;
      E.dips[i] = E.dips[i] || S0();
      spring(E.dips[i], on ? 1.1 : 0, 16, dt);
      E.dip(i, E.dips[i].x);
    });
    if (walking && under >= 0) y += E.dips[under].x;
    this.vx = dt ? (x - this.x) / (dt * 1000) : 0; this.vy = dt ? (y - this.y) / (dt * 1000) : 0;
    this.x = x; this.y = y; this.scale = sc;
    this.homeSprings(dt, { wingT, farT, pitchT, headT, yaw, hx });
    this.render({ wing:this.wingS.x, far:this.farS.x, farOp, head:this.headS.x, yaw:this.yawS.x, lead:[0, 0], hx:this.hxS.x, hy:this.hyS.x, blink:1, leg:0, step, stepAmp }, 1, sy);
  }
  stepOff(now, dt) {
    const E = this.ex, O = E.off0, u = clamp01((now - O.t0) / 1400);
    const p1 = E.off(), dx = p1[0] - O.p0[0], dy = p1[1] - O.p0[1];
    const H = hermite(O.p0, O.m0, p1, [dx * .5, dy * .6], u);
    [this.x, this.y] = H.p;
    this.phase += 2 * Math.PI * FLAP_HZ * dt;
    const wingT = 44 + 60 * Math.sin(this.phase), farT = 58 + 52 * Math.sin(this.phase - .55);
    (E.dips || []).forEach((d, i) => { spring(d, 0, 16, dt); E.dip(i, d.x); });
    spring(this.legS, 1, 12, dt);
    this.homeSprings(dt, { wingT, farT, pitchT:12, headT:0, yaw:0, hx:0 });
    this.render({ wing:this.wingS.x, far:this.farS.x, farOp:1, head:this.headS.x, yaw:this.yawS.x, lead:[0, 0], hx:this.hxS.x, hy:this.hyS.x, blink:1, leg:clamp01(this.legS.x) }, 1, 1);
    if (u >= 1) { this.setAlpha(0); E.phase = 'gone'; E.onGone(); }
  }
  homeSprings(dt, t) {
    spring(this.wingS, t.wingT, 16, dt); spring(this.farS, t.farT, 16, dt); spring(this.pitchS, t.pitchT, 9, dt);
    spring(this.headS, t.headT, 8, dt); spring(this.yawS, t.yaw, 9, dt); spring(this.hxS, t.hx, 30, dt); spring(this.hyS, 0, 9, dt);
    spring(this.leadX, 0, 20, dt); spring(this.leadY, 0, 20, dt);
    this.face = 1; spring(this.faceS, 1, 11, dt);
  }
}

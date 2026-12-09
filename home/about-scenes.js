// The About page's drawing (docs/superpowers/specs/2026-12-09-about-page-experience-design.md, 5.4): 25 lines of
// 72 points that take a shape per chapter, and where the bird perches on each. The scenes are the ones Kees approved,
// ported as they are from the mockup (.superpowers/about-preview/round3/src.html, with round5-essay's scene 9,
// A's ending). Pure: a scene is a function of the drawing's size W x H, the pointer P and its own state F; the
// marks and post steps draw on a canvas context they are given. home/about-drawing.js runs them.

export const N = 25, M = 72, THREAD = 13, MORPH = 1300;
const GREY = [150, 159, 169], TEAL = [14, 129, 146];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => t * t * (3 - 2 * t);
export const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // close to cubic-bezier(.65,0,.35,1)
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rate = (k, dt) => 1 - Math.pow(1 - k, dt / 16.7);   // an ease of k per 60 Hz frame, for any frame time
export const NP = Object.freeze({ x: 0, y: 0, rx: 0, ry: 0, h: 0, inside: false, last: 0 });   // no pointer
const baseStyle = (i) => (i === THREAD ? { c: TEAL, a: 1, w: 2 } : { c: GREY, a: .5, w: 1.15 });

// Move a point toward the pointer, strongest close to it.
function pull(x, y, P, k, sig) {
  if (!P.h || k <= 0) return [0, 0];
  const dx = P.x - x, dy = P.y - y, f = k * P.h * Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
  return [dx * f, dy * f];
}
function build(pt, style) {
  const L = new Array(N);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), pts = new Float32Array(2 * M);
    for (let j = 0; j < M; j++) { const p = pt(i, u, j / (M - 1)); pts[2 * j] = p[0]; pts[2 * j + 1] = p[1]; }
    L[i] = Object.assign({ pts }, style ? style(i, u) : baseStyle(i));
  }
  return L;
}
function dot(ctx, x, y, r, a) { ctx.globalAlpha = a; ctx.fillStyle = '#0E8192'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
function label(ctx, s, x, y, a, o = {}) {
  ctx.globalAlpha = a; ctx.fillStyle = o.color || '#6b7480';
  ctx.font = `${o.weight || 800} ${o.size || 10.5}px Nunito, system-ui, sans-serif`;
  ctx.letterSpacing = o.spacing == null ? '1.6px' : o.spacing;
  ctx.textAlign = o.align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y); ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
}

export const scenes = [];
// 0. At rest before the first scene: parallel lines.
scenes[0] = { lines: (W, H) => build((i, u, s) => [lerp(W * .1, W * .9, s), H * .2 + u * H * .6], () => ({ c: GREY, a: .35, w: 1.15 })) };

// 1. Civil engineering: every line meets in one point and goes on as one. Pointing bends the lines, never the answer.
scenes[1] = {
  lines(W, H, P) {
    const Px = W * .7, Py = H * .5, sig = Math.min(W, H) * .2;
    return build((i, u, s) => {
      const y0 = H * .1 + u * H * .8;
      if (s <= .8) { const q = s / .8, x = lerp(W * .08, Px, q), y = lerp(y0, Py, sm(q)), d = pull(x, y, P, .32 * Math.sin(Math.PI * q), sig); return [x + d[0], y + d[1]]; }
      return [lerp(Px, W * .92, (s - .8) / .2), Py];
    });
  },
  marks(ctx, W, H, P, F, a) {
    dot(ctx, W * .7, H * .5, 4.5, a);
    ctx.font = '700 12px Nunito, system-ui, sans-serif';
    const tw = ctx.measureText('ULS and SLS: 1').width, fits = W * .7 + 12 + tw < W - 10;
    label(ctx, 'ULS and SLS: 1', fits ? W * .7 + 12 : W - 10, H * .5 + 20, a, { weight: 700, size: 12, spacing: '0px', align: fits ? 'left' : 'right' });
  },
};

// 2. Architecture: one brief, a fan of outcomes. Where you point, the outcomes gather.
const fanEnd = (H, P, u) => { const cy = clamp(P.y, H * .2, H * .8); return [lerp(H * .1 + u * H * .8, cy + (u - .5) * H * .34, .75 * P.h), cy]; };
scenes[2] = {
  lines(W, H, P) {
    const Ox = W * .12, Oy = H * .5;
    return build((i, u, s) => [lerp(Ox, W * .92, s), lerp(Oy, fanEnd(H, P, u)[0], sm(s))], (i, u) => {
      if (i === THREAD) return baseStyle(i);
      const [Ey, cy] = fanEnd(H, P, u), m = P.h * Math.exp(-Math.pow((Ey - cy) / (H * .07), 2));
      return { c: mix(GREY, TEAL, m * .85), a: .5 + .4 * m, w: 1.15 + .5 * m };
    });
  },
  marks(ctx, W, H, P, F, a) { dot(ctx, W * .12, H * .5, 4.5, a); label(ctx, 'BRIEF', W * .12, H * .5 + 22, a, { align: 'center' }); },
};

// 3. Sustainability: seven rings, one per year; moving across turns them, each at its own pace.
const ringCount = [0, 1, 2, 3, 4, 5, 6].map((k) => Math.floor((N - 1 - k) / 7) + 1);
const ringR = (W, H) => Math.min(W, H) * .36;
scenes[3] = {
  lines(W, H, P) {
    const cx = W * .5, cy = H * .55, R = ringR(W, H), turn = P.h * (P.x / W - .5) * 1.2;
    return build((i, u, s) => {
      const k = i % 7, j = Math.floor(i / 7), nk = ringCount[k], r = R * (.2 + .8 * k / 6);
      const span = 2 * Math.PI / nk, gap = .07, rot = k * .55 + turn * (k + 1) / 7 - Math.PI / 2;
      const t = rot + span * j + gap + s * (span - 2 * gap);
      return [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    }, (i) => (i === THREAD ? baseStyle(i) : { c: GREY, a: .26 + .38 * (i % 7) / 6, w: 1.15 }));
  },
  marks(ctx, W, H, P, F, a) { dot(ctx, W * .5, H * .55, 3.5, a); },
};

// 4. 3D concrete printing: a printed wall, layer on layer; moving across bends it.
scenes[4] = {
  lines(W, H, P) {
    const cx = W * .5, top = H * .2, bot = H * .8, hw = Math.min(W * .22, H * .4), B = W * .07 + P.h * (P.x - cx) * .3;
    const lw = clamp((bot - top) / (N - 1) * .38, 2, 7);
    return build((i, u, s) => [cx - hw + 2 * hw * s + B * Math.sin(Math.PI * u), lerp(top, bot, u) + .8 * Math.sin(s * Math.PI * 9 + i * .9)],
      (i) => (i === THREAD ? { c: TEAL, a: .9, w: lw } : { c: GREY, a: .3, w: lw }));
  },
  marks(ctx, W, H, P, F, a) {
    const x = W * .5 + Math.min(W * .22, H * .4), y = H * .2;
    ctx.globalAlpha = a; ctx.fillStyle = '#c3c9cf'; ctx.beginPath(); ctx.roundRect(x - 5, y - 32, 10, 16, 2); ctx.fill(); ctx.fillRect(x - 1.5, y - 16, 3, 7);
    ctx.globalAlpha = 1; dot(ctx, x, y, 3, a);
  },
};

// 5. Times of transition: futures spread from now. Step back (hover) and the view widens and calms.
scenes[5] = {
  lines(W, H, P) {
    const Ox = W * .1, Oy = H * .5, z = 1 - .16 * P.h, amp = 1 - .65 * P.h;
    return build((i, u, s) => {
      const d = (u - .5) * 2, x = Ox + s * W * .82;
      const y = Oy + d * H * .4 * Math.pow(s, 1.6) + amp * H * .06 * s * (Math.sin(s * 6.5 + i * 1.37) + .6 * Math.sin(s * 12.3 + i * 2.11));
      return [W * .5 + (x - W * .5) * z, H * .5 + (y - H * .5) * z];
    });
  },
  marks(ctx, W, H, P, F, a) { const z = 1 - .16 * P.h; dot(ctx, W * .5 + (W * .1 - W * .5) * z, H * .5, 4.5, a); },
};

// 6. Reversible: everything passes one narrow point. You can push it forward, not back; the past fades.
scenes[6] = {
  init(F, W) { F.pinch = F.pinchT = W * .42; },
  update(F, W, H, P, dt) {
    if (P.inside) F.pinchT = clamp(Math.max(F.pinchT, P.rx), W * .3, W * .74);
    F.pinch += (F.pinchT - F.pinch) * rate(.035, dt);
    if (Math.abs(F.pinchT - F.pinch) < .3) { F.pinch = F.pinchT; return false; }
    return true;
  },
  lines(W, H, P, F) {
    const X = F.pinch, xl = W * .06, xr = W * .94;
    return build((i, u, s) => {
      const x = lerp(xl, xr, s), yP = H * .5 + (u - .5) * H * .07;
      if (x < X) return [x, lerp(H * .12 + u * H * .76, yP, sm((x - xl) / (X - xl)))];
      return [x, lerp(yP, H * .16 + u * H * .68, sm((x - X) / (xr - X)))];
    });
  },
  post(ctx, W, H, P, F, a) {
    const X = F.pinch; ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    const g = ctx.createLinearGradient(0, 0, X, 0); g.addColorStop(0, `rgba(0,0,0,${.72 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, X, H); ctx.restore();
  },
  marks(ctx, W, H, P, F, a) {
    const X = F.pinch; ctx.globalAlpha = a * .55; ctx.strokeStyle = '#8d96a0'; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(X, H * .08); ctx.lineTo(X, H * .92); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    dot(ctx, X, H * .5, 4.5, a); label(ctx, 'PAST', W * .06, H * .06, a);
  },
};

// 7. Bird photography: still lines. The bird is not there; it comes when you wait (a ring shows the wait).
scenes[7] = {
  init(F) { F.landU = .62; },
  update(F, W, H, P, dt, now) { return P.inside && !F.birdShown && now - P.last < 1500; },
  lines(W, H) {
    return build((i, u, s) => {
      if (i === THREAD) return [lerp(W * .05, W * .95, s), H * .5 + .7 * Math.sin(s * Math.PI * 4 + 1.1)];
      const v = (i < THREAD ? i : i - 1) / (N - 2);
      return [lerp(W * .05, W * .95, s), H * .55 + H * .37 * Math.pow(v, 1.5) + (.6 + v * 1.6) * Math.sin(s * Math.PI * (5 + i % 4) + i * 1.7)];
    }, (i) => (i === THREAD ? baseStyle(i) : { c: GREY, a: .28 + .3 * i / (N - 1), w: 1.15 }));
  },
  marks(ctx, W, H, P, F, a, now) {
    const still = now - P.last;
    if (!F.birdShown && P.inside && still > 250 && still < 1400) {
      ctx.globalAlpha = .55 * a; ctx.strokeStyle = '#0E8192'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.arc(P.rx, P.ry, 9, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (still - 250) / 1150); ctx.stroke(); ctx.globalAlpha = 1;
    }
  },
};

// 8. Together: separate lines come together and move forward side by side. Pointing bends them as one.
const bundle = (H) => Math.min(N * 5.2, H * .3);
scenes[8] = {
  lines(W, H, P) {
    const sig = Math.min(W, H) * .24, end = bundle(H);
    return build((i, u, s) => {
      const cx = lerp(W * .06, W * .94, s), cy = lerp(H * .5, H * .38, sm(s)) + H * .08 * Math.sin(Math.PI * s);
      const d = pull(cx, cy, P, .3 * Math.sin(Math.PI * s), sig);
      const spread = lerp(H * .82, end, sm(clamp(s / .6, 0, 1)));
      return [cx + d[0], cy + d[1] + (u - .5) * spread];
    });
  },
};

// 9. The ask, A's ending: every line converges left to right on one open point beside the question; Contact me fills
// it. The point stays level with the question (F.qy, eased toward F.qyT); in the stacked layout (F.mid) it sits at
// the middle, as the question is in the tile below.
const askQ = (W, H, F) => [W - 44, F.mid || F.qy == null ? H * .5 : clamp(F.qy, H * .14, H * .86)];
scenes[9] = {
  init(F) { F.fill = 0; },
  update(F, W, H, P, dt) {
    let more = false;
    if (F.qyT != null) { F.qy = F.qy == null ? F.qyT : F.qy + (F.qyT - F.qy) * rate(.08, dt); if (Math.abs(F.qyT - F.qy) > .3) more = true; else F.qy = F.qyT; }
    const t = F.hot ? 1 : 0; F.fill += (t - F.fill) * rate(.06, dt);
    if (Math.abs(t - F.fill) < .003) F.fill = t; else more = true;
    return more;
  },
  lines(W, H, P, F) {
    const [qx, qy] = askQ(W, H, F), sig = Math.min(W, H) * .22;
    return build((i, u, s) => {
      const x = lerp(W * .05, qx - 14, s), y = lerp(H * .08 + u * H * .84, qy, sm(s));
      const d = pull(x, y, P, .28 * Math.sin(Math.PI * s), sig);
      return [x + d[0], y + d[1]];
    });
  },
  marks(ctx, W, H, P, F, a) {
    const [qx, qy] = askQ(W, H, F);
    ctx.globalAlpha = a * (F.fill || 0); ctx.fillStyle = '#0E8192'; ctx.beginPath(); ctx.arc(qx, qy, 8, 0, 7); ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = '#0E8192'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(qx, qy, 8, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  },
};

// A scene's own state at the start.
export function sceneState(k, W, H) { const F = {}; if (scenes[k].init) scenes[k].init(F, W, H); return F; }

// After a resize the state in px follows the drawing: the pushed point (x), the question's height (y).
export function rescaleState(F, sx, sy) {
  for (const k of ['pinch', 'pinchT']) if (typeof F[k] === 'number') F[k] *= sx;
  for (const k of ['qy', 'qyT']) if (typeof F[k] === 'number') F[k] *= sy;
}

// The point s along line i (0 to 1) of the lines B.
export function onLine(B, i, s) {
  const p = B[i].pts, f = clamp(s, 0, 1) * (M - 1), j = Math.min(M - 2, Math.floor(f)), t = f - j;
  return [lerp(p[2 * j], p[2 * j + 2], t), lerp(p[2 * j + 1], p[2 * j + 3], t)];
}

// Where the bird's feet go in scene k (5.4's table), on the scene's lines B as drawn.
export function perchOf({ W, H, F, B }, k) {
  const at = (i, s) => (B ? onLine(B, i, s) : [W / 2, H / 2]);
  switch (k) {
    case 1: { const q = at(THREAD, .92); return [q[0], q[1] - 1]; }
    case 2: return [W * .12, H * .5 - 4.5];
    case 3: return [W * .5, H * .55 - ringR(W, H) - 1];
    case 4: { const q = at(0, .3), w = B ? B[0].w : 4; return [q[0], q[1] - w / 2]; }
    case 5: { const q = at(THREAD, 0); return [q[0], q[1] - 4.5]; }
    case 6: { const q = at(THREAD, .86); return [q[0], q[1] - 1]; }
    case 7: { const q = at(THREAD, (F.landU * W - W * .05) / (W * .9)); return [q[0], q[1] - 1]; }
    case 8: { const q = at(0, .9); return [q[0], q[1] - 1]; }
    case 9: { const [qx, qy] = askQ(W, H, F); return [qx, qy - 9]; }
  }
  return [W / 2, H / 2];
}

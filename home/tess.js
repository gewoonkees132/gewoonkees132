// The Photography branch's tessellation (docs/superpowers/specs/2026-12-06-photography-l2-design.md, section 6):
// screens of square modules, 6 high and n wide, cut into 3:2 and 2:3 tiles, each crop on the photo's focal
// point. Pure: home/render.js draws what these functions plan.

export const ROWS = 6;
export const PHONE_N = 6;     // below this grid width the stage uses the phone layout
export const PHONE_H = 480;   // and below this stage height (a phone turned sideways)

export const isPortrait = (p) => p.w / p.h < 0.95;

// The grid's width in modules, so the modules stay close to square.
export const gridWidth = (W, H) => Math.round((6 * W) / H);

// The phone layout: phones (narrow), stages too narrow for six modules, and short stages.
export const usePhone = ({ W, H, narrow = false }) => narrow || H < PHONE_H || gridWidth(W, H) < PHONE_N;

// A tile's size in px on a stage of W x H with n modules across (the page keeps one gap free at its foot).
export function tileSize({ n, W, H, gap }, { cs, rs }) {
  const cw = (W - (n - 1) * gap) / n, rh = (H - gap - (ROWS - 1) * gap) / ROWS;
  return { w: cs * cw + (cs - 1) * gap, h: rs * rh + (rs - 1) * gap };
}

// object-position (0 to 1) that puts the focal point f at the centre of a tile of ratio t, for a photo of
// ratio r, clamped so the photo still covers the tile.
export function cropPosition(r, t, [fx, fy]) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const k = r / t;
  if (k > 1 + 1e-6) return [clamp((fx * k - 0.5) / (k - 1)), 0.5];
  if (k < 1 - 1e-6) return [0.5, clamp((fy / k - 0.5) / (1 / k - 1))];
  return [0.5, 0.5];
}

// ---------- columns ----------
// Each column is a few modules wide and 6 high. Its slots: [shape, x within the column, row, width, height].
export const COLUMNS = {
  L: { w: 3, slots: [['L', 0, 0, 3, 2], ['L', 0, 2, 3, 2], ['L', 0, 4, 3, 2]] },   // three landscapes
  P: { w: 2, slots: [['P', 0, 0, 2, 3], ['P', 0, 3, 2, 3]] },                      // two portraits
  H: { w: 3, slots: [['P', 0, 0, 3, 4], ['L', 0, 4, 3, 2]] },                      // a portrait over a landscape
  T: { w: 3, slots: [['P', 0, 0, 3, 6]] },                                         // a tall portrait (fallback)
  BP: { w: 4, slots: [['P', 0, 0, 4, 6]] },                                        // the large portrait opener
  BL: { w: 6, slots: [['L', 0, 0, 6, 4], ['L', 0, 4, 3, 2], ['L', 3, 4, 3, 2]] },  // the large landscape opener
};
const KINDS = ['L', 'H', 'T', 'P'];   // the regular columns
const area = (s) => s[3] * s[4];

// A set of regular columns ({ L, H, T, P } counts) and its landscape and portrait slots.
function info(c) {
  return {
    c, t: c.T, width: 3 * (c.L + c.H + c.T) + 2 * c.P,
    sL: 3 * c.L + c.H, sP: c.H + c.T + 2 * c.P,
  };
}

// Every set of regular columns exactly w wide; fewer T and H first (ties go to the earlier one).
function sets(w) {
  const out = [];
  for (let a = 0; 3 * a <= w; a++) {
    if ((w - 3 * a) % 2) continue;
    const P = (w - 3 * a) / 2;
    for (let T = 0; T <= a; T++) for (let H = 0; H <= a - T; H++) out.push(info({ L: a - T - H, H, T, P }));
  }
  return out;
}

// The column that may end the last screen short: its top slots filled, the rest empty.
const PARTIAL = [
  { type: 'L', k: 1, l: 1, p: 0 }, { type: 'L', k: 2, l: 2, p: 0 },
  { type: 'P', k: 1, l: 0, p: 1 }, { type: 'H', k: 1, l: 0, p: 1 },
];
const filledArea = (type, k) => COLUMNS[type].slots.slice(0, k).reduce((s, x) => s + area(x), 0);

// Spread the column kinds over the screen (H L H, P L P P), so neither shape bunches up.
const RANK = { H: 0, L: 1, T: 2, P: 3 };
export function spread(c) {
  const items = [];
  for (const type of KINDS) for (let k = 0; k < c[type]; k++) items.push({ type, pos: (k + 0.5) / c[type] });
  items.sort((a, b) => a.pos - b.pos || RANK[a.type] - RANK[b.type]);
  return items.map((x) => x.type);
}

// Costs in the order of the rules: photos in a slot of the other shape, T columns, screens.
const less = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };
const same = (a, b) => a.every((x, i) => x === b[i]);
const plus = (a, b) => a.map((x, i) => x + b[i]);

// Fill a full screen: each shape into its own slots first, the rest into the other shape's.
function allocate(o, l, p) {
  const uL = Math.min(o.sL, l), uP = Math.min(o.sP, p);
  const xLP = Math.min(o.sP - uP, l - uL), xPL = Math.min(o.sL - uL, p - uP);
  return { uL, uP, xLP, xPL, l: uL + xLP, p: uP + xPL, mis: xLP + xPL };
}

// ---------- the planner ----------
// photos: [{ w, h }] in order. Returns { screens, mismatches, opener }; each screen is
// { tiles: [{ i, c, r, cs, rs, slot }], last, cols }, i the photo's index, slot the shape of its tile.
export function planTess(photos, n) {
  const isP = photos.map(isPortrait);
  const nL = isP.filter((x) => !x).length, nP = photos.length - nL;
  if (!photos.length) return { screens: [], mismatches: 0, opener: false };

  // Screens that fill all n x 6 modules.
  const full = sets(n).map((o) => ({ ...o, cols: spread(o.c) }));
  // The last screen: full columns, then at most one short column, at most n wide. One per (l, p): fewest T,
  // then the fewest empty modules.
  const lastOf = new Map();
  const keep = (map, key, o) => { const b = map.get(key); if (!b || less(o.rank, b.rank)) map.set(key, o); };
  for (let w = 0; w <= n; w++) {
    for (const m of sets(w)) {
      const base = 6 * m.width;
      keep(lastOf, `${m.sL},${m.sP}`, { ...m, rank: [m.t, 6 * n - base], cols: spread(m.c), partial: null });
      for (const x of PARTIAL) {
        if (w + COLUMNS[x.type].w > n) continue;
        keep(lastOf, `${m.sL + x.l},${m.sP + x.p}`, { ...m, sL: m.sL + x.l, sP: m.sP + x.p, rank: [m.t, 6 * n - base - filledArea(x.type, x.k)], cols: spread(m.c), partial: x });
      }
    }
  }

  const memo = new Map();
  // The best cost from (l, p) photos left, every screen planned.
  function best(l, p) {
    if (!l && !p) return [0, 0, 0];
    const key = `${l},${p}`;
    if (memo.has(key)) return memo.get(key);
    let b = null;
    for (const m of moves(l, p)) if (!b || less(m.cost, b)) b = m.cost;
    memo.set(key, b);
    return b;
  }
  function moves(l, p) {
    const out = [];
    const last = lastOf.get(`${l},${p}`);
    if (last) out.push({ kind: 'last', o: last, a: { uL: l, uP: p, xLP: 0, xPL: 0, l, p, mis: 0 }, cost: [0, last.t, 1] });
    for (const o of full) {
      if (l + p < o.sL + o.sP) continue;
      const a = allocate(o, l, p);
      out.push({ kind: 'full', o, a, cost: plus([a.mis, o.t, 1], best(l - a.l, p - a.p)) });
    }
    return out;
  }

  // The large opener: the first photo in a BL or BP column at the screen's start.
  const big = isP[0] ? 'BP' : 'BL';
  function openerMoves(l, p) {
    const out = [];
    const bw = COLUMNS[big].w, bL = big === 'BL' ? 3 : 0, bP = big === 'BP' ? 1 : 0;
    if (n - bw >= 0) {
      for (const m of sets(n - bw)) {   // a full screen
        const o = { ...m, sL: m.sL + bL, sP: m.sP + bP, cols: spread(m.c), big };
        if (l + p < o.sL + o.sP) continue;
        const a = allocate(o, l, p);
        out.push({ kind: 'full', o, a, cost: plus([a.mis, o.t, 1], best(l - a.l, p - a.p)) });
      }
      // The whole set on this one screen, the large column full or (BL) short.
      const shorts = [{ k: COLUMNS[big].slots.length, l: bL, p: bP }];
      if (big === 'BL') shorts.push({ k: 1, l: 1, p: 0 }, { k: 2, l: 2, p: 0 });
      for (const s of shorts) {
        for (let w = 0; w <= n - bw; w++) {
          for (const m of sets(w)) {
            const xs = s.k === COLUMNS[big].slots.length ? [null, ...PARTIAL] : [null];
            for (const x of xs) {
              if (x && w + COLUMNS[x.type].w > n - bw) continue;
              if (m.sL + s.l + (x ? x.l : 0) !== l || m.sP + s.p + (x ? x.p : 0) !== p) continue;
              const o = { ...m, sL: l, sP: p, cols: spread(m.c), partial: x, big, bigK: s.k };
              out.push({ kind: 'last', o, a: { uL: l, uP: p, xLP: 0, xPL: 0, l, p, mis: 0 }, cost: [0, m.t, 1] });
            }
          }
        }
      }
    }
    return out;
  }

  // Of the moves that keep the plan at its best cost, the one whose portrait share is nearest that of the
  // photos it would take next (the remaining photos in order).
  const L = isP.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  const P = isP.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  let iL = 0, iP = 0;
  const nextShare = (k) => {
    let a = iL, b = iP, por = 0;
    for (let j = 0; j < k && (a < L.length || b < P.length); j++) {
      if (b < P.length && (a >= L.length || P[b] < L[a])) { b++; por++; } else a++;
    }
    return por / Math.max(1, a - iL + b - iP);
  };
  const pick = (list) => {
    let b = null;
    for (const m of list) if (!b || less(m.cost, b.cost)) b = m;
    const top = list.filter((m) => same(m.cost, b.cost));
    let choice = top[0], d = Infinity;
    for (const m of top) {
      const k = m.a.l + m.a.p, e = Math.abs(m.o.sP / (m.o.sL + m.o.sP) - nextShare(k));
      if (e < d - 1e-9) { d = e; choice = m; }
    }
    return choice;
  };

  const plain = moves(nL, nP), opened = openerMoves(nL, nP);
  const bestPlain = pick(plain), bestOpen = opened.length ? pick(opened) : null;
  const opener = !!bestOpen && bestOpen.cost[0] <= bestPlain.cost[0];

  const screens = [];
  let mismatches = 0;
  let l = nL, p = nP;
  for (let s = 0; l + p > 0; s++) {
    const m = s === 0 ? (opener ? bestOpen : bestPlain) : pick(moves(l, p));
    screens.push(layout(m, s));
    mismatches += m.a.mis;
    l -= m.a.l; p -= m.a.p;
  }
  return { screens, mismatches, opener };

  // The screen's columns in order, its slots in reading order (column by column, top to bottom), and the
  // photos in them: each shape fills its own slots first, then the other shape's.
  function layout(m, s) {
    const o = m.o;
    let cols = o.cols.map((type) => ({ type, k: COLUMNS[type].slots.length }));
    if (s % 2 === 1) cols.reverse();   // screens after the first alternate
    if (s === 0 && !o.big) {           // the first photo at the top left
      const top = (type) => COLUMNS[type].slots[0][0];
      const j = cols.findIndex((c) => top(c.type) === (isP[0] ? 'P' : 'L'));
      if (j > 0) cols = [cols[j], ...cols.slice(0, j), ...cols.slice(j + 1)];
    }
    if (o.big) cols.unshift({ type: o.big, k: o.bigK ?? COLUMNS[o.big].slots.length });
    if (o.partial) cols.push({ type: o.partial.type, k: o.partial.k });
    const slots = [];
    let c0 = 0;
    for (const col of cols) {
      COLUMNS[col.type].slots.slice(0, col.k).forEach(([shape, dx, r, cs, rs]) => slots.push({ shape, c: c0 + dx, r, cs, rs }));
      c0 += COLUMNS[col.type].w;
    }
    let { uL, uP } = m.a;
    const tiles = slots.map((t) => {
      let i;
      if (t.shape === 'L') i = uL-- > 0 ? L[iL++] : P[iP++];
      else i = uP-- > 0 ? P[iP++] : L[iL++];
      return { i, c: t.c, r: t.r, cs: t.cs, rs: t.rs, slot: t.shape };
    });
    return { tiles, last: m.kind === 'last', cols: cols.map((c) => c.type) };
  }
}

// ---------- phone ----------
// One column: a landscape full width at 3:2; portraits two side by side at 2:3, each with the next portrait
// (landscapes in between come after the pair); a portrait with no partner stays half width.
export function planPhone(photos) {
  const rest = photos.map((_, i) => i), out = [];
  let row = 0;
  while (rest.length) {
    const i = rest.shift();
    if (!isPortrait(photos[i])) { out.push({ i, row, col: 1, span: 2, slot: 'L' }); row++; continue; }
    out.push({ i, row, col: 1, span: 1, slot: 'P' });
    const j = rest.findIndex((k) => isPortrait(photos[k]));
    if (j >= 0) out.push({ i: rest.splice(j, 1)[0], row, col: 2, span: 1, slot: 'P' });
    row++;
  }
  return out;
}

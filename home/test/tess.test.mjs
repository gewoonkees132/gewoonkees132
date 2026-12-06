import test from 'node:test';
import assert from 'node:assert/strict';
import { planTess, planPhone, cropPosition, gridWidth, usePhone, tileSize, isPortrait, spread, COLUMNS } from '../tess.js';
import { readData } from './helpers.mjs';

const { photos } = await readData();
const COLLS = ['Birds', 'Events', 'Products', 'Portraits', 'Lifestyle'];
const land = (k) => Array.from({ length: k }, () => ({ w: 1500, h: 1000 }));
const port = (k) => Array.from({ length: k }, () => ({ w: 1000, h: 1500 }));
const SETS = {
  All: photos,
  ...Object.fromEntries(COLLS.map((c) => [c, photos.filter((p) => p.category === c)])),
  'all landscapes': land(31),
  'all portraits': port(29),
  'one landscape': land(1),
  'one portrait': port(1),
  'Portraits and 5 more portraits': [...photos.filter((p) => p.category === 'Portraits'), ...port(5)],
};
const NS = [7, 9, 11, 15];

// ---------- an independent check of what the rules allow ----------
// The (landscapes, portraits) slots of every set of columns exactly w wide (L 3+0, P 0+2, H 1+1, T 0+1).
function shapes(w) {
  const out = new Set();
  const go = (left, l, p) => {
    if (left === 0) out.add(`${l},${p}`);
    if (left >= 3) { go(left - 3, l + 3, p); go(left - 3, l + 1, p + 1); go(left - 3, l, p + 1); }
    if (left >= 2) go(left - 2, l, p + 2);
  };
  go(w, 0, 0);
  return [...out].map((s) => s.split(',').map(Number));
}
// Can (l, p) be placed with every photo in a slot of its own shape and empty modules on the last screen only?
// first: null, or the large column the first screen must start with ('BL' or 'BP').
function feasible(l, p, n, first = null) {
  const memo = new Map();
  const screens = (big) => {
    if (!big) return shapes(n);
    const w = n - COLUMNS[big].w;
    return w < 0 ? [] : shapes(w).map(([a, b]) => (big === 'BL' ? [a + 3, b] : [a, b + 1]));
  };
  const go = (l, p, big) => {
    const key = `${l},${p},${big}`;
    if (memo.has(key)) return memo.get(key);
    let ok = false;
    for (const [a, b] of screens(big)) {
      // the last screen: any of its slots filled (the large one, if any, holds the first photo)
      if (l <= a && p <= b && l + p > 0) { ok = true; break; }
      if (a <= l && b <= p && a + b > 0 && go(l - a, p - b, null)) { ok = true; break; }
    }
    memo.set(key, ok);
    return ok;
  };
  return l + p === 0 || go(l, p, first);
}

function check(list, n, name) {
  const r = planTess(list, n), at = `${name}, n = ${n}`;
  const placed = r.screens.flatMap((s) => s.tiles.map((t) => t.i)).sort((a, b) => a - b);
  assert.deepEqual(placed, list.map((_, i) => i), `${at}: every photo once`);
  let mismatches = 0;
  r.screens.forEach((s, k) => {
    const grid = Array.from({ length: 6 }, () => Array(n).fill(0));
    for (const t of s.tiles) {
      assert.ok(t.c >= 0 && t.r >= 0 && t.c + t.cs <= n && t.r + t.rs <= 6, `${at}: screen ${k} tile inside`);
      for (let y = t.r; y < t.r + t.rs; y++) for (let x = t.c; x < t.c + t.cs; x++) grid[y][x]++;
      assert.equal(t.slot === 'P', t.rs > t.cs, `${at}: slot shape`);
      if ((t.slot === 'P') !== isPortrait(list[t.i])) mismatches++;
    }
    assert.ok(grid.flat().every((v) => v <= 1), `${at}: screen ${k} no overlap`);
    if (k < r.screens.length - 1) assert.ok(grid.flat().every((v) => v === 1), `${at}: screen ${k} full`);
  });
  assert.equal(mismatches, r.mismatches, `${at}: mismatch count`);
  const nL = list.filter((p) => !isPortrait(p)).length, nP = list.length - nL;
  if (feasible(nL, nP, n)) assert.equal(r.mismatches, 0, `${at}: shapes kept`);
  const big = list.length && isPortrait(list[0]) ? 'BP' : 'BL';
  if (list.length && feasible(nL, nP, n, big)) assert.ok(r.opener, `${at}: opens large`);
  if (r.opener) {
    const t = r.screens[0].tiles[0];
    assert.deepEqual([t.i, t.c, t.r, t.cs, t.rs], big === 'BL' ? [0, 0, 0, 6, 4] : [0, 0, 0, 4, 6], `${at}: the first photo opens`);
  } else if (list.length) {
    assert.equal(r.screens[0].tiles[0].i, 0, `${at}: the first photo at the top left`);
  }
  return r;
}

test('the planner: every photo once, full screens but the last, no overlap, shapes kept, the large opener', () => {
  for (const n of NS) for (const [name, list] of Object.entries(SETS)) check(list, n, name);
});

test('the planner on L2 at 9, 11 and 15: no tile of the wrong shape, no T column, the large opener', () => {
  for (const n of [9, 11, 15]) for (const name of ['All', ...COLLS]) {
    const r = check(SETS[name], n, name);
    assert.equal(r.mismatches, 0, `${name} ${n}`);
    assert.ok(r.opener, `${name} ${n}`);
    assert.ok(!r.screens.some((s) => s.cols.includes('T')), `${name} ${n}: T`);
  }
});

test('the planner with a lead: it takes the large tile', () => {
  for (const lead of [0, 40, 70, 93]) {
    const list = [photos[lead], ...photos.filter((_, i) => i !== lead)];
    const r = check(list, 11, `lead ${lead}`);
    assert.ok(r.opener);
  }
});

test('the planner: all portraits need T columns only where n is odd; all landscapes break shapes only where they must', () => {
  const t = (n) => planTess(port(29), n).screens.flatMap((s) => s.cols).filter((c) => c === 'T').length;
  assert.equal(t(12), 0);
  assert.ok(t(11) > 0);
  assert.equal(planTess(land(31), 9).mismatches, 0);
  assert.ok(planTess(land(31), 7).mismatches > 0);   // every 7-wide screen has portrait slots
});

test('the planner: columns spread out, and screens after the first are mirrored in turn', () => {
  assert.deepEqual(spread({ L: 1, H: 0, T: 0, P: 3 }), ['P', 'L', 'P', 'P']);
  assert.deepEqual(spread({ L: 1, H: 2, T: 0, P: 0 }), ['H', 'L', 'H']);
  let seen = 0;
  for (const n of [9, 11, 15]) {
    const r = planTess(photos, n);
    r.screens.slice(1, -1).forEach((s, j) => {
      const k = j + 1, c = { L: 0, H: 0, T: 0, P: 0 };
      for (const t of s.cols) c[t]++;
      const want = spread(c);
      assert.deepEqual(s.cols, k % 2 ? want.reverse() : want, `n ${n} screen ${k}`);
      seen++;
    });
  }
  assert.ok(seen > 10);
});

test('the grid width follows the stage, and narrow or short stages use the phone layout', () => {
  assert.equal(gridWidth(1354, 768), 11);   // 1440 x 900 with today's frame
  assert.equal(gridWidth(1192, 768), 9);
  assert.equal(gridWidth(3354, 1308), 15);  // 3440 x 1440
  assert.equal(usePhone({ W: 1354, H: 768 }), false);
  assert.equal(usePhone({ W: 682, H: 892 }), true);      // 768 x 1024 upright: n = 5
  assert.equal(usePhone({ W: 758, H: 716 }), false);     // n = 6
  assert.equal(usePhone({ W: 1354, H: 470 }), true);     // under 480 px high
  assert.equal(usePhone({ W: 1354, H: 768, narrow: true }), true);
});

test('tile sizes: modules plus the gaps they span', () => {
  const g = { n: 9, W: 1000, H: 610, gap: 10 };
  const one = tileSize(g, { cs: 1, rs: 1 }), big = tileSize(g, { cs: 6, rs: 4 });
  assert.equal(one.w, (1000 - 80) / 9); assert.equal(one.h, (610 - 10 - 50) / 6);
  assert.equal(big.w, 6 * one.w + 50); assert.equal(big.h, 4 * one.h + 30);
});

test('the crop puts the focal point at the tile centre where it can, and stays within 0 to 1', () => {
  // Where the focal point lands, as a share of the tile, for object-position pos.
  const lands = (r, t, f, pos) => (r > t ? (f[0] * r - pos[0] * (r - t)) / t : (f[1] / r - pos[1] * (1 / r - 1 / t)) * t);
  for (const r of [0.5, 2 / 3, 1, 1.5, 16 / 9, 3]) for (const t of [2 / 3, 1, 1.5, 2]) for (const fx of [0, 0.2, 0.5, 0.57, 0.9]) {
    const f = [fx, 1 - fx], pos = cropPosition(r, t, f);
    assert.ok(pos.every((v) => v >= 0 && v <= 1), `${r} ${t} ${f}`);
    if (Math.abs(r - t) < 1e-9) { assert.deepEqual(pos, [0.5, 0.5]); continue; }
    const free = r > t ? pos[0] > 0 && pos[0] < 1 : pos[1] > 0 && pos[1] < 1;
    if (free) assert.ok(Math.abs(lands(r, t, f, pos) - 0.5) < 1e-9, `${r} ${t} ${f}: centred`);
    if (r > t) assert.equal(pos[1], 0.5); else assert.equal(pos[0], 0.5);
  }
  assert.deepEqual(cropPosition(1.5, 1.5, [0.2, 0.8]), [0.5, 0.5]);
  assert.deepEqual(cropPosition(16 / 9, 2 / 3, [0, 0.5]), [0, 0.5]);     // clamped at the edge
  assert.deepEqual(cropPosition(2 / 3, 2, [0.5, 1]), [0.5, 1]);
});

test('the phone plan: landscapes full width, portraits in pairs, every photo once', () => {
  for (const list of [photos, ...COLLS.map((c) => photos.filter((p) => p.category === c)), port(3), land(2), []]) {
    const plan = planPhone(list);
    assert.deepEqual(plan.map((t) => t.i).sort((a, b) => a - b), list.map((_, i) => i));
    const rows = new Map();
    for (const t of plan) {
      const portrait = isPortrait(list[t.i]);
      assert.equal(t.span, portrait ? 1 : 2);
      assert.equal(t.slot, portrait ? 'P' : 'L');
      rows.set(t.row, [...(rows.get(t.row) || []), t]);
    }
    for (const [, r] of rows) {
      if (r[0].span === 2) assert.equal(r.length, 1);
      else assert.deepEqual(r.map((t) => t.col), r.length === 2 ? [1, 2] : [1]);
    }
    const lone = [...rows.values()].filter((r) => r.length === 1 && r[0].span === 1);
    assert.ok(lone.length <= 1, 'at most one portrait alone');
  }
  // A landscape between two portraits comes after the pair.
  const mix = [port(1)[0], land(1)[0], port(1)[0]];
  assert.deepEqual(planPhone(mix).map((t) => [t.i, t.row, t.col]), [[0, 0, 1], [2, 0, 2], [1, 1, 1]]);
});

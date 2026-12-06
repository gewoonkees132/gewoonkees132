// Unit tests for the loader's pure logic: springs, the bird's body geometry, row and stack layout.
// The motion itself is checked by fake-clock frames (see loader/demo.html). Run: node --test loader/test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spring, spring2, S0, hermite, seeded, bodyPath, headFeatures } from '../bird.js';
import { ROW, STACK, rowTargets, stackFit, stackTargets, coverBox, EASE, quoteWord, quoteDone, loaderText } from '../loader.js';

const run = (fn, s, target, steps = 400, dt = .016) => { const xs = []; for (let i = 0; i < steps; i++) xs.push(fn(s, target, dt)); return xs; };

test('critically damped spring settles on its target without overshoot', () => {
  const s = S0(0), xs = run((s, t, dt) => spring(s, t, 7.5, dt), s, 100);
  assert.ok(Math.max(...xs) <= 100 + 1e-9, 'no overshoot');
  assert.ok(Math.abs(xs.at(-1) - 100) < .01, 'settles');
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] >= xs[i - 1] - 1e-9, 'monotonic');
});

test('critically damped spring is stable at large steps', () => {
  const s = S0(0), xs = run((s, t, dt) => spring(s, t, 14, dt), s, 1, 50, .2);
  assert.ok(xs.every(Number.isFinite));
  assert.ok(Math.abs(xs.at(-1) - 1) < .01);
});

test('the head-roll spring (omega 7.5, zeta .55) overshoots a little, then settles', () => {
  const s = S0(0), xs = run((s, t, dt) => spring2(s, t, 7.5, .55, dt), s, 20);
  const peak = Math.max(...xs);
  assert.ok(peak > 20 && peak < 20 * 1.25, `peak ${peak}`);
  assert.ok(Math.abs(xs.at(-1) - 20) < .05);
});

test('hermite meets its end points and tangents', () => {
  const p0 = [0, 0], p1 = [10, -5], m0 = [3, -8], m1 = [2, 4];
  assert.deepEqual(hermite(p0, m0, p1, m1, 0).p, p0);
  assert.deepEqual(hermite(p0, m0, p1, m1, 1).p, p1);
  assert.deepEqual(hermite(p0, m0, p1, m1, 0).d, m0);
  assert.deepEqual(hermite(p0, m0, p1, m1, 1).d, m1);
});

test('the seeded random numbers repeat (the fake clock depends on it)', () => {
  const a = seeded(7), b = seeded(7);
  for (let i = 0; i < 20; i++) { const x = a(); assert.equal(x, b()); assert.ok(x > 0 && x < 1); }
});

test('the body outline is one closed path for every head position the rig uses', () => {
  for (const hx of [-3, 0, .6, 2.2, 4]) for (const hy of [-4.1, -3.2, -.9, 0, 1.5]) {
    const d = bodyPath(hx, hy);
    assert.match(d, /^M[-\d.]+,[-\d.]+L/);
    assert.ok(d.endsWith('Z'));
    assert.ok(!/NaN|Infinity/.test(d), `${hx},${hy}: ${d}`);
    assert.equal((d.match(/A/g) || []).length, 1, 'one arc round the head');
  }
});

test('the head turns like a ball: profile, facing you, looking back', () => {
  const vis = f => f.eyes.filter(e => e.z > .02).length;
  const profile = headFeatures(0), you = headFeatures(90), back = headFeatures(-180);
  assert.equal(vis(profile), 1, 'one eye in profile');
  assert.equal(profile.back, false);
  assert.equal(vis(you), 2, 'two eyes facing you');
  assert.ok(you.w > .99, 'the beak points down on the face');
  assert.ok(Math.abs(you.eyes[0].x + you.eyes[1].x) < 1e-9, 'eyes symmetric facing you');
  assert.equal(back.back, false, 'at -180 the beak is in profile again, the other way');
  assert.equal(headFeatures(-90).back, true, 'through the back of the head');
  const lead = headFeatures(0, [.5, -.3]);
  assert.ok(Math.abs(lead.eyes[0].x - profile.eyes[0].x - .5) < 1e-9, 'eyes lead');
});

test('row: four equal blocks before the first opens, then one open and three narrow', () => {
  const sum = T => T.reduce((a, t) => a + t.w, 0) + 3 * ROW.GAP;
  const even = rowTargets(-1);
  assert.ok(even.every(t => t.w === ROW.EVEN && t.h === ROW.H));
  assert.ok(Math.abs(sum(even) - ROW.W) < 1e-9);
  for (let k = 0; k < 4; k++) {
    const T = rowTargets(k);
    assert.ok(Math.abs(sum(T) - ROW.W) < 1e-9, 'always 490 wide');
    assert.equal(T[k].w, 214); assert.equal(T[k].h, 180);
    assert.ok(T.every((t, i) => i === k || (Math.abs(t.w - 82) < 1e-9 && t.h === 140)));
  }
});

test('stack: reference sizes on a tall phone, shrunk to fit a short one', () => {
  const tall = stackFit(600);
  assert.equal(tall.hOpen, 178); assert.equal(tall.hNar, 58);
  const short = stackFit(420), need = STACK.LEDGE + 4 * (STACK.LAB + STACK.GAP) + short.hOpen + 3 * short.hNar;
  assert.ok(short.hOpen < 178 && Math.abs(need - 420) < 1e-9, 'fills the space exactly');
  assert.ok(stackFit(100).hOpen >= 178 * .55 - 1e-9, 'never below 55 %');
  const T = stackTargets(2, 2, tall);
  assert.deepEqual(T.map(t => t.h), [58, 58, 178, 58]);
  assert.deepEqual(T.map(t => t.ledge), [0, 0, 56, 0]);
  assert.ok(stackTargets(-1, null, tall).every(t => t.h === tall.hEq && t.ledge === 0));
});

test('cover crop fills the block and keeps the focus point in view', () => {
  for (const ar of [.67, 1, 1.5, 1.6]) for (const [w, h] of [[82, 140], [214, 180], [320, 58]]) for (const f of [[.5, .5], [.47, .62], [.1, .9], [1, 0]]) {
    const r = coverBox(ar, f, 10, -h, w, h, 1.06);
    assert.ok(r.x <= 10 + 1e-9 && r.x + r.w >= 10 + w - 1e-9, 'covers across');
    assert.ok(r.y <= -h + 1e-9 && r.y + r.h >= -1e-9, 'covers down');
    assert.ok(Math.abs(r.w / r.h - ar) < 1e-9, 'keeps the aspect');
    const fx = r.x + f[0] * r.w, fy = r.y + f[1] * r.h;
    assert.ok(fx >= 10 - 1e-9 && fx <= 10 + w + 1e-9 && fy >= -h - 1e-9 && fy <= 1e-9, 'focus in view');
  }
});

test("the homepage's ease runs 0 to 1 and never backward", () => {
  assert.equal(EASE(0), 0); assert.equal(EASE(1), 1);
  let last = 0;
  for (let x = .01; x <= 1; x += .01) { const y = EASE(x); assert.ok(y >= last - 1e-9); last = y; }
  assert.ok(EASE(.5) > .8, 'fast start, long settle');
});

test('the quote comes in word by word: each word 45 ms after the one before, from blur to sharp', () => {
  const w0 = quoteWord(0, 0), mid = quoteWord(420, 0), end = quoteWord(2000, 3);
  assert.deepEqual([w0.o, w0.blur, w0.y], [0, 5, 5], 'hidden, blurred and low at the start');
  assert.ok(mid.o > 0 && mid.o < 1 && mid.blur > 0 && mid.blur < 5, 'halfway in');
  assert.ok(end.o === 1 && end.blur === 0 && end.y === 0, 'in and sharp');
  assert.ok(quoteWord(400, 1).o < quoteWord(400, 0).o, 'later words lag');
  assert.equal(quoteWord(400 + 45, 1).o, quoteWord(400, 0).o, '45 ms apart');
});

test('reduced motion: the quote only fades, and is done after 0.3 s', () => {
  const w = quoteWord(150, 7, true);
  assert.deepEqual([w.o, w.blur, w.y], [.5, 0, 0]);
  assert.equal(quoteDone(299, 20, true), false); assert.equal(quoteDone(300, 20, true), true);
});

test('quoteDone waits for the last word (and the teal rule)', () => {
  const n = 20, last = 120 + (n - 1) * 45 + 700;
  assert.equal(quoteDone(last - 1, n), false); assert.equal(quoteDone(last, n), true);
  assert.equal(quoteDone(799, 1), false, 'the rule takes 0.8 s');
});

test('the question: "What brings you here?" by default, the given one when set', () => {
  assert.equal(loaderText({}).question, 'What brings you here?');
  assert.equal(loaderText({ question: 'What do you want to see next?' }).question, 'What do you want to see next?');
  for (const q of [undefined, null, '', '   ', 42]) assert.equal(loaderText({ question: q }).question, 'What brings you here?', String(q));
  assert.equal(loaderText({}).kicker, 'Kees Leemeijer');
  assert.equal(loaderText({}).skip, 'Skip, show me everything');
});

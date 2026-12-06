import test from 'node:test';
import assert from 'node:assert/strict';
import { MIST, canvasSize, frameDue, easePointer, covered, steers, uniforms, FRAGMENT, startMist } from '../mist.js';

test("Kees's settings", () => {
  assert.deepEqual(MIST.wind, [0.04, 3.2, 1, 0]);
  assert.equal(MIST.timeScale, 0.5); assert.equal(MIST.fade, 1); assert.equal(MIST.intensity, 1.5); assert.equal(MIST.mouse, 2);
  assert.equal(MIST.scale, 0.33); assert.equal(MIST.fps, 15); assert.equal(MIST.fpsEasing, 30);
  assert.deepEqual(MIST.gradient, ['#fbfbfb', '#d3d3d3']); assert.deepEqual(MIST.clear, ['#8c8c8c', 0.22]);
});
test('canvasSize: a third of the CSS pixels, rounded, never under 2', () => {
  assert.deepEqual(canvasSize(1440, 900), { width: 475, height: 297 });
  assert.deepEqual(canvasSize(390, 844), { width: 129, height: 279 });
  assert.deepEqual(canvasSize(3, 3), { width: 2, height: 2 });
});
test('frameDue: 15 a second at rest, 30 while the pointer eases, at any display rate', () => {
  const count = (hz, easing) => { let last = -1e9, n = 0; for (let t = 0; t < 1000; t += 1000 / hz) if (frameDue(t, last, easing)) { last = t; n++; } return n; };
  for (const hz of [60, 120, 144]) {
    assert.ok(Math.abs(count(hz, false) - 15) <= 1, `${hz} Hz at rest`);
    assert.ok(Math.abs(count(hz, true) - 30) <= 1, `${hz} Hz easing`);
  }
});
test('easePointer: slow, never past the target, in faster than out', () => {
  const p = { x: 0, y: 0, a: 0, tx: 1, ty: 1, ta: 1 };
  for (let i = 0; i < 60; i++) { easePointer(p, 1 / 60); assert.ok(p.x <= 1 && p.a <= 1); }
  assert.ok(p.a > 0.9 && p.x > 0.85 && p.x < 0.9);   // one second in
  for (let i = 0; i < 120; i++) easePointer(p, 1 / 60);
  p.ta = 0; for (let i = 0; i < 60; i++) easePointer(p, 1 / 60);
  assert.ok(p.a > 0.4 && p.a < 0.42);                  // one second out: exp(-0.9)
  for (let i = 0; i < 900; i++) easePointer(p, 1 / 60);
  assert.equal(easePointer(p, 1 / 60), false);
});
test('covered: the loader until it moves, and an open lightbox', () => {
  const doc = (hits) => ({ querySelector: (s) => (hits.includes(s) ? {} : null) });
  assert.equal(covered(doc([])), false);
  assert.equal(covered(doc(['body > .kl-loader:not(.kl-moving)'])), true);
  assert.equal(covered(doc(['.lightbox.on'])), true);
});
test('covered: a first visit before the loader is on the page (index.html hides the page under html.kl-first)', () => {
  const doc = (hits) => ({ querySelector: (s) => (hits.includes(s) ? {} : null) });
  assert.equal(covered(doc(['html.kl-first'])), true);
});
test('steers: mouse and pen, never touch', () => {
  assert.equal(steers('mouse'), true); assert.equal(steers('pen'), true); assert.equal(steers('touch'), false);
});
test("uniforms: Kees's settings reach the shader", () => {
  const u = uniforms({ width: 475, height: 297, seconds: 10, ptr: { x: 0.5, y: 0.4, a: 0.5 } });
  assert.deepEqual(u.u_res, [475, 297]); assert.deepEqual(u.u_t, [45]);   // 40 + 10 x 0.5
  assert.deepEqual(u.u_pa, [1]); assert.deepEqual(u.u_ptr, [0.5, 0.4]);
  assert.deepEqual(u.u_int, [1.5]); assert.deepEqual(u.u_fade, [1]); assert.deepEqual(u.u_mist, [0.04, 3.2, 1, 0]);
  assert.deepEqual(u.u_w, [0.95, 0, 0.22]); assert.deepEqual(u.u_vig, [0.03]);
  assert.deepEqual(u.u_bg2.map((c) => Math.round(c * 255)), [211, 211, 211]);
});
test('every uniform is declared in the shader', () => {
  const u = uniforms({ width: 2, height: 2, seconds: 0, ptr: { x: 0, y: 0, a: 0 } });
  for (const name of Object.keys(u)) assert.match(FRAGMENT, new RegExp(`uniform [^;]*\\b${name}\\b`), name);
});
test('startMist: software-rendered WebGL is refused, so a blocklisted GPU gets the still gradient', () => {
  let asked = null;
  const canvas = { getContext: (type, opts) => { asked = { type, opts }; return null; } };
  const handle = startMist({ canvas, win: {} });
  assert.equal(asked.type, 'webgl');
  assert.equal(asked.opts.failIfMajorPerformanceCaveat, true);
  assert.equal(handle.frames(), 0);
});

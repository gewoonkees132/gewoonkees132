import test from 'node:test';
import assert from 'node:assert/strict';
import { N, M, THREAD, NP, scenes, sceneState, rescaleState, onLine, perchOf } from '../about-scenes.js';

const SIZES = [[633, 718], [1200, 900], [300, 240], [366, 236]];
const PTR = (W, H) => ({ x: W * .3, y: H * .6, rx: W * .3, ry: H * .6, h: 1, inside: true, last: 0 });

test('every scene: 25 lines of 72 finite points inside the drawing, at rest and with the pointer', () => {
  for (const [W, H] of SIZES) for (let k = 0; k <= 9; k++) for (const P of [NP, PTR(W, H)]) {
    const L = scenes[k].lines(W, H, P, sceneState(k, W, H));
    assert.equal(L.length, N, `scene ${k}`);
    for (const ln of L) {
      assert.equal(ln.pts.length, 2 * M);
      for (let j = 0; j < M; j++) {
        const x = ln.pts[2 * j], y = ln.pts[2 * j + 1];
        assert.ok(Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= W && y >= 0 && y <= H, `scene ${k} at ${W} x ${H}: ${x}, ${y}`);
      }
    }
  }
});

test('the approved shapes: one answer, one brief, and the ending on the point beside the question', () => {
  const [W, H] = [633, 718], end = (ln) => [ln.pts[2 * M - 2], ln.pts[2 * M - 1]], start = (ln) => [ln.pts[0], ln.pts[1]];
  for (const ln of scenes[1].lines(W, H, NP, sceneState(1, W, H))) assert.deepEqual(end(ln).map(Math.round), [Math.round(W * .92), H / 2]);
  for (const ln of scenes[2].lines(W, H, NP, sceneState(2, W, H))) assert.deepEqual(start(ln).map(Math.round), [Math.round(W * .12), H / 2]);
  const F = sceneState(9, W, H); F.qy = 300;
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.deepEqual(end(ln).map(Math.round), [W - 58, 300]);
  F.mid = true;
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.equal(Math.round(end(ln)[1]), H / 2);
  F.mid = false; F.qy = 2;   // kept between 14% and 86% of the height
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.equal(Math.round(end(ln)[1]), Math.round(H * .14));
});

test('every perch is inside the drawing; chapter 1 stands on the thread 92% along, a pixel above it', () => {
  for (const [W, H] of SIZES) for (let k = 1; k <= 9; k++) {
    const F = sceneState(k, W, H), B = scenes[k].lines(W, H, NP, F), [x, y] = perchOf({ W, H, F, B }, k);
    assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `perch ${k} at ${W} x ${H}`);
  }
  const F = sceneState(1, 633, 718), B = scenes[1].lines(633, 718, NP, F), [x, y] = onLine(B, THREAD, .92);
  assert.deepEqual(perchOf({ W: 633, H: 718, F, B }, 1), [x, y - 1]);
});

test('a resize scales the state in px: the pushed point and the question follow', () => {
  const F = sceneState(6, 600, 400);
  assert.equal(F.pinch, 252);
  rescaleState(F, .5, 1);
  assert.equal(F.pinch, 126); assert.equal(F.pinchT, 126);
  const Q = { qy: 300, qyT: 280, fill: .5 };
  rescaleState(Q, 1, 2);
  assert.deepEqual(Q, { qy: 600, qyT: 560, fill: .5 });
});

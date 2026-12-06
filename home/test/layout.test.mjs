import test from 'node:test';
import assert from 'node:assert/strict';
import { PATTERNS, screens, nearest } from '../layout.js';

test('screens chunks by eight and takes classes from PATTERNS', () => {
  for (let n = 1; n <= 17; n++) {
    const s = screens(Array.from({ length: n }, (_, i) => ({ i })));
    const want = [];
    for (let left = n; left > 0; left -= 8) want.push(Math.min(8, left));
    assert.deepEqual(s.map(c => c.length), want, String(n));
    for (const c of s) assert.deepEqual(c.map(x => x.cls), PATTERNS[c.length]);
    assert.deepEqual(s.flat().map(x => x.tile.i), Array.from({ length: n }, (_, i) => i));
  }
  assert.deepEqual(screens([]), []);
});
test('screens takes a view pattern for one screen of that many tiles, else PATTERNS', () => {
  const four = Array.from({ length: 4 }, (_, i) => ({ i }));
  const p = ['s24', 's22', 's24', 's22'];
  assert.deepEqual(screens(four, p).map(c => c.map(x => x.cls)), [p]);
  assert.deepEqual(screens(four.slice(0, 3), p).map(c => c.map(x => x.cls)), [PATTERNS[3]]);
});
test('nearest finds the neighbour on a 2 x 2 grid and -1 at the edges', () => {
  const r = [{ x:0, y:0, w:100, h:100 }, { x:110, y:0, w:100, h:100 }, { x:0, y:110, w:100, h:100 }, { x:110, y:110, w:100, h:100 }];
  assert.equal(nearest(r, 0, 'ArrowRight'), 1); assert.equal(nearest(r, 0, 'ArrowDown'), 2);
  assert.equal(nearest(r, 3, 'ArrowLeft'), 2); assert.equal(nearest(r, 3, 'ArrowUp'), 1);
  assert.equal(nearest(r, 0, 'ArrowLeft'), -1); assert.equal(nearest(r, 0, 'ArrowUp'), -1);
  assert.equal(nearest(r, 3, 'ArrowRight'), -1); assert.equal(nearest(r, 3, 'ArrowDown'), -1);
  assert.equal(nearest(r, 0, 'Enter'), -1);
});

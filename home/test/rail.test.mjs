import test from 'node:test';
import assert from 'node:assert/strict';
import { REST, OPEN, ZONE, OPEN_AFTER, CLOSE_AFTER, unrolled, labelAlpha, edge, onRail, wants, divider } from '../rail.js';

const box = { width: 1440, top: 72, bottom: 840 };

test('the pictures run to the menu button\'s left edge at rest and make room for the open rail', () => {
  assert.equal(REST, 62); assert.equal(OPEN, 240);
  assert.equal(edge(0), REST); assert.equal(edge(1), OPEN); assert.equal(edge(0.5), 151);
});

test('the trail\'s delays: open 120 ms after the pointer arrives, close 500 ms after it leaves', () => {
  assert.equal(OPEN_AFTER, 120); assert.equal(CLOSE_AFTER, 500);
});

test('items unroll top to bottom: none at rest, all when open, each one behind the one above', () => {
  for (const n of [1, 3, 7, 10, 30]) {
    for (let j = 0; j < n; j++) {
      assert.equal(unrolled(0, j, n), 0, `rest ${j}/${n}`);
      assert.equal(unrolled(1, j, n), 1, `open ${j}/${n}`);
    }
    for (const o of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      for (let j = 1; j < n; j++) assert.ok(unrolled(o, j, n) <= unrolled(o, j - 1, n), `order at ${o}, ${j}/${n}`);
    }
  }
  assert.ok(unrolled(0.5, 0, 7) > unrolled(0.5, 6, 7));
  assert.ok(unrolled(0.6, 29, 30) > 0, 'a long list still finishes within the opening');
});

test('a label fades in as it unrolls, and is whole before it has fully unrolled', () => {
  assert.equal(labelAlpha(0), 0); assert.equal(labelAlpha(0.1), 0);
  assert.equal(labelAlpha(1), 1); assert.equal(labelAlpha(0.75), 1);
  assert.ok(labelAlpha(0.4) > 0 && labelAlpha(0.4) < 1);
});

test('the rail\'s strip: the right 62 px at rest, 252 px open, between the bars only', () => {
  assert.equal(ZONE, 252);
  assert.ok(onRail(1440 - 62, 300, 0, box)); assert.ok(onRail(1439, 300, 0, box));
  assert.ok(!onRail(1440 - 63, 300, 0, box), 'the pictures are not the rail');
  assert.ok(onRail(1440 - 252, 300, 1, box)); assert.ok(!onRail(1440 - 253, 300, 1, box));
  assert.ok(onRail(1430, 60, 0, box)); assert.ok(!onRail(1430, 59, 0, box), 'the top bar');
  assert.ok(onRail(1430, 848, 0, box)); assert.ok(!onRail(1430, 849, 0, box), 'the history trail\'s bar');
});

test('open when kept, pointed at or focused; closed otherwise', () => {
  assert.equal(wants({ kept: false, hover: false, focus: false }), false);
  for (const s of [{ kept: true }, { hover: true }, { focus: true }]) assert.equal(wants({ kept: false, hover: false, focus: false, ...s }), true);
});

test('the glyph\'s divider moves left as the rail opens', () => {
  assert.equal(divider(0), 15.5); assert.equal(divider(1), 12.5);
});

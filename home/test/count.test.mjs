import test from 'node:test';
import assert from 'node:assert/strict';
import { countText, screenAt } from '../render.js';

test('count text: one screen counts the items, more screens name the screen (spec 9.6)', () => {
  assert.equal(countText(4, 1, 1), '4 items');
  assert.equal(countText(1, 1, 1), '1 item');
  assert.equal(countText(69, 1, 9), '69 items, screen 1 of 9');
  assert.equal(countText(69, 2, 9), '69 items, screen 2 of 9');
});

test('the screen in view follows the scroll and stays within the screens', () => {
  assert.equal(screenAt(0, 768, 9), 1);
  assert.equal(screenAt(768, 768, 9), 2);
  assert.equal(screenAt(760, 768, 9), 2);     // snapping: nearest screen
  assert.equal(screenAt(300, 768, 9), 1);
  assert.equal(screenAt(768 * 8, 768, 9), 9);
  assert.equal(screenAt(768 * 20, 768, 9), 9);
  assert.equal(screenAt(-40, 768, 9), 1);
  assert.equal(screenAt(500, 0, 3), 3);       // a zero-height stage never divides by zero
  assert.equal(screenAt(0, 768, 1), 1);
});

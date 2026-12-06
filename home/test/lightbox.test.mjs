import test from 'node:test';
import assert from 'node:assert/strict';
import { stepIndex, captionLine } from '../lightbox.js';

test('stepping wraps around both ends', () => {
  assert.equal(stepIndex(0, 1, 5), 1);
  assert.equal(stepIndex(4, 1, 5), 0);
  assert.equal(stepIndex(0, -1, 5), 4);
  assert.equal(stepIndex(2, -1, 5), 1);
  assert.equal(stepIndex(0, 1, 1), 0);
  assert.equal(stepIndex(0, -1, 1), 0);
});

test('the caption line is "{i} of {n}" 1-based, with ". {sub}" only when there is a sub', () => {
  assert.equal(captionLine(2, 12, 'Urban'), '3 of 12. Urban');
  assert.equal(captionLine(0, 1, ''), '1 of 1');
  assert.equal(captionLine(0, 1, undefined), '1 of 1');
});

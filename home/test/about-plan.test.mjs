import test from 'node:test';
import assert from 'node:assert/strict';
import { aboutStacked, boxWidth, currentChapter, dotTop, mailtoHref, essayKey, wheelPx } from '../about-plan.js';

test('the layout: the box beside the drawing on a wide stage; stacked on phones, short, upright or narrow stages', () => {
  assert.equal(aboutStacked({ W: 1354, H: 728 }), false);              // 1440 x 860
  assert.equal(aboutStacked({ W: 1194, H: 588 }), false);              // 1280 x 720
  assert.equal(aboutStacked({ W: 1007, H: 482 }), false);              // 1093 x 614, a laptop at 125%
  assert.equal(aboutStacked({ W: 366, H: 716, narrow: true }), true);  // 390 x 844
  assert.equal(aboutStacked({ W: 1194, H: 479 }), true);               // shorter than 480
  assert.equal(aboutStacked({ W: 1000, H: 1048 }), true);              // taller than wide
  assert.equal(aboutStacked({ W: 939, H: 700 }), true);                // no room for the box and the drawing
  assert.equal(aboutStacked({ W: 940, H: 700 }), false);
});

test('the box at rest: 46% of the stage, at most 640 px, whole px', () => {
  assert.equal(boxWidth(1354), 623);
  assert.equal(boxWidth(940), 432);
  assert.equal(boxWidth(2474), 640);
});

test('the current chapter: the last whose top has passed 40% of the essay; the ask at the end; chapter 1 at the start', () => {
  const at = (shift) => [300, 700, 1100, 1500, 1900, 2400, 2700, 3200, 3600].map((t) => t - shift);
  assert.equal(currentChapter(at(0), 700, false), 1);
  assert.equal(currentChapter(at(20), 700, false), 1);      // chapter 1's top exactly on the line
  assert.equal(currentChapter(at(420), 700, false), 2);     // chapter 2's top on the line counts
  assert.equal(currentChapter(at(1100), 700, false), 3);
  assert.equal(currentChapter(at(1100), 700, true), 9);     // scrolled to the end: the ask
});

test("a dot scrolls its chapter to 12% from the essay's top, never above 0", () => {
  assert.equal(dotTop(1000, 700), 916);
  assert.equal(dotTop(50, 700), 0);
});

test('Contact me: the site address with the subject and the body, line breaks as CRLF', () => {
  const mail = { subject: 'My question', body: ['Hi Kees,', '', 'My question:', ''] };
  const want = 'mailto:kees@keesleemeijer.com?subject=My%20question&body=Hi%20Kees%2C%0D%0A%0D%0AMy%20question%3A%0D%0A';
  assert.equal(mailtoHref('mailto:kees@keesleemeijer.com', mail), want);
  assert.equal(mailtoHref('mailto:kees@keesleemeijer.com?subject=x', mail), want);   // a query already there is replaced
});

test('keys on About: native in the essay; from elsewhere they scroll it; Enter and Space press a control', () => {
  assert.deepEqual(essayKey('ArrowDown', 'essay', 700), { native: true });
  assert.deepEqual(essayKey(' ', 'essay', 700), { native: true });
  assert.deepEqual(essayKey('ArrowDown', 'outside', 700), { by: 40 });
  assert.deepEqual(essayKey('PageUp', 'outside', 700), { by: -630 });
  assert.deepEqual(essayKey(' ', 'outside', 700), { by: 630 });
  assert.deepEqual(essayKey('Home', 'outside', 700), { to: 'top' });
  assert.deepEqual(essayKey('End', 'control', 700), { to: 'bottom' });
  assert.deepEqual(essayKey('Enter', 'control', 700), { native: true });
  assert.deepEqual(essayKey(' ', 'control', 700), { native: true });
  assert.deepEqual(essayKey('Enter', 'outside', 700), { none: true });
  assert.deepEqual(essayKey('ArrowLeft', 'outside', 700), { none: true });
  assert.equal(essayKey('Escape', 'essay', 700), null);
  assert.equal(essayKey('f', 'outside', 700), null);
});

test("keys on the site's own controls (top bar, Explore, trail): Enter and Space stay theirs; the scroll keys still scroll the essay", () => {
  assert.equal(essayKey('Enter', 'chrome', 700), null);
  assert.equal(essayKey(' ', 'chrome', 700), null);
  assert.equal(essayKey('ArrowLeft', 'chrome', 700), null);
  assert.deepEqual(essayKey('ArrowDown', 'chrome', 700), { by: 40 });
  assert.deepEqual(essayKey('End', 'chrome', 700), { to: 'bottom' });
});

test('a wheel over the drawing scrolls the essay; a sideways swipe or a pinch zoom stays the browser\'s', () => {
  assert.equal(wheelPx({ deltaX: 0, deltaY: 100, deltaMode: 0 }, 700), 100);
  assert.equal(wheelPx({ deltaX: 2, deltaY: -3, deltaMode: 1 }, 700), -96);      // lines
  assert.equal(wheelPx({ deltaX: 0, deltaY: 1, deltaMode: 2 }, 700), 700);       // pages
  assert.equal(wheelPx({ deltaX: -40, deltaY: 6, deltaMode: 0 }, 700), null);    // back and forward swipes
  assert.equal(wheelPx({ deltaX: 0, deltaY: 50, deltaMode: 0, ctrlKey: true }, 700), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { clientWork, domainOf, number, indexGeom, openTop, glidePlan, revealTarget, tapTarget, soft } from '../index-plan.js';

test('a row: client and work from the subtitle, the domain from the url, two-digit numbers', () => {
  assert.deepEqual(clientWork('Fysio Jaap: Brand, Website & SEO'), { client: 'Fysio Jaap', work: 'Brand, Website & SEO' });
  assert.deepEqual(clientWork('Independent Project: Web App'), { client: 'Independent Project', work: 'Web App' });
  assert.deepEqual(clientWork('Just a client'), { client: 'Just a client', work: '' });
  assert.equal(domainOf('https://burnout-help.nl/'), 'burnout-help.nl');
  assert.equal(domainOf('https://www.example.com/path?q#h'), 'example.com');
  assert.equal(domainOf(undefined), '');
  assert.deepEqual([0, 8, 9, 11].map(number), ['01', '09', '10', '12']);
});

test('desktop columns: 500 + 60 + 794 at 1440 x 900; 40% of the stage, a 40 px gap and a capped window when short', () => {
  assert.deepEqual(indexGeom({ W: 1354, H: 768, vw: 1440 }), { L: 500, G: 60, T: 48, win: 794 });
  const g = indexGeom({ W: 1007, H: 482, vw: 1093 });   // 1093 x 614: a 1366 x 768 laptop at 125%
  assert.deepEqual([g.L, g.G, g.T], [403, 40, 28]);
  assert.ok(g.win < 1007 - 403 - 40, 'the window narrows to fit the stage');
  assert.ok(g.T + 30 + g.win / 1.6 + 24 + 51 <= 482, 'the window and its result line fit');
  assert.equal(indexGeom({ W: 1856, H: 948, vw: 1920 }).L, 500);
  assert.equal(indexGeom({ W: 400, H: 100 }).win, 0);   // never negative
});

test('the window fits the stage with the bar and result line as measured, so the page never scrolls for it', () => {
  // Full screen on a 1920 x 1080 screen: the stage is 1834 x 948 and the window is capped by the height.
  for (const chrome of [105, 121]) {   // the result line on one line, or its second line wrapped
    const g = indexGeom({ W: 1834, H: 948, vw: 1920, chrome });
    assert.ok(g.T + g.win / 1.6 + chrome + 16 <= 948, `chrome ${chrome}: the window ends 16 px or more above the stage's bottom`);
    assert.ok(g.T + g.win / 1.6 + chrome + 16 > 947, `chrome ${chrome}: and no smaller than it needs to be`);
  }
  assert.equal(indexGeom({ W: 1354, H: 768, vw: 1440, chrome: 105 }).win, 794);   // 1440 x 900: the width caps it
});

test('the open row settles under the closed rows above it', () => {
  const closed = [113, 113, 143, 113];
  assert.deepEqual([0, 1, 2, 3].map((i) => openTop(closed, i, 31)), [31, 144, 257, 400]);
});

test('the glide: 3.5 screens at most, about 140 px/s, 6 to 14 s, as a share of the page', () => {
  const g = glidePlan(4500 / 1600, 794);   // a capture cut at 4.5 screens, in the 794 px window
  assert.ok(Math.abs(g.dist - 3.5 * 496.25) < 0.01); assert.ok(Math.abs(g.dur - g.dist / 140) < 1e-9);
  assert.ok(g.dur > 12 && g.dur < 13);
  assert.ok(Math.abs(g.share - g.dist / (794 * 4500 / 1600)) < 1e-9);
  const short = glidePlan(1.65, 794);      // a page just taller than the screen: the 6 s floor
  assert.ok(Math.abs(short.dist - (794 * 1.65 - 496.25)) < 0.01); assert.equal(short.dur, 6);
  assert.equal(glidePlan(9, 1600).dur, 14);   // the 14 s ceiling
  assert.deepEqual(glidePlan(0.5, 794), { dist: 0, dur: 6, share: 0 });   // a page shorter than the screen does not move
});

test('keys keep the row in view, 40 px from the top and 96 px from the bottom', () => {
  const vh = 768;
  assert.equal(revealTarget({ top: 300, h: 120, y: 0, vh }), null);                 // in view
  assert.equal(revealTarget({ top: 20, h: 120, y: 0, vh }), null);                  // above the margin, but at the top already
  assert.equal(revealTarget({ top: 400, h: 120, y: 500, vh }), 360);                // above: 40 px from the top
  assert.equal(revealTarget({ top: 700, h: 200, y: 0, vh }), 228);                  // below: 96 px from the bottom
  assert.equal(revealTarget({ top: 700, h: 900, y: 0, vh }), 660);                  // taller than the view: its top wins
  assert.equal(revealTarget({ top: 1500, h: 120, y: 0, vh, max: 600 }), 600);       // never past the end
});

test('phone taps glide the row to the top of the tile unless it is in the upper 30%', () => {
  assert.equal(tapTarget({ top: 100, y: 0, vh: 389 }), null);
  assert.equal(tapTarget({ top: 200, y: 0, vh: 389 }), 200);
  assert.equal(tapTarget({ top: 50, y: 120, vh: 389 }), 50);           // above the view
  assert.equal(tapTarget({ top: 900, y: 0, vh: 389, max: 700 }), 700);
});

test('the soft curve runs from 0 to 1, symmetric, as cubic-bezier(.65,0,.35,1)', () => {
  assert.equal(soft(0), 0); assert.equal(soft(1), 1); assert.equal(soft(0.5), 0.5);
  assert.ok(Math.abs(soft(0.25) + soft(0.75) - 1) < 1e-12);
  assert.ok(soft(0.1) < 0.01 && soft(0.9) > 0.99);
});

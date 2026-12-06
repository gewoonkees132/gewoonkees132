import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { KEY, isFirstVisit, markSeen } from '../visit.js';
import { ROOT } from './helpers.mjs';

const mem = () => { const m = new Map(); return { getItem:k => m.get(k) ?? null, setItem:(k, v) => m.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
test('first visit only on Home with no flag', () => {
  const s = mem();
  for (const h of ['', '#', '#/']) assert.equal(isFirstVisit(h, s), true, h);
  for (const h of ['#/ai', '#/photography/urban']) assert.equal(isFirstVisit(h, s), false, h);
  markSeen(s); assert.equal(isFirstVisit('', s), false);
});
test('blocked storage: the loader shows and nothing throws', () => {
  assert.equal(isFirstVisit('', broken), true); assert.doesNotThrow(() => markSeen(broken));
});

// index.html inlines the same rule in a head script that runs before any stylesheet.
const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
const head = html.slice(0, html.indexOf('</head>'));
const inline = [...head.matchAll(/<script>([\s\S]*?)<\/script>/g)];
function runHead(hash, storage) {
  const classes = new Set(), timers = [];
  const document = { documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } };
  new Function('document', 'location', 'localStorage', 'setTimeout', inline[0][1])(document, { hash }, storage, (fn, ms) => timers.push({ fn, ms }));
  return { classes, timers };
}
test('the head script marks a first visit by the same rule, before any stylesheet, with a 3 s safety net', () => {
  assert.equal(inline.length, 1, 'one inline head script');
  assert.ok(inline[0].index < head.search(/<link[^>]*rel="stylesheet"/), 'before the first stylesheet');
  assert.ok(inline[0][1].includes(`'${KEY}'`), 'same key');
  const seen = mem(); markSeen(seen);
  for (const [hash, storage] of [['', mem()], ['#', mem()], ['#/', mem()], ['', broken], ['', seen], ['#/', seen], ['#/ai', mem()], ['#/photography/urban', broken]]) {
    const { classes, timers } = runHead(hash, storage);
    assert.equal(classes.has('kl-first'), isFirstVisit(hash, storage), `kl-first ${hash}`);
    const home = ['', '#', '#/'].includes(hash);
    assert.equal(classes.has('kl-route'), !home, `kl-route ${hash}`);   // a deep link hides the static Home
    assert.equal(timers.length, classes.size ? 1 : 0, `one timer ${hash}`);
    for (const t of timers) { assert.equal(t.ms, 3000); t.fn(); }
    assert.equal(classes.size, 0, `the safety net clears ${hash}`);
  }
});

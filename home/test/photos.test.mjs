import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WIDTHS } from '../views.js';
import { ROOT, readData, gitFiles } from './helpers.mjs';

// projects.json and images/L2 as tools/import-l2.py writes them.
const { photos } = await readData();
const files = gitFiles();
const nfc = (s) => s.normalize('NFC');
const variant = (src, w) => src.replace(/\.webp$/, `-${w}w.webp`);
const COLLS = ['Birds', 'Events', 'Products', 'Portraits', 'Lifestyle'];

test('projects.json: every photo has its original and all its width variants in git', () => {
  assert.ok(photos.length >= 50);
  for (const p of photos) {
    assert.match(p.src, /^images\/L2\/[A-Za-z]+\/[^/]+\.webp$/, p.src);
    for (const f of [p.src, ...WIDTHS.map((w) => variant(p.src, w))]) assert.ok(files.has(nfc(f)), `not in git: ${f}`);
  }
});

test('projects.json: a known collection in L2 order, a title, a size and a focal point within 0 to 1', () => {
  let last = 0;
  for (const p of photos) {
    const k = COLLS.indexOf(p.category);
    assert.ok(k >= 0, `${p.src}: ${p.category}`);
    assert.ok(k >= last, `${p.src}: out of collection order`); last = k;
    assert.equal(p.src.split('/')[2], p.category, p.src);
    assert.ok(p.title && typeof p.sub === 'string', p.src);
    assert.ok(Number.isInteger(p.w) && Number.isInteger(p.h) && p.w > 0 && p.h > 0, p.src);
    assert.ok(Array.isArray(p.focus) && p.focus.length === 2 && p.focus.every((v) => v >= 0 && v <= 1), p.src);
    assert.ok(!('originalIndex' in p), p.src);
  }
  assert.equal(new Set(photos.map((p) => p.src)).size, photos.length);
});

test('images/L2: every photo in git is in projects.json, and every focus.json name is a photo', () => {
  const srcs = new Set(photos.map((p) => nfc(p.src)));
  const originals = [...files].filter((f) => f.startsWith('images/L2/') && /\.webp$/.test(f) && !/-\d+w\.webp$/.test(f));
  assert.deepEqual(originals.filter((f) => !srcs.has(f)), []);
  const variants = [...files].filter((f) => f.startsWith('images/L2/') && /-\d+w\.webp$/.test(f));
  assert.equal(variants.length, photos.length * WIDTHS.length);
  const focus = JSON.parse(readFileSync(resolve(ROOT, 'images/L2/focus.json'), 'utf8'));
  const names = new Set(photos.map((p) => p.src.split('/').pop()));
  assert.deepEqual(Object.keys(focus).filter((k) => !names.has(k)), []);
  for (const p of photos) assert.deepEqual(focus[p.src.split('/').pop()] || [0.5, 0.5], p.focus, p.src);
});

test('the old photo set is gone; Kees\'s own portrait stays', () => {
  for (const d of ['Urban', 'Animals', 'Architecture', 'Industry', 'Plants', 'Products', '3DCP'])
    assert.ok(![...files].some((f) => f.startsWith(`images/${d}/`)), d);
  assert.ok(![...files].some((f) => f.startsWith('images/Portraits/Kees-Leemeijer_Portrait-')));
  for (const f of ['images/Portraits/Kees-Leemeijer.webp', ...WIDTHS.map((w) => `images/Portraits/Kees-Leemeijer-${w}w.webp`)]) assert.ok(files.has(f), f);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import * as content from '../content.js';
import { readData, gitFiles } from './helpers.mjs';

const { BRANCHES, LOADER, HOME, STILLS, WINDOW } = content;
const { photos, projects } = await readData();
const files = gitFiles();
const nfc = (s) => s.normalize('NFC');
const variant = (src, w) => src.replace(/\.webp$/, `-${w}w.webp`);

test('every picked project exists in cv/project-data.js', () => {
  const keys = [
    ...BRANCHES.flatMap((b) => b.projects || []),
    ...LOADER.flatMap((l) => (l.projects || []).map((p) => p.key)),
  ];
  assert.ok(keys.length >= 15);
  for (const k of keys) assert.ok(projects[k], `missing project ${k}`);
});

test('picked projects: one home each, branches point at the loader picks', () => {
  const all = BRANCHES.flatMap((b) => b.projects || []);
  assert.equal(new Set(all).size, all.length);
  for (const l of LOADER) {
    const b = BRANCHES.find((x) => x.id === l.id);
    for (const p of l.projects || []) assert.ok(b.projects.includes(p.key), `${p.key} not in ${l.id}`);
  }
});

test('every path content.js names exists in git with exact case', () => {
  const need = [];
  for (const l of LOADER) {
    for (const p of l.photos || []) {
      assert.ok(photos.some((x) => nfc(x.src) === nfc(p.src)), `${p.src} not in projects.json`);
      need.push(variant(p.src, 1024));
    }
    for (const p of l.pictures || []) need.push(p.src);
  }
  need.push(BRANCHES.find((b) => b.id === 'about').portrait, HOME.portrait);
  for (const s of STILLS) need.push(`cv/${s}`, `cv/${s.replace(/\.gif$/, '.jpg')}`);
  for (const l of LOADER) for (const p of l.projects || []) need.push(`cv/${projects[p.key].image}`);
  for (const w of Object.values(WINDOW)) if (w.glide) need.push(`cv/${w.glide}`);
  for (const f of need) assert.ok(files.has(nfc(f)), `not in git: ${f}`);
});

test('the Websites window: a site for each entry, glides on full-page captures, steps within the gallery', () => {
  const sites = BRANCHES.find((b) => b.id === 'websites').projects;
  for (const [k, w] of Object.entries(WINDOW)) {
    assert.ok(sites.includes(k), `${k} is not a website`);
    if (w.glide) assert.match(w.glide, /^images\/[\w-]+_full\.webp$/, k);
    if (w.steps) assert.ok(projects[k].gallery && projects[k].gallery.length >= w.steps, k);
  }
});

test('content.js text is keyboard characters only', () => {
  const bad = [];
  const walk = (v, path) => {
    if (typeof v === 'string') { if (!/^[\x20-\x7E]*$/.test(v)) bad.push(path); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  for (const [name, v] of Object.entries(content)) walk(v, name);
  assert.deepEqual(bad, []);
});

test('content.js text avoids the voice guide banned words', () => {
  const banned = ['delve', 'leverage', 'robust', 'innovative', 'cutting-edge', 'state-of-the-art', 'passion', 'passionate', 'unique', 'navigate', 'seamless', 'unlock', 'boost', 'empower', 'synergy', 'revolutionary', 'game-changing', 'disruptive'];
  const re = new RegExp(`(?<![\\w-])(${banned.join('|')})(?![\\w-])`, 'i');
  const hits = [];
  const walk = (v, path) => {
    if (typeof v === 'string') { if (re.test(v)) hits.push(path); }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  for (const [name, v] of Object.entries(content)) walk(v, name);
  assert.deepEqual(hits, []);
});

test('every route builds, and every picture it names is in git', async () => {
  const { buildView, allRoutes } = await import('../views.js');
  const data = { photos, projects };
  const routes = allRoutes(data);
  assert.equal(routes.length, 22);   // Home, four branches, five L2 collections, twelve projects
  for (const r of routes) {
    const v = buildView(r, data);
    assert.ok(v, JSON.stringify(r));
    const srcs = v.tiles.flatMap((t) => [t.img?.src, ...(t.lightbox?.items || []).map((i) => i.src), t.portrait,
      ...(t.photo?.srcset || []).map((s) => s[0])]).filter(Boolean);
    for (const s of srcs) assert.ok(files.has(nfc(decodeURIComponent(s).replace(/^\//, ''))), `not in git: ${s}`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../routes.js';
import { baseOf } from '../data.js';
import { buildView, loaderChoices, preloadList, allRoutes } from '../views.js';
import { screens } from '../layout.js';
import { readData } from './helpers.mjs';

const data = await readData();

test('Home: five tiles in order, four pictures, the loader pill, no next', () => {
  const v = buildView(parseRoute('#/'), data);
  assert.deepEqual(v.tiles.map(t => t.kind), ['link', 'text', 'link', 'link', 'link']);
  assert.deepEqual(v.tiles.filter(t => t.kind === 'link').map(t => t.hash), ['#/photography', '#/ai', '#/websites', '#/tools']);
  assert.equal(v.tiles[1].heading, 'h1'); assert.deepEqual(v.tiles[1].pills, [{ label:'About me', hash:'#/about' }]);
  assert.equal(v.count, 4); assert.equal(v.loaderPill, true); assert.deepEqual(v.next, []); assert.equal(v.up, null);
  assert.equal(v.title, 'Kees Leemeijer | Photography, websites and tools');
  assert.deepEqual(v.toggles.items.map(i => i.hash), ['#/photography', '#/ai', '#/websites', '#/tools', '#/about']);
});
test('Home covers from a skip replace the first three branch pictures', () => {
  const c = [{ src:'/a.webp', focus:[.1,.2] }, { src:'/b.webp', focus:[.3,.4] }, null, null];
  const v = buildView(parseRoute('#/'), data, { covers:c });
  assert.deepEqual(v.tiles[0].img, c[0]); assert.deepEqual(v.tiles[2].img, c[1]);
  assert.notEqual(v.tiles[3].img.src, undefined);
});
test('Photography: 69 photos, nine screens, themes as toggles, Contact next', () => {
  const v = buildView(parseRoute('#/photography'), data);
  assert.equal(v.tiles.length, 69); assert.equal(v.count, 69); assert.equal(screens(v.tiles).length, 9);
  assert.equal(v.toggles.label, 'Themes'); assert.equal(v.toggles.items[0].label, 'All'); assert.equal(v.toggles.items[0].active, true);
  assert.equal(v.toggles.items.length, 9); assert.deepEqual(v.next, [{ label:'Contact', mail:true }]);
  assert.match(v.tiles[0].img.src, /-1024w\.webp$/); assert.match(v.tiles[1].img.src, /-768w\.webp$/);
  assert.match(v.tiles[5].lightbox.items[5].src, /-1920w\.webp$/); assert.equal(v.tiles[5].lightbox.index, 5);
  assert.equal(v.announce, 'Photography, 69 items');
});
test('A theme filters, its path has three crumbs, Up is the branch', () => {
  const v = buildView(parseRoute('#/photography/urban'), data);
  assert.ok(v.tiles.every(t => t.sub === 'Urban'));
  assert.deepEqual(v.path.map(p => p.hash), ['#/', '#/photography', null]); assert.equal(v.up, '#/photography');
});
test('A pick puts its picture first, at its focus', () => {
  const [ch] = loaderChoices(data), pic = ch.pictures[1];               // Brooklyn bridge
  const v = buildView(parseRoute('#/photography'), data, { lead:pic });
  assert.equal(baseOf(v.tiles[0].img.src), baseOf(pic.src)); assert.equal(v.tiles[0].img.src, pic.src);
  assert.deepEqual(v.tiles[0].img.focus, pic.focus); assert.equal(v.tiles.length, 69);
});
test('AI: lead project, intro text second, then the other three', () => {
  assert.deepEqual(buildView(parseRoute('#/ai'), data).tiles.map(t => t.kind), ['link', 'text', 'link', 'link', 'link']);
  const pic = loaderChoices(data)[1].pictures[1];                        // ifc-sql
  const v = buildView(parseRoute('#/ai'), data, { lead:pic });
  assert.deepEqual(v.tiles.map(t => t.hash ?? 'text'), ['#/ai/ifc-sql', 'text', '#/ai/print-board', '#/ai/agentic-mesh-audit', '#/ai/vasecreator-codesign']);
});
test('About: portrait first, text second, Contact and CV next', () => {
  const v = buildView(parseRoute('#/about'), data);
  assert.deepEqual(v.tiles.map(t => t.kind), ['photo', 'text']);
  assert.deepEqual(v.next, [{ label:'Contact', mail:true }, { label:'Read my CV', href:'/cv/' }]);
});
test('A project view: text tile with links, then its gallery', () => {
  const v = buildView(parseRoute('#/ai/ifc-sql'), data);
  assert.equal(v.tiles[0].kind, 'text'); assert.equal(v.tiles.length, 1 + 7);
  assert.deepEqual(v.tiles[0].links.map(l => l.label), ['Visit the site', 'Read the code']);
  assert.equal(v.tiles[0].kicker, 'Open Source: Data Pipeline & MCP Server, 2026');
  assert.deepEqual(v.path.map(p => p.label), ['Kees Leemeijer', 'How I work with AI', 'ifc-sql']);
  assert.equal(v.toggles.items.find(i => i.active).hash, '#/ai/ifc-sql');
  assert.equal(buildView(parseRoute('#/tools/vertico-slicer'), data).tiles.length, 2);   // no gallery: the cover
  assert.deepEqual(buildView(parseRoute('#/websites/burnout-help'), data).next, [{ label:'Ask me about a website', mail:true }]);
});
test('Unknown routes give null', () => {
  for (const h of ['#/zzz', '#/ai/nope', '#/photography/nope', '#/websites/print-board', '#/ai/page/notes', '#/about/x'])
    assert.equal(buildView(parseRoute(h), data), null, h);
});
test('No GIF on Home or a branch view', () => {
  for (const h of ['#/', '#/ai', '#/websites', '#/tools', '#/photography'])
    assert.ok(buildView(parseRoute(h), data).tiles.every(t => !t.img || !/\.gif$/i.test(t.img.src)), h);
});
test('loaderChoices: four in row order with the branch labels, pictures are tile pictures', () => {
  const ch = loaderChoices(data);
  assert.deepEqual(ch.map(c => c.label), ['Photography', 'How I work with AI', 'Websites I built', 'About me']);
  assert.equal(ch[0].pictures[0].caption, 'Juvenile Robin');
  assert.equal(ch[1].pictures[0].caption, 'Print Board: AI-built Print Review');
  for (const c of ch) for (const p of c.pictures)
    assert.ok(buildView({ branch:c.id, child:null, page:null }, data, { lead:p }).tiles[0].img.src === p.src, p.src);
});
test('loaderChoices: every choice carries its quote, in keyboard characters only (voice.md)', () => {
  const ch = loaderChoices(data);
  assert.equal(ch[1].quote, 'You can outsource your thinking, but never your understanding. When answers are everywhere, asking the right question becomes everything.');
  for (const c of ch) {
    assert.ok(c.quote.length > 20 && c.quote.length < 160, c.id);
    assert.match(c.quote, /^[ -~]+$/, `${c.id}: keyboard characters only`);
  }
});
test('every img object is exactly { src, focus? }', () => {
  for (const r of allRoutes(data)) for (const t of buildView(r, data).tiles) if (t.img)
    assert.ok(Object.keys(t.img).every(k => k === 'src' || k === 'focus') && t.img.src, JSON.stringify(r));
});
test('preloadList: the Home covers then the loader pictures, unique, at most 12', () => {
  const l = preloadList(data);
  assert.ok(l.length > 4 && l.length <= 12); assert.equal(new Set(l).size, l.length);
  assert.ok(l.every(s => s.startsWith('/') && !/\.gif$/i.test(s)));
});

test('every view names its trail item: short branch labels, the crumb elsewhere, the full name kept', () => {
  const t = (h) => buildView(parseRoute(h), data).trail;
  assert.deepEqual(t('#/'), { label: 'Home', name: 'Home' });
  assert.deepEqual(t('#/photography'), { label: 'Photography', name: 'Photography' });
  assert.deepEqual(t('#/ai'), { label: 'AI', name: 'How I work with AI' });
  assert.deepEqual(t('#/websites'), { label: 'Websites', name: 'Websites I built' });
  assert.deepEqual(t('#/tools'), { label: 'Tools', name: 'Tools I built' });
  assert.deepEqual(t('#/about'), { label: 'About me', name: 'About me' });
  assert.deepEqual(t('#/photography/urban'), { label: 'Urban', name: 'Urban' });
  assert.deepEqual(t('#/websites/bl-sprinkler-inspecties'), { label: 'B&L Sprinkler Inspecties', name: 'B&L Sprinkler Inspecties' });
  for (const r of allRoutes(data)) { const v = buildView(r, data); assert.ok(v.trail.label && v.trail.name, v.id); }
});

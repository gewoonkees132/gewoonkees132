import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../routes.js';
import { baseOf } from '../data.js';
import { buildView, loaderChoices, preloadList, allRoutes } from '../views.js';
import { readData } from './helpers.mjs';

const data = await readData();

test('Home: four tiles in order, three pictures, the loader pill, no next', () => {
  const v = buildView(parseRoute('#/'), data);
  assert.deepEqual(v.tiles.map(t => t.kind), ['link', 'text', 'link', 'link']);
  assert.deepEqual(v.tiles.filter(t => t.kind === 'link').map(t => t.hash), ['#/photography', '#/tools', '#/websites']);
  assert.equal(v.tiles[1].heading, 'h1'); assert.deepEqual(v.tiles[1].pills, [{ label:'About me', hash:'#/about' }]);
  assert.deepEqual(v.pattern, ['s24', 's22', 's24', 's22']);
  assert.equal(v.count, 3); assert.equal(v.loaderPill, true); assert.deepEqual(v.next, []); assert.equal(v.up, null);
  assert.equal(v.title, 'Kees Leemeijer | Photography, websites and tools');
  assert.deepEqual(v.toggles.items.map(i => i.hash), ['#/photography', '#/tools', '#/websites', '#/about']);
  assert.deepEqual(v.toggles.items.map(i => i.label), ['Photography', 'Tools', 'Websites', 'About me']);
});
test('Home covers from a skip replace the first three branch pictures', () => {
  const c = [{ src:'/a.webp', focus:[.1,.2] }, { src:'/b.webp', focus:[.3,.4] }, null];
  const v = buildView(parseRoute('#/'), data, { covers:c });
  assert.deepEqual(v.tiles[0].img, c[0]); assert.deepEqual(v.tiles[2].img, c[1]);
  assert.notEqual(v.tiles[3].img.src, undefined);
});
test('Photography: the 94 L2 photos in the tessellation, L2 collections as themes, Contact next', () => {
  const v = buildView(parseRoute('#/photography'), data);
  assert.equal(v.tiles.length, 94); assert.equal(v.count, 94); assert.equal(v.layout, 'tess');
  assert.equal(v.toggles.label, 'Themes'); assert.equal(v.toggles.items[0].label, 'All'); assert.equal(v.toggles.items[0].active, true);
  assert.deepEqual(v.toggles.items.map(i => i.label), ['All', 'Birds', 'Events', 'Products', 'Portraits', 'Lifestyle']);
  assert.deepEqual(v.toggles.items.map(i => i.hash), ['#/photography', '#/photography/birds', '#/photography/events', '#/photography/products', '#/photography/portraits', '#/photography/lifestyle']);
  assert.deepEqual(v.next, [{ label:'Contact', mail:true }]);
  assert.match(v.tiles[0].img.src, /-1024w\.webp$/); assert.match(v.tiles[1].img.src, /-768w\.webp$/);
  assert.match(v.tiles[5].lightbox.items[5].src, /-1920w\.webp$/); assert.equal(v.tiles[5].lightbox.index, 5);
  assert.deepEqual([v.tiles[0].label, v.tiles[0].sub], ['European Robin', 'Erithacus rubecula']);
  assert.deepEqual(v.tiles[0].lightbox.items[0], { src:'/images/L2/Birds/P1-European_Robin-1920w.webp', title:'European Robin', sub:'Erithacus rubecula' });
  assert.equal(v.announce, 'Photography, 94 items');
  assert.equal(buildView(parseRoute('#/tools'), data).layout, undefined);   // the other branches keep the mosaic
});
test('Photography tiles carry the photo shape, focal point and width variants', () => {
  const v = buildView(parseRoute('#/photography'), data);
  const robin = v.tiles[0].photo;
  assert.deepEqual([robin.w, robin.h, robin.focus], [2160, 1215, [0.57, 0.38]]);
  assert.deepEqual(robin.srcset.map(s => s[1]), [240, 320, 480, 768, 1024, 1440, 1920]);
  assert.equal(robin.srcset[3][0], '/images/L2/Birds/P1-European_Robin-768w.webp');
  const tall = v.tiles.find(t => t.photo.w === 1440).photo;   // a portrait 1440 px wide: no wider entry
  assert.deepEqual(tall.srcset.map(s => s[1]), [240, 320, 480, 768, 1024, 1440]);
});
test('A theme filters, its path has three crumbs, Up is the branch', () => {
  const v = buildView(parseRoute('#/photography/portraits'), data);
  assert.equal(v.tiles.length, 17); assert.ok(v.tiles.every(t => t.label.startsWith('Portraits')));
  assert.deepEqual(v.path.map(p => p.label), ['Kees Leemeijer', 'Photography', 'Portraits']);
  assert.deepEqual(v.path.map(p => p.hash), ['#/', '#/photography', null]); assert.equal(v.up, '#/photography');
});
test('A pick puts its picture first, at its focus', () => {
  const [ch] = loaderChoices(data), pic = ch.pictures[1];               // Portraits I
  const v = buildView(parseRoute('#/photography'), data, { lead:pic });
  assert.equal(baseOf(v.tiles[0].img.src), baseOf(pic.src)); assert.equal(v.tiles[0].img.src, pic.src);
  assert.deepEqual(v.tiles[0].img.focus, pic.focus); assert.equal(v.tiles.length, 94);
  assert.equal(v.tiles[0].photo.srcset, null);   // the one picture the loader showed, so its copy lands on it
});
test('Tools: the AI projects, then the other tools, eight to one screen; a loader pick leads', () => {
  const keys = ['print-board', 'ifc-sql', 'agentic-mesh-audit', 'vasecreator-codesign', 'vertico-slicer', 'evapmargin', 'dc2026-guide', 'parametric-bench-configurator'];
  assert.deepEqual(buildView(parseRoute('#/tools'), data).tiles.map(t => t.hash), keys.map(k => `#/tools/${k}`));
  const pic = loaderChoices(data)[1].pictures[1];                        // ifc-sql
  const v = buildView(parseRoute('#/tools'), data, { lead:pic });
  assert.deepEqual(v.tiles.map(t => t.hash).slice(0, 3), ['#/tools/ifc-sql', '#/tools/print-board', '#/tools/agentic-mesh-audit']);
});
test('About: portrait first, text second, Contact and CV next', () => {
  const v = buildView(parseRoute('#/about'), data);
  assert.deepEqual(v.tiles.map(t => t.kind), ['photo', 'text']);
  assert.deepEqual(v.next, [{ label:'Contact', mail:true }, { label:'Read my CV', href:'/cv/' }]);
});
test('A project view: text tile with links, then its gallery', () => {
  const v = buildView(parseRoute('#/tools/ifc-sql'), data);
  assert.equal(v.tiles[0].kind, 'text'); assert.equal(v.tiles.length, 1 + 7);
  assert.deepEqual(v.tiles[0].links.map(l => l.label), ['Visit the site', 'Read the code']);
  assert.equal(v.tiles[0].kicker, 'Open Source: Data Pipeline & MCP Server, 2026');
  assert.deepEqual(v.path.map(p => p.label), ['Kees Leemeijer', 'Tools', 'ifc-sql']);
  assert.equal(v.toggles.items.find(i => i.active).hash, '#/tools/ifc-sql');
  assert.equal(buildView(parseRoute('#/tools/vertico-slicer'), data).tiles.length, 2);   // no gallery: the cover
  assert.deepEqual(buildView(parseRoute('#/websites/burnout-help'), data).next, [{ label:'Ask me about a website', mail:true }]);
});
test('Unknown routes give null', () => {
  for (const h of ['#/zzz', '#/ai', '#/ai/ifc-sql', '#/tools/nope', '#/photography/nope', '#/websites/print-board', '#/tools/page/notes', '#/about/x'])
    assert.equal(buildView(parseRoute(h), data), null, h);
});
test('No GIF on Home or a branch view', () => {
  for (const h of ['#/', '#/tools', '#/websites', '#/photography'])
    assert.ok(buildView(parseRoute(h), data).tiles.every(t => !t.img || !/\.gif$/i.test(t.img.src)), h);
});
test('loaderChoices: four in row order with the branch labels, pictures are tile pictures', () => {
  const ch = loaderChoices(data);
  assert.deepEqual(ch.map(c => c.label), ['Photography', 'Tools', 'Websites', 'About me']);
  assert.deepEqual(ch[0].pictures.map(p => p.caption), ['European Robin', 'Portraits I', 'Lifestyle II']);
  for (const p of ch[0].pictures) assert.deepEqual(p.focus, data.photos.find(x => baseOf('/' + x.src) === baseOf(p.src)).focus, p.src);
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
  assert.deepEqual(t('#/websites'), { label: 'Websites', name: 'Websites' });
  assert.deepEqual(t('#/tools'), { label: 'Tools', name: 'Tools' });
  assert.deepEqual(t('#/about'), { label: 'About me', name: 'About me' });
  assert.deepEqual(t('#/photography/birds'), { label: 'Birds', name: 'Birds' });
  assert.deepEqual(t('#/websites/bl-sprinkler-inspecties'), { label: 'B&L Sprinkler Inspecties', name: 'B&L Sprinkler Inspecties' });
  for (const r of allRoutes(data)) { const v = buildView(r, data); assert.ok(v.trail.label && v.trail.name, v.id); }
});

test("Vasecreator's project page shows its still, not the 11 MB GIF; Vertico Slicer keeps its GIF (fix A)", () => {
  const vase = buildView(parseRoute('#/websites/vasecreator-web-platform'), data);
  const vsrcs = vase.tiles.flatMap((t) => [t.img?.src, ...(t.lightbox?.items || []).map((i) => i.src)]).filter(Boolean);
  assert.deepEqual([...new Set(vsrcs)], ['/cv/images/vasecreator-web-platform_ui-render.jpg']);
  const slicer = buildView(parseRoute('#/tools/vertico-slicer'), data);
  assert.equal(slicer.tiles[1].img.src, '/cv/images/vertico-slicer_toolpath-simulation.gif');
});

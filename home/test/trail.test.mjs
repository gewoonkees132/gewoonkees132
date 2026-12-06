import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, cut, createTrail, landed, opened, question, items, windowOf, barItems, moveTo, loadTrail, saveTrail, ease2 } from '../trail.js';

const page = (hash) => ({ hash, label: hash, name: hash });
const walk = (hashes, m = createTrail(hashes[0])) => hashes.reduce((acc, h) => landed(acc, page(h)).model, m);
const to = (m, id, hash, opts) => landed(m, { id, ...page(hash) }, opts).model;   // Back or Forward to a tagged entry
const mem = () => { const s = new Map(); return { getItem: (k) => s.get(k) ?? null, setItem: (k, v) => s.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

test('labels: at most 20 characters, longer ones cut at a word with "..."', () => {
  assert.equal(cut('Photography'), 'Photography');
  assert.equal(cut('x'.repeat(20)), 'x'.repeat(20));
  assert.equal(cut('Vertico Slicer Plugin'), 'Vertico Slicer...');
  assert.equal(cut('B&L Sprinkler Inspecties'), 'B&L Sprinkler...');
  assert.equal(cut('Vasecreator: AI Co-design'), 'Vasecreator: AI...');
  assert.equal(cut('Parametric Bench Configurator'), 'Parametric Bench...');
  assert.equal(cut('Abcdefghijklmnopqrstuvwxyz'), 'Abcdefghijklmnopqrst...');
});

test('how you got here: the K for the bare homepage, the link glyph for any other first page', () => {
  for (const h of ['', '#', '#/']) assert.deepEqual([createTrail(h).origin, createTrail(h).asked], ['k', true], h);
  for (const h of ['#/ai/print-board', '#/zzz']) assert.deepEqual([createTrail(h).origin, createTrail(h).asked], ['link', false], h);
  assert.deepEqual([createTrail('#/').entries, createTrail('#/').cur], [[], -1]);
});

test('the question: a shared-link visitor is asked "What brings you here?" until the loader opens once', () => {
  assert.equal(question(createTrail('#/ai')), 'What brings you here?');
  assert.equal(question(opened(createTrail('#/ai'))), 'What do you want to see next?');
  assert.equal(question(createTrail('')), 'What do you want to see next?');
});

test('a new page adds an item; Back and Forward only move the current one', () => {
  const m = walk(['#/', '#/ai', '#/ai/ifc-sql']);
  assert.deepEqual(m.entries.map((e) => e.id), ['e1', 'e2', 'e3']);
  assert.equal(m.cur, 2);
  const back = landed(m, { id: 'e1', ...page('#/') });
  assert.equal(back.id, 'e1');
  assert.deepEqual(items(back.model).map((i) => [i.label, i.current, i.ahead]), [['#/', true, false], ['#/ai', false, true], ['#/ai/ifc-sql', false, true]]);
  const foreign = landed(walk(['#/']), { id: 'x9', ...page('#/ai') });   // a tag the trail does not know: a new entry that keeps it
  assert.equal(foreign.id, 'x9');
  assert.deepEqual(foreign.model.entries.map((e) => e.id), ['e1', 'x9']);
});

test('a new page after stepping back drops the later items, as the browser drops Forward', () => {
  const r = landed(to(walk(['#/', '#/ai', '#/ai/ifc-sql']), 'e2', '#/ai'), page('#/tools'));
  assert.equal(r.id, 'e4');
  assert.deepEqual([r.model.entries.map((e) => e.hash), r.model.cur], [['#/', '#/ai', '#/tools'], 2]);
});

test('the Home under the first-visit loader is not an item until the visitor lands on it', () => {
  const under = landed(createTrail('#/'), page('#/'), { hidden: true }).model;
  assert.deepEqual(items(under), []);
  assert.deepEqual(barItems(under).map((b) => b.kind), ['origin']);
  const picked = landed(under, page('#/photography')).model;
  assert.deepEqual(items(picked).map((i) => i.hash), ['#/photography']);
  assert.deepEqual(items(to(picked, 'e1', '#/')).map((i) => [i.hash, i.current, i.first]), [['#/', true, true], ['#/photography', false, false]]);
  assert.deepEqual(items(to(under, 'e1', '#/')).map((i) => i.hash), ['#/']);   // a skip lands on that same entry
});

test('a click is Back or Forward that many entries, the hidden Home counted', () => {
  const under = landed(createTrail('#/'), page('#/'), { hidden: true }).model;
  const m = walk(['#/photography', '#/photography/urban', '#/ai'], under);
  assert.deepEqual(moveTo(m, 1), { go: -2 });
  assert.equal(moveTo(m, 3), null);
  assert.deepEqual(moveTo(to(m, 'e2', '#/photography'), 3), { go: 2 });
});

test('across a page that came in from outside the document, a click navigates instead of going Back', () => {
  const m = landed(walk(['#/', '#/ai']), page('#/'), { fresh: 'other' }).model;   // the homepage typed in on the CV: a new document, untagged
  assert.equal(m.entries[2].gap, true);
  assert.deepEqual(moveTo(m, 1), { hash: '#/ai' });
  assert.equal(landed(walk(['#/']), page('#/ai')).model.entries[1].gap, false);
  assert.equal(landed(createTrail('#/'), page('#/'), { fresh: 'other' }).model.entries[0].gap, false);   // the tab's first page
  const reload = to(m, 'e2', '#/ai', { fresh: 'reload' });                       // a reload keeps its tag and what lies ahead
  assert.deepEqual([moveTo(reload, 0), moveTo(reload, 2)], [{ go: -1 }, { hash: '#/' }]);
});

test('coming back to the document from elsewhere drops the pages ahead; a reload keeps them', () => {
  const m = to(walk(['#/', '#/ai', '#/tools']), 'e2', '#/ai');                    // stepped back to AI
  assert.equal(to(m, 'e2', '#/ai', { fresh: 'reload' }).entries.length, 3);
  const back = to(m, 'e2', '#/ai', { fresh: 'other' });                            // the CV pill, then Back
  assert.deepEqual([back.entries.map((e) => e.hash), back.cur], [['#/', '#/ai'], 1]);
});

test('five pages at most; the window keeps the current page in view', () => {
  assert.deepEqual(windowOf(3, 2), { start: 0, end: 3, before: 0, after: 0 });
  assert.deepEqual(windowOf(8, 7), { start: 3, end: 8, before: 3, after: 0 });
  assert.deepEqual(windowOf(8, 4), { start: 3, end: 8, before: 3, after: 0 });
  assert.deepEqual(windowOf(8, 1), { start: 1, end: 6, before: 1, after: 2 });
  assert.deepEqual(windowOf(8, 0), { start: 0, end: 5, before: 0, after: 3 });
  assert.deepEqual(windowOf(8, 7, 2), { start: 6, end: 8, before: 6, after: 0 });
  for (let n = 1; n <= 12; n++) for (let c = 0; c < n; c++) for (let k = 1; k <= 5; k++) {
    const w = windowOf(n, c, k);
    assert.ok(w.start <= c && c < w.end && w.end - w.start === Math.min(n, k), `${n} ${c} ${k}`);
  }
});

test('the bar: the K, +n to the newest hidden page, the pages, +n to the oldest hidden later page', () => {
  const show = (b) => b.map((x) => (x.kind === 'page' ? x.label : x.kind === 'more' ? `+${x.n}>${x.to}` : x.glyph));
  const m = walk(['#/1', '#/2', '#/3', '#/4', '#/5', '#/6', '#/7', '#/8']);
  assert.deepEqual(show(barItems(m)), ['link', '+3>2', '#/4', '#/5', '#/6', '#/7', '#/8']);
  const back = to(m, 'e2', '#/2');
  assert.deepEqual(show(barItems(back)), ['link', '+1>0', '#/2', '#/3', '#/4', '#/5', '#/6', '+2>6']);
  assert.deepEqual(show(barItems(back, 1)), ['link', '+1>0', '#/2', '+6>2']);
  const keys = barItems(back).map((x) => x.key);
  assert.equal(new Set(keys).size, keys.length);
});

test('the trail lasts for the tab; anything unreadable starts fresh and nothing throws', () => {
  const s = mem(), m = walk(['#/ai', '#/tools']);
  saveTrail(s, m);
  assert.deepEqual(loadTrail(s, '#/'), m);   // the stored origin ('link') wins over the hash of a later page
  s.setItem(KEY, '{bad'); assert.deepEqual(loadTrail(s, '#/'), createTrail('#/'));
  s.setItem(KEY, JSON.stringify({ ...m, cur: 9 })); assert.deepEqual(loadTrail(s, '#/'), createTrail('#/'));
  assert.deepEqual(loadTrail(broken, '#/ai'), createTrail('#/ai'));
  assert.deepEqual(loadTrail(null, '#/ai'), createTrail('#/ai'));
  assert.doesNotThrow(() => saveTrail(broken, m));
  assert.doesNotThrow(() => saveTrail(null, m));
});

test('the motion lands without overshoot (no bounce) and settles in about a second', () => {
  for (const dt of [1 / 60, 0.033]) {
    const o = { x: 0, x1: 0, vx: 0, vx1: 0 }; let prev = 0, t99 = 0;
    for (let t = dt; t < 3; t += dt) {
      ease2(o, 'x', 100, dt, 9);
      assert.ok(o.x >= prev - 1e-9 && o.x <= 100 + 1e-9, `${dt} ${t}`);
      if (!t99 && o.x >= 99) t99 = t;
      prev = o.x;
    }
    assert.ok(t99 > 1 && t99 < 1.3, `t99 ${t99}`);
  }
});

test('a tag from another trail marks a gap; a tag this trail made and dropped comes back after the current one', () => {
  const foreign = landed(walk(['#/']), { id: 'p9', ...page('#/ai') }).model;
  assert.deepEqual(foreign.entries.map((e) => [e.id, e.gap]), [['e1', false], ['p9', true]]);
  assert.deepEqual(moveTo(foreign, 0), { hash: '#/' });
  assert.equal(landed(createTrail('#/'), { id: 'p9', ...page('#/') }).model.entries[0].gap, false);   // the tab's first page
  const dropped = to(to(walk(['#/', '#/ai', '#/tools']), 'e2', '#/ai'), 'e2', '#/ai', { fresh: 'other' });
  assert.deepEqual(landed(dropped, { id: 'e3', ...page('#/tools') }).model.entries.map((e) => [e.id, e.gap]), [['e1', false], ['e2', false], ['e3', false]]);
});

test("ids carry the trail's prefix, so two documents without storage never share one", () => {
  const a = landed(createTrail('#/', 'x.'), page('#/')).model;
  assert.equal(a.entries[0].id, 'x.1');
  assert.equal(loadTrail(null, '#/', 'y.').prefix, 'y.');
  assert.equal(landed(a, { id: 'e1', ...page('#/ai') }).model.entries[1].gap, true);   // another trail's e1
});

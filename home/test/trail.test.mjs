import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, cut, keyOf, isCv, createTrail, landed, opened, question, items, windowOf, barItems, wayBack, footerItems, listItems, moveTo, entryTag, replays, readTrail, loadTrail, saveTrail, ease2, startHow, inPage } from '../trail.js';

const NAMES = { '/#/': ['Home', 'Home'], '/#/ai': ['AI', 'How I work with AI'], '/#/tools': ['Tools', 'Tools I built'], '/cv/': ['CV', 'CV'], '/cv/portfolio.html': ['Portfolio', 'Portfolio'] };
const page = (url) => ({ url, label: (NAMES[url] || [url])[0], name: (NAMES[url] || [url, url])[1] });
const walk = (urls, m = createTrail(urls[0])) => urls.reduce((acc, u) => landed(acc, page(u)), m);
const labels = (m) => items(m).map((i) => i.label);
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

test('a page is its path, with the hash on the homepage; the portfolio with or without .html', () => {
  for (const u of ['/', '/#', '/#/', '/index.html#/']) assert.equal(keyOf(u), '/#/', u);
  assert.equal(keyOf('https://keesleemeijer.com/#/ai'), '/#/ai');
  for (const u of ['/cv/', '/cv', '/cv/index.html', '/cv/#experience', '/cv/?x=1']) assert.equal(keyOf(u), '/cv/', u);
  for (const u of ['/cv/portfolio.html', '/cv/portfolio', '/cv/portfolio.html#ai', 'http://127.0.0.1:8787/cv/portfolio#all']) assert.equal(keyOf(u), '/cv/portfolio', u);
  assert.deepEqual(['/cv/', '/cv/portfolio', '/#/cv'].map(isCv), [true, true, false]);
});

test('how you got here: the K for the bare homepage, the link glyph for any other first page', () => {
  for (const u of ['/', '/#', '/#/']) assert.deepEqual([createTrail(u).origin, createTrail(u).asked], ['k', true], u);
  for (const u of ['/#/ai/print-board', '/cv/', '/cv/portfolio']) assert.deepEqual([createTrail(u).origin, createTrail(u).asked], ['link', false], u);
  assert.deepEqual(createTrail('/').pages, []);
});

test('the question: a shared-link visitor is asked "What brings you here?" until the loader opens once', () => {
  assert.equal(question(createTrail('/cv/')), 'What brings you here?');
  assert.equal(question(opened(createTrail('/cv/'))), 'What do you want to see next?');
  assert.equal(question(createTrail('/')), 'What do you want to see next?');
});

test("each page once, newest last (Kees's example: Home, AI, CV, Portfolio, CV)", () => {
  const m = walk(['/#/', '/#/ai', '/cv/', '/cv/portfolio.html', '/cv/']);
  assert.deepEqual(labels(m), ['Home', 'AI', 'Portfolio', 'CV']);
  assert.deepEqual(items(m).map((i) => i.current), [false, false, false, true]);
});

test('landing on the page you are on changes nothing; a page visited again moves to the end with a new key', () => {
  const m = walk(['/#/', '/#/ai', '/#/tools']);
  assert.deepEqual(landed(m, page('/#/tools')), m);
  const again = landed(m, page('/#/ai'));
  assert.deepEqual(labels(again), ['Home', 'Tools', 'AI']);
  assert.notEqual(items(again)[2].key, items(m)[1].key);
  assert.equal(new Set(items(again).map((i) => i.key)).size, 3);
  assert.equal(landed(walk(['/cv/portfolio.html']), page('/cv/portfolio')).pages.length, 1);
});

test('the Home under the first-visit loader is not an item until the visitor lands on it', () => {
  const under = landed(createTrail('/'), page('/#/'), { hidden: true });
  assert.deepEqual(items(under), []);
  assert.deepEqual(barItems(under).map((b) => b.kind), ['origin']);
  const picked = landed(under, page('/#/photography'));
  assert.deepEqual(items(picked).map((i) => i.url), ['/#/photography']);
  assert.deepEqual(items(landed(picked, page('/#/'))).map((i) => [i.url, i.current]), [['/#/photography', false], ['/#/', true]]);
  assert.deepEqual(items(landed(under, page('/#/'))).map((i) => i.url), ['/#/']);   // a skip lands on that same Home
});

test('the bar: the K, +n to the newest hidden page, the newest five; no pages ahead', () => {
  assert.deepEqual(windowOf(3), { start: 0, end: 3, before: 0 });
  assert.deepEqual(windowOf(8), { start: 3, end: 8, before: 3 });
  assert.deepEqual(windowOf(8, 2), { start: 6, end: 8, before: 6 });
  const show = (b) => b.map((x) => (x.kind === 'page' ? x.label : x.kind === 'more' ? `+${x.n}>${x.url}` : x.glyph));
  const m = walk(['/#/1', '/#/2', '/#/3', '/#/4', '/#/5', '/#/6', '/#/7', '/#/8']);
  assert.deepEqual(show(barItems(m)), ['link', '+3>/#/3', '/#/4', '/#/5', '/#/6', '/#/7', '/#/8']);
  assert.deepEqual(show(barItems(m, 1)), ['link', '+7>/#/7', '/#/8']);
  assert.deepEqual(barItems(m).filter((x) => x.current).map((x) => x.label), ['/#/8']);
  const keys = barItems(m).map((x) => x.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(show(barItems(walk(['/#/', '/#/ai', '/cv/', '/cv/portfolio.html']))), ['k', 'Home', 'AI', 'CV', 'Portfolio']);
});

test('the CV footer: the K and the way back, the newest page that is not the CV or the portfolio', () => {
  const m = walk(['/#/', '/#/ai', '/cv/']);
  const [k, back] = footerItems(m);
  assert.equal(k.kind, 'origin');
  assert.deepEqual([back.kind, back.label, back.name, back.url, back.back], ['page', 'AI', 'Back to How I work with AI', '/#/ai', true]);
  assert.equal(footerItems(landed(m, page('/cv/portfolio.html')))[1].key, back.key);   // CV to the portfolio: nothing changes
  for (const urls of [['/cv/'], ['/cv/', '/cv/portfolio.html'], ['/#/', '/#/ai']]) assert.deepEqual(footerItems(walk(urls)).map((x) => x.kind), ['origin'], urls.join());
  const tools = walk(['/cv/portfolio.html', '/#/tools', '/cv/'], m);
  assert.deepEqual([footerItems(tools)[1].label, footerItems(tools)[1].key === back.key], ['Tools', false]);
  const long = landed(landed(m, { url: '/#/tools/parametric-bench-configurator', label: 'Parametric Bench Configurator', name: 'Parametric Bench Configurator' }), page('/cv/'));
  assert.equal(wayBack(long).label, 'Parametric...');
  assert.deepEqual(listItems(m, 'footer').map((x) => [x.label, x.back]), [['AI', true]]);
  assert.deepEqual(listItems(walk(['/#/', '/#/ai', '/#/tools']), 'bar').map((x) => [x.label, x.current]), [['Tools', true], ['AI', false], ['Home', false]]);
});

test('a click: nothing on the page you are on, Back when it is the entry before, else a new entry', () => {
  const m = walk(['/#/', '/#/ai', '/cv/']);
  assert.equal(moveTo(m, '/cv/', '/#/ai'), null);
  assert.equal(moveTo(m, '/cv/index.html', null), null);
  assert.deepEqual(moveTo(m, '/#/ai', '/#/ai'), { back: true });
  assert.deepEqual(moveTo(m, '/#/', '/#/ai'), { url: '/#/' });
  assert.deepEqual(moveTo(m, '/#/ai', null), { url: '/#/ai' });
  assert.deepEqual(moveTo(walk(['/cv/portfolio', '/cv/']), '/cv/portfolio', '/cv/portfolio.html'), { back: true });
});

test('the entry tag: the page of the entry before, where the history knows it', () => {
  const before = walk(['/#/', '/#/ai']);
  const kept = { prev: '/#/' };
  for (const how of ['same', 'navigate', 'reload', 'back_forward', 'bfcache']) assert.equal(entryTag(kept, before, how, ''), kept, how);
  assert.deepEqual(entryTag(undefined, before, 'same'), { prev: '/#/ai' });          // a new entry in this document
  assert.deepEqual(entryTag('p3k2', before, 'same'), { prev: null });                // tagged by index.html before the app started
  assert.deepEqual(entryTag('p3k2', before, 'navigate', 'http://127.0.0.1:8787/#/ai'), { prev: '/#/ai' });   // a link from the page before
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'http://127.0.0.1:8787/'), { prev: '/#/ai' });   // browsers drop the hash from the referrer
  assert.deepEqual(entryTag(undefined, before, 'navigate', ''), { prev: null });     // typed in, or from another site
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'https://keesleemeijer.com/cv/'), { prev: null });   // not the page this tab was last on
  assert.deepEqual(entryTag(undefined, before, 'back_forward'), { prev: null });
  assert.deepEqual(entryTag(undefined, before, 'reload'), { prev: null });
  assert.deepEqual(entryTag(undefined, createTrail('/'), 'same'), { prev: null });
});

test('the entry before a new document holds the page the last one was on when it was left, where it noted it', () => {
  const before = walk(['/#/', '/#/ai']);
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'http://h/', '/#/tools'), { prev: '/#/tools' });   // left before it landed Tools
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'http://h/cv/', '/#/tools'), { prev: null });
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'http://h/', null), { prev: '/#/ai' });           // nothing noted
  assert.deepEqual(entryTag(undefined, before, 'same', 'http://h/', '/#/tools'), { prev: '/#/ai' });         // inside a document: the history
});

test('an entry index.html tagged after the load (a tap before the app started) lands as a step inside the document', () => {
  assert.equal(startHow('p2', 'p1', 'navigate'), 'same');
  assert.equal(startHow('p2', 'p1', 'back_forward'), 'same');
  assert.equal(startHow('p1', 'p1', 'navigate'), 'navigate');
  assert.equal(startHow({ prev: '/#/' }, undefined, 'back_forward'), 'back_forward');
  assert.equal(startHow(undefined, undefined, 'reload'), 'reload');
  assert.deepEqual(entryTag('p2', walk(['/#/', '/cv/']), startHow('p2', 'p1', 'navigate'), 'http://h/cv/'), { prev: null });
});

test('a click on a homepage page from the homepage stays in the document, whatever its query', () => {
  assert.equal(inPage('/#/ai', 'http://h/?fbclid=x#/tools'), true);
  assert.equal(inPage('/#/ai', 'http://h/index.html#/tools'), true);
  assert.equal(inPage('/#/ai', 'http://h/cv/'), false);
  assert.equal(inPage('/cv/', 'http://h/#/ai'), false);
});

test('the replay: after a step into this document, never on a reload, the bfcache or the tab\'s first page', () => {
  const before = walk(['/#/', '/#/ai']);
  assert.deepEqual(['navigate', 'back_forward', 'reload', 'bfcache', 'same'].map((h) => replays(h, before)), [true, true, false, false, false]);
  assert.equal(replays('navigate', createTrail('/cv/')), false);
});

test('the history lasts for the tab; anything unreadable starts fresh and nothing throws', () => {
  const s = mem(), m = walk(['/#/ai', '/cv/']);
  saveTrail(s, m);
  assert.deepEqual([readTrail(s), loadTrail(s, '/')], [m, m]);   // the stored origin ('link') wins
  assert.equal(readTrail(mem()), null);
  s.setItem(KEY, '{bad'); assert.deepEqual([readTrail(s), loadTrail(s, '/')], [null, createTrail('/')]);
  s.setItem(KEY, JSON.stringify({ ...m, pages: [{ url: 3 }] })); assert.deepEqual(loadTrail(s, '/'), createTrail('/'));
  assert.deepEqual(loadTrail(broken, '/cv/'), createTrail('/cv/'));
  assert.deepEqual(loadTrail(null, '/cv/'), createTrail('/cv/'));
  assert.doesNotThrow(() => saveTrail(broken, m));
  assert.doesNotThrow(() => saveTrail(null, m));
});

test('a trail stored before this change reads as homepage pages, each once, the current one last', () => {
  const e = (id, hash, label, hidden = false) => ({ id, hash, label, name: label, hidden, gap: false });
  const s = mem();
  s.setItem(KEY, JSON.stringify({ v: 1, origin: 'link', asked: false, prefix: 'e', seq: 4, cur: 1,
    entries: [e('e1', '#/', 'Home', true), e('e2', '#/ai', 'AI'), e('e3', '#/', 'Home'), e('e4', '#/tools', 'Tools')] }));
  const m = loadTrail(s, '/');
  assert.deepEqual([m.v, m.origin, m.asked, m.seq], [2, 'link', false, 3]);
  assert.deepEqual(m.pages.map((p) => [p.url, p.hidden]), [['/#/', false], ['/#/tools', false], ['/#/ai', false]]);
  assert.deepEqual(items(m).map((i) => i.current), [false, false, true]);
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

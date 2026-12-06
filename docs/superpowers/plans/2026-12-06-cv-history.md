# History and menu on the CV and portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One shared history for the whole site (each page once, newest last, a replay of the step on every new page), shown as the homepage's bar and, on the CV and the portfolio, as a quiet sidebar footer (`K  < AI`) and a phone list behind the logo; the K opens the real loader there.

**Architecture:** `home/trail.js` keeps one model and one view. The model changes from "one entry per browser entry" to "pages by URL, each once, newest last", plus a tag on each browser entry (`history.state.kl = { prev }`) that says which page the entry before it holds, so a click on that page can be Back. The view gains a second style, `footer` (left-anchored, quiet until hover), a replay on load, and a phone list under any logo and breakpoint. A new module `cv/history.js` mounts it on both CV pages, lands the page, opens the loader and keeps section links out of the browser history. The trail's look moves into a shared `home/trail.css`.

**Tech Stack:** Plain HTML, CSS, ES modules; no build step, no dependencies. Tests: `node:test`, `node:assert/strict`. Browser checks: Chromium through the chrome-devtools MCP (fallback: the headless Edge driver named in memory, `.superpowers/shots/trail/drive.mjs` in worktree `t3-0b4b6721-...`).

**Spec:** `docs/superpowers/specs/2026-12-06-cv-history-design.md` (read it in full first). Mockups: `2026-12-06-cv-history-reference-footer.html#v=2` (the footer's style and numbers) and `2026-12-06-cv-history-reference-first.html` (the phone list's look). The history trail's own spec and plan (`2026-12-06-history-trail-design.md`, `plans/2026-12-06-history-trail.md`) describe the code this plan changes.

## Global Constraints

- Work in `C:\Users\kees_\gewoonkees132\.superpowers\cv-history`, branch `cv-history` (main after PR #7, `171784e`). Do not commit, push, stash or open a PR unless Kees asks (spec 3). Leave changes in the working tree.
- No build step, no npm packages, no second copy of the trail's animation code. Tests: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"` (glob form; the directory form fails on Node 26). Baseline: 71 pass.
- Visible text comes from `home/content.js`; voice (`C:\Users\kees_\acquisition\voice.md`): keyboard characters only, no em dash, American spelling, `...` for an ellipsis.
- Palette: ink `#1a1f24`, labels `#586069`, muted `#6b7480`, lines `#e1e4e8`, teal `#0E8192`, white `#fff`, sidebar `#fafbfc`; Nunito; shadows `rgba(20,30,40,...)`.
- Motion: the trail's `ease2`, `T = 1` s, `W_MOVE = 9`, `W_HOVER = 9 / 1.3`, open after 120 ms, close after 500 ms, hit margin 14 px; nothing overshoots; nothing moves while nobody acts.
- Breakpoints: the CV's sidebar at `min-width: 62em`; below it the CV's phone list (`not all and (min-width: 62em)`). The homepage keeps `max-width: 760px`.
- `cv/style.css`, `application/**` and `application/build-pdfs.ps1` are not edited. New CV rules go in `cv/history.css`, linked only by `cv/index.html` and `cv/portfolio.html`.
- Checks are Chromium only. Serve: `node application/serve.mjs 8787`. A first visit: clear `sessionStorage` and the `localStorage` key `kl-loader-seen`.

## Review Focus

1. **Back from the CV to a homepage restored from the bfcache.** Its in-memory history predates the CV. Expected: the bar re-reads the tab's stored history and shows CV and Portfolio once each, settled, no replay. Pinned: Task 2 (`land` reads storage first) and Task 3's browser check.
2. **The portfolio's filters rewrite the URL with `replaceState(null, ...)`**, which wipes the entry's tag. Expected: after a filter, leaving and coming Back, the portfolio still knows the entry before it. Pinned: Task 4 (static test and fix).
3. **A visitor who typed a URL or came from another site after browsing.** The page this tab was last on is not the browser's entry before this one. Expected: the way back opens the page as a new entry; it never steps Back off the site. Pinned: Task 1 (`entryTag` referrer tests).
4. **A long way back** (a project page such as "Parametric Bench Configurator") in the sidebar's 232 px inner width, parted with the pointer on it. Expected: inside the sidebar, no horizontal scrollbar. Pinned: Task 1 (`CUT_BACK` test) and Task 3 (browser measurement).
5. **The K clicked twice, or before the loader's data has arrived.** Expected: one loader, opened once the data is in; its pick still navigates. Pinned: Task 3 (the `opening` guard and its browser check).

## Files

- Modify `home/trail.js` (model: Task 1; view: Tasks 2 and 3), `home/test/trail.test.mjs` (Task 1, rewritten).
- Modify `home/content.js` (Task 1); `home/app.js`, `home/home.css` (Task 2; `home.css` again in Task 3); `index.html` (Task 3).
- Create `home/trail.css`, `cv/history.css`, `cv/history.js`, `home/test/cv-pages.test.mjs` (Task 3).
- Modify `cv/index.html`, `cv/portfolio.html` (Tasks 3 and 4), `cv/portfolio.js` (Task 4).

---

### Task 1: Text and the model: pages by URL, each once, newest last

**Files:**
- Modify: `home/content.js` (`UI.trail`, new `PAGES`), `home/trail.js` (lines 1 to 134: the model)
- Test: `home/test/trail.test.mjs` (replace its contents)

**Interfaces:**
- Produces, `content.js`: `UI.trail = { label: 'History', earlier: 'Earlier pages', back: 'Back to' }` (`later` goes); `export const PAGES = { cv: { label: 'CV', name: 'CV' }, portfolio: { label: 'Portfolio', name: 'Portfolio' } }`.
- Produces, `home/trail.js` (pure; never mutates its arguments). `Model = { v: 2, origin: 'k' | 'link', asked: boolean, seq: number, pages: Page[] }`, `Page = { url, label, name, hidden: boolean, n: number }` (`n`: the `seq` at which the page last moved to the end). `Item = { key, url, label, name, current }`. `Bar = { key, kind: 'origin' | 'more' | 'page', glyph?, n?, url?, label?, name?, current?, back? }`. `how` is `'same' | 'navigate' | 'reload' | 'back_forward' | 'bfcache'`.
  - `export const KEY = 'kl-trail', MAX = 5, CUT = 20, CUT_BACK = 14;`
  - `cut(label, max = CUT)`, `opened(model)`, `question(model)`, `ease2(...)`, `saveTrail(storage, model)`: unchanged.
  - `keyOf(url: string) -> string`: a page's identity. Drop scheme and host, and the query. Path: `''` and `/index.html` are `/`; `/cv` and `/cv/index.html` are `/cv/`; a trailing `.html` goes (`/cv/portfolio.html` is `/cv/portfolio`). Path `/`: `'/' + hash`, where `''` and `'#'` count as `'#/'`. Any other path: the path alone (a portfolio filter or a CV section is the same page).
  - `isCv(url) -> boolean`: `keyOf(url).startsWith('/cv/')`.
  - `createTrail(url) -> Model`: origin `'k'` when `keyOf(url) === '/#/'`, else `'link'`; `asked = origin === 'k'`; `seq: 0`, `pages: []`. (`isHome` from `visit.js` is no longer imported here.)
  - `landed(model, { url, label, name }, { hidden = false } = {}) -> Model`: when the last page has the same key, it takes the new `url`, `label`, `name`, `hidden` and keeps its `n`; otherwise any page with that key is removed and `{ url, label, name, hidden, n: seq + 1 }` appended, `seq + 1`.
  - `items(model) -> Item[]`: pages not hidden, oldest first; `key: 'p' + n`, `label: cut(label)`, `current`: it is the model's last page.
  - `windowOf(count, max = MAX) -> { start, end, before }`: the newest `max`; `start = max(0, count - max)`, `end = count`, `before = start`.
  - `barItems(model, max = MAX) -> Bar[]`: `{ key: 'origin', kind: 'origin', glyph: origin }`, then `{ key: 'before', kind: 'more', n: before, url }` (url: the newest hidden page) when `before > 0`, then the window's items as `{ kind: 'page', ...item }`. No `after` item, no `ahead`.
  - `wayBack(model) -> Item | null`: the newest visible page that is not `isCv`, as `{ key: 'w' + keyOf(url), url, label: cut(label, CUT_BACK), name: UI.trail.back + ' ' + name, current: false }`.
  - `footerItems(model) -> Bar[]`: the origin item, then `{ kind: 'page', back: true, ...wayBack }` only when the model's last page `isCv` and there is a way back. (On a homepage page it is the K alone: the replay's starting point on the CV.)
  - `listItems(model, style: 'bar' | 'footer') -> (Item & { back? })[]`: `'bar'`: `items(model)` newest first; `'footer'`: `footerItems(model).slice(1)`.
  - `moveTo(model, url, prev: string | null) -> null | { back: true } | { url }`: `null` for the model's last page (by key); `{ back: true }` when `prev` has the same key as `url`; else `{ url }`.
  - `entryTag(kl, before: Model, how, referrer = '') -> { prev: string | null }`: `kl` an object with a `prev` property: `kl` itself. Else, with `last` = the URL of `before`'s last page or `null`: `'same'`: a string `kl` (index.html's early tag, an entry reached before the app started) gives `{ prev: null }`, no tag `{ prev: last }`; `'navigate'`: `{ prev: last }` when `referrer` is non-empty and `keyOf(referrer) === keyOf(last)`, else `{ prev: null }` (a string `kl` is index.html's tag of this same load); `'reload'`, `'back_forward'`, `'bfcache'`: `{ prev: null }`. The caller passes `referrer` only when it is same-origin.
  - `replays(how, before) -> boolean`: `(how === 'navigate' || how === 'back_forward') && before.pages.length > 0`.
  - `readTrail(storage) -> Model | null`: a valid stored v2 model (`v === 2`, origin `'k'` or `'link'`, integer `seq`, `pages` an array of objects with a string `url` and an integer `n`), or a valid v1 model (today's `valid`) converted; else `null`; never throws. v1 conversion: the entries other than `cur`, then `entries[cur]` (when `cur >= 0`); each `{ url: '/' + hash, label, name, hidden: !!hidden }`; per key only the last occurrence stays; `n` = position + 1; `seq` = count; `origin` and `asked` kept.
  - `loadTrail(storage, url) -> Model`: `readTrail(storage) ?? createTrail(url)`.
  - Removed: `ownId`, `prefix`, ids, `cur`, `gap`, `windowOf`'s `cur` and `after`.

- [ ] **Step 1: Write the failing tests** (replace `home/test/trail.test.mjs`; keep the `cut` test and the `ease2` test verbatim from today's file)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY, cut, keyOf, isCv, createTrail, landed, opened, question, items, windowOf, barItems, wayBack, footerItems, listItems, moveTo, entryTag, replays, readTrail, loadTrail, saveTrail, ease2 } from '../trail.js';

const NAMES = { '/#/': ['Home', 'Home'], '/#/ai': ['AI', 'How I work with AI'], '/#/tools': ['Tools', 'Tools I built'], '/cv/': ['CV', 'CV'], '/cv/portfolio.html': ['Portfolio', 'Portfolio'] };
const page = (url) => ({ url, label: (NAMES[url] || [url])[0], name: (NAMES[url] || [url, url])[1] });
const walk = (urls, m = createTrail(urls[0])) => urls.reduce((acc, u) => landed(acc, page(u)), m);
const labels = (m) => items(m).map((i) => i.label);
const mem = () => { const s = new Map(); return { getItem: (k) => s.get(k) ?? null, setItem: (k, v) => s.set(k, String(v)) }; };
const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };

// (the cut test, unchanged)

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
  assert.deepEqual(entryTag(undefined, before, 'navigate', ''), { prev: null });     // typed in, or from another site
  assert.deepEqual(entryTag(undefined, before, 'navigate', 'https://keesleemeijer.com/cv/'), { prev: null });   // not the page this tab was last on
  assert.deepEqual(entryTag(undefined, before, 'back_forward'), { prev: null });
  assert.deepEqual(entryTag(undefined, before, 'reload'), { prev: null });
  assert.deepEqual(entryTag(undefined, createTrail('/'), 'same'), { prev: null });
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

// (the ease2 test, unchanged)
```

- [ ] **Step 2: Run them and see them fail**

Run: `node --test "home/test/trail.test.mjs"`. Expected: FAIL, `trail.js` does not provide an export named `keyOf`.

- [ ] **Step 3: Implement the model in `home/trail.js` and the text in `home/content.js`**, to the Interfaces above. Rewrite the header comment (lines 1 to 7) for the new model and the `{ prev }` tag. The view (from line 136) still uses the old model until Task 2; the homepage's trail is broken in between.

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass (`repo.test.mjs` also walks the new text for keyboard characters and banned words).

---

### Task 2: The homepage under the new model, with the replay

**Files:**
- Modify: `home/trail.js` (`mountTrail`), `home/app.js` (`landHere`, `start`, the `pageshow` listener, the trail comments), `home/home.css` (`.tn.fwd`, `.tl-row.fwd`, `.tl-ask`)

**Interfaces:**
- Consumes: Task 1's model.
- Produces:
  - `mountTrail({ storage, url, onMenu, k = null }) -> { land(page, { hidden = false, how = 'same' } = {}), opened(), question(), listOpen(), refreshK() }`. `land` returns nothing; it tags the browser entry itself.
  - `export function arrival() -> 'navigate' | 'reload' | 'back_forward'`: from `performance.getEntriesByType('navigation')[0].type`; anything else (missing, `'prerender'`) is `'navigate'`.

- [ ] **Step 1: Rework the view in `home/trail.js`**
  - `mountTrail` takes `url` instead of `hash`: `let model = loadTrail(storage, url)`, and `let shown = model`: the model drawn. Every draw (`sync`, `fitMax`) reads `shown`; text that depends on the question reads `model`.
  - Items carry `url`: `update` sets `nd.url`, `href = d.url` for pages and `+n`; no `fwd` class; `+n` is named `${UI.trail.earlier}, ${n}`.
  - `goTo(url)`: ignored while `pending`; `moveTo(model, url, history.state?.kl?.prev ?? null)`; `null` does nothing; `{ back }` calls `history.back()`, `{ url }` calls `location.assign(url)`; both set `pending` for 1 s as today. Bar clicks call `goTo(nd.url)`.
  - `land(page, { hidden, how })`:

```
clearTimeout(pending); pending = 0; closeList();
const before = readTrail(storage) || model;     // another page of this tab may have moved the history on
model = landed(before, page, { hidden });
const kl = history.state && history.state.kl;
const ref = document.referrer.startsWith(location.origin + '/') ? document.referrer : '';
const tag = entryTag(kl, before, how, ref);
if (tag !== kl) history.replaceState({ ...history.state, kl: tag }, '', location.href);
saveTrail(storage, model);
const first = !mounted; mounted = true;
if (first && replays(how, before) && !reducedMotion()) {
  shown = before; sync(true);                    // the history as it was before the step, at rest
  fontsReady.then(() => {                        // then the step, with the widths of the real font
    if (shown !== before) return;                // a later landing already drew the newer history
    widths.clear(); sync(true); shown = model; sync();
  });
} else { shown = model; sync(first || how === 'bfcache'); }
```

    `fontsReady` is `document.fonts ? document.fonts.ready : Promise.resolve()`.
  - `opened()`: `const was = model; model = opened(model); if (shown === was) shown = model;` then save and `sync()`.
  - The phone list: `ask.innerHTML` is the origin glyph and `<span>` with the escaped question (the glyph moves to the question row); the rows are `listItems(model, 'bar')` (newest first, the current one first with `cur` and `aria-current="page"`), each `<a class="tl-row" href="${url}" data-url="${url}">`; a row click: `closeList(!moveTo(model, url, prev))`, then `goTo(url)`.
  - Call `refreshK()` once at the end of `mountTrail`.
  - Export `arrival()` (view section).

- [ ] **Step 2: Rework `home/app.js`**
  - `trail = mountTrail({ storage: session(), url: '/' + hash0, onMenu: reopen, k: $('logo') })`.
  - `landHere({ hidden = false, how = 'same' } = {})`: `trail.land({ url: '/' + (location.hash || '#/'), ...state.view.trail }, { hidden, how })`, then `landedHash = location.hash`. No `replaceState` here any more; update its comment.
  - `start`: `landHere({ hidden: first, how: arrival() })`; the `pageshow` listener: `if (e.persisted) landHere({ how: 'bfcache' })`.

- [ ] **Step 3: `home/home.css`**: drop `.tn.fwd` and `.tl-row.fwd`; `.tl-ask` becomes `display:flex; align-items:center; gap:8px` (keeping its other rules).

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 5: Browser check, 1440 x 900, fresh tab with `localStorage['kl-loader-seen'] = '1'`** (the loader stays shut). Read the bar with `[...document.querySelectorAll('#trail .tn:not([tabindex])')].map((e) => e.textContent)` and the tag with `history.state.kl`.
  - Walk Home, AI, Tools, AI: bar `K HOME TOOLS AI`, AI current with the marker; the old AI shrank where it was while the new one grew at the end.
  - Back (lands on the Tools entry): bar `K HOME AI TOOLS`; `history.state.kl` is `{ prev: '/#/ai' }`; the AI item, clicked, is `history.back()` (`history.length` unchanged); Home, clicked, is a new entry (`history.length` + 1).
  - Reload: the same bar, settled, no motion. No console errors.
  - 360 x 740: the K opens the list: the question row with the K glyph, then the pages newest first, the current one first with the teal line.

---

### Task 3: The footer and the phone list on the CV and the portfolio, and the menu there

**Files:**
- Modify: `home/trail.js` (`mountTrail` options), `home/home.css`, `index.html`, `cv/index.html`, `cv/portfolio.html`
- Create: `home/trail.css`, `cv/history.css`, `cv/history.js`
- Test: `home/test/cv-pages.test.mjs`

**Interfaces:**
- Consumes: `mountTrail`, `arrival` (Task 2); `PAGES`, `UI` (Task 1); `openLoader` (`/loader/loader.js`); `loadData` (`/home/data.js`); `loaderChoices`, `preloadList` (`/home/views.js`); `formatRoute` (`/home/routes.js`); `markSeen` (`/home/visit.js`).
- Produces: `mountTrail({ storage, url, onMenu, k = null, style = 'bar', mount = null, phone = '(max-width: 760px)' })`. `style: 'footer'` needs `mount`, the element the footer's `nav` goes into.

- [ ] **Step 1: Screenshots of the homepage before the CSS move**: bar at rest and hovered (1440 x 900), open phone list (360 x 740), saved under `.superpowers/shots/cv-history/` (git-ignored).

- [ ] **Step 2: Write the failing page tests** (`home/test/cv-pages.test.mjs`)

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, gitFiles } from './helpers.mjs';

const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

test('the CV and the portfolio load the history; the homepage loads its shared look', () => {
  for (const p of ['cv/index.html', 'cv/portfolio.html']) {
    const html = read(p);
    assert.match(html, /<script type="module" src="\/cv\/history\.js"><\/script>/, p);
    assert.match(html, /<link rel="stylesheet" href="\/home\/trail\.css">/, p);
    assert.match(html, /<link rel="stylesheet" href="\/cv\/history\.css">/, p);
  }
  assert.match(read('index.html'), /<link rel="stylesheet" href="\/home\/trail\.css">/);
});

test('the application pages do not load the history', () => {
  const files = [...gitFiles()].filter((f) => f.startsWith('application/') && f.endsWith('.html'));
  assert.ok(files.length >= 4);
  for (const f of files) assert.doesNotMatch(read(f), /history\.(js|css)|trail\.(js|css)/, f);
});
```

Run: `node --test "home/test/cv-pages.test.mjs"`. Expected: FAIL on the first test.

- [ ] **Step 3: The footer style in `home/trail.js`**
  - `footer = style === 'footer'`: the `nav` gets class `trail footer` and goes into `mount`; the bar style keeps today's place. The phone list's query is `matchMedia(phone)`.
  - The items: `footerItems(shown)` (no `fitMax`); the list's rows `listItems(model, style)`.
  - `layout()` in the footer: left-anchored from 0, each next item at the previous one's right edge plus `o * (4 + 6 * hv + (prev is the K ? 6 : 0))`; nothing current, so no 12. A new item grows out of the right edge of the one before it (the K) in both styles; with none before it, from `TW` (bar) or `0` (footer).
  - `draw()` in the footer: the `.shape` group's opacity is `min(1, 1.25 * O.o)` (the bar's stays 1); `.hit` spans from `-HIT` to the last item's right edge `+ HIT`; no count transform and no `--trail-w`. The marker draws only for a current item, so never here.
  - A `back` item's markup (bar item and list row) is a drawn chevron and the label: `CHEVRON = '<svg class="chev" viewBox="0 0 6 10" aria-hidden="true" focusable="false"><path d="M5 1 1 5l4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'`. Its accessible name and title are the item's `name` ("Back to How I work with AI"); the K's stay the question.

- [ ] **Step 4: The shared look, `home/trail.css`** (linked by `index.html` before `/home/home.css`). Move these out of `home/home.css`, with literal colors instead of its variables: `.trail > svg` (width `100%` instead of 900px), `.trail .hit`, `.trail .shape`, `.trail .pills, .trail .necks`, `.trail .mark`, `.trail ol`, `.trail li`, `.tn`, `.tn span, .trail .meas`, `.tn.cur`, `.tn.more`, `.kg`, `.trail .meas`; and from the phone block the list's look (not its place): the `.trail-list` box (padding, white, radius, shadow, `overflow-y`, `overscroll-behavior`), `.tl-ask`, `.trail-list ol`, `.tl-row`, `.tl-row span`, `.tl-row.cur`, `.tl-row.cur span`. Add what the CV lacks and the homepage's reset gave: `.tn`, `.tl-ask` and `.tl-row` get `margin:0; padding:0` (`.tl-ask` keeps `0 18px`), `border:0; background:none; font:inherit; text-decoration:none; cursor:pointer`; `.trail ol, .trail-list ol` get `margin` and `padding` 0 (`.trail-list ol` keeps `0 18px`). `.chev { width:6px; height:10px; flex:none; display:block; }`. Reduced motion: `.tn { transition:none !important; }`. `home.css` keeps `.trail`'s place, `.trail-list { display:none }` and the phone block's place (`display`, `position`, `top`, `left`, `right`, `z-index`, `max-height`).

- [ ] **Step 5: The CV's place for them, `cv/history.css`** (spec 5.1, 6, 10):
  - `.sidebar-nav.has-history { padding-block-end: 0; }`
  - `.cv-history { flex: none; margin-top: auto; position: relative; height: 82px; border-top: 1px solid var(--color-border-light); }` (the footer follows the navigation when the window is short).
  - `.cv-history .trail { position: absolute; left: 0; bottom: 24px; width: 100%; height: 34px; pointer-events: none; }`
  - The CV's link colors stay out: `.cv-history .tn, .cv-history .tn:hover, .trail-list .tl-row, .trail-list .tl-row:hover { color: #586069; }` and `.trail-list .tl-row.cur { color: #1a1f24; }`. Focus: `.cv-history .tn:focus-visible, .trail-list :focus-visible { box-shadow: none; outline: 2px solid var(--color-accent); outline-offset: 2px; }`.
  - The list: `.trail-list { display: none; }` and, under `@media not all and (min-width: 62em)`, `.trail-list:not([hidden]) { display: block; position: fixed; top: var(--layout-header-height-mobile); left: 12px; right: 12px; z-index: calc(var(--z-index-sticky) - 1); max-height: calc(100dvh - var(--layout-header-height-mobile) - 24px); }` and `.mobile-header .brand-logo[aria-expanded="true"] { color: var(--color-accent); }`.
  - `@media print { .cv-history, .trail-list { display: none !important; } }`

- [ ] **Step 6: `cv/history.js`** (module), loaded at the end of `<body>` in both pages as `<script type="module" src="/cv/history.js"></script>`, with `<link rel="stylesheet" href="/home/trail.css">` and `<link rel="stylesheet" href="/cv/history.css">` after `style.css` in their heads.
  - The page: the portfolio when `body.page-portfolio`, with `url: location.pathname` and `PAGES.portfolio`; else `url: '/cv/'` and `PAGES.cv`.
  - Mount: a `div.cv-history` appended to `.sidebar-nav` (after its `nav`; the sidebar gets `has-history`); `mountTrail({ storage, url, onMenu: openMenu, k: document.querySelector('.mobile-header .brand-logo'), style: 'footer', mount, phone: 'not all and (min-width: 62em)' })`; `sessionStorage` and `localStorage` through guards that return `null` where reading them throws (as in `app.js`).
  - Land: `trail.land(page, { how: arrival() })`; on `pageshow` with `persisted`, `trail.land(page, { how: 'bfcache' })`.
  - The menu: once the page is idle (`requestIdleCallback`, else `setTimeout(..., 1)`), start one shared promise of the loader, the views, the routes, `visit.js` and `loadData()`; on failure it resets so the next click tries again (and warns). `openMenu()`: ignored while `opening` or while a `.kl-loader` is in the page; awaits the promise; `openLoader({ choices: loaderChoices(data), preload: preloadList(data), firstVisit: false, question: trail.question(), onPick, onSkip })`; then `trail.opened()` and `markSeen(local)`. `onPick(id)` remembers `'/' + formatRoute({ branch: id, child: null, page: null })` and returns `null` (the loader then fades, spec 9); `onSkip()` remembers `'/#/'` and returns `null`. `handle.done.then(() => { if (next) location.assign(next); })`.

- [ ] **Step 7: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 8: Browser check**
  - The homepage against Step 1's screenshots: the same bar, hover and phone list (only the glyph moved to the question row in Task 2).
  - 1440 x 900, fresh tab: Home, AI, then the CV's link (About me, Read my CV): the footer at the sidebar's foot, a hairline above it, the row 24 px above the bottom edge; at rest only the K and `< AI` on the sidebar's surface; `< AI` grew out of the K's right edge on arrival. Hover 120 ms: the white bar fades in and parts; leave 500 ms: it flows back and fades. Compare with `...-reference-footer.html#v=2`.
  - Portfolio and back to Resume: nothing in the footer moves. `< AI` clicked: Back (`history.length` unchanged); the homepage shows CV and Portfolio once each, settled when it came from the bfcache (a `pageshow` log says `persisted`), replaying the step from `CV` to `AI` when it did not (Review Focus 1).
  - Long way back (Review Focus 4): from a project such as Parametric Bench Configurator to the CV; with the pointer on the way back and the bar fully parted, `document.querySelector('.cv-history .trail').getBoundingClientRect()` and the items stay inside the sidebar; `.sidebar-nav` has no horizontal scroll (`scrollWidth === clientWidth`).
  - A fresh tab on `/cv/`: only the link glyph; its menu asks "What brings you here?"; after it, `localStorage['kl-loader-seen']` is set and `/` does not open the loader on its own.
  - The K: the loader fades in over the CV with the four choices and their pictures; a pick lands on that branch (`/#/photography`) as a new entry, the homepage replaying the step; Esc lands on Home. A double click on the K opens one loader (Review Focus 5); with the network throttled to Slow 3G and a click before the data is in, the loader opens once it is.
  - 900 x 700 and 360 x 740: the logo opens the list under the top bar (the question with the glyph, then `< AI`), closes on the logo, a tap outside and Esc; nothing shows while it is closed. No console errors.

---

### Task 4: Section links, the top K, and the portfolio's filter keep the history clean

**Files:**
- Modify: `cv/history.js`, `cv/history.css`, `cv/index.html`, `cv/portfolio.html`, `cv/portfolio.js:471`
- Test: `home/test/cv-pages.test.mjs`

**Interfaces:**
- Consumes: Task 3's `cv/history.js`.

- [ ] **Step 1: Write the failing tests** (append to `home/test/cv-pages.test.mjs`)

```js
test('the top K goes to the homepage; the phone logo falls back to it', () => {
  for (const p of ['cv/index.html', 'cv/portfolio.html']) {
    const logos = [...read(p).matchAll(/<a href="([^"]*)" class="brand-logo" aria-label="([^"]*)"/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(logos, [['/', 'Home'], ['/', 'Home']], p);
  }
});

test('the portfolio filter keeps the history entry tag', () => {
  const js = read('cv/portfolio.js');
  assert.doesNotMatch(js, /replaceState\(null/);
  assert.match(js, /replaceState\(history\.state,/);
});
```

Run: `node --test "home/test/cv-pages.test.mjs"`. Expected: FAIL on both.

- [ ] **Step 2: The HTML and the filter**: both `.brand-logo` links in both pages become `href="/" ... aria-label="Home"` (the sidebar's top K goes to the homepage; the phone logo is the list's button once `mountTrail` runs, a link home without it). `cv/portfolio.js:471`: `history.replaceState(history.state, '', ...)`.

- [ ] **Step 3: Section links in `cv/history.js`**: a click (no modifier, main button) on `.main-nav a[href^="#"]` whose target exists: `preventDefault()`, `target.scrollIntoView({ block: 'start' })` (the CSS `scroll-behavior` decides smooth or not, as for the native jump), `tabindex="-1"` on the target if it has none, `target.focus({ preventScroll: true })`, and on the CV only (`body.page-resume`) `history.replaceState(history.state, '', a.hash)` (the portfolio keeps its filter in the hash). `cv/history.css`: `main [tabindex="-1"]:focus-visible { box-shadow: none; }`.

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 5: Browser check**: on the CV, Summary, Experience, Skills from the sidebar: the page scrolls, the hash follows, `history.length` stays; Back leaves the CV. The top K opens `/`. On the portfolio: a filter, then the CV, then Back: `history.state.kl` is still an object with its `prev` (Review Focus 2) and `< AI` still steps Back.

---

### Task 5: Verify against the spec

**Files:** none changed unless a check fails.

- [ ] **Step 1: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 2: The spec's section 14 walk** at 1440 x 900, 1093 x 614 and 360 x 740 in a fresh tab: Home, AI, a project, the CV pill, Portfolio, Resume, the footer's way back, Back, Forward. No page listed twice; the current page always newest; each step replays once on its new page; a reload shows the same history, settled.

- [ ] **Step 3: Print and the application pages**: print preview of `/cv/` and the portfolio shows no footer and no list; `/application/herzog-de-meuron/cv.html` and `portfolio.html` look and print as before (no footer, no list, no new requests in the network panel).

- [ ] **Step 4: Reduced motion** (emulated): no replay, no fade, the bar never parts; **keyboard only**: Tab reaches the footer after the sidebar's links, focus opens the bar with the teal ring, Enter on the K opens the loader, on the way back follows it; **accessibility snapshot** of the footer (`nav` "History", button named by the question, link "Back to ...") and of the phone list (logo `aria-expanded`, `aria-controls="trail-list"`, focus into the list and back to the logo); no console errors anywhere.

- [ ] **Step 5: Report to Kees**: what was built, what each check showed, the spec's three open questions with the defaults applied, and anything deferred. No commit unless he asks.

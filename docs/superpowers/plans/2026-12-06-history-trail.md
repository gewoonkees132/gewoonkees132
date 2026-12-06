# History trail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (inline, Kees's choice: "leanly build with minimal subagents only where it makes sense"). One subagent only: the code review in Task 6. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the key hints at the bottom right of keesleemeijer.com with a history trail of this visit (a straight bar that parts into liquid pills on hover, tied to the browser's Back and Forward), open the loader from it as the menu with the revisit question, and give phones the same history as a list behind the K.

**Architecture:** One new module, `home/trail.js`: a pure model (entries of this tab's history, the five-page window with `+n`, labels, the history move for a click, sessionStorage) with node tests, and a view (`mountTrail`) that draws the desktop bar as one SVG shape behind real links, with its own small animation loop ported from the approved mockup, plus the phone list. `home/app.js` tells the trail about every landing and tags each history entry with the trail's id in `history.state.kl`. The loader gains one option, `question`.

**Tech Stack:** Plain HTML, CSS, ES modules, no build step, no dependencies. Tests: `node:test` and `node:assert/strict`. Browser checks: Chromium (chrome-devtools MCP; headless Edge through `.superpowers/shots/trail/cdp.mjs` for frame sheets).

**Spec:** `docs/superpowers/specs/2026-12-06-history-trail-design.md` (read it in full first) and the approved mockup `docs/superpowers/specs/2026-12-06-history-trail-reference.html`, whose numbers are the spec wherever the doc does not restate them.

## Global Constraints

- Work in `C:\Users\kees_\.t3\worktrees\gewoonkees132\t3-0b4b6721-f6560e91651c4b9f`, branch `t3/page-transition-history-loader`.
- Do not commit, push, stash or open a PR unless Kees asks. Leave changes in the working tree.
- No build step, no npm packages, no second animation runtime. Tests use `node:test` only.
- Run tests with the glob form: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"` (the directory form fails on Node 26).
- The loader's behavior does not change. Its one change is the `question` option (default "What brings you here?").
- Page transitions (the drill-down zoom, the 0.2 s fade) are not touched: they are the next, separate design (spec section 10).
- All visible text comes from `home/content.js`; `index.html`'s static copy matches it (static-home test). Voice (`C:\Users\kees_\acquisition\voice.md`): keyboard characters only, no em dash, American spelling, an ellipsis is three periods `...`.
- Palette (round 10): bg `#f7f8f9`, ink `#1a1f24`, muted `#6b7480`, labels `#586069`, ahead `#9aa2ab`, lines `#e1e4e8`, cards `#ffffff`, teal `#0E8192`; Nunito; shadows `rgba(20,30,40,...)`.
- Build only the mockup's settings "The whole bar parts", "Slides", "1 s". Port its code with those fixed: no `S.hover`, `S.move`, `S.speed` branches, no stretch or draw code.
- Motion (spec 5.4): every edge on the reference `ease2` (two critically damped stages), omega `9 / T` with `T = 1` s; hover omega `9 / 1.3`; nothing overshoots or bounces. At rest the bar is straight; it morphs only on hover or keyboard focus.
- Checks are Chromium only. Serve: `node application/serve.mjs 8787`. A first visit: clear `sessionStorage` and the `localStorage` key `kl-loader-seen`.

## Review Focus

1. **A history move between two entries with the same hash** (a trail click from a later Home to an earlier Home): no `hashchange` fires, yet the trail's current item must move to the clicked one. Pinned in Task 4 (the `popstate` handler and its browser check).
2. **Two trail clicks in quick succession**: the second `history.go(n)` would be computed from a current item that has not moved yet and land on a page the trail does not point at. A click while a move is pending is ignored. Pinned in Task 4 (browser check).
3. **Leaving the site's document and coming back** (the CV pill after stepping back, then Back; or the homepage typed into the address bar while on the CV): the browser dropped the pages ahead, or holds an entry the trail does not know, so a `history.go(n)` would land on the CV. Coming back drops the pages ahead (a reload keeps them), and a click across an entry that came in from outside navigates to the page as a new entry instead. Pinned in Task 2 (the `fresh` and `gap` tests).
4. **A narrow desktop window** (1093 x 614) on Photography ("69 items, screen 1 of 9") after a long walk with long labels: caption, count and trail never overlap or wrap; the trail folds more pages into `+n`, keeping the K and the current page. Pinned in Task 2 (`windowOf` with a smaller max) and Task 4 (browser check).
5. **sessionStorage blocked or holding something unreadable**: the trail works for the document, nothing throws. Pinned in Task 2 (`loadTrail`/`saveTrail` tests).

## Files

- Create `home/trail.js`: model (pure exports, Task 2) and view (`mountTrail`, Tasks 4 and 5).
- Create `home/test/trail.test.mjs`.
- Modify `loader/loader.js`, `loader/test/loader.test.mjs` (Task 1).
- Modify `home/content.js`, `home/views.js`, `home/visit.js`, `home/test/views.test.mjs` (Task 2).
- Modify `index.html`, `home/render.js`, `home/test/static-home.test.mjs` (Task 3; `render.js` again in Task 5).
- Modify `home/app.js`, `home/home.css` (Tasks 4 and 5).

---

### Task 1: The loader asks a given question

**Files:**
- Modify: `loader/loader.js` (header comment lines 4 to 8, `TEXT` line 45, `build()` line 181)
- Test: `loader/test/loader.test.mjs`

**Interfaces:**
- Produces: `openLoader({ ..., question?: string })`; `export function loaderText(options) -> { kicker: string, question: string, skip: string }`.

- [ ] **Step 1: Write the failing test** (add `loaderText` to the import from `../loader.js`)

```js
test('the question: "What brings you here?" by default, the given one when set', () => {
  assert.equal(loaderText({}).question, 'What brings you here?');
  assert.equal(loaderText({ question: 'What do you want to see next?' }).question, 'What do you want to see next?');
  for (const q of [undefined, null, '', '   ', 42]) assert.equal(loaderText({ question: q }).question, 'What brings you here?', String(q));
  assert.equal(loaderText({}).kicker, 'Kees Leemeijer');
  assert.equal(loaderText({}).skip, 'Skip, show me everything');
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `node --test "loader/test/*.test.mjs"`. Expected: FAIL, `loader.js` does not provide an export named `loaderText`.

- [ ] **Step 3: Implement `loaderText(options)` in `loader/loader.js`**

A non-empty string `question` (after trim) replaces `TEXT.question`; anything else keeps the default. The `Loader` constructor stores `this.text = loaderText(o)`; `build()` writes the question into `h2.kl-q` with `textContent` (never parsed as HTML). Add `question` to the header comment's option list: "the heading; default 'What brings you here?'".

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

---

### Task 2: Text and the trail model

**Files:**
- Modify: `home/content.js`, `home/views.js` (`finish` and the view builders), `home/visit.js`
- Create: `home/trail.js` (model part)
- Test: `home/test/trail.test.mjs` (new), `home/test/views.test.mjs`

**Interfaces:**
- Consumes: `UI.home` ('Home'), `shortTitle` (`home/data.js`).
- Produces:
  - `content.js`: `BRANCHES[i].short` ('Photography', 'AI', 'Websites', 'Tools', 'About me'); `UI.ask = { first: 'What brings you here?', next: 'What do you want to see next?' }`; `UI.trail = { label: 'History', earlier: 'Earlier pages', later: 'Later pages' }`. (`UI.loaderPill` and `UI.keys` go in Task 3.)
  - `visit.js`: `export function isHome(hash) -> boolean` (the existing `HOME` list; `isFirstVisit` uses it).
  - Every View gains `trail: { label: string, name: string }`: Home `{ UI.home, UI.home }`; a branch (Photography without a theme, AI, Websites, Tools, About) `{ b.short, b.label }`; a theme `{ category, category }`; a project `{ shortTitle(p.title), p.title }`.
  - `home/trail.js`, the model. A model is `{ v: 1, origin: 'k' | 'link', asked: boolean, seq: number, cur: number, entries: Entry[] }` with `Entry = { id: string, hash: string, label: string, name: string, hidden: boolean, gap: boolean }`. Pure functions return a new model and never mutate their argument:
    - `export const KEY = 'kl-trail', MAX = 5, CUT = 20;`
    - `cut(label: string, max = CUT) -> string`
    - `createTrail(hash: string) -> Model`: origin `'k'` when `isHome(hash)`, else `'link'`; `asked = origin === 'k'`; `seq 0`, `cur -1`, `entries []`.
    - `landed(model, { id?, hash, label, name }, { hidden = false, fresh = false } = {}) -> { model, id }`. `fresh` is `false` (a landing inside the same document), `'reload'`, or `'other'` (the document was entered from another one: a link, Back or Forward, a bfcache restore). An `id` found in `entries` makes that entry current (its hash, label, name and `hidden` refreshed from the call), and with `fresh === 'other'` the entries after it are dropped. Otherwise the entries after `cur` are dropped and a new entry appended with the given `id`, or `'e' + (seq + 1)` (and `seq + 1`) when there is none; its `gap` is `!!fresh && entries.length > 0`. Returns the id to tag `history.state.kl` with.
    - `opened(model) -> Model`: `asked = true`.
    - `question(model) -> string`: `asked ? UI.ask.next : UI.ask.first`.
    - `items(model) -> [{ id, index, hash, label, name, current, ahead, first }]`: entries not hidden, `index` = entry index, `label` = `cut(entry.label)`, `current` = `index === cur`, `ahead` = `index > cur`, `first` on the first visible one.
    - `windowOf(count, cur, max = MAX) -> { start, end, before, after }`: `start = max(0, min(cur, count - max))`, `end = min(count, start + max)`, `before = start`, `after = count - end`.
    - `barItems(model, max = MAX) -> Bar[]`: `{ key: 'origin', kind: 'origin', glyph: model.origin }`, then `{ key: 'before', kind: 'more', n, to, hash }` (to = entry index of the newest hidden earlier page), the window's pages `{ key: id, kind: 'page', label, name, hash, to: index, current, ahead }`, then `{ key: 'after', kind: 'more', n, to, hash }` (to = the oldest hidden later page). With no visible current item (the Home under the first-visit loader) the window ends at the newest item.
    - `moveTo(model, index) -> { go: number } | { hash: string } | null`: `null` for the current entry; `{ hash }` when any entry strictly after the lower index, up to and including the higher one, has `gap`; else `{ go: index - cur }` (hidden entries count as steps).
    - `loadTrail(storage, hash) -> Model`: the stored model under `KEY` when it parses and validates (`v === 1`, origin `'k'` or `'link'`, entries an array of objects with string `id` and `hash`, `cur` an integer from -1 to `entries.length - 1`), else `createTrail(hash)`; a null or throwing storage gives `createTrail(hash)`.
    - `saveTrail(storage, model) -> void`: never throws.
    - `ease2(o, k, target, dt, w)`: the reference's function, verbatim (the view uses it in Task 4; tested here because it is pure).

- [ ] **Step 1: Write the failing view test** (in `home/test/views.test.mjs`)

```js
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
```

- [ ] **Step 2: Write the failing model tests** (`home/test/trail.test.mjs`)

```js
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
```

- [ ] **Step 3: Run them and see them fail**

Run: `node --test "home/test/*.test.mjs"`. Expected: `trail.test.mjs` fails to import `../trail.js`; the views test fails on `trail` being undefined.

- [ ] **Step 4: Implement** the content, `isHome`, the views' `trail`, and the model in `home/trail.js` as the Interfaces block says.

`cut`: a label of at most `max` characters stays; a longer one keeps the text up to the last space within its first `max + 1` characters (the first `max` when there is no space), drops trailing spaces and `:,;.-`, and adds `...`. The model part of `home/trail.js` touches no DOM at import time (node imports it).

- [ ] **Step 5: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

---

### Task 3: The frame: the key hints go, the revisit question comes in

**Files:**
- Modify: `index.html` (the `.statusbar` line, the `#logo` label, the dashed pill), `home/content.js` (`UI`), `home/render.js` (`togglesHTML`, `renderView`), `home/test/static-home.test.mjs`

**Interfaces:**
- Consumes: `UI.ask` (Task 2).
- Produces: `togglesHTML(view, { still, mail, question = UI.ask.next })` writes `question` as the dashed pill's text; `renderView(view, { held, animate, question = UI.ask.next })` passes it on and labels the K on Home with it (elsewhere `UI.home`, as today). `UI.loaderPill` and `UI.keys` are removed.

- [ ] **Step 1: Change the static-home tests first**

In 'the static Home repeats content.js exactly': the pill assertion becomes `assert.ok(html.includes(`>${esc(UI.ask.next)}</button>`), 'loader pill')`. In 'the frame text in index.html repeats content.js exactly': the K's label is `UI.ask.next`, and the key-hint assertion is replaced by:

```js
  assert.ok(!/class="keys"|<kbd>/.test(html), 'no key hints');
  assert.match(html, /<div class="statusbar"><span class="count" id="count">4 items<\/span><\/div>/);
```

- [ ] **Step 2: Run and see them fail**

Run: `node --test "home/test/static-home.test.mjs"`. Expected: FAIL on the pill text, the K's label and the key hints.

- [ ] **Step 3: Implement**

`index.html`: drop the `<span class="keys">...</span>`; the pill and `#logo`'s `aria-label` read "What do you want to see next?". `content.js`: remove `loaderPill` and `keys`. `render.js`: the `question` option as above. `home.css`: remove the `.statusbar kbd` rule; `.count` turns muted (`color:var(--mute)`).

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass (including 'the static Home is the markup renderView makes for Home').

---

### Task 4: The desktop bar, tied to the browser history

**Files:**
- Modify: `home/trail.js` (add the view), `home/app.js`, `home/home.css`

**Interfaces:**
- Consumes: the model (Task 2), `openLoader`'s `question` (Task 1), `renderView`'s `question` (Task 3), `view.trail` (Task 2).
- Produces: `export function mountTrail({ storage, hash, onMenu }) -> Trail` in `home/trail.js`, with
  - `land(entry: { id?, hash, label, name }, opts?: { hidden?, fresh? }) -> string`: `landed` + `saveTrail` + redraw; returns the id to tag. Clears the pending-move guard.
  - `opened() -> void`: `opened` + save + the K's name updated.
  - `question() -> string`.
  - `listOpen() -> boolean` and `refreshK() -> void`: `false` and a no-op until Task 5.

**The bar** (port the reference's `born`, `sync`, `layout`, `ease2`, `rr`, `bridge`, `marker`, `frame`, with the picked settings fixed):

- DOM, made by `mountTrail` and inserted right after `.statusbar` (so Tab reaches it after the stage): `nav#trail.trail[aria-label=UI.trail.label]` holding `div.hit`, `svg[aria-hidden=true]` (`g.shape` with the necks path and the pills path, then the marker path) and an `ol` with one `li` (`display:contents`) per bar item. The K is a `button.tn.origin` named `question()`, showing the K glyph, or the link glyph when `origin` is `'link'` (glyph SVGs from the reference, teal). Pages and `+n` are `a.tn` with `href` = their hash; a page's accessible name and `title` are its `name`, the current page has `aria-current="page"` and class `cur`, pages ahead have class `fwd`; `+n` is named `` `${UI.trail.earlier}, ${n}` `` or `` `${UI.trail.later}, ${n}` ``. Nodes are keyed by `Bar.key`, so an item keeps its node as the window moves.
- Geometry and motion are the reference's: `H = 34`, radius 11, `PADX = 15` (the K: glyph + 12 px each side, at least 34), gaps while open `o * (4 + 12 around the current page + 6 * hv + 6 after the K)`, neck pinch `17 * (1 - gap / 36) ^ 1.35`, marker `rr(l, r - l, H - 9, 2, 1)` sliding with the cubic in-out over `T = 1` s from wherever it is, labels fading in over the last 40 % of their growth, dropped items shrinking to nothing where they are. Hover opens after 120 ms over the nav (the `.hit` margin is 14 px) and closes 500 ms after leaving; `focusin` and `focusout` do the same. Hover listeners sit on the nav, as in the reference.
- The first draw after mount (a fresh tab, a reload, the way back from the CV) places everything at rest: no growth, no slide.
- One `requestAnimationFrame` loop, running only while something moves (stop when every edge, the hover amount, the marker and the dying nodes have settled to within 0.1 px); paused while `document.hidden`; `dt` clamped to 0.033.
- Reduced motion (`matchMedia('(prefers-reduced-motion: reduce)')`, read live): no parting on hover, edges and the marker jump to their targets.
- The count rides the bar: each frame sets `#count`'s `transform` to `translateX(-(barWidth + 16)px)`, and `--trail-w` on the root element to `barWidth + 16 + countWidth`; the caption's right edge is `calc(var(--left) + var(--trail-w, 160px) + 24px)` and it gets `overflow:hidden`.
- Fit: on every sync and on resize, the bar shows the largest `max` from 5 down to 1 for which the natural width of `barItems(model, max)` plus 16 plus the count's width fits in `innerWidth - 48 - 240` (240 px kept for the caption). Measure labels in a hidden `span.meas` with the label font, cached by text.
- A plain click on a page or `+n` (no button other than the main one, no modifier key) is `preventDefault`ed and becomes `moveTo(model, to)`: `{ go }` calls `history.go(go)`, `{ hash }` sets `location.hash`, `null` does nothing. While a move is pending, further clicks are ignored (the guard clears on the next `land`, or after 1 s). A click on the K calls `onMenu()`.
- CSS (`home/home.css`): `.trail { position:fixed; right:var(--left); bottom:13px; width:900px; height:34px; z-index:20; pointer-events:none }`, the `.tn`, `.cur`, `.fwd`, `.more`, `.kg` and `.meas` rules from the reference, the site's focus ring on `.tn`, the shadow `drop-shadow(0 0 .7px rgba(20,30,40,.32)) drop-shadow(0 3px 8px rgba(20,30,40,.07))` on the shape, `.trail` added to the `body.held` rule (it shows with the chrome), `.trail { display:none }` below 760 px, and no color transitions under reduced motion.

**The wiring in `home/app.js`:**

- [ ] **Step 1: Mount the trail and land on every entry**

In `start()`, keep `const hash0 = location.hash` before anything reads it, and mount `trail = mountTrail({ storage: session(), hash: hash0, onMenu: reopen })` before the first `place()` (`session` reads `sessionStorage` like `storage` reads `localStorage`). `place()` and `land()` pass `question: trail.question()` to `renderView`. `resolveHash` canonicalizes with `history.replaceState(history.state, '', want)` so the tag survives. Then one function tells the trail where the browser is:

```js
// The entry the browser is on, told to the trail. An untagged entry gets the trail's id in history.state.kl.
let landedHash = null;
function landHere({ hidden = false, fresh = false } = {}) {
  const id = history.state && history.state.kl;
  const tag = trail.land({ id, hash: location.hash || '#/', ...state.view.trail }, { hidden, fresh });
  if (tag !== id) history.replaceState({ ...history.state, kl: tag }, '', location.href);
  landedHash = location.hash;
}
```

Call it: in `start()` after the first `place()` with `{ hidden: first, fresh }`, where `fresh` is `'reload'` when `performance.getEntriesByType('navigation')[0]?.type === 'reload'`, else `'other'` (and again plainly in the catch where the loader fails to open, so Home shows); on `pageshow` with `event.persisted` (a bfcache return) with `{ fresh: 'other' }`; in `onHash()` after `navigate(...)`; in `onPick` and `onSkip` after their history change; and on `popstate` when the hash did not change (`addEventListener('popstate', () => { if (location.hash === landedHash) landHere(); })`, the same-hash move of Review Focus 1).

- [ ] **Step 2: The loader as the menu**

`showLoader(firstVisit, question)` passes `question` to `openLoader` and calls `trail.opened()`. The first-visit open passes `UI.ask.first`; `onReopen` (the K and the pill on Home) and the trail's K (`reopen = () => { if (!loaderOpen()) showLoader(false, trail.question()); }`) pass `trail.question()`. `onPick`: when the picked branch is the page the visitor is on, `history.replaceState(history.state, '', hash)` (no second item), else `history.pushState(null, '', hash)` as today. `onSkip`: when the hash is not Home, `history.pushState(null, '', '#/')` (a new entry; on a first visit the hash is Home already, so nothing changes there).

- [ ] **Step 3: Build the bar** in `home/trail.js` and its CSS as described above.

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 5: Walk it in Chromium at 1440 x 900** (chrome-devtools MCP, `node application/serve.mjs 8787`, `kl-loader-seen` set, a fresh `sessionStorage`). Read the trail with `[...document.querySelectorAll('#trail .tn')].map((e) => (e.getAttribute('aria-current') ? '*' : '') + (e.getAttribute('aria-label') || e.textContent))` and compare with `location.hash` after every step:
  - `/#/`, then a branch, a theme, a project, Back twice, a new page: the items, the current one and the URL agree at every step; Forward and a trail click agree too; after a trail click, `history.back()` lands on the item shown before the current one.
  - Home, AI, Home (by the path), then a click on the first Home in the trail: the current item moves to it (Review Focus 1).
  - Two trail clicks 50 ms apart: the page is the first one clicked and the trail agrees (Review Focus 2).
  - A reload, and `/cv/` then `history.back()`: the same trail, drawn at rest. After stepping back, the CV pill then Back: the pages ahead are gone (Review Focus 3); the homepage typed in on the CV adds Home, and a click on an earlier item opens it as a new page. A new tab: fresh.
  - A first visit (both storages cleared) with a pick: the K and the picked branch; Back: Home appears as the first page. With a skip: the K and Home.
  - A shared-link first landing (`/#/ai/print-board`, fresh tab): the link glyph; the K is named and asks "What brings you here?"; the next opening asks "What do you want to see next?".
  - A reopen on a project page: a pick lands as a new item; a skip lands on Home as a new item; a pick of the branch you are on adds nothing.
  - 1093 x 614 on Photography after ten pages with long labels (B&L Sprinkler Inspecties, Parametric Bench Configurator): no overlap or wrapping of caption, count and trail; fewer pages and a larger `+n` (Review Focus 4).
  - Reduced motion emulated: items appear, the marker jumps, hover does not part the bar. No console errors.

- [ ] **Step 6: Frame sheets against the reference.** Give `.superpowers/shots/trail/cdp.mjs` an optional `CLIP=x,y,w,h` environment variable (its fixed clip is placed for the reference; the site's bar sits at y 953 to 987 in its 1320 x 1000 window). Then, with the same walk on both (the site from `/#/photography` to Urban, Websites, L2 with 1.3 s between steps; the reference `?still` after its own start-up), dispatch `new MouseEvent('mouseenter')` on `#trail` and shoot at `0,200,500,900,1400,2600` ms; then `mouseleave` and shoot again. Expected: at rest a straight top and bottom edge; on hover the same parting, neck shapes and timing as the reference.

---

### Task 5: Phones: the history list behind the K

**Files:**
- Modify: `home/trail.js` (the list and the K on phones), `home/render.js` (line 117), `home/app.js` (`place`, `land`, `onReopen`, `keysOff`), `home/home.css`

**Interfaces:**
- Consumes: `mountTrail` and the model (Tasks 2 and 4).
- Produces: `mountTrail({ storage, hash, onMenu, k })` where `k` is `#logo`; `listOpen()` and `refreshK()` now work.

- [ ] **Step 1: The top-left K.** `renderView` stores the K's desktop label in `logo.dataset.label` (the question on Home, `UI.home` elsewhere) instead of setting `aria-label`; `app.js` calls `trail.refreshK()` at the end of `place()` and `land()`. `refreshK()` on a phone (`max-width: 760px`) sets `role="button"`, `aria-controls="trail-list"`, `aria-expanded` and `aria-label` = `UI.trail.label`; on desktop it removes those three and sets `aria-label` from `dataset.label`. The trail calls it itself on a media change (which also closes the list) and on every open and close. A click on the K on a phone is `preventDefault`ed and toggles the list; `onReopen` ignores the K on phones (the dashed pill still opens the loader there).

- [ ] **Step 2: The list.** `section#trail-list.trail-list[aria-label=UI.trail.label][hidden]` appended to `body`: a `button` with `question()` (closes the list, then `onMenu()`), a hairline, and an `ol` of every visible item **newest first**, each an `a` with its hash, label (`cut`), name as `title` and accessible name, `aria-current="page"` and ink with a 16 x 2 px teal line under the label for the current one, `#9aa2ab` for pages ahead, and on the bottom (first) row the K or link glyph before the label. A plain tap moves like a bar click (same `moveTo`, same guard) and closes the list. Sizes: from `top:var(--top)`, `left` and `right` at `var(--left)`, white, radius `0 0 14px 14px`, the site's shadow `0 14px 34px rgba(20,30,40,.16)`, rows at least 44 px tall, labels Nunito 700 12 px, letter-spacing .14em, uppercase, `max-height:calc(100dvh - var(--top) - 24px)` with `overflow-y:auto`, `z-index` above the toggles and below the lightbox. Hidden on desktop.

- [ ] **Step 3: Open and close.** It unfolds down from under the top bar: `clip-path: inset(0 0 calc((1 - o) * 100%) 0)` with `o` eased by `ease2` at omega `9 / T` in the trail's loop (no morph; reduced motion jumps); `hidden` again once closed. Opening moves focus to the question button. It closes on a tap on the K, a `pointerdown` outside the list and the K, Esc (a capture-phase `keydown` on `document` that calls `preventDefault`, so the app's Esc does not also go up), and any `land()`; where `CloseWatcher` exists, one is created on open and destroyed on close, and its `close` closes the list. Closing by the K, outside, Esc or the CloseWatcher returns focus to the K; closing by a landing does not move focus. `app.js`: `keysOff` also returns true while `trail.listOpen()`.

- [ ] **Step 4: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 5: Check at 360 x 740** (chrome-devtools MCP, emulated touch): with the list closed nothing new takes space (screenshot against the current site); the K opens and closes the list; a tap outside and Esc close it; a tap on a page goes there and closes it; the bottom row carries the K or link glyph; the question button opens the loader; a long walk scrolls inside the list; at 1440 the list never shows and the K is a link again after resizing across 760 px. No console errors.

---

### Task 6: Verify and review

**Files:** none new; fixes go to the files above.

- [ ] **Step 1: Run all tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass, output read in full.

- [ ] **Step 2: Sweep the spec's section 14 checklist** at 1440 x 900, 1093 x 614 and 360 x 740, plus keyboard only (Tab reaches the trail after the stage, focus opens the bar, the teal ring shows, Enter on a page moves, the app's arrows, Enter, Esc and Backspace still work) and an accessibility snapshot of the bar and of the list (a `nav` named "History" with a list, the K a button with the question, pages as links with `aria-current`, the SVG hidden; on phones the K with `aria-expanded` and `aria-controls`).

- [ ] **Step 3: One code review subagent** (superpowers:requesting-code-review, the most capable model): the diff of this branch's working tree against `HEAD`, the spec and this plan, asked for correctness bugs only, with the Review Focus list as its starting points. Fix what holds up (superpowers:receiving-code-review), rerun the tests.

- [ ] **Step 4: Report to Kees** with the test output, the frame sheets, and anything skipped. No commit unless he asks.

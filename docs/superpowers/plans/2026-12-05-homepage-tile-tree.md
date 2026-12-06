# Homepage tile tree Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace keesleemeijer.com's photo-only `index.html` with a full-screen drill-down tile mosaic of Kees's work, opened by the already-built loader.

**Architecture:** One page. `index.html` holds the frame and a static Home; ES modules in `home/` turn a hash route plus the existing data (`projects.json`, `cv/project-data.js`) into a plain view object (pure, unit-tested), then render it into the mosaic (DOM). The loader (`loader/`, built and approved) is called on a first visit and hands off through `onPick` / `onSkip`, exactly as `loader/demo.html` does.

**Tech Stack:** Plain HTML, CSS, ES modules. Tests: `node --test` with Node built-ins only. Browser checks: Chromium (chrome-devtools MCP; headless Edge for frame sheets).

**Spec:** `docs/superpowers/specs/2026-12-05-homepage-tile-tree-design.md` (approved). Loader contract: `docs/superpowers/specs/2026-12-05-homepage-loader-design.md` section 7.3 and the header comment of `loader/loader.js`. Look reference (read only, never edit): `C:\Users\kees_\gewoonkees132\draft\index.html` (the spike; CSS lines 13-97 and 135-151, mosaic logic lines 233-383).

## Global Constraints

- Work in `C:\Users\kees_\.t3\worktrees\gewoonkees132\homepage-loader-0aac45f629d599fc`. Never edit anything under `C:\Users\kees_\gewoonkees132`.
- Do not commit, push or stash. Leave all changes in the working tree; the orchestrator reviews `git status` and the diff.
- No build step, no npm packages, no frameworks. Tests use `node:test` and `node:assert/strict` only.
- Do not change `loader/loader.js`, `loader/bird.js`, `loader/loader.css`. If you find a loader bug, stop and report it.
- Asset URLs are root-absolute and lowercase-`images/`: `/images/...` for photos, `/cv/images/...` for project pictures; encode each path segment with `encodeURIComponent` (file names contain spaces and an accented letter).
- Look values (spec 6.1): `--bg:#F2EEE5; --ink:#1f2328; --mute:#76736c; --line:#ddd6c8; --card:#fbf9f4; --accent:#0E8192; --gap:10px; --top:72px; --right:224px; --bottom:60px; --left:24px; --ease:cubic-bezier(.2,.7,.2,1)`. Phone (`max-width:760px`): `--top:64px; --right:12px; --left:12px; --bottom:64px; --gap:8px`. Font: Nunito 400-800 from Google Fonts (as `cv/index.html` loads it).
- All visible text comes from `home/content.js` (spec section 9), except project and photo data shown as the data holds it. Keyboard characters only, no em dash, American spelling.
- Chromium only. Local server: `node application/serve.mjs 8791` (port 8791 because `.superpowers/shots/sheet.py` expects it).
- Run all tests with `node --test home/test/ loader/test/`.

## Review Focus

1. **A deep link with odd case or an unknown part** (`#/Photography/URBAN`, `#/ai/nope`, `#/zzz`): case-insensitive routes resolve; unknown ones land on Home with the hash replaced, never a blank stage. Pinned in Task 1 (`parseRoute`) and Task 2 (`buildView` returns `null`), handled in Task 3.
2. **Heavy or failing pictures:** Home and branch tiles never load a GIF (the covers are 2.8 MB and 11.3 MB); a picture that fails keeps the tile's flat fill, no broken-image icon. Pinned in Task 2 (no `.gif` in Home or branch views) and Task 3 (`onerror` hides the img).
3. **Fast repeated navigation** (double click on a tile, Enter held, Esc during a zoom): the last navigation wins, one set of tiles, no stale zoom copy left on screen. Pinned in Task 4's browser check.
4. **Storage blocked** (private mode, `localStorage` throws): the loader shows, nothing throws. Pinned in Task 6 (`isFirstVisit` with a throwing storage).
5. **A 360 px phone with the longest path** ("KEES LEEMEIJER / HOW I WORK WITH AI / VASECREATOR"): the top bar stays one line, the path is clipped at its end, the CV pill stays visible. Pinned in Task 3's browser check.

---

### Task 1: Content, routes and asset paths

**Files:**
- Create: `home/content.js`, `home/routes.js`, `home/data.js`
- Test: `home/test/routes.test.mjs`, `home/test/repo.test.mjs`, `home/test/helpers.mjs`

**Interfaces:**
- Produces (`home/content.js`, plain data, no logic):
  - `SITE = { name:'Kees Leemeijer', title, description, email:'kees@keesleemeijer.com', cv:'/cv/', url:'https://keesleemeijer.com/' }`
  - `HOME = { kicker, heading, text, aboutPill:'About me', portrait:'images/Portraits/Kees-Leemeijer-480w.webp' }`
  - `BRANCHES`: array in Home order `photography, ai, websites, tools, about`; each `{ id, label, sub, next:[...ids of NEXT] }`; `ai`, `websites`, `tools` add `projects:[keys]`; `ai` adds `intro:{ kicker, heading, text }`; `about` adds `about:{ kicker, heading, text }` and `portrait:'images/Portraits/Kees-Leemeijer-1024w.webp'`.
  - `NEXT = { contact:{ label:'Contact', mail:true }, website:{ label:'Ask me about a website', mail:true }, cv:{ label:'Read my CV', href:'/cv/' } }`
  - `LOADER = [ { id:'photography', photos:[{ src, focus }] x3 }, { id:'ai', projects:[{ key, focus }] x3 }, { id:'websites', projects:[...] x3 }, { id:'about', pictures:[{ src, caption:'Kees Leemeijer', focus:[.5,.3] }] } ]`
  - `STILLS = ['images/vertico-slicer_toolpath-simulation.gif', 'images/vasecreator-web-platform_ui-render.gif']` (project-data paths whose `.jpg` still exists)
  - `UI = { explore:'Explore', themes:'Themes', projects:'Projects', next:'Next', all:'All', loaderPill:'What brings you here?', cv:'CV', fullScreen:'Full screen (F)', visit:'Visit the site', code:'Read the code', close:'Close', previous:'Previous', nextPhoto:'Next', path:'Path', keys:{ move:'move', open:'open', back:'back' } }`
- Produces (`home/routes.js`): `parseRoute(hash: string) -> { branch: string|null, child: string|null, page: string|null }`, `formatRoute({ branch, child, page }) -> string`
- Produces (`home/data.js`): `slug(s) -> string`, `photoSrc(src, w?) -> string`, `projectSrc(src) -> string`, `stillOf(src) -> string`, `baseOf(url) -> string`, `shortTitle(title) -> string`, `async loadData() -> { photos, projects }`
- Produces (`home/test/helpers.mjs`): `async readData() -> { photos, projects }` (fs + import, for node tests; tests use top-level `await`), `gitFiles() -> Set<string>` (NFC paths from `git -c core.quotepath=false ls-files -z`)

- [ ] **Step 1: Write `home/content.js` with the spec's exact copy**

Copy every string verbatim from spec section 9 (9.1 head, 9.2 Home, 9.3 branch texts, 9.4 next steps, 9.5 loader choices, 9.6 frame text). Picks from spec 5.1. Loader focus points:

```js
// photography: Juvenile-Robin [.47,.62], New-York-Brooklyn-bridge [.63,.45], Sagrada-Familia [.5,.5]
//   src: 'images/Animals/Kees-Leemeijer_Juvenile-Robin.webp', 'images/Urban/Kees-Leemeijer_New-York-Brooklyn-bridge.webp',
//        'images/Architecture/Kees-Leemeijer_Sagrada-Familia.webp'  (projects.json form, no width suffix)
// ai: print-board [.3,.45], ifc-sql [.36,.55], vasecreator-codesign [.62,.5]
// websites: l2-photography [.47,.45], bl-sprinkler-inspecties [.3,.4], burnout-help [.33,.35]
```

- [ ] **Step 2: Write the failing tests**

`home/test/routes.test.mjs`:

```js
test('parseRoute reads Home in every form', () => {
  for (const h of ['', '#', '#/', '#//']) assert.deepEqual(parseRoute(h), { branch:null, child:null, page:null });
});
test('parseRoute lowercases and decodes', () => {
  assert.deepEqual(parseRoute('#/Photography/URBAN'), { branch:'photography', child:'urban', page:null });
  assert.deepEqual(parseRoute('#/ai/print-board'), { branch:'ai', child:'print-board', page:null });
  assert.deepEqual(parseRoute('#/ai/page/notes'), { branch:'ai', child:null, page:'notes' });
});
test('formatRoute round-trips', () => {
  for (const h of ['#/', '#/photography', '#/photography/3dcp', '#/websites/burnout-help', '#/ai/page/notes'])
    assert.equal(formatRoute(parseRoute(h)), h);
});
test('asset helpers', () => {
  assert.equal(slug('3DCP'), '3dcp');
  assert.equal(photoSrc('images/Urban/Kees-Leemeijer_X.webp', 768), '/images/Urban/Kees-Leemeijer_X-768w.webp');
  assert.equal(projectSrc('images/mega-highrise_timber_beampacking and final structure.jpg'), '/cv/images/mega-highrise_timber_beampacking%20and%20final%20structure.jpg');
  assert.equal(stillOf('images/vertico-slicer_toolpath-simulation.gif'), 'images/vertico-slicer_toolpath-simulation.jpg');
  assert.equal(stillOf('images/print-board_value.gif'), 'images/print-board_value.gif');
  assert.equal(baseOf('/images/Urban/A-1024w.webp'), baseOf('http://x/images/Urban/A-768w.webp'));
  assert.equal(shortTitle('Print Board: AI-built Print Review'), 'Print Board');
  assert.equal(shortTitle('ifc-sql: Ask Your Building Models'), 'ifc-sql');
  assert.equal(shortTitle('Vasecreator: AI Co-design'), 'Vasecreator: AI Co-design');
  assert.equal(shortTitle('EvapMargin'), 'EvapMargin');
});
```

`shortTitle` is the draft's rule: split at the first `': '`; keep the whole title when the part after it is 14 characters or fewer, else the part before.

`home/test/repo.test.mjs`:

```js
test('every picked project exists in cv/project-data.js', ...);           // all BRANCHES[].projects and LOADER projects
test('every path content.js names exists in git with exact case', ...);   // LOADER photos (1024w variant), about portrait 1024w,
                                                                          // HOME.portrait, STILLS and their .jpg stills
test('content.js text is keyboard characters only', ...);                 // every string in the module: /^[\x20-\x7E]*$/
test('content.js text avoids the voice guide banned words', ...);
// banned (case-insensitive, whole word): delve, leverage, robust, innovative, cutting-edge, state-of-the-art, passion,
// passionate, unique, navigate, seamless, unlock, boost, empower, synergy, revolutionary, game-changing, disruptive
```

Compare paths in Unicode NFC on both sides (two photo names contain an accented letter).

- [ ] **Step 3: Run the tests to see them fail**

Run: `node --test home/test/`
Expected: FAIL (modules not found).

- [ ] **Step 4: Implement `home/routes.js`, `home/data.js`, `home/test/helpers.mjs`**

`loadData()` fetches `/projects.json` and dynamically imports `/cv/project-data.js` (`projectData`). `photoSrc(src, w)` inserts `-${w}w` before `.webp` when `w` is given and prefixes `/`. `baseOf(url)` drops origin, leading `/`, query, and a `-\d+w` suffix before the extension, then decodes.

- [ ] **Step 5: Run the tests to see them pass**

Run: `node --test home/test/ loader/test/`
Expected: all pass (loader: 11).

---

### Task 2: Views and layout (pure)

**Files:**
- Create: `home/views.js`, `home/layout.js`
- Test: `home/test/views.test.mjs`, `home/test/layout.test.mjs`, extend `home/test/repo.test.mjs`

**Interfaces:**
- Consumes: Task 1 (`content.js`, `routes.js`, `data.js`, `helpers.mjs`).
- Produces (`home/views.js`):
  - `buildView(route, data, opts?) -> View | null` with `opts = { lead?: { src, focus }, covers?: Array<{ src, focus }|null> }`
  - `allRoutes(data) -> route[]` (every valid route, for tests and checks)
  - `loaderChoices(data) -> [{ id, label, pictures:[{ src, caption, focus }] }]` (four, row order)
  - `preloadList(data) -> string[]` (the five Home covers' URLs plus the first picture of each loader choice, deduplicated, at most 12)
  - `View = { id, route, title, announce, path:[{ label, hash|null }], up: string|null, toggles:{ label, items:[{ label, hash, active }] }, loaderPill: boolean, next:[{ label, mail?:true, href?:string }], tiles: Tile[], count: number }`
  - `Tile` is one of:
    - `{ kind:'link', hash, img:{ src, focus? }, label, sub, branch? }` (branch and project tiles; label over a gradient)
    - `{ kind:'photo', img:{ src, focus? }, alt, label, sub, lightbox:{ items:[{ src, title, sub }], index } }`
    - `{ kind:'text', heading:'h1'|'h2', kicker, title, body:[string], portrait?: src, pills:[{ label, hash }], metric?:{ primary, secondary }, links:[{ label, href }] }`
- Produces (`home/layout.js`):
  - `PATTERNS` (the draft's, verbatim): `{1:['s64'],2:['s34','s34'],3:['s34','s32','s32'],4:['s24','s24','s22','s22'],5:['s24','s22','s22','s22','s22'],6:['s24','s22','s22','s22','s21','s21'],7:['s24','s22','s22','s21','s21','s21','s21'],8:['s24','s22','s21','s21','s21','s21','s21','s21']}`
  - `screens(tiles) -> Array<Array<{ tile, cls }>>` (chunks of 8, classes from `PATTERNS[chunk.length]`)
  - `nearest(rects, from, key) -> number` (index or `-1`; `rects` are `{ x, y, w, h }`; key is `ArrowLeft|ArrowRight|ArrowUp|ArrowDown`; the draft's scoring: candidates beyond 8 px in that direction, score = main-axis distance + 2 x cross-axis distance between centers)

Picture rules (spec 6.2): a photo tile uses `photoSrc(src, 768)`, except tile 0 which uses 1024; lightbox items use 1920. A project tile uses `projectSrc(stillOf(p.image))`. Gallery tiles and their lightbox items use `projectSrc(g.src)`. Loader pictures: photos at 1024 (so a picked photo matches the lead tile), projects as their tiles show them, About the 1024w portrait.

- [ ] **Step 1: Write the failing tests**

```js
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
```

`home/test/layout.test.mjs`: `screens` of 1 to 17 tiles gives chunk lengths `[n]` up to 8 then `[8, n-8]`, `[8, 8, n-16]`, classes from `PATTERNS`; `nearest` on a 2 x 2 grid of rects returns the right neighbour for each key and `-1` at the edges.

`repo.test.mjs` (extend): for every route in `allRoutes(data)`, every `img.src` and every `lightbox.items[].src` (decoded, leading `/` dropped) exists in `gitFiles()`.

- [ ] **Step 2: Run the tests to see them fail**

Run: `node --test home/test/`
Expected: FAIL (views.js, layout.js missing).

- [ ] **Step 3: Implement `home/layout.js`, then `home/views.js`**

Path: `[{ label:'Kees Leemeijer', hash:'#/' }, branch, child]`, the last crumb `hash:null`; Home's path is the one crumb. `title`: Home `SITE.title`, else `${last crumb label} | Kees Leemeijer`. `announce`: `${last crumb label}, ${count} item(s)`. Toggles: Home and About `Explore` (the five branches, About active on About); Photography `Themes` (`All` then each category in data order, hash `#/photography/${slug(category)}`); project branches `Projects` (short titles). `next` from the branch's `next` ids via `NEXT`. Photo tiles: `alt`/`label` = photo title, `sub` = category; About's portrait tile: `label:'Kees Leemeijer'`, `sub:'Portrait'`. Project text tile: `kicker: \`${subtitle}, ${year}\``, `title`, `body:[description]`, `metric`, links `url` then `repo`. Gallery tile: `label` = project title, `sub` = caption. A project without a gallery uses `[{ src:p.image, caption:p.alt }]` as its gallery (the draft's rule; the GIF plays there). About's portrait tile: `src` the 1024w portrait as named in `BRANCHES`, its lightbox item the `-1920w` file. Every `img` object is exactly `{ src, focus? }`.

- [ ] **Step 4: Run the tests to see them pass**

Run: `node --test home/test/ loader/test/`
Expected: all pass.

---

### Task 3: The page: frame, static Home, rendering, cleanup

**Files:**
- Replace: `index.html`
- Create: `home/home.css`, `home/render.js`, `home/app.js`
- Test: `home/test/static-home.test.mjs`
- Delete (exact paths, with `git rm`): `js/` (9 files), `style.css`, `fonts/inter-var.woff2`, `fonts/material-symbols.woff2`, `Images/3DCP/11.webp`, `Images/3DCP/12.webp`, `Images/3DCP/13.webp`, `Images/3DCP/16.webp`, `Images/3DCP/3.webp`, `Images/3DCP/9.webp`, `Images/Urban/8.webp`, `Images/favicon.png`, `images/favicon-{240,320,480,768,1024,1440,1920}w.webp`

**Interfaces:**
- Consumes: Task 2 (`buildView`, `screens`), Task 1 (`parseRoute`, `formatRoute`, `loadData`, content).
- Produces (`index.html` ids, used by later tasks): `#logo` (an `<a href="#/">` with the K as inline SVG, viewBox `0 0 52.16 61.46`, path from `K_ARM` in `loader/loader.js` plus `<rect width="13.44" height="61.46" rx="3.66"/>`), `#path` (`nav`, `aria-label="Path"`), `#cv`, `#fs` (`button`), `#toggles` (`nav`), `#stage` (`main`), `#caption`, `#count`, `#live` (visually hidden, `aria-live="polite"`), `#mail` (`<a hidden href="mailto:kees@keesleemeijer.com">`).
- Produces (`home/render.js`):
  - `renderView(view, { held = false, animate = true } = {}) -> { pages: HTMLElement[], tiles: HTMLElement[] }` renders chrome (path, toggles with Next and the loader pill, caption, count, title) and tiles; each tile element gets `el._tile = tile`; tile 0 gets class `lead`.
  - `reveal = { chrome(), tiles() }` (end the held state; `tiles()` re-staggers the entrance 45 ms apart, as `demo.html` does)
  - `setCaption(tile)`; `mailHref() -> string` (reads `#mail`'s current `href`)
- Produces (`home/app.js`): module entry; `go(hash)`, `show(route, opts)`, `state = { view, route }`; on start: `await loadData()`, render the current route (unknown route: `history.replaceState` to `#/` and render Home), listen to `hashchange`.

Tile markup: link tile `<a class="tile labelled s..">` with `<img alt="">` and `<div class="lab">label<small>sub</small></div>`; photo tile `<button type="button" class="tile s..">` with `<img alt="{title}">`; text tile `<article class="tile flat s..">` with kicker, `<h1>` or `<h2>`, paragraphs, optional round portrait (`.me`), metric, pills and links (external links `target="_blank" rel="noopener"`). Images: `loading="lazy"` past the first screen, `decoding="async"`, `draggable="false"`, `object-position` from `focus` as percentages, `onerror` hides the img (the tile's flat fill shows). Next pills: `<a class="pill ext">`; mail pills take `href` from `mailHref()` and read it again on click. The loader pill on Home: `<button type="button" class="pill ext" data-act="loader">`. The last crumb carries `aria-current="page"`, the active toggle pill `aria-current="true"`. On Home the K link is plain `#/`; Task 6 adds the reopen.

- [ ] **Step 1: Write the failing test `home/test/static-home.test.mjs`**

```js
test('index.html head carries the spec head', () => {
  // <title> === SITE.title; meta description === SITE.description; canonical === SITE.url;
  // og:title, og:description, og:image (absolute portrait URL), og:url; one JSON-LD Person with name, url,
  // jobTitle 'Computational Design & Fabrication Engineer', address locality 'Rotterdam',
  // sameAs ['https://www.linkedin.com/in/kees-leemeijer-5ab76611a/']; icon '/cv/favicon.svg'; no robots noindex.
});
test('the static Home repeats content.js exactly', () => {
  // HOME.kicker, HOME.heading (in an <h1>), HOME.text, HOME.aboutPill; each BRANCHES label and sub except About's sub;
  // links '#/photography', '#/ai', '#/websites', '#/tools', '#/about'; UI.loaderPill.
});
test('index.html is keyboard characters only and references no removed file', () => {
  // /^[\x00-\x7F]*$/ on the file; no 'js/app.js', 'style.css', 'fonts/', 'Images/', 'favicon.png'.
});
test('every local src and href in index.html exists with exact case', () => {
  // root-relative paths (decoded, leading '/' dropped) are in gitFiles() or exist on disk under home/.
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `node --test home/test/static-home.test.mjs`
Expected: FAIL (old `index.html`).

- [ ] **Step 3: Write `index.html` and `home/home.css`**

`index.html`: head per the test, Google Fonts Nunito `wght@400;500;600;700;800&display=swap`, `<link rel="preload" href="/projects.json" as="fetch" crossorigin>`, `home/home.css`, then the frame (ids above) with the static Home inside `#stage` as one `<section class="page" data-static>` whose markup equals what `renderView` makes for Home (same classes, Home cover URLs from `buildView`), and `<script type="module" src="/home/app.js">`. The static tiles carry class `static` (no entrance animation). The status bar's key hints: `<kbd>Arrows</kbd> move <kbd>Enter</kbd> open <kbd>Esc</kbd> back`.

`home/home.css`: the draft's CSS (lines 13-97 and 135-151) without `.draft-flag` and the draft's loader styles, plus: the held state from `loader/demo.html` lines 62-66; `.tile.static { animation:none }`; `.sr` visually hidden; phone top bar 64 px via `--top`; on phones hide `#fs`, caption, key hints and count; `.tile.flat` on phones spans 2 columns; `.path` `min-width:0` so it clips instead of pushing the CV pill; `@media (prefers-reduced-motion: reduce)` turns off `tileIn`, `drift`, `crumbIn`, `pillIn` and the transitions.

- [ ] **Step 4: Implement `home/render.js` and `home/app.js`**

The first render after load uses `animate:false` (the static Home is replaced without a second entrance).

- [ ] **Step 5: Remove the old homepage's files**

Run: `git rm -q -- <each path in the Files list above>` with full paths (no directory pathspecs on `Images`, since `core.ignorecase` is true).
Then run: `git ls-files | grep -c '^images/'`
Expected: `634` (641 before, minus the 7 favicon variants). And `git ls-files Images js fonts style.css` prints nothing.

- [ ] **Step 6: Run the tests**

Run: `node --test home/test/ loader/test/`
Expected: all pass.

- [ ] **Step 7: Browser check (chrome-devtools, server on 8791)**

At 1440 x 900 and at 360 x 740, open each of: `/`, `/#/photography`, `/#/photography/3dcp`, `/#/ai`, `/#/ai/vasecreator-codesign`, `/#/websites/burnout-help`, `/#/tools/vertico-slicer`, `/#/about`, `/#/Photography/URBAN`, `/#/zzz`.
Expected: each renders its tiles and chrome; `/#/zzz` ends on Home with the hash `#/`; the console has no errors; the network shows no failed request (`list_network_requests`); at 360 px on `/#/ai/vasecreator-codesign` the top bar is one line and the CV pill is fully visible. Clicking tiles and crumbs navigates (no animation yet).
---

### Task 4: Focus, keys and transitions

**Files:**
- Create: `home/focus.js`
- Modify: `home/app.js`, `home/render.js`, `home/home.css`

**Interfaces:**
- Consumes: Task 3 (`renderView`, `state`, the DOM ids), Task 2 (`nearest`).
- Produces (`home/focus.js`): `setFocus(el, { quiet = false } = {})` (visual focus: `.focus` class, `#stage.has-focus`, caption; scrolls another screen into view unless `quiet`), `moveFocus(key)` (spatial, moves real focus with `el.focus({ preventScroll:true })` and the visual focus), `focusFirst()`.
- Produces (`home/app.js`): `go(hash, { from })` where `from` is the clicked tile element (zoom source); `loaderOpen()` guard used by Task 6 (returns `!!document.querySelector('.kl-loader')`).

Behavior (spec 6.2, 10):
- Hover and `focusin` move the visual focus; arrow keys move real focus among the picture tiles (`nearest` over the rects of link and photo tiles; text tiles are reached with Tab, as in the draft).
- Esc or Backspace goes to `view.up` (nothing on Home). F toggles full screen when no modifier key is held and the viewport is wider than 760 px. All global keys are ignored while `loaderOpen()`, while the lightbox is open (Task 5), and when a modifier key is held.
- Drill down from a tile with a picture: a fixed copy of the picture (`.zoom`) grows from the tile's rect to the stage's rect over 0.5 s with `--ease`, the old tiles fade (`.stage.leaving`), then the new view renders and the copy fades out. Up, crumbs, toggles and back: fade out 0.2 s, then render. Reduced motion: render at once, no copy.
- A navigation token: each `go` takes a new token; a render or zoom step whose token is stale stops and removes its copy.
- After a navigation (not the first render): `focusFirst()` and set `#live` to `view.announce`.
- Count: `"{n} items, screen {k} of {m}"` when there is more than one screen, updated on scroll; `"{n} item"` / `"{n} items"` otherwise.

- [ ] **Step 1: Browser check of keyboard only (chrome-devtools, 1440 x 900, `/#/`)**

Using only `press_key`: Tab reaches the K, the crumbs, the CV pill, the full-screen button, the toggles and every tile with a visible teal ring; arrows move between Home's picture tiles spatially (ArrowRight from Photography focuses Websites I built, ArrowRight from Websites I built focuses Tools I built); Enter on How I work with AI opens it; Esc returns to Home; on `/#/photography` ArrowDown from the last row of screen 1 scrolls screen 2 into view and the count reads `69 items, screen 2 of 9`.
Expected: all as described; `#live` holds `How I work with AI, 4 items` after the Enter.

- [ ] **Step 2: Browser check of fast navigation**

On `/#/` double-click the Websites tile quickly, then press Esc during the zoom; then hold Enter on a tile for 1 s.
Expected (after 1 s settles): exactly one set of `.page` sections for the current route, no `.zoom` element in the DOM, the hash matches the shown view, no console errors.

- [ ] **Step 3: Reduced motion check**

`emulate` `prefers-reduced-motion: reduce`, navigate Home > Websites > a project > Esc.
Expected: no `.zoom` element ever appears, tiles have no running animations (`document.getAnimations().length === 0` after each step).

---

### Task 5: The lightbox

**Files:**
- Create: `home/lightbox.js`
- Modify: `home/app.js`, `home/home.css`

**Interfaces:**
- Consumes: photo tiles' `tile.lightbox = { items, index }` (Task 2), Task 4's global key guard.
- Produces (`home/lightbox.js`): `openLightbox(items, index, returnTo)`, `closeLightbox()`, `isLightboxOpen() -> boolean`.

Behavior (spec 5.3, 9.6, 10): a modal dialog (`role="dialog"`, `aria-modal="true"`, `aria-label` = the item title) over the page with the draft's lightbox look (draft CSS lines 82-94); buttons `Close`, `Previous`, `Next`; caption `<b>{title}</b><span>{i} of {n}. {sub}</span>`; the image `alt` = title. Esc closes, Left and Right step (wrapping), Tab stays inside the dialog, the rest of the page is `inert` while open, focus returns to `returnTo` on close. A click on the backdrop closes it. Opening a photo tile (click, Enter, Space) opens it; the route does not change.

- [ ] **Step 1: Browser check**

On `/#/photography/urban`: Enter on the third tile opens the lightbox showing `3 of {n}. Urban`; ArrowRight shows 4; Tab cycles only Close, Previous, Next; Esc closes and focus is back on the third tile; the hash never changed; then Esc goes up to `#/photography` (the lightbox took the first Esc only). On `/#/ai/ifc-sql`, a gallery tile opens with the project's captions as `sub`. Accessibility snapshot while open shows the dialog and nothing else interactive.
Expected: all as described, no console errors.

---

### Task 6: The loader on the homepage

**Files:**
- Create: `home/visit.js`, `home/sim.js`
- Modify: `home/app.js`, `index.html` (inline head script), `home/home.css`, `loader/demo.html` (its `Images/` paths only)
- Test: `home/test/visit.test.mjs`

**Interfaces:**
- Consumes: `openLoader` from `/loader/loader.js` (contract in its header comment), Task 2 (`buildView`, `loaderChoices`, `preloadList`), Task 3 (`renderView`, `reveal`), Task 4 (`setFocus`, `loaderOpen`).
- Produces (`home/visit.js`): `KEY = 'kl-loader-seen'`, `isFirstVisit(hash, storage) -> boolean` (true when the route is Home and the key is unset, or when storage throws), `markSeen(storage)` (never throws).
- Produces (`home/sim.js`): `runSim(handle, params: URLSearchParams)`, a port of `loader/demo.html` lines 223-249 (same query keys).

Behavior (spec 7, 8):
- Inline head script in `index.html`, before any stylesheet: when `isFirstVisit` logic says yes (same key, same rule, inlined; the hash counts as Home when it is empty, `#` or `#/`), add class `kl-first` to `<html>` and remove it after 3 s as a safety net. CSS: `html.kl-first body > :not(.kl-loader) { visibility:hidden }` with `html.kl-first { background:#F2EEE5 }`.
- `app.js` start: `await loadData()`, render the route; then, if `?sim` is present or `isFirstVisit(location.hash, localStorage)`, call `markSeen` and `openLoader({ choices:loaderChoices(data), firstVisit:!params.has('visit'), preload:preloadList(data), onPick, onSkip, reducedMotion:params.has('rm') ? true : undefined, manualClock:params.has('sim') })`, then remove `kl-first`. With `?sim`, add class `sim` to `<html>` (CSS: animations 1 ms, no transitions, as `demo.html` line 80) and `import('./sim.js')` to run it.
- `onPick(id, picture)`: `view = buildView({ branch:id, child:null, page:null }, data, { lead:picture })`; `renderView(view, { held:true })`; `setFocus(tiles[0], { quiet:true })`; `history.pushState(null, '', '#/' + id)` and update `state` without a second render; return `{ firstTile:tiles[0], logo:#logo, path:#path, revealChrome:reveal.chrome, revealTiles:reveal.tiles }`.
- `onSkip(pictures)`: Home with `{ covers:pictures }`, held; `history.replaceState` to `#/` if needed; return `{ tiles:[tiles[0], tiles[2], tiles[3], null], logo, path, revealChrome, revealTiles }`.
- Reopen: on Home, a click on `#logo` or on the `What brings you here?` pill calls `openLoader` with `firstVisit:false` (preventDefault on the K). On other views the K is a plain link to `#/`. The K's `aria-label` is `What brings you here?` on Home and `Home` elsewhere.
- `loader/demo.html`: replace its six `Images/` path prefixes with `images/` (the files are under lowercase `images/` in git). Nothing else in `loader/` changes.

- [ ] **Step 1: Write the failing test `home/test/visit.test.mjs`**

```js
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
```

- [ ] **Step 2: Run it to see it fail, implement `home/visit.js`, run it to see it pass**

Run: `node --test home/test/visit.test.mjs`
Expected: FAIL, then PASS.

- [ ] **Step 3: Implement the rest (head script, `app.js` wiring, `sim.js`, demo paths)**

- [ ] **Step 4: Run all tests**

Run: `node --test home/test/ loader/test/`
Expected: all pass (loader: 11).

- [ ] **Step 5: Live check (chrome-devtools, 1440 x 900, then 360 x 740)**

Clear `localStorage`, open `/`: the loader covers the page with no flash of Home; pick How I work with AI by click: the picture lands in the first tile of `#/ai`, focus is on that tile, the branch name is announced, Back returns Home. Reload `/`: no loader. Click the K on Home: the loader reopens; press Esc: it skips to Home. Open `/#/websites` with storage cleared: no loader. Repeat at 360 x 740 with a tap on the open picture. Console: no errors.
Expected: all as described.

- [ ] **Step 6: Fake-clock frames of the hand-off on the real homepage**

Run (server on 8791):
`python .superpowers/shots/sheet.py pick-ai.png "http://127.0.0.1:8791/?sim={t}&keys=2600:1&pick=3000:1" 2900,3200,3450,3650,3700,3720,4500,9000 1400 900 .5 4`
`python .superpowers/shots/sheet.py skip.png "http://127.0.0.1:8791/?sim={t}&skip=3000" 2900,3350,3700,3720 1400 900 .5 4`
`python .superpowers/shots/sheet.py pick-phone.png "http://127.0.0.1:8791/?sim={t}&pick=3000:0" 2900,3400,3720,6000 360 740 1 4`
Expected (look at the PNGs): at 3700 the moving copy covers the lead tile with the same crop as the tile shows at 3720 (no jump); the chrome is in by 3450; the other tiles enter from 3450; on skip the three pictures land in Photography, AI and Websites and the About block fades; the bird is on the K or the path at 4500 and gone by 9000 (desktop pick); on the phone the bird has room above the K in the 64 px bar.

---

### Task 7: Verification (orchestrator)

Not for a subagent. With superpowers:verification-before-completion, run spec section 14 end to end:
`node --test home/test/ loader/test/`; the loader's own fake-clock frames against the references (loader doc section 10, demo `?pics=ref`); desktop and 360 px phone on every route; keyboard only; reduced motion; the accessibility snapshot of Home, a branch, a project, the lightbox and the loader; console and network clean; then update `docs/superpowers/specs/2026-12-05-homepage-implementation-notes.md`.

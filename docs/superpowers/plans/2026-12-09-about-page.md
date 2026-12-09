# About page: the essay in a box inside the drawing (implementation plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `#/about` becomes Kees's essay in a box inside one drawing of clean lines that morphs per chapter, with his L2
bird perching where each chapter points and every line converging on "What's your question?" at the end.

**Architecture:** A branch layout of its own (`layout: 'about'`), following the Websites index: the view carries the
essay as data (`home/views.js`), pure modules plan the layout and draw the scenes (`home/about-plan.js`,
`home/about-scenes.js`), `home/about-drawing.js` runs the canvas and the bird, and `home/about-view.js` builds the
markup and runs the essay (focus, rule, steps, keys, layout switch, loader landing). `render.js` and `app.js` hand
the About layout to it, as they do for `index`.

**Tech Stack:** Plain ES modules, no build step; canvas 2D for the lines, SVG for `loader/bird.js`; `node --test`;
Python with Pillow (already installed) for the portrait crop; headless Edge for the browser checks.

**Spec:** `docs/superpowers/specs/2026-12-09-about-page-experience-design.md` (approved 2026-12-09 without the dotted
grid). The approved mockup, read-only: `C:\Users\kees_\gewoonkees132\.superpowers\about-preview\round5-essay\essay-portrait-beside-src.html`
(the composed source; `essay-portrait-beside.html` is the same with `loader/bird.js` inlined). Port from it; where
the spec and the mockup differ, the spec wins.

## Global Constraints

- The text is settled (spec 5.11): word for word, no word changed, added or dropped. Any visible string added uses
  keyboard characters only (no em dashes, curly quotes or arrows); labels use only Kees's own nouns.
- `content.js` stays keyboard-only and free of the voice guide's banned words (`home/test/repo.test.mjs` checks both),
  so the mail body is stored as lines and joined at use.
- Brand: Nunito 400 to 800; ink #1a1f24, body #3d444b, muted #6b7480, lines #e1e4e8, teal #0E8192; white tiles with
  8 px radius and `inset 0 0 0 1px #e8ebee`; kickers 10.5 px, 800, letter-spacing .15em, uppercase, teal.
- The drawing's tile is plain white: no dot paper (Kees, approving the spec).
- Motion: soft in-out (`--soft`, cubic-bezier(.65,0,.35,1), or `ease` in the scenes code), about 1 s per move, no
  bounce; still at rest, liveliness only on hover; `prefers-reduced-motion` honoured; `html.sim` counts as reduced
  (as `index-view.js` does).
- Containers: nothing is drawn under the essay box; the bird is clipped to the drawing; nothing slides under fixed
  parts. The site's mist, top bar, Explore rail, trail and caption stay as they are.
- `loader/bird.js` is imported unchanged. The loader changes only in its About picture (Task 7, after the look check).
- No other photos besides the portrait. No change to the homepage, the other branches or `index.html`.
- Nothing under `C:\Users\kees_\gewoonkees132\.superpowers\about-preview\` is edited; the main checkout is left alone.
- Breakpoint: the site's `max-width: 760px`. Phone margins are the site's (64 px top bar, 12 px sides, 64 px bottom,
  where the Explore pills sit); the spec's "12 px bottom" was the mockup's, which had no pills.
- Every task ends with `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"` green.

## Review Focus

1. A window resized across the layout switch (a desktop window dragged narrow, a tablet rotated) while reading: the
   layout changes in place, the same chapter stays current, the bird re-perches, nothing reloads. (Task 6, check 6.)
2. Leaving the page mid-morph or mid-flight (a crumb, the rail, Back, Esc): the animation loop, timers, observers and
   listeners stop; no console errors; no bird left in the DOM; coming back starts clean. (Task 6, check 7.)
3. Nunito slow or failing: the page still starts within 1.5 s, lines drawn, labels in the fallback font. (Task 6,
   check 8.)
4. A jump across the essay (the last dot from chapter 1, a fast fling): one morph from wherever the lines are to the
   new scene, the bird bends its path, nothing queues. (Task 6, check 4.)
5. The Explore rail opening mid-morph, or in Reversible after a push: the box keeps its width and the essay its
   wrap; the morph continues; the pushed point stays where it was pushed (scaled). (Task 6, check 5.)

---

## File structure

| File | Responsibility |
|---|---|
| `tools/crop-portrait.py` (new) | Writes the 4:5 head-and-shoulders crop of `images/Portraits/Kees-Leemeijer.webp` and its width variants. |
| `images/Portraits/Kees-Leemeijer_head*.webp` (new) | The crop: the original at full size and 240, 320, 480, 768, 1024 px wide. |
| `home/content.js` | The About branch's settled text as data, the portrait, the mail; `UI.about` (two aria-labels). |
| `home/views.js` | `aboutView`: `layout: 'about'`, the portrait as tile 0, the essay as `view.essay`. |
| `home/about-plan.js` (new) | Pure: the layout switch, the box's resting width, the current chapter, a dot's scroll target, the mail link. |
| `home/about-scenes.js` (new) | Pure: the 25 lines, scenes 0 to 9 as approved, their state, perches. |
| `home/about-drawing.js` (new) | The canvas and the bird: morphs, pointer play, taps, wheel, Bird photography's wait, the loader's wait, resizes that keep state. |
| `home/about-view.js` (new) | The markup (pure) and the page: the essay, focus and rule, steps, Contact me, keys, the layout switch, the held state; mount, reveal, unmount. |
| `home/render.js`, `home/app.js` | The hooks, as for the Websites index. |
| `home/home.css` | An "About page" section, its stacked layout and its reduced motion. |
| `home/test/about-plan.test.mjs`, `about-scenes.test.mjs`, `about-view.test.mjs` (new), `views.test.mjs` | Tests for the pure parts and the markup. |
| `docs/superpowers/specs/2026-12-09-about-page-build-notes.md` (new) | Where it lives, the calls made, how to check. |
| `.superpowers/about-build/` (gitignored) | The headless Edge driver (a copy of the mockup's `drive.mjs` on port 9393, profile `C:/Users/kees_/AppData/Local/Temp/edge-about-build`) and its step files. |

---

### Task 1: The portrait crop and the About data

**Files:**
- Create: `tools/crop-portrait.py`, `images/Portraits/Kees-Leemeijer_head.webp` and `-240w`, `-320w`, `-480w`, `-768w`, `-1024w`
- Modify: `home/content.js` (the `about` branch, `UI`), `home/views.js` (`aboutView`)
- Test: `home/test/views.test.mjs` (replace the test "About: portrait first, text second, Contact and CV next")

**Interfaces:**
- Produces: `BRANCHES` entry `about` = `{ id, label, short, sub, next: ['contact', 'cv'], portrait: 'images/Portraits/Kees-Leemeijer_head.webp', focus: [0.5, 0.35], about: { kicker: 'About me', heading: 'Kees Leemeijer', alt: 'Portrait of Kees Leemeijer', chapters: [{ label, text, big? }] x 8, ask: { label: 'One ask', lead, question: "What's your question?", button: 'Contact me' }, mail: { subject: 'My question', body: ['Hi Kees,', '', 'My question:', ''] } } }`.
- Produces: `UI.about = { chapters: 'Chapters', next: 'Next chapter' }` (aria-labels only).
- Produces: the About view: `{ ...finish(), layout: 'about', tiles: [{ kind: 'photo', img: { src, focus }, alt, label: 'Kees Leemeijer', sub: 'Portrait', photo: { srcset: [[url, w]] | null } }], essay: { kicker, heading, chapters, ask, mail } }`. With `opts.lead` the tile's img is the lead's `{ src, focus }` and `srcset` is null.

- [ ] **Step 1: Write the crop script and run it**

`tools/crop-portrait.py`: open `images/Portraits/Kees-Leemeijer.webp` (2048 x 3072), crop the box the spec gives at
480 x 720 (x 73 to 417, y 90 to 520), scaled by 2048/480 and rounded: (311, 384, 1779, 2219), 1468 x 1835 = 4:5.
Save it as `Kees-Leemeijer_head.webp` and resized (LANCZOS) to 240, 320, 480, 768 and 1024 px wide as
`Kees-Leemeijer_head-<w>w.webp`, WebP quality 98 (as `tools/import-l2.py`). A docstring names the spec section (5.10).

Run: `python -I tools/crop-portrait.py`, then
`python -I -c "from PIL import Image; import glob; [print(f, Image.open(f).size) for f in sorted(glob.glob('images/Portraits/Kees-Leemeijer_head*'))]"`
Expected: six files; widths 1468, 1024, 240, 320, 480, 768, each height = width x 1.25 (+-1).

- [ ] **Step 2: Write the failing test**

```js
test('About: its own layout, the portrait crop as tile 0, the essay in nine chapters, Contact and CV next', () => {
  const v = buildView(parseRoute('#/about'), data);
  assert.equal(v.layout, 'about'); assert.equal(v.id, 'about'); assert.equal(v.title, 'About me | Kees Leemeijer');
  assert.deepEqual(v.tiles.map(t => t.kind), ['photo']);
  assert.deepEqual(v.tiles[0].img, { src: '/images/Portraits/Kees-Leemeijer_head-480w.webp', focus: [0.5, 0.35] });
  assert.equal(v.tiles[0].alt, 'Portrait of Kees Leemeijer');
  assert.deepEqual(v.tiles[0].photo.srcset.map(s => s[1]), [240, 320, 480, 768, 1024]);
  assert.deepEqual(v.essay.chapters.map(c => c.label), ['Civil engineering', 'Architecture', 'Sustainability',
    '3D concrete printing, software, AI', 'Times of transition', 'Reversible', 'Bird photography', 'Together']);
  assert.deepEqual(v.essay.chapters.map(c => !!c.big), [false, false, false, false, false, true, false, true]);
  assert.equal(v.essay.ask.label, 'One ask'); assert.equal(v.essay.ask.question, "What's your question?");
  assert.equal(v.essay.ask.button, 'Contact me');
  assert.deepEqual(v.essay.mail, { subject: 'My question', body: ['Hi Kees,', '', 'My question:', ''] });
  assert.deepEqual(v.next, [{ label:'Contact', mail:true }, { label:'Read my CV', href:'/cv/' }]);
  const lead = { src: '/images/Portraits/Kees-Leemeijer_head-1024w.webp', focus: [0.5, 0.35] };
  const p = buildView(parseRoute('#/about'), data, { lead });
  assert.deepEqual(p.tiles[0].img, lead); assert.equal(p.tiles[0].photo.srcset, null);
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `node --test home/test/views.test.mjs`
Expected: FAIL on `v.layout` (undefined).

- [ ] **Step 4: Put the settled text in `content.js` and build the view in `aboutView`**

Copy the eight paragraphs, the lead, the question and the button from spec 5.11 character for character (straight
quotes and apostrophes). `aboutView(route, data, opts)` keeps today's path, up, toggles, next and trail; widths
`[240, 320, 480, 768, 1024]` via `photoSrc(b.portrait, w)`; tile 0's default img is the 480w file with `b.focus`.

- [ ] **Step 5: Run the whole suite**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`
Expected: PASS, including repo.test.mjs (paths in git, keyboard-only, banned words) once the images are staged:
`git add images/Portraits/Kees-Leemeijer_head*.webp` before running (the repo tests read `git ls-files`).

- [ ] **Step 6: Commit**

`git add tools/crop-portrait.py images/Portraits/Kees-Leemeijer_head*.webp home/content.js home/views.js home/test/views.test.mjs`
Message: `About page: the settled text as data, and the portrait's head-and-shoulders crop`

---

### Task 2: The layout rule, the current chapter and the mail link (pure)

**Files:**
- Create: `home/about-plan.js`, `home/test/about-plan.test.mjs`

**Interfaces:**
- Produces: `STACK_H = 480`, `STACK_W = 940`, `BOX_MAX = 640`, `BOX_SHARE = 0.46`, `INSET = 28`, `FOCUS_LINE = 0.4`, `DOT_AT = 0.12`, `LEAD = 450`.
- Produces: `aboutStacked({ W, H, narrow = false }) -> boolean` (W, H: the stage at rest, as `stageGeom()` measures it).
- Produces: `boxWidth(W) -> number` (whole px).
- Produces: `currentChapter(tops, viewH, atEnd) -> number` (1-based; `tops`: each chapter's top minus the essay's visible top, in order).
- Produces: `dotTop(offsetTop, viewH) -> number` (a dot's scroll target).
- Produces: `mailtoHref(href, { subject, body }) -> string` (`href`: the site's `mailto:` link as served).

- [ ] **Step 1: Write the failing tests**

```js
test('the layout: the box beside the drawing on a wide stage; stacked on phones, short, upright or narrow stages', () => {
  assert.equal(aboutStacked({ W: 1354, H: 728 }), false);              // 1440 x 860
  assert.equal(aboutStacked({ W: 1194, H: 588 }), false);              // 1280 x 720
  assert.equal(aboutStacked({ W: 1007, H: 482 }), false);              // 1093 x 614, a laptop at 125%
  assert.equal(aboutStacked({ W: 366, H: 716, narrow: true }), true);  // 390 x 844
  assert.equal(aboutStacked({ W: 1194, H: 479 }), true);               // shorter than 480
  assert.equal(aboutStacked({ W: 1000, H: 1048 }), true);              // taller than wide
  assert.equal(aboutStacked({ W: 939, H: 700 }), true);                // no room for the box and the drawing
  assert.equal(aboutStacked({ W: 940, H: 700 }), false);
});
test('the box at rest: 46% of the stage, at most 640 px, whole px', () => {
  assert.equal(boxWidth(1354), 623); assert.equal(boxWidth(940), 432); assert.equal(boxWidth(2474), 640);
});
test('the current chapter: the last whose top has passed 40% of the essay; the ask at the end; chapter 1 at the start', () => {
  const at = (shift) => [300, 700, 1100, 1500, 1900, 2400, 2700, 3200, 3600].map((t) => t - shift);
  assert.equal(currentChapter(at(0), 700, false), 1);
  assert.equal(currentChapter(at(20), 700, false), 1);      // chapter 1's top exactly on the line
  assert.equal(currentChapter(at(420), 700, false), 2);     // chapter 2's top on the line counts
  assert.equal(currentChapter(at(1100), 700, false), 3);
  assert.equal(currentChapter(at(1100), 700, true), 9);     // scrolled to the end: the ask
});
test("a dot scrolls its chapter to 12% from the essay's top, never above 0", () => {
  assert.equal(dotTop(1000, 700), 916); assert.equal(dotTop(50, 700), 0);
});
test('Contact me: the site address with the subject and the body, line breaks as CRLF', () => {
  const mail = { subject: 'My question', body: ['Hi Kees,', '', 'My question:', ''] };
  const want = 'mailto:kees@keesleemeijer.com?subject=My%20question&body=Hi%20Kees%2C%0D%0A%0D%0AMy%20question%3A%0D%0A';
  assert.equal(mailtoHref('mailto:kees@keesleemeijer.com', mail), want);
  assert.equal(mailtoHref('mailto:kees@keesleemeijer.com?subject=x', mail), want);   // a query already there is replaced
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test home/test/about-plan.test.mjs`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `home/about-plan.js`**

`aboutStacked` = `narrow || H < STACK_H || W < H || W < STACK_W`. `boxWidth` = `Math.round(Math.min(BOX_SHARE * W, BOX_MAX))`.
`currentChapter`: `atEnd` gives `tops.length`; else the last index whose top `<= FOCUS_LINE * viewH`, plus 1;
1 when none. `mailtoHref`: the part of `href` before `?`, then `?subject=` + `encodeURIComponent(subject)` +
`&body=` + `encodeURIComponent(body.join('\r\n'))`. No DOM; header comment names the spec sections (5.1, 5.2, 5.3, 5.7, 5.8).

- [ ] **Step 4: Run them to verify they pass**

Run: `node --test home/test/about-plan.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

Message: `About page: the layout switch, the current chapter and the mail link (pure, tested)`

---

### Task 3: The scenes (pure)

**Files:**
- Create: `home/about-scenes.js`, `home/test/about-scenes.test.mjs`

**Interfaces:**
- Produces: `N = 25`, `M = 72`, `THREAD = 13`, `MORPH = 1300`; `NP` (no pointer: `{ x, y, rx, ry, h: 0, inside: false, last: 0 }`); `clamp`, `lerp`, `ease`, `mix`, `rate(k, dt)`.
- Produces: `scenes[0..9]`, each `{ lines(W, H, P, F) -> Line[], marks?(ctx, W, H, P, F, a, now), post?(ctx, W, H, P, F, a), init?(F, W, H), update?(F, W, H, P, dt, now) -> boolean }`; a Line is `{ pts: Float32Array(2 * M), c: [r, g, b], a, w }`.
- Produces: `sceneState(k, W, H) -> F`; `rescaleState(F, sx, sy)` (in place); `onLine(B, i, s) -> [x, y]`; `perchOf({ W, H, F, B }, k) -> [x, y]`.
- Scene state the view sets: `F.mid` (scene 9: the point at the middle, the stacked layout), `F.hot` (scene 9: Contact me hovered or focused), `F.qyT` (scene 9: the question's middle), `F.birdShown` and `F.landU` (scene 7).

- [ ] **Step 1: Write the failing tests**

```js
const SIZES = [[633, 718], [1200, 900], [300, 240], [366, 236]];
const PTR = (W, H) => ({ x: W * .3, y: H * .6, rx: W * .3, ry: H * .6, h: 1, inside: true, last: 0 });
test('every scene: 25 lines of 72 finite points inside the drawing, at rest and with the pointer', () => {
  for (const [W, H] of SIZES) for (let k = 0; k <= 9; k++) for (const P of [NP, PTR(W, H)]) {
    const L = scenes[k].lines(W, H, P, sceneState(k, W, H));
    assert.equal(L.length, N, `scene ${k}`);
    for (const ln of L) {
      assert.equal(ln.pts.length, 2 * M);
      for (let j = 0; j < M; j++) {
        const x = ln.pts[2 * j], y = ln.pts[2 * j + 1];
        assert.ok(Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= W && y >= 0 && y <= H, `scene ${k} at ${W} x ${H}: ${x}, ${y}`);
      }
    }
  }
});
test('the approved shapes: one answer, one brief, and the ending on the point beside the question', () => {
  const [W, H] = [633, 718], end = (ln) => [ln.pts[2 * M - 2], ln.pts[2 * M - 1]], start = (ln) => [ln.pts[0], ln.pts[1]];
  for (const ln of scenes[1].lines(W, H, NP, sceneState(1, W, H))) assert.deepEqual(end(ln).map(Math.round), [Math.round(W * .92), H / 2]);
  for (const ln of scenes[2].lines(W, H, NP, sceneState(2, W, H))) assert.deepEqual(start(ln).map(Math.round), [Math.round(W * .12), H / 2]);
  const F = sceneState(9, W, H); F.qy = 300;
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.deepEqual(end(ln).map(Math.round), [W - 58, 300]);
  F.mid = true;
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.equal(Math.round(end(ln)[1]), H / 2);
  F.mid = false; F.qy = 2;   // kept between 14% and 86% of the height
  for (const ln of scenes[9].lines(W, H, NP, F)) assert.equal(Math.round(end(ln)[1]), Math.round(H * .14));
});
test('every perch is inside the drawing; chapter 1 stands on the thread 92% along, a pixel above it', () => {
  for (const [W, H] of SIZES) for (let k = 1; k <= 9; k++) {
    const F = sceneState(k, W, H), B = scenes[k].lines(W, H, NP, F), [x, y] = perchOf({ W, H, F, B }, k);
    assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `perch ${k} at ${W} x ${H}`);
  }
  const F = sceneState(1, 633, 718), B = scenes[1].lines(633, 718, NP, F), [x, y] = onLine(B, THREAD, .92);
  assert.deepEqual(perchOf({ W: 633, H: 718, F, B }, 1), [x, y - 1]);
});
test('a resize scales the state in px: the pushed point and the question follow', () => {
  const F = sceneState(6, 600, 400); assert.equal(F.pinch, 252);
  rescaleState(F, .5, 1); assert.equal(F.pinch, 126); assert.equal(F.pinchT, 126);
  const Q = { qy: 300, qyT: 280, fill: .5 }; rescaleState(Q, 1, 2); assert.deepEqual(Q, { qy: 600, qyT: 560, fill: .5 });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test home/test/about-scenes.test.mjs`
Expected: FAIL (module not found).

- [ ] **Step 3: Port the scenes into `home/about-scenes.js`**

From the mockup source, `/* ---------- the drawing: 25 lines` to the end of `perchOf`, as they are, with only these
changes: the first scene 9 is dropped (the second, A's ending, is the one); `askQ` reads `F.mid` instead of
`phone.matches`; scene 9's `update` reads `F.hot` instead of the module's `ctaHover`; `perchOf` and `onLine` take
`{ W, H, F, B }` and `B` instead of the mockup's `fig`; `defaults` becomes `sceneState`. `rescaleState` multiplies
`pinch`, `pinchT` by `sx` and `qy`, `qyT` by `sy` when they are numbers. No DOM, no module state.

- [ ] **Step 4: Run them to verify they pass**

Run: `node --test home/test/about-scenes.test.mjs`
Expected: PASS. If a scene leaves the drawing by a fraction of a pixel with the pointer, that is a finding to report,
not a reason to loosen the test silently.

- [ ] **Step 5: Commit**

Message: `About page: the nine scenes and the bird's perches, ported as approved (pure, tested)`

---

### Task 4: The markup

**Files:**
- Create: `home/about-view.js` (markup part only), `home/test/about-view.test.mjs`

**Interfaces:**
- Consumes: the About view (Task 1), `mailtoHref` (Task 2), `UI.about`.
- Produces: `aboutHTML(view, { still = false, held = false, mail = '' }) -> string`, every data value escaped.

Markup (class names are the contract with Task 5's CSS and the text check, which reads `<span class="kicker">`,
`h1`, `p`, `h2` and `<a class="btn"`):

```html
<div class="ab[ static][ held landing]">
  <div class="ab-fig" aria-hidden="true"><div class="ab-draw"><canvas></canvas><svg></svg></div></div>
  <section class="ab-box"><div class="ab-card"></div>
    <article class="ab-essay" tabindex="0" aria-labelledby="ab-name">
      <header class="ab-head"><div class="ab-face"><img ... alt="Portrait of Kees Leemeijer"></div>
        <div class="ab-who"><span class="kicker">About me</span><h1 id="ab-name">Kees Leemeijer</h1></div></header>
      <section class="ab-ch on" data-k="1"><span class="kicker">Civil engineering</span><p>...</p></section>
      ... chapters 2 to 8 (6 and 8 with class big) ...
      <section class="ab-ch ab-ask" data-k="9" aria-labelledby="ab-q"><span class="kicker">One ask</span>
        <p class="lead">...</p><h2 id="ab-q">What's your question?</h2><a class="btn" href="mailto:...">Contact me</a></section>
      <i class="ab-rule" aria-hidden="true"></i>
    </article>
    <nav class="ab-nav" aria-label="Chapters"><div class="ab-steps">
      nine <button type="button" title="{label}" aria-label="{label}"><i></i></button> (the first aria-current="step"),
      then <button type="button" class="ab-next" aria-label="Next chapter"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></button>
    </div></nav>
  </section>
</div>
```

The portrait img, attributes in this order: `src` = tile 0's img src, `srcset` from `photo.srcset` (none with a
lead), `sizes="(max-width: 760px) 96px, 172px"`, `alt`, `decoding="async" draggable="false"`,
`style="object-position:X% Y%"` from the focus, `onerror="this.hidden=true"`.

- [ ] **Step 1: Write the failing tests**

The test file holds the settled lines (spec 5.11 without "ABOUT ME", which is the kicker "About me" in uppercase by
CSS), as `SETTLED`, eleven strings: the name, eight paragraphs, the lead, the question, plus `'Contact me'`.

```js
const html = aboutHTML(view, { mail: 'mailto:kees@keesleemeijer.com' });
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
test('the text, word for word, in order: name, eight paragraphs, the lead, the question, Contact me', () => {
  const got = [...html.matchAll(/<(h1|p|h2)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => text(m[2]));
  got.push(text(html.match(/<a class="btn"[^>]*>([\s\S]*?)<\/a>/)[1]));
  assert.deepEqual(got, SETTLED);
  assert.match(html, /<span class="kicker">About me<\/span>/);
});
test('the chapter labels in order; Reversible and Together set larger; chapter 1 current; the steps name them', () => {
  const labels = [...html.matchAll(/<section class="ab-ch[^"]*" data-k="(\d)"[^>]*><span class="kicker">([^<]+)</g)];
  assert.deepEqual(labels.map((m) => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(labels.map((m) => m[2]), [...LABELS, 'One ask']);
  assert.deepEqual([...html.matchAll(/class="ab-ch( big)?[^"]*" data-k="(\d)"/g)].filter((m) => m[1]).map((m) => +m[2]), [6, 8]);
  assert.match(html, /class="ab-ch on" data-k="1"/);
  assert.deepEqual([...html.matchAll(/<button type="button" title="([^"]+)" aria-label="\1"/g)].map((m) => m[1]), [...LABELS, 'One ask']);
  assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
  assert.match(html, /class="ab-next" aria-label="Next chapter"/);
});
test('visible text is keyboard characters only; quotes are escaped in the markup', () => {
  assert.match(text(html), /^[\x20-\x7E]+$/);
  assert.ok(html.includes('&quot;wicked problems&quot;') && html.includes('What&#39;s your question?'));
});
test("Contact me opens the mail; the portrait has its alt, crop and widths; a loader pick keeps the loader's picture", () => {
  assert.ok(html.includes('href="mailto:kees@keesleemeijer.com?subject=My%20question&amp;body=Hi%20Kees%2C%0D%0A%0D%0AMy%20question%3A%0D%0A"'));
  assert.match(html, /<img src="\/images\/Portraits\/Kees-Leemeijer_head-480w\.webp" srcset="[^"]*-240w\.webp 240w, [^"]*-1024w\.webp 1024w" sizes="\(max-width: 760px\) 96px, 172px" alt="Portrait of Kees Leemeijer"/);
  assert.match(html, /object-position:50% 35%/);
  const lead = aboutHTML(buildView(parseRoute('#/about'), data, { lead: { src: '/images/Portraits/Kees-Leemeijer_head-1024w.webp', focus: [0.5, 0.35] } }), {});
  assert.match(lead, /<img src="\/images\/Portraits\/Kees-Leemeijer_head-1024w\.webp" sizes/);
  assert.ok(!/srcset/.test(lead));
});
test('the first render has no entrance; the loader holds the page back', () => {
  assert.match(aboutHTML(view, { still: true }), /^<div class="ab static">/);
  assert.match(aboutHTML(view, { held: true }), /^<div class="ab held landing">/);
  assert.match(html, /^<div class="ab">/);
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test home/test/about-view.test.mjs`
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `aboutHTML` in `home/about-view.js`**

Its own `esc` and `pct` as `index-view.js` and `render.js` have; no DOM at import (render.js is loaded by node tests).
The `&` between query parts is escaped (`&amp;`) like every attribute value.

- [ ] **Step 4: Run them to verify they pass**

Run: `node --test home/test/about-view.test.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

Message: `About page: the essay's markup, the text word for word (tested)`

---

### Task 5: The page: the essay, the layout and the hooks

**Files:**
- Modify: `home/about-view.js` (the page part), `home/render.js`, `home/app.js`, `home/home.css`
- Create: `.superpowers/about-build/drive.mjs` and step files (gitignored)

**Interfaces:**
- Consumes: `aboutHTML` (Task 4); `aboutStacked`, `boxWidth`, `currentChapter`, `dotTop`, `mailtoHref`, `INSET` (Task 2).
- Produces, from `home/about-view.js`: `mountAbout(view, stage) -> { tiles: [faceEl] }`, `unmountAbout()`, `revealAbout()`, `aboutBirdAfter(promise)`, `aboutFocus()`, `aboutFocusTarget() -> Element | null`, `aboutKey(e) -> boolean`, `setAboutHooks({ mail })`.
- Produces: the live instance as `document.querySelector('.ab').__about` (for the browser checks only; no global).

Behaviour (the spec's sections in brackets):
- Mount: `stage.classList.add('ab-on')`; layout from `aboutStacked({ W: clientWidth - --left - 62, H: stage.clientHeight, narrow: matchMedia('(max-width: 760px)') })`
  (the stage at rest, as `stageGeom()` measures it) toggles `.stack` on `.ab`; `--abBox` = `boxWidth(W)` px on `.ab`.
  Recomputed on window `resize` only, never on the rail's moves (5.1, 5.8).
- The essay takes focus on mount unless held (5.7). Scroll: `currentChapter` from the chapters' rects; on a change
  the chapter gets `.on`, the old one loses it, the steps' `aria-current` moves, the rule is placed (5.3).
- The rule: `top` = the chapter's `offsetTop`, `height` = its `offsetHeight` minus its bottom padding; placed with no
  transition on mount; a `ResizeObserver` on the essay places it again (5.3).
- Steps: a dot scrolls to `dotTop(chapter.offsetTop, essay.clientHeight)`, smooth unless reduced; next goes to the
  chapter after the current one (5.2).
- Contact me: its href is refreshed with `mailtoHref(hooks.mail(), view.essay.mail)` on click (Cloudflare decodes
  the static `#mail` link after load) (5.7).
- Keys, `aboutKey(e)`: on About, Arrow keys, Page Up/Down, Home, End, Space and Enter return true (app.js does
  nothing more). Focus in the essay or on an About control: native. Focus elsewhere (body, the nav's buttons for the
  scroll keys): scroll the essay (40 px per arrow, 90% of its height per page, top or bottom for Home and End), smooth
  unless reduced, and focus it (5.7).
- Held (a loader pick): `.ab.held` hides the drawing, the card, the name, the chapters, the rule and the nav, never
  the face; `revealAbout()` removes `held` (a 0.45 s fade, `.landing`) and removes `landing` 500 ms later so the
  chapters' own 0.9 s fade is back (5.10).
- Unmount: every listener, observer and timer goes; `stage.classList.remove('ab-on')`.
- `render.js`: `stageHTML` returns `aboutHTML` for `layout === 'about'`; `renderView` calls `unmountAbout()` with
  `unmountIndex()` and takes its tiles from `mountAbout`; `reveal.tiles()` also calls `revealAbout()`;
  `setAboutHooks({ mail: mailHref })`.
- `app.js`: `onKey` returns after `keysOff` when `aboutKey(e)` is true; `land()` calls `aboutFocus()` for About;
  `hold()` returns the mount's tiles for About as for `index`; `onPick` returns `focus: aboutFocusTarget()` when
  there is no index target.

CSS, an "About page" section in `home/home.css` (values from the mockup unless stated; class renames as in Task 4):
- `.stage.ab-on { overflow:hidden; scroll-snap-type:none; }`; `.ab { height:100%; padding-bottom:var(--gap); display:grid; grid-template:minmax(0,1fr) / minmax(0,1fr); --abIn:28px; }`.
- `.ab-fig`: the tile across the stage, `#fff` with the hairline, 8 px radius, overflow hidden, no dot paper.
  `.ab-draw` from the tile's left to `calc(var(--abBox, min(46%, 640px)) + var(--abIn))` from its right.
- `.ab-box`: `justify-self:end; width:var(--abBox, min(46%, 640px)); margin:var(--abIn)`, a flex column above the
  drawing; `.ab-card` behind its content carries the white, the radius and the shadow
  (`inset 0 0 0 1px #e8ebee, 0 1px 2px rgba(26,31,36,.05), 0 12px 32px rgba(26,31,36,.08)`).
- Essay, head, face (`clamp(132px, 11.5vw, 172px)`, 4:5, `object-fit:cover`), chapters (`.ab-ch:not(.on)` at .22,
  `.9s var(--soft)`), rule, ask, `.btn`, nav and steps: the mockup's values (spec 5.2, 5.3).
- The essay has no outline; while it holds keyboard focus the card's hairline turns teal (`.ab-box:has(.ab-essay:focus-visible) .ab-card`).
- `.ab.stack`: rows `34% minmax(0,1fr)` with `gap:var(--gap)`; the fig in row 1 (the drawing to its right edge), the
  box in row 2 at full width, no margin, the card with the hairline only; essay padding 26/22/0/30, rule 14 px,
  paragraph 17 px, big 20 px, h1 40 px, h2 40 px, 40 px between chapters, spacer 8vh, face 96 px with an 18 px gap,
  no nav; the essay's children capped at `max-width:36em` (5.8).
- Entrance: `.ab-fig` and `.ab-box` rise 14 px and fade in (.55s `var(--ease)`, the box 45 ms later); none when
  `.static` or `.held`. `.stage.leaving .ab { opacity:0; transition:opacity .2s; }`.
- Reduced motion: `.ab, .ab *, .ab *::before, .ab *::after { animation:none !important; transition:none !important; }`.

- [ ] **Step 1: Implement the page part of `home/about-view.js`, the hooks and the CSS**

As above. The fig stays an empty white tile until Task 6.

- [ ] **Step 2: Run the suite**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`
Expected: PASS.

- [ ] **Step 3: Set up the browser checks**

Serve the worktree on its own port: `node application/serve.mjs 8798` (background, long timeout). Copy the mockup's
`drive.mjs` to `.superpowers/about-build/drive.mjs` with port 9393, profile `C:/Users/kees_/AppData/Local/Temp/edge-about-build`
and default out dir `.superpowers/about-build/shots`. Stop only its own Edge process.

- [ ] **Step 4: Check the essay in headless Edge**

At 1440 x 860, 1280 x 720 and 390 x 844 (mobile), `http://localhost:8798/#/about`:
1. The header, chapter 1 in ink with the rule, the others at 22%, the steps; the box 623 px wide at 1440 x 860.
2. Scrolling: the current chapter follows the 40% line; the rule glides; at the end the ask is current.
3. Keys with the essay focused: Down, Page Down, Space, End, Home scroll; Tab reaches the dots, next, Contact me;
   Esc goes Home. With focus on the body: Down scrolls the essay.
4. Phones: the drawing tile on top (34%), the essay tile below, no steps, the Explore pills under the stage.
5. The text check: dump `'<main>' + document.querySelector('.ab-box').outerHTML + '</main>'` (the box only: the
   bird's `<path>` elements in the drawing would read as paragraphs to the script) to `.superpowers/about-build/main.html`, run
   `node C:\Users\kees_\gewoonkees132\.superpowers\about-preview\round3\check-text.mjs .superpowers/about-build/main.html`.
   Expected: `TEXT OK: 13 lines word for word | non-keyboard characters in visible text: none`.
6. Navigate away and back (Explore, Back): no console errors; the stage scrolls again on Photography.

- [ ] **Step 5: Commit**

Message: `About page: the essay in its box, the current chapter, steps and keys, wired into the site`

---

### Task 6: The drawing and the bird

**Files:**
- Create: `home/about-drawing.js`
- Modify: `home/about-view.js` (owns a Drawing)

**Interfaces:**
- Consumes: `about-scenes.js` (Task 3), `LEAD` (Task 2), `Bird`, `S0`, `SHAPE`, `seeded` from `/loader/bird.js`.
- Produces: `class Drawing { constructor({ fig, reduced, stacked, onWheel }); start(k, delay); scene(k); scrolled(); hot(on); question(y); layout(stacked); wait(promise); destroy(); }`
  - `start(k, delay)`: from scene 0 (parallel lines) to scene k, the morph `delay` ms later (300 on a load).
  - `scene(k)`: the chapter changed; the bird turns at once, the lines morph `LEAD` (450) ms later (5.6).
  - `scrolled()`: the essay moved (restarts Bird photography's wait; scene 9's point follows the question).
  - `hot(on)`: Contact me hovered or focused (scene 9 fills the point, the bird faces you).
  - `question(y)`: the question's middle in the drawing's px, or null (the stacked layout).
  - `layout(stacked)`: the bird's scale (.95 stacked, 1.15 beside), `F.mid`, the wait (2.6 s stacked, 3.4 s beside).
  - `wait(promise)`: the bird's first arrival waits until it settles (5.10).
  - `destroy()`: the loop, timers, observer and listeners stop; the SVG is emptied.

Port from the mockup's script, `/* ---------- where the bird perches` onward, with these changes:
- One `requestAnimationFrame` loop that stops when the lines, the pointer play and the bird are at rest (5.6), as the
  mockup's `tick` and `birdBusy`; `still` = reduced motion or `html.sim`.
- `size()` keeps the state: with the old size W0, H0 and the new W, H it scales `fromLines` and `snap` points, `F`
  and `Ff` (`rescaleState`), the pointer, the bird's position and a flight's start point, the remembered perches;
  it never resets `anim`, `F` or `came7` (5.1). The first size sets the state from `sceneState`.
- Fonts: the first scene waits for `document.fonts.load` of 800 11px, 700 12px and 400 16px Nunito, or 1500 ms,
  whichever comes first.
- Pointer play for `pointerType === 'mouse'` in either layout; taps (`click` after a non-mouse `pointerdown`) in either
  layout: 2.4 s stand-in, 3.2 s look on a tap on the bird, Bird photography's wait restarted (5.8).
- `wheel` on the fig: `preventDefault()` (not with `ctrlKey`) and `onWheel(px)` (lines x 32, pages x the essay's
  height); `mousedown` on the fig: `preventDefault()`, so the essay keeps focus (5.7).
- The bird's first flight waits for `wait()`'s promise as well as the scene's start; no `window.__dbg`.
- The mockup's `phone.matches` reads become the `stacked` flag; its reload on the breakpoint becomes `layout()`.

`about-view.js`: creates the Drawing after mount with `onWheel: (px) => essay.scrollBy({ top: px })`; starts it
after mount (or at reveal when held) with `start(current, 300)`; calls `scene` on a chapter change, `scrolled` on
every scroll, `question` with the question's middle minus the canvas top while chapter 9 is current in the box
layout, `hot` from Contact me's pointerenter, pointerleave, focus and blur, `layout` when the layout switches;
`aboutBirdAfter(p)` calls `wait(p)`.

- [ ] **Step 1: Implement `home/about-drawing.js` and wire it**

- [ ] **Step 2: Run the suite**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`
Expected: PASS.

- [ ] **Step 3: Check the drawing in headless Edge**

Settled frames 5.5 s after each scroll, compared side by side with the mockup's shots
(`C:\Users\kees_\gewoonkees132\.superpowers\about-preview\round5-essay\shots\f-d-*.png`, `f-p-*.png`), minus the dots:
1. Every chapter at 1440 x 860: its scene, its marks, the bird on its perch (5.4 table); 390 x 844: chapters 1, 5, 9.
2. A chapter change, frames at 250, 950 and 5000 ms: text first, the lines start 450 ms later, then everything still
   (two frames 1 s apart identical, and the loop stopped: `__about.drawing.raf === 0`).
3. The ending: the point level with the question, kept between 14% and 86%; hover Contact me fills it and the bird
   faces you; leaving empties it. Bird photography: the bird leaves over the top, comes back after 3.4 s, or to a
   pointer held still for 1.4 s; Reversible: it turns to look back 0.7 s after landing.
4. A jump: click the last dot from chapter 1; frames at 300, 900 and 2500 ms show one morph, a bird bending its path,
   no backlog.
5. The rail: press M during a morph and in Reversible after pushing the point; the box stays 623 px, the essay does
   not re-wrap (a paragraph's height unchanged), the morph continues, the point stays pushed.
6. Resize 1440 x 860 to 900 x 860 (the stacked layout) and back while on chapter 5: the same chapter, the bird
   re-perches, no reload, no console errors.
7. Leave mid-flight (a click on the Explore rail's Photography right after a chapter change): no console errors,
   no `.kl-bird` left in the DOM; Back to About starts clean.
8. Fonts held 5 s (the driver's `hold('*fonts.gstatic.com*', 5000)`): the lines draw within 1.5 s.
9. Wheel over the drawing scrolls the essay; phone taps on the drawing bend the lines for 2.4 s; reduced motion
   (`prefers-reduced-motion: reduce`): final shapes at once, the bird appears with its fade, no pointer play.
10. Nothing under the box at any size; nothing moves at rest.

- [ ] **Step 4: Commit**

Message: `About page: the drawing follows the reading, and the bird perches where each chapter points`

---

### Task 7: The loader landing

**Files:**
- Modify: `home/app.js` (`onPick`), `home/content.js` (`LOADER`, id `about`)

**Interfaces:**
- Consumes: `aboutBirdAfter`, `aboutFocusTarget` (Task 5), the loader's handle (`loader.done`).

- [ ] **Step 1: The page's bird waits for the loader's bird**

In `onPick`, when the picked view is About: `aboutBirdAfter(loader ? loader.done : null)` after `hold()`.

- [ ] **Step 2: Check the loader's About block with the crop, before changing it**

Make the loader's About picture `{ src: 'images/Portraits/Kees-Leemeijer_head-1024w.webp', caption: 'Kees Leemeijer', focus: [0.5, 0.35] }`
in a scratch copy served by the driver (or on the branch, uncommitted), open the loader (a fresh profile on `/`, or
the K on Home), point at About so its block opens, and shoot it at 1440 x 860 and 390 x 844 next to the same shots
with today's picture. If the face sits as well as today's, keep the change; if it is cut too tight or sits wrong,
ask Kees before changing the loader's picture (spec 5.10), and leave it as it was until he answers.

- [ ] **Step 3: Check the landing**

Pick About in the loader at 1440 x 860 and 390 x 844: the picture lands in the portrait frame without a jump (frames
at 600, 720 and 800 ms after the pick); the essay holds focus after landing; the loader's bird walks the path and
flies off, and only then the page's bird arrives (its first frame after the loader's `done`); a key or wheel during
the walk cuts it short and the page's bird follows.

- [ ] **Step 4: Run the suite and commit**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`
Expected: PASS (views.test's loader test: the About pick lands on tile 0 with the crop).
Message: `About page: a loader pick lands in the portrait frame; one bird at a time`

---

### Task 8: Build notes and the last pass

**Files:**
- Create: `docs/superpowers/specs/2026-12-09-about-page-build-notes.md`

- [ ] **Step 1: Write the build notes**

As the Websites index's: where it lives, the calls made where the spec left them open (no lightbox on the portrait;
full screen stays; the stacked layout's thresholds; the phone margins; the essay's focus hairline; the crop's file
and widths; the loader picture's outcome), how to check (the serve port, the driver, the text check, the tests), and
what was checked where (headless Edge only).

- [ ] **Step 2: Full suite and the text check once more**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"` and the text check of Task 5, step 4.5.
Expected: PASS; `TEXT OK`.

- [ ] **Step 3: Commit**

Message: `About page: build notes (where it lives, the calls made, how to check)`

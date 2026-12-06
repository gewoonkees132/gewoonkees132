# Mist background Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put Kees's tuned "Mist, layered" background behind the homepage of keesleemeijer.com: grey mist drifting in the wind over the old site's white-to-gray gradient, cheap enough that nobody notices its cost.

**Architecture:** One new module, `home/mist.js`: a pure part (Kees's settings, canvas size, frame cap, pointer easing, the uniform values, the shader source) with node tests, and `startMist()`, a WebGL runtime that draws one full-screen triangle into a small canvas behind the page. `index.html` gains the canvas and a still grain layer, `home/home.css` the gradient and their styles, and `home/app.js` starts the mist first thing in `start()`.

**Tech Stack:** Plain HTML, CSS, ES modules, WebGL 1 (GLSL ES 1.0), no build step, no dependencies. Tests: `node:test` and `node:assert/strict`. Browser checks: Chromium.

**Spec:** `docs/superpowers/specs/2026-12-06-mist-background-design.md` (read it in full first) and the reference `docs/superpowers/specs/2026-12-06-mist-background-reference.html`, which opens on Kees's settings. Its `#src-common` and `#src-b` script blocks are the shader to port.

## Global Constraints

- Start from `origin/main` (171784e or later) in a new worktree, branch `t3/mist-background`. The local `main` checkout is 20 commits behind: do not build there. Copy the spec, the reference and this plan from `C:\Users\kees_\gewoonkees132\docs\superpowers\` into the worktree's `docs/superpowers/` first.
- Do not commit, push or open a PR unless Kees asks; leave changes in the working tree.
- No npm packages, no build step, no animation library. Tests use `node:test` only.
- Run tests with the glob form: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`.
- Kees's settings, exactly (spec 3): wind `[0.040, 3.2, 1, 0]`, time scale `0.5`, Fading `1.0`, Intensity `1.5`, Mouse `2.0`, resolution `0.33` of CSS pixels, `15` fps (30 while the pointer eases), gradient `#fbfbfb` to `#d3d3d3` at 120deg, mist `#ffffff` at `0.95`, clear air `#8c8c8c` at `0.22`, vignette `#000000` at `0.03`, fade-in `1.8 s`.
- The loader, the bird, the CV and the lightbox do not change. The loader keeps its flat `--kl-bg` (the bird's gaps are cut in that color).
- No visible text is added. Code comments in the house voice: keyboard characters only, no em dash.
- Browser checks: Chromium. Serve with `node application/serve.mjs 8787`. Skip the loader by setting `localStorage['kl-loader-seen'] = '1'`; a first visit clears it. Headless Edge needs `--use-angle=swiftshader --enable-unsafe-swiftshader` for WebGL, its own `--remote-debugging-port` and `--user-data-dir` (other sessions run headless Edge too), and is stopped by its own PID only, never by killing every `msedge.exe`. Software rendering makes frame timings meaningless: measure cost in a real Chrome (chrome-devtools MCP) or in Kees's browser.

## Review Focus

1. **The first visit**: the loader covers the page, and `html.kl-first` hides everything but the loader. The mist must not draw under the loader, and must fade in as the loader moves into the homepage. Pinned in Task 3 (browser check 1).
2. **The bird walking the top bar after a pick**: its gaps are cut in `#f7f8f9` and now cross mist over a `#fbfbfb` gradient. The cuts must not read as outlines. Pinned in Task 3 (browser check 1, a screenshot of the bird on the K).
3. **A phone being scrolled**: touch must not drag the mist around. Pinned in Task 1 (`steers`) and Task 3 (wiring).
4. **WebGL missing, or the context lost** (a driver reset, a GPU-blocklisted laptop): the still gradient shows, the homepage works, and the console stays clean. Pinned in Task 3 (browser checks 4 and 5).
5. **A window resized or a phone rotated**: the canvas follows, so the mist never stretches. Pinned in Task 1 (`canvasSize`) and Task 2 (browser check 3).

## Files

- Create `home/mist.js` (Task 1: pure part; Tasks 2 and 3: `startMist`).
- Create `home/test/mist.test.mjs` (Task 1).
- Modify `index.html`, `home/home.css`, `home/app.js` (Task 2).

---

### Task 1: The settings and the pure parts

**Files:**
- Create: `home/mist.js`
- Test: `home/test/mist.test.mjs`

**Interfaces:**
- Produces, all exported from `home/mist.js`:
  - `MIST`: `{ wind: [0.04, 3.2, 1, 0], timeScale: 0.5, startAt: 40, fade: 1, intensity: 1.5, mouse: 2, scale: 0.33, fps: 15, fpsEasing: 30, fadeInMs: 1800, gradient: ['#fbfbfb', '#d3d3d3'], mist: ['#ffffff', 0.95], clear: ['#8c8c8c', 0.22], vignette: ['#000000', 0.03] }`
  - `canvasSize(cssWidth: number, cssHeight: number, scale = MIST.scale) -> { width: number, height: number }`: each side rounded, at least 2.
  - `frameDue(now: number, lastDraw: number, easing: boolean) -> boolean`: `now - lastDraw >= 1000 / (easing ? MIST.fpsEasing : MIST.fps) - 2`.
  - `easePointer(p: { x, y, a, tx, ty, ta }, dt: number) -> boolean`: moves `x`, `y` toward `tx`, `ty` at rate 2.0 per second and `a` toward `ta` at 2.4 per second when rising and 0.9 when falling (each step `v += (target - v) * (1 - Math.exp(-dt * rate))`); returns true while `|tx - x| + |ty - y| + |ta - a| > 1e-3`.
  - `covered(doc) -> boolean`: true when `doc.querySelector('body > .kl-loader:not(.kl-moving)')` or `doc.querySelector('.lightbox.on')` finds an element.
  - `steers(pointerType: string) -> boolean`: `'mouse'` and `'pen'` only.
  - `uniforms({ width, height, seconds, ptr: { x, y, a } }) -> { [name: string]: number[] }`: every value an array, ready for `gl['uniform' + v.length + 'fv']`. Colors as 0 to 1 floats.
  - `FRAGMENT: string`: the shader (Step 3).

- [ ] **Step 1: Write the failing tests** in `home/test/mist.test.mjs`

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIST, canvasSize, frameDue, easePointer, covered, steers, uniforms, FRAGMENT } from '../mist.js';

test("Kees's settings", () => {
  assert.deepEqual(MIST.wind, [0.04, 3.2, 1, 0]);
  assert.equal(MIST.timeScale, 0.5); assert.equal(MIST.fade, 1); assert.equal(MIST.intensity, 1.5); assert.equal(MIST.mouse, 2);
  assert.equal(MIST.scale, 0.33); assert.equal(MIST.fps, 15); assert.equal(MIST.fpsEasing, 30);
  assert.deepEqual(MIST.gradient, ['#fbfbfb', '#d3d3d3']); assert.deepEqual(MIST.clear, ['#8c8c8c', 0.22]);
});
test('canvasSize: a third of the CSS pixels, rounded, never under 2', () => {
  assert.deepEqual(canvasSize(1440, 900), { width: 475, height: 297 });
  assert.deepEqual(canvasSize(390, 844), { width: 129, height: 279 });
  assert.deepEqual(canvasSize(3, 3), { width: 2, height: 2 });
});
test('frameDue: 15 a second at rest, 30 while the pointer eases, at any display rate', () => {
  const count = (hz, easing) => { let last = -1e9, n = 0; for (let t = 0; t < 1000; t += 1000 / hz) if (frameDue(t, last, easing)) { last = t; n++; } return n; };
  for (const hz of [60, 120, 144]) {
    assert.ok(Math.abs(count(hz, false) - 15) <= 1, `${hz} Hz at rest`);
    assert.ok(Math.abs(count(hz, true) - 30) <= 1, `${hz} Hz easing`);
  }
});
test('easePointer: slow, never past the target, in faster than out', () => {
  const p = { x: 0, y: 0, a: 0, tx: 1, ty: 1, ta: 1 };
  for (let i = 0; i < 60; i++) { easePointer(p, 1 / 60); assert.ok(p.x <= 1 && p.a <= 1); }
  assert.ok(p.a > 0.9 && p.x > 0.85 && p.x < 0.9);   // one second in
  for (let i = 0; i < 120; i++) easePointer(p, 1 / 60);
  p.ta = 0; for (let i = 0; i < 60; i++) easePointer(p, 1 / 60);
  assert.ok(p.a > 0.4 && p.a < 0.42);                  // one second out: exp(-0.9)
  for (let i = 0; i < 900; i++) easePointer(p, 1 / 60);
  assert.equal(easePointer(p, 1 / 60), false);
});
test('covered: the loader until it moves, and an open lightbox', () => {
  const doc = (hits) => ({ querySelector: (s) => (hits.includes(s) ? {} : null) });
  assert.equal(covered(doc([])), false);
  assert.equal(covered(doc(['body > .kl-loader:not(.kl-moving)'])), true);
  assert.equal(covered(doc(['.lightbox.on'])), true);
});
test('steers: mouse and pen, never touch', () => {
  assert.equal(steers('mouse'), true); assert.equal(steers('pen'), true); assert.equal(steers('touch'), false);
});
test("uniforms: Kees's settings reach the shader", () => {
  const u = uniforms({ width: 475, height: 297, seconds: 10, ptr: { x: 0.5, y: 0.4, a: 0.5 } });
  assert.deepEqual(u.u_res, [475, 297]); assert.deepEqual(u.u_t, [45]);   // 40 + 10 x 0.5
  assert.deepEqual(u.u_pa, [1]); assert.deepEqual(u.u_ptr, [0.5, 0.4]);
  assert.deepEqual(u.u_int, [1.5]); assert.deepEqual(u.u_fade, [1]); assert.deepEqual(u.u_mist, [0.04, 3.2, 1, 0]);
  assert.deepEqual(u.u_w, [0.95, 0, 0.22]); assert.deepEqual(u.u_vig, [0.03]);
  assert.deepEqual(u.u_bg2.map((c) => Math.round(c * 255)), [211, 211, 211]);
});
test('every uniform is declared in the shader', () => {
  const u = uniforms({ width: 2, height: 2, seconds: 0, ptr: { x: 0, y: 0, a: 0 } });
  for (const name of Object.keys(u)) assert.match(FRAGMENT, new RegExp(`uniform [^;]*\\b${name}\\b`), name);
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `node --test "home/test/mist.test.mjs"`. Expected: FAIL, cannot find module `../mist.js`.

- [ ] **Step 3: Implement the pure part of `home/mist.js`**

Header comment: what the module draws and a pointer to the spec. `uniforms()` returns `u_res`, `u_t` (`MIST.startAt + seconds * MIST.timeScale`), `u_bg`, `u_bg2` (the gradient), `u_c1` (mist color), `u_c2` (clear-air color), `u_vigc`, `u_w` (`[mist alpha, 0, clear alpha]`), `u_vig`, `u_int`, `u_fade`, `u_mist`, `u_ptr`, `u_pa` (`ptr.a * MIST.mouse`). `FRAGMENT` is the reference's `#src-common` followed by its `#src-b`, ported as is (precision block, `hash2`, `gnoise`, `ROT`, `fbm3`, `fbm2`, `base`, `wisps`, `main`), with the uniform declarations cut down to the ones `uniforms()` returns. Do not change the shader's numbers: the look is Kees's.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

---

### Task 2: The mist behind the homepage

**Files:**
- Modify: `home/mist.js` (add `startMist`)
- Modify: `index.html` (first children of `<body>`)
- Modify: `home/home.css` (line 6 `html, body`, a new block after the chrome, the reduced-motion block at the end)
- Modify: `home/app.js` (`start()`, line 289)

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `startMist({ canvas: HTMLCanvasElement, win = window } = {}) -> { stop(): void, frames(): number }`. `frames()` counts frames drawn (for checks). Without a WebGL context it returns `{ stop() {}, frames: () => 0 }` and draws nothing. `window.klMist` holds the handle.

- [ ] **Step 1: Implement `startMist` in `home/mist.js`**

WebGL 1 context with `{ alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' }`. Vertex shader `attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}`, one buffer holding the triangle `[-1, -1, 3, -1, -1, 3]`, uniform locations looked up once by name. Size the canvas with `canvasSize(innerWidth, innerHeight)` at start and on `resize`, and set the viewport to match. One `requestAnimationFrame` loop: `dt` capped at 0.1 s, `seconds += dt`, `easing = easePointer(ptr, dt)`, and when `frameDue(now, lastDraw, easing)`: set every value from `uniforms()`, draw, count the frame, and add the class `on` to the canvas after the first frame. Pointer: a passive `pointermove` sets `tx = clientX / innerWidth`, `ty = 1 - clientY / innerHeight`, `ta = 1`; a `pointerout` with no `relatedTarget` (leaving the window) sets `ta = 0`. `stop()` cancels the frame and removes the listeners.

- [ ] **Step 2: Add the canvas and the grain to `index.html`**, right after `<body>`:

```html
  <canvas id="mist" aria-hidden="true"></canvas>
  <div class="grain" aria-hidden="true"></div>
```

- [ ] **Step 3: Style them in `home/home.css`**

Line 6 keeps `height`, `overflow`, `color` and the font for `html, body`; then `html { background:#f4f4f4 linear-gradient(120deg, #fbfbfb, #d3d3d3) fixed; }` (the still gradient, and the fallback) and `body { background:transparent; }`. New block: `#mist` fixed, `inset:0`, `width:100%`, `height:100%`, `z-index:-1`, `pointer-events:none`, `opacity:0`, `transition:opacity 1.8s ease`; `#mist.on { opacity:1; }`; `.grain` fixed, `inset:0`, `z-index:-1`, `pointer-events:none`, `mix-blend-mode:overlay`, `opacity:.9`, with the data URI `background-image` of the reference's `.bgGrain`. Add `#mist` to the reduced-motion rule's list (no transition). Leave `html.kl-first { background:#f7f8f9; }` as it is.

- [ ] **Step 4: Start it in `home/app.js`**: `import { startMist } from './mist.js';` and, as the first statement of `start()`:

```js
  try { window.klMist = startMist({ canvas: $('mist') }); } catch (err) { console.warn('The mist did not start; the still gradient stays.', err); }
```

- [ ] **Step 5: Run the tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass (`static-home` included: the stage markup is unchanged).

- [ ] **Step 6: Browser checks** (Chromium, `http://127.0.0.1:8787/#/`, loader skipped)

1. At 1440 x 900, after 3 s: mist in the margins, the right-hand column and the tile gaps; tiles and chrome on top; the canvas faded in. Open the reference (Shows on: Home) at the same size: the same look. Console clean.
2. `klMist.frames()` read twice 4 s apart, pointer still: 60 frames apart (plus or minus 4). With the mouse moving: about 30 a second.
3. Resize to 390 x 844: the canvas is 129 x 279; the mist is not stretched.
4. In a real Chrome (chrome-devtools MCP), a 5 s performance trace at rest: the mist's script time is under 0.2 ms per frame and there are no long tasks.

---

### Task 3: Covering, reduced motion, touch and failure

**Files:**
- Modify: `home/mist.js` (`startMist`)

**Interfaces:**
- Consumes: `covered`, `steers` and `frameDue` (Task 1); `startMist` (Task 2).
- Produces: no new names. `startMist` keeps its signature and never throws.

- [ ] **Step 1: Extend `startMist`**

- A frame that is due but `covered(document)` is skipped: no draw, no count. Drawing picks up again once the loader moves or the lightbox closes.
- `pointermove` returns early unless `steers(e.pointerType)`.
- `matchMedia('(prefers-reduced-motion: reduce)')`: while it matches, draw one frame (pointer amount 0, `seconds` frozen), then draw nothing until a resize or a change of the setting. Follow its `change` event both ways.
- A shader that fails to compile or link: one `console.warn('The mist shader did not compile; the still gradient stays.', log)` and the no-op handle.
- `webglcontextlost`: `preventDefault()`, stop the loop, remove `on` (the gradient shows). `webglcontextrestored`: build the buffer and program again and restart the loop.

- [ ] **Step 2: Run the tests**

Run: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.

- [ ] **Step 3: Browser checks**

1. First visit (clear `kl-loader-seen`, load `/`): `klMist.frames()` stays 0 while the loader shows. Pick a choice: frames start within a second and the mist fades in behind the homepage. Screenshot the bird on the K and walking the path: no light outlines around its parts.
2. Open a photo in the lightbox: frames stop rising; close it: they rise again.
3. Emulate `prefers-reduced-motion: reduce` and reload: `frames()` is 1 and stays 1; the still mist matches the moving one in tone. Turn the emulation off: it moves again.
4. Launch Chromium with `--disable-webgl`: the gradient shows, the homepage works, and the console has no errors or warnings.
5. In the console: `document.getElementById('mist').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()`: the gradient shows and nothing throws; `.restoreContext()` on the same extension object: the mist comes back.
6. Phone emulation (390 x 844, touch), drag to scroll: no hole follows the finger.

---

### Task 4: Final check

- [ ] **Step 1:** Run `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`. Expected: all pass.
- [ ] **Step 2:** Dispatch one code reviewer (superpowers:requesting-code-review) on the diff against `origin/main`, with the spec and this plan. Fix what it confirms.
- [ ] **Step 3:** Ask Kees to look at the homepage next to the reference at the same window size, and to say whether the mist should also go behind the loader (spec 5.1) before anything is committed.

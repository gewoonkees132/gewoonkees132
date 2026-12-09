# Websites index: build notes

Date: 2026-12-09. Branch `t3/websites-index`, built from `2026-12-09-websites-index-design.md` (approved). Not merged.

## Where it lives

- `home/content.js`: Websites has `layout: 'index'`; `WINDOW` says what each site's window does at rest (glide, steps,
  or the drift); `STILL_PAGES` (fix A); `UI.index` (the header's "No", "Website", "Year").
- `home/views.js`: `indexView` builds the rows' data. A loader pick keeps its place and opens its row (`view.open`);
  `opts.open` opens a row (Back or Esc from its project page).
- `home/index-plan.js`: pure, tested in `home/test/index-plan.test.mjs`: the columns, the open row's settled top, the
  glide, the keys' and taps' scroll targets.
- `home/index-view.js`: the markup and the behavior: hover, rest and leave, keys, taps, scrolling, the window's layers
  and motion, and the hand-off to the loader (the window's screen is `firstTile`; focus goes to the open row's link).
- `home/render.js`, `home/app.js`: the hooks (`mountIndex`, `revealIndex`, `indexKey`, `indexActivate`, `hold()`,
  `onPick`); render.js hides full screen on the index (`#fs.off`) and app.js then ignores F. `home/home.css`: the
  "Websites index" section and its phone block.
- `cv/images/burnout-help_full.webp`, `cv/images/bl-sprinkler_full.webp`: the glide's captures (1600 px wide).
- `loader/loader.js`: only the contract's comment. `loader/demo.html`: Websites is a simplified index there.

## Calls made where the design left them open

- Short desktop windows: the header and the window's top sit 28 px under the stage's top when the stage is under
  640 px tall (48 px otherwise). The window's width is capped so that it, its bar and its result line fit, 16 px above
  the stage's bottom; the bar and result line are measured on the page (design doc, section 12).
- The list's 120 px room under its last row (it lifts the last row and the pill clear of the bottom fade) is used only
  when the list can scroll (it is the grid's last row, which the window's column spans, so the window never moves); a list that fits with its tallest row open keeps 24 px. At 1440 x 900 four sites do not fit
  while Burnout Help is open, so the stage scrolls a little there.
- An open row entirely above the view closes at once and the scroll makes up for its height; one partly in view closes
  in its 1 s. The stage has `overflow-anchor: none`, so the browser's own scroll anchoring does not also adjust.
- The glide fades the capture in over the cover (0.4 s) before it moves, always. B&L's cover was taken with a 15 px
  scrollbar, so its capture is laid out 1425 px wide with a plain track strip on the right; the two tops then match.
- Touch screens never bring the window to life (a tap leaves `:hover` behind); taps act as on the phone.
- The phone's open text sits 14 px under the domain, as in the phone mockup.
- The loader's copy lands with its own 8 px corners on the screen, whose top corners are square under the bar; it
  fades out over the last 80 ms, as on every landing.

## How to check

- `node application/serve.mjs <port>`, then `/#/websites`; `/?sim=3400&pick=3200:2` for a frame of the landing.
- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`.
- 12 rows: the session's headless driver served `cv/project-data.js` and `home/content.js` with 8 marked placeholders
  added on the fly (`.superpowers/websites-build/twelve.mjs`, gitignored). Nothing of it is in the repo.
- Checked in headless Edge (Chromium) only, phones by emulation; not yet on a real phone, Safari or Firefox.

# About page: build notes

Date: 2026-12-09. Branch `t3/about-essay`, built from `2026-12-09-about-page-experience-design.md` (approved by Kees
without the dotted grid) and the plan `docs/superpowers/plans/2026-12-09-about-page.md`. Not merged.

## Where it lives

- `home/content.js`: the About branch carries Kees's settled text as data (`about.chapters`, `about.ask`), the mail
  Contact me opens (`about.mail`, its body as lines), the portrait (`portrait`, `focus`) and `layout: 'about'`;
  `UI.about` holds the steps' two aria-labels. The loader's About picture (`LOADER`, id `about`) is the portrait's
  crop.
- `home/views.js`: `aboutView` gives the view `layout: 'about'`, the portrait as tile 0 (the box a loader pick lands
  in) and the essay as `view.essay`.
- `home/about-plan.js` (pure, `home/test/about-plan.test.mjs`): the layout switch, the box's width at rest, the
  current chapter, a dot's scroll target, the keys the essay takes, the mail link.
- `home/about-scenes.js` (pure, `home/test/about-scenes.test.mjs`): the 25 lines and the nine scenes, ported from the
  mockup and checked point for point against its own code (no difference), and the bird's perches.
- `home/about-drawing.js`: the canvas and the bird (`loader/bird.js`, unchanged): morphs, pointer play, taps, the
  wheel, Bird photography's wait, the wait for the loader's bird, resizes that keep everything where it is.
- `home/about-view.js`: the markup (pure, `home/test/about-view.test.mjs`, which also holds the settled text word for
  word) and the page: the essay, the chapter in focus and its rule, the steps, Contact me, the keys, the layout switch,
  the reading place kept across a re-wrap, the loader's landing.
- `home/render.js`, `home/app.js`: the hooks, as for the Websites index (`stageHTML`, `renderView`, `reveal.tiles`;
  `onKey`, `land`, `hold`, `onPick`). `home/home.css`: the "About page" section.
- `tools/crop-portrait.py` and `images/Portraits/Kees-Leemeijer_head*.webp`: the 4:5 head-and-shoulders crop (the box
  the spec gives at 480 x 720, x 73 to 417, y 90 to 520), at 240, 320, 480, 768 and 1024 px wide and full size.

## Calls made where the design left them open

- No lightbox on the portrait (as in the mockup); full screen stays, as on every page but the Websites index.
- The layout switch: stacked when the window is 760 px wide or less, or the stage (at rest) is under 480 px tall,
  taller than it is wide, or under 940 px wide. One rule (`aboutStacked`), applied as the class `.stack`, so the code
  and the CSS cannot disagree. At 1093 x 614 (a laptop at 125%) the box layout still fits (box 463 px, drawing 516 px).
- On phones the stage keeps the site's own margins, 64 px at the bottom where the Explore pills sit (the spec's 12 px
  was the mockup's, which had no pills).
- The essay shows no focus ring, as in the mockup. A teal edge on `:focus-visible` was tried and taken out: Chrome
  shows it for the essay's script focus on a fresh load, a highlight nobody approved. The current chapter's rule shows
  where you are; Tab still rings the dots, next and Contact me.
- The reading place is kept when the essay re-wraps (a resize, the layout switch, the rail in the stacked layout): the
  current chapter's top keeps its share of the essay's height, or goes to its dot's place if that no longer keeps it
  current.
- The animation loop stops at rest. The mockup's never did: it counted the wingbeat spring, which `bird.js` only steps
  in flight, so a perched bird kept it running.
- The loader's About picture is the crop at focus 0.4: 0.35 framed the desktop block best but cut the chin on
  phones, 0.45 the reverse. Side by side with the old picture the block looks right, so the loader picture changed
  without a question (spec 5.10). The portrait frame is 4:5, the crop's own shape, so its object-position does not
  matter; it carries the same 0.4.
- With the essay focused the keys are native. On the site's own controls (top bar, Explore, trail) Enter and Space
  stay theirs and the scroll keys scroll the essay; with nothing focused the scroll keys and Space scroll the essay
  and focus it. The app's tile keys never take them; Esc, F and M stay the app's.
- A wheel over the drawing scrolls the essay; a sideways swipe (back and forward on a Mac) and a pinch zoom stay the
  browser's.
- A resize draws the lines at once (a sized canvas is blank until drawn), so they never blink while the Explore rail
  moves. A jump across chapters keeps morphing from the scene on screen with its own marks; a change in mid-morph
  fades the marks out from how visible they are.
- Under a loader pick the page has no entrance of its own, so the portrait frame is still when the copy lands.
- `loader/demo.html` keeps its own simplified homepage and its own About picture; the loader did not change.

## Open after the review

- The essay has no visible focus ring (as the approved mockup); Tab still rings the dots, next and Contact me.
- Labels drawn in the fallback font (Nunito later than 1.5 s) stay so until the next redraw.
- Mouse-wheel notches over the drawing move the essay in instant steps; over the essay they are smooth.
- Not yet checked on a real phone, Safari or Firefox.

## How to check

- `node application/serve.mjs <port>`, then `/#/about`; a loader pick: a fresh profile on `/`, pick About me.
- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`.
- The text against Kees's settled lines: dump `'<main>' + document.querySelector('.ab-box').outerHTML + '</main>'`
  and run `.superpowers/about-preview/round3/check-text.mjs` (main checkout) on it: `TEXT OK: 13 lines word for word`.
  The box only: the bird's `<path>` elements in the drawing would read as paragraphs to that script.
- The session's headless Edge driver and step files are in `.superpowers/about-build/` (gitignored): port 9393,
  profile `edge-about-build`, GPU on (`--use-angle=d3d11 --ignore-gpu-blocklist`). With software rendering the mist
  takes the page to about 9 frames a second, which slows `bird.js`'s springs (their step is capped at 40 ms) and
  makes the timings look wrong.
- Checked in headless Edge (Chromium) only, phones by emulation, at 1440 x 860, 1280 x 720, 1093 x 614, 900 x 860,
  1000 x 1180, 2560 x 1300 and 390 x 844; not yet on a real phone, Safari or Firefox.

# About page: the essay in a box inside the drawing (design)

Date: 2026-12-09. Route `#/about`. Status: design from the brainstorm with Kees (rounds 27 to 38). Kees approved the
direction and the portrait in the mockups (rounds 35 and 38) and asked for a new session to implement it. This
document is the spec for that session. Kees approved it on 2026-12-09 with one change: "remove the dotted grid"
(the drawing's tile is plain white, section 5.1).

Approved mockup (gitignored, open it from the main checkout, served by `node application/serve.mjs 8795`):
`C:\Users\kees_\gewoonkees132\.superpowers\about-preview\round5-essay\essay-portrait-beside.html`
(http://localhost:8795/.superpowers/about-preview/round5-essay/essay-portrait-beside.html). Its source is
`essay-portrait-template.html` in the same folder, built by `compose-portrait.mjs` (which runs `compose.mjs`, taking
the chrome, header and drawing code from `../round3/src.html`, and `build.mjs`, which inlines `loader/bird.js`).
Where this document and the mockup differ, this document wins; where this document is silent, the mockup shows the
intended behaviour.

Brainstorm notes: `docs/superpowers/specs/2026-12-09-about-page-brainstorm-notes.md` (rounds 1 to 34, the text and
the first designs) and `2026-12-09-about-page-essay-brainstorm-notes.md` (rounds 34 to 38, this design). Both are
untracked files in the main checkout.

## 1. Intent

The About page tells Kees's path in his own words, first person, as one essay: civil engineering, architecture,
sustainability, 3D concrete printing, software and AI, times of transition, what cannot be reversed, bird
photography, moving forward together, and one ask: "What's your question?". It should read like a brief or an essay
and still feel like an experience (Kees, round 28: "its important it also feels professional, that it could read
like a brief/essay"; round 30: "i like calm experience alot").

Beside the text, one drawing of clean lines changes shape with each chapter, and his L2 bird (the homepage loader's
bird) flies from perch to perch. Kees, round 31: "i really like the line morphing aiding the story ... the bird
indeed could be the bird in question, and be part of the story and visualisation. i do really like the clean lines
setting the direction."

What shaped the final form:
- The text must be the focus (round 32: "is there a way to make the text a bit more of the focus, i notice that the
  text go's unnoticed?").
- A clear focus on the chapter you are reading, no highlighted sentences, and motion that supports reading
  (round 34: "the highlighted sentences, it would be good that there is really clear focus on the current chapter,
  and the motion suports you reading the text").
- One cohesive whole across the full width (round 33: "i do like the full page width of A"; round 34: "A ... feels
  more cohesive, e.g. a box inside could also work"). Round 35, on the essay in a box inside the drawing: "this is
  perfect".
- His ending: every line converging on the question (round 33: "i really ilke how A converges to what is your
  question").
- His portrait, to make it personal (round 35: "can you implement my portrait again, so it becomes more personal and
  relatable"); round 38: "do the original one, besides my name".
- Phones as in the one-essay design (round 34: "B is significantly better on mobile").

## 2. Goals, non-goals, anti-goals

Goals
- The settled text, word for word, readable as one continuous essay, with the current chapter clearly in front.
- One drawing that follows the reading: its lines run toward the text, morph calmly per chapter, and end by
  converging on "What's your question?".
- The bird as part of the story: perched where each chapter points, still at rest, alive on hover.
- His portrait beside his name, so the page is personal from the first second.
- A clear, inviting end: "What's your question?" and a Contact me button that opens a mail.
- Works on phones (drawing on top, essay below), with reduced motion, keyboard and touch.

Non-goals
- No other photos (round 28: "the images dont ned to be there, for now"); the portrait is the one exception.
- No blogs yet (the text mentions them as future).
- No change to the text, the loader's look, the homepage or the other branches.

Anti-goals (a failure even if it works)
- The drawing or bird pulling the eye while you read; motion that does not stop.
- Text that slides under fixed parts, or lines and bird running under the text box. Each part in its own clear
  container (Kees's standing preference; Websites, "styling overlap makes int confusing").
- Highlighted or emphasised sentences.
- Bounce, overshoot or anything fast; liveliness at rest.
- Any word of the text changed, added or dropped.

## 3. Constraints

- The text is settled (section 5.11). Every visible string added uses keyboard characters only: no em dashes,
  curly quotes or arrows. Labels use only Kees's own nouns.
- The live site: `index.html` plus `home/` as plain ES modules, no build step. Tests with `node --test`.
- Brand: Nunito 400 to 800; ink #1a1f24, body text #3d444b, muted #6b7480, lines #e1e4e8, teal #0E8192. White tiles
  with 8 px radius and the hairline `inset 0 0 0 1px #e8ebee`. Kickers 10.5 px, weight 800, letter-spacing .15em,
  uppercase, teal. The site's own background (grey gradient and WebGL mist) and chrome (top bar, Explore rail, trail)
  stay as they are.
- Motion: slow, calm, soft in-out easing (cubic-bezier(.65,0,.35,1) or the equivalent cubic), about 1 s per move, no
  bounce. Static at rest; liveliness only on hover. Honour `prefers-reduced-motion`.
- The phone breakpoint is the site's: `max-width: 760px`.
- The bird is `loader/bird.js` unchanged (an ES module: `Bird`, `S0`, `SHAPE`, `seeded`).

## 4. Approaches considered

All kept the same drawing scenes and the settled text; they differed in how text and drawing share the screen.

1. A, text on top (round 4): one screen per chapter, snapping; the chapter in a band on top, the drawing full width
   below. Cohesive and wide, but the reading breaks into nine stops.
2. A with the text box as an overlay (round 5, refined in the original brainstorm session): one chapter per screen
   in a box floating on a full-screen drawing. Cohesive and wide; still one stop per chapter.
3. B, one essay (round 4): the essay scrolls in its own tile, the drawing in a 5-column tile beside it. Continuous
   reading and much better on phones, but less cohesive, a small drawing, highlighted sentences, and the ending
   turned back right to left.
4. B with two stacked tiles (Claude's round-33 idea): the drawing full width on top, the essay below, as on phones.
   It cramps the essay's reading window and does not fit A's ending; Kees answered it with "a box inside".
5. B, the essay in a box inside the drawing (round 5, picked): one tile across the full width; the essay scrolls in a
   box inside it on the right; the lines run toward the box and end by converging on the question. Kees: "this is
   perfect" (round 35), then the portrait (rounds 35 to 38) and "start a new session to do the imlementation".

## 5. The design

All sizes are at 1440 x 860 unless a formula is given; the mockup's CSS has the exact values.

### 5.1 Layout, desktop (over 760 px wide)

- The stage (the site's content area under the top bar) holds one white tile, the drawing, across its full width
  and height. Its background is plain white (Kees, approving this document: "remove the dotted grid"; the mockup's
  faint dot paper is gone).
- Inside that tile, on the right, sits the essay box: width `min(46%, 640px)` of the tile, inset 28 px from the
  tile's top, right and bottom. White, 8 px radius, `box-shadow: inset 0 0 0 1px #e8ebee, 0 1px 2px
  rgba(26,31,36,.05), 0 12px 32px rgba(26,31,36,.08)`.
- The drawing (canvas for the lines, SVG for the bird) fills the tile from its left edge up to the box's left edge,
  full height. Nothing is drawn under the box; the bird is clipped to the drawing area too.
- Why the box is on the right: every scene flows left to right, so the lines run toward the text, and A's ending
  (lines converging left to right on the point beside the question) works as it is.
- When the Explore rail opens (Claude's call, after the builder check): `home/rail.js` pulls the stage's right edge
  in from 62 to 240 px over about a second. The box keeps its resting width (set in px from the resting layout, not
  as a live percentage) and slides left with the edge, as the Websites index keeps its list's width; the essay never
  re-wraps, so the current chapter does not change. The drawing area narrows and redraws as it goes without losing
  its state: a morph in progress, Reversible's pushed point and the bird's perch carry on (perches are recomputed on
  the redrawn lines, so the bird moves with them).

### 5.2 The essay box

A column: the essay (scrolls, clipped at its own edge, scrollbar hidden) and under it a footer with the steps.

- Essay padding 40 px top, 46 px right, 56 px left, none at the bottom; after the last chapter a spacer of 15vh so
  the ask can come up to the middle of the box.
- Header, at the top of the essay, scrolling away with it: the portrait beside "About me" (kicker) and "Kees
  Leemeijer" (h1, `clamp(36px, 3.3vw, 50px)`, weight 800, line-height 1, letter-spacing -.015em). The portrait sits
  left, the text right, bottom-aligned (`align-items: flex-end`), gap 26 px; the name wraps to two lines at
  1440 x 860. Header bottom padding 44 px.
- The portrait: `images/Portraits/Kees-Leemeijer` (the photo the live About page uses; `Kees-Leemeijer_Portrait1`
  to `3` are other people). A head-and-shoulders crop at 4:5, width `clamp(132px, 11.5vw, 172px)` (166 x 207 px at
  1440 x 860), 8 px radius, no border. In the 480 x 720 original the crop is the region x 73 to 417, y 90 to 520 (the
  mockup does it by sizing the img at 139.5% of the frame, left -21.2%, top -20.9%; see 5.10 for why the build should
  not). Alt text "Portrait of Kees Leemeijer". The frame's background while loading: #dfe5dc.
- Chapters 1 to 8: a kicker with the chapter's label, then the paragraph. Paragraph size
  `clamp(17px, calc(.95vw + 6px), 21px)`, line-height 1.66, colour #3d444b, `text-wrap: pretty`. Chapters 6
  (Reversible) and 8 (Together) are set larger: `clamp(19px, calc(1.2vw + 5px), 24px)`, line-height 1.5, colour
  #2c3238. 50 px between chapters. No bold, no underline, no emphasis anywhere in the text.
- The ask (chapter 9, label "One ask"): the lead sentence at paragraph size; "What's your question?" as an h2,
  `clamp(38px, 3.9vw, 58px)`, weight 800, line-height 1.02, 16 px above and 28 px below; then the Contact me button
  (teal, white 10.5 px uppercase text, letter-spacing .14em, 14 x 20 px padding, 8 px radius; on hover #0b6f7d and a
  soft teal shadow, .7 s).
- The steps footer: a hairline on top (#eef0f2), 9 px vertical padding; a dot per chapter (9 dots; the current one
  a 14 x 2 px teal dash, the rail's language; hover widens a dot) and a next button (34 px, 9 px radius, a chevron)
  at the right. A dot's title and aria-label are the chapter's label. Clicking a dot scrolls that chapter to 12% from
  the essay's top (smooth; instant with reduced motion); next goes to the chapter after the current one.

### 5.3 Focus on the chapter you are reading

- The current chapter is the last one whose top has passed 40% of the essay's visible height; when the essay is
  scrolled to its end, it is the ask. Chapter 1 is current at the start.
- The current chapter is in full ink. All other chapters (above and below) are at 22% opacity, kickers included.
  The header (portrait and name) is always in full ink. Opacity changes take .9 s, soft.
- A teal rule (2 px wide, 1 px radius) runs beside the current chapter, 30 px from the essay's left edge, from the
  top of its kicker to the bottom of its last line. When the chapter changes it glides to the next one (top and
  height, 1 s, soft). It scrolls with the text; it is not fixed.

### 5.4 The drawing

- 25 lines of 72 points each; line 13 (the thread) is teal (#0E8192, 2 px), the others grey (rgb 150,159,169, alpha
  .5, 1.15 px) unless a scene says otherwise. Round joins and caps.
- Each chapter has a scene: a function from the drawing's size, the pointer and its own state to 25 lines, plus
  optional marks (points, labels) drawn on top. The scenes are in `.superpowers/about-preview/round3/src.html`, from
  `/* ---------- the drawing: 25 lines ...` to `/* ---------- where the bird perches`, with scene 9 replaced by
  the one in `round5-essay/essay-portrait-template.html` (A's ending, with the point following the question). Port
  them as they are; they are the drawings Kees approved.
- A scene change morphs every point from where it is drawn now (mid-morph included) to the new scene, 1.3 s, ease
  in-out cubic. Marks fade: the old ones out quickly, the new ones in over the last 45% of the morph.
- Pointer play (desktop, mouse over the drawing): the lines respond softly as each scene describes (they ease toward
  the pointer, about .045 per frame for presence and .07 for position). When the pointer leaves they ease back.

| Chapter | Scene | Pointer | Bird's perch |
|---|---|---|---|
| 1 Civil engineering | every line converges on one point labelled "ULS and SLS: 1" and goes on as one | bends the lines, never the answer | on the single line after the point (thread, 92% along) |
| 2 Architecture | one point labelled BRIEF, a fan of outcomes | the outcomes gather where you point | on the brief point |
| 3 Sustainability | seven rings (the course, seven years on), the outer one teal | moving across turns them, each at its own pace | on top of the outer ring |
| 4 3D concrete printing, software, AI | printed layers with a nozzle, one teal layer | moving across bends the wall | on the top layer, 30% along |
| 5 Times of transition | futures spreading from now | hovering (a step back) widens and calms them | at now |
| 6 Reversible | everything passes one narrow point; the past fades (label PAST) | you can push the point forward, never back | past the point (thread, 86% along), then it turns to look back |
| 7 Bird photography | still lines, the teal one on top | holding still shows a thin ring while the bird decides | away; it comes back after 3.4 s without scrolling (2.6 s on phones), or to the pointer held still over the drawing for 1.4 s |
| 8 Together | the lines come together and move forward side by side | bends them as one | on top of the group, in front (top line, 90% along) |
| 9 One ask | every line converges left to right on an open point (8 px circle, 2 px teal) 44 px from the drawing's right edge, level with the middle of "What's your question?" (kept between 14% and 86% of the height) | bends the lines | on the end point |

- Scene 9: while the ask is current, the point follows the question as the essay moves (eased, about .08 per frame).
  Hovering or focusing Contact me fills the point teal (eased, about .06 per frame) and the bird turns to face you;
  leaving empties it.

### 5.5 The bird

- `loader/bird.js` unchanged: `new Bird({ parent, rnd: seeded(11), reduced, scale: 1.15 (desktop) or .95 (phone),
  speed: 1.1, topFeet: -9999 })`, drawn into the drawing's SVG.
- It follows your reading: when the chapter changes it turns (if needed), crouches and flies to the new perch, which
  is computed on the new scene's lines, so it lands as the lines settle. A bird already in flight bends its path to
  the new perch if it is less than 80% of the way; until the drawing starts to move (section 5.6) a bird in flight
  keeps its old perch.
- Still at rest: no idle looks, blinks or wing ruffles unless the pointer is over the drawing. It watches the
  pointer; when the pointer rests on it, it turns to face you (bird.js behaviour). On Contact me it turns to face
  you.
- In Reversible it lands facing forward and turns to look back 0.7 s after landing.
- Its first arrival flies in from above (from the left for Together). Leaving (Bird photography) and coming back go
  over the top of the drawing, never behind the box.

### 5.6 Motion and timing

- A chapter change: the text comes into focus at once (.9 s) and the rule glides (1 s); the bird starts its turn at
  once; the lines start their morph 450 ms later (1.3 s). Then everything is still while you read.
- First load: chapter 1's morph starts 300 ms after the fonts are ready, from a resting state of parallel lines
  (scene 0 in the scenes code).
- Animation runs only while something moves (requestAnimationFrame stops when the lines, the pointer play and the
  bird are at rest).

### 5.7 Interactions

- Scroll the essay to read. A wheel or trackpad over the drawing scrolls the essay too (the drawing and the box are
  one tile).
- Keyboard: the essay is focusable and takes focus when the page opens, so the arrow keys, Page Up and Down, Space,
  Home and End scroll it natively. The app's arrow-key tile navigation must not take those keys on this page. Tab
  reaches the dots, next and Contact me.
- Contact me: a mailto link built from the site's mail address (`mailHref()` in `home/render.js`, from the static
  `#mail` link) with subject "My question" and body "Hi Kees,\n\nMy question:\n" (the copy doc,
  `2026-12-09-about-page-copy.md`, iteration 18).
- The top bar's CV button, the Explore rail, the trail and full screen behave as on every page.

### 5.8 Phones (760 px wide and under), and the stacked layout

- Which layout (Claude's call, after the builder check): the stacked layout below is used when the window is 760 px
  wide or less, and also, as Photography's phone switch does (`usePhone` in `home/tess.js`), when the stage is under
  480 px tall or taller than it is wide (an upright tablet), and when the stage is too narrow to give the box (at
  least about 420 px, so the name fits beside the portrait) and the drawing (at least about 450 px) their room, about
  940 px of stage. Otherwise the box layout of 5.1. One rule decides it, in the code and the CSS. In the stacked
  layout on a window wider than a phone, the essay's lines keep a reading width (about 36em). Hover or taps follow
  the pointer type, not the layout: a mouse hovers in either layout, a touch screen taps in either.
- The stage keeps the site's phone margins (12 px sides and bottom, top bar 64 px). Two tiles with an 8 px gap: the
  drawing on top (34% of the stage height) and the essay tile below (the rest), the same white box but with only the
  hairline (no shadow), not inside the drawing. This is round 4's phone layout, which Kees prefers.
- Essay padding 26 px top, 22 px right, 30 px left; the rule 14 px from the left; paragraph 17 px, Reversible and
  Together 20 px; h1 40 px; the ask's h2 40 px. 40 px between chapters; the end spacer 8vh. No steps footer.
- The portrait beside the name at 96 px wide (4:5), gap 18 px; the name wraps to two lines.
- Touch (in either layout): a tap on the drawing stands in for the pointer for 2.4 s; a tap on the bird makes it look
  at you for 3.2 s; in Bird photography a tap restarts the wait. In the stacked layout scene 9's point sits at the
  middle of the drawing's height, 44 px from its right edge (the question is in the tile below).

### 5.9 Reduced motion

- No transitions (focus, rule, dots, button). The lines show each scene's final shape at once. No flights: the bird
  appears on its perch with a short fade (bird.js `appearOn`). No pointer play. Dots and next scroll instantly.

### 5.10 The loader landing

- When the loader's About pick lands, `onPick` renders the About page with the picked picture, and the box it lands
  in (`firstTile`, see the contract at the top of `loader/loader.js`) is the portrait frame beside the name. Focus
  then goes to the essay.
- One bird at a time (Claude's call, after the builder check): after a pick, the loader's own bird flies to the K,
  walks the path in the top bar, looks at you and flies off (6 to 8 s, cut short by a scroll, key, wheel or tap; the
  `exit` mode in `loader/bird.js`). The page's bird waits until the loader's bird has gone, then arrives as on a
  normal load (5.6). The lines can take chapter 1's shape meanwhile. The loader itself does not change. (Handing the
  loader's bird over into the drawing would be a loader change; a possible later idea for Kees, not part of this
  build.)
- The loader lands "on that box's own crop (its img's object-fit: cover and object-position)". The frame's crop is a
  zoomed head-and-shoulders crop, which object-fit: cover on the full photo cannot give. So the frame should show a
  pre-cropped file (the 4:5 region in 5.2, exported at the widths the site uses) with object-fit: cover, and the
  loader's About picture (`LOADER`, id `about`, in `home/content.js`) should be that same file, so the landing has
  no jump. Check that the loader's own About block still looks right with the tighter crop; if it does not, ask Kees
  before changing the loader's picture.

### 5.11 The text and labels

The text, word for word (the button is "[Contact me]"); the chapter labels in order: Civil engineering,
Architecture, Sustainability, 3D concrete printing, software, AI, Times of transition, Reversible, Bird photography,
Together, One ask. `.superpowers/about-preview/round3/settled.txt` holds the same lines, and
`.superpowers/about-preview/round3/check-text.mjs` checks a page against it.

```text
ABOUT ME
Kees Leemeijer
I started with civil engineering at TU Delft, and was amazed by the fact that so many smart people would come up with the same solutions (ULS and SLS: 1). The optimal answer was already defined. I didn't finish my first year, and switched to architecture.
In architecture, you deal with "wicked problems", where the brief is only a starting point, and the questions you ask yourself, the client, and where you question the brief, shape the outcome. It was about looking for the right question, about understanding the need.
Motivated by sustainability, I contributed to and built a massive open online course at TU Delft, to make housing sustainable. Seven years later, people still follow the same course, and every year it helps them make sustainable choices. I am still proud of that.
I kept moving on to the next field: 3D concrete printing, software, AI. The goal was a search for meaning, often related to architecture and people. When I want answers quickly, I often get a correct answer to the wrong question. I think we all do.
We are in times of transition, where predicting the future is almost impossible. In unpredictability, we often think short term, while taking a step back and reviewing how we are doing becomes most important. When anything can be built, the question becomes what is worth building, and what stands the test of time. I often wonder if the emergence of intelligence, at the trade-off of electricity, is the right sensible path, and potentially a sustainable path forward.
Some changes are reversible, some are not, as they are outside of our influence. We might long for the past, but going back might not be possible anymore.
I kitesurf, play padel, and do photography. Especially bird photography is for me a personal battle, between perfection and efficiency. I like to do things well, and to do them efficiently. In the case of working with birds, the two sometimes cannot coincide. The decisions we make then are even more important: birds don't wait for you, you wait for the birds.
This is also what I aim to do, in my personal life too: fly in search of a goal, and find the right time, person, or place to achieve it. I want to move forward together with others.
In the future, there might be blogs here, stating my questions. For now, I only have one ask:
What's your question?
[Contact me]
```

## 6. How it fits the site

The pattern to follow is the Websites index (`docs/superpowers/specs/2026-12-09-websites-index-build-notes.md` on
`origin/main`): a branch with its own layout, its markup and behaviour in their own module, hooked into
`render.js` and `app.js`. Work from `origin/main`; the main checkout's `main` is 12 commits behind it.

- `home/content.js`: the About branch (`BRANCHES`, id `about`) gets the settled text as data (kicker, heading,
  chapters with label and text, the ask's lead, question and button, the mail's subject and body) in place of today's
  one paragraph, and the portrait's file (5.10). `next: ['contact', 'cv']` and the Explore toggles stay.
- `home/views.js`: `aboutView` returns a view with its own layout (for example `layout: 'about'`) carrying the
  chapters and the portrait (`opts.lead` when the loader lands), instead of today's photo tile and text tile.
- A new module (for example `home/about-view.js`) builds the markup and runs the behaviour: the essay, focus and
  rule, steps, the drawing and the bird, pointer and touch, Contact me's mail link; mount, reveal and unmount like
  `index-view.js`. The scenes are pure functions and can live in their own module (for example
  `home/about-scenes.js`) so tests can call them.
- `home/render.js`: `stageHTML` and `renderView` hand the About layout to that module (as they do for `index`); its
  mount returns the portrait frame as the loader's tile.
- `home/app.js`: on this page the arrow keys and Enter belong to the essay and its controls (section 5.7); after a
  navigation focus goes to the essay.
- `home/home.css`: an "About" section and its phone block, from the mockup's CSS (the stage, the tile, the box, the
  essay, focus, rule, steps, portrait, ask, phones, reduced motion).
- `loader/bird.js`: imported as is.

## 7. Checks and tests

- The text: the rendered page against the settled text, word for word, and no non-keyboard characters in visible
  text (as `check-text.mjs` does).
- Pure parts with `node --test`: each scene returns 25 lines of 72 finite points inside the drawing for a few sizes;
  the current-chapter rule (5.3) for scroll positions at the start, between chapters and at the end; the mail link.
- In a browser at 1440 x 860 and 390 x 844 (and a short desktop window, about 1280 x 720): every chapter's scene and
  perch, a chapter change (text first, then lines, then still), the ending and Contact me's hover, Bird photography's
  wait, wheel over the drawing, keyboard scrolling, phone taps, reduced motion, and a loader pick of About landing in
  the portrait frame. Nothing runs under the box; no motion at rest.
- The existing suite stays green: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`.

## 8. Left to the builder

- File and function names, how the scenes are split into modules, and how the view hooks into `render.js` and
  `app.js`, following the Websites index pattern.
- Exporting the portrait crop (5.10), and whether the header photo also opens the site's lightbox (the mockup does
  not; the live About tile does).
- The exact thresholds of the layout switch (5.8) and how the box behaves on very wide windows, within the rule given.
- Whether full screen stays available on About (it does on every page but the Websites index).
- Anything the mockup does only because it is a mockup: it reloads when crossing the breakpoint, copies the chrome
  statically, and exposes `window.__dbg` for screenshot checks.

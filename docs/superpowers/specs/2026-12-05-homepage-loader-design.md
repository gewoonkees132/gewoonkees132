# Homepage loader: design

Date: 2026-12-05. Status: draft for Kees's approval.

**Round 10 (2026-12-06):** palette, bird size, label sizes, the footer (quotes instead of
skip and key hints) changed; see `2026-12-06-loader-quotes-cool-palette-design.md`, which wins
where the two disagree.
Brainstorm history: `2026-12-05-homepage-loader-brainstorm-notes.md` (rounds 1 to 8) and
the round 9 session summarized here. Homepage context:
`2026-12-05-homepage-tile-tree-brainstorm-notes.md` (items 1b and 1c).

## 0. References

Three mockups Kees approved sit next to this doc. Their numbers (geometry, timings, spring
constants) are the spec wherever this doc does not restate them. All three run as plain
files in a browser and have a fake clock for exact frames (section 10). Their placeholder
pictures live in `.superpowers/shots/img/` (not in git); without them the blocks show their
flat fill and everything else still runs.

- `2026-12-05-homepage-loader-reference.html`: the desktop loader. Bird **B** is the one
  to build (A and C and the settings panel are there for comparison only).
- `2026-12-05-homepage-loader-reference-phone.html`: the phone stack. Mode **"On the open
  picture"** is the one to build.
- `2026-12-05-homepage-loader-reference-pick.html`: the pick, the move into a simplified
  copy of the homepage, and the bird's exit. Ending **"Looks at you, then flies off"** is
  the one to build (the other three endings are there for comparison only).

## 1. Intent

The loader is the first screen of keesleemeijer.com. It asks one question, "What brings
you here?", and offers four ways in: Photography, How I work with AI, Websites I built,
About me. One pick takes the visitor straight into that branch of the homepage's
drill-down mosaic, so each kind of visitor gets a short, dedicated path.

Kees wants it to feel designed, calm and alive, in the family of his own work: the K
logo, the warm off-white of l2fotografie.nl, the CV's teal, and the flat bird from his L2.
Photography logo. A small flat bird is the focus marker. It lives on a row of picture
blocks, notices the pointer and follows slowly, like LoveFrom's bear on lovefrom.com. The
row works like the cynx.io gallery: the chosen block opens wide and the others narrow to
strips. And the pick is "a smooth animation, so it really feels like you never leave the
page": the loader turns into the homepage in one move, and the bird finishes its part on
the homepage before it flies off.

Kees's words along the way: "a clean dynamic loader that fits the logo and overall
style", "the birds deciding", "a curious, bird slowly following your suggestion like a
nudge", "slow and smooth styling, similar to the panda bear in lovefrom", and in round 9
for the head: "the curious character, and some playfulness".

## 2. Goals, non-goals, anti-goals

Goals
- A visitor understands the four choices at a glance and can pick with pointer, touch or
  keys.
- The pick never cuts or fades to a blank screen: the picture you were looking at becomes
  part of the homepage.
- The bird reads as one character with a curious, playful head, moving slowly and
  smoothly, never twitchy.
- Works on phones, with reduced motion, by keyboard and with a screen reader.

Non-goals
- The homepage itself, its mosaic and its own drill-down zoom (the homepage thread). This
  doc only states what the loader needs from it (section 7).
- Curating the real pictures and captions per branch (the homepage thread). The loader
  takes whatever pictures it is given.
- Dark mode. See 9.4 for what must stay easy.
- Birds A and C, the settings panels, the other endings, the Replay buttons: mockup only.

Anti-goals (would make it a failure even if it works)
- A pick that feels like leaving one screen for another.
- A bird that looks generic or clip-art, or no longer matches the L2 logo.
- Busy, bouncy or fast motion. The LoveFrom restraint is the bar.
- A heavy download: no animation runtime, no framework, no build step.

## 3. Constraints

- Static site on Cloudflare, plain HTML and ES modules, no build step (see `index.html`,
  `js/`, `_headers`). The loader adds no dependencies.
- The draft homepage `draft/index.html` belongs to the homepage thread. Do not edit it
  while building the loader; the integration is the contract in section 7.
- Look: background `#F2EEE5`, teal `#0E8192`, ink `#1f2328`, Nunito, the K logo (SVG in
  `draft/index.html` and `cv/favicon.svg`).
- Visible text follows `C:\Users\kees_\acquisition\voice.md`: keyboard characters only,
  no em dash, American spelling.
- Work starts from `main`; commit only when Kees asks.

## 4. Approaches

1. **Stand-alone loader module the homepage calls (picked).** `loader/loader.js`,
   `loader/bird.js` and `loader/loader.css` draw the row, the slivers and the bird at
   runtime, ported from the references. The homepage calls it once and hands it the
   elements to fly into (section 7). Fits how the site is written, works with any
   homepage build, and keeps the bird reusable.
2. **A custom element `<kl-loader>` with shadow DOM.** Same code, sealed styles. Rejected:
   nothing else on the site uses custom elements, and fonts, focus and screen-reader
   handling take extra work inside the shadow root; the pick also has to reach into the
   homepage's DOM, which a sealed element makes harder.
3. **Dropped early:** writing it into `draft/index.html` (another thread owns it), and an
   animation tool such as Rive or Lottie (the bird would be redrawn in an editor, adds a
   player download, and loses the code rig that redraws the body every frame; Lottie
   cannot react to the pointer).

Kees picked approach 1.

## 5. The loader (what Kees decided)

### 5.1 The screen (desktop)

- Full viewport over the homepage, background `#F2EEE5`.
- Top: the K logo (about 38 x 45 px). Under it the kicker "Kees Leemeijer" and the
  question "What brings you here?" (Nunito 800, about 24 px).
- Middle: the row of four blocks with the bird. No supporting line; blocks stand on a
  shared baseline.
- Bottom: "Skip, show me everything" and the key hint "Arrow keys or 1-4, Enter open,
  Esc skip" (keys shown as small `kbd` chips).
- Intro (first visit, reference timings): the K bar fills, then the K arm swings in
  (0.95 to 1.4 s), the question fades in (1.3 s), the blocks rise in one after another
  (from 1.45 s, 160 ms apart, 900 ms each, soft overshoot), the bird flies in from the
  right and lands on the first block (from 2.7 s). See 8.1 for how the bar ties to
  loading.

### 5.2 The row and the picture slivers

- Row geometry in SVG units (reference viewBox `-44 -236 578 290`): width 490, gaps 10.
  Before the first block opens all four are equal (115 wide). Once a block is open: open
  214 wide, the others 82. **Even heights**: 140, the open block 180. Corners radius 10,
  no outlines.
- Widths and heights move on critically damped springs (omega 7.5).
- **Narrow blocks are picture slivers:** each shows the picture it last showed, in a warm
  gray duotone (`#5a554c` to `#ebe5d9`), cropped around a focus point so the subject
  stays in view. A block that closes keeps the picture it was showing, now toned.
- **The open block** shows its branch's pictures edge to edge in color, cross-fading
  every 4.8 s (fade over the last 30 %, sine ease) with a slow zoom from 1.06 to 1.0. The
  color fades in over the toned sliver as the block opens.
- **Labels under the row:** narrow blocks show their label muted, on two lines where
  needed; the open block shows its label in ink with a teal dot and the current picture's
  caption under it. The narrow label fades out by 30 % openness and the open one fades in
  from 50 %, so they never overlap.

### 5.3 How the row responds (Kees's settings, now constants)

- **Opens as soon as you point:** pointing at a block's column opens it at once; the bird
  follows afterwards.
- **Follows your pointer anywhere:** the pointer's column above the row counts, not only
  the block under it. Left of the row counts as the first block, right of it as the last.
- **Waits 0.25 s** before the bird sets off toward a new suggestion.
- **Flight speed 0.85x** (base flight 800 to 1800 ms, hop 600 to 1400 ms, divided by the
  speed).

### 5.4 The bird

The bird is **B, "closer to L2"**, with **A's legs, shortened**. Geometry is in the
desktop reference (`VARIANTS.l2`, `makeBird`, `B_WING`, `B_DX`, `B_DY`). In words:

- Drawn from Kees's L2 logo (`Artboard 4.svg` in his Bird-portfolio repo; his own
  artwork): a big round teal head, a comma body that ends in a point, a long ink wedge
  wing with a straight top edge and a round lower edge, a large ink dot eye, a small sharp
  ink beak set off by a gap. L2's blue and gold are not used.
- Every part is separated by one thin gap width (background-colored cut, 1.2 units at
  bird scale), the beak included.
- Two ink legs (1.35 wide) with small forward toes; about 3.5 units of leg show.
- The body is redrawn every frame from the head's current position, so head moves never
  kink the outline, and the body stays whole when the wing opens.
- The wing is one shape that folds on the back and turns about its root to fly; a darker
  teal far wing (`#0A5F6B`) appears behind it as it opens.
- The head turns like a ball: profile, three-quarter, facing you (two eyes, a small beak
  pointing down), and looking back over its shoulder (through the back of the head).
- Drawn at 1.3x in row units, facing right at rest (mirrors to face left).
- New in the pick reference: the legs can walk (each foot swings forward while lifted).

### 5.5 How the bird moves on the row

All motion runs on springs; the state only picks targets (reference `Loader.think`,
`Loader.drawBird`):

- **Attention** rises when the pointer comes within 280 units (omega 4.5) and fades
  slowly when it leaves (omega 1.4). Head first: the head turns toward the pointer (60 %
  of the angle, -26 to 28 degrees, times attention).
- **Facing:** the body turns only when the pointer stays behind it; before a trip it
  turns first, then crouches (260 ms), then flies.
- **Flight:** a Hermite curve to the moving target perch. A new suggestion before 80 % of
  a flight bends the path from the current velocity. Wingbeats at 3 Hz in bursts (640 ms
  of every 1000) with glides, a flare over the last 20 %.
- **Landing:** a soft squash (380 ms); the block dips 3.2 on a softer spring (stiffness
  140, damping 17); from 0.42 to 1.65 s the bird peeks down at its block.
- **Idle:** breathing (1.2 % over 3.2 s), blinks every 2.6 to 5.8 s (sometimes twice),
  looks around every 2.4 to 5 s, settles its wing every 9 to 15 s. No idle hop.

**The five head moves (all on; Kees: "keep all interactions"):**

1. **Eyes lead the head.** The eyes shift toward where the head is about to go (and a
   little toward the pointer) and settle as the head arrives. A big head turn gets a
   blink.
2. **Tilts its head when you stop.** Pointer still for 0.8 s: a clear tilt (about 20
   degrees) with a little overshoot, a second look the other way, then a smaller tilt,
   cycling slowly. The head roll uses an underdamped spring (omega 7.5, zeta 0.55).
3. **Stretches up to look.** Pointer held above the bird (within 120 units): the head
   lifts about 3.2 units and tilts up; the body stretches with it.
4. **Looks back over its shoulder.** Pointer behind the bird: after 140 ms the head turns
   back to watch it; the body turns about a second later.
5. **Turns to look at you.** Pointer resting on the bird: after 380 ms it turns its face
   to the viewer, then tilts its head one way and the other. About one idle look-around
   in seven is a glance at the viewer.

Close and still pointer (within 70 units of the head): two small lean-in bobs, again
every 2.6 s.

### 5.6 Phones (Kees picked the stack, with the bird on top of the open picture)

Reference: `-reference-phone.html`, mode "On the open picture".

- The four pictures stack vertically, full width (screen width minus 40 px). The open
  picture is 178 px tall, the others 58 px; gaps 6 px.
- Under each picture its name on one line (about 12 px): muted when narrow; the open one
  in ink (about 13.5 px) with the teal dot and its caption after it.
- **The bird stands on top of the open picture**, at 72 % of its width. The stack opens a
  56 px ledge above the open picture for it. When another picture opens, the bird hops up
  or down to it; the old ledge closes only after the bird has left it.
- Before the first landing all four pictures are equal height; the bird flies in from the
  top right and lands on the first.
- Touch: tap a picture to open it (no wait); tap the open picture to pick it. A finger
  resting on the screen (press and hold) counts as the pointer, so all five head moves
  work while it is held. A tap on the bird makes it turn to look at you.
- Same bird, same springs and timings, at about 1.2x in screen pixels.

### 5.7 Keys

- Arrow keys and 1 to 4 move the suggestion (the block opens, the bird follows without
  the wait). Enter picks the open block. Esc skips.

## 6. The pick: one move into the homepage

Reference: `-reference-pick.html` (ending "Looks at you, then flies off"). The homepage in
the reference is a simplified copy of `draft/index.html`; the real one follows section 7.

### 6.1 The picture becomes the first tile (0 to 0.72 s)

A pick (click or tap on the open block, or Enter) counts at once, wherever the bird is.

- 0 s: the question, kicker, skip and key hint, and the labels fade out over 0.25 s. The
  other blocks step down 26 units and fade over 0.5 s, 40 ms apart by distance from the
  picked block.
- 0 to 0.7 s: the picture the open block is showing travels from the open block's rect to
  the rect of the branch's first tile on the homepage, corners 10 to 8 px, and gains the
  homepage's focused-tile shadow (`0 14px 34px rgba(40,34,20,.18)`). At the same time the
  loader's K travels to the homepage's logo spot and scales to its size. Both use the
  homepage's own ease, `cubic-bezier(.2,.7,.2,1)`.
- From 0.35 s: the homepage's chrome comes in with its own existing animations (path
  crumbs, side buttons, caption, status bar).
- From 0.45 s: the other tiles come in around the picture (the homepage's `tileIn`, 45 ms
  apart), in gray as unfocused tiles.
- 0.72 s: the real first tile shows, with the same picture and the same crop; the moving
  copy and the loader layer are removed. Only the bird remains above the page.

One clock drives all of it (the same clock as the bird), so every frame can be checked.

### 6.2 The bird's exit (about 8 to 9 s, the page is usable throughout)

The bird is decoration from here on: it ignores the pointer and never blocks clicks.

1. **To the K.** At the pick it crouches (0.26 s) and flies to the K in the homepage's
   corner (about 1.5 s), shrinking on the way to about half the K's height (about 17 px
   on a 34 px K). The path is a rising arc that settles onto the K from just above. If it
   was already flying, the path bends toward the K.
2. **On the K.** The K dips 1.3 px under it. It rests 0.7 s and looks around.
3. **The drop.** A gentle 0.56 s hop from the K onto the top of the first letter of the
   path, wings half open, looking down where it lands.
4. **The walk.** It walks along the tops of the capital letters of the path (for example
   "KEES LEEMEIJER / PHOTOGRAPHY") at about 85 px/s, 3.2 strides a second, with a
   pigeon-like head bob, getting slightly smaller (to about 84 %). Each letter dips 1.1 px
   under its feet and springs back. The walk never takes longer than 3 s: on a longer path
   it walks faster (Claude's call; "KEES LEEMEIJER / PHOTOGRAPHY" takes about 2.8 s).
5. **Looks at you, then flies off.** On the last letter it stops, turns to face you and
   tilts its head (about 1 s), turns back, crouches (0.22 s), and flies off over the top
   right of the page with wingbeats (1.4 s). Then it is gone.

In total: about 3 s to reach and leave the K, up to 3 s of walking, and about 3 s to look
and fly off.

### 6.3 On phones (Claude's call)

The same move: the open picture travels into the first tile of the phone homepage, the K
to its corner, the other pictures step down and fade. The bird does the same exit, but it
walks only the part of the path that is visible in the phone's top bar and stops on the
last fully visible letter. If fewer than four letters show, it skips the walk: it looks at
you from the K and flies off.

## 7. The module and the contract with the homepage

### 7.1 Files (Claude's call on names and place)

- `loader/loader.js`: the dialog, row or stack, slivers, intro, input, the pick move and
  the public API.
- `loader/bird.js`: the bird's drawing, rig and behavior, including the walk and the
  exit. It takes its perch points, the pointer and the path letters from its caller.
- `loader/loader.css`: layout and type for the loader (scoped under one root class).
- `loader/demo.html`: a stand-alone page that opens the loader with placeholder content
  and a stand-in homepage (like the pick reference), with the fake clock.

Top-level `loader/` sits beside `cv/`, so any page imports `/loader/loader.js`.

### 7.2 The API (Claude's proposal; the builder may refine names)

```js
import { openLoader } from '/loader/loader.js';

openLoader({
  choices: [            // exactly four, in row order
    { id: 'photography', label: 'Photography',
      pictures: [ { src, caption, focus: [0.47, 0.62] }, ... ] },   // focus optional, default center
    ...
  ],
  firstVisit: true,     // full intro; false = short intro (8.1)
  preload: [ ...urls ], // extra images to warm up while the K bar fills (optional)

  // Called the moment the visitor picks. The homepage renders that branch under the loader
  // (no zoom of its own, tiles not yet animated in), with the picked picture as the first
  // tile, and returns the elements the loader moves into.
  async onPick(id, picture) {
    return { firstTile, logo, path, revealChrome, revealTiles };
    // revealChrome() starts the path, side buttons, caption and status bar (at 0.35 s);
    // revealTiles() starts the other tiles' entrance (at 0.45 s).
  },
  // Skip: the four pictures the blocks are showing, in row order. Same return shape, with
  // tiles: [the four branch tiles on Home] instead of firstTile (see 9.1).
  async onSkip(pictures) { ... },
});
```

### 7.3 What the homepage must do (for the homepage thread)

- On `onPick(id, picture)`: render the branch view in place, without its own zoom, with
  `picture` (same `src`, crop around the same `focus`) as the first, focused tile. Keep
  the first tile hidden, and hold back the chrome (path, side buttons, caption, status
  bar) and the other tiles until the loader calls `revealChrome()` (at 0.35 s) and
  `revealTiles()` (at 0.45 s); the loader shows the first tile itself (at 0.72 s). Return
  the first tile, the logo and the path elements and the two reveal functions.
- On `onSkip(pictures)`: the same for Home, using the given pictures as the four branch
  covers for that render where it can, and returning the four branch tiles.
- On phones, keep the start of the path visible in the top bar (the bird walks only the
  visible part, 6.3).
- Keep the top bar's path as text on one line, with free space above it for the bird to
  walk on (the draft's 72 px bar works).
- Skip and reopen: section 9.1 and 9.2.

The loader wraps the path's letters in spans for the walk and restores the original markup
when the bird has left, so the homepage needs nothing special for the letter dips (Claude's
call).

### 7.4 Ownership while open

The loader builds its own DOM in one root element appended to `body` and removes it when
the move ends; the bird's layer stays until the bird has flown off. The loader stops its
animation loop when everything is gone and pauses it while the tab is hidden. The
homepage owns the first-visit flag (localStorage) and when to call `openLoader`.

## 8. Loading and the intro

### 8.1 The K logo and loading

The K's bar fills with the real loading progress of the first picture of each choice plus
`preload`, as the draft does today. The rest of the intro waits for the bar, with a
minimum of 0.9 s on a first visit and a cap of 4 s (whatever has not loaded by then shows
its flat block fill and fades in when it arrives). With `firstVisit: false` the pictures
are usually cached: the bar fills at once and the intro runs about twice as fast.

### 8.2 Input during the intro (Claude's call)

- Esc and "Skip, show me everything" work from the moment the loader opens.
- Keys, clicks, taps and pointing count as soon as the blocks have risen (about 2.3 s on a
  first visit). Opening on point works before the first landing too.
- If the visitor does nothing, the bird flies in and lands on the first block. Pointing
  or a key during its fly-in opens that block at once and bends the flight there.

## 9. Behavior the references do not cover (Claude's calls, for Kees to check)

### 9.1 Skip

Skip ("Skip, show me everything" or Esc) uses the same move into Home, so skipping also
never leaves the page: each of the four blocks travels to its branch's tile on Home
(blocks without a matching tile on screen fade), the K goes to the corner, and the bird
does the same exit over the path ("KEES LEEMEIJER"). The loader passes the four pictures
the blocks are showing, so Home can show the same ones; the narrow blocks' warm duotone
cross-fades into Home's gray during the move. If this turns out too much for its value,
the fallback is a 0.4 s cross-fade into Home with the K sliding to its corner.

### 9.2 Coming back

The K logo on Home and the "What brings you here?" pill reopen the loader: it fades in over
the page (0.4 s) with the short intro, and the bird flies in from the right as on the
first visit. No reverse of the pick move.

### 9.3 Navigating during the bird's exit

If the visitor navigates while the bird is still on the K or walking (a click, a key, a
scroll), the bird skips the rest and flies off at once from where it is. A window resize
just re-measures the path.

### 9.4 Keep easy for later

- The bird's gap color is the loader's background color (one CSS variable), so a dark
  background later only changes that value.
- `bird.js` takes everything from its caller, so the bird can be reused elsewhere.

### 9.5 Reduced motion

With `prefers-reduced-motion: reduce`: no flights (the bird appears perched on the
suggested block, with a short cross-fade when it changes block), blocks change size
without springs (a short fade instead), no picture zoom or cross-fade, no head tilts or
bobs (blinks stay). The pick cross-fades the loader into the homepage in 0.3 s; the bird
fades with the loader and does not walk.

### 9.6 Keyboard and screen readers

- The loader has `role="dialog"`, `aria-modal="true"`, labelled by the question; focus
  stays inside it while open.
- Each choice is a real focusable button with its label (and the open one's caption as
  its description). Focus follows the suggestion; arrow keys and 1 to 4 move it; Enter
  picks; Esc skips. The bird and the pictures are `aria-hidden`.
- On a pick, focus moves to the homepage's first tile and the branch name is announced;
  on skip, to Home's first tile.

### 9.7 Size on large screens

The row scales with the viewport but is capped at 2 px per row unit (row about 980 px
wide, bird about 90 px tall at most). Labels and captions are HTML at fixed sizes on every
screen (narrow labels 13 px, the open label 15 px, the caption 12 px), positioned from the
blocks' geometry each frame.

### 9.8 Other calls

- One bird. Labels stay on the narrow blocks so a first-time visitor can read all four.
- The turn-around before a flight keeps round 8's flat flip; using the head turn there is
  a possible later polish.
- If a picture fails to load, its block keeps the flat fill `#E7E0D2`.

## 10. Left to the builder, and how to check

Left to the builder
- Code structure inside the modules, naming, and how springs and state are split.
- How the HTML buttons and the SVG art are layered (the requirement is in 9.6).
- The exact phone breakpoint and sizes, within 5.6.
- How the demo page fakes content and how the fake clock is wired.
- Performance details (one requestAnimationFrame loop, no layout reads per frame except
  where the references read the homepage's rects).

How to check
- `loader/demo.html` in a browser for the feel; headless Edge with the fake clock for
  exact frames (helpers in `.superpowers/shots/`: `shot.sh`, `frames.sh`, `zoom.sh`). The
  references take `?sim=<ms>`, `&pt=<ms>:<x>:<y>`, `&keys=<ms>:<k>` (desktop), `&taps=`
  and `&hold=` (phone), `&pick=<ms>:<k>` (pick).
- Compare against the references at the same fake-clock times: the intro (0 to 4 s), a
  flight across the row, each of the five head moves, a landing, the phone stack hops, the
  pick move (0 to 0.72 s) and the bird's exit (to about 9 s after the pick).
- Phone at 360 px, reduced motion on, keyboard only, and a screen reader pass.

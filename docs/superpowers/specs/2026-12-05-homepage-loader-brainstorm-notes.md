# Homepage loader: brainstorm notes (handoff, 2026-12-05, after round 8)

Working notes from the loader side sessions, written so the next session can continue
without re-asking. Not the design doc: no design is approved and nothing beyond
throwaway mockups is built. The homepage context lives in
`2026-12-05-homepage-tile-tree-brainstorm-notes.md` (items 1b and 1c cover the loader).
A parallel thread owns the rest of the homepage: stay on the loader.

## Round 9 outcome (read this first)

Round 9 ended with the design written up in `2026-12-05-homepage-loader-design.md`
(waiting for Kees's approval), plus three reference mockups next to it (desktop, phone,
pick). Kees's round 9 decisions: bird B ("closer to L2") with A's legs, shortened; all
five head moves kept; phones get a vertical stack with the bird on top of the open
picture; build approach 1 (a stand-alone `loader/` module the homepage calls); the pick is
one smooth move into the homepage ("so it really feels like you never leave the page");
after the pick the bird lands on the K, walks along the path, looks at you and flies off.
The sections below are the history up to round 8.

## Next session: what Kees asked for

After round 8 Kees wrote: "This looks good, can we build a next iteration in a new
session, i like the picture slivers, the bird itself should be refined further, 3
variants, can we build this in a new session."

So the next session (round 9):

1. **The blocks: picture slivers.** Settled. Round 8's slivers are the base (each narrow
   strip shows its own first picture in a warm gray duotone; the open block shows the
   pictures in color). Polish them; the placeholder pictures stay until the other
   thread curates real ones.
2. **The bird: refine it further, in three variants** Kees can compare live. Round 8's
   bird is the starting point (see "The bird" below). Keep the L2 family (teal body, ink
   wing, sharp ink beak, thin gaps) and round 8's motion system (springs, head first,
   curious moments). Claude's proposal for the three: vary the drawing, not the motion,
   so Kees compares one thing; for example (a) round 8 refined (cleaner proportions,
   smaller head-to-body joins), (b) closer to the L2 logo itself (rounder body, wing as
   a near quarter-disc, no visible legs while perched, dot eye larger), (c) a slimmer,
   longer-tailed songbird. A switch in the side panel, like round 8's block styles.
   Kees may overturn this.
3. Then lay out build approaches in a message of their own, size the work, and write
   `docs/superpowers/specs/2026-12-05-homepage-loader-design.md` with a builder check
   and Kees's approval. Skip a separate plan unless Kees asks.

## Settled (don't re-ask)

From before the loader sessions:

- The loader is the first screen. One question, "What brings you here?", four answers:
  Photography, How I work with AI, Websites I built, About me. A skip link goes to Home
  with everything.
- One step: a pick lands in that branch of the drill-down mosaic.
- First visit only. The K logo on Home and a "What brings you here?" toggle bring it back.
- Keys: 1 to 4, arrows, Enter, Esc to skip.
- The look stays: warm off-white `#F2EEE5` (from l2fotografie.nl), the CV's teal
  `#0E8192`, Nunito, the K logo (SVG in `draft/index.html` and `cv/favicon.svg`).

From the loader sessions (rounds 1 to 7):

- A row of four blocks with a bird that flies over them and lands, like
  https://www.lovefrom.com/ (the bird flies in and the letter dips when it lands). The
  bird is the focus marker. The bird stays an original drawing.
- 2D, side view (elevation). No supporting line. The K above, at the top of the screen.
- **The bird: Sketch 3, refined, then given a full body and full wings (round 7).**
  "Sketch 3" was the bird built like the L2. Photography logo (see Kees's shorthand
  below) in the K's colors: teal body, ink wing, sharp ink beak, thin gaps between the
  parts, on two thin legs.
- **The row works like the cynx.io gallery** (https://cynx.io/): the chosen block opens
  wide and the others narrow to strips. Kees: "for the landscape https://cynx.io/ this
  is a good gallery reference".
- **The bird decides** ("for the tiles, with the birds deciding"): pointing is a
  suggestion; the bird notices, looks, leans and follows slowly.
- **The open block ("pop-up") holds pictures and content** ("the pop-ups should contain
  images//content"). Round 7: pictures from the branch cycling slowly, a teal band
  with the label and a caption per picture.
- **Kees's settings at the end of round 7** (read from the companion's server log, his
  last values):
  - waits before it goes: **0.2 s**
  - flight speed: **0.55x** (slow; base flight 600 to 1800 ms divided by speed)
  - the block opens: **as soon as you point** (the bird follows afterwards)
  - the bird follows: **your pointer, anywhere** (the pointer's column above the row,
    not only the block under it)
  - block heights: **even, like cynx** (all the same height; the open block still pops
    up taller)
  He tried both open modes and speeds from 0.55x to 1.25x before settling. This turns
  the earlier "teal focus changes when the bird arrives" idea around: the focus follows
  the pointer at once and the bird is the slow, curious follower.
- **Kees's settings at the end of round 8** (read from `state/events`, his last values):
  wait **0.25 s**, flight speed **0.85x** (up from 0.55x: the round 8 bird flies slower
  per unit of speed, with glides and a landing flare, so he sped it up), opens **as soon
  as you point**, follows **your pointer, anywhere**, heights **even**, blocks
  **picture slivers**. Use these as the round 9 defaults.
- **The narrow blocks show picture slivers** (round 8 pick, over flat icons and ink
  strips). The flat icon set from round 8 stays in the file in case it is useful
  elsewhere, but it is not the loader's look.
- **Round 8 styling Kees accepted ("This looks good")**: no outlines, all four corners
  rounded (radius 10), the open block is the picture edge to edge, labels under the row
  (muted on the narrow blocks; on the open block the label in ink with a teal dot and the
  picture's caption under it).

## Kees's shorthand

- **"L2"** means L2. Photography (https://l2fotografie.nl/), his own photography site.
  Its logo is a flat bird: a round blue comma-shaped body, a black wedge wing, a small
  gold triangle beak and a dot eye, in a circle on a rounded black tile. Source SVGs:
  `C:\Users\kees_\OneDrive\Documents\GitHub\Bird-portfolio\public\files\logo\SVG\`
  (`logo_2.svg`, `logo.svg`; also category marks: house, person). This is Kees's own
  artwork, so the loader bird may borrow from it freely.
- **"K2"** was never pinned down; read as the K logo (solid ink, smooth tapering
  curves). Kees picked the sketch closest to L2 anyway.

## What Kees asked for, in order (his words)

1. Brief: "this looks very clean, can we elevate it [...] and the 4 directions should look
   cleaner almost like a set of designed icons together." Earlier: "a clean dynamic loader
   that fits the logo and overall style."
2. On "should the cards keep their photos": "4 icons that almost weave together like a
   escher painting, like a selectable branching landscape".
3. Round 1: "interlocking pieces works the best, but it really needs a design revision".
4. Round 2: "woven is better, could it be 4 tiles of varying height, as a little landscape
   a bird could fly on, like https://www.lovefrom.com/ where when the bird hits, the block
   slightly moves down".
5. Round 3: "i like this but it really needs to be 2D like vector art".
6. Round 4: "Elevation is the goal, but it shoud be no supportin gline, and the bird should
   have more of its own style, logo should be above it."
7. Round 5: "it needs to be drawn like K2, but with sharp features like L2, on the specific
   tiles, and the bird and the flow, animation a curious, bird slowly following your
   suggestion like a nudge".
8. Round 6a (three bird sketches mixing the K and the L2 bird): "sketch 3 but refined, for
   the landscape https://cynx.io/ this is a good gallery reference. for the tiles, with
   the birds deciding."
9. Round 6 (live spike with settings): "can it get thefull wings and body, also and pass me
   the tab, also the pop-ups should contain images//content. can you pass me the link
   afterwards"
10. Round 7 (full bird, pictures in the open block): set the settings above, then asked for
    "improving the styling and design of the 4 containers, making the bird more smooth,
    and more clean in design, embracing its curious character, but slow an smooth
    stylling. simular to the pandabear, in lovefrom".
11. Round 8 (calm curious bird, three block styles): "This looks good, can we build a next
    iteration in a new session, i like the picture slivers, the bird itself should be
    refined further, 3 variants, can we build this in a new session."

## LoveFrom's "panda bear" (looked at in round 8)

What Kees calls the panda is LoveFrom's bear: a black silhouette bear built from a blob
outline and circles, drawn live into an SVG (script chunks `bearBlob_original` and
`bearBlob_iceberg`; `?beartype=original&nodelay=1` shows it at once; it plays about 60 s
after load otherwise). It walks in from the right (about 8 s to reach the wordmark),
stops at the comma, lowers its head to sniff it (about 1.5 s), climbs onto the letters
one paw at a time, walks over them while they dip under its weight, and climbs down the
L (about 33 s in all). A stride takes about 1.1 s.

From its code: a pointer noticer whose attention is a soft spring (rises in about 0.5 s,
fades about three times slower); it only notices a pointer in front of it, inside its
vision cone, and moving gently; it slows down and stops to sniff, with pauses between
sniffs and a damped return; a "look at user" head turn (turn, pause, small tilt, hold,
turn back, all on S-curves); ears squash a little during the turn. Captured frames:
`.superpowers/shots/lf/sheetA.png` (whole walk), `sheetB.png` (gait), `sheetC.png`
(sniff and climb), `r8-panda.png` (the strip in the round 8 side panel). Capture method:
load the page with an `initScript` that samples the big SVG's `innerHTML` every 100 ms
into `window.__F`, dump it with `evaluate_script` to a file, and render contact sheets
with `lf/mksheet.js`. Only the ideas went into the bird; none of the artwork.

## Where the design stands (round 8 mockup)

File: `.superpowers/brainstorm/10378-1796478677/content/loader-calm-r8.html` (working copy
`.superpowers/shots/r8-loader.html`). Base to build on.

- **Screen:** as round 7: K at the top (bar fills 0 to 0.9 s, arm 0.95 to 1.4 s), "Kees
  Leemeijer", the question (fades in at 1.3 s), the row, skip and key hints ("Arrow keys
  or 1-4, Enter open, Esc skip"; no arrow glyphs).
- **Row** (SVG units, viewBox `-44 -236 578 290`): width 490, gaps 10. Equal blocks (115)
  before the first landing; then open 214, narrow 82. Heights even 140, the open block
  180 (varied [170, 124, 146, 96] still in the settings). Widths and heights move on
  critically damped springs (omega 7.5). Corners radius 10 all round, blocks stand on the
  baseline. Blocks rise in from 1.45 s, 160 ms apart, 900 ms each, soft overshoot.
- **Block styles** (class on `#art`, `--blk` is the block fill): `v-slivers` (picked):
  fill `#E7E0D2` under the branch's first picture through a duotone filter `#duo`
  (luminance, then a table from `#4a463f` to `#e9e3d7`); `v-icons` and `v-ink` kept for
  reference.
- **Open block:** the branch's pictures fill it, cross-fading every 4.8 s (fade over the
  last 30 %, sine ease) with a slow zoom from 1.06 to 1.0. In slivers mode the color
  pictures fade in over the toned sliver as the block opens.
- **Labels under the row** (y 17): narrow ones muted, two lines, fitted to the width; the
  open one in ink with a teal dot and the caption under it. The narrow label fades out by
  30 % openness and the open label fades in from 50 %, so they never overlap.
- **The bird drawing** (`BIRD` in the file; feet at 0,0, facing right, drawn at 1.3):
  belly circle (2.6, -13.2) r 9, head circle (5, -24.8) r 6; the breast is one cubic
  from the belly (angle 6) to the head (angle -24), so the front is a single convex
  curve; the back is concave, following the wing's arc. Wing: one circular segment from
  the tip (-19.6, -7.4) to a root tucked inside the head (70 % radius at -150 degrees),
  sagitta 27 % of the chord, ink, cut from the teal by a 2.1 background-colored stroke
  (`paint-order: stroke`). The same wing rotates about its root: 0 folded, positive opens
  it upward. Far wing: same shape in `#0A5F6B`, shifted (3.4, -1.4), scaled .92, angle
  about 12 higher, fades in as the wing opens. The head (circle, beak, eye) is its own
  group that turns about the head center, so the outline never changes; the beak and eye
  draw above the wing. Beak: ink triangle 5.4 long with a 1.5 gap; eye dot r 1.25; two
  ink legs 1.5 wide that tuck in flight. `?big=1&sim=0` renders six poses large
  (`r8-poses.png`).
- **The bird motion** (`Loader.think`, `Loader.drawBird`): the state picks targets and
  springs move everything (pitch, head angle and offset, wing, far wing, head flip,
  legs, facing).
  - Attention: a spring toward 1 when the pointer is within 280 units (omega 4.5) and
    back toward 0 when it leaves (omega 1.4, slower).
  - Head first: the head turns toward the pointer (60 % of the angle, -26 to 28
    degrees, times attention). Pointer still for 0.8 s: the head tilts up 11 degrees.
    Still and within 70 units of the head: two small lean-in bobs (220 ms each), again
    every 2.6 s.
  - Facing: it turns only when the pointer stays behind it for 450 ms; before a trip it
    turns first and then crouches (260 ms).
  - Flight: a Hermite curve from the perch to the moving target perch (the target moves
    while the row springs open). Same durations as round 7 (hop 600 to 1400 ms, flight
    800 to 1800 ms, divided by speed). A new suggestion mid-flight (before 80 %) starts
    a new curve from the current velocity, so the path bends. Wingbeats at 3 Hz in
    bursts (640 ms of every 1000) with glides at 40 to 48 degrees; a flare over the last
    20 % (wings to 104, body pitched back 12). Pitch 13 forward in flight. The apex stays
    below feet height -200.
  - After landing: a soft squash (380 ms), the block dips 3.2 on a softer spring
    (stiffness 140, damping 17), and from 0.42 to 1.65 s the bird peeks down at the block
    (pitch 13, head 24 down).
  - Idle: breathing (1.2 % over 3.2 s), blinks every 2.6 to 5.8 s (sometimes twice),
    looks around every 2.4 to 5 s, about one in five a glance back over the shoulder
    (head flip), and settles its wing every 9 to 15 s. No idle hop.
- **Pick (click or Enter)** and **Esc** as round 7 (toasts).

## Calls Claude made (Kees can overturn any)

- One bird (Kees wrote "birds" once).
- Labels stay on the narrow blocks (cynx has none) so a first-time visitor can read all
  four choices.
- The open block grows taller (180) so the pictures and band fit; it reads as the
  pop-up.
- L2's blue and gold are left out; the bird uses ink and teal only.
- The pictures and captions are placeholders; real content per branch comes from the
  other thread's curation.
- The K is the loading indicator; the teal marks the open block (round 8: the teal dot
  before the open block's label, the picture itself carries the block).
- Round 8: labels moved under the row so the blocks are pure pictures and tones.
- Round 8: no outlines; corners rounded all round; blocks stand on the baseline.
- Round 8: no idle hop and smaller squashes (LoveFrom's restraint).

## Open questions, most important first

1. The bird: three refined variants (next session's job), and which one Kees keeps.
2. The open block's content beyond pictures and a caption: a line about the branch, an
   "Open" button? Asked in round 7, not answered.
3. What happens on a pick, and how it hands over to the mosaic zoom. Does the pick still
   need the bird now that the block opens at once?
4. Phone layout (four blocks on a narrow screen) and reduced motion (bird appears without
   flying; no spring; no picture zoom).
5. Accessibility: keyboard focus and screen reader announcements are immediate; the bird
   is decoration on top.

## Files

- Mockups, `.superpowers/brainstorm/10378-1796478677/content/`: rounds 1 to 5 as before
  (`loader-woven.html`, `loader-interlock-v3.html`, `loader-landscape-v2.html`,
  `loader-2d-r4c.html`, `loader-elev-r5b.html`), round 6a `loader-birds-r6.html` (three
  bird sketches plus the K, the L2 logo and round 5's Bird 1 as references), round 6
  `loader-nudge-r6.html` (live spike, wedge bird, settings panel), round 7
  `loader-pop-r7.html`, round 8 `loader-calm-r8.html` (current), the `r7-*.jpg`
  pictures and `r8-panda.png`.
- Working copies and checks, `.superpowers/shots/`: `r6-birds.html`, `r6-loader.html`,
  `r7-loader.html`, `r7-birdtest.html` (bird poses large), `shot.sh` (headless Edge
  screenshot of a file in shots/: `./shot.sh <file> <png> [W,H] [query]`), `img/`.
  Screenshots: `r7-frames.png`, `r7-check.png`, `cynx-a.png` to `cynx-e.png` (the cynx
  gallery), `l2logos.png` (all L2 logo SVGs), `lovefrom-24000.png`.
  Round 8: `r8-loader.html`, `r8-poses.png`, `r8-intro.png`, `r8-move.png`,
  `r8-curious.png`, `r8-zoom.png`, `r8-looks.png`, `r8-full.png`; `lf/` holds the
  LoveFrom contact sheets and `mksheet.js`. Two new helpers: `frames.sh <html> <png>
  <query> <t1> <t2> ...` tiles the row area of several fake-clock frames (3 per row),
  and `zoom.sh <html> <png> <x0,y0,x1,y1> <query> <t1> ...` crops one box (screenshot
  pixels at 1400x900) and enlarges it 3x, for checking head moves. Both use Python PIL.
- The round 6 and 7 mockups have a fake clock built in: `?sim=<ms>` renders the frame at
  that time; `&pt=<ms>:<x>:<y>,...` moves the pointer in art units (`<ms>:out` leaves);
  `&keys=<ms>:<0-3>` presses a number (`E` for Enter); `&debug=1` prints the state;
  settings by query: `&wait=200&speed=0.55&open=point&follow=column&heights=even`
  (round 8 adds `&look=icons|slivers|ink` and `&big=1` for the large poses).
  Transitions are switched off in sim mode so screenshots are exact.

## How to run things

- Visual companion: session dir `.superpowers/brainstorm/10378-1796478677/`, URL
  http://localhost:64338/?key=<the key in state/server-info>
  (also in `state/server-info`). It serves the newest `.html` in `content/` the moment it
  lands, so build and check in `.superpowers/shots/` first, then copy in under a new
  name. The page strips the query string on load, so `?sim=` only works on the file://
  copy.
- **Events:** the companion saves to `state/events` only messages that have a `choice`
  field, and deletes that file whenever a new screen is added. The round 6 and 7 settings
  panels sent `{type:'settings', ...}` without `choice`, so they only reached the server's
  stdout (this time the background task output of an earlier session,
  `%TEMP%\claude\...\tasks\*.output`). Round 8 sends `choice:'settings-<look>'`, so
  Kees's changes land in `state/events`: read them before pushing a new screen.
- If the server has stopped: write `64338` to `.superpowers/brainstorm/.last-port` and the
  key to `.last-token`, then run the plugin's `scripts/server.cjs` directly with
  `BRAINSTORM_DIR=<session dir>`, `BRAINSTORM_HOST=127.0.0.1`,
  `BRAINSTORM_URL_HOST=localhost`, `BRAINSTORM_PORT_FILE` and `BRAINSTORM_TOKEN_FILE`
  pointing at those files, and `--brainstorm-server-id=<state/server-instance-id>`, in
  the background, so Kees's open tab reconnects.
- Headless Edge for renders (`shot.sh`). It does not advance requestAnimationFrame, so
  use the fake clock. Sites with WebGL loaders (cynx.io) stall headless: use the
  chrome-devtools MCP browser instead (new page, resize to 1440x900, press keys, take
  screenshots), and close the tab after.
- Repo server for the draft: `node application/serve.mjs 8787`, then
  http://localhost:8787/draft/

## Constraints

- Outward text follows `C:\Users\kees_\acquisition\voice.md`: keyboard characters only,
  no em dash, American spelling.
- Don't edit `draft/index.html` (the other thread uses it). Spikes go in a separate file
  (for example `draft/loader.html`) or the visual companion.
- Commit only when Kees asks. The repo is on `application-herzog-de-meuron` (unrelated).

## Process state

Superpowers brainstorming, mid-conversation, visual companion accepted. Done: intent,
direction, projection, the bird's family (L2-style), the cynx-style row, the bird-decides
motion with Kees's settings, pictures in the open block, the LoveFrom bear study, a calm
spring-driven curious bird, the containers' styling (picture slivers). Next: three bird
variants, then build approaches (own message), sizing, the design doc with a builder
check, and Kees's approval.

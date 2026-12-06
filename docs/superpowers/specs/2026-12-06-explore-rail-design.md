# The Explore rail: design

Date: 2026-12-06. Status: short design, for Kees's approval. The look and motion were picked live
in the mockups.

## 0. Reference

Two mockups next to this doc. Run `node application/serve.mjs 8796` from the repo root and open
them under `http://127.0.0.1:8796/docs/superpowers/specs/`.

- `2026-12-06-explore-rail-styles-reference.html`, **style 3, "Labels from dots"**, speed 1 s:
  the build. Its numbers (sizes, colors, easing, timings, stagger) are the spec wherever this doc
  does not restate them. Styles 1 and 2, the speed buttons and "Play" are mockup tools.
- `2026-12-06-explore-menu-reference.html`: the first round, three menus. Kees picked
  **2, "Quiet rail"**, with **"Make room"**. Its other examples are what he turned down.

## 1. Intent

The column of pills on the right of the homepage (Explore, Themes or Projects, and Next) takes
224 px of every view. Kees wants it redesigned in the site's "quiet alive" style, so it "silently
appears and the page content is almost fullscreen", with "a selection button on the top, next to
full screen", and "potentially it should interact moving the content to the left".

His picks, in order: example 2, the quiet rail, with the pictures making room; then of three
styles of it, 3, labels from dots; "implement".

## 2. Goals, non-goals, anti-goals

Goals
- At rest the pictures run to the menu button's left edge, 62 px from the right edge (now 224 px).
  The rail keeps only a dot per item, 34 px from the edge, and a teal dash where you are.
- Pointing at the rail or the menu button opens it: the pictures make room and the labels unroll.
- Every item the column has today stays reachable, by pointer, touch, keys and screen reader.

Non-goals
- Phones (760 px and narrower): the row of pills along the bottom stays as it is.
- What the column holds per view (views.js): unchanged.
- The CV and portfolio pages, the loader, the history trail.

Anti-goals (a failure even if it works)
- Movement nobody asked for: the rail opening when the pointer only crosses the pictures, or
  any bounce, pulse or motion at rest.
- Items that can take keyboard focus while invisible.

## 3. Approaches

- **What it is.** First round: 1. slides aside (a click opens the pills), 2. quiet rail (hover
  opens it, lines grow into pills), 3. unfolds from the button (one white card). Kees picked 2,
  with the pictures making room rather than the menu floating over them.
- **Its style.** 1. lines into pills, 2. the parting bar (the history trail, standing up),
  3. labels from dots (no boxes). Kees picked 3.
- **How it is built (my call).** The existing `#toggles` nav is restyled in place: render.js
  adds a dot to each item, and a new `home/rail.js` drives the opening with the trail's `ease2`
  (home/trail.js), as the mockup does. Plain CSS transitions were the other way: less code, but
  they cannot match the trail's two-stage easing, and they restart their timing when the pointer
  turns back halfway.

## 4. The design

**At rest.** `--right` goes from 224 px to 62 px on desktop: the pictures end at the menu button's
left edge. The rail shows a 4 px grey dot per item, its centre 34 px from the window's edge, on the rows the pills sit on today (32 px tall, 40 px apart). Kees, after the first
build: "proportionally it feels a bit crampt, is it possible to align it with the menu?" (the
first build had the dots at the edge, 24 px in, and the pictures at 52 px). The dots then ran down
the button's centre line (43 px), "a bit to far"; of 30, 34 and 38 px Kees picked 34. The current item
shows a teal dash (14 x 2 px) in place of its dot. Actions (Next items, and on Home "What do you
want to see next?") show a ring instead of a dot. The group labels (Explore, Themes, Projects,
Next) are hidden.

**Opening.** 120 ms after the pointer enters the rail's strip (the right 62 px, between the top
bar and the bottom bar) or the menu button, the rail opens; 500 ms after it leaves the open rail
(the right 252 px), it closes. Opening moves the pictures' right edge from 62 px to 240 px and
unrolls each label leftward from its dot (clipped from the right, fading in), top to bottom with
the mockup's stagger. The motion is the trail's `ease2`, at the trail's hover speed.

**Open.** Labels are 11 px, uppercase, in the trail's grey (`#586069`); the current one in ink.
Under the pointer a label moves 3 px left and goes ink, and its dot stretches into a 12 px dash.
A pick keeps the rail as it is; the teal dash slides to the new item (1 s). Long labels end in an
ellipsis, with the full label as a tooltip, as today. Home's question wraps onto two lines.

**The menu button.** A new `iconbtn` after full screen: a panel glyph whose divider moves left
and whose column fills teal as the rail opens. Title "Menu (M)". Pointing at it opens the rail
like the strip; a click keeps the rail open until the next click, M or Esc. Hidden on phones, as
full screen is.

**Keys.** M keeps the rail open or lets it close. Esc, with the rail kept open, only closes it
(as the lightbox's Esc never also goes up); otherwise Esc goes up as now. Tab into the rail opens
it while focus is inside, so no focused item is ever invisible.

**Touch on wide screens (tablets).** No hover: a tap on the button or on the rail's strip keeps
the rail open; a tap outside it, or on the button again, closes it.

**Reduced motion.** The rail opens and closes at once, with no unroll; the pictures' edge jumps.

**Kept across pages.** A kept-open rail stays open across page changes in the site (one
document), and every load starts closed.

**Screen readers.** The nav and its links stay in the accessibility tree at rest; its label is
the view's group label, as today. The button has `aria-expanded` and `aria-controls="toggles"`.

**Short windows.** If the rows outgrow the space, the rail scrolls as the column does today.

## 5. Left to the builder

- Keeping the per-frame resize of the mosaic smooth on the long views (Photography renders all
  69 tiles). If it stutters, find a cheaper way that keeps the look; the look is fixed, the means
  are not.
- The static Home in `index.html` must keep matching `togglesHTML` (static-home test).
- Tests for rail.js's state rules (open, keep-open, M, Esc, focus) in the style of trail.test.mjs.

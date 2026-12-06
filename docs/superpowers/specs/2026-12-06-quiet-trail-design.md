# The homepage's history trail, quiet until hover: design

Date: 2026-12-06. Status: approved by Kees ("build it"). A small change to the history trail
(`2026-12-06-history-trail-design.md`, section 5) that brings it in line with the CV's footer
(`2026-12-06-cv-history-design.md`, sections 5.2 and 5.3).

## Intent

Kees: "i really like how the new history menu is implemented in the cv page, hidden, but then on
hover becomes visible, is the same possible on the main website? where the bottom bar is also lean
and integrated/hidden and then the morphing becomes visible once hovering. the 4 items on the left
of it can also be removed in the process."

So the bottom bar should read as part of the page at rest, like the caption beside it, and come
alive only under the pointer. "The 4 items" is the item count left of the bar ("4 items" on Home).

## Goals, non-goals, anti-goals

- Goal: on desktop, the homepage's trail keeps its items (the K, the `+n`, up to five pages) but
  shows no white bar at rest; hover or keyboard focus fades the bar in as it parts, as on the CV.
- Goal: the item count goes, with the status bar that held it.
- Non-goal: phones (the list behind the K is unchanged), the trail's contents, order and motion,
  the CV's footer.
- Anti-goal: a resting state that draws the eye; a second copy of the animation code.

## Approaches

1. **The bar takes the footer's quiet rule (picked).** In `home/trail.js` the white shape's opacity
   follows the hover, `min(1, 1.25 x hover)`, for both styles, so the homepage and the CV share one
   rule. Right-anchored as before.
2. A separate homepage-only quiet style. Rejected: a second copy of the motion code.
3. A CSS fade on hover. Rejected: it cannot follow the hover amount, so it would not fade in as the
   bar parts and out as it flows back.

## The design

- **At rest:** the K, `+n` and page labels where their pills would be, on the page's own
  background; the current page in ink with the teal marker under it (Claude's call: without the
  bar, the marker is the one sign of where you are).
- **Hover (120 ms in, 500 ms out) or keyboard focus:** the bar fades in as it parts and fades out
  as it flows back, with the trail's existing easing and gaps.
- **Reduced motion:** no bar at all, as on the CV; labels and marker only.
- **The count goes:** `#count` and `.statusbar` from `index.html`; `countText`, `screenAt` and
  `updateCount` from `home/render.js` and their listeners in `home/app.js`; their test
  (`home/test/count.test.mjs`); the count's spacing and its `MutationObserver` in `home/trail.js`
  (this also closes the trail's deferred minor "the count's MutationObserver syncs on every scroll
  event"). The live region still announces the item count on each landing (`views.js` `announce`).
- **Reading order:** the trail now follows the caption in the document.
- **The caption** gives way to the bar alone (`--trail-w` is the bar's width); the bar's fit keeps
  a 240 px caption.

## Left to the builder

Nothing open. Checks: `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`, and in
Chromium at 1440 x 900, 1093 x 614 and 360 x 740: no count; no shape at rest; hover and focus open
it; leaving closes it; reduced motion shows no bar; the phone list unchanged; no console errors.

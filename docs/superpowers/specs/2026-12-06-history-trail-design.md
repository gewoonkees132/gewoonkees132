# History trail: design

Date: 2026-12-06. Status: written for Kees's review (he reviews it in a fresh session). The look
and motion were approved live in the mockup ("this is perfect for now, with current setting").

Context: the homepage is the tile tree of `2026-12-05-homepage-tile-tree-design.md` with the bird
loader of `2026-12-05-homepage-loader-design.md`, recolored in round 10
(`2026-12-06-loader-quotes-cool-palette-design.md`). That doc left one item open: the bottom bar
still shows key hints. This design settles it.

## 0. Reference

`2026-12-06-history-trail-reference.html` (next to this doc) is the mockup Kees approved, round 5
of 5. It is a working copy of the homepage frame with the trail at the bottom right. Its numbers
(geometry, easing, timings) are the spec wherever this doc does not restate them. Run it with
`node application/serve.mjs 8787` and open
`http://127.0.0.1:8787/docs/superpowers/specs/2026-12-06-history-trail-reference.html` (the
pictures are the repo's own; `?still` turns off the page's CSS animations for frame checks).

In the reference only these settings are the build: **On hover: The whole bar parts**,
**The marker moves: Slides**, **Speed: 1 s**. The other buttons are what Kees compared and
turned down. "Arrive by" and "Play a short visit" are mockup tools. Its menu is a stand-in for the
real loader, and its page changes (a plain fade) are not the site's.

## 1. Intent

Kees: the site "feels really smooth in loading, but not seamless in going from page to page". He
wants it to feel like "a smooth transition app", and at the bottom right, in place of the key
hints, a history of where the visitor has been, in the style of the floema.com/en menu, "in brand
colours", "where the first one is always how did you get here". The loader is the menu: it opens
from the trail, and on a reopen it asks "What do you want to see next?" instead of "What brings
you here?". On the phone the history "stays more conventional": a list behind the logo, "so no
extra space is taken".

Along the way Kees asked for motion that is "slow, and professional", "less attention grabbing
but clear", "similar to the logo", and settled on: "always open", a "linear clean item" at rest
with "the top and bottom line straight", and "the morphing only on hovering".

**Scope (Kees):** only the trail is new now. Making the page changes themselves "professional
but fluid" is the next step, a separate design (section 10).

## 2. Goals, non-goals, anti-goals

Goals
- The visitor sees where they have been and where they are, and can step back to any of it.
- The trail stays calm at rest and comes alive only under the pointer.
- The trail and the browser's Back and Forward always agree.
- The loader opens from any page as the menu, with the revisit question.
- Works with pointer, touch and keys, on a 360 px phone, with reduced motion and a screen reader.

Non-goals (now)
- Changing the page changes (the drill-down zoom, the fade up and sideways). Next step.
- Changing the loader's behavior, look or bird. Only its question text becomes an option.
- Keeping the history across visits (a new tab or a new visit starts fresh).
- Photos opened in the lightbox as trail items.

Anti-goals (a failure even if it works)
- A trail that grabs attention at rest: bouncing, pulsing, pinching while nobody points at it.
- A trail that disagrees with Back: after a click in the trail, Back lands on a page the trail
  does not show before the current one.
- Anything that takes space on a phone screen when the list is closed.
- A dependency, a build step, or a second animation runtime.

## 3. Constraints

- Static site on Cloudflare Pages, plain HTML and ES modules, no build step, no new runtime
  dependencies (tile-tree doc, section 3).
- Hash routes as they are (`home/routes.js`); the lightbox does not change the route.
- The loader's behavior does not change without Kees (tile-tree doc, section 3). The one change
  here, a question option, is Kees's request.
- Visible text follows `C:\Users\kees_\acquisition\voice.md`: keyboard characters only, no em
  dash, American spelling. `home/content.js` stays the one text source; `index.html`'s static
  copy must match it (a test checks it).
- Palette of round 10: background `#f7f8f9`, ink `#1a1f24`, muted `#6b7480`, labels `#586069`,
  lines `#e1e4e8`, cards `#ffffff`, teal `#0E8192`; Nunito; shadows `rgba(20,30,40,...)`.
- Chromium only for checks (tile-tree doc, section 2).
- Commit, push or open a PR only when Kees asks.

## 4. Approaches

1. **One new module, `home/trail.js`, that draws the bar itself (picked).** The reference's code,
   cleaned up for the site: one SVG shape behind real links and buttons, its own small
   animation loop with the approved easing, fed by the app on every page change, tied to the
   browser history. The phone list lives in the same module. Pure logic (the list, the window,
   labels, history moves) as functions with node tests, like the rest of `home/`. Fits the site
   and how the loader draws its bird.
2. **CSS pills merged by a blur-and-contrast ("gooey") filter.** Rejected: the blur rounds every
   join, so the bar cannot keep a straight top and bottom at rest, it softens the label edges,
   and it is heavier on phones.
3. **A trail kept apart from the browser history** (its own list, a click navigates forward).
   Rejected: Back and the trail would disagree (anti-goal).

Kees agreed to approach 1 ("yes makes sense").

## 5. The trail on desktop (what Kees decided, from the reference)

### 5.1 Where and what

- Bottom right of the frame, in the status bar's place: right edge at the page's right margin
  (24 px), vertically centered in the 60 px bottom bar. The key hints ("Arrows move, Enter open,
  Esc back") are removed.
- Items, left to right: the **K**, then the pages of this visit, oldest to newest, the newest at
  the right edge.
- The **K** stands for how the visitor got here, and opens the menu (section 7). It shows the K
  glyph in teal (the logo's path, about 9 x 11 px). A visitor who arrived by a link to a page
  other than Home (a shared link) sees a small link glyph in teal instead.
- At most **five** pages show: normally the newest five. Older ones fold into one `+n` item right
  after the K (n = how many are hidden); it goes to the newest hidden page. When the visitor steps
  back past the window, it shifts to keep the current page in view, and the newer pages it hides
  fold into a second `+n` at the right end, which goes to the oldest of them (Claude's call; the
  reference instead drops them from view without a sign).
- Labels: Nunito 700, 10.5 px, letter-spacing .14em, uppercase, color `#586069`; the page you are
  on in ink. Pages ahead of the current one (after stepping back) in `#9aa2ab`.

### 5.2 At rest: one straight bar

- One white bar (`#fff`), 34 px tall, ends rounded (radius 11), with the site's hairline shadow
  (`drop-shadow(0 0 .7px rgba(20,30,40,.32)) drop-shadow(0 3px 8px rgba(20,30,40,.07))`). Top and
  bottom edges are straight: no pinches, no gaps.
- Each item is its label plus 15 px padding on each side (the K: glyph plus 12 px each side,
  at least 34 px wide).
- **The marker:** a teal line, 16 x 2 px, rounded ends, centered under the label of the page you
  are on, 9 px above the bar's bottom edge.

### 5.3 On hover: the bar parts into liquid pills

- The pointer over the bar (or a 14 px margin around it), held for 120 ms, opens it; leaving
  for 500 ms closes it. Keyboard focus inside the trail opens it the same way.
- Open, the bar parts into one pill per item, joined by liquid necks. Gaps between items while
  open: 4 px; 12 px more on each side of the page you are on; 6 px more on each side of the
  item under the pointer (that one eased on its own, time constant 0.3 s, so a passing pointer
  stays calm); 6 px more after the K. The gaps grow from 0 with the hover amount, so the bar
  parts smoothly and flows back into one bar.
- **The neck** between two pills (reference `bridge`): full height when they touch, pinched as
  they part. Neck half-height = 17 x (1 - gap / 36)^1.35 (no neck past 36 px), drawn as two
  cubic curves per edge from each pill's flat top, so the shape stays one smooth outline.
- The bar stays right-aligned, so parting grows it to the left.

### 5.4 Motion (all of it eased, nothing bounces)

- Every edge (item positions and widths, the hover amount) moves on **two critically damped
  stages in a row**: a soft start and a soft landing, never an overshoot (reference `ease2`).
  Moves: omega = 9 / T with **T = 1 s**. Hover: omega = 9 / 1.3 (a little slower than a move).
- **A new page:** its item grows out of the right edge of the one before it; the bar lengthens
  to the left; the label fades in over the last 40 % of its growth.
- **The marker slides** from the old page to the new one in T = 1 s, ease in and out (cubic). A
  move cut short starts from where the marker is.
- **Stepping back** (a trail click or Back): the marker slides back; nothing is added. A new page
  after stepping back drops the items ahead: they shrink to nothing where they are while the new
  one grows.
- **Reduced motion** (`prefers-reduced-motion: reduce`): no parting on hover, no growth or slide:
  items appear and the marker jumps.
- One animation loop, only while something moves; paused while the tab is hidden.

## 6. History: what the trail holds and how it moves (Claude's calls, Kees agreed)

- **The trail is the browser's history of this visit, one item per entry.** A click on an earlier
  item is Back that many steps (`history.go(-n)`); on a later one, Forward. A new page after
  stepping back drops the later items, as the browser drops its Forward entries.
- **Lasts for the browser tab:** a reload, or going to the CV and back, keeps it
  (`sessionStorage`); a new tab or a new visit starts fresh.
- **Which entries are items:** every route the visitor lands on, including Home. An unknown or
  respelled hash that the app canonicalizes with `replaceState` stays one item. Opening a photo
  in the lightbox adds nothing.
- **The first visit's Home under the loader** is not a page the visitor saw. After a pick, the
  trail starts at the picked branch; if the visitor goes Back to that Home entry, Home shows
  then as the first page (Claude's call).
- **Labels:** the view's last path crumb (projects already use `shortTitle`), except the
  branches, which get short trail labels in `home/content.js`: Home, Photography, AI, Websites,
  Tools, About me (Claude's call). A label longer than 20 characters is cut with an ellipsis;
  the full name is the item's accessible name and tooltip.
- **How you got here (the K):** a pick or a skip in the loader, or a visit to the bare homepage:
  the K. A first landing on any other route: the link glyph. Decided once per tab, at its first
  page.

## 7. The menu: the loader, reopened

- The trail's **K** opens the loader on any page. On Home, the top-left K and the dashed pill
  still open it too (as today). On other pages the top-left K stays a link to Home (desktop).
- **The question on a reopen:** "What do you want to see next?". The loader gets one new option,
  `question` (default "What brings you here?"); nothing else about it changes. A visitor who
  arrived by a shared link has not seen the question yet: their first reopen asks "What brings
  you here?".
- The dashed pill on Home reads "What do you want to see next?" (Claude's call; it opens the
  same thing it names).
- **A pick from a reopened loader** lands on that branch as a new entry (as today: `onPick` pushes
  it); the trail adds it.
- **A skip from a reopened loader** (Esc, or "Skip, show me everything") lands on Home **as a new
  entry** when it was opened from another page (today `onSkip` replaces the current entry,
  which was right only because the loader opened only on Home) (Claude's call; open question 1).
- **Returning visitors:** unchanged. The loader opens on its own only on a first visit to the
  bare homepage; a returning visitor sees the revisit question only when they open the menu.

## 8. Phones (below 760 px): a history list behind the K (Kees decided P3)

- Nothing new takes space. The top-left **K** in the phone's top bar opens the list (on every
  page, Home included); the path next to it still leads up to Home.
- The list unfolds down from under the top bar over the page (white panel, the site's shadow,
  rounded lower corners, the same easing, no morph). It closes on a tap outside, a tap on the K,
  or Esc. The phone's back gesture closes it without leaving the page where the browser supports
  `CloseWatcher` (Chromium on Android); elsewhere Back navigates as usual and the list closes with
  it. The list adds no history entry, so trail items and entries stay one to one (Claude's call).
- Contents, top to bottom: **"What do you want to see next?"** (opens the loader; "What brings
  you here?" for a shared-link visitor who has not seen it), a hairline, then the pages of this
  visit **newest first**; the page you are on in ink with the teal line under its label. The
  bottom row is the first page of the visit, marked with the K or the link glyph before its label
  (how you got here); a tap goes to that page like any other row. There is no separate "how you
  got here" row. The whole history of the tab, scrolling when long (no `+n` on phones).
- A tap on a page goes there the same way as on desktop (Back or Forward that many steps) and
  closes the list.
- The desktop bar is hidden on phones; the list is not shown on desktop.

## 9. The bottom bar on desktop, and the rest of the frame

- **Status bar:** the key hints go. The item count ("4 items", "69 items, screen 1 of 9") stays,
  muted, 16 px left of the trail's left edge, and rides that edge: the trail's loop places it, so
  it moves with the bar, with the same easing, when a page is added or the bar parts on hover,
  and reads as one unit with it (Claude's call: on Photography it is the only sign of more
  screens below).
- **Space:** the caption (bottom left), the count and the trail share the bottom bar. They never
  overlap or wrap: the caption gives way first (it already ellipsizes); if the trail still does
  not fit, it shows fewer pages and folds more into `+n`, always keeping the K and the current
  page (Claude's call; exact widths are the builder's).
- `index.html` (the static frame) loses the key hints; `home/content.js` loses `UI.keys` and
  gains the trail's text (the branch short labels, the trail's accessible name "History", the
  revisit question). The static-home test changes with it.

## 10. Next step (not in this build)

Kees: "professional but fluid, is the next step". The page changes themselves (today: down, the
clicked picture grows; up and sideways, the tiles fade out in 0.2 s and the new ones come in)
get their own design. Options discussed and parked: calm them to the trail's easing with a
cross-fade and a reverse zoom going up (Claude's pick then), or let every tile shared by two
pages travel to its new place.

## 11. Accessibility and keys

- Desktop: the trail is a `nav` labelled "History" with a list. The K is a button named "What do
  you want to see next?" (or "What brings you here?"). Pages are links with their hash as `href`
  (so a modified click opens a new tab natively); a plain click is turned into the history move.
  The current page has `aria-current="page"`. The SVG is `aria-hidden`.
- Tab reaches the trail after the stage, in reading order; focus inside opens the bar; the focus
  ring is the site's teal ring.
- Phone: the K is a button with `aria-expanded` and `aria-controls` the list; the list is a
  labelled region; focus moves into it when it opens and back to the K when it closes.
- The app's global keys (arrows, Enter, Esc, Backspace) keep working; they are only no longer
  hinted. Esc closes the phone list before it goes up a level.

## 12. Files (Claude's call on names)

- New `home/trail.js`: the model (pure: items from entries, the five-item window and `+n`,
  labels, the move for a click) and the view (desktop bar, phone list, animation loop).
- `home/app.js`: tells the trail about each landing (hash changes, the loader's pick and skip,
  Back and Forward), passes the K's menu action, keeps `history.state` on canonicalizing
  `replaceState` calls.
- `home/home.css`: the trail, the phone list, the status bar without hints.
- `home/content.js`, `index.html`: text changes of section 9.
- `loader/loader.js`: the `question` option (and its test).
- New `home/test/trail.test.mjs`.

## 13. Left to the builder

- Code structure inside `trail.js`; how entries are tagged in `history.state` and stored in
  `sessionStorage`; how the loop is shared or not with anything else.
- Exact widths for the bottom-bar sharing rule; the phone list's exact sizes within section 8.
- A fake-clock hook for the trail (like `?sim=`) if it helps the frame checks.

## 14. How to check

- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`: all pass, including new tests
  for the model (window and `+n`, labels and the 20-character cut, a click's history move,
  dropping later items, the first-visit Home rule, the K or link glyph) and the loader's
  `question` option.
- In Chromium at 1440 x 900, 1093 x 614 and 360 x 740 (`node application/serve.mjs 8787`; clear
  `sessionStorage`, and `localStorage` key `kl-loader-seen` for a first visit):
  - At rest the bar has a straight top and bottom; hover parts it and leaving closes it, as in
    the reference at the same settings (compare frame sheets against the reference).
  - Walk Home, a branch, a theme, a project, Back twice, a new page: trail, marker and the
    browser agree at every step; Forward and a trail click agree too.
  - Reload and visit the CV and come back: the trail is kept. A new tab: fresh.
  - First visit with a pick, with a skip, and a shared-link first landing (K or link glyph,
    first reopen question).
  - Reopen from a deep page: question, pick lands as a new entry, skip lands on Home as a new
    entry.
  - Phone: the K opens and closes the list, tapping a page goes there, nothing takes space when
    closed, the loader opens from the list.
  - Reduced motion, keyboard only, an accessibility snapshot of both the bar and the list; no
    console errors.

## 15. Open questions for Kees (defaults applied)

1. A skip from a menu opened on a deep page goes to Home as a new entry. Alternative: Esc only
   closes the menu and stays on the page (would change the loader's skip move). Default: Home.
   Related: Back while the menu is open changes the page under it, as it does on Home today; the
   loader stays open until a pick or a skip. Default: as today.
2. On phones the top-left K no longer goes to Home or reopens the loader directly; Home is
   through the path or the list. Default: as written.
3. The item count stays next to the trail. Alternative: drop it. Default: keep.

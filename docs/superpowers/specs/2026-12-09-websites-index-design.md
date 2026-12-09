# Websites: Index and window

Date: 2026-12-09. Status: design approved by Kees, piece by piece, in five rounds of mockups (decisions log, section 11).
Background: the audit, the four directions and Kees's pick of A are in
`docs/superpowers/specs/2026-12-09-websites-list-brainstorm-notes.md`.

## 1. Intent

The Websites branch of keesleemeijer.com (`#/websites`) should be a clear list that is intriguing to watch, matching the
site's style while being clearly different from the mosaic. Today it is the mosaic that Tools also uses. It crops each
16:10 screenshot into a tall or wide tile, puts white labels on the screenshots' own text, and shows only a title and a
subtitle per site.

Kees picked direction A, **Index and window**: numbered rows on the left, one framed window on the right that shows the
focused site whole. Two points stayed open, Kees's words:

> somewhere there should still be description. also it should flow cleanly when the number of websites outnumbers the
> total height, like you are scrolling

Both are settled here, along with the phone version, where the loader lands, and Vasecreator's pictures.

## 2. Goals and non-goals

Goals
- A numbered index of the websites: number, name, client / work, year, domain. It stays readable at 4 websites and at 40.
- One window that shows the focused site whole at 16:10 and comes to life only while the pointer rests on it.
- Each site's description (`cv/project-data.js`, as the data has it) on the page, in the focused row.
- With more websites than fit, the list flows as one scrolling column and the window stays put.
- On a phone: the window on top and the list under it, each in its own tile.
- The loader's Websites pick lands in the window.

Non-goals
- Tools keeps the mosaic. Home's Websites tile (`index.html:83`, the L2 crop) stays as it is.
- The project pages stay as they are, except fix A for Vasecreator's GIF (section 7).
- No live iframes, no video loops, no autoplay, no marquee, no preview that follows the cursor.
- No fresh Vasecreator capture for now (Kees: "keep the old one is fine for now").
- The CV's portfolio page keeps its GIF (fix B was not chosen).
- The descriptions are not edited here. L2's says "121 photographs" (94 now). That is a data fix for Kees, already noted in
  the photography spec, section 12.

## 3. Desktop

### 3.1 Layout (at 1440 x 900; the stage is 1354 x 768)

```
   NO  WEBSITE                     YEAR     +-------------------------------------------+
 - 01  Burnout Help                         | BURNOUT-HELP.NL                           |
       Fysio Jaap / Brand, ...   2025-2026  |                                           |
       BURNOUT-HELP.NL                      |        the site whole, 16:10              |
       About one in five Dutch ...          |                                           |
       (the open row: its description)      |                                           |
   02  L2. Photography                      +-------------------------------------------+
       Independent Project / ...      2026   27                          [VISIT THE SITE]
       L2FOTOGRAFIE.NL                       Free Recovery Exercises
   03  ...
```

- Three columns: the list 500 px, a 60 px gap, the window column 794 px. The list's header and the window's top sit 48 px
  below the stage's top.
- The chrome stays: the K and the path, CV, the Explore rail of dots (Projects pills, and Next: "Ask me about a
  website"), the history trail, and the caption. The caption shows the focused site's title and its "client: work"
  subtitle, as a tile's does today. Full screen is not offered on this page (section 12).
- The list ends with the dashed "Ask me about a website" pill, 26 px under the last row and aligned with the names.

### 3.2 The rows

- Header: "No", "Website", "Year" in the small label style (10 px, 700, tracked .16em, uppercase, mute #6b7480). "No" is
  inset 24 px. 9 px under it, the first row's line.
- A row: two columns, 56 px and the rest. 20 px top and bottom padding. A 1 px #e1e4e8 line above each row and under the
  last one.
  - Number: 11.5 px, 800, tracked .14em, mute. Inset 24 px, 9 px down so it sits on the name's line.
  - Name: 26 px, 800, line-height 1.15, ink #1a1f24.
  - Meta line, 6 px under the name: "client / work" (13.5 px, #3d444b) on the left, the year on the right (11 px, 800,
    tracked .14em, mute).
  - Domain, 5 px under: 10 px, 700, tracked .16em, uppercase, #8d96a0.
- **The open row** (Kees's pick, "2. the row opens"): the focused row shows its description under the domain, 12 px down,
  at 13.5 px / 1.55 in #3d444b, in the name's column (444 px wide, about 7 lines for Burnout Help). One row is open at a
  time. At rest (no loader pick) that is row 01.
  - Opening: the height grows in 1 s, soft (cubic-bezier(.65,0,.35,1)). The text fades in over 0.6 s, starting at 0.45 s.
  - Closing: the text fades out in 0.35 s and the height closes in 1 s, soft.
  - The rows between the old and the new open row move by the text's height (up to about 180 px), within the same 1 s.
    Rows above or below both of them do not move. The row under the pointer stays under the pointer.
- **The teal dash** is "you are here": 14 x 2 px, radius 1, at the list's left edge, level with the focused row's name
  (the row's top + 35 px). It moves to a new row in 1 s, soft. Teal is used for nothing else in the list.

### 3.3 The window

- A white card, 8 px radius, shadow `0 14px 34px rgba(20,30,40,.16), 0 0 0 1px #e8ebee`.
- A 30 px bar with the domain (10 px, 700, tracked .16em, uppercase, mute; 14 px inset; a #eef0f2 line under it).
- The screen: 16:10 (794 x 496), showing the focused site's cover whole.
- 24 px under the window: the site's result on the left (`metrics.primary` at 30 px, 800; `metrics.secondary` under it at
  12 px, mute) and "Visit the site" on the right (the teal pill, as on the project page; it links to `url` in a new tab).
- Changing site: the screen and the result line crossfade in 0.8 s, soft.

### 3.4 Motion: hover, rest, leave

Calm and slow, as everywhere on the site: soft in-out curve, about 1 s per move, no bounce. Still at rest, with life only
under the pointer.

- **Hover a name.** The pointer moving over a row picks it after 120 ms. This listens to mousemove, not mouseover, as
  `home/focus.js` does: a scroll under a resting pointer picks nothing. Then, together:
  - the other rows go gray (#b1b8c0 for number, name, meta, year, domain and text; color 0.45 s);
  - the row opens and the old one closes (3.2), and the dash moves (1 s);
  - the window and the result line crossfade to the site (0.8 s).
- **Rest on a name or on the window.** 1.4 s after a change (0.6 s when the pointer comes back to the same site or enters
  the window), the window comes to life, once:
  - Burnout Help and B&L: the full-page capture glides down. The distance is the smaller of (page - screen) and
    3.5 screens. Speed is about 140 px/s, 6 to 14 s, soft.
  - L2: steps through its four pages (desktop, focus, collection, rates), 3 s each, crossfading in 0.8 s.
  - Vasecreator: drifts (scale 1.06 over 9 s, ease-out), as the tiles do today.
  - It plays once and stops at its end; it never loops.
- **Leave.** 500 ms after the pointer has left both the list and the window, the gray lifts (0.45 s) and the window's
  motion eases back (1.2 s, soft). The window keeps the last site and its row stays open.

### 3.5 Click and keys

- A click on a row opens its project page (`#/websites/<key>`), as a tile does today. The whole row is the link.
- Arrow up and down move the focus row by row, with the same changes as hover. The list glides (0.9 s, soft) to keep that
  row in view, at least 40 px from the top and 96 px from the bottom.
- Tab reaches the rows, then the window's "Visit the site" link. A focused row looks like a hovered one, with the site's
  focus ring.

### 3.6 More websites than fit

Checked with 12 rows (8 marked placeholders) at 1440 x 900.

- The stage scrolls as one column, with no snapping (the mosaic snaps per screen; this list does not). The wheel scrolls the
  list wherever the pointer is, over the window too.
- The window column is sticky: it stays where it is while the list moves beside it. Scrolling only ever moves the list: the
  window is never pushed up at the end, and a list that fits does not scroll at all (section 12).
- The list fades out over 28 px at the top edge and 64 px at the bottom edge, so rows flow out of view instead of being cut
  off. The fade is a mask on the list's side only; the window never fades. A fade shows only on an edge with more rows
  beyond it, so the first and last rows rest unfaded.
- **Scrolling keeps the window** (Kees: "scrolling should keep the window"). Scrolling alone changes nothing: the window and
  the open row stay on the site last pointed at, even when that row scrolls out of view. While the list scrolls, the gray
  lifts so the whole list reads, and any rest motion eases back. Moving the pointer after the scroll picks the row under it
  again (120 ms).
- When an open row above the view closes, the rows in view do not jump. The name under the pointer stays in place (the
  scroll position makes up for the closed height).

### 3.7 Other window sizes, the Explore rail

- The columns keep their proportions: the list is 500 px or 40% of the stage, whichever is less; the gap is 60 px (40 px
  below 1100 px); the window takes the rest at 16:10. On short windows the window's height is capped so the window and its
  result line fit the stage, and the window narrows to keep 16:10. Check at 1093 x 614: stage about 1007 x 482.
- When the Explore rail opens, the stage narrows from the right (62 to 240 px) every frame. The window column narrows with
  it at 16:10, and nothing is laid out again.
- Touch screens wider than 760 px (tablets) have no hover: a tap acts as on the phone (4.3).

## 4. Phone (760 px and narrower)

Kees picked "the window stays on top" ("i like the window stays on top the most, but it needs aclear container, as styling
overlap makes int confusing") and, of three containers, **two tiles** ("two tiles is clearest").

### 4.1 Layout (at 390 x 844; the stage is 366 x 716)

- **The window tile** at the top of the stage: the window as on the desktop, full width. A white card, 8 px radius, the
  tiles' hairline (`0 1px 2px rgba(0,0,0,.05), 0 0 0 1px #e8ebee`), a 26 px bar with the domain (9 px label), and a 16:10
  screen (229 px tall at 366 px).
- **The list tile** under it, after the phone's 8 px gap. A white card, 8 px radius, the same hairline. It fills the stage to
  its bottom, and the list scrolls inside it (14 px side padding). Nothing slides under the window: the window tile never
  moves and the list never leaves its own tile. Inside the tile the list fades out over 36 px at the bottom when more rows
  are below.
- Short phones: where the stage is under 600 px tall (a 375 x 667 phone leaves about 539 px), the window's screen crops to
  2:1, so the open text keeps room.
- The chrome stays as the phone has it today: the K and the path, CV, and the row of pills along the bottom (the four
  projects and "Ask me about a website").

### 4.2 The rows

- Two columns, 40 px and the rest. 16 px top and bottom padding. A 1 px line between rows, but none above the first row or
  under the last one inside the tile.
- Number 10.5 px (inset 20 px, 6 px down). Name 20 px, 800, line-height 1.2. Meta line 12.5 px with the year at 10 px.
  Domain 9.5 px.
- The dash: 12 x 2 px at the tile's inner left edge, level with the focused name (the row's top + 27 px).
- The open row shows the description (13.5 px / 1.55), then 16 px under it the result (26 px; the unit 11.5 px) with
  "Visit the site" on the right, all indented to the name's column (40 px). It opens and closes as on the desktop.

### 4.3 Taps

- A tap on a name does what hover does on the desktop: that row opens (the other closes), the window crossfades, and the
  dash moves. The list glides (1 s, soft) so the tapped name sits at the top of the list tile, unless it is already in the
  upper 30% of the tile.
- A second tap on the open row opens its project page (the desktop's click).
- The window stays still on phones: there is no hover to rest on.
- No gray on phones: the open row is told apart by its text and the dash.

## 5. Where the loader lands

Kees: "you can keep it like this, this looks clean."

- A pick of Websites in the loader flies the picture into the **window's screen**, the 16:10 box under the bar (on a phone,
  the window tile's screen). The copy opens up from the block's crop (L2's bee-eater, for example) to the whole site. That
  also removes the audit's problem of L2's crop reading as Photography: the bird opens up into a website.
- The picked site **keeps its place** in the list, so the numbers never change. Its row is open and focused, the dash is on
  it, and the window shows it. The mosaic's lead logic (`withLead`, which moves the pick to the front) does not apply here.
  The view carries which site is open instead.
- The loader's contract and timeline stay as they are (`loader/loader.js`, top of file): a 0.7 s move, the chrome at
  0.35 s, the tiles at 0.45 s, the target shown at 0.72 s.
  - Held: the chrome, the rows, the window's frame and bar, and the result line.
  - The rows come in from 0.45 s, 45 ms apart, with the site's tile entrance. The window's frame, bar and result line come
    with them.
  - The screen and the K show at 0.72 s, when the copy has landed.
- `onPick` returns the window's screen as `firstTile` (`home/app.js` `hold()` takes `tiles[0]` today). The screen must
  show the same picture as the loader's (the cover, same src) at rest, so the copy lands on what is there.
- A skip lands on Home as today.

## 6. Assets

- **Covers** (the window's picture at rest; the same files the loader flies): `cv/images/burnout-help_desktop.webp`,
  `l2-photography_desktop.webp`, `bl-sprinkler_desktop.webp`, and for Vasecreator the existing still
  `vasecreator-web-platform_ui-render.jpg` (via `stillOf`). That still is 2:1, so the window crops it to 16:10 around its
  center.
- **L2's steps**: the four gallery pictures in `cv/images/` (desktop, focus, collection, rates).
- **New: full-page captures** of burnout-help.nl and sprinklertankinspectie.com, taken at a 1440 px viewport (Burnout Help
  in its light theme), as WebP about 1600 px wide (sharp at 794 px on 2x screens), cut at the height the glide reaches
  (about 4.5 screens).
  - Their top must frame the page as the cover does, so the switch from the cover to the capture when the glide starts does
    not show. If they differ, crossfade 0.4 s before gliding.
  - Load them on the first rest, not with the page.
  - The preview's 1100 px versions (Burnout Help 214 KB, B&L 132 KB at 1120 px) show the size range.
- Phones need no new pictures: the window tile shows the desktop cover.

## 7. Vasecreator's GIF (fix A)

Kees chose A: the homepage's Vasecreator project page shows the 0.23 MB still instead of the 11.3 MB GIF.

- `projectView` (`home/views.js:153`) falls back to `p.image` when a project has no gallery. For Vasecreator, that picture
  becomes the still (`stillOf`, as `projectCover` does), in the tile and in the lightbox.
- Scope: Vasecreator only. The same fallback serves Vertico Slicer (Tools), whose 2.8 MB toolpath GIF also has a still in
  `STILLS` (`home/content.js:105`). Passing every fallback through `stillOf` would also take that page's animation away,
  so the slicer keeps its GIF unless Kees decides otherwise.
- Do not solve this with a `gallery` for Vasecreator in `cv/project-data.js`: the CV's portfolio reads that too
  (`hydrateGallery` in `cv/portfolio.js`). The CV's portfolio page (`cv/portfolio.js:425`) keeps the GIF for now.

## 8. Reduced motion and accessibility

- `prefers-reduced-motion`: no glide, steps or drift. The row opens and closes at once, crossfades are instant, and the
  arrow keys and taps jump instead of gliding.
- The rows are links named by the site's title. The open row's text is real text, not hidden from screen readers. The
  window's picture carries the project's `alt`; "Visit the site" is a real link.
- The announce text ("Websites, 4 items") stays.
- Hover-started motion plays once and stops when the pointer leaves (WCAG 2.2.2).

## 9. Left to the builder

- Build on `origin/main`. Its newest commit (f576a49, "Merge AI into Tools") merged the AI branch into Tools. The loader's
  four ways in are now Photography, Tools, Websites and About me, and Home has three picture tiles. The main checkout was
  one commit behind when this doc was written; the line numbers here are origin/main's.
- Where the layout lives: a branch layout like Photography's (`layout: 'index'` in `branchView`, `home/views.js`), its
  markup in `home/render.js`, its own focus model in place of the mosaic's (rows, mousemove, arrow keys; `home/focus.js`),
  and its styles in `home/home.css` (desktop and the phone block). `screens()` and `PATTERNS` (`home/layout.js`) are not
  used.
- The loader hand-off (`hold()`, `onPick`) and the integration example `loader/demo.html`, including the `?sim=` fake clock.
- Coming back from a project page with Back: open that site's row and scroll it into view (suggested; the mosaic focuses
  the first tile today).
- The exact breakpoints for short and narrow desktop windows (3.7).
- Tests: unit tests for the pure parts, such as glide distance and duration and the rows' settled tops, as `home/tess.js`
  has. Headless checks of hover, rest, scrolling with 12 rows, the phone taps and the landing, with the driver pattern of
  `.superpowers/websites-preview/drive.mjs` (its own port and profile; never kill msedge.exe by name).

## 10. The mockups

All gitignored, in `.superpowers/websites-preview/`, opened from disk at full size:

- `preview-v2.html`: round 1, the three places for the description, with 4 or 12 websites.
- `preview-v3.html`: round 2, the chosen open row, with the two scroll behaviors ("Scrolling keeps the window" is the
  decided one). **The desktop reference.**
- `preview-v4.html`: round 3, the two phone versions.
- `preview-v5.html`: round 4, three containers for the phone; "1. Two tiles" is **the phone reference**.
- `preview-v6.html`: round 5, the loader's landing (button: "Play the landing again"; `?slow=8` for frame checks).
- `preview.html`: the first session's four directions.

## 11. Decisions log (2026-12-09, Kees's words)

1. The description, of "1. Under the window", "2. The row opens", "3. Every row": "2. the row opens".
2. Should scrolling alone change the window: "scrolling should keep the window."
3. The phone, of "the row opens, with its picture" and "the window stays on top": "i like the window stays on top the
   most, but it needs aclear container, as styling overlap makes int confusing".
4. The phone's container, of "two tiles", "one card", "a top panel": "two tiles is clearest".
5. The loader: the picked site keeps its place and its row opens: "you can keep it like this, this looks clean".
6. Vasecreator's window picture, a fresh capture or the current cover: "keep the old one is fine for now."
7. The 11.3 MB GIF: fix it on the homepage's project page only (A): "a".

## 12. After the merge: no full screen, only the list scrolls (2026-12-09)

Kees, after PR #8:

> 1. no fullscreen option should be available, all content is visible in the menu, this is the end state.
> 2. scrolling on this page is always the menu, the content should fit the page of a set browser, now on fullscreen there
>    is a bug where you also scroll the page.

- **No full screen on the index.** The button keeps its place but is hidden there (so CV does not move between pages), and
  F does nothing there. The Websites project pages and every other page keep it. A visitor already in full screen stays in
  it; the page fits that window as it fits any other.
- **The bug.** Two causes. The window's sticky column ended at the pill, above the list's room, so at the end of a list
  that scrolls the window was pushed up with it (by up to 108 px, at 1440 x 789 for one). And the window's height cap took
  the result line as 47 px where it is 51 px, so a window capped by the height ran 4 px too tall; with the 24 px under a
  list that fits, the page scrolled 12 px, window and all. That was the full-screen case: at 1920 x 1080 and
  2560 x 1440 every list that fits scrolled 12 px.
- **The fix.** The window's column spans the list, the pill and the room under them (the room is now the grid's last,
  flexible row), and the window is pinned inside it, so it never moves. The cap takes the bar and the result line as
  measured on the page, again once the window has its width. A list that fits does not scroll; a longer one scrolls beside
  the window, as before.

# Homepage tile tree: design

Date: 2026-12-05. Status: approved by Kees (2026-12-05).
History: `2026-12-05-homepage-tile-tree-brainstorm-notes.md` (sessions 1 and 2) and the
session summarized here. The loader is its own design: `2026-12-05-homepage-loader-design.md`
(approved, built in `loader/`). This doc includes the loader by reference and states how the
homepage meets its contract (loader doc, section 7.3).

## 1. Intent

keesleemeijer.com is today a photo-only gallery. Kees wants it to become a dynamic showcase of
the work he has done and is doing: "dynamic, but professional and clean, and it should guide
the user's direction". The structure is a tree that branches down in tiles, shown as a
full-screen, app-like **drill-down mosaic** with clear toggles and a path, like his L2.
Photography site. It keeps the clean style of his CV and the warm feel of l2fotografie.nl.

The first screen is the loader. It asks "What brings you here?" and offers four ways in:
Photography, How I work with AI, Websites I built, About me. Each kind of visitor gets a short,
dedicated path down one branch. Kees named the visitors: people interested in his photography,
people who want to see how he works with AI, people who want a website and want to see the
ones he built, and people interested in him.

Kees's direction for this build: "build the website lean but logical for now", "keep the
content lean, don't port too much", light only, keep the draft's look, fully replace the old
homepage, "leave a clean repo".

## 2. Goals, non-goals, anti-goals

Goals
- One indexed page that shows Kees's work as a tree of tiles: Home, five branches, their
  projects or photo themes, and a leaf for each project or photo.
- Every path is clear: the path (top left) always leads up, the toggles (right) lead down or
  sideways, and each branch ends in one next step (contact or CV).
- The loader's pick and skip move into the homepage in one move, exactly as the loader doc
  describes, with the homepage meeting the contract in section 8.
- Works with pointer, touch and keys; on a 360 px phone; with reduced motion; with a screen
  reader. No console errors.
- Content lives where it already lives: photos in `projects.json`, projects in
  `cv/project-data.js`. The homepage adds only its own structure and text.

Non-goals (for now)
- Written pages (the AI branch will get webpages later). Keep it easy to add a page leaf
  (section 12), but build none.
- Real addresses (`/ai/page/`). Hash routes now, shaped like the future paths.
- Dark mode, the palette cycler, any theme switch.
- Engineering-only projects (structural, fabrication). They stay in the CV portfolio.
- Editing project or photo data (titles, captions, descriptions). The homepage shows what the
  data holds.
- Safari, Firefox and a real screen reader run. Kees: "just test chromium" (Chrome and Edge);
  the screen-reader check is Chromium's accessibility tree.

Anti-goals (a failure even if it works)
- A website feel: page scroll, a long column of sections, a cookie-cutter template.
- A pick or a drill-down that feels like leaving one screen for another.
- Content copied out of the CV data into new files, so the two drift apart.
- A build step, a framework or a runtime dependency.
- Text that breaks the voice guide, or a claim that `profile.md` or the CV does not back.

## 3. Constraints

- Static site on Cloudflare Pages, plain HTML and ES modules, no build step, no new runtime
  dependencies.
- Cloudflare is case-sensitive and serves the paths as git has them. Unknown paths return the
  homepage with status 200 (there is no `404.html`). Git keeps nearly all pictures under
  `images/` (lowercase); the 8 files under `Images/` are leftovers (section 11). Windows and
  the local server do not show case errors, so a test must (section 14).
- Outward text follows `C:\Users\kees_\acquisition\voice.md`: keyboard characters only, no em
  dash, American spelling, no banned words (section 9 of the guide); claims come from
  `profile.md` or the CV. The homepage frame speaks as Kees ("Websites I built"); project text
  is shown as the CV data holds it.
- The homepage is the only indexed page. `cv/` and the portfolio keep `noindex` (they do
  today); the loader demo keeps its `noindex` meta.
- Do not change the loader's behavior without Kees. Bugs found in it get fixed and reported.
- Commit, push or open a PR only when Kees asks.

## 4. Approaches

1. **One page that reads the existing data at runtime (picked).** `index.html` holds the frame
   and a static Home; a few ES modules in `home/` render every view from `projects.json` and
   `cv/project-data.js`, plus one new data file, `home/content.js`, for the branches, the picks
   (project keys, nothing copied) and the homepage's own text. Hash routes shaped like the
   future real paths. No build step. Trade-off: branch and project views are not separate
   pages for search engines, which matches "only the homepage is indexed".
2. **The same with real addresses now** via Cloudflare's fallback. Rejected for now: every
   mistyped address becomes a valid-looking page (needs a not-found view and a canonical),
   every asset link must be root-absolute, the local server needs the same fallback, and deep
   links need more cases. More to build and test for little gain while only Home is indexed.
3. **A build script that writes a real HTML page per view.** Rejected: a step before every
   deploy, generated files to keep, and many indexable pages against the one-indexed-page rule.

Kees picked approach 1.

## 5. The tree

### 5.1 Branches (Kees decided the set and the picks)

| Id (route) | Label | In the loader | Children |
|---|---|---|---|
| `photography` | Photography | yes, 1st | all 69 photos of `projects.json`; its 8 themes as toggles |
| `ai` | How I work with AI | yes, 2nd | intro text tile, then `print-board`, `ifc-sql`, `agentic-mesh-audit`, `vasecreator-codesign` |
| `websites` | Websites I built | yes, 3rd | `burnout-help`, `l2-photography`, `bl-sprinkler-inspecties`, `vasecreator-web-platform` |
| `tools` | Tools I built | no (Home only) | `vertico-slicer`, `evapmargin`, `dc2026-guide`, `parametric-bench-configurator` |
| `about` | About me | yes, 4th | portrait, then the About text tile |

One home per project. A project's data (title, subtitle, year, description, metric, url,
repo, cover, gallery) comes from `cv/project-data.js` by key; `home/content.js` holds only the
key lists.

### 5.2 Routes (Claude's call)

Hash routes whose segments match the future real paths, so switching later is mechanical:

- `#/` Home (also no hash)
- `#/photography`, `#/photography/<theme>` (theme as a lowercase slug: `urban`, `3dcp`, ...)
- `#/ai`, `#/ai/<project-key>`; `#/websites/...`; `#/tools/...`
- `#/about`

A photo opens in the lightbox without changing the route. An unknown route is replaced by
`#/` (no history entry). The back button walks the route history. `document.title` is
`<view label> | Kees Leemeijer`, or the page title on Home (section 9.1).

### 5.3 Leaf types (Claude's calls from session 1, Kees has seen them)

- **Photo leaf:** a full-screen lightbox over the mosaic: the 1920w picture, its title, "3 of
  69" and its theme, Previous and Next, Close.
- **Project leaf:** a view in the mosaic. A white text tile (subtitle and year as kicker, the
  title, the description, the metric, "Visit the site" and "Read the code" where the data has
  `url` or `repo`), then one picture tile per gallery item. A picture tile opens the lightbox
  for that project's gallery, with the item's caption.
- A branch with a single child would skip straight to the child (none does today).

## 6. Views and layout (the draft's look, kept)

### 6.1 The frame (desktop)

From `draft/index.html` (main checkout, read only), kept as is unless stated:

- Full viewport, no page scroll. Background `#F2EEE5`, ink `#1f2328`, muted `#76736c`, line
  `#ddd6c8`, card `#fbf9f4`, teal `#0E8192`, Nunito (Google Fonts, as the CV loads it, weights
  400 to 800), ease `cubic-bezier(.2,.7,.2,1)`.
- **Top bar** (72 px): the K logo (30 x 34 px), the path (uppercase, letter-spaced, one line,
  every crumb but the last a link, the last in teal), and on the right the "CV" pill and the
  full-screen button.
- **Toggles column** (right, 224 px band): a small label ("Explore", "Themes", "Projects"),
  then pills; the active pill teal. On Home, a dashed "What brings you here?" pill reopens the
  loader. Every view but Home ends the column with a "Next" label and its next-step pills
  (section 9.4).
- **Caption** (bottom left): the focused tile's label and subtitle.
- **Status bar** (bottom right): key hints (`Arrows` move, `Enter` open, `Esc` back) and the
  count of picture tiles ("4 items" on Home, "69 items, screen 1 of 9").
- **Stage:** the mosaic, a 6 x 4 grid with 10 px gaps. 1 to 8 items per screen in the draft's
  fixed patterns (no gaps); more than 8 gives extra screens, scroll-snapped vertically.

### 6.2 The mosaic

- The focused tile is in color, lifted (`translateY(-2px)`, shadow
  `0 14px 34px rgba(40,34,20,.18)`), its picture drifting slowly (scale 1 to 1.06 over 9 s).
  The others are gray (`grayscale(1)`, opacity .82). Text tiles stay white.
- Tiles enter with the draft's `tileIn` (0.55 s, 45 ms apart).
- Hover moves the visual focus; arrow keys move real focus and the visual focus with it
  (section 10).
- **Drilling down:** the clicked tile's picture zooms to fill the stage (0.5 s), then the next
  level's tiles come in. **Going up** (path, Esc, back button): the tiles fade out (0.2 s) and
  the new level comes in.
- Pictures: photo tiles use the 768w variant, the lead tile (first, largest slot) the 1024w
  variant, the lightbox 1920w. A project cover that is a GIF shows the `.jpg` still with the
  same name where git has one (both large covers have one); GIFs play in project views (loaded
  lazily) and in the lightbox. Pictures past the first screen load lazily.

### 6.3 Home

Five tiles in the draft's five-tile pattern (`s24, s22, s22, s22, s22`: a tall lead tile on
the left, four equal squares), in this order:

1. Photography (the tall lead tile), cover: the loader's first photography picture.
2. The intro text tile: small round portrait, kicker, name, one line, an "About me" pill. The
   tile is the way into About me; it has no picture to fly into, so on skip the About block
   fades (section 8.2).
3. How I work with AI. 4. Websites I built. 5. Tools I built.

Picture tiles carry their label and subtitle over a dark gradient, as in the draft.

### 6.4 Branch, theme and project views

- **Photography:** "All" shows all 69 photos (9 screens); a theme toggle filters. The lead
  tile is the first photo, or the photo picked in the loader (section 8.1).
- **How I work with AI:** the first project in the lead slot, the intro text tile second, then
  the other three projects. **Websites I built** and **Tools I built:** their four projects.
  The project picked in the loader takes the lead slot; otherwise the order of 5.1.
- **About me:** the portrait (lead, left half) and the About text tile (right half).
- **Project view:** the text tile, then the gallery (section 5.3). Projects without a gallery
  (`vertico-slicer`, `parametric-bench-configurator`, `vasecreator-web-platform`) show their
  cover as the one picture tile.

### 6.5 Phones (below 760 px wide)

From the draft, with one change:
- Top bar **64 px** (draft: 58) so the loader's bird has room above the K. Top bar holds the
  K, the path and the CV pill; the full-screen button, caption, key hints and count are hidden.
- The mosaic becomes a two-column grid that scrolls inside the stage (rows 30vw; tall tiles
  span two rows, text tiles span both columns).
- The toggles become a horizontal bar of pills at the bottom (scrolls sideways).
- The path stays one line and starts at the left, so its start is visible (loader 6.3).

### 6.6 Reduced motion

No zoom, no drift, no `tileIn`, no fades longer than 0.15 s: views swap at once. The loader
handles its own reduced motion (loader 9.5).

## 7. The loader

The loader is built and approved (`loader/`, design doc in this folder). The homepage:

- Calls `openLoader` on a **first visit to the bare homepage** (no route, or `#/`), and when
  the visitor clicks the K logo on Home or the "What brings you here?" pill
  (`firstVisit: false`). On any other view the K is a link to Home.
- Owns the first-visit flag: `localStorage` key `kl-loader-seen`, set when the loader opens.
  If storage is unavailable, treat every load as a first visit. A deep link (`#/ai/...`) opens
  that view directly and never shows the loader.
- Passes four choices in row order with `id` = the branch id (`photography`, `ai`, `websites`,
  `about`), the branch label, and pictures (section 9.5). Each picture is the same file the
  branch view shows for it (same variant), so the hand-off is exact.
- Passes `preload`: the five Home covers and the first screen of the picked branches' covers
  (builder's choice of the exact list, keep it under about 12 files).
- Shows nothing of Home before the loader covers the page on a first visit (an inline head
  script marks the document before first paint; the mark is removed once the loader has
  rendered the homepage under it).
- Imports `/loader/loader.js` from the site root.

## 8. Meeting the loader contract (loader doc 7.3)

`loader/demo.html` is the integration example; the homepage implements `onPick` and `onSkip`
the same way.

### 8.1 `onPick(id, picture)`

- Render branch `id` in place, without the drill-down zoom, with the tile that shows
  `picture.src` in the lead slot (object-fit cover, object-position at `picture.focus`), as
  the focused tile. For About, that is the portrait.
- Hold back the chrome (path, top-right buttons, toggles, caption, status bar) and the other
  tiles: hidden, animations paused, until the loader calls `revealChrome()` (0.35 s) and
  `revealTiles()` (0.45 s). Keep the lead tile hidden; the loader shows it at 0.72 s.
- Set the route to `#/<id>` without a second render, as a new history entry (Back returns to
  Home).
- Return `{ firstTile, logo, path, revealChrome, revealTiles }`. The loader moves focus to the
  first tile and announces the branch.

### 8.2 `onSkip(pictures)`

- Render Home held in the same way, with `pictures[0..2]` as the covers of Photography, How I
  work with AI and Websites I built (src and focus).
- Return `tiles: [photographyTile, aiTile, websitesTile, null]` (About has no picture tile on
  Home; its block fades), plus `logo`, `path` and the two reveal functions.

### 8.3 What the frame keeps for the bird

- The path is plain text on one line inside one element (crumb links and separators); the
  loader wraps and unwraps its letters itself.
- Free space above the path for the bird: 72 px top bar on desktop, 64 px on phones.
- The K logo element is an `<a>` with an inline SVG of the K's viewBox (`0 0 52.16 61.46`).

## 9. Copy (Claude's drafts, for Kees to edit)

All lines follow voice.md and trace to the CV or `profile.md`. Project text comes from
`cv/project-data.js` unchanged; photo titles from `projects.json` unchanged.

### 9.1 Head

- Title: `Kees Leemeijer | Photography, websites and tools`
- Description: `Kees Leemeijer, computational design and fabrication engineer in Rotterdam. My
  photographs, the websites and tools I built, and how I work with AI.`

### 9.2 Home

- Intro tile: kicker `Rotterdam`; heading `Kees Leemeijer`; line `Computational design and
  fabrication engineer. On this site: my photographs, the websites and tools I built, and how
  I work with AI.`; pill `About me`.
- Branch tiles (label, then subtitle):
  - `Photography`: `Urban, animals, architecture, portraits`
  - `How I work with AI`: `Projects built with and for AI agents`
  - `Websites I built`: `Brands and websites, for clients and my own projects`
  - `Tools I built`: `Plugins, web apps and engineering tools`
- Toggles: label `Explore`; pills Photography, How I work with AI, Websites I built, Tools I
  built, About me; dashed pill `What brings you here?`.

### 9.3 Branch texts

- AI intro tile: kicker `How I work with AI`; heading `AI agents at work`; text `AI agents
  built a print-log review at Vertico, query building models in plain language, audit robot
  models, and design clay pots together with a person. Written notes on the method come here
  later.`
- About text tile: kicker `About me`; heading `Kees Leemeijer`; text `I solve what separates a
  design from a built structure. Trained as a building engineer at TU Delft, I have spent six
  years at Vertico taking robotic fabrication projects from first conversation to delivery.
  Outside Vertico I photograph and build websites.`
- About subtitle (caption when focused, and the loader has none): `Who I am, my CV, how to
  reach me`.

### 9.4 Next steps (Kees: "lean but logical")

Every view but Home ends the toggles column with label `Next` and:
- Photography, How I work with AI, Tools I built (and their projects): `Contact`
- Websites I built (and its projects): `Ask me about a website`
- About me: `Contact`, `Read my CV`

`Contact` and `Ask me about a website` open the email link. The address stays protected the
way the CV does it: the static HTML holds one plain `mailto:` link, and Cloudflare's email
obfuscation (on for this site: the CV's plain `mailto:` is served protected, with Cloudflare's
decode script injected) protects it on serve. The app reads that link's `href` when the pill is
clicked, so it gets the decoded address. Locally the plain link just works. Address: `kees@keesleemeijer.com`.
"Read my CV" goes to `/cv/`.

### 9.5 Loader choices (labels approved with the loader; pictures from the demo)

- Photography: Juvenile Robin, New York Brooklyn bridge, Sagrada Familia Interior (the photos'
  own titles as captions, 1024w variant, the demo's focus points).
- How I work with AI: the covers of Print Board, ifc-sql, Vasecreator: AI Co-design (project
  titles as captions).
- Websites I built: the covers of L2. Photography, B&L Sprinkler Inspecties, Burnout Help.
- About me: the portrait `images/Portraits/Kees-Leemeijer-1024w.webp`, caption `Kees
  Leemeijer`.

### 9.6 Frame text

- Status bar: `Arrows` move, `Enter` open, `Esc` back; count `4 items`, `69 items, screen 1
  of 9`, `1 item`.
- Project view buttons: `Visit the site`, `Read the code`.
- Lightbox: `Close`, `Previous`, `Next`; caption `<title>` then `3 of 69. Urban` (the project's
  gallery caption instead of the theme for project galleries).
- Full-screen button: label `Full screen (F)`.

### 9.7 Where the text lives

`home/content.js` is the one source of the homepage's text. The static Home in `index.html`
repeats the Home lines (head, intro tile, branch labels and subtitles); a unit test checks
that they match content.js, so the two cannot drift.

The email address is `kees@keesleemeijer.com` (Kees decided; the outreach address in
`profile.md`).

## 10. Keyboard, focus and screen readers

- Navigation tiles are links (`<a href="#/...">`), lightbox tiles are buttons, text tiles are
  plain articles (their links and pills are focusable). Pictures have the title as `alt`.
- Arrow keys move focus spatially between tiles (the draft's scoring) and scroll another screen
  into view; Enter or Space opens; Esc or Backspace goes up one level; F toggles full screen
  (desktop). Tab walks the page in reading order with a visible teal focus ring.
- After a navigation the first tile gets focus, and a polite live region announces the view
  ("Photography, 69 items"). On first load nothing is announced.
- The path is a `nav` labelled "Path" with `aria-current="page"` on the last crumb; the
  toggles a `nav` with `aria-current` on the active pill.
- The lightbox is a modal dialog: focus moves in, stays in, Esc closes, focus returns to the
  tile.
- The loader brings its own dialog handling (loader 9.6).

## 11. Files and the repo

New or replaced (Claude's call on names):
- `index.html`: head (title, description, canonical `https://keesleemeijer.com/`, Open Graph
  with the portrait as image, a small JSON-LD `Person`: name, url, job title from the CV,
  Rotterdam, LinkedIn as `sameAs`), the frame, and the **static Home** as plain HTML (intro
  text and the five branch links with labels, subtitles and covers), so search engines and
  visitors without JavaScript get real content. The app takes over that markup on start.
- `home/content.js`: branches, picks, loader choices, all homepage text.
- `home/` modules for the router, the views (data in, tile list out, no DOM), the mosaic and
  focus, and the lightbox; `home/home.css`. Split is the builder's call; keep each file
  focused and small.
- `home/test/*.test.mjs`: unit tests (section 14).

Removed ("leave a clean repo", Kees):
- The old homepage's code: `js/`, `style.css`, `fonts/` (only today's `index.html` uses them).
- `Images/` (8 files: `Images/3DCP/*.webp` x6, `Images/Urban/8.webp`, `Images/favicon.png`):
  nothing references them once the old homepage is gone (today's favicon link points at
  `images/favicon.png`, which does not exist in git, so the live favicon is broken anyway).
  The old `images/favicon-*w.webp` variants (7 files) are referenced by nothing; removed too.
  The homepage uses `/cv/favicon.svg`, the K, like the CV.
- No other file is removed. `draft/` is never added. `.superpowers/` stays ignored.

Fixed in the loader's demo (a bug, not a behavior change): its `Images/...` picture paths
become `images/...`.

## 12. Keep easy for later

- A **page leaf** (written webpages in the AI branch): the router and the view builder take a
  third segment shape `#/<branch>/page/<slug>` without restructuring; nothing renders it yet.
- **Real addresses:** routes already use the future path segments; switching is a change in
  the router only (plus root-absolute asset URLs).
- **Dark mode:** colors are CSS variables in one place; the loader's gap color is its
  background variable.
- **More projects:** add a key to a branch in `home/content.js`; the mosaic re-tiles.

## 13. Calls Claude made (Kees can overturn any)

- Branch ids and routes as in 5.1 and 5.2 (`websites` rather than the demo's `web`).
- Home has five tiles; the intro tile is the way into About me, so the About block fades on
  skip.
- AI branch: the lead project before the intro text tile (the loader needs a picture first).
- About view: portrait first, text second.
- GIF covers show their `.jpg` stills; GIFs play only in project views and the lightbox.
- First-visit flag set when the loader opens; deep links never show it.
- Removed with the old homepage: `Images/` and the old favicon variants (11.3 MB GIF and
  others untouched).
- Old social links (Flickr, 500px) are not carried over; LinkedIn only in the JSON-LD.
- All copy in section 9.

## 14. Left to the builder, and how to check

Left to the builder
- Module split inside `home/`, names, how state and rendering are organized.
- The exact preload list, image variants beyond those named, lazy-loading details.
- How the static Home markup and the app's Home render share structure (no flash, no layout
  jump when the app takes over).
- A fake-clock hook for the homepage (`?sim=` like the demo, loaded only when the query is
  present) if it helps verify the pick and skip frames on the real page.

How to check (each must pass before the build counts as done)
- Unit tests (`node --test home/test/*.test.mjs loader/test/*.test.mjs`): the router (parse,
  format, unknown routes), the views (each route gives the right tiles, order, lead tile after
  a pick), the layout patterns, the spatial focus scoring, and two repo checks:
  - **case check:** every file the homepage references (content.js, the projects' covers,
    stills and galleries, all 69 photos in each variant used, the loader pictures) exists in
    `git ls-files` with exactly that case (use `-c core.quotepath=false`; compare in Unicode
    NFC, two photo names contain an accent);
  - **copy check:** `index.html` and `home/content.js` contain only keyboard characters and
    none of the voice guide's section 9 words.
- In Chromium (the chrome-devtools browser; Edge for frame sheets), at 1440 x 900 and 360 x 740: every route renders, the drill
  down and back work, the lightbox works, no console errors, no failed requests.
- Keyboard only: reach and open every tile, go up with Esc, use the lightbox, reopen the
  loader, skip it.
- Reduced motion (emulated): no zoom, drift or tile entrance; the loader's reduced path.
- Accessibility snapshot: the tree reads as in section 10; the loader's dialog as in loader
  9.6.
- The loader on the real homepage: first visit shows it, pick and skip land on the right view
  with the hand-off exact at 0.72 s, the bird walks the real path, a later visit does not show
  it, the K and the pill reopen it.
- The loader's own checks still pass: its unit tests and the demo's fake-clock frames against
  the references (loader doc, section 10).
- The loader's open item that stays: room above the K for the bird in the phone top bar.
  Safari, Firefox and a real NVDA run are dropped (Kees: Chromium only).
- Only on Cloudflare (after Kees deploys, or on a preview if he pushes a branch): the email
  pills open the decoded address, and the case-sensitive paths load. Locally the case check
  covers the paths.

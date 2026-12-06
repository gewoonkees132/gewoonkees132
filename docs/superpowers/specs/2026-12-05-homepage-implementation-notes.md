# Homepage implementation: progress notes

Short handoff file for the homepage build on branch `homepage-loader` (this worktree).
Update at each milestone.

## State (2026-12-06)

- Phase: built and verified, not committed (Kees asked for no commits). Plan Tasks 1-7 done
  and the final whole-branch review's fix wave is in; nothing is pushed.
- Homepage: `index.html` (frame, static Home, inline first-visit head script) and the ES
  modules in `home/` (content, routes, data, views, layout, render, focus, lightbox, visit,
  sim, app) with `home/home.css` and node tests in `home/test/`.
- Loader: unchanged (`loader.js`, `bird.js`, `loader.css`, `loader/test/`); only
  `loader/demo.html`'s 11 `Images/` paths became `images/`.
- Old homepage removed with `git rm` (27 files staged as deletions): `js/` (9),
  `style.css`, `fonts/inter-var.woff2`, `fonts/material-symbols.woff2`, `Images/` (8),
  `images/favicon-*w.webp` (7). `git ls-files | grep -c '^images/'` gives 634.
- Build log (rulings, tree ids, review results): `.superpowers/sdd/2026-12-05-homepage-tile-tree/progress.md`
  (git-ignored, kept).

## Before committing: the index trap

The index holds only the 27 staged deletions. `index.html` is modified but unstaged, and
`home/` and `loader/` are untracked. A plain `git commit` of what is staged would ship the old
`index.html` pointing at the deleted `js/app.js`, `style.css` and `fonts/`, and Cloudflare would
serve an unstyled, dead page (unknown paths return `index.html` with status 200).

Commit set, in one commit: the 27 staged deletions plus `index.html`, `home/` (all of it,
including `home/test/`), `loader/` (all of it), and the docs Kees wants under
`docs/superpowers/`. After that commit, the on-disk fallback for `home/` paths in
`home/test/static-home.test.mjs` can go, so `home/` gets the same exact-case check as
`images/`.

## Kees's answers (2026-12-05)

1. Path endings: "build the website lean but logical for now".
2. Branches and picks as proposed ("Tools I built" on Home only, one home per project);
   "keep the content lean, don't port too much".
3. Light only (no palette cycler).
4. Keep the draft look for now (phone top bar 64 px).
5. Claude drafts all copy from CV + profile.md per voice.md, in the design doc for his edit.
6. Fully replace the old homepage; remove `js/`, `style.css`, `fonts/`; "leave a clean repo".
Small calls accepted: loader only on a first visit to the bare homepage; deep links open
directly; email link stays Cloudflare-protected; lowercase `images/` everywhere.

Build approach: Kees picked 1 (one page, runtime data, hash routes, no build step).
Email: `kees@keesleemeijer.com` (plain mailto in the static HTML only; Cloudflare obfuscates
on serve). Testing: Chromium only. Design doc approved 2026-12-05. Plan:
`docs/superpowers/plans/2026-12-05-homepage-tile-tree.md`.

## Verification (2026-12-06, Chromium and headless Edge)

- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`: 50 tests, 50 pass
  (loader 11). On Node 26 the plan's `node --test home/test/ loader/test/` fails (directory
  arguments are read as a module path); use the glob form.
- All 26 routes at 1440 x 900 and 360 x 740: tiles render, on-screen pictures load, none
  hidden, no GIF on Home or branch views, path on one line, CV pill in view; walking all routes
  in one page gave 0 responses >= 400 and 0 console messages.
- Text tiles show all their content (no inner scroller) at 360 x 740, 1024 x 768,
  1093 x 614, 1280 x 720 and 1440 x 900.
- Keyboard only, the lightbox, the loader (first visit with no flash of Home, pick, skip,
  reopen from the K and the pill, Esc), reduced motion, Back, and accessibility
  snapshots of Home, a branch, a project, the lightbox and the loader.
- Frame sheets in `.superpowers/shots/tile-tree/` (git-ignored): `pick-ai.png`, `skip.png`,
  `pick-phone.png`, `o-pick-ai-exit.png`, `o-pick-ai-k.png`, and the loader against its
  references: `t7-ref-intro.png` / `t7-demo-intro.png`, `t7-ref-pick.png` / `t7-demo-pick.png`.
- Only on Cloudflare (after deploy): the email pills open the decoded address, the
  case-sensitive paths load (one accented photo URL is worth a look), `/home/*.js` is served
  as JavaScript, and the WebP `og:image` shows in LinkedIn's Post Inspector.

## Open questions for Kees (defaults applied)

1. Gallery tiles use the gallery caption as the picture's alt text (the 7 ifc-sql tiles
   would otherwise all be named "ifc-sql: Ask Your Building Models"). Spec 10 says "the title
   as alt". Default: keep the captions.
2. About's subtitle ("Who I am, my CV, how to reach me", spec 9.3) is never shown; the About
   portrait's caption reads "Kees Leemeijer / Portrait" (plan wording). Default: as built.
3. Browser Back closes an open lightbox and goes back a view. Option: make the first Back
   close only the lightbox (one history entry per open photo). Default: as built.
4. The plan expected the bird gone by 9 s on a desktop pick; it follows the loader doc
   instead (exit about 8-9 s after the pick, gone by about 12 s). Default: loader doc.
5. On phones, text tiles grow taller than the 30vw rows (spec 6.5) so their links show.
   Default: as built.

## Findings so far

- Cloudflare Pages is case-sensitive and follows git paths; the code uses lowercase
  `images/` everywhere and a unit test checks every referenced file against `git ls-files`
  (NFC, two photo names contain an accent).
- Unknown paths on the live site return `index.html` with status 200 (no `404.html`).
- The Cloudflare email link is decoded only in served HTML; the app reads the static
  `#mail` link's `href` when a pill is clicked.
- The chrome-devtools browser runs requestAnimationFrame only while a screencast records;
  start one before checking the loader or transitions there.

## How to run

- `node application/serve.mjs 8791`, then `/` (the homepage; clear `localStorage` key
  `kl-loader-seen` to see the first visit) or `/loader/demo.html`.
- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`.
- Fake clock on the real homepage: `/?sim=<ms>&keys=<ms>:<k>&pick=<ms>:<k>` or `&skip=<ms>`
  (same keys as the demo); frame sheets with `.superpowers/shots/sheet.py` (server on 8791).

## Next

1. Kees reviews the page, edits copy in `home/content.js` (the one text source; the static
   Home in `index.html` must match, a test checks it), and answers the questions above.
2. Commit the set listed above in one commit when Kees asks; then deploy and run the
   Cloudflare-only checks.

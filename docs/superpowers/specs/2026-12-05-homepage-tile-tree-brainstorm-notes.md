# Homepage tile tree: brainstorm notes (handoff, 2026-12-05)

Working notes from the first brainstorm session, written so a second session can
continue without re-asking. This is not the design doc yet: no design is approved
and nothing beyond a throwaway draft is built.

## What Kees wants (his words, condensed)

- Rework the main site, keesleemeijer.com (`index.html`), from a photo-only gallery
  into a dynamic showcase of projects he has done or is doing.
- Keep his clean style (the CV, `cv/index.html`) and blend in the feel of
  https://l2fotografie.nl/ (his own photography site).
- Borrow L2's tile approach: tiles tessellate and scale; the number of projects
  will grow over time.
- "Dynamic, but professional and clean, and it should guide the user's direction."
- Structure: "cleanly like a tree branching down with tiles"; everything accessible.
- Picked the **drill-down mosaic** "with clear toggles, and path, like L2" over a
  vertical tree and an L2-style pannable plane.
- Then: "make it feel more like an app/UI, less like a website: full screen,
  dynamic behaviour, clean UI." Liked the result: "on the right track".
- Branches (latest): **Photography, Web development, Toolbuilding, AI best practices.**
  (Earlier set was Photography, Vasecreator, Burnout Help, AI best practices.)
- Asked to **reduce the projects**; "overall it looks good".
- **CV and portfolio stay noindex.** The homepage is the only indexed page.

## What the current draft does (`draft/index.html`)

Throwaway spike, uncommitted, `noindex`, flagged "Draft for discussion". Reads real
data: `projects.json` (69 photos, 8 themes) and `cv/project-data.js`.

- Full-viewport app shell, no page scroll. K logo + path top left; CV button and
  full-screen button top right; L2-style pill toggles in a right column; caption of
  the focused tile bottom left; key hints and item count bottom right.
- **Path = up** (every crumb links back). **Toggles = down or sideways** (home: the
  four branches; Photography: the themes; a branch: its projects; a project: its
  neighbours).
- Mosaic: 6 x 4 grid, re-tiles to 1-8 items per screen with fixed tessellation
  patterns (no gaps). More than 8 items gives extra screens, scroll-snapped.
- Focused tile in colour with a slow drift, others greyscale (L2's focus idea).
- Clicked tile zooms to fill the stage, then the next level tiles in.
- Keyboard: arrows (spatial), Enter, Esc/Backspace up, F full screen.
- Hash routes: `#/photography/Urban`, `#/ai/print-board`; back button works.
- Project view: one white text tile (subtitle, year, description, metric, Visit the
  site / Read the code from `url` / `repo`) plus gallery tiles; images and GIFs open
  in a lightbox with caption, Prev/Next.
- Phone: two-column scrolling mosaic, toggles as a bottom bar.
- Curated, one home per project, four per branch (Claude's picks, not yet confirmed):
  - Web development: burnout-help, l2-photography, bl-sprinkler-inspecties, vasecreator-web-platform
  - Toolbuilding: vertico-slicer, evapmargin, dc2026-guide, parametric-bench-configurator
  - AI best practices: print-board, ifc-sql, agentic-mesh-audit, vasecreator-codesign
  - Photography: all 69 photos, themes as toggles

## Calls Claude made (Kees can overturn any)

- Photo leaf = full-screen lightbox; project leaf = text tile + gallery inside the mosaic.
- A branch with a single project skips straight to the project view.
- Engineering-only projects (structural, fabrication) are out of the homepage for now.
- Placeholder look: L2's warm off-white `#F2EEE5`, the CV's teal `#0E8192`, Nunito (the CV font).
- The homepage intro tile and the AI best practices intro tile hold placeholder text.

## Open questions, most important first

1. ~~AI best practices: what should a visitor find there?~~ **Answered (session 2):**
   "It should contain webpages later; we focus not on the content but the structure.
   Content should stay lean to minimize context depth." So: a page leaf type is needed
   (written webpages, added later); text stays placeholder; keep the tree shallow.
1b. **Addresses (session 2):** Kees picked real addresses (`/ai/page/`), "to be built
   later". Claude's call for now: hash routes whose segments match the future paths, so
   the switch is mechanical and old hash links can be forwarded.
1c. **New requirement (session 2): a loader.** "The website should also contain a loader,
   where people can specify their interest and gives them a dedicated experience, like
   walking down branches on a clear taxonomy." Open: what "dedicated" changes after a
   pick, and who picks (ties into question 4).
   Visitors Kees named: "people interested in my photography, me showing best practices
   for AI, a person interested in building a website seeing my websites I have built
   before. Someone who is generally interested in me, reading about me."
   Toolbuilding is not in that list; About is new.
   Kees approved the loader playback: "yes this looks good, with a clean dynamic loader
   that fits the logo and overall style." Agreed: loader = first screen, one question,
   four answers (Photography, How I work with AI, Websites I built, About me) + skip;
   one step, then the mosaic; each branch ends in a next step (Contact, "Ask me about a
   website", CV); About is a branch; loader shows on the first visit only, reopened from
   the K logo on Home or a "What brings you here?" pill.
   Spike added to the draft: K bar fills as images load, arm swings in, choices tile in
   (greyscale, focused one in colour), pick zooms into the branch; keys 1-4, arrows,
   Enter, Esc = skip. Claude's calls: Toolbuilding stays a fifth branch reachable from
   Home only (Kees did not answer); one home per project.
2. Confirm the curated picks per branch, and whether a project may live in two branches.
3. Visual style: final blend of L2 and the CV (font, accent colour, grey-focus
   strength, dark mode?). The current homepage has dark mode and a palette cycler.
4. Who the visitor is and where the path should end (contact, CV, live sites).
   Asked; Kees answered with the branch list, no end point named.
5. Homepage copy: intro line, branch subtitles. Must follow the voice guide.
6. Build approaches (not yet laid out): e.g. replace `index.html` with this app
   shell reading `projects.json` + `cv/project-data.js` vs a separate data file per
   branch vs a build step. Has to be its own message before the design doc.

## Constraints and context

- Outward text follows `C:\Users\kees_\acquisition\voice.md` (keyboard characters
  only, no em-dash, E-rules for portfolio entries, American spelling); claims come
  from `profile.md`.
- `index.html` text today breaks the voice guide ("passionate", em-dash).
- Images live under both `Images/` and `images/` in git (mixed case). Windows hides
  it; a case-sensitive host would not. Worth sorting out in the real build.
- The repo is on branch `application-herzog-de-meuron` (unrelated work). The real
  build should start from `main`. Commit only when Kees asks.
- Hosting: Cloudflare (`_headers`, email obfuscation in `index.html`).

## How to run things

- Local server for the repo: `node application/serve.mjs 8787`, then
  http://localhost:8787/draft/
- Visual companion mockups (history): `.superpowers/brainstorm/676-1796476060/content/`
  (`tree-layout.html` three options, `drilldown-v2.html`, `app-v3.html`). Restart with
  the brainstorming skill's `scripts/start-server.sh --project-dir <repo> --open`.

## Process state

Superpowers brainstorming, mid-conversation. Done: intent, structure, interaction
model, branch list, a working spike. Next: settle the open questions above (one at a
time), lay out build approaches in a message of their own, size the work, write the
design doc at `docs/superpowers/specs/2026-12-05-homepage-tile-tree-design.md`, get
approval, then superpowers:writing-plans.

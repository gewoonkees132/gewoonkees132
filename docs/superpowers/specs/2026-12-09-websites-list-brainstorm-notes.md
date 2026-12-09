# Websites section: audit and research notes

Date: 2026-12-09. Status: brainstorm in progress. Kees's ask:

> research new ways to visualize the websites section on the page, it should be a clear list,
> that intregues to watch, matching the style of the website, but clearly different at the same time.

Three researchers audited `#/websites` and then researched, one lens each: A "a clear list", B "intrigues
to watch", C "matching, but clearly different". Their scripts and reference captures are in
`.superpowers/websites-audit/{a,b,c}/` (gitignored); today's screenshots of the section are in
`.superpowers/websites-audit/shots/`.

## Audit (all three agree)

- The cover screenshots are 16:10, but the mosaic's tiles are 0.59:1 and 1.19:1, cropped from the
  centre (`home/views.js:140`, `home/layout.js:7`). A tall tile keeps about 37% of a site's width:
  Burnout Help becomes a cut-off headline, B&L loses its logo, and L2 becomes its bee-eater, so it reads
  as Photography (Home's Websites tile is the same crop, `index.html:84`).
- The white labels sit on the screenshots' own text (B&L: about 4.2:1 contrast at 1440, 2.9:1 at 1093).
  On a phone they wrap to 3 or 4 lines and the four tiles fill only the top half of the screen.
- A tile shows title and subtitle only. Year, domain, outcome and who it was for wait on the project page.
- Websites, AI and Tools are the same view (`PATTERNS[4]`; AI adds an intro tile). Photography is the one
  branch with its own layout (the tessellation): it changed the arrangement and kept the rest.
- The only motion is the drift every branch has. Nothing shows what the sites do: L2's pan and focus,
  Vasecreator's 3D vase, Burnout Help's three questions.
- Side findings: Vasecreator's project page loads the 11.3 MB GIF (`projectView` uses `p.image` without
  `stillOf`, `home/views.js:152`); its cover shows an older interface than the live site. L2's "121
  photographs" is stale (94 now; already noted in the photography spec, section 12).

## Constraints that came up

- The loader flies the picked website's picture into the branch's lead tile. A list needs a box for it
  to land in, in colour, or Kees decides a loader change.
- Kees's motion: calm, about 1 s moves, soft in-out, no bounce, still at rest, life on hover
  (120 ms in, 500 ms out); reduced motion honored. Hover-started motion should play once and stop on
  leave (WCAG 2.2.2).
- When the Explore rail opens, the stage narrows from the right (62 to 240 px) every frame.
- Live iframes are out: Burnout Help refuses framing (X-Frame-Options), L2 loads 8 MB.
- Moving material does not exist yet: no full-page captures or loops in the repo. Full-page WebPs are
  small (Burnout Help 214 KB, B&L 132 KB at 1120 px). Loops need ffmpeg (not installed). Vasecreator
  needs new stills.

## Directions (deduplicated)

1. **Index and window** (A's first pick, C's first pick, B's "reading window"). Numbered rows on the
   left: number, name, client, year, domain. One framed window on the right shows the focused site whole
   at 16:10, maybe with its phone screen. Hover or arrows: the row turns to ink, the others gray, the
   rail's teal dash slides to it (1 s), the window crossfades (0.6-0.8 s). Resting on the window: the
   page glides down a full-page capture once (B), or steps through the site's gallery (C). The loader
   lands in the window. Refs: nicofortino.ch, dennissnellenberg.com/work, brittanychiang.com.

   ```
    = 01  Burnout Help          Fysio Jaap        2025-2026   +-------------------------------+
          burnout-help.nl       Brand, Website & SEO          | BURNOUT-HELP.NL               |
      02  L2. Photography       Independent       2026        |  the homepage, whole, 16:10   |
      03  B&L Sprinkler         B&L Duikbedrijf   2018-2026   |                               |
      04  Vasecreator Web App   Independent       2025        +-------------------------------+
                                                                27  free recovery exercises
   ```

2. **Four panes** (B's first pick). The loader's row of four, at full size: one pane open (about 874 px)
   with the site whole and gliding, three closed gray slices of the other sites. Hover opens a slice
   (1 s, soft); it stays open when the pointer leaves. The loader lands in the open pane. Ref:
   eliotbesson.com.

3. **Contact strips** (in all three reports). A row per site, each a strip of its pages: home, inner
   pages, the phone screen. Hover turns the strip to colour and pans it slowly (9 s, the drift's timing).
   Shows how deep each site goes; the frames are small. Refs: lynnandtonic.com/work, scalzodesign.be/work.

4. **Ledger** (C). Rows with a year axis and one result per site (27 exercises, 50%+ of revenue,
   5,500 users), acting out the Websites loader quote ("Build the right view, and the data starts to
   explain itself."). Risks: three of four sites sit in 2025-2026; the numbers have different units.
   Ref: marclou.com.

Also proposed, weaker: opening rows (an accordion; one click more), a sideways reel (one site at a
time), desk and pocket (eight loops in a 2x2, reads as a grid and is heavy to keep current).

Ruled out by the research: a preview that follows the cursor (busy, covers names, nothing on phones),
live iframes, autoplay or marquees.

## Preview and Kees's pick

The four directions plus Today are mocked up at 1440 x 900 in `.superpowers/websites-preview/preview.html`
(gitignored; real screenshots in `img/`, made by `build_assets.py`; Burnout Help recaptured in its light
theme; Vasecreator shown with its live interface).

Kees, after seeing it (2026-12-09):

> i like A the most, somewhere there should still be description. also it should flow cleanly when the
> number of websites outnumbers the total height, like you are scrolling, can you setup a seperate session
> to iterate on this

So: direction A, Index and window. Open: where each site's description goes, and how the list behaves
when there are more websites than fit in one screen. Iteration continues in a separate session.

# History and menu on the CV and portfolio: design

Date: 2026-12-06. Status: written for Kees's review. The footer's style was approved live in the
mockups; its contents, the once-per-page rule and the replay were settled in the conversation.

Context: the history trail (`2026-12-06-history-trail-design.md`, merged as PR #7) shows where the
visitor has been and opens the loader as the menu, but only on the homepage. The CV (`/cv/`) and
the portfolio (`/cv/portfolio.html`) have their own layout, a left sidebar, and no way back into
the site except the browser's Back. This design carries the menu and a way back onto both pages,
and changes the trail itself in two ways Kees asked for: each page shows once, and a new page
replays the step that led to it.

## 0. Reference

Three mockup files next to this doc. Run `node application/serve.mjs 8787` from the repo root and
open them under `http://127.0.0.1:8787/docs/superpowers/specs/`.

- `2026-12-06-cv-history-reference.html` (round 2): three footer styles side by side. **Kees
  picked 2, "Quiet until hover"** (`...-reference-footer.html#v=2`). Its style is the build: the
  place, the resting look, the hover, the numbers. Its **contents are not**: it shows the whole
  trail (`K +3 CV PORTFOLIO`); the footer now holds only the K and the way back (section 5).
  Styles 1 and 3, "Show hover" and "Play a short visit" are mockup tools.
- `2026-12-06-cv-history-reference-first.html` (round 1): three places for the history (Kees picked
  **B, the foot of the sidebar**) and the phone list behind the logo (Kees: "on mobile when
  pressing the logo"). Its phone list's look is the build (its rows are not, section 6); its
  places A and C, notes, toasts, replica of the CV and menu (a stand-in for the real loader) are
  not.

## 1. Intent

Kees asked: "is there a way to also include the history and menu to the cv and portfolio in a
clean way". His decisions, in order:

- Place: a "minimalist footer in the sidebar, and on mobile when pressing the logo".
- Style: of three footer styles, "2. quiet and hover".
- Build: approach 1, one shared history (section 4).
- Scope: "the cv should also be applied to the portfolio page": all of this holds for both pages.
- Replay: "yes replay": a new page replays the step that led to it (section 8).
- Once per page: "each page should only be once in the history"; a page visited again "moves to
  the newest end" (section 7). He chose this knowing that the browser's Back then no longer always
  lands on the item just before the current one.
- Minimal: "for the cv, and portfolio very minimal, just as a way to get back": their footer holds
  only the menu and one way back, `K  < AI` (section 5).

## 2. Goals, non-goals, anti-goals

Goals
- On the CV and the portfolio: the menu (the K) and one way back to where the visitor was on the
  site, in the sidebar's footer on desktop and behind the logo on phones.
- Site-wide: the history lists each page once, newest last; the homepage's bar shows a visit to
  the CV or the portfolio like any other page.
- A new page replays the step that led to it, also when the step crossed between the homepage and
  the CV, in the trail's calm easing.
- Calm at rest; the bar shows on the CV only under the pointer.
- Works with pointer, touch and keys, on a 360 px phone, with reduced motion and a screen reader.

Non-goals (now)
- The page changes themselves (the trail doc's next step, its section 10). The replay moves only
  the history, not the page.
- The application pages under `/application/` (their own copies of the CV and portfolio, printed
  into the application PDFs): unchanged, no history (Claude's call; open question 3).
- The CV's and portfolio's content, layout, filters and project window; the loader itself.

Anti-goals (a failure even if it works)
- Anything of it in print or in a PDF.
- On the CV: more than the menu and the way back; a footer that draws attention at rest.
- Motion that is not a replay or a hover: nothing moves while nobody acts.
- A page listed twice.
- Anything that covers CV text, or takes space on a phone while the list is closed.
- A second copy of the bar's code, a dependency, or a build step.

## 3. Constraints

- Static site on Cloudflare Pages, plain HTML and ES modules, no build step, no new runtime
  dependencies (trail doc, section 3). On the CV pages today: `cv/resume.js` and
  `cv/identity-intro.js` are classic deferred scripts, `cv/portfolio.js` is a module.
- The homepage's hash routes stay as they are. The portfolio's filters already rewrite the URL's
  hash with `replaceState`: one page, whatever the filter. Cloudflare Pages may serve the portfolio
  as `/cv/portfolio` (without `.html`); both are the portfolio.
- `/cv/style.css` is shared with the application pages: new rules must not change those pages.
- Visible text follows `C:\Users\kees_\acquisition\voice.md`: keyboard characters only, no em
  dash, American spelling. `home/content.js` stays the one source of the history's text.
- The CV's tokens match the homepage's palette (ink `#1a1f24`, labels `#586069`, muted `#6b7480`,
  lines `#e1e4e8`, teal `#0E8192`, Nunito); the sidebar's surface is `#fafbfc`.
- Motion as Kees wants it (trail doc, 5.4): slow, eased, no bounce, calm at rest.
- Chromium only for checks. Commit, push or open a PR only when Kees asks.

## 4. Approaches

1. **One shared history (picked).** Extend `home/trail.js`: an entry can be any page of the site,
   not only a homepage hash; the list keeps each page once, newest last; its view gets a second
   style, the sidebar footer (left-anchored, quiet until hover), and replays the last step when a
   page loads; its phone list can hang under any logo. A small module on the two CV pages mounts
   it, ties it to the CV's mobile logo and opens the real loader from the K.
2. **A separate copy for the CV**, reading the same stored history and drawing its own footer.
   Rejected: two copies of the motion code drift apart, and the homepage never shows CV pages.
3. **The CV as a page of the homepage app.** Rejected: it rebuilds the CV and the portfolio, far
   beyond the request.

Kees picked 1.

## 5. Desktop: the sidebar's footer (Kees's decisions)

The sidebar shows at 62em (992 px) and wider (the CV's own breakpoint); below that, section 6.

### 5.1 Where and what

- At the foot of the sidebar (`.sidebar-nav`, a full-height sticky column) on both pages, below the
  navigation, with the free space above it. A hairline (`1px #e1e4e8`) across the sidebar's inner
  width tops the footer, mirroring the line under the sidebar's header. The footer is 82 px tall;
  its row (34 px) sits 24 px above the sidebar's bottom edge, its left edge at the sidebar's inner
  padding (24 px). No visible label.
- On a window too short for the navigation and the footer, the footer follows the navigation
  instead of overlapping it (the sidebar already scrolls).
- **Two items at most, left to right:**
  - **The K** (or the link glyph for a tab that started on a shared link): opens the menu
    (section 9).
  - **The way back:** the newest page of the history that is not the CV or the portfolio (in
    section 7's order), as a small drawn chevron (a "<" shape in the label's color, not a text
    character) and that page's short label, e.g. `< AI`, `< Home`, `< ifc-sql` (Claude's call on
    the chevron). A click goes to that page (section 7, "A click on a page"). Its accessible name
    and tooltip: "Back to" and the page's full name, e.g. "Back to How I work with AI".
- A visitor who has not been anywhere else on the site this visit (the tab started on the CV) sees
  only the K.
- The CV and the portfolio never show in this footer (the sidebar's own links lead between them),
  and there is no teal marker: nothing in it is the current page.
- Going from the CV to the portfolio (or back) changes nothing in the footer.

### 5.2 At rest: no shape

- The K glyph and the way back's chevron and label sit on the sidebar's own surface, each exactly
  where its pill would be (the K 34 px; the way back: chevron, label and 15 px each side). Labels:
  Nunito 700, 10.5 px, letter-spacing .14em, uppercase, `#586069`.

### 5.3 On hover: the bar eases in and parts

- The pointer over the row (or a 14 px margin around it) for 120 ms, or keyboard focus inside it,
  opens it; leaving for 500 ms closes it (trail doc, 5.3).
- Opening, the homepage's white bar (shadow and all) fades in and parts into two liquid pills, the
  K and the way back, with the homepage's neck and hover easing (trail doc, 5.3 and 5.4): the gap
  is 4 px, plus 6 px after the K, plus 6 px around the item under the pointer. Its opacity follows
  the hover amount, `min(1, 1.25 x hover)` (the reference), so it fades in as it parts and fades
  out as it flows back. Anchored left, it grows to the right; it never covers CV text.

## 6. Phones and narrow windows (below 62em): the list behind the logo

- Below 62em the CV shows its top bar (`.mobile-header`, 64 px, sticky) instead of the sidebar. Its
  logo, today a link to the top of the page, becomes the button for the list, on both pages
  (Claude's call: the CV's own breakpoint, not the homepage's 760 px, so there is never a width
  with neither the footer nor the list).
- The list has the homepage phone list's look and motion (trail doc, section 8, and the round-1
  reference): it unfolds down from under the top bar over the page; it closes on a tap outside, a
  tap on the logo, Esc, or the phone's back gesture where `CloseWatcher` exists; it adds no history
  entry; nothing shows while it is closed.
- **Its rows on the CV, as minimal as the footer** (Claude's call, following Kees's "very minimal"):
  the question (opens the loader), then the way back (`< AI`, as in 5.1). A visitor who has not
  been anywhere else sees only the question.

## 7. Each page once, newest last (site-wide, Kees's decision)

This changes the trail on the homepage too (trail doc, section 6).

- **The history is the list of pages this visit has been to, each once, in the order the visitor
  was last on them; the page they are on is always the newest, at the end.** Landing on a page that
  is already in the list, in any way (a link, a tile, the menu, a click in the history, Back,
  Forward), moves it to the end. Landing on a new page adds it at the end. A reload changes
  nothing.
- Example (Kees's): Home, AI, CV, Portfolio, then CV again: `K  HOME  AI  PORTFOLIO  CV`.
- **What is a page:** each homepage route as today; the CV; the portfolio. A portfolio filter stays
  the portfolio. **The CV's section links** (Summary, Experience, ...) add nothing: they scroll and
  replace the URL's hash, as the filters do (Claude's call; today each adds a browser history
  entry, so Back steps through sections; after this change Back leaves the CV). The project window
  adds nothing.
- **Entries carry the page's URL:** path and hash (homepage pages `/` with their hash route, `/cv/`,
  `/cv/portfolio.html` or `/cv/portfolio`). A trail stored before this change is read as homepage
  pages, each once; nothing a visitor already has breaks.
- **The homepage's bar under this rule:** the current page is always the rightmost item, with the
  teal marker. There are no pages ahead any more: the grey "ahead" items and the second `+n` (trail
  doc, 5.1) go. The newest five show; older ones fold into the `+n` after the K, which goes to the
  newest hidden page. The CV and the portfolio show as **CV** and **Portfolio** (new short labels).
- **A click on a page** in the history (or on the way back) goes to that page. When that page is
  the browser's entry just before this one and the history knows it, the click is Back (so the
  browser's history does not grow needlessly); otherwise it opens the page as a new entry
  (Claude's call). Either way the page moves to the end.
- **Back and Forward** step through the browser's history as always, repeats included; the page
  they land on moves to the end. So Back no longer always lands on the item just before the
  current one (Kees accepted this with the choice above). This replaces the trail doc's anti-goal
  "a trail that disagrees with Back" and its one-item-per-entry rule.
- **How the visitor got here** (the K or the link glyph) is still decided once per tab, at its first
  page (trail doc, 6): a tab that starts on `/cv/` or the portfolio gets the link glyph, and its
  first menu asks "What brings you here?". On the homepage's phone list, the glyph moves to the
  question row, since the first page of the visit is no longer the bottom row (Claude's call).
- The first visit's Home under the loader stays hidden as before (trail doc, 6).

## 8. The replay (Kees's decision)

- **When a page loads after a step on the site** (a link, a tile, the menu, a click in the history,
  Back, Forward, including a step between the homepage and the CV), its history first draws as it
  was before the step, then plays the step, in the trail's easing (trail doc, 5.4: `ease2`,
  T = 1 s, the marker's 1 s slide):
  - A new page grows in at the end (out of the right edge of the item before it); the marker slides
    to it.
  - A page visited again shrinks where it was while it grows in at the end (the trail's existing
    "drop" and "grow" moves, together); the marker slides to the end.
  - Older pages folding into `+n` shrink into it.
- On the CV's footer the step is the way back: arriving from the homepage, `< AI` grows out of the
  K's right edge; when it changes to another page, the old one shrinks while the new one grows.
  From the CV to the portfolio nothing changes, so nothing moves.
- **No replay** on a reload, a return from the back-forward cache, the tab's first page, or with
  reduced motion: the history draws settled.
- Within the homepage the same moves play as they do today, now under section 7's order.
- The replay starts once the font has loaded, so the widths are right, and before the page's own
  entrance has finished; it never delays the page.

## 9. The menu on the CV and portfolio

- The footer's K (desktop) and the list's question row (phones) open the real loader
  (`openLoader` in `loader/loader.js`) over the page, with the homepage's four choices and
  pictures (built from the same data as on the homepage) and the question by the trail's rule:
  "What brings you here?" for a visitor who has not seen it, else "What do you want to see next?".
  Opening it counts as having seen it (the loader's first-visit flag, `home/visit.js`), so the
  homepage does not open it again on its own. A visitor who never opens it on the CV still gets it
  on their first arrival at the bare homepage, as any first visit does (Claude's call: the
  homepage's first-visit rule and `index.html`'s head script stay as they are).
- **A pick** goes to that branch on the homepage (`/#/photography`, ...) as a new page. The loader's
  move into the homepage's tiles cannot cross pages: on the CV it closes the way it does when
  there is nothing to move into (its fade), then the page changes.
- **A skip** (Esc, or "Skip, show me everything") goes to Home on the homepage as a new page
  (Claude's call, as the trail doc's skip from a deep page; open question 2).
- **The sidebar's top K** goes to the homepage, as the K does on the homepage's other pages. Today it
  scrolls to the top of the CV, and on the portfolio it goes to the CV (Claude's proposal, shown in
  round 1; open question 1). The phone's logo is the list's button (section 6).

## 10. Print, the PDFs and the application pages

- Print hides the footer and the list (`cv/print.css`, `cv/portfolio-print.css`).
- The application pages and `application/build-pdfs.ps1` do not change: they do not load the new
  module, and the shared stylesheet's new rules apply only to elements the module adds.

## 11. Accessibility and keys

- Desktop: the footer is a `nav` labelled "History", after the sidebar's navigation in reading
  order. The K is a button named by its question; the way back is a link with the page's real URL
  as `href` (a modified click opens a new tab natively), named "Back to ..."; a plain click becomes
  the move of section 7. The drawing is `aria-hidden`. Focus inside opens the bar, with the site's
  teal focus ring.
- Phones: the logo is a button with `aria-expanded` and `aria-controls`; the list is a labelled
  region; focus moves into it on open and back to the logo on close (trail doc, 11).
- On the homepage: the current page keeps `aria-current="page"`; the history's order is section 7's.
- The project window stays above the footer and the list; Esc closes the list first.

## 12. Files (Claude's call on names)

- `home/trail.js`: pages with a URL; each page once, newest last (the model and its tests change);
  no pages ahead; the footer style (mount point, left anchor, quiet until hover, the K and the way
  back); the replay on load; the phone list under any given logo, with its own breakpoint and rows;
  nothing that assumes the homepage's status bar or item count when they are absent.
- `home/content.js`: the CV and Portfolio labels; "Back to".
- New `cv/history.js` (module), loaded by `cv/index.html` and `cv/portfolio.html`: lands the page,
  mounts the footer and the list, opens the loader, handles section links (section 7).
- CV styles for the footer and the list, and print rules (in `cv/style.css` or a new
  `cv/history.css`).
- `home/app.js`: lands pages with their URL; the homepage's phone list under section 7.
- Tests: `home/test/trail.test.mjs` changes with the model (once per page and the move to the end,
  the way back, an old stored trail, the `+n` window without pages ahead, a click's move, which
  arrivals replay); a check that the application pages do not load the module.

## 13. Left to the builder

- How entries store their URL; how an old stored trail is read; whether the browser entries keep
  their `history.state` tags (useful for telling a reload from a step, and Back from a new visit).
- How the history knows the page before this one in the browser's history (for a click that can be
  Back), and how a page tells a step on the site from a reload or a return from the back-forward
  cache (a suggestion: the page being left notes the step in `sessionStorage`; the next page reads
  and clears it).
- Whether the footer shares the bar's animation code by options or a small variant; one loop either
  way.
- When the loader and its data load on the CV (the K must answer at once; loading the data after
  the page is idle is fine).
- The list's exact offset under the CV's top bar; the chevron's exact drawing.

## 14. How to check

- `node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`: all pass, with the changed and new
  tests.
- In Chromium at 1440 x 900, 1093 x 614 and 360 x 740 (`node application/serve.mjs 8787`; clear
  `sessionStorage`, and `localStorage` key `kl-loader-seen` for a first visit):
  - Walk: Home, AI, a project, the CV pill, Portfolio, Resume, the footer's way back, Back, Forward.
    No page is ever listed twice; the current page is always the newest; each step replays once on
    the new page; a reload shows the same history, settled.
  - The CV's footer: only the K and `< AI` (or the last homepage page); the same on the portfolio;
    only the K for a tab that started on `/cv/`. At rest no shape; hover fades the bar in and parts
    it; leaving closes it (compare with `...-reference-footer.html#v=2`).
  - Back to the homepage from the CV: the homepage's bar replays the CV to AI step; CV and Portfolio
    show in it once each.
  - A tab that starts on `/cv/`: the link glyph; the first menu asks "What brings you here?". After
    the menu was opened there, the bare `/` does not open the loader on its own; without it, the
    first bare `/` does.
  - Menu from the CV and the portfolio: a pick lands on that branch as a new page; a skip on Home.
  - CV section links and portfolio filters add nothing; Back leaves the CV.
  - Phone width and 900 px (the CV's narrow layout): the logo opens and closes the list (the
    question and the way back); nothing shows while closed.
  - Print preview of both pages: no footer, no list. The application pages look and print as
    before.
  - Reduced motion (no replay, no fade), keyboard only, an accessibility snapshot of the footer and
    the list; no console errors.

## 15. Open questions for Kees (defaults applied)

1. The sidebar's top K goes to the homepage (default, as round 1 proposed). Alternative: it stays as
   it is (top of the CV; on the portfolio, the CV).
2. A skip from the menu on the CV goes to Home on the homepage (default). Alternative: it closes the
   menu and stays on the CV.
3. The application pages stay without the history (default). Alternative: they get it too.

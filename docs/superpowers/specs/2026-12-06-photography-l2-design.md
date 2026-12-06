# Photography: the L2 set in a tessellation

Date: 2026-12-06. Status: design for Kees's review.

## 1. Intent

The Photography branch of keesleemeijer.com (`#/photography`) should show the photographs of L2. Photography (https://l2fotografie.nl/), Kees's photography brand, and show them well cropped.

Two problems today:

- The branch shows an older set of 69 photos in 8 categories (`projects.json`). Kees: "the old one can be removed, L2 is the most active selection."
- Every tile crops from the centre, and the mosaic hands out tall, square and very wide (about 2.4:1) tiles whatever the photo's shape. A portrait in a wide tile keeps only a band through the middle: "portraits cut in the middle through the eyes".

Kees compared four layouts on a review page (Today, A Fitted mosaic, B Whole photos, C Tessellation) and picked **C**.

## 2. Goals, non-goals, anti-goals

Goals
- All 94 L2 photos on the Photography branch, in L2's five collections: Birds, Events, Products, Portraits, Lifestyle.
- Tiles keep each photo's own shape (3:2 or 2:3) as far as the screen allows. Where a crop is needed, it holds on the photo's focal point (eyes, a bird's head, the product).
- Repeatable: L2 changes every few weeks (new birds, product frames retired and added). Bringing the site up to date with L2 is one command plus focal points for any new photos.

Non-goals
- The other branches (AI, Websites, Tools, About) keep today's mosaic.
- No change to the loader, the history trail, the mist background, the lightbox, or motion beyond what is named here.
- L2's species facts and fact cards stay on L2.
- The CV's L2 portfolio text ("121 photographs in six collections"; L2 now has 94 in five) is a separate fix. See section 12.

Anti-goals (a failure even if it works)
- A face or a bird's head cut by a tile edge.
- Ragged screens: every screen but the last fills the stage exactly.
- A heavier page: tiles must not load bigger files than today without need.

## 3. Approaches considered

All four were built as a working review page with the real photos (desktop and phone, with focal points shown) at `.superpowers/photo/layouts.html` (git-ignored):

| | Look | Crop | Trade-off |
|---|---|---|---|
| Today | 8-tile screens (6x4 grid) | centre crop, any shape into any tile | the problem |
| A. Fitted mosaic | today's screens and look | portraits to tall or square tiles, landscapes to wide ones, focal point | wide tiles are about 2:1, so landscape-format portraits still lose forehead and chin |
| B. Whole photos | justified rows, continuous scroll | none | no screens, no large opener; the 3:1 and 1:2 photos make uneven rows |
| **C. Tessellation (picked)** | a grid of square modules (9x6 at 1440x900), tiles at 3:2 and 2:3, one large opener | very little, on the focal point | photos are slotted by shape, so their order within a collection shifts a little |

Kees picked C. It crops least while it keeps the snapping screens, the hover look and a large opening photo, and it echoes L2's own module grid.

## 4. The photo set

Source: the Bird-portfolio repo (`C:\Users\kees_\OneDrive\Documents\GitHub\Bird-portfolio`, GitHub `gewoonkees132/Bird-portfolio`), branch `origin/main`. Its `public/app.js` holds the collections in this order: `SPECIES` (Birds, files `public/files/P*.webp`), `EVENTS` (`files/events/E*`), `PRODUCTS` (`files/products/R*`), `PORTRAITS` (`files/portraits/T*`), `LIFESTYLE` (`files/lifestyle/L*`). Each item has `id`, `vernacular`, `latin`, `shape` and `image`.

Today: 94 photos (Birds 19, Events 23, Products 19, Portraits 17, Lifestyle 16). One WebP each, long side 2046 to 2160 px. Shapes: 43 at 3:2, 39 at 2:3, 9 at 16:9, and three outliers (Baya Weaver P2 1:2, Dunnock P4 3:1, Jerdon's Bushlark P8 3.8:1).

On the site, per photo:
- **title**: L2's `vernacular` ("European Robin", "Bouwen met Aarde", "Portraits I").
- **sub**: L2's `latin` ("Erithacus rubecula", "24-25 June 2026", "85 mm, 2021-2024"). L2 does not name portrait sitters on purpose, and this site follows it.
- **collection**: Birds, Events, Products, Portraits or Lifestyle.
- **order**: L2's collection order, then the `id` order within each collection.
- **focal point** `[x, y]` (0 to 1, from the top left): one per photo, set by eye on 2026-12-06. Listed in the appendix and in `.superpowers/photo/data.js`.

## 5. The import (repeatable)

One script in this repo brings the site in line with L2, for example `tools/import-l2.py` (Python with Pillow, as L2's own `tools/convert-raw.py`; this repo has no npm setup). Run it on demand. It does not run in a build step.

1. Read L2 **through git from Bird-portfolio's `origin/main`**, after a `git fetch` (repo path as an argument, default the OneDrive path above): `public/app.js` for the collections (`id`, `vernacular`, `latin`, `image`) and the photo files via `git show`. Do not read the working folder: that checkout sits on another branch (`spec/native-photo-app-prototype`, 16 birds, no other collections), and reading it would delete 78 photos in step 5.
2. Write each photo to `images/L2/<Collection>/<file>.webp` (the original), plus the width variants this site already uses: `-240w`, `-320w`, `-480w`, `-768w`, `-1024w`, `-1440w`, `-1920w`. Re-encode only when the source changed.
3. Write `projects.json` as a list in site order: `{ src, category, title, sub, w, h, focus }`. The `originalIndex` field goes.
4. Focal points live in their own file, `images/L2/focus.json` (`{ "P1-European_Robin.webp": [0.57, 0.38], ... }`), so a re-import keeps them. A photo with no entry gets `[0.5, 0.5]`, and the script prints its name so Kees (or Claude, from a contact sheet) can set one.
5. Remove files under `images/L2/` whose photo has left L2.
6. Print what changed: photos added, removed and re-encoded, and photos without a focal point. If fewer than half of the current photos would remain, stop without writing anything unless `--force` is given.

The old set goes: every photo folder under `images/` (Urban, Animals, Architecture, Industry, Plants, Products, 3DCP) and the other people's portraits in `images/Portraits/`. **Kees's own portrait stays** (`images/Portraits/Kees-Leemeijer*.webp`, used by Home, About and `og:image`).

## 6. The layout (C)

Applies to the Photography branch only: All and each collection.

### 6.1 Desktop: screens of square modules, 6 high

Each screen is the stage's height and snaps, as today (`.page`, `scroll-snap-align:start`). Inside it is a grid 6 modules high and **n** modules wide, gap `--gap`. The modules stay close to square because n follows the stage's shape: `n = round(6 x stage width / stage height)`. Examples with today's frame: 1440x900 gives n = 9 (what Kees saw on the review page), 1280x800 gives 9, 1024x768 gives 7, 1366x768 and 1920x1080 give 11, and a 3440x1440 ultrawide gives 15. n is recomputed when the stage resizes, and the screens are planned again.

When n would be below 6 (an upright tablet: 768x1024 gives about 3.5) or the stage is under 480 px high (a phone turned sideways), the stage uses the phone layout of 6.4 instead. The pills and caption keep their desktop places.

A screen is a row of **columns** whose widths add up to n:

| Column | Width | Holds |
|---|---|---|
| L | 3 | three landscapes, each 3x2 |
| P | 2 | two portraits, each 2x3 |
| H | 3 | one portrait 3x4 over one landscape 3x2 |
| BP | 4 | one large portrait, 4x6 |
| BL | 6 | one large landscape 6x4 over two landscapes 3x2 |
| T | 3 | one tall portrait 3x6 (about 1:2, cropped at the sides). Fallback only, see 6.2 |

Any width from 2 up can be made from these columns. For n = 9 the review page used these screens: L L L (9 landscapes, 0 portraits), P L P P (3, 6), H P P P (1, 7), H L L (7, 1), H L H (5, 2), H H H (3, 3), and the openers BL L (6, 0) and BP L P (3, 3). For other n the planner builds screens from the same columns in the same way. Screens after the first alternate direction (mirrored) for rhythm.

A photo counts as a portrait when width / height < 0.95. 16:9 photos and the panoramas go in landscape slots and crop to the slot.

### 6.2 Planning the screens

A pure function, `photos -> screens of placed tiles`, kept apart from the DOM so it can be tested:

1. The **first screen opens large**: a BL screen when the first photo is a landscape, a BP screen when it is a portrait. The first photo takes the large tile.
2. The remaining screens are chosen by a small search over (landscapes left, portraits left), as the review page does. The rules, strongest first; when they conflict, the lower one gives way:
   1. Only the last screen can have empty modules.
   2. Portraits go only in portrait slots (P, H top, BP, T) and landscapes only in landscape slots.
   3. The first screen opens large. If that would break rule 1 or 2, the first screen is a regular one.
   4. As few T columns as possible. T exists for a set with too few landscapes: every screen made of L, P and H needs at least one landscape.
   5. As few screens as possible.

   With today's 94 photos and n = 9, only the last screen ever ends short, for All, for each collection, and with each loader pick as lead, and no T is needed (the builder check ran the review page's planner on all of these).
3. Order: landscapes and portraits each keep their own order. Each next screen is the remaining choice whose portrait share best matches the next nine photos. So the sequence follows L2's order closely without being exact.
4. All is one continuous flow (Birds, then Events, and so on), not a fresh screen per collection.
5. The last screen may end short. Its tiles keep the module size; they do not stretch.

A **lead** (a loader pick or a skip cover; see `withLead` in `home/views.js`) moves to the front as today, so it takes the large opening tile.

### 6.3 Crop

Each tile's `object-position` is set so that the focal point sits at the tile's centre, clamped so the photo still covers the tile. With the photo's ratio `r = w/h`, the tile's ratio `t` and focal point `f`:

- if `r > t` (cropped left and right): `x% = clamp((f.x * r/t - 0.5) / (r/t - 1), 0, 1)`
- if `r < t` (cropped top and bottom): the same with `y`, `1/r` and `1/t`
- otherwise 50%.

It is recomputed when the stage resizes, because the tile ratios follow the screen. The hover drift (`scale(1.06)`, transform origin centre) stays.

### 6.4 Phone (max-width 760px, and the narrow or short stages of 6.1)

No modules: a single column at the stage's width. A landscape spans the full width at 3:2. Portraits go in pairs side by side at 2:3, each pairing with the next portrait in the list (landscapes in between move after the pair). A portrait with no partner stays half width. No snapping, as today on phones.

### 6.5 Unchanged

Gray until hover with the lift and drift, the caption (title, then sub), the history trail, the theme pills (now All, Birds, Events, Products, Portraits, Lifestyle; routes `#/photography/<collection slug>`), arrow keys between tiles (`nearest()` works on the tiles' boxes), the lightbox (the full photo at 1920w, with title and sub), and the tile entrance and leave motion.

### 6.6 Image sizes

Tiles in C range from about 260 px (a portrait at 1280 wide) to about 800 px (the large opener at 1440), so tiles use `srcset` over the width variants with `sizes` from the tile's width. The browser then never loads more than the tile needs at the screen's pixel density. Tiles after the first screen load lazily, as today.

## 7. Other places that use the old photos

- `home/content.js`: the `photography` branch `sub` becomes `Birds, events, products, portraits, lifestyle`. The loader's three photography pictures (`LOADER[0].photos`) become L2 photos with their focal points. Claude's picks: European Robin (P1), Portraits I (T1), Lifestyle II (L7, the skater). Kees may swap them.
- `index.html`: the static Home's Photography tile shows the first loader photo (now P1 European Robin) at its focal point. `home/test/static-home.test.mjs` checks it.
- `loader/demo.html` (the loader's demo page) names old photos. Point it at the same L2 photos.
- Tests that name old paths (`home/test/routes.test.mjs` uses made-up `images/Urban/...` paths for the helpers; those may stay as plain strings). `home/test/repo.test.mjs` checks that every path in `content.js` exists in git, so it covers the new picks.
- The house voice guide (`C:\Users\kees_\acquisition\voice.md`) applies to any new site text. `content.js` text must stay keyboard characters (a test checks). L2's subs contain an en dash and a middle dot: they live in `projects.json`, not `content.js`, so that test does not cover them. Keep them as L2 writes them.

## 8. Tests

With the existing `node --test home/test` setup:

- Planner, for n = 7, 9, 11 and 15, on today's set, on each collection, and on made-up sets (all landscapes, all portraits, one photo, 5 portraits more than Portraits has today): every photo placed exactly once; each screen's tiles exactly fill the n x 6 grid except the last; no two tiles overlap; portraits only in portrait slots and landscapes only in landscape slots; the first screen opens large whenever rules 1 and 2 allow it.
- Shape switch: n from the stage size, and the phone layout below n = 6 or under 480 px of stage height.
- Crop: the focal point lands at the tile centre when the crop allows, and the result stays within 0 to 100%.
- Phone plan: landscapes full width, portraits paired, all placed once.
- Data: every `projects.json` entry has the original and every width variant in git, a focus within 0 to 1, a known collection, and `w`, `h`. Every photo in `images/L2/` is in `projects.json`, and every name in `focus.json` is a photo.
- Existing tests keep passing (routes, views, static home, trail, repo).

Check by eye in headless Edge at 1440x900, 1920x1080, 1280x800, 1024x768, 768x1024, 3440x1440 and a phone (upright and sideways): All and each collection, focal points on (the review page's dot overlay is a good model for a debug flag).

## 9. Constraints

- Plain HTML, CSS and ES modules, no build step. Hosted as static files (Cloudflare, `_headers`).
- Motion follows Kees's preferences: slow, calm, no bounce. Nothing new moves.
- Work on a branch from `origin/main` (the main checkout's `main` is behind), in its own worktree.
- Other sessions run headless Edge: use a unique port and profile, and never kill all `msedge.exe`.

## 10. Calls Claude made (for Kees to check)

- The import reads L2 from git (`origin/main`), not from the working folder, and stops before it would remove more than half the photos.
- The grid's width in modules follows the screen's shape, so tiles keep their shape on wide and narrow screens as well. Upright tablets and phones turned sideways get the phone layout.
- When a future L2 set cannot fit every rule, the large opener goes first, then a tall portrait tile (T) is used. Gaps before the last screen and photos in the wrong shape of slot never happen.
- Captions: L2's name, then L2's second line (Latin name, date or lens).
- The loader's three photography pictures: European Robin, Portraits I (T1) and Lifestyle II (L7).
- All runs as one flow through the five collections.

## 11. Left to the builder

- Module, file and function names; how the planner's search is written (the review page's `plan()` and `tess()` in `.superpowers/photo/layouts.html` work and may be ported).
- CSS grid placement with explicit grid lines or absolute positions. Grid is preferred, since the stage then resizes without a new layout.
- WebP quality for the variants (match the existing files).

## 12. Follow-ups (not in this work)

- The CV's L2 portfolio entry (`cv/project-data.js`, `l2-photography`) says 121 photographs in six collections. L2 now has 94 in five.

## Appendix: focal points (x, y)

Birds: P1 0.57,0.38; P2 0.62,0.42; P4 0.50,0.45; P5 0.53,0.42; P6 0.60,0.52; P7 0.60,0.42; P8 0.60,0.45; P9 0.48,0.38; P10 0.60,0.35; P11 0.56,0.38; P12 0.45,0.35; P13 0.55,0.42; P14 0.68,0.42; P15 0.50,0.48; P16 0.60,0.38; P17 0.43,0.48; P18 0.50,0.38; P19 0.55,0.38; P20 0.52,0.52

Events: E1 0.60,0.45; E2 0.38,0.40; E3 0.38,0.42; E4 0.55,0.38; E5 0.50,0.40; E6 0.40,0.30; E7 0.50,0.42; E8 0.60,0.45; E9 0.50,0.45; E10 0.55,0.35; E11 0.53,0.40; E12 0.48,0.38; E13 0.55,0.50; E14 0.50,0.40; E15 0.55,0.38; E16 0.55,0.40; E17 0.47,0.45; E18 0.58,0.38; E19 0.50,0.40; E20 0.50,0.42; E21 0.45,0.42; E22 0.50,0.35; E23 0.50,0.45

Products: R4 0.50,0.50; R5 0.55,0.45; R6 0.50,0.50; R7 0.45,0.50; R8 0.47,0.52; R9 0.40,0.55; R10 0.50,0.50; R11 0.50,0.52; R14 0.50,0.50; R15 0.50,0.50; R16 0.48,0.50; R17 0.55,0.45; R18 0.60,0.55; R19 0.50,0.50; R20 0.50,0.50; R21 0.55,0.50; R22 0.47,0.50; R23 0.50,0.50; R24 0.50,0.45

Portraits: T1 0.55,0.46; T2 0.50,0.40; T3 0.48,0.48; T4 0.50,0.46; T5 0.50,0.40; T6 0.52,0.35; T7 0.50,0.38; T8 0.50,0.47; T9 0.58,0.32; T10 0.50,0.48; T11 0.50,0.42; T12 0.50,0.36; T13 0.42,0.36; T14 0.42,0.50; T15 0.65,0.50; T16 0.50,0.50; T17 0.52,0.40

Lifestyle: L1 0.62,0.50; L2 0.45,0.58; L3 0.50,0.52; L4 0.50,0.45; L5 0.45,0.55; L6 0.58,0.40; L7 0.48,0.38; L8 0.25,0.40; L9 0.55,0.40; L10 0.50,0.55; L11 0.25,0.45; L12 0.55,0.38; L13 0.50,0.55; L14 0.40,0.55; L15 0.50,0.40; L16 0.50,0.35

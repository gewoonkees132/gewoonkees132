# Plan: Photography gets L2 in a tessellation

Design: `docs/superpowers/specs/2026-12-06-photography-l2-design.md` (decided; layout C).
Branch `t3/photography-l2` from `origin/main` (de43fcb, with the Explore rail).

1. **Import** `tools/import-l2.py`: L2 `origin/main` via git -> `images/L2/<Collection>/` (original bytes + seven width
   variants, WebP q98 like the old ones, never wider than the original), `projects.json`, `images/L2/focus.json`
   (seeded from the review page's data.js). Skips unchanged photos, removes photos that left L2, `--force` guard.
2. **Remove the old set** and point content.js, index.html (static Home) and loader/demo.html at P1, T1, L7.
3. **Planner** `home/tess.js` (pure): grid width n, phone switch, column types L P H BP BL T, a DP over
   (landscapes left, portraits left) with costs in rule order (wrong-shape slots, opener, T, screens), screens picked
   by portrait share, mirrored alternately, crop math, phone plan. Tests in `home/test/tess.test.mjs`.
4. **Render**: photography views carry `layout: 'tess'` and per-tile `photo { w, h, focus, srcset }`; render.js lays
   them out on explicit grid lines from the stage's rest size (so the rail opening does not re-plan), `srcset` +
   `sizes`, focal crop; app.js re-plans on resize (re-crops only when n and the mode stay). Lightbox follows the
   visual order. Other branches keep the mosaic.
5. **Tests**: planner, crop, phone, data; existing suite green. Then headless Edge screenshots at the listed sizes.

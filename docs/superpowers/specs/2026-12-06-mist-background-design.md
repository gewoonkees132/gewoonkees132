# Mist background: design

Date: 2026-12-06. Status: draft for Kees's approval.
Reference: `2026-12-06-mist-background-reference.html` (beside this doc). It opens on Kees's
settings; its numbers are the spec wherever this doc does not restate them. The shaders to port
are its `#src-common` and `#src-b` blocks.

## 1. Intent

A background for keesleemeijer.com that is "really performant" but slightly alive: "mist in the
wind". It is greyscale, "similar to the old background but no colour" (the old site had a
white-to-gray body gradient at 120 degrees with soft blobs drifting over it), with no dots. Kees
tailored it himself in the review page.

## 2. Goals, non-goals, anti-goals

Goals
- Soft grey mist drifts left to right over the old site's gradient, in three layers (the nearer
  layers move faster), and wisps form, stretch and fade as they travel.
- The pointer clears a soft hole in the mist, which swirls around it, easing in and out slowly.
- It costs almost nothing: drawn small and smoothed up, about 15 frames a second, one draw call.

Non-goals
- The CV, the application pages and the loader keep their backgrounds (see 5.1).
- Dark mode, the teal palette, options A and C, the review panel and its sliders: review only.

Anti-goals
- Anything that competes with the photographs, or motion that grabs attention (Kees's motion
  rule: slow, calm, no bounce).
- A frame-rate drop, a heavy download, a dependency or a build step.
- A blank or broken background: without WebGL the page shows the still gradient.

## 3. Kees's settings (from the review, 2026-12-06)

| Setting | Value |
|---|---|
| Option | B. Flow, version "Mist, layered" |
| Wind speed, stretch along the wind, third layer, gusts | 0.040, 3.2, on, 0 |
| Speed | 0.5x (time runs at half speed) |
| Fading | 1.00 |
| Intensity | 1.50 |
| Mouse | 2.00 |
| Palette | grey, light: gradient `#fbfbfb` to `#d3d3d3` at 120deg; mist `#ffffff` at 0.95; clear air `#8c8c8c` at 0.22; vignette `#000000` at 0.03 (Intensity multiplies the three alphas, each clamped to 1) |
| Resolution | 0.33 of the CSS pixel size, device pixel ratio ignored |
| Frame cap | 15 frames a second |
| Grain | the reference's still SVG grain, `mix-blend-mode: overlay`, opacity 0.9 |

Kees's saved state also had "Reduced" motion on. Claude read that as a check of the reduced
version, not as the setting to ship: the mist moves, and only `prefers-reduced-motion` stills it.

## 4. Approaches

1. **CSS only (A. Drift).** Zero JavaScript, but the GPU blends full-screen layers at the full
   frame rate with no cap, and it cannot follow the pointer or look like mist.
2. **A low-resolution WebGL shader (B. Flow), picked.** About 0.14 million pixels a frame at 15
   frames a second, one draw call, about 2.5 kB gzipped.
3. **A full-resolution line shader (C. Contour).** Distinctive, but ten times B's pixel work, and
   lines are not mist.

Kees picked B, version "Mist, layered", and tuned it.

## 5. Behavior

### 5.1 Where it shows (Claude's call, for Kees to check)

On the homepage (`index.html`), behind everything: it shows in the margins, the right-hand column
and the gaps between tiles. The loader keeps its flat background: the bird's gaps are painted in
the loader's background color (`--kl-bg`), so mist moving behind the bird would show those cuts
as flat strokes. While the loader covers the page, the mist does not draw; it fades in as the
loader moves away. The CV is not part of this change.

### 5.2 Motion

- The reference's `#src-b` shader with the settings above; the canvas fades in over 1.8 s on its
  first frame.
- Pointer: eases toward the mouse (rate 2.0 per second), its effect grows at 2.4 and fades at 0.9
  per second, and it fades out when the mouse leaves the window. Mouse and pen only: a finger
  scrolling a phone does not drag the mist.
- Frame cap: 15 frames a second at rest; 30 while the pointer's effect is still easing, so the
  hole does not step (Claude's call). Nothing draws while the tab is hidden, or while the loader
  or the lightbox covers the page.

### 5.3 Fallbacks

- `prefers-reduced-motion: reduce`: one still frame of mist, no pointer effect, no fade-in; a
  change of the setting is followed while the page is open.
- No WebGL, a shader that fails to compile, or a lost context: the still gradient (the `html`
  background) stays; nothing throws into the homepage. A restored context starts the mist again.
- The mist can never stop the homepage from starting (`home/app.js` starts it in a `try`).

## 6. Left to the builder

Names inside the module, how the loop is split, and the exact markup order, within the plan.

## 7. How to check

Chromium at 1440 x 900 and 390 x 844: the mist behind the homepage matches the reference opened
on the same settings; the console is clean; frames about 15 a second at rest; main-thread time
per frame under 0.2 ms; first visit (clear `kl-loader-seen`): no frames while the loader covers
the page; reduced motion and WebGL off both show a still background.

# Loader round 10: cooler palette, clearer type, a quote per choice

Date: 2026-12-06. Status: approved by Kees in the live mockup ("the settings now are perfect").
Changes the loader of `2026-12-05-homepage-loader-design.md` and the homepage's colors; where
the two disagree, this doc wins.

## Intent

Kees asked for four things on the live loader: a slightly smaller bird with more weight on the
labels under the blocks; a background less warm and closer to the CV
(keesleemeijer.com/cv); the skip link and key hints replaced by one quote per choice that
appears "in a fashionable and timely manner, simple and elegant"; and the site as a whole with
"a clear design language". On the type: "the quote needs to be more subtle, categories more
dominant. Together should feel elegant."

## What was decided (Kees's settings in the round 10 mockup)

- **Palette, whole site (loader and homepage):** the CV's cool grays. Background `#f7f8f9`,
  ink `#1a1f24`, muted `#6b7480`, labels `#586069`, lines `#e1e4e8`, cards `#ffffff`, empty
  blocks `#e9ecef`, teal `#0E8192` unchanged. The narrow blocks' duotone runs `#4a525a` to
  `#eceff2`; shadows use `rgba(20,30,40,...)`. Kees compared warm, CV gray and white and
  picked CV gray. Both screens share one background, so the pick still never leaves the page.
- **Bird:** 0.85x on the row (was 1.3x), 0.78x on phones (was 1.2x, same ratio).
- **Type steps down in three levels:** the question 28 px (phone 24); the open category 22 px
  in ink, the other categories 17 px in `#586069` (phone 16 and 14); the caption 13.5 px; the
  quote 15 px (phone 13), Nunito regular, muted gray, centered under the row with a short teal
  rule above it. Kees also tried Nunito light italic, Instrument Serif and Fraunces for the
  quote and kept Nunito (no extra font download).
- **The quote waits for the bird:** 0.35 s after the bird lands on the open block, the teal
  rule draws in and the words come into focus one by one (45 ms apart, from a 5 px blur and a
  5 px rise). When another block opens the quote fades out in 0.25 s; the next one waits for
  the next landing. Kees also tried "rise" and "line by line" and picked word by word.
- **Quotes** (Kees picked from drafts; the AI one is his):
  - Photography: "Most of what is worth seeing goes unnoticed. A picture gives it the time to
    be seen."
  - How I work with AI: "You can outsource your thinking, but never your understanding. When
    answers are everywhere, asking the right question becomes everything."
  - Websites I built: "Seeing is the shortest way to understanding. Build the right view, and
    the data starts to explain itself."
  - About me: "Every project starts with a question I could not let go of."
- **Skip and keys:** the key hint is gone. "Skip, show me everything" stays in the page for
  keyboard and screen-reader users and shows only when Tab reaches it; Esc still skips. Every
  pick lands on the homepage, whose path leads to Home, so a pointer or touch visitor is never
  stuck.

## Approaches considered

1. **Change the live loader and homepage in place (picked).** CSS variables and a few
   constants in `loader/` and `home/`; the quote is one more field on each choice. Smallest
   change, keeps the module and its contract.
2. **A theme layer on top (a separate stylesheet overriding the warm look).** Rejected: two
   palettes to keep in step for no gain, since the warm look is retired.
3. **Quotes as CSS animations with timers.** Rejected: the loader drives every motion from one
   clock (design doc 6.1) so frames can be checked with the fake clock; the quote follows that
   rule and is drawn from the loader's clock.

## Builder's calls (Claude)

- Quotes live in `home/content.js` (`LOADER[].quote`, the one text source) and reach the loader
  as `choices[].quote`. A test keeps them to keyboard characters (voice.md).
- Screen readers get the quote through the open choice's description (caption plus quote); the
  visible quote is `aria-hidden`, so landings are not announced over and over.
- Reduced motion: the quote fades in over 0.3 s, no blur or rise.
- Phones: the label row grows from 19 to 21 px for the larger labels.
- The space under the row is reserved (92 px, phone 80 px) so the row never moves when a quote
  comes or goes.

## Left open

- The homepage's bottom bar still shows key hints ("Arrows move, Enter open, Esc back"). With
  the hints gone from the loader it is the odd one out; Kees has not decided.

## How to check

`node --test "home/test/*.test.mjs" "loader/test/*.test.mjs"`; then `node application/serve.mjs
8787`, clear `localStorage` key `kl-loader-seen`, and open `/` at 1440 x 900, 390 x 844 and
360 x 740, with and without reduced motion. Tab once from a choice to see the skip link.

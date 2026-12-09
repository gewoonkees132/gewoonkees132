// The About page (docs/superpowers/specs/2026-12-09-about-page-experience-design.md): Kees's essay in a box inside
// one drawing that follows the reading. Here: the markup (pure strings, every data value escaped), and the page: the
// essay, the chapter in focus and its rule, the steps, Contact me, the keys, the layout switch and the loader's
// landing. The drawing and the bird are home/about-drawing.js. Nothing here runs at import: render.js loads it in
// node tests too.

import { UI } from './content.js';
import { mailtoHref } from './about-plan.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const pct = (x) => `${+(x * 100).toFixed(2)}%`;

// ---------- markup ----------
// The portrait beside the name is tile 0, the box a loader pick lands in (its img's object-fit: cover and
// object-position, by the loader's contract).
function faceHTML(t) {
  const set = t.photo && t.photo.srcset ? ` srcset="${esc(t.photo.srcset.map(([u, w]) => `${u} ${w}w`).join(', '))}"` : '';
  const pos = t.img.focus ? ` style="object-position:${pct(t.img.focus[0])} ${pct(t.img.focus[1])}"` : '';
  return `<div class="ab-face"><img src="${esc(t.img.src)}"${set} sizes="(max-width: 760px) 96px, 172px" alt="${esc(t.alt)}"`
    + ` decoding="async" draggable="false"${pos} onerror="this.hidden=true"></div>`;
}

const chapterHTML = (c, k) => `<section class="ab-ch${c.big ? ' big' : ''}${k === 1 ? ' on' : ''}" data-k="${k}">`
  + `<span class="kicker">${esc(c.label)}</span><p>${esc(c.text)}</p></section>`;

function askHTML(a, k, href) {
  return `<section class="ab-ch ab-ask" data-k="${k}" aria-labelledby="ab-q"><span class="kicker">${esc(a.label)}</span>`
    + `<p class="lead">${esc(a.lead)}</p><h2 id="ab-q">${esc(a.question)}</h2>`
    + `<a class="btn" href="${esc(href)}">${esc(a.button)}</a></section>`;
}

const stepHTML = (label, k) => `<button type="button" title="${esc(label)}" aria-label="${esc(label)}"${k === 1 ? ' aria-current="step"' : ''}><i></i></button>`;
const NEXT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';

// still: no entrance (the first render); held: the loader is moving in (5.10), revealAbout() ends it.
export function aboutHTML(view, { still = false, held = false, mail = '' } = {}) {
  const e = view.essay, n = e.chapters.length + 1;
  const labels = [...e.chapters.map((c) => c.label), e.ask.label];
  return `<div class="ab${still ? ' static' : ''}${held ? ' held landing' : ''}">`
    + '<div class="ab-fig" aria-hidden="true"><div class="ab-draw"><canvas></canvas><svg></svg></div></div>'
    + '<section class="ab-box"><div class="ab-card"></div>'
    + '<article class="ab-essay" tabindex="0" aria-labelledby="ab-name">'
    + `<header class="ab-head">${faceHTML(view.tiles[0])}`
    + `<div class="ab-who"><span class="kicker">${esc(e.kicker)}</span><h1 id="ab-name">${esc(e.heading)}</h1></div></header>`
    + e.chapters.map((c, i) => chapterHTML(c, i + 1)).join('')
    + askHTML(e.ask, n, mailtoHref(mail, e.mail))
    + '<i class="ab-rule" aria-hidden="true"></i></article>'
    + `<nav class="ab-nav" aria-label="${esc(UI.about.chapters)}"><div class="ab-steps">`
    + labels.map((l, i) => stepHTML(l, i + 1)).join('')
    + `<button type="button" class="ab-next" aria-label="${esc(UI.about.next)}">${NEXT_SVG}</button>`
    + '</div></nav></section></div>';
}

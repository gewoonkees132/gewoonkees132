// The About page (docs/superpowers/specs/2026-12-09-about-page-experience-design.md): Kees's essay in a box inside
// one drawing that follows the reading. Here: the markup (pure strings, every data value escaped), and the page: the
// essay, the chapter in focus and its rule, the steps, Contact me, the keys, the layout switch and the loader's
// landing. The drawing and the bird are home/about-drawing.js. Nothing here runs at import: render.js loads it in
// node tests too.

import { UI } from './content.js';
import { mailtoHref, aboutStacked, boxWidth, currentChapter, dotTop, essayKey, wheelPx } from './about-plan.js';
import { Drawing } from './about-drawing.js';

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

// still: no entrance (the first render); held: the loader is moving in (5.10), revealAbout() ends it. A held page
// never has an entrance either: the portrait frame must be still when the loader's copy lands on it.
export function aboutHTML(view, { still = false, held = false, mail = '' } = {}) {
  const e = view.essay, n = e.chapters.length + 1;
  const labels = [...e.chapters.map((c) => c.label), e.ask.label];
  return `<div class="ab${still || held ? ' static' : ''}${held ? ' held landing' : ''}">`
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

// ---------- the page ----------
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => matchMedia('(max-width: 760px)').matches;
const sim = () => document.documentElement.classList.contains('sim');   // the fake clock: no motion of its own
const still = () => reduced() || sim();
const LANDED = 500;   // after a loader pick: the 0.45 s fade-in has ended, the chapters' own 0.9 s fade is back
const FIRST = 300;    // the first scene's morph starts this long after the fonts are ready (5.6)

// What the page lends the essay: the site's mail link as served (home/render.js).
const hooks = { mail: () => '' };
export function setAboutHooks(h) { Object.assign(hooks, h); }

let cur = null;   // the About page on the stage
const live = () => (cur && cur.root.isConnected ? cur : null);

class About {
  constructor(view, stage) {
    this.view = view; this.stage = stage;
    const root = this.root = stage.querySelector('.ab');
    const q = (s) => root.querySelector(s);
    this.fig = q('.ab-fig'); this.essay = q('.ab-essay'); this.rule = q('.ab-rule'); this.face = q('.ab-face');
    this.chapters = [...root.querySelectorAll('.ab-ch')];
    this.steps = [...root.querySelectorAll('.ab-steps button:not(.ab-next)')];
    this.next = q('.ab-next'); this.cta = q('.ab-ask .btn');
    this.k = 1; this.held = root.classList.contains('held');
    this.offs = []; this.timers = [];
    root.__about = this;   // for the browser checks only
    stage.classList.add('ab-on');
    stage.scrollTop = 0;
    this.layout();
    this.drawing = new Drawing({
      fig: this.fig, reduced: reduced(), stacked: this.stacked, questionY: () => this.questionY(),
      onWheel: (e) => { const px = wheelPx(e, this.essay.clientHeight); if (px == null) return false; this.essay.scrollBy({ top: px }); return true; },
    });
    this.wire();
    this.placeRule(true);
    this.keepPlace();
    if (!this.held) {
      this.drawing.start(this.k, FIRST);
      this.essay.focus({ preventScroll: true });   // the keys scroll the essay from the start (5.7)
    }
  }

  // ---------- layout (5.1, 5.8) ----------
  // From the stage at rest, as Photography measures it: the Explore rail narrows the stage, never the essay box,
  // and never switches the layout. True when the layout changed.
  layout() {
    const cs = getComputedStyle(document.documentElement), px = (n) => parseFloat(cs.getPropertyValue(n)) || 0;
    const W = document.documentElement.clientWidth - px('--left') - px('--right'), H = this.stage.clientHeight;
    const stacked = aboutStacked({ W, H, narrow: narrow() });
    this.root.classList.toggle('stack', stacked);
    this.root.style.setProperty('--abBox', `${boxWidth(W)}px`);
    const changed = this.stacked !== undefined && this.stacked !== stacked;
    this.stacked = stacked;
    return changed;
  }
  resized() {
    if (this.layout()) this.drawing.layout(this.stacked);
    this.restorePlace();
    this.placeRule(true);
    this.onScroll();
  }
  // Where you are, kept when the essay re-wraps (a resize, the layout switch, the rail in the stacked layout): the
  // current chapter's top as a share of the essay's height. If that no longer keeps it current, its dot's place does.
  keepPlace() {
    const c = this.chapters[this.k - 1];
    this.place = (c.offsetTop - this.essay.scrollTop) / (this.essay.clientHeight || 1);
  }
  restorePlace() {
    const e = this.essay, c = this.chapters[this.k - 1];
    if (this.place == null || !e.clientHeight) return;
    e.scrollTop = c.offsetTop - this.place * e.clientHeight;
    if (this.current() !== this.k) e.scrollTop = dotTop(c.offsetTop, e.clientHeight);
  }
  // The question's middle in the drawing's px, for the ending's point (5.4); none in the stacked layout.
  questionY() {
    if (this.stacked) return null;
    const q = this.root.querySelector('#ab-q').getBoundingClientRect(), c = this.drawing.canvas.getBoundingClientRect();
    return q.top + q.height / 2 - c.top;
  }

  // ---------- input ----------
  wire() {
    const on = (el, type, fn, opts) => { el.addEventListener(type, fn, opts); this.offs.push(() => el.removeEventListener(type, fn, opts)); };
    on(this.essay, 'scroll', () => this.onScroll(), { passive: true });
    this.steps.forEach((b, i) => on(b, 'click', () => this.goTo(i)));
    on(this.next, 'click', () => this.goTo(Math.min(this.chapters.length - 1, this.k)));
    on(this.cta, 'click', () => { this.cta.href = mailtoHref(hooks.mail(), this.view.essay.mail); });   // Cloudflare decodes the address after load
    for (const [type, hot] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) on(this.cta, type, () => this.drawing.hot(hot));
    on(window, 'resize', () => this.resized());
    this.ro = new ResizeObserver(() => { this.restorePlace(); this.placeRule(); });
    this.ro.observe(this.essay);
    if (document.fonts) document.fonts.ready.then(() => { if (live() === this) { this.placeRule(true); this.onScroll(); } });   // the text's heights in Nunito
  }
  later(ms, fn) { this.timers.push(setTimeout(fn, ms)); }

  // ---------- the chapter you are reading (5.3) ----------
  current() {
    const e = this.essay, er = e.getBoundingClientRect();
    const atEnd = e.scrollTop > 0 && e.scrollTop + e.clientHeight >= e.scrollHeight - 4;
    return currentChapter(this.chapters.map((c) => c.getBoundingClientRect().top - er.top), e.clientHeight, atEnd);
  }
  onScroll() {
    const k = this.current();
    if (k !== this.k) this.setChapter(k);
    this.keepPlace();
    this.drawing.scrolled();
  }
  // Its text comes into focus, the rule glides to it, the step under the essay follows; the drawing 450 ms later.
  setChapter(k) {
    this.k = k;
    this.chapters.forEach((c, i) => c.classList.toggle('on', i + 1 === k));
    this.steps.forEach((b, i) => { if (i + 1 === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    this.placeRule();
    this.drawing.scene(k);
  }
  // The teal rule beside the current chapter, from the top of its kicker to the bottom of its last line.
  placeRule(instant = false) {
    const c = this.chapters[this.k - 1], pad = parseFloat(getComputedStyle(c).paddingBottom) || 0;
    if (instant) this.rule.style.transition = 'none';
    this.rule.style.top = `${c.offsetTop}px`;
    this.rule.style.height = `${Math.max(0, c.offsetHeight - pad)}px`;
    if (instant) { void this.rule.offsetWidth; this.rule.style.transition = ''; }
  }
  // A dot: its chapter to 12% from the essay's top (5.2).
  goTo(i) {
    const c = this.chapters[i];
    if (c) this.essay.scrollTo({ top: dotTop(c.offsetTop, this.essay.clientHeight), behavior: still() ? 'auto' : 'smooth' });
  }

  // ---------- keys (5.7) ----------
  key(e) {
    const t = e.target, inside = (el) => t instanceof Node && el.contains(t);
    const where = inside(this.essay) ? 'essay' : inside(this.root) ? 'control' : t === document.body || t === document.documentElement ? 'outside' : 'chrome';
    const act = essayKey(e.key, where, this.essay.clientHeight);
    if (!act) return false;
    if (act.native) return true;
    e.preventDefault();
    if (act.none) return true;
    const e0 = this.essay, top = act.to === 'top' ? 0 : act.to === 'bottom' ? e0.scrollHeight : e0.scrollTop + act.by;
    e0.scrollTo({ top, behavior: still() ? 'auto' : 'smooth' });
    if (where === 'outside') e0.focus({ preventScroll: true });
    return true;
  }

  // ---------- the loader's landing (5.10) ----------
  // The page fades in under the loader's copy (0.45 s); the portrait frame is the loader's to show.
  reveal() {
    if (!this.held) return;
    this.held = false;
    this.root.classList.remove('held');
    this.later(LANDED, () => this.root.classList.remove('landing'));
    this.drawing.start(this.k, FIRST);   // the lines can take chapter 1's shape while the loader's bird is still out
  }

  destroy() {
    this.offs.forEach((off) => off()); this.offs = [];
    this.timers.forEach(clearTimeout); this.timers = [];
    if (this.ro) this.ro.disconnect();
    this.drawing.destroy();
    this.stage.classList.remove('ab-on');
    delete this.root.__about;
  }
}

// ---------- for home/render.js and home/app.js ----------
// After stageHTML has written the page: its behaviour. Returns the box the loader lands in: the portrait frame.
export function mountAbout(view, stage) {
  unmountAbout();
  cur = new About(view, stage);
  return { tiles: [cur.face] };
}
export function unmountAbout() {
  if (cur) cur.destroy();
  cur = null;
}
// The loader's revealTiles() (0.45 s).
export function revealAbout() {
  const x = live();
  if (x) x.reveal();
}
// A key, from home/app.js: true when it is the essay's (app.js then leaves it alone).
export function aboutKey(e) {
  const x = live();
  return x ? x.key(e) : false;
}
// After a navigation, and for the loader's hand-off: focus goes to the essay.
export function aboutFocus() {
  const x = live();
  if (x) x.essay.focus({ preventScroll: true });
}
export function aboutFocusTarget() {
  const x = live();
  return x ? x.essay : null;
}
// After a loader pick: the page's bird waits until the loader's bird has flown off (one bird at a time, 5.10).
export function aboutBirdAfter(promise) {
  const x = live();
  if (x) x.drawing.wait(promise);
}

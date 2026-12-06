// A View (home/views.js) into the frame of index.html. The markup builders are pure strings with
// every data value escaped, so a test can check that the static Home in index.html equals them.

import { UI } from './content.js';
import { screens } from './layout.js';

const $ = (id) => document.getElementById(id);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const pct = (x) => `${+(x * 100).toFixed(2)}%`;
// Entrance stagger; a still render (the static Home, the first render) has no entrance.
const delay = (ms, still) => (still || !ms ? '' : ` style="animation-delay:${ms}ms"`);

// A picture that fails hides itself, so the tile's flat fill shows.
function imgHTML({ src, focus }, alt, lazy, cls) {
  return `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''}`
    + ` decoding="async" draggable="false"`
    + (focus ? ` style="object-position:${pct(focus[0])} ${pct(focus[1])}"` : '')
    + ' onerror="this.hidden=true">';
}

function textHTML(t, lazy) {
  const h = t.heading === 'h1' ? 'h1' : 'h2';
  const ctas = [
    ...t.pills.map((p) => `<a class="pill" href="${esc(p.hash)}">${esc(p.label)}</a>`),
    ...t.links.map((l, i) => `<a class="pill${i ? '' : ' on'}" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}</a>`),
  ];
  return (t.portrait ? imgHTML({ src: t.portrait }, '', lazy, 'me') : '')
    + `<div class="kicker">${esc(t.kicker)}</div><${h}>${esc(t.title)}</${h}>`
    + t.body.map((p) => `<p>${esc(p)}</p>`).join('')
    + (t.metric ? `<div class="metric"><b>${esc(t.metric.primary)}</b><span>${esc(t.metric.secondary)}</span></div>` : '')
    + (ctas.length ? `<div class="ctas">${ctas.join('')}</div>` : '');
}

function tileHTML(tile, cls, { lead, lazy, still, held, i }) {
  const extra = (lead ? ' lead' : '') + (still || (held && lead) ? ' static' : '');
  const d = delay(i * 45, still);
  if (tile.kind === 'link') {
    return `<a class="tile labelled ${cls}${extra}" href="${esc(tile.hash)}"${d}>${imgHTML(tile.img, '', lazy)}`
      + `<div class="lab">${esc(tile.label)}<small>${esc(tile.sub)}</small></div></a>`;
  }
  if (tile.kind === 'photo') return `<button type="button" class="tile ${cls}${extra}"${d}>${imgHTML(tile.img, tile.alt, lazy)}</button>`;
  return `<article class="tile flat ${cls}${extra}"${d}>${textHTML(tile, lazy)}</article>`;
}

// The mosaic: one <section class="page"> per screen of eight. Tile 0 is the lead; while held it
// stays still, so the loader's copy lands on it without a second entrance.
export function stageHTML(view, { still = false, held = false } = {}) {
  let n = 0;
  return screens(view.tiles).map((cells, p) => `<section class="page${held ? ' held' : ''}">`
    + cells.map(({ tile, cls }, i) => tileHTML(tile, cls, { lead: n++ === 0, lazy: p > 0, still, held, i })).join('')
    + '</section>').join('');
}

export function pathHTML(view, { still = false } = {}) {
  return view.path.map((c, i) => {
    const last = i === view.path.length - 1;
    const crumb = last || !c.hash
      ? `<span class="here"${last ? ' aria-current="page"' : ''}>${esc(c.label)}</span>`
      : `<a href="${esc(c.hash)}">${esc(c.label)}</a>`;
    return `<span class="crumb"${delay(i * 60, still)}>${crumb}</span>` + (last ? '' : '<span class="sep" aria-hidden="true">/</span>');
  }).join('');
}

export function togglesHTML(view, { still = false, mail = '', question = UI.ask.next } = {}) {
  const t = view.toggles;
  let s = `<div class="tg-label">${esc(t.label)}</div>` + t.items.map((it, i) => `<a class="pill${it.active ? ' on' : ''}"`
    + ` href="${esc(it.hash)}" title="${esc(it.label)}"${it.active ? ' aria-current="true"' : ''}${delay(Math.min(i, 12) * 30, still)}>`
    + `${esc(it.label)}</a>`).join('');
  if (view.loaderPill) s += `<button type="button" class="pill ext" data-act="loader"${delay(200, still)}>${esc(question)}</button>`;
  if (view.next.length) {
    s += `<div class="tg-label next">${esc(UI.next)}</div>` + view.next.map((x) => (x.mail
      ? `<a class="pill ext" href="${esc(mail)}" data-mail>${esc(x.label)}</a>`
      : `<a class="pill ext" href="${esc(x.href)}">${esc(x.label)}</a>`)).join('');
  }
  return s;
}

export function countText(n, screen, of) {
  return of > 1 ? `${n} items, screen ${screen} of ${of}` : `${n} item${n === 1 ? '' : 's'}`;
}

// The screen in view (1 to of): each screen is one stage high, snapped, so the nearest one.
export function screenAt(scrollTop, height, of) {
  return Math.min(of, Math.max(1, Math.round(scrollTop / Math.max(1, height)) + 1));
}

// The count of the view on the stage, for its screen in view (scroll and resize call this).
let shown = null;
export function updateCount() {
  if (!shown) return;
  const stage = $('stage');
  $('count').textContent = countText(shown.n, screenAt(stage.scrollTop, stage.clientHeight, shown.of), shown.of);
}

// The email link's address as served (Cloudflare decodes the static link after load).
export function mailHref() {
  return $('mail').href;
}

export function setCaption(tile) {
  const cap = $('caption');
  cap.replaceChildren();
  if (!tile || tile.kind === 'text') return;
  const b = document.createElement('b');
  const span = document.createElement('span');
  b.textContent = tile.label;
  span.textContent = tile.sub || '';
  cap.append(b, span);
}

export function renderView(view, { held = false, animate = true, question = UI.ask.next } = {}) {
  const still = !animate, stage = $('stage'), path = $('path'), toggles = $('toggles');
  // All the markup first: a view that cannot be rendered throws before the page changes.
  const html = { path: pathHTML(view, { still }), toggles: togglesHTML(view, { still, mail: mailHref(), question }), stage: stageHTML(view, { still, held }) };
  document.title = view.title;
  $('logo').dataset.label = view.id === 'home' ? question : UI.home;   // reopens the loader on Home; home/trail.js refreshK() applies it
  path.classList.toggle('static', still);
  path.innerHTML = html.path;
  toggles.classList.toggle('static', still);
  toggles.setAttribute('aria-label', view.toggles.label);
  toggles.innerHTML = html.toggles;
  for (const a of toggles.querySelectorAll('[data-mail]')) a.addEventListener('click', () => { a.href = mailHref(); });
  stage.innerHTML = html.stage;
  stage.scrollTop = 0;
  const pages = [...stage.querySelectorAll('.page')];
  const tiles = [...stage.querySelectorAll('.tile')];
  tiles.forEach((el, i) => { el._tile = view.tiles[i]; });
  stage.classList.remove('has-focus');   // the new tiles start without a visual focus
  setCaption(null);
  shown = { n: view.count, of: pages.length };
  updateCount();
  document.body.classList.toggle('held', held);
  return { pages, tiles };
}

// End the held state (loader/demo.html): the chrome, then the other tiles 45 ms apart.
export const reveal = {
  chrome() { document.body.classList.remove('held'); },
  tiles() {
    for (const page of $('stage').querySelectorAll('.page.held')) {
      [...page.children].filter((t) => !t.classList.contains('lead')).forEach((t, i) => { t.style.animationDelay = `${i * 45}ms`; });
      page.classList.remove('held');
    }
  },
};

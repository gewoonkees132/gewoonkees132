// A View (home/views.js) into the frame of index.html. The markup builders are pure strings with
// every data value escaped, so a test can check that the static Home in index.html equals them.

import { UI } from './content.js';
import { screens } from './layout.js';
import { planTess, planPhone, cropPosition, tileSize, usePhone, gridWidth } from './tess.js';
import { indexHTML, mountIndex, unmountIndex, revealIndex, setIndexHooks } from './index-view.js';
import { aboutHTML, mountAbout, unmountAbout, revealAbout, setAboutHooks } from './about-view.js';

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

// ---------- the Photography tessellation (home/tess.js) ----------
// The stage's size at rest: the Explore rail narrows the stage as it opens, which squeezes the grid but
// never plans it again. n = 0 in the phone layout.
export function stageGeom() {
  const root = getComputedStyle(document.documentElement);
  const px = (v) => parseFloat(root.getPropertyValue(v)) || 0;
  const W = document.documentElement.clientWidth - px('--left') - px('--right');
  const H = $('stage').clientHeight, gap = px('--gap');
  const phone = usePhone({ W, H, narrow: matchMedia('(max-width: 760px)').matches });
  return { phone, n: phone ? 0 : gridWidth(W, H), W, H, gap };
}
const DESK = { phone: false, n: 11, W: 1354, H: 768, gap: 10 };   // 1440 x 900, for the tests
const planKey = (g) => (g.phone ? 'phone' : `n${g.n}`);
// A phone tile: full width at 3:2, or half width at 2:3.
const phoneSize = (g, span) => (span === 2 ? { w: g.W, h: g.W / 1.5 } : { w: (g.W - g.gap) / 2, h: ((g.W - g.gap) / 2) * 1.5 });
const sizeOf = (g, cs, rs) => (g.phone ? phoneSize(g, cs) : tileSize(g, { cs, rs }));
// The width the photo is drawn at: it covers the tile, so a photo wider than its tile is drawn wider.
const drawnWidth = (photo, size) => Math.round(Math.max(size.w, size.h * (photo.w / photo.h)));
const posOf = (photo, size) => {
  const [x, y] = cropPosition(photo.w / photo.h, size.w / size.h, photo.focus);
  return `${pct(x)} ${pct(y)}`;
};

function tessImgHTML(tile, size, lazy) {
  const p = tile.photo;
  const set = p.srcset ? ` srcset="${esc(p.srcset.map(([u, w]) => `${u} ${w}w`).join(', '))}" sizes="${drawnWidth(p, size)}px"` : '';
  return `<img src="${esc(tile.img.src)}"${set} alt="${esc(tile.alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async" draggable="false"`
    + ` style="object-position:${posOf(p, size)}" onerror="this.hidden=true">`;
}

// Screens of n x 6 modules on explicit grid lines, or the phone's one column. data-i is the tile's
// index in the view; the photo at index 0 (a lead) takes the large opening tile.
function tessHTML(view, { still, held, geom }) {
  const photos = view.tiles.map((t) => t.photo);
  const tile = (pl, k, lazy, cs, rs, place, cls = '') => {
    const lead = pl.i === 0;
    const extra = (lead ? ' lead' : '') + (still || (held && lead) ? ' static' : '');
    const d = still || !k ? '' : `;animation-delay:${Math.min(k, 12) * 45}ms`;
    return `<button type="button" class="tile${cls}${extra}" data-i="${pl.i}" data-cs="${cs}" data-rs="${rs}" style="${place}${d}">`
      + `${tessImgHTML(view.tiles[pl.i], sizeOf(geom, cs, rs), lazy)}</button>`;
  };
  const hold = held ? ' held' : '';
  if (geom.phone) {
    return `<section class="page tess flow${hold}">` + planPhone(photos).map((pl, k) => tile(pl, k, pl.row > 2, pl.span, 0,
      `grid-column:${pl.col}/span ${pl.span};grid-row:${pl.row + 1}`, pl.span === 2 ? ' wide' : '')).join('') + '</section>';
  }
  return planTess(photos, geom.n).screens.map((s, p) => `<section class="page tess${hold}" style="grid-template-columns:repeat(${geom.n},minmax(0,1fr))">`
    + s.tiles.map((pl, k) => tile(pl, k, p > 0, pl.cs, pl.rs, `grid-column:${pl.c + 1}/span ${pl.cs};grid-row:${pl.r + 1}/span ${pl.rs}`)).join('')
    + '</section>').join('');
}

// The rendered tiles' view data, and the tiles in view order (tile 0 first: the lead). In the tessellation
// the lightbox steps through the photos in the order the screens show them.
function attach(view, stage) {
  const els = [...stage.querySelectorAll('.tile')];
  if (view.layout !== 'tess') {
    els.forEach((el, i) => { el._tile = view.tiles[i]; });
    return els;
  }
  const order = els.map((el) => +el.dataset.i);
  const items = order.map((j) => view.tiles[j].lightbox.items[j]);
  els.forEach((el, k) => { el._tile = { ...view.tiles[order[k]], lightbox: { items, index: k } }; });
  return els.slice().sort((a, b) => a.dataset.i - b.dataset.i);
}

// After a resize: with the same plan, each tile's crop and image size follow its new shape (true); a new
// grid width or a switch to or from the phone layout needs restage() (false).
export function refit(view) {
  const stage = $('stage'), geom = stageGeom();
  if (!view || view.layout !== 'tess' || stage.dataset.plan !== planKey(geom)) return false;
  for (const el of stage.querySelectorAll('.tile[data-i]')) {
    const t = view.tiles[+el.dataset.i], img = el.querySelector('img');
    if (!t || !t.photo || !img) continue;
    const size = sizeOf(geom, +el.dataset.cs, +el.dataset.rs);
    img.style.objectPosition = posOf(t.photo, size);
    if (img.hasAttribute('sizes')) img.sizes = `${drawnWidth(t.photo, size)}px`;
  }
  return true;
}

// The stage planned again for its new size, without an entrance. Returns the tiles in view order.
export function restage(view) {
  const stage = $('stage'), geom = stageGeom();
  stage.innerHTML = stageHTML(view, { still: true, geom });
  stage.classList.toggle('flow', geom.phone);
  stage.dataset.plan = planKey(geom);
  return { tiles: attach(view, stage) };
}

// The mosaic: one <section class="page"> per screen of eight. Tile 0 is the lead; while held it
// stays still, so the loader's copy lands on it without a second entrance. Photography: the tessellation;
// Websites: the index and its window (home/index-view.js); About: the essay in a box inside the drawing (home/about-view.js).
export function stageHTML(view, { still = false, held = false, geom = null, mail = '' } = {}) {
  if (view.layout === 'tess') return tessHTML(view, { still, held, geom: geom || DESK });
  if (view.layout === 'index') return indexHTML(view, { still, held, mail });
  if (view.layout === 'about') return aboutHTML(view, { still, held, mail });
  let n = 0;
  return screens(view.tiles, view.pattern).map((cells, p) => `<section class="page${held ? ' held' : ''}">`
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
setIndexHooks({ caption: setCaption, mail: mailHref });   // the index's caption: the open site's title and subtitle
setAboutHooks({ mail: mailHref });                         // About's Contact me

export function renderView(view, { held = false, animate = true, question = UI.ask.next } = {}) {
  const still = !animate, stage = $('stage'), path = $('path'), toggles = $('toggles');
  // All the markup first: a view that cannot be rendered throws before the page changes.
  const geom = view.layout === 'tess' ? stageGeom() : null;
  const mail = mailHref();
  const html = { path: pathHTML(view, { still }), toggles: togglesHTML(view, { still, mail, question }), stage: stageHTML(view, { still, held, geom, mail }) };
  document.title = view.title;
  $('fs').classList.toggle('off', view.layout === 'index');   // the Websites index fits the window as it is: no full screen there
  $('logo').dataset.label = view.id === 'home' ? question : UI.home;   // reopens the loader on Home; home/trail.js refreshK() applies it
  path.classList.toggle('static', still);
  path.innerHTML = html.path;
  toggles.classList.toggle('static', still);
  toggles.setAttribute('aria-label', view.toggles.label);
  toggles.innerHTML = html.toggles;
  for (const a of toggles.querySelectorAll('[data-mail]')) a.addEventListener('click', () => { a.href = mailHref(); });
  unmountIndex();
  unmountAbout();
  stage.innerHTML = html.stage;
  stage.classList.toggle('flow', !!(geom && geom.phone));   // the phone layout does not snap
  if (geom) stage.dataset.plan = planKey(geom); else delete stage.dataset.plan;
  stage.scrollTop = 0;
  const pages = [...stage.querySelectorAll('.page')];
  stage.classList.remove('has-focus');   // the new tiles start without a visual focus
  setCaption(null);
  // The index's tile for the loader is its window's screen, the open row sets the caption; About's is the portrait frame.
  const tiles = view.layout === 'index' ? mountIndex(view, stage).tiles : view.layout === 'about' ? mountAbout(view, stage).tiles : attach(view, stage);
  document.body.classList.toggle('held', held);
  return { pages, tiles };
}

// End the held state (loader/demo.html): the chrome, then the other tiles 45 ms apart (in the Websites
// index: its rows, and the window's frame, bar and result line).
export const reveal = {
  chrome() { document.body.classList.remove('held'); },
  tiles() {
    for (const page of $('stage').querySelectorAll('.page.held')) {
      [...page.children].filter((t) => !t.classList.contains('lead')).forEach((t, i) => { t.style.animationDelay = `${i * 45}ms`; });
      page.classList.remove('held');
    }
    revealIndex();
    revealAbout();
  },
};

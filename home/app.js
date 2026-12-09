// The homepage: the hash route becomes a view, the view is rendered into the frame. Between views:
// the drill-down zoom or the fade (spec 6.2); the keys and the focus of spec 10; the loader (spec 7, 8).

import { openLoader } from '/loader/loader.js';
import { parseRoute, formatRoute } from './routes.js';
import { loadData } from './data.js';
import { buildView, loaderChoices, preloadList } from './views.js';
import { renderView, reveal, refit, restage } from './render.js';
import { openLightbox, closeLightbox, isLightboxOpen } from './lightbox.js';
import { moveFocus, focusFirst, focusedTile, trackFocus, setFocus } from './focus.js';
import { isFirstVisit, markSeen } from './visit.js';
import { UI } from './content.js';
import { mountTrail, arrival, startHow } from './trail.js';
import { startMist } from './mist.js';
import { mountRail } from './rail.js';
import { setIndexHooks, indexKey, indexActivate, indexFocus, indexFocusTarget } from './index-view.js';
import { aboutKey, aboutFocus, aboutFocusTarget, aboutBirdAfter } from './about-view.js';

const $ = (id) => document.getElementById(id);
const HOME = parseRoute('#/');
const params = new URLSearchParams(location.search);
const SIM = params.has('sim');   // the fake clock for frame checks (home/sim.js)
if (SIM) document.documentElement.classList.add('sim');
// The view and route of the latest navigation (what the hash shows; during a transition, the
// view on its way in), so Esc during a zoom goes up from where the visitor is going.
export const state = { view: null, route: null };
let data = null;
let trail = null;   // the history trail (home/trail.js), mounted in start()
let rail = null;    // the Explore rail (home/rail.js), mounted in start()

// A hash's segments as parseRoute reads them: decoded, lowercase, empty ones dropped
// (so '', '#', '#/', '#//' and a trailing '/' are all the same).
const segments = (hash) => String(hash || '').replace(/^#/, '').split('/').filter(Boolean)
  .map((s) => { try { return decodeURIComponent(s).toLowerCase(); } catch { return s.toLowerCase(); } });
const same = (a, b) => segments(a).join('/') === segments(b).join('/');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => matchMedia('(max-width: 760px)').matches;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

export const loaderOpen = () => !!document.querySelector('.kl-loader');

// ---------- navigation ----------
// Each navigation takes a new token; a zoom or render step whose token is stale stops (and removes
// its copy), so the last navigation wins.
let token = 0;
let zoomFrom = null;   // { hash, el }: the tile a drill-down starts from

// Old copies fade out where they are; the step that made each one removes it.
function dropCopies() {
  for (const z of document.querySelectorAll('.zoom')) z.style.opacity = '0';
}

// Render at once, ending any navigation in flight.
function place(view, route, opts) {
  token++;
  dropCopies();
  $('stage').classList.remove('leaving');
  state.view = view;
  state.route = route;
  const out = renderView(view, { ...opts, question: trail.question() });
  trail.refreshK();
  return out;
}

export function show(route, { animate = true, held = false } = {}) {
  const view = buildView(route, data);
  return view ? place(view, route, { animate, held }) : null;
}

// The view of the current hash. An unknown hash (no view, or parts parseRoute ignored) shows Home;
// a known one in another spelling is canonicalized. Neither adds a history entry. The AI branch
// merged into Tools: its old links land there. `from`: the route the visitor comes from; Back (or Esc)
// from a project page to the Websites index opens that site's row.
function resolveHash(from = null) {
  const hash = location.hash.replace(/^#\/ai(?=\/|$)/i, '#/tools');
  const route = parseRoute(hash);
  let view = same(formatRoute(route), hash) ? buildView(route, data) : null;
  if (view && view.layout === 'index' && from && from.branch === route.branch && from.child) view = buildView(route, data, { open: from.child }) || view;
  const out = view ? { route, view } : { route: HOME, view: buildView(HOME, data) };
  const want = formatRoute(out.route);
  if (want !== (location.hash || '#/')) history.replaceState(history.state, '', want);   // keeps the trail's tag
  return out;
}

// The tile's picture as a fixed copy, grown from the tile to the stage (0.5 s, --ease).
function zoomCopy(tile, img) {
  const from = tile.getBoundingClientRect(), to = $('stage').getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--gap')) || 0;
  const copy = document.createElement('div');
  const pic = document.createElement('img');
  copy.className = 'zoom';
  pic.src = img.currentSrc || img.src;
  pic.alt = '';
  pic.draggable = false;
  pic.style.objectPosition = img.style.objectPosition;
  pic.style.transform = getComputedStyle(img).transform;   // where the drift has got to
  copy.append(pic);
  const at = (r, h) => Object.assign(copy.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${h}px` });
  at(from, from.height);
  document.body.append(copy);
  copy.getBoundingClientRect();   // start the transition from the tile
  at(to, to.height - gap);
  pic.style.transform = 'none';
  return copy;
}

// After a navigation: the new view, the first picture tile focused (the index: its open row), the view
// announced (spec 10).
function land(view) {
  $('stage').classList.remove('leaving');
  renderView(view, { question: trail.question() });
  trail.refreshK();
  if (view.layout === 'index') indexFocus(); else if (view.layout === 'about') aboutFocus(); else focusFirst();
  $('live').textContent = view.announce;
}

async function navigate(view, route, from) {
  const t = ++token;
  state.view = view;
  state.route = route;
  dropCopies();
  if (reduced()) return land(view);   // spec 6.6: views swap at once, no copy
  const stage = $('stage');
  const pic = from && from.isConnected ? from.querySelector('img:not([hidden])') : null;
  const img = pic && pic.complete && pic.naturalWidth ? pic : null;   // a picture to grow, else the fade
  if (!img) {   // up, crumbs, toggles, back: the tiles fade out, then the new view
    stage.classList.add('leaving');
    await wait(200);
    if (t === token) land(view);
    return;
  }
  const copy = zoomCopy(from, img);   // measures the tile before it starts to leave
  stage.classList.add('leaving');
  await wait(520);   // the 0.5 s growth starts on the next frame (the draft's 520 ms)
  if (t !== token) { copy.remove(); return; }
  land(view);
  copy.style.opacity = '0';
  await wait(500);
  copy.remove();
}

// A route change (the back button too) first closes an open lightbox; focus then follows the navigation.
function onHash() {
  closeLightbox();
  const { route, view } = resolveHash(state.route);
  const from = zoomFrom && same(zoomFrom.hash, location.hash) ? zoomFrom.el : null;
  zoomFrom = null;
  navigate(view, route, from);
  landHere();
}

// ---------- resize ----------
// The Photography tessellation follows the stage: the same plan re-crops, a new grid width or the switch to
// or from the phone layout plans the screens again, keeping the lit photo in view. Not while the loader is
// on the page (it measures the tiles) or a view is on its way out.
let resizing = 0;
function onResize() {
  const view = state.view, stage = $('stage');
  if (!view || view.layout !== 'tess' || loaderOpen() || stage.classList.contains('leaving')) return;
  if (refit(view)) return;
  const lit = focusedTile(), i = lit ? +lit.dataset.i : -1;
  const { tiles } = restage(view);
  const el = tiles[i];
  if (!el) return;
  setFocus(el, { quiet: true });
  const page = el.closest('.page');
  stage.scrollTop = page && page.offsetHeight <= stage.clientHeight + 1 ? page.offsetTop : el.offsetTop;
}

// ---------- the history trail ----------
// The page the browser is on, told to the trail, which tags the entry itself (history.state.kl).
// `how`: 'same' inside this document, else how it was entered (arrival() in home/trail.js) or
// 'bfcache'; see land() there.
let landedHash = null;
function landHere({ hidden = false, how = 'same' } = {}) {
  trail.land({ url: '/' + (location.hash || '#/'), ...state.view.trail }, { hidden, how });
  landedHash = location.hash;
}

// `from`: the tile clicked, the zoom's source.
export function go(hash, { from = null } = {}) {
  if (same(hash, location.hash)) return;
  zoomFrom = from ? { hash, el: from } : null;
  location.hash = hash;
}

export function toggleFullscreen() {
  const req = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  req.catch(() => {});
}

// ---------- clicks and keys ----------
function onClick(e) {
  const photo = e.target.closest('button.tile');
  if (photo && photo._tile && photo._tile.lightbox) {   // a picture tile: click, Enter and Space open the lightbox
    openLightbox(photo._tile.lightbox.items, photo._tile.lightbox.index, photo);
    return;
  }
  const a = e.target.closest('a.tile');
  if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // new tab etc. stay native
  e.preventDefault();
  go(a.getAttribute('href'), { from: a });
}

// The one guard of the global keys: off while the loader is open or a modifier key is held.
// The lightbox has its own keys (one Esc closes it only, never also goes up).
function keysOff(e) {
  return e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || loaderOpen() || isLightboxOpen() || trail.listOpen();
}

// Enter or Space opens the lit tile (spec 6.2, ruling R15; the draft's activate(focusEl)). From a
// picture tile, or with nothing focused, the tile with the visual focus opens (hover may have moved
// it off the tile with real focus), else the focused tile. The one rule for link and photo tiles:
// native activation is cancelled, the tile takes real focus and is clicked, so a link zooms from it
// and a photo tile opens from it. Links get Space here too (they open on Enter only natively, R6).
// Pills, crumbs and the links in text tiles keep their native keys.
function open(e) {
  const t = e.target;
  const onTile = t instanceof Element && t.matches('#stage .tile:not(.flat)');
  if (!onTile && t !== document.body && t !== document.documentElement) return;
  const lit = focusedTile();
  const tile = lit && !lit.classList.contains('flat') ? lit : onTile ? t : null;
  if (!tile) return;
  e.preventDefault();
  if (tile !== t) tile.focus({ preventScroll: true });
  tile.click();
}

function onKey(e) {
  if (keysOff(e)) return;
  if (aboutKey(e)) return;   // About: the arrows, Page Up and Down, Home, End, Space and Enter are the essay's (its design, 5.7)
  const k = e.key;
  if ((k === 'Enter' || k === ' ') && e.repeat) e.preventDefault();   // held: opens once
  else if (k.startsWith('Arrow')) { e.preventDefault(); if (!indexKey(k)) moveFocus(k); }   // the index: row by row
  else if (k === 'Escape' && rail && rail.kept()) { e.preventDefault(); rail.close(); }   // one Esc closes a kept rail only
  else if (k === 'Escape' || k === 'Backspace') {
    if (state.view && state.view.up) { e.preventDefault(); go(state.view.up); }
  } else if ((k === 'f' || k === 'F') && !phone() && !$('fs').classList.contains('off')) { e.preventDefault(); if (!e.repeat) toggleFullscreen(); }   // not on the Websites index
  else if ((k === 'm' || k === 'M') && !phone() && rail) { e.preventDefault(); if (!e.repeat) rail.toggle(); }
  else if (k === 'Enter' || k === ' ') { if (!indexActivate(e)) open(e); }
}

document.getElementById('fs').addEventListener('click', toggleFullscreen);

// ---------- the loader (spec 7, 8; loader/demo.html is the integration example) ----------
// localStorage, or null where even reading it throws; visit.js treats both as a first visit.
const storage = () => { try { return localStorage; } catch { return null; } };
const session = () => { try { return sessionStorage; } catch { return null; } };

// The view the loader moves into, rendered in place: held (chrome and other tiles back until the
// loader reveals them), any navigation in flight ended (place), the tiles at `leads` held still
// like the lead tile, and the first tile focused. Returns the tiles at `leads`. The Websites index
// returns its window's screen: the picked site keeps its place in the list, its row open
// (docs/superpowers/specs/2026-12-09-websites-index-design.md, section 5).
function hold(route, opts, leads = [0]) {
  const view = buildView(route, data, opts);
  if (!view) return null;
  const { tiles } = place(view, route, { held: true });
  if (view.layout === 'index' || view.layout === 'about') return tiles;   // About: the portrait frame
  const lead = leads.map((i) => tiles[i] || null);
  for (const t of lead) if (t) t.classList.add('lead', 'static');
  setFocus(tiles[0], { quiet: true });
  return lead;
}
const handOff = () => ({ logo: $('logo'), path: $('path'), revealChrome: reveal.chrome, revealTiles: reveal.tiles });

// A pick: that branch with the picked picture first. A new history entry (Back returns Home),
// no second render; the loader focuses the tile and announces the branch.
function onPick(id, picture) {
  const route = { branch: id, child: null, page: null };
  const lead = hold(route, { lead: picture });
  if (!lead) return null;
  if (id === 'about') aboutBirdAfter(loader ? loader.done : null);   // one bird at a time: the page's waits for the loader's
  const hash = formatRoute(route);
  if (same(location.hash, hash)) history.replaceState(history.state, '', hash);   // the branch you are on: no second item
  else history.pushState(null, '', hash);
  landHere();
  const focus = indexFocusTarget() || aboutFocusTarget();   // the index: the open row's link, not its window; About: the essay
  return { firstTile: lead[0], ...handOff(), ...(focus ? { focus } : {}) };
}

// A skip: Home, with the pictures the blocks showed as the covers of Photography, Tools and
// Websites, all three held like the lead (R12). About has no picture tile on Home.
function onSkip(pictures) {
  const lead = hold(HOME, { covers: pictures.slice(0, 3) }, [0, 2, 3]);
  if (!same(location.hash, '#/')) history.pushState(null, '', '#/');   // from a reopen on another page: a new entry
  landHere();
  return { tiles: [...lead, null], ...handOff() };
}

// The latest loader's handle until its `done` resolves (the loader and its bird are gone). A reopen
// closes it first, so a bird still on its exit from the last loader leaves with it (R20).
let loader = null;
function showLoader(firstVisit, question) {
  if (loader) loader.close();
  const handle = loader = openLoader({
    choices: loaderChoices(data), firstVisit, preload: preloadList(data), onPick, onSkip, question,
    reducedMotion: params.has('rm') ? true : undefined, manualClock: SIM,
  });
  trail.opened();
  handle.done.then(() => { if (loader === handle) loader = null; });
  return handle;
}

// On Home the K and the "What brings you here?" pill reopen the loader; elsewhere the K is a plain
// link to Home (and a modified click on it stays native).
function onReopen(e) {
  const k = e.target.closest('#logo');
  if (!k && !e.target.closest('[data-act="loader"]')) return;
  if (k && phone()) return;   // on phones the K opens the history list (home/trail.js)
  if (!state.view || state.view.id !== 'home' || loaderOpen()) return;
  if (k && (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return;
  e.preventDefault();
  showLoader(false, trail.question());
}

// The trail's K: the loader as the menu, on any page.
function reopen() {
  if (!loaderOpen()) showLoader(false, trail.question());
}

async function start() {
  try { window.klMist = startMist({ canvas: $('mist') }); } catch (err) { console.warn('The mist did not start; the still gradient stays.', err); }
  setIndexHooks({ go });   // a row's click goes to its project page
  const root = document.documentElement;
  // A first visit to the bare homepage, read before resolveHash can turn an unknown hash into '#/'
  // (the head script of index.html decided on the same hash).
  const hash0 = location.hash;
  const first = SIM || isFirstVisit(hash0, storage());
  // The rail first, so it sees the first render. Without it the column stays dots, the app works on.
  try {
    rail = mountRail({ nav: $('toggles'), stage: $('stage'), blocked: () => loaderOpen() || isLightboxOpen() || !!(trail && trail.listOpen()) });
  } catch (err) { console.warn('The Explore rail did not start.', err); }
  // Any failure up to the first render (the data, a view that cannot be built, its markup) leaves
  // the static Home on the stage and the page without the app's keys: never a blank stage (R11).
  // renderView builds all its markup before it writes, so a throw there leaves the static Home whole.
  try {
    trail = mountTrail({ storage: session(), url: '/' + hash0, onMenu: reopen, k: $('logo') });
    data = await loadData();
    const { route, view } = resolveHash();
    place(view, route, { animate: false });   // replaces the static Home without a second entrance
  } catch (err) {
    console.warn('The homepage did not start; the static Home stays.', err);
    root.classList.remove('kl-first', 'kl-route');
    return;
  }
  root.classList.remove('kl-route');
  // Home under the first-visit loader is not shown. A tap on the static page before the app started
  // made the entry this lands on: a step inside this document (index.html's klLoadTag).
  landHere({ hidden: first, how: startHow(history.state && history.state.kl, window.klLoadTag, arrival()) });
  const stage = $('stage');
  trackFocus();
  stage.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onReopen);
  removeEventListener('hashchange', window.klEarlyTag);   // index.html's early tags end here: the trail tags from now on
  addEventListener('hashchange', onHash);
  addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(onResize, 150); });
  // A history move between two entries with the same hash fires no hashchange: the trail still moves.
  addEventListener('popstate', () => { if (location.hash === landedHash) landHere(); });
  addEventListener('pageshow', (e) => { if (e.persisted) landHere({ how: 'bfcache' }); });   // back from the bfcache
  if (first) {
    try {
      markSeen(storage());
      const handle = showLoader(!params.has('visit'), UI.ask.first);
      if (SIM) import('./sim.js').then(({ runSim }) => runSim(handle, params));
    } catch (err) {
      console.warn('The loader did not open; Home stays.', err);   // the app's Home works without it
      landHere();   // Home shows, so the trail shows it
    }
  }
  root.classList.remove('kl-first');   // the loader covers the page now (or, if it failed, Home shows)
}

start();

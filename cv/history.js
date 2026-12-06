// The history and the menu on the CV and the portfolio (docs/superpowers/specs/2026-12-06-cv-history-design.md):
// the K and the way back at the foot of the sidebar, a list behind the logo below 62em, and the
// homepage's loader as the menu. The history itself is home/trail.js, shared with the homepage.

import { mountTrail, arrival } from '/home/trail.js';
import { PAGES } from '/home/content.js';

// sessionStorage and localStorage, or null where even reading them throws (as in home/app.js).
const session = () => { try { return sessionStorage; } catch { return null; } };
const local = () => { try { return localStorage; } catch { return null; } };

const page = document.body.classList.contains('page-portfolio')
  ? { url: location.pathname, ...PAGES.portfolio }
  : { url: '/cv/', ...PAGES.cv };

// ---------- the menu: the homepage's loader over this page (spec 9) ----------
// Its modules and data load once the page is idle, so the K answers at once; a failure lets the
// next click try again.
let menu = null;
function prepare() {
  if (!menu) {
    menu = Promise.all([
      import('/loader/loader.js'), import('/home/views.js'), import('/home/routes.js'), import('/home/visit.js'),
      import('/home/data.js').then((m) => m.loadData()),
    ]).then(([loader, views, routes, visit, data]) => ({ loader, views, routes, visit, data }));
    menu.catch((err) => { console.warn('The menu did not load; the next click tries again.', err); menu = null; });
  }
  return menu;
}
(window.requestIdleCallback || ((f) => setTimeout(f, 1)))(() => { prepare().catch(() => {}); });

// A pick goes to that branch on the homepage, a skip to Home, both as a new page. The loader's move
// into the homepage's tiles cannot cross pages: given nothing to move into, it fades, then the page
// changes.
let opening = false;
const loaderOpen = () => !!document.querySelector('.kl-loader');
async function openMenu() {
  if (opening || loaderOpen()) return;
  opening = true;
  try {
    const { loader, views, routes, visit, data } = await prepare();
    if (loaderOpen()) return;
    let next = null;
    const handle = loader.openLoader({
      choices: views.loaderChoices(data), preload: views.preloadList(data), firstVisit: false, question: trail.question(),
      onPick: (id) => { next = '/' + routes.formatRoute({ branch: id, child: null, page: null }); return null; },
      onSkip: () => { next = '/#/'; return null; },
    });
    trail.opened();
    visit.markSeen(local());
    handle.done.then(() => { if (next) location.assign(next); });
  } catch (err) {
    console.warn('The menu did not open.', err);
  } finally {
    opening = false;
  }
}

// ---------- section links: a place on the page, not a page (spec 7) ----------
// They scroll and move focus as the native jump does, and on the CV replace the URL's hash instead
// of adding a browser entry, so Back leaves the page. The portfolio keeps its filter in the hash.
const resume = document.body.classList.contains('page-resume');
document.addEventListener('click', (e) => {
  const a = e.target.closest('.main-nav a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  let target = null;
  try { target = document.getElementById(decodeURIComponent(a.hash.slice(1))); } catch { /* a malformed hash: native */ }
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ block: 'start' });   // the CSS scroll-behavior decides smooth or not
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  if (resume) history.replaceState(history.state, '', a.hash);
});

// ---------- the footer and the list ----------
const sidebar = document.querySelector('.sidebar-nav');
const mount = document.createElement('div');
mount.className = 'cv-history';
sidebar.append(mount);   // after the sidebar's navigation, in reading order too
sidebar.classList.add('has-history');
const k = document.querySelector('.mobile-header .brand-logo');
if (k) k.dataset.label = k.getAttribute('aria-label') || '';   // its name again when the window widens

const trail = mountTrail({
  storage: session(), url: page.url, onMenu: openMenu, k,
  style: 'footer', mount, phone: 'not all and (min-width: 62em)',
});
trail.land(page, { how: arrival() });
addEventListener('pageshow', (e) => { if (e.persisted) trail.land(page, { how: 'bfcache' }); });   // back from the bfcache

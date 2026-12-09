// Pure: a route plus the data becomes a View (spec sections 5, 6.2 to 6.4, 9).

import { SITE, HOME, BRANCHES, NEXT, LOADER, UI, STILL_PAGES, WINDOW } from './content.js';
import { formatRoute } from './routes.js';
import { slug, photoSrc, projectSrc, stillOf, baseOf, shortTitle } from './data.js';
import { clientWork, domainOf, number } from './index-plan.js';

const nfc = (s) => s.normalize('NFC');
const home = { label: SITE.name, hash: '#/' };
const img = (src, focus) => (focus ? { src, focus } : { src });
const branchOf = (id) => BRANCHES.find((b) => b.id === id);
const hashOf = (branch, child) => formatRoute({ branch, child });
const projectCover = (p) => projectSrc(stillOf(p.image || p.gallery[0].src));
const photoOf = (photos, src) => photos.find((p) => nfc(p.src) === nfc(src));
const categories = (photos) => [...new Set(photos.map((p) => p.category))];
const nextOf = (b) => b.next.map((id) => ({ ...NEXT[id] }));
const branchTrail = (b) => ({ label: b.short, name: b.label });

function exploreToggles(active) {
  return { label: UI.explore, items: BRANCHES.map((b) => ({ label: b.label, hash: hashOf(b.id), active: b.id === active })) };
}

function textTile(heading, kicker, title, body, extra = {}) {
  return { kind: 'text', heading, kicker, title, body, pills: [], links: [], ...extra };
}

// A photo's width variants for srcset, as [url, real width]: never wider than the photo itself.
export const WIDTHS = [240, 320, 480, 768, 1024, 1440, 1920];
function srcsetOf(p) {
  const out = [];
  for (const w of WIDTHS) {
    const real = Math.min(w, p.w);
    if (!out.some((x) => x[1] === real)) out.push([photoSrc(p.src, w), real]);
  }
  return out;
}

// The picture of a loader pick or skip cover, else the tile's own.
function leadImg(lead) { return img(lead.src, lead.focus); }

// Move the item whose picture matches lead to the front (no duplicate).
function withLead(list, lead, srcOf) {
  if (!lead) return list;
  const i = list.findIndex((x) => nfc(baseOf(srcOf(x))) === nfc(baseOf(lead.src)));
  return i > 0 ? [list[i], ...list.slice(0, i), ...list.slice(i + 1)] : list;
}

function finish(route, id, path, up, toggles, branch, tiles, extra = {}) {
  const last = path[path.length - 1].label;
  const count = tiles.filter((t) => t.kind !== 'text').length;
  return {
    id, route, up, toggles, tiles, count,
    title: path.length === 1 ? SITE.title : `${last} | ${SITE.name}`,
    announce: `${last}, ${count} item${count === 1 ? '' : 's'}`,
    path, loaderPill: false,
    trail: { label: last, name: last },   // the history trail's item; branches and Home override it
    next: branch ? nextOf(branch) : [],
    ...extra,
  };
}

function defaultCovers(data) {
  const photo = LOADER[0].photos[0];
  const proj = (i) => { const l = LOADER[i].projects[0]; return img(projectCover(data.projects[l.key]), l.focus); };
  return [img(photoSrc(photo.src, 1024), photo.focus), proj(1), proj(2)];
}

function homeView(route, data, opts) {
  const defaults = defaultCovers(data);
  const cover = (i) => (opts.covers && opts.covers[i]) ? leadImg(opts.covers[i]) : defaults[i];
  const link = (b, i) => ({ kind: 'link', hash: hashOf(b.id), img: cover(i), label: b.label, sub: b.sub, branch: true });
  const [photography, tools, websites] = ['photography', 'tools', 'websites'].map(branchOf);
  const tiles = [
    link(photography, 0),
    textTile('h1', HOME.kicker, HOME.heading, [HOME.text], {
      portrait: photoSrc(HOME.portrait),
      pills: [{ label: HOME.aboutPill, hash: hashOf('about') }],
    }),
    link(tools, 1), link(websites, 2),
  ];
  // Photography and Tools full height either side; the intro over Websites in the middle.
  return finish(route, 'home', [{ ...home, hash: null }], null, exploreToggles(null), null, tiles,
    { loaderPill: true, trail: { label: UI.home, name: UI.home }, pattern: ['s24', 's22', 's24', 's22'] });
}

function photographyView(route, data, opts) {
  const b = branchOf('photography');
  const cats = categories(data.photos);
  const cat = route.child ? cats.find((c) => slug(c) === route.child) : null;
  if (route.child && !cat) return null;
  const list = withLead(data.photos.filter((p) => !cat || p.category === cat), opts.lead, (p) => photoSrc(p.src));
  const items = list.map((p) => ({ src: photoSrc(p.src, 1920), title: p.title, sub: p.sub }));
  const tiles = list.map((p, i) => {
    const lead = i === 0 && opts.lead && nfc(baseOf(photoSrc(p.src))) === nfc(baseOf(opts.lead.src));
    return {
      kind: 'photo',
      img: lead ? leadImg(opts.lead) : img(photoSrc(p.src, i === 0 ? 1024 : 768)),
      alt: p.title, label: p.title, sub: p.sub,
      lightbox: { items, index: i },
      // The tessellation's input (home/tess.js); a loader pick keeps the one picture the loader showed.
      photo: { w: p.w, h: p.h, focus: p.focus || [0.5, 0.5], srcset: lead ? null : srcsetOf(p) },
    };
  });
  const toggles = {
    label: UI.themes,
    items: [{ label: UI.all, hash: hashOf('photography'), active: !cat },
      ...cats.map((c) => ({ label: c, hash: hashOf('photography', slug(c)), active: c === cat }))],
  };
  const path = [home, { label: b.label, hash: cat ? hashOf('photography') : null }];
  if (cat) path.push({ label: cat, hash: null });
  return finish(route, cat ? `photography/${slug(cat)}` : 'photography', path, cat ? hashOf('photography') : '#/', toggles, b, tiles,
    { layout: 'tess', ...(cat ? {} : { trail: branchTrail(b) }) });
}

// About (docs/superpowers/specs/2026-12-09-about-page-experience-design.md): the essay in a box inside the drawing
// (home/about-view.js). Tile 0 is the portrait beside the name, the box a loader pick lands in: with a pick it shows
// the one picture the loader flew, else the crop at the width the frame needs, with its other widths for srcset.
export const PORTRAIT_WIDTHS = [240, 320, 480, 768, 1024];
function aboutView(route, data, opts) {
  const b = branchOf('about'), a = b.about;
  const tiles = [{
    kind: 'photo', alt: a.alt, label: SITE.name, sub: 'Portrait',
    img: opts.lead ? leadImg(opts.lead) : img(photoSrc(b.portrait, 480), b.focus),
    photo: { srcset: opts.lead ? null : PORTRAIT_WIDTHS.map((w) => [photoSrc(b.portrait, w), w]) },
  }];
  const essay = { kicker: a.kicker, heading: a.heading, chapters: a.chapters.map((c) => ({ ...c })), ask: { ...a.ask }, mail: { ...a.mail, body: [...a.mail.body] } };
  return finish(route, 'about', [home, { label: b.label, hash: null }], '#/', exploreToggles('about'), b, tiles,
    { trail: branchTrail(b), layout: 'about', essay });
}

function projectToggles(b, data, active) {
  return {
    label: UI.projects,
    items: b.projects.map((k) => ({ label: shortTitle(data.projects[k].title), hash: hashOf(b.id, k), active: k === active })),
  };
}

// What a site's window does while the pointer rests on it (content.js WINDOW).
function motionOf(k, p) {
  const w = WINDOW[k] || {};
  if (w.glide) return { kind: 'glide', src: projectSrc(w.glide) };
  if (w.steps && p.gallery) return { kind: 'steps', srcs: p.gallery.slice(0, w.steps).map((g) => projectSrc(stillOf(g.src))) };
  return { kind: 'drift' };
}

// Websites (docs/superpowers/specs/2026-12-09-websites-index-design.md): numbered rows, one open, and a
// window on the open one. A loader pick keeps its place in the list, so the numbers never change: the
// view carries which row is open (`open`), and that site's window shows the picture the loader flew.
// opts.open: a project key, to open its row (Back from its project page).
function indexView(route, data, opts, b) {
  const covers = b.projects.map((k) => projectCover(data.projects[k]));
  let open = 0;
  if (opts.lead) {
    const i = covers.findIndex((c) => nfc(baseOf(c)) === nfc(baseOf(opts.lead.src)));
    if (i >= 0) open = i;
  } else if (opts.open && b.projects.includes(opts.open)) open = b.projects.indexOf(opts.open);
  const tiles = b.projects.map((k, i) => {
    const p = data.projects[k];
    const lead = i === open && opts.lead && nfc(baseOf(covers[i])) === nfc(baseOf(opts.lead.src));
    return {
      kind: 'link', hash: hashOf(b.id, k), img: lead ? leadImg(opts.lead) : img(covers[i]),
      label: p.title, sub: p.subtitle, alt: p.alt || p.title,
      site: {
        key: k, n: number(i), ...clientWork(p.subtitle), year: p.year, domain: domainOf(p.url), url: p.url || '',
        description: p.description, metric: p.metrics ? { primary: p.metrics.primary, secondary: p.metrics.secondary } : null,
        motion: motionOf(k, p),
      },
    };
  });
  return finish(route, b.id, [home, { label: b.label, hash: null }], '#/', projectToggles(b, data, null), b, tiles,
    { trail: branchTrail(b), layout: 'index', open });
}

function branchView(route, data, opts) {
  const b = branchOf(route.branch);
  if (b.layout === 'index') return indexView(route, data, opts, b);
  const keys = withLead(b.projects, opts.lead, (k) => projectCover(data.projects[k]));
  const tiles = keys.map((k, i) => {
    const p = data.projects[k];
    return {
      kind: 'link', hash: hashOf(b.id, k),
      img: i === 0 && opts.lead && nfc(baseOf(projectCover(p))) === nfc(baseOf(opts.lead.src)) ? leadImg(opts.lead) : img(projectCover(p)),
      label: p.title, sub: p.subtitle,
    };
  });
  if (b.intro) tiles.splice(1, 0, textTile('h2', b.intro.kicker, b.intro.heading, [b.intro.text]));
  return finish(route, b.id, [home, { label: b.label, hash: null }], '#/', projectToggles(b, data, null), b, tiles, { trail: branchTrail(b) });
}

function projectView(route, data) {
  const b = branchOf(route.branch);
  if (!b.projects.includes(route.child)) return null;
  const p = data.projects[route.child];
  // Without a gallery the page shows the cover; STILL_PAGES show its still instead of a heavy GIF.
  const cover = STILL_PAGES.includes(route.child) ? stillOf(p.image) : p.image;
  const gallery = p.gallery && p.gallery.length ? p.gallery : [{ src: cover, caption: p.alt }];
  const items = gallery.map((g) => ({ src: projectSrc(g.src), title: p.title, sub: g.caption || '' }));
  const links = [];
  if (p.url) links.push({ label: UI.visit, href: p.url });
  if (p.repo) links.push({ label: UI.code, href: p.repo });
  const text = textTile('h2', `${p.subtitle}, ${p.year}`, p.title, [p.description], { links });
  if (p.metrics) text.metric = { primary: p.metrics.primary, secondary: p.metrics.secondary };
  const tiles = [text, ...gallery.map((g, i) => ({
    kind: 'photo', img: img(projectSrc(g.src)), alt: g.caption || p.title,
    label: p.title, sub: g.caption || '', lightbox: { items, index: i },
  }))];
  const path = [home, { label: b.label, hash: hashOf(b.id) }, { label: shortTitle(p.title), hash: null }];
  return finish(route, `${b.id}/${route.child}`, path, hashOf(b.id), projectToggles(b, data, route.child), b, tiles,
    { trail: { label: shortTitle(p.title), name: p.title } });
}

export function buildView(route, data, opts = {}) {
  if (route.page) return null;
  if (!route.branch) return route.child ? null : homeView(route, data, opts);
  const b = branchOf(route.branch);
  if (!b) return null;
  if (b.id === 'photography') return photographyView(route, data, opts);
  if (b.id === 'about') return route.child ? null : aboutView(route, data, opts);
  return route.child ? projectView(route, data) : branchView(route, data, opts);
}

export function allRoutes(data) {
  const routes = [{ branch: null, child: null, page: null }];
  for (const b of BRANCHES) {
    routes.push({ branch: b.id, child: null, page: null });
    if (b.id === 'photography') for (const c of categories(data.photos)) routes.push({ branch: b.id, child: slug(c), page: null });
    for (const k of b.projects || []) if (b.id !== 'photography') routes.push({ branch: b.id, child: k, page: null });
  }
  return routes;
}

export function loaderChoices(data) {
  return LOADER.map((l) => {
    const b = branchOf(l.id);
    let pictures;
    if (l.photos) pictures = l.photos.map((p) => ({ src: photoSrc(p.src, 1024), caption: photoOf(data.photos, p.src).title, focus: p.focus }));
    else if (l.projects) pictures = l.projects.map((p) => ({ src: projectCover(data.projects[p.key]), caption: data.projects[p.key].title, focus: p.focus }));
    else pictures = l.pictures.map((p) => ({ src: photoSrc(p.src), caption: p.caption, focus: p.focus }));
    return { id: l.id, label: b.label, quote: l.quote || '', pictures };
  });
}

export function preloadList(data) {
  const covers = buildView({ branch: null, child: null, page: null }, data).tiles
    .filter((t) => t.kind === 'link').map((t) => t.img.src);
  const list = [...covers, photoSrc(HOME.portrait), ...loaderChoices(data).map((c) => c.pictures[0].src)];
  return [...new Set(list)].slice(0, 12);
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { SITE, HOME, BRANCHES, UI } from '../content.js';
import { parseRoute } from '../routes.js';
import { buildView } from '../views.js';
import { ROOT, readData, gitFiles } from './helpers.mjs';

const html = readFileSync(resolve(ROOT, 'index.html'), 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// Every <name ...> tag as an object of its attributes (values unescaped).
const tags = (name) => [...html.matchAll(new RegExp(`<${name}\\b([^>]*)>`, 'gi'))].map((m) =>
  Object.fromEntries([...m[1].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].map((a) => [a[1].toLowerCase(), unesc(a[2] ?? '')])));
const meta = (key, value) => tags('meta').filter((m) => m[key] === value).map((m) => m.content);
const staticHome = (html.match(/<section class="page" data-static>([\s\S]*?)<\/section>/) || [])[1] || '';

test('index.html head carries the spec head', () => {
  assert.deepEqual([...html.matchAll(/<title>([^<]*)<\/title>/g)].map((m) => unesc(m[1])), [SITE.title]);
  assert.deepEqual(meta('name', 'description'), [SITE.description]);
  assert.deepEqual(tags('link').filter((l) => l.rel === 'canonical').map((l) => l.href), [SITE.url]);
  assert.deepEqual(meta('property', 'og:title'), [SITE.title]);
  assert.deepEqual(meta('property', 'og:description'), [SITE.description]);
  assert.deepEqual(meta('property', 'og:image'), ['https://keesleemeijer.com/images/Portraits/Kees-Leemeijer-1024w.webp']);
  assert.deepEqual(meta('property', 'og:url'), [SITE.url]);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(ld.length, 1);
  const [p] = ld;
  assert.equal(p['@type'], 'Person'); assert.equal(p.name, SITE.name); assert.equal(p.url, SITE.url);
  assert.equal(p.jobTitle, 'Computational Design & Fabrication Engineer');
  assert.equal(p.address.addressLocality, 'Rotterdam');
  assert.deepEqual(p.sameAs, ['https://www.linkedin.com/in/kees-leemeijer-5ab76611a/']);
  assert.deepEqual(tags('link').filter((l) => l.rel === 'icon').map((l) => l.href), ['/cv/favicon.svg']);
  assert.ok(!tags('meta').some((m) => m.name === 'robots' && /noindex/i.test(m.content)), 'robots noindex');
});

test('the static Home repeats content.js exactly', () => {
  assert.ok(staticHome, 'no <section class="page" data-static>');
  assert.ok(staticHome.includes(`>${esc(HOME.kicker)}<`), 'kicker');
  assert.deepEqual([...staticHome.matchAll(/<h1>([^<]*)<\/h1>/g)].map((m) => m[1]), [esc(HOME.heading)]);
  assert.ok(staticHome.includes(`<p>${esc(HOME.text)}</p>`), 'text');
  assert.ok(staticHome.includes(`>${esc(HOME.aboutPill)}</a>`), 'about pill');
  for (const b of BRANCHES) {
    assert.ok(html.includes(`>${esc(b.label)}<`), b.label);
    if (b.id !== 'about') assert.ok(staticHome.includes(`>${esc(b.label)}<small>${esc(b.sub)}</small>`), `${b.id} label and sub`);
  }
  for (const h of ['#/photography', '#/ai', '#/websites', '#/tools', '#/about']) assert.ok(staticHome.includes(`href="${h}"`), h);
  assert.ok(html.includes(`>${esc(UI.ask.next)}</button>`), 'loader pill');
});

test('the frame text in index.html repeats content.js exactly', () => {
  const byId = (name, id) => tags(name).find((t) => t.id === id) || {};
  const textOf = (re) => unesc((html.match(re) || [])[1] ?? '');
  assert.equal(byId('a', 'cv').href, SITE.cv, 'CV pill href');
  assert.equal(textOf(/<a\b[^>]*\bid="cv"[^>]*>([^<]*)<\/a>/), UI.cv, 'CV pill');
  assert.equal(byId('button', 'fs').title, UI.fullScreen, 'full-screen title');
  assert.equal(byId('button', 'fs')['aria-label'], UI.fullScreen, 'full-screen label');
  // The Explore rail's button, after full screen (explore-rail spec 4).
  assert.equal(byId('button', 'menu').title, UI.menu, 'menu title');
  assert.equal(byId('button', 'menu')['aria-label'], UI.menu, 'menu label');
  assert.equal(byId('button', 'menu')['aria-controls'], 'toggles', 'menu controls the column');
  assert.equal(byId('button', 'menu')['aria-expanded'], 'false', 'menu starts closed');
  assert.ok(html.indexOf('id="fs"') < html.indexOf('id="menu"'), 'menu after full screen');
  assert.equal(byId('nav', 'path')['aria-label'], UI.path, 'path label');
  assert.equal(byId('nav', 'toggles')['aria-label'], UI.explore, 'toggles label');
  assert.equal(byId('a', 'logo')['aria-label'], UI.ask.next, "the K's label on Home");
  assert.ok(!/class="keys"|<kbd>/.test(html), 'no key hints');
  // The quiet trail (2026-12-06-quiet-trail-design.md): no item count beside it, no status bar.
  assert.ok(!/id="count"|class="statusbar"/.test(html), 'no count, no status bar');
});

test('the email address is only in the static mailto link (spec 9.4)', () => {
  const at = /[\w.+-]+@[\w-]+\.[\w.]+/;
  assert.ok(!('email' in SITE), 'SITE.email');
  for (const f of readdirSync(resolve(ROOT, 'home')).filter((n) => n.endsWith('.js'))) {
    assert.doesNotMatch(readFileSync(resolve(ROOT, 'home', f), 'utf8'), at, `home/${f}`);
  }
  assert.deepEqual(tags('a').filter((a) => (a.href || '').startsWith('mailto:')).map((a) => [a.id, a.href]), [['mail', 'mailto:kees@keesleemeijer.com']]);
});

test('index.html is keyboard characters only and references no removed file', () => {
  assert.match(html, /^[\x00-\x7F]*$/);
  for (const s of ['js/app.js', 'style.css', 'fonts/', 'Images/', 'favicon.png']) assert.ok(!html.includes(s), s);
});

test('every local src and href in index.html exists with exact case', () => {
  const files = gitFiles();
  const onDisk = (rel) => {
    let dir = ROOT;
    for (const part of rel.split('/')) {
      if (!readdirSync(dir).includes(part)) return false;
      dir = resolve(dir, part);
    }
    return true;
  };
  const urls = [...html.matchAll(/\s(?:src|href)="([^"]*)"/g)].map((m) => unesc(m[1]));
  assert.ok(urls.length > 8);
  for (const url of urls) {
    if (/^(https?:|mailto:|#)/.test(url)) continue;
    assert.ok(url.startsWith('/') && !url.startsWith('//'), `not root-relative: ${url}`);
    let path = decodeURIComponent(url.replace(/[?#].*$/, '')).replace(/^\//, '');
    if (path === '' || path.endsWith('/')) path += 'index.html';
    assert.ok(files.has(path.normalize('NFC')) || (path.startsWith('home/') && onDisk(path)), `missing: ${url}`);
  }
});

test('the static Home is the markup renderView makes for Home', async () => {
  const { pathHTML, togglesHTML, stageHTML } = await import('../render.js');
  const view = buildView(parseRoute('#/'), await readData());
  const flat = (s) => s.replace(/>\s+</g, '><').trim();
  const inner = (re) => flat((html.match(re) || [])[1] || '');
  assert.equal(inner(/<main class="stage" id="stage">([\s\S]*?)<\/main>/).replace(' data-static', ''), flat(stageHTML(view, { still: true })));
  assert.equal(inner(/<nav class="path static" id="path" aria-label="Path">([\s\S]*?)<\/nav>/), flat(pathHTML(view, { still: true })));
  assert.equal(inner(/<nav class="toggles static" id="toggles" aria-label="Explore">([\s\S]*?)<\/nav>/), flat(togglesHTML(view, { still: true })));
  assert.match(staticHome, /<img src="\/images\/Animals\/Kees-Leemeijer_Juvenile-Robin-1024w\.webp"[^>]* style="object-position:47% 62%"/);
});

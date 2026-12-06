import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, gitFiles } from './helpers.mjs';

const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

test('the CV and the portfolio load the history; the homepage loads its shared look', () => {
  for (const p of ['cv/index.html', 'cv/portfolio.html']) {
    const html = read(p);
    assert.match(html, /<script type="module" src="\/cv\/history\.js"><\/script>/, p);
    assert.match(html, /<link rel="stylesheet" href="\/home\/trail\.css">/, p);
    assert.match(html, /<link rel="stylesheet" href="\/cv\/history\.css">/, p);
  }
  assert.match(read('index.html'), /<link rel="stylesheet" href="\/home\/trail\.css">/);
});

test('the application pages do not load the history', () => {
  const files = [...gitFiles()].filter((f) => f.startsWith('application/') && f.endsWith('.html'));
  assert.ok(files.length >= 4);
  for (const f of files) assert.doesNotMatch(read(f), /history\.(js|css)|trail\.(js|css)/, f);
});

test('the top K goes to the homepage; the phone logo falls back to it', () => {
  for (const p of ['cv/index.html', 'cv/portfolio.html']) {
    const logos = [...read(p).matchAll(/<a href="([^"]*)" class="brand-logo" aria-label="([^"]*)"/g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(logos, [['/', 'Home'], ['/', 'Home']], p);
  }
});

test('the portfolio filter keeps the history entry tag', () => {
  const js = read('cv/portfolio.js');
  assert.doesNotMatch(js, /replaceState\(null/);
  assert.match(js, /replaceState\(history\.state,/);
});

test("the CV's own element rules stay off the list and the loader opened over it", () => {
  const css = read('cv/history.css').replace(/\s+/g, ' ');
  assert.match(css, /\.trail-list \{[^}]*opacity: 1;[^}]*transform: none;[^}]*animation: none;/);   // section's fade-in-up
  assert.match(css, /\.kl-loader \{[^}]*line-height: normal;/);
  assert.match(css, /\.kl-loader \.kl-q \{[^}]*border: 0;[^}]*padding: 0;/);                       // h2's rule
  assert.match(css, /\.kl-loader p \{[^}]*max-width: none;/);
  assert.match(css, /\.kl-loader:focus-visible, \.kl-loader :focus-visible \{[^}]*box-shadow: none;/);
});

test('index.html notes the page it is on when it is left, and the tag of its own load', () => {
  const html = read('index.html');
  assert.match(html, /window\.klLoadTag = history\.state && history\.state\.kl;/);
  assert.match(html, /addEventListener\('pagehide', function \(\) \{ try \{ sessionStorage\.setItem\('kl-here', '\/' \+ \(location\.hash \|\| '#\/'\)\); \}/);
  assert.match(read('home/app.js'), /how: startHow\(history\.state && history\.state\.kl, window\.klLoadTag, arrival\(\)\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoute } from '../routes.js';
import { buildView } from '../views.js';
import { aboutHTML } from '../about-view.js';
import { readData } from './helpers.mjs';

const data = await readData();
const view = buildView(parseRoute('#/about'), data);
const html = aboutHTML(view, { mail: 'mailto:kees@keesleemeijer.com' });

// Kees's settled text (docs/superpowers/specs/2026-12-09-about-page-experience-design.md, 5.11), after "ABOUT ME",
// which is the kicker "About me" set in capitals by CSS. Any word changed, added or dropped fails here.
const SETTLED = [
  'Kees Leemeijer',
  'I started with civil engineering at TU Delft, and was amazed by the fact that so many smart people would come up with the same solutions (ULS and SLS: 1). The optimal answer was already defined. I didn\'t finish my first year, and switched to architecture.',
  'In architecture, you deal with "wicked problems", where the brief is only a starting point, and the questions you ask yourself, the client, and where you question the brief, shape the outcome. It was about looking for the right question, about understanding the need.',
  'Motivated by sustainability, I contributed to and built a massive open online course at TU Delft, to make housing sustainable. Seven years later, people still follow the same course, and every year it helps them make sustainable choices. I am still proud of that.',
  'I kept moving on to the next field: 3D concrete printing, software, AI. The goal was a search for meaning, often related to architecture and people. When I want answers quickly, I often get a correct answer to the wrong question. I think we all do.',
  'We are in times of transition, where predicting the future is almost impossible. In unpredictability, we often think short term, while taking a step back and reviewing how we are doing becomes most important. When anything can be built, the question becomes what is worth building, and what stands the test of time. I often wonder if the emergence of intelligence, at the trade-off of electricity, is the right sensible path, and potentially a sustainable path forward.',
  'Some changes are reversible, some are not, as they are outside of our influence. We might long for the past, but going back might not be possible anymore.',
  'I kitesurf, play padel, and do photography. Especially bird photography is for me a personal battle, between perfection and efficiency. I like to do things well, and to do them efficiently. In the case of working with birds, the two sometimes cannot coincide. The decisions we make then are even more important: birds don\'t wait for you, you wait for the birds.',
  'This is also what I aim to do, in my personal life too: fly in search of a goal, and find the right time, person, or place to achieve it. I want to move forward together with others.',
  'In the future, there might be blogs here, stating my questions. For now, I only have one ask:',
  'What\'s your question?',
  'Contact me',
];
const LABELS = ['Civil engineering', 'Architecture', 'Sustainability', '3D concrete printing, software, AI',
  'Times of transition', 'Reversible', 'Bird photography', 'Together'];

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

test('the text, word for word, in order: name, eight paragraphs, the lead, the question, Contact me', () => {
  const got = [...html.matchAll(/<(h1|p|h2)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => text(m[2]));
  got.push(text(html.match(/<a class="btn"[^>]*>([\s\S]*?)<\/a>/)[1]));
  assert.deepEqual(got, SETTLED);
  assert.match(html, /<span class="kicker">About me<\/span>/);
});

test('the chapter labels in order; Reversible and Together set larger; chapter 1 current; the steps name them', () => {
  const labels = [...html.matchAll(/<section class="ab-ch[^"]*" data-k="(\d)"[^>]*><span class="kicker">([^<]+)</g)];
  assert.deepEqual(labels.map((m) => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(labels.map((m) => m[2]), [...LABELS, 'One ask']);
  assert.deepEqual([...html.matchAll(/class="ab-ch( big)?[^"]*" data-k="(\d)"/g)].filter((m) => m[1]).map((m) => +m[2]), [6, 8]);
  assert.match(html, /class="ab-ch on" data-k="1"/);
  assert.deepEqual([...html.matchAll(/<button type="button" title="([^"]+)" aria-label="\1"/g)].map((m) => m[1]), [...LABELS, 'One ask']);
  assert.equal((html.match(/aria-current="step"/g) || []).length, 1);
  assert.match(html, /class="ab-next" aria-label="Next chapter"/);
});

test('visible text is keyboard characters only; quotes are escaped in the markup', () => {
  assert.match(text(html), /^[\x20-\x7E]+$/);
  assert.ok(html.includes('&quot;wicked problems&quot;') && html.includes('What&#39;s your question?'));
});

test("Contact me opens the mail; the portrait has its alt, crop and widths; a loader pick keeps the loader's picture", () => {
  assert.ok(html.includes('href="mailto:kees@keesleemeijer.com?subject=My%20question&amp;body=Hi%20Kees%2C%0D%0A%0D%0AMy%20question%3A%0D%0A"'));
  assert.match(html, /<img src="\/images\/Portraits\/Kees-Leemeijer_head-480w\.webp" srcset="[^"]*-240w\.webp 240w, [^"]*-1024w\.webp 1024w" sizes="\(max-width: 760px\) 96px, 172px" alt="Portrait of Kees Leemeijer"/);
  assert.match(html, /object-position:50% 40%/);
  const lead = aboutHTML(buildView(parseRoute('#/about'), data, { lead: { src: '/images/Portraits/Kees-Leemeijer_head-1024w.webp', focus: [0.5, 0.4] } }), {});
  assert.match(lead, /<img src="\/images\/Portraits\/Kees-Leemeijer_head-1024w\.webp" sizes/);
  assert.ok(!/srcset/.test(lead));
});

test('the first render has no entrance; the loader holds the page back', () => {
  assert.match(aboutHTML(view, { still: true }), /^<div class="ab static">/);
  // Held for the loader: never an entrance, so the portrait frame is still when the loader's copy lands on it.
  assert.match(aboutHTML(view, { held: true }), /^<div class="ab static held landing">/);
  assert.match(html, /^<div class="ab">/);
});

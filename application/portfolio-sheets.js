/**
 * APPLICATION PORTFOLIO - PROJECT SHEETS
 * ============================================================================
 * Renders a chosen, ordered list of projects from /cv/project-data.js as full
 * sheets: one entry per project with its image, numbers, text, links and
 * gallery. Unlike the card-and-modal portfolio at /cv/portfolio.html, every
 * word is on the page, so the page prints to a PDF as it stands.
 *
 * The page supplies the selection in a JSON block:
 *
 *   <script type="application/json" id="sheet-selection">
 *     [{ "id": "ifc-sql", "relevance": "One line on why it is here." }, ...]
 *   </script>
 *
 * Optional per entry:
 *   printImage  a still image for paper when the project's own image is a GIF
 *   text        { title, subtitle, description }: wording for this application
 *               only, each part optional, in place of the project's own
 *
 * All other project texts are read from project-data.js, so the application
 * portfolio cannot drift from the main one.
 *
 * An element with data-include is filled with a part of another page (see
 * include() below).
 *
 * With ?print=1 in the address every image loads at once (no lazy loading),
 * which the PDF script relies on.
 * ============================================================================
 */

import { projectData } from '/cv/project-data.js';

const ASSET_BASE = '/cv/';
const PRINT_FIGURES = 2; // still gallery images per project on paper

const params = new URLSearchParams(location.search);
const forPrint = params.has('print');

function el(tag, className, props = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null) continue;
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child) node.appendChild(child);
  }
  return node;
}

const asset = (path) => ASSET_BASE + path.split('/').map(encodeURIComponent).join('/');
const isAnimated = (path) => /\.gif$/i.test(path);
const shortAddress = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

function image(path, alt, { eager = false, className = '' } = {}) {
  return el('img', className, {
    src: asset(path),
    alt: alt || '',
    loading: eager || forPrint ? 'eager' : 'lazy',
    decoding: 'async'
  });
}

function link(label, url) {
  return el('a', '', { href: url, target: '_blank', rel: 'noopener' }, [
    document.createTextNode(label),
    el('span', 'link-address', { text: ': ' + shortAddress(url) })
  ]);
}

function sheet(entry, project, index) {
  const { id, relevance, printImage } = entry;

  const stats = el('dl', 'sheet-stats', {}, [
    project.metrics && el('div', 'sheet-stat', {}, [
      el('dt', '', { text: project.metrics.secondary }),
      el('dd', '', { text: project.metrics.primary })
    ]),
    el('div', 'sheet-stat', {}, [
      el('dt', '', { text: 'Year' }),
      el('dd', '', { text: project.year })
    ])
  ]);

  const header = el('header', 'sheet-header', {}, [
    el('div', '', {}, [
      el('h3', 'sheet-title', { text: `${index + 1}. ${project.title}` }),
      el('p', 'sheet-subtitle', { text: project.subtitle })
    ]),
    stats
  ]);

  // Hero: the project's own image; on paper a still stands in for a GIF.
  const heroChildren = [];
  if (printImage && isAnimated(project.image)) {
    heroChildren.push(image(project.image, project.alt, { eager: index < 2, className: 'screen-only' }));
    heroChildren.push(image(printImage, project.alt, { eager: true, className: 'print-only' }));
  } else {
    heroChildren.push(image(project.image, project.alt, { eager: index < 2 }));
  }
  const hero = el('figure', 'sheet-hero', {}, heroChildren);

  const links = [];
  if (project.url) links.push(link('Live', project.url));
  if (project.repo) links.push(link('Code', project.repo));

  const text = el('div', 'sheet-text', {}, [
    el('p', '', { text: project.description }),
    el('ul', 'sheet-impact', {}, project.impact.map((line) => el('li', '', { text: line }))),
    el('div', 'sheet-tech project-tech', {}, project.technologies.map((t) => el('span', 'tech-tag', { text: t }))),
    links.length ? el('p', 'sheet-links', {}, links) : null
  ]);

  // Gallery: everything on screen; on paper the first still images only.
  const shown = new Set([project.image, printImage]);
  let stills = 0;
  const figures = (project.gallery || [])
    .filter((item) => !shown.has(item.src))
    .map((item) => {
      const animated = isAnimated(item.src);
      let className = 'sheet-figure';
      if (animated) className += ' is-animated';
      else if (stills < PRINT_FIGURES) { className += ' print-pick'; stills++; }
      return el('figure', className, {}, [
        image(item.src, item.caption),
        el('figcaption', '', { text: item.caption })
      ]);
    });

  return el('article', 'sheet', { id }, [
    header,
    relevance ? el('p', 'sheet-relevance', {}, [
      el('strong', '', { text: 'For this position' }),
      document.createTextNode(relevance)
    ]) : null,
    el('div', 'sheet-body', {}, [hero, text]),
    figures.length ? el('div', 'sheet-gallery', {}, figures) : null
  ]);
}

/**
 * Copies one element from another page of the site into this one:
 *   <div data-include="/path/page.html" data-include-selector=".fit-map"></div>
 * Used for the fit map on paper, so that it exists in one place only.
 */
async function include(slot) {
  try {
    const response = await fetch(slot.dataset.include);
    if (!response.ok) throw new Error(String(response.status));
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const part = page.querySelector(slot.dataset.includeSelector);
    if (part) slot.appendChild(document.importNode(part, true));
    else slot.remove();
  } catch (err) {
    console.error('Could not include ' + slot.dataset.include + ':', err);
    slot.remove();
  }
}

async function render() {
  const target = document.querySelector('[data-sheets]');
  const index = document.querySelector('[data-sheet-index]');
  const source = document.getElementById('sheet-selection');
  if (!target || !source) return;

  let selection;
  try {
    selection = JSON.parse(source.textContent);
  } catch (err) {
    target.replaceChildren(el('p', 'sheets-error', { role: 'alert', text: 'The project selection could not be read.' }));
    console.error('sheet-selection is not valid JSON:', err);
    return;
  }

  const sheets = document.createDocumentFragment();
  const entries = document.createDocumentFragment();
  let position = 0;

  for (const entry of selection) {
    const source = projectData[entry.id];
    if (!source) {
      console.error(`Unknown project id in sheet-selection: ${entry.id}`);
      continue;
    }
    const project = { ...source, ...entry.text };
    sheets.appendChild(sheet(entry, project, position));
    entries.appendChild(el('li', '', {}, [
      el('a', '', { href: `#${entry.id}`, text: project.title })
    ]));
    position++;
  }

  target.replaceChildren(sheets);
  if (index) index.replaceChildren(entries);

  const total = document.querySelector('[data-project-total]');
  if (total) total.textContent = String(Object.keys(projectData).length);

  // A link such as portfolio.html#ifc-sql arrives before the sheets exist.
  if (location.hash.length > 1) {
    const linked = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (linked) linked.scrollIntoView();
  }

  await Promise.all(Array.from(document.querySelectorAll('[data-include]'), include));

  document.documentElement.dataset.sheets = 'ready';
}

render();

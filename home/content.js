// The one source of the homepage's text and picks (spec sections 5.1 and 9).
// Project text comes from cv/project-data.js, photo titles from projects.json.

export const SITE = {
  name: 'Kees Leemeijer',
  title: 'Kees Leemeijer | Photography, websites and tools',
  description: 'Kees Leemeijer, computational design and fabrication engineer in Rotterdam. My photographs, the websites and tools I built, and how I work with AI.',
  cv: '/cv/',
  url: 'https://keesleemeijer.com/',
};

export const HOME = {
  kicker: 'Rotterdam',
  heading: 'Kees Leemeijer',
  text: 'Computational design and fabrication engineer. On this site: my photographs, the websites and tools I built, and how I work with AI.',
  aboutPill: 'About me',
  portrait: 'images/Portraits/Kees-Leemeijer-480w.webp',
};

export const BRANCHES = [
  {
    id: 'photography',
    label: 'Photography',
    short: 'Photography',   // the trail's label (spec 6)
    sub: 'Birds, events, products, portraits, lifestyle',
    next: ['contact'],
  },
  {
    id: 'tools',
    label: 'Tools',
    short: 'Tools',
    sub: 'AI agents, plugins, web apps and engineering tools',
    next: ['contact'],
    projects: ['print-board', 'ifc-sql', 'agentic-mesh-audit', 'vasecreator-codesign',
      'vertico-slicer', 'evapmargin', 'dc2026-guide', 'parametric-bench-configurator'],
  },
  {
    id: 'websites',
    label: 'Websites',
    short: 'Websites',
    sub: 'Brands and websites, for clients and my own projects',
    next: ['website'],
    projects: ['burnout-help', 'l2-photography', 'bl-sprinkler-inspecties', 'vasecreator-web-platform'],
    layout: 'index',   // numbered rows and one window (home/index-view.js), not the mosaic
  },
  {
    id: 'about',
    label: 'About me',
    short: 'About me',
    sub: 'Who I am, my CV, how to reach me',
    next: ['contact', 'cv'],
    about: {
      kicker: 'About me',
      heading: 'Kees Leemeijer',
      text: 'I solve what separates a design from a built structure. Trained as a building engineer at TU Delft, I have spent six years at Vertico taking robotic fabrication projects from first conversation to delivery. Outside Vertico I photograph and build websites.',
    },
    portrait: 'images/Portraits/Kees-Leemeijer-1024w.webp',
  },
];

export const NEXT = {
  contact: { label: 'Contact', mail: true },
  website: { label: 'Ask me about a website', mail: true },
  cv: { label: 'Read my CV', href: '/cv/' },
};

// The loader's four ways in. `quote` shows under the row once the bird lands on that choice.
export const LOADER = [
  {
    id: 'photography',
    quote: 'Most of what is worth seeing goes unnoticed. A picture gives it the time to be seen.',
    photos: [
      { src: 'images/L2/Birds/P1-European_Robin.webp', focus: [0.57, 0.38] },
      { src: 'images/L2/Portraits/T1-Portraits_I.webp', focus: [0.55, 0.46] },
      { src: 'images/L2/Lifestyle/L7-Lifestyle_II.webp', focus: [0.48, 0.38] },
    ],
  },
  {
    id: 'tools',
    quote: 'You can outsource your thinking, but never your understanding. When answers are everywhere, asking the right question becomes everything.',
    projects: [
      { key: 'print-board', focus: [0.3, 0.45] },
      { key: 'ifc-sql', focus: [0.36, 0.55] },
      { key: 'vasecreator-codesign', focus: [0.62, 0.5] },
    ],
  },
  {
    id: 'websites',
    quote: 'Seeing is the shortest way to understanding. Build the right view, and the data starts to explain itself.',
    projects: [
      { key: 'l2-photography', focus: [0.47, 0.45] },
      { key: 'bl-sprinkler-inspecties', focus: [0.3, 0.4] },
      { key: 'burnout-help', focus: [0.33, 0.35] },
    ],
  },
  {
    id: 'about',
    quote: 'Every project starts with a question I could not let go of.',
    pictures: [
      { src: 'images/Portraits/Kees-Leemeijer-1024w.webp', caption: 'Kees Leemeijer', focus: [0.5, 0.3] },
    ],
  },
];

// Project-data cover paths whose .jpg still exists (the GIF itself is heavy).
export const STILLS = [
  'images/vertico-slicer_toolpath-simulation.gif',
  'images/vasecreator-web-platform_ui-render.gif',
];

// Project pages that show their cover's still, not its GIF (Websites index design, section 7).
// Vertico Slicer keeps its toolpath GIF.
export const STILL_PAGES = ['vasecreator-web-platform'];

// What the Websites window does while the pointer rests on a site (Websites index design, 3.4):
// `glide` down a full-page capture (a path in cv/), or `steps` through the first pictures of its
// gallery. Any other site drifts, as the tiles do.
export const WINDOW = {
  'burnout-help': { glide: 'images/burnout-help_full.webp' },
  'l2-photography': { steps: 4 },
  'bl-sprinkler-inspecties': { glide: 'images/bl-sprinkler_full.webp' },
};

export const UI = {
  explore: 'Explore',
  themes: 'Themes',
  projects: 'Projects',
  next: 'Next',
  all: 'All',
  home: 'Home',                          // the K's label on the other views, where it links to Home
  cv: 'CV',
  fullScreen: 'Full screen (F)',
  visit: 'Visit the site',
  code: 'Read the code',
  close: 'Close',
  previous: 'Previous',
  nextPhoto: 'Next',
  path: 'Path',
  index: { no: 'No', site: 'Website', year: 'Year' },   // the Websites list's header
  // The loader's question: the first time, and on a reopen (history trail spec 7). The dashed pill
  // and the K on Home name the question the loader will ask.
  ask: { first: 'What brings you here?', next: 'What do you want to see next?' },
  trail: { label: 'History', earlier: 'Earlier pages', back: 'Back to' },
};

// The CV's two pages in the history (cv-history spec 7): the short label and the full name.
export const PAGES = {
  cv: { label: 'CV', name: 'CV' },
  portfolio: { label: 'Portfolio', name: 'Portfolio' },
};

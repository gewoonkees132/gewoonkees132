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
    layout: 'about',   // the essay in a box inside the drawing (home/about-view.js), not the mosaic
    // Kees's settled text (docs/superpowers/specs/2026-12-09-about-page-experience-design.md, 5.11): word for word.
    about: {
      kicker: 'About me',
      heading: 'Kees Leemeijer',
      alt: 'Portrait of Kees Leemeijer',
      chapters: [
        { label: 'Civil engineering', text: 'I started with civil engineering at TU Delft, and was amazed by the fact that so many smart people would come up with the same solutions (ULS and SLS: 1). The optimal answer was already defined. I didn\'t finish my first year, and switched to architecture.' },
        { label: 'Architecture', text: 'In architecture, you deal with "wicked problems", where the brief is only a starting point, and the questions you ask yourself, the client, and where you question the brief, shape the outcome. It was about looking for the right question, about understanding the need.' },
        { label: 'Sustainability', text: 'Motivated by sustainability, I contributed to and built a massive open online course at TU Delft, to make housing sustainable. Seven years later, people still follow the same course, and every year it helps them make sustainable choices. I am still proud of that.' },
        { label: '3D concrete printing, software, AI', text: 'I kept moving on to the next field: 3D concrete printing, software, AI. The goal was a search for meaning, often related to architecture and people. When I want answers quickly, I often get a correct answer to the wrong question. I think we all do.' },
        { label: 'Times of transition', text: 'We are in times of transition, where predicting the future is almost impossible. In unpredictability, we often think short term, while taking a step back and reviewing how we are doing becomes most important. When anything can be built, the question becomes what is worth building, and what stands the test of time. I often wonder if the emergence of intelligence, at the trade-off of electricity, is the right sensible path, and potentially a sustainable path forward.' },
        { label: 'Reversible', text: 'Some changes are reversible, some are not, as they are outside of our influence. We might long for the past, but going back might not be possible anymore.', big: true },
        { label: 'Bird photography', text: 'I kitesurf, play padel, and do photography. Especially bird photography is for me a personal battle, between perfection and efficiency. I like to do things well, and to do them efficiently. In the case of working with birds, the two sometimes cannot coincide. The decisions we make then are even more important: birds don\'t wait for you, you wait for the birds.' },
        { label: 'Together', text: 'This is also what I aim to do, in my personal life too: fly in search of a goal, and find the right time, person, or place to achieve it. I want to move forward together with others.', big: true },
      ],
      ask: {
        label: 'One ask',
        lead: 'In the future, there might be blogs here, stating my questions. For now, I only have one ask:',
        question: 'What\'s your question?',
        button: 'Contact me',
      },
      // The mail Contact me opens (the copy doc's iteration 18); the body's lines, joined with line breaks at use.
      mail: { subject: 'My question', body: ['Hi Kees,', '', 'My question:', ''] },
    },
    // The head-and-shoulders crop (tools/crop-portrait.py); focus is its object-position, the face.
    portrait: 'images/Portraits/Kees-Leemeijer_head.webp',
    focus: [0.5, 0.4],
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
      { src: 'images/Portraits/Kees-Leemeijer_head-1024w.webp', caption: 'Kees Leemeijer', focus: [0.5, 0.4] },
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
  about: { chapters: 'Chapters', next: 'Next chapter' },  // About: the steps' aria-labels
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

// Asset paths and data loading. The pure helpers also run under node (tests).

import { STILLS } from './content.js';

const enc = (path) => path.split('/').map(encodeURIComponent).join('/');

export function slug(s) {
  return String(s).toLowerCase();
}

// Photo from projects.json ("images/L2/Birds/X.webp"); w inserts the width suffix.
export function photoSrc(src, w) {
  const path = w ? src.replace(/\.webp$/, `-${w}w.webp`) : src;
  return '/' + enc(path);
}

// Project picture from cv/project-data.js (paths are relative to /cv/).
export function projectSrc(src) {
  return '/cv/' + enc(src);
}

// The .jpg still of a heavy GIF cover; other paths come back unchanged.
export function stillOf(src) {
  return STILLS.includes(src) ? src.replace(/\.gif$/, '.jpg') : src;
}

// Identity of a picture across variants: no origin, query, or -<n>w suffix.
export function baseOf(url) {
  let path = String(url).replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '').replace(/[?#].*$/, '').replace(/^\/+/, '');
  path = path.replace(/-\d+w(\.[a-z0-9]+)$/i, '$1');
  try { return decodeURIComponent(path); } catch { return path; }
}

// "Print Board: AI-built Print Review" -> "Print Board". Keep the whole title
// when the part after ": " is 14 characters or fewer.
export function shortTitle(title) {
  const i = title.indexOf(': ');
  if (i < 0) return title;
  return title.slice(i + 2).length <= 14 ? title : title.slice(0, i);
}

export async function loadData() {
  const [photos, mod] = await Promise.all([
    fetch('/projects.json').then((r) => r.json()),
    import('/cv/project-data.js'),
  ]);
  return { photos, projects: mod.projectData };
}

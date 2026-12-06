// The first-visit flag (spec 7): the loader opens on its own only on a first visit to the bare
// homepage. Storage that throws (blocked, private mode) counts as a first visit.
// index.html's head script inlines the same key and rule; home/test/visit.test.mjs keeps them in step.

export const KEY = 'kl-loader-seen';
const HOME = ['', '#', '#/'];   // the hashes that count as Home

// The bare homepage: no hash, or an empty one.
export function isHome(hash) {
  return HOME.includes(String(hash ?? ''));
}

export function isFirstVisit(hash, storage) {
  if (!isHome(hash)) return false;
  try { return storage.getItem(KEY) == null; } catch { return true; }
}

export function markSeen(storage) {
  try { storage.setItem(KEY, '1'); } catch { /* blocked: every visit is a first visit */ }
}

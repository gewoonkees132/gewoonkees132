// Mosaic layout: eight tiles to a screen, and spatial arrow-key movement.

export const PATTERNS = {
  1: ['s64'],
  2: ['s34', 's34'],
  3: ['s34', 's32', 's32'],
  4: ['s24', 's24', 's22', 's22'],
  5: ['s24', 's22', 's22', 's22', 's22'],
  6: ['s24', 's22', 's22', 's22', 's21', 's21'],
  7: ['s24', 's22', 's22', 's21', 's21', 's21', 's21'],
  8: ['s24', 's22', 's21', 's21', 's21', 's21', 's21', 's21'],
};

// `pattern`: a view's own classes for a single screen, in place of PATTERNS (Home).
export function screens(tiles, pattern = null) {
  if (pattern && pattern.length === tiles.length && tiles.length <= 8) return [tiles.map((tile, i) => ({ tile, cls: pattern[i] }))];
  const out = [];
  for (let s = 0; s < tiles.length; s += 8) {
    const chunk = tiles.slice(s, s + 8);
    out.push(chunk.map((tile, i) => ({ tile, cls: PATTERNS[chunk.length][i] })));
  }
  return out;
}

// Index of the best tile from `from` in the key's direction, or -1.
export function nearest(rects, from, key) {
  const f = rects[from];
  if (!f) return -1;
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  const horizontal = key === 'ArrowLeft' || key === 'ArrowRight';
  let best = -1, score = Infinity;
  rects.forEach((q, i) => {
    if (i === from) return;
    const dx = q.x + q.w / 2 - cx, dy = q.y + q.h / 2 - cy;
    const ok = key === 'ArrowRight' ? dx > 8 : key === 'ArrowLeft' ? dx < -8
      : key === 'ArrowDown' ? dy > 8 : key === 'ArrowUp' ? dy < -8 : false;
    if (!ok) return;
    const s = (horizontal ? Math.abs(dx) : Math.abs(dy)) + 2 * (horizontal ? Math.abs(dy) : Math.abs(dx));
    if (s < score) { score = s; best = i; }
  });
  return best;
}

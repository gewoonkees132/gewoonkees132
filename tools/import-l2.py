"""Bring the Photography branch in line with L2. Photography (docs/superpowers/specs/2026-12-06-photography-l2-design.md, section 5).

Reads L2 through git from the Bird-portfolio repo's origin/main (never its working folder, which may sit on
another branch), and writes:
  images/L2/<Collection>/<file>.webp       L2's own file, byte for byte
  images/L2/<Collection>/<file>-<w>w.webp  the width variants this site uses (never wider than the original)
  images/L2/focus.json                     focal points by file name; new photos get [0.5, 0.5]
  projects.json                            the photo list, in L2's order

Run from anywhere:  python tools/import-l2.py [--l2 PATH] [--ref origin/main] [--no-fetch] [--force]
                    python tools/import-l2.py --seed-focus .superpowers/photo/data.js   (adds missing focal points)
Re-runnable: photos whose bytes did not change are not encoded again.
"""

import argparse
import io
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'images' / 'L2'
FOCUS = OUT / 'focus.json'
PROJECTS = ROOT / 'projects.json'
DEFAULT_L2 = Path.home() / 'OneDrive' / 'Documents' / 'GitHub' / 'Bird-portfolio'
WIDTHS = (240, 320, 480, 768, 1024, 1440, 1920)
QUALITY = 98   # matches the old variants (images/Animals/...-768w.webp re-encodes closest at 98)
# L2's collections in its own order, with the site's names.
COLLECTIONS = (('SPECIES', 'Birds'), ('EVENTS', 'Events'), ('PRODUCTS', 'Products'),
               ('PORTRAITS', 'Portraits'), ('LIFESTYLE', 'Lifestyle'))


def git(repo, *args, binary=False):
    out = subprocess.run(['git', '-C', str(repo), *args], capture_output=True, check=True)
    return out.stdout if binary else out.stdout.decode('utf-8')


# ---------- reading app.js ----------
STRING = r"""'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*\""""


def js_string(lit):
    """The value of a JS string literal ('...' or "...")."""
    body, out, i = lit[1:-1], [], 0
    simple = {'n': '\n', 't': '\t', 'r': '\r', '0': '\0', 'b': '\b', 'f': '\f', 'v': '\v'}
    while i < len(body):
        c = body[i]
        if c != '\\':
            out.append(c); i += 1; continue
        n = body[i + 1]
        if n == 'u' and body[i + 2] == '{':
            j = body.index('}', i); out.append(chr(int(body[i + 3:j], 16))); i = j + 1
        elif n == 'u':
            out.append(chr(int(body[i + 2:i + 6], 16))); i += 6
        elif n == 'x':
            out.append(chr(int(body[i + 2:i + 4], 16))); i += 4
        else:
            out.append(simple.get(n, n)); i += 2
    return ''.join(out)


def skip_to_end(src, i, close):
    """Index just past the bracket that closes the one before i, skipping strings and comments."""
    depth, opens = 1, {']': '[', '}': '{', ')': '('}[close]
    while depth:
        c = src[i]
        if c in '\'"`':
            q, i = c, i + 1
            while src[i] != q:
                i += 2 if src[i] == '\\' else 1
        elif src.startswith('//', i):
            i = src.index('\n', i)
        elif src.startswith('/*', i):
            i = src.index('*/', i) + 1
        elif c == opens:
            depth += 1
        elif c == close:
            depth -= 1
        i += 1
    return i


def objects(src, name):
    """The top-level { ... } items of `const NAME = [ ... ];` in app.js, as text."""
    m = re.search(r'\bconst\s+' + name + r'\s*=\s*\[', src)
    if not m:
        sys.exit(f'app.js has no {name} array')
    start, end = m.end(), skip_to_end(src, m.end(), ']')
    body, items, i = src[start:end - 1], [], 0
    while i < len(body):
        c = body[i]
        if c == '{':
            j = skip_to_end(body, i + 1, '}'); items.append(body[i:j]); i = j
        elif body.startswith('//', i):
            i = body.index('\n', i)
        elif body.startswith('/*', i):
            i = body.index('*/', i) + 2
        else:
            i += 1
    return items


def field(text, key, pattern):
    m = re.search(r'\b' + key + r'\s*:\s*(' + pattern + ')', text)
    return m.group(1) if m else None


def read_l2(repo, ref):
    src = git(repo, 'show', f'{ref}:public/app.js')
    photos = []
    for const, coll in COLLECTIONS:
        items = []
        for text in objects(src, const):
            pid, image = field(text, 'id', r'\d+'), re.search(r"\bimage\s*:\s*F\(\s*(" + STRING + r")\s*\)", text)
            if not pid or not image:
                sys.exit(f'{const}: an item without id or image: {text[:80]}')
            items.append({
                'id': int(pid), 'category': coll,
                'title': js_string(field(text, 'vernacular', STRING) or "''"),
                'sub': js_string(field(text, 'latin', STRING) or "''"),
                'file': 'public/files/' + js_string(image.group(1)),
            })
        photos += sorted(items, key=lambda p: p['id'])
    return photos


# ---------- focal points ----------
def seed_focus(path, focus):
    """Missing focal points from the review page's data.js (window.PHOTOS = [{ name, f: [x, y] }])."""
    text = Path(path).read_text(encoding='utf-8')
    arr = json.loads(text[text.index('['):text.rindex(']') + 1])
    added = 0
    for p in arr:
        name = p['name'] + '.webp'
        if name not in focus:
            focus[name] = [round(float(p['f'][0]), 3), round(float(p['f'][1]), 3)]; added += 1
    return added


# ---------- images ----------
def variant(path, w):
    return path.with_name(f'{path.stem}-{w}w{path.suffix}')


def write_variants(data, dest):
    im = Image.open(io.BytesIO(data))
    im.load()
    rgb = im.convert('RGB')
    for w in WIDTHS:
        tw = min(w, rgb.width)
        th = round(rgb.height * tw / rgb.width)
        out = rgb if tw == rgb.width else rgb.resize((tw, th), Image.LANCZOS)
        out.save(variant(dest, w), 'WEBP', quality=QUALITY, method=6)
    return im.size


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--l2', default=str(DEFAULT_L2), help='the Bird-portfolio repository')
    ap.add_argument('--ref', default='origin/main', help='the L2 commit to read (default origin/main)')
    ap.add_argument('--no-fetch', action='store_true', help='do not git fetch first')
    ap.add_argument('--force', action='store_true', help='write even when fewer than half the photos remain')
    ap.add_argument('--seed-focus', help='a data.js with window.PHOTOS focal points, for photos without one')
    args = ap.parse_args()
    repo = Path(args.l2)

    if not args.no_fetch:
        try:
            git(repo, 'fetch', '--quiet', 'origin')
        except subprocess.CalledProcessError as e:
            print('git fetch failed; reading the last fetched', args.ref, '\n ', e.stderr.decode().strip())
    l2 = read_l2(repo, args.ref)
    if not l2:
        sys.exit('L2 has no photos; nothing written')

    # What the site has now: the originals under images/L2.
    have = {p for p in OUT.glob('*/*.webp') if not re.search(r'-\d+w\.webp$', p.name)}
    want = {OUT / p['category'] / Path(p['file']).name: p for p in l2}
    removed = sorted(have - set(want))
    if have and len(have) - len(removed) < len(have) / 2 and not args.force:
        sys.exit(f'Only {len(have) - len(removed)} of {len(have)} photos would remain. Nothing written; '
                 'check --l2 and --ref, or run again with --force.')

    focus = json.loads(FOCUS.read_text(encoding='utf-8')) if FOCUS.exists() else {}
    if args.seed_focus:
        print(f'focal points seeded: {seed_focus(args.seed_focus, focus)}')

    added, encoded, missing, out = [], [], [], []
    for dest, p in want.items():
        data = git(repo, 'cat-file', 'blob', f"{args.ref}:{p['file']}", binary=True)
        same = dest.exists() and dest.read_bytes() == data and all(variant(dest, w).exists() for w in WIDTHS)
        if not dest.exists():
            added.append(dest)
        if same:
            w, h = Image.open(dest).size
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            w, h = write_variants(data, dest)
            encoded.append(dest)
        if dest.name not in focus:
            missing.append(dest.name)
        f = focus.get(dest.name, [0.5, 0.5])
        out.append({'src': dest.relative_to(ROOT).as_posix(), 'category': p['category'], 'title': p['title'],
                    'sub': p['sub'], 'w': w, 'h': h, 'focus': f})

    for old in removed:
        for f in [old, *(variant(old, w) for w in WIDTHS)]:
            f.unlink(missing_ok=True)
    for d in OUT.glob('*/'):
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()
    names = {d.name for d in want}
    focus = {k: v for k, v in focus.items() if k in names}

    OUT.mkdir(parents=True, exist_ok=True)
    FOCUS.write_text(json.dumps(dict(sorted(focus.items(), key=lambda kv: kv[0])), indent=1) + '\n', encoding='utf-8')
    lines = ',\n'.join('  ' + json.dumps(o, ensure_ascii=False) for o in out)
    PROJECTS.write_text('[\n' + lines + '\n]\n', encoding='utf-8')

    rel = lambda ps: ', '.join(p.name for p in ps) or 'none'
    print(f'L2 {args.ref}: {len(out)} photos (' + ', '.join(
        f'{c} {sum(o["category"] == c for o in out)}' for _, c in COLLECTIONS) + ')')
    print(f'added: {rel(added)}')
    print(f'removed: {rel(removed)}')
    print(f're-encoded: {len(encoded)}; unchanged: {len(out) - len(encoded)}')
    if missing:
        print('no focal point yet (set in images/L2/focus.json, then run again): ' + ', '.join(missing))


if __name__ == '__main__':
    main()

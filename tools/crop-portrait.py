"""The About page's portrait (docs/superpowers/specs/2026-12-09-about-page-experience-design.md, 5.2 and 5.10).

The frame beside the name shows a head-and-shoulders crop at 4:5, and the loader's About pick lands in that frame on
its own crop (object-fit: cover), which cannot zoom. So the crop is a file of its own:

  images/Portraits/Kees-Leemeijer_head.webp         the crop at full size (1468 x 1835)
  images/Portraits/Kees-Leemeijer_head-<w>w.webp    the widths the page and the loader use

The box is the approved mockup's, given at the 480 x 720 size (x 73 to 417, y 90 to 520) and scaled to the
2048 x 3072 original. WebP quality 98, as tools/import-l2.py writes the site's photos.

Run from the repository root: python -I tools/crop-portrait.py
"""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'images' / 'Portraits' / 'Kees-Leemeijer.webp'
OUT = ROOT / 'images' / 'Portraits' / 'Kees-Leemeijer_head'
BOX_AT_480 = (73, 90, 417, 520)
WIDTHS = (240, 320, 480, 768, 1024)
QUALITY = 98


def main():
    im = Image.open(SRC).convert('RGB')
    k = im.width / 480
    box = tuple(round(v * k) for v in BOX_AT_480)
    head = im.crop(box)
    head.save(f'{OUT}.webp', 'WEBP', quality=QUALITY, method=6)
    print(f'{OUT.name}.webp', head.size, 'from', box)
    for w in WIDTHS:
        h = round(w * head.height / head.width)
        head.resize((w, h), Image.LANCZOS).save(f'{OUT}-{w}w.webp', 'WEBP', quality=QUALITY, method=6)
        print(f'{OUT.name}-{w}w.webp', (w, h))


if __name__ == '__main__':
    main()

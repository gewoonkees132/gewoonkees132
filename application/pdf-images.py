"""Stores the images of a PDF that Edge printed as JPEG, in place.

Edge keeps WebP and PNG images lossless in a PDF: the FHNW portfolio came to
8.6 MB that way, 4 MB of it one photo. As JPEG at 250 ppi it is about 2 MB,
with the same pages and links. Images above the target resolution are scaled
down to it. The file is replaced only when it gets smaller and keeps its page
and link count.

    py -3 application/pdf-images.py <file.pdf> [ppi] [quality]

Defaults: 250 ppi, JPEG quality 85. Needs PyMuPDF (py -3 -m pip install
pymupdf). build-pdfs.ps1 runs it on each portfolio.
"""

import os
import sys

try:
    import pymupdf
except ImportError:  # PyMuPDF before 1.24 is imported as fitz
    import fitz as pymupdf


def counts(doc):
    return doc.page_count, sum(len(page.get_links()) for page in doc)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    path = sys.argv[1]
    ppi = int(sys.argv[2]) if len(sys.argv) > 2 else 250
    quality = int(sys.argv[3]) if len(sys.argv) > 3 else 85
    before = os.path.getsize(path)
    temp = path + '.images.tmp'

    doc = pymupdf.open(path)
    expected = counts(doc)
    doc.rewrite_images(dpi_threshold=ppi + 20, dpi_target=ppi, quality=quality, lossy=True, lossless=True)
    doc.save(temp, garbage=3, deflate=True)
    doc.close()

    check = pymupdf.open(temp)
    found = counts(check)
    check.close()
    after = os.path.getsize(temp)
    if found != expected:
        os.remove(temp)
        sys.exit(f'{path}: the new file has {found[0]} pages and {found[1]} links, '
                 f'not {expected[0]} and {expected[1]}; kept the original.')
    if after >= before:
        os.remove(temp)
        print(f'{before / 1048576:.2f} MB, kept: JPEG images would not make it smaller')
        return
    os.replace(temp, path)
    print(f'{before / 1048576:.2f} MB to {after / 1048576:.2f} MB (images as JPEG, {ppi} ppi)')


if __name__ == '__main__':
    main()

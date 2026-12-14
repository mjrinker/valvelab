#!/usr/bin/env python3
"""Overlay a coordinate grid on a rendered page so positions can be read in inches.

  pdftoppm -r 100 -png -f 2 -l 2 "source.pdf" /tmp/page        # render page 2 at 100 dpi
  python3 -I scripts/grid.py /tmp/page-2.png /tmp/grid.png --dpi 100 [--crop 5,3,12,8] [--step 0.25] [--zoom 1.5]

Coordinates are inches from the page's top-left corner at the given dpi.
Thin lines every --step inches, thicker labelled lines every inch.
--crop x0,y0,x1,y1 (inches) to zoom in on a region; labels stay in page inches.
"""
import argparse
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--dpi", type=float, default=100)
ap.add_argument("--step", type=float, default=0.25)
ap.add_argument("--crop", type=str, default=None)
ap.add_argument("--zoom", type=float, default=1.0)
a = ap.parse_args()

im = Image.open(a.src).convert("RGB")
x0 = y0 = 0.0
if a.crop:
    x0, y0, x1, y1 = [float(v) for v in a.crop.split(",")]
    im = im.crop((int(x0 * a.dpi), int(y0 * a.dpi), int(x1 * a.dpi), int(y1 * a.dpi)))
if a.zoom != 1:
    im = im.resize((int(im.width * a.zoom), int(im.height * a.zoom)), Image.LANCZOS)
ppi = a.dpi * a.zoom
d = ImageDraw.Draw(im, "RGBA")
w, h = im.size

def lines(start, extent, horizontal):
    k = 0
    v = (int(start / a.step) + 1) * a.step if start % a.step else start
    while (v - start) * ppi <= extent:
        p = (v - start) * ppi
        whole = abs(v - round(v)) < 1e-6
        half = abs(v * 2 - round(v * 2)) < 1e-6
        col = (220, 0, 0, 170) if whole else (0, 90, 255, 110) if half else (0, 160, 0, 70)
        width = 2 if whole else 1
        if horizontal:
            d.line([(0, p), (w, p)], fill=col, width=width)
            if whole or half:
                d.text((2, p + 1), f"{v:g}", fill=(200, 0, 0, 255))
        else:
            d.line([(p, 0), (p, h)], fill=col, width=width)
            if whole or half:
                d.text((p + 2, 2), f"{v:g}", fill=(200, 0, 0, 255))
        v = round(v + a.step, 6)
        k += 1
        if k > 2000:
            break

lines(x0, w, horizontal=False)
lines(y0, h, horizontal=True)
im.save(a.out)
print(f"{a.out}: {w}x{h}px, {ppi:g} px per inch, origin ({x0:g}, {y0:g}) in")

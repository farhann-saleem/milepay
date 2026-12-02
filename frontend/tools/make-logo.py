"""Build public/milepay/logo.svg: a lock mark + "MilePay" in Cal Sans, as outlines.

Run with a Python that has fonttools + brotli:  python tools/make-logo.py
Outlines (not <text>) so the logo also works as a CSS mask image, like cal.com's.
"""
import os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

HERE = os.path.dirname(os.path.abspath(__file__))
FONT = os.path.join(HERE, "..", "src", "app", "CalSansVF.woff2")
OUT = os.path.join(HERE, "..", "public", "milepay", "logo.svg")
TEXT = "MilePay"
HEIGHT = 22            # same box height as cal.com's logo
COLOR = "#292929"

font = instantiateVariableFont(TTFont(FONT), {"wght": 600, "opsz": 32, "GEOM": 25, "YTAS": 1440, "SHRP": 0})
cmap, gs, hmtx = font.getBestCmap(), font.getGlyphSet(), font["hmtx"]

# measure the text ink bounds in font units
x, glyphs = 0, []
for ch in TEXT:
    g = cmap[ord(ch)]
    glyphs.append((g, x))
    x += hmtx[g][0] - 30          # slightly tighter tracking, like a logotype
bp = BoundsPen(gs)
for g, gx in glyphs:
    gs[g].draw(TransformPen(bp, (1, 0, 0, 1, gx, 0)))
xmin, ymin, xmax, ymax = bp.bounds
scale = HEIGHT / (ymax - ymin)
cap = ymax * scale            # cap height in px (top of M to baseline)
mk = cap / 21.4               # the lock path spans y 0.6..22, scale it to cap height

# lock mark, drawn in a 22x22 box, then the wordmark after a gap
mark = (
    '<path fill-rule="evenodd" d="M6 9V6.6a5 5 0 0 1 10 0V9h.6A2.4 2.4 0 0 1 19 11.4v8.2A2.4 2.4 0 0 1 16.6 22H5.4'
    'A2.4 2.4 0 0 1 3 19.6v-8.2A2.4 2.4 0 0 1 5.4 9H6Zm2.6 0h4.8V6.6a2.4 2.4 0 0 0-4.8 0V9Zm2.4 4.2a1.6 1.6 0 0 0-.9 2.92'
    'V18a.9.9 0 0 0 1.8 0v-1.88A1.6 1.6 0 0 0 11 13.2Z"/>'
)
gap = 7 * mk / 1.0
mark = f'<g transform="translate(0 {-0.6 * mk:.3f}) scale({mk:.4f})">{mark}</g>'
pen = SVGPathPen(gs)
for g, gx in glyphs:
    # flip y, move ink box to (22 + gap, 0)
    gs[g].draw(TransformPen(pen, (scale, 0, 0, -scale, 22 * mk + gap + (gx - xmin) * scale, ymax * scale)))
width = 22 * mk + gap + (xmax - xmin) * scale
svg = (f'<svg width="{width:.1f}" height="{HEIGHT}" viewBox="0 0 {width:.1f} {HEIGHT}" fill="{COLOR}" '
       f'xmlns="http://www.w3.org/2000/svg">{mark}<path d="{pen.getCommands()}"/></svg>\n')
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, "w").write(svg)
print("wrote", OUT, f"{width:.1f}x{HEIGHT}")

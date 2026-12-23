#!/usr/bin/env python3
"""Turns the brand's two fonts into plain triangles the Lens can build without importing anything: Assets/Scripts/Data/Letters.ts.

Lens Studio only gives a script a font that somebody has imported and assigned by hand. With the letters in the code, the words
look the same on the first run as they do on the website. Both fonts are free to use this way (SIL Open Font License).

    pip install fonttools brotli mapbox_earcut skia-pathops uharfbuzz
    python3 tools/scripts/letters.py          # reads family/node_modules/@fontsource-variable (npm ci in family first)
"""
import base64, struct, sys
from pathlib import Path

import mapbox_earcut, numpy as np, pathops, uharfbuzz as hb
from pathops import PathVerb
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
FONTS = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "family/node_modules/@fontsource-variable"
CHARS = "".join(chr(c) for c in range(32, 127)) + "’‘“”–…°·×"
SETS = [("GABARITO", "gabarito", 700, "Titles, numbers and buttons."), ("ATKINSON", "atkinson-hyperlegible-next", 600, "Everything else.")]
OFF = 1.6       # how far a straight line may stray from the curve, in thousandths of an em
KERN = 12       # pairs moved by less than this are left alone


def flatten(path):
    """The outlines as closed loops of points."""
    loops, now = [], []
    def close():
        loop = [(round(x), round(y)) for x, y in now]
        loop = [p for i, p in enumerate(loop) if p != loop[i - 1]]
        if len(loop) > 2:
            loops.append(loop)
        now.clear()
    for verb, pts in path:
        if verb == PathVerb.MOVE:
            now.append(pts[0])
        elif verb == PathVerb.LINE:
            now.append(pts[0])
        elif verb == PathVerb.QUAD:
            a, (c, e) = now[-1], pts
            bend = abs(a[0] - 2 * c[0] + e[0]) + abs(a[1] - 2 * c[1] + e[1])
            n = max(1, int(np.ceil(np.sqrt(bend / (4 * OFF)))))
            now.extend(tuple((1 - t) ** 2 * a[q] + 2 * t * (1 - t) * c[q] + t * t * e[q] for q in (0, 1)) for t in (k / n for k in range(1, n + 1)))
        elif verb == PathVerb.CLOSE:
            close()
        else:
            raise ValueError(verb)
    return loops


def area(loop):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1])) / 2


def inside(p, loop):
    hit = False
    for (x0, y0), (x1, y1) in zip(loop, loop[1:] + loop[:1]):
        if (y0 > p[1]) != (y1 > p[1]) and p[0] < (x1 - x0) * (p[1] - y0) / (y1 - y0) + x0:
            hit = not hit
    return hit


def glyph(gs, name):
    pen = DecomposingRecordingPen(gs)
    gs[name].draw(pen)
    path = pathops.Path()
    pen.replay(path.getPen(glyphSet=gs))
    path.simplify(fix_winding=True, keep_starting_points=False)
    loops = sorted(flatten(path), key=lambda l: -abs(area(l)))
    outer = [l for l in loops if sum(inside(l[0], o) for o in loops if o is not l) % 2 == 0]
    pts, tris = [], []
    for o in outer:
        holes = [h for h in loops if h not in outer and inside(h[0], o)]
        verts = [p for l in [o] + holes for p in l]
        ends = np.cumsum([len(l) for l in [o] + holes]).astype(np.uint32)
        t = mapbox_earcut.triangulate_float32(np.array(verts, dtype=np.float32), ends).reshape(-1, 3)
        for a, b, c in t.tolist():
            pa, pb, pc = verts[a], verts[b], verts[c]
            if (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]) < 0:
                b, c = c, b                                      # every triangle faces the reader
            tris += [len(pts) + a, len(pts) + b, len(pts) + c]
        pts += verts
    return pts, tris


out = ["// Made by tools/scripts/letters.py: don't edit. The letters of the brand's two fonts as triangles, so the Lens needs no font files.",
       "// Gabarito (The Gabarito Project Authors) and Atkinson Hyperlegible Next (Braille Institute of America), both under the SIL Open",
       "// Font License 1.1. Letters.ts reads them.", "",
       "export interface FontData {", "  /** Height of a capital, in thousandths of an em. */", "  cap: number;",
       "  /** Each letter: code, width, corners, triangles; then its corners (x, y) and triangles. */", "  letters: string;",
       "  /** Pairs that sit closer or further apart: two codes and the difference. */", "  pairs: string;", "}"]
for const, folder, weight, note in SETS:
    file = next((FONTS / folder / "files").glob("*-latin-wght-normal.woff2"))
    font = instantiateVariableFont(TTFont(file), {"wght": weight})
    ttf = Path("/tmp") / (folder + ".ttf")
    font.flavor = None
    font.save(ttf)
    font = TTFont(ttf)
    gs, cmap, blob = font.getGlyphSet(), font.getBestCmap(), b""
    have = [c for c in CHARS if ord(c) in cmap]
    corners = triangles = 0
    for c in have:
        name = cmap[ord(c)]
        pts, tris = glyph(gs, name)
        assert len(pts) < 65536
        corners += len(pts); triangles += len(tris) // 3
        blob += struct.pack("<4H", ord(c), round(gs[name].width), len(pts), len(tris) // 3)
        blob += b"".join(struct.pack("<2h", x, y) for x, y in pts)
        blob += struct.pack("<%d%s" % (len(tris), "B" if len(pts) < 256 else "H"), *tris)
    face = hb.Font(hb.Face(hb.Blob.from_file_path(str(ttf))))
    def width(s):
        b = hb.Buffer(); b.add_str(s); b.guess_segment_properties(); hb.shape(face, b, {"liga": False, "clig": False, "calt": False})
        return sum(p.x_advance for p in b.glyph_positions)
    one = {c: width(c) for c in have}
    pairs = b""
    for a in have:
        for b_ in have:
            k = width(a + b_) - one[a] - one[b_]
            if abs(k) >= KERN:
                pairs += struct.pack("<2Hh", ord(a), ord(b_), k)
    e = lambda b: base64.b64encode(b).decode()
    out += ["", "/** " + note + " */", "export const %s: FontData = {" % const, "  cap: %d," % font["OS/2"].sCapHeight, '  letters: "%s",' % e(blob), '  pairs: "%s",' % e(pairs), "};"]
    print(const, len(have), "letters,", corners, "corners,", triangles, "triangles,", len(pairs) // 6, "pairs,", len(e(blob)) + len(e(pairs)), "characters")
(ROOT / "Assets/Scripts/Data/Letters.ts").write_text("\n".join(out) + "\n", encoding="utf-8")

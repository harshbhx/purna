"""Turns the still-life renders (kit.py writes PNGs and kit.json) into the site's pictures, and writes web/src/lib/kit.ts.

    python3 scripts/brand/pictures.py <folder with the PNGs and kit.json>

Each one is saved twice, whole and at half size, as AVIF and as WebP for older browsers. kit.ts keeps the size of every file
and where the thing itself sits in it, without its shadow, so a page can place a mug by the mug.
"""
import json, sys
from pathlib import Path
from PIL import Image

src, web = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / "web"
out = web / "public/media/kit"
out.mkdir(parents=True, exist_ok=True)
kit = json.loads((src / "kit.json").read_text())["pictures"]
SCALE = {"berry": .5, "berry2": .5, "berry3": .5}          # rendered larger than any page shows them
USED = ["plate", "bowl", "berry", "berry2", "berry3", "mug", "glasses", "pills", "phone", "clock", "book", "drawing", "daisy"]      # what the pages show
for old in out.iterdir():
    old.unlink()
rows, total = [], 0
for name in USED:
    k = kit[name]
    im = Image.open(src / k["file"]).convert("RGBA")
    f = SCALE.get(name, 1)
    if f != 1:
        im = im.resize((round(im.width * f), round(im.height * f)), Image.LANCZOS)
    w, h = im.size
    # Colour under fully clear pixels is noise to the encoders.
    im = Image.composite(im, Image.new("RGBA", im.size, (0, 0, 0, 0)), im.getchannel("A").point(lambda a: 255 if a else 0))
    for part, pic in (("", im), ("-half", im.resize((round(w / 2), round(h / 2)), Image.LANCZOS))):
        pic.save(out / f"{name}{part}.avif", quality=62, speed=3)
        pic.save(out / f"{name}{part}.webp", quality=80, alpha_quality=90, method=6)
        total += (out / f"{name}{part}.avif").stat().st_size
    rows.append(f"  {name}: {{ size: [{w}, {h}], box: [{', '.join(str(round(v * f)) for v in k['bbox'])}] }},")
(web / "src/lib/kit.ts").write_text(f"""// The still-life pictures: things from a breakfast table, seen from above in the same light (it comes from the left), each
// cut out so it can stand on any colour. Rendered in Blender by scripts/brand/kit.py; this file is written by
// scripts/brand/pictures.py. `size` is the file's, `box` is the thing itself: left, top, right, bottom, without its shadow.
export const KIT = {{
{chr(10).join(rows)}
}} as const satisfies Record<string, {{ size: readonly [number, number]; box: readonly [number, number, number, number] }}>;
export type KitName = keyof typeof KIT;
""")
print(f"{len(rows)} pictures, {total // 1024} KB as AVIF")

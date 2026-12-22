"""The pictures of the film at the top of the home page, from the renders to web/public/media/story/.

    python3 scripts/brand/story.py <turn folder> <home folder>

The turn folder (kit.py --only turn) has turn-000.png to turn-180.png, eat-1.png to eat-8.png, and three sharp ones for when
the plate is at rest; the home folder (home.py) has table.png and home.png. Every plate picture is 46 cm square round the
middle of the plate, so the page only has to turn, scale and cross-fade them. `-s` is for phones: smaller.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

turn, home = Path(sys.argv[1]), Path(sys.argv[2])
out = Path(__file__).resolve().parents[2] / "web/public/media/story"
out.mkdir(parents=True, exist_ok=True)
for old in out.iterdir():
    old.unlink()
total, SPEED = {"": 0, "-s": 0}, int(sys.argv[3]) if len(sys.argv) > 3 else 4

def save(im, name, size, part="", q=(56, 76)):
    clear = im.mode == "RGBA"
    im = im.resize((size, size), Image.LANCZOS) if im.width != size else im
    if clear:                                              # colour under fully clear pixels is noise to the encoders
        im = Image.composite(im, Image.new("RGBA", im.size, (0, 0, 0, 0)), im.getchannel("A").point(lambda a: 255 if a else 0))
    im.save(out / f"{name}{part}.avif", quality=q[0], speed=SPEED)
    im.save(out / f"{name}{part}.webp", quality=q[1], method=6)
    total[part] += (out / f"{name}{part}.avif").stat().st_size

for a in range(30, 180, 30):
    im = Image.open(turn / f"turn-{a:03}.png").convert("RGBA")
    save(im, f"t{a:03}", 1012); save(im, f"t{a:03}", 680, "-s", (52, 72))
for k in (2, 4, 6):
    im = Image.open(turn / f"eat-{k}.png").convert("RGBA")
    save(im, f"e{k}", 1012); save(im, f"e{k}", 680, "-s", (52, 72))
for src, name in (("turn-000-full", "rest"), ("turn-180-full", "turned"), ("eat-8-full", "clean")):
    im = Image.open(turn / f"{src}.png").convert("RGBA")
    save(im, name, 1700, "", (60, 80))
    save(im, name, 900, "-s", (56, 76))
# The table is the sharper inset of the home: its edges fade, so one lies on the other without a seam.
t = Image.open(home / "table.png").convert("RGB")
fade, e = Image.new("L", t.size, 0), round(t.width * .07)
ImageDraw.Draw(fade).rectangle([e, e, t.width - e, t.height - e], fill=255)
t.putalpha(fade.filter(ImageFilter.GaussianBlur(e / 2.4)))
save(t, "table", 2600, "", (55, 76)); save(t, "table", 1400, "-s", (52, 72))
h = Image.open(home / "home.png").convert("RGB")
save(h, "home", 2600, "", (55, 76)); save(h, "home", 1500, "-s", (52, 72))
# For the page that stands still: the same home with the empty plate already on the table.
c = Image.open(turn / "eat-8-full.png").convert("RGBA")
w = round(46 * 2.6)
c, x, y = c.resize((w, w), Image.LANCZOS), round((500 - 23) * 2.6), round((545 - 23) * 2.6)
still = h.convert("RGBA")
still.alpha_composite(c, (x, y))
save(still.convert("RGB"), "home-still", 1500, "-s", (52, 72))
print(f"laptop {total[''] // 1024} KB, phone {total['-s'] // 1024} KB, as AVIF")

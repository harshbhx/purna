"""The pictures of the film at the top of the home page, from the renders to web/public/media/story/.

    python3 scripts/brand/story.py <turn folder> <home folder>

The turn folder (kit.py --only turn, then grain.py) has turn-030.png to turn-150.png, eat-2.png to eat-6.png and three for when
the plate is at rest, all at the same size: when the plate starts to move it mustn't go soft; the home folder (home.py) has hands.png, table.png, wide.png and tall.png. Every plate picture is 46 cm square
round the middle of the plate, so the page only has to turn, scale and cross-fade them. The whole home comes in two shapes,
for a laptop and for a phone (HOME in web/src/lib/story.ts), and square, with his plate on it, for the page that stands
still. `-s` is for phones: smaller.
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
    im = im.resize((size, round(size * im.height / im.width)), Image.LANCZOS) if im.width != size else im
    if clear:                                              # colour under fully clear pixels is noise to the encoders
        im = Image.composite(im, Image.new("RGBA", im.size, (0, 0, 0, 0)), im.getchannel("A").point(lambda a: 255 if a else 0))
    im.save(out / f"{name}{part}.avif", quality=q[0], speed=SPEED)
    im.save(out / f"{name}{part}.webp", quality=q[1], method=6)
    total[part] += (out / f"{name}{part}.avif").stat().st_size

for a in range(30, 180, 30):
    im = Image.open(turn / f"turn-{a:03}.png").convert("RGBA")
    save(im, f"turn{a:03}", 1700, "", (60, 80)); save(im, f"turn{a:03}", 900, "-s", (56, 76))
for k in (2, 4, 6):
    im = Image.open(turn / f"eat-{k}.png").convert("RGBA")
    save(im, f"eat{k}", 1700, "", (60, 80)); save(im, f"eat{k}", 900, "-s", (56, 76))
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
# And the hands round his plate are the sharper inset of the table.
if (home / "hands.png").exists():
    n = Image.open(home / "hands.png").convert("RGB")
    fade, e = Image.new("L", n.size, 0), round(n.width * .06)
    ImageDraw.Draw(fade).rectangle([e, e, n.width - e, n.height - e], fill=255)
    n.putalpha(fade.filter(ImageFilter.GaussianBlur(e / 2.4)))
    save(n, "hands", 2048, "", (54, 76)); save(n, "hands", 1100, "-s", (52, 72))
for shape, big, small in (("wide", 3300, 1960), ("tall", 1250, 1000)):
    h = Image.open(home / f"{shape}.png").convert("RGB")
    save(h, f"home-{shape}", big, "", (54, 75)); save(h, f"home-{shape}", small, "-s", (52, 72))
# For the page that stands still: the house, square, with the empty plate already on the table.
h = Image.open(home / "wide.png").convert("RGBA")
k = h.width / 1960                                          # pixels to a centimetre; wide.png reaches from -1060 to 900, -455 to 545
c = Image.open(turn / "eat-8-full.png").convert("RGBA").resize((round(46 * k),) * 2, Image.LANCZOS)
h.alpha_composite(c, (round((1060 - 23) * k), round((545 - 23) * k)))
h = h.convert("RGB").crop((round(560 * k), 0, round(1560 * k), h.height))
save(h, "home", 2000, "", (55, 76)); save(h, "home", 1200, "-s", (52, 72))
print(f"laptop {total[''] // 1024} KB, phone {total['-s'] // 1024} KB, as AVIF")

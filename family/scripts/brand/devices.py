"""The headset and glasses pictures, from what those versions draw to web/public/media/devices/.

    python3 scripts/brand/devices.py <headset folder> <glasses folder>

The headset folder has wide.jpg and tall.jpg (the round on someone's own table, for the home page) and round.png; the glasses folder
has flower.png. The headset's are the real page (/xr) in Meta's emulator over a photo of a room; the glasses' are the Lens's own
scripts, drawn outside Lens Studio (tools/lens). The captions on the pages say so.
"""
import sys
from pathlib import Path
from PIL import Image

quest, specs = Path(sys.argv[1]), Path(sys.argv[2])
out = Path(__file__).resolve().parents[2] / "web/public/media/devices"
out.mkdir(parents=True, exist_ok=True)
for old in out.iterdir():
    old.unlink()

def save(im, name, w, q=(68, 84)):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(out / f"{name}.avif", quality=q[0], speed=4)
    im.save(out / f"{name}.webp", quality=q[1], method=6)
    print(f"{name}: {im.width} x {im.height}, {(out / f'{name}.avif').stat().st_size // 1024} kB avif, {(out / f'{name}.webp').stat().st_size // 1024} kB webp")

def cut(path, box):  # a share of the picture: left, top, right, bottom
    im = Image.open(path).convert("RGB")
    return im.crop(tuple(round(v * (im.width, im.height)[i % 2]) for i, v in enumerate(box)))

wide = cut(quest / "wide.jpg", (0, 0, 0.888, 0.98))   # without the corner of a button at the foot
save(wide, "own-wide", 2400)
save(wide, "own-wide-s", 1200)
save(cut(quest / "tall.jpg", (0.045, 0.065, 0.925, 0.82)), "own-tall", 1080)
save(Image.open(quest / "round.png").convert("RGB"), "quest", 1400)
save(Image.open(specs / "flower.png").convert("RGB"), "specs", 1400)

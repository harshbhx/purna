"""Pictures of his home for the other pages, from the renders to web/public/media/scenes/.

    python3 scripts/brand/scenes.py <home folder>

The home folder (design/blender/home) has hands.png and wide.png. Three pictures: her hand next to his, for families; the home
with the side he misses in the dark, square for the science page and wide for the press.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

home = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / "web/public/media/scenes"
out.mkdir(parents=True, exist_ok=True)
for old in out.iterdir():
    old.unlink()

def save(im, name, w):
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    im.save(out / f"{name}.avif", quality=64, speed=3)
    im.save(out / f"{name}.webp", quality=82, method=6)
    print(f"{name}: {im.width} x {im.height}, {(out / f'{name}.avif').stat().st_size // 1024} kB avif")

def half(im, middle):
    """Dark from the left edge to just short of the middle of his body, as in the film."""
    a = np.asarray(im).astype(np.float32); x = (np.arange(im.width) + .5) / im.width
    t = np.clip((x - (middle - .13)) / .15, 0, 1); k = (.94 * (1 - t * t * (3 - 2 * t)))[None, :, None]
    return Image.fromarray(np.clip(np.round(a * (1 - k) + np.array([31, 14, 50], np.float32) * k), 0, 255).astype(np.uint8))

hands, wide = Image.open(home / "hands.png").convert("RGB"), Image.open(home / "wide.png").convert("RGB")
save(hands.crop((60, 440, 1180, 1560)), "hands", 1120)
save(half(wide.crop((1220, 80, 3020, 1880)), .5), "half-home", 1200)
save(half(wide.crop((520, 0, 3720, 2000)), .5), "half-home-wide", 1600)

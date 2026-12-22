"""Turns the rendered lights (hero.py) into the pictures the home page loads.

    python prepare.py <web/public/media/table> <web/src/components/site/lamp-table>

Each light becomes one grey picture: the cube root of its brightness, so the dark end survives eight bits. One small
picture keeps the colour of every surface. plate.json says where each lamp is and how bright white is."""
import json, os, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
SRC = Path(os.environ.get("HERO_OUT", HERE / "out"))
MEDIA, CODE = Path(sys.argv[1]), Path(sys.argv[2])
# AVIF, not WebP: these are soft walls of light, and WebP leaves squares in them once the shader cubes the values.
LIGHT_Q, COLOUR_Q = int(os.environ.get("LIGHT_Q", 72)), 88
lum = lambda a: a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722


def grey(path, x, top, seed):
    t = np.cbrt(np.clip(x / top, 0, 1)) * 255 + np.random.default_rng(seed).uniform(-0.5, 0.5, x.shape)
    Image.fromarray(np.clip(np.round(t), 0, 255).astype(np.uint8), "L").convert("RGB").save(path, quality=LIGHT_Q, subsampling="4:0:0", speed=2)


for pid in ("wide", "tall"):
    cache = SRC / pid / "cache"
    if not (cache / "moon.npy").exists(): continue
    meta = json.loads((SRC / pid / "meta.json").read_text()) if (SRC / pid / "meta.json").exists() else json.loads((SRC / f"{pid}-preview" / "meta.json").read_text())
    names = [f"l{k:02d}" for k in range(len(meta["lamps"]))]
    have = [n for n in names if (cache / f"{n}.npy").exists()]
    if len(have) < len(names): print(pid, "waiting for", len(names) - len(have), "lamps"); 
    raw = {n: np.load(cache / f"{n}.npy").astype(np.float32) for n in ["moon", "beam", *have]}
    total = sum(raw[n] for n in have)
    kl = 1.1 / np.percentile(lum(total), 98.5)
    km, kb = 0.055 / np.percentile(lum(raw["moon"]), 99.5), 1.0 / np.percentile(lum(raw["beam"]), 99.0)
    out = MEDIA / pid; out.mkdir(parents=True, exist_ok=True)
    layers = []
    for i, n in enumerate(["moon", "beam", *names]):
        if n not in raw: x = np.zeros(total.shape[:2], np.float32); k = 1
        else: x, k = lum(raw[n]), {"moon": km, "beam": kb}.get(n, kl)
        x = x * k; top = float(max(0.05, np.percentile(x, 99.97)))
        grey(out / f"{n}.avif", x, top, i + 1); layers.append({"name": n, "max": round(top, 4)})
    # the colour of each surface under white light, whatever its brightness
    from PIL import ImageFilter
    L = np.maximum(lum(total), 1e-5)[..., None]; c = total / L
    top = float(np.percentile(c, 99.8)); c8 = Image.fromarray((np.sqrt(np.clip(c / top, 0, 1)) * 255).astype(np.uint8))
    c8.resize((c8.width // 2, c8.height // 2), Image.LANCZOS).save(out / "chroma.avif", quality=COLOUR_Q, subsampling="4:4:4", speed=2)
    plate = {"id": pid, "aspect": meta["aspect"], "layers": layers, "chroma": round(top, 4), "lamps": meta["lamps"]}
    (CODE / f"{pid}.json").write_text(json.dumps(plate, separators=(",", ":")) + "\n")
    print(pid, total.shape, "chroma", round(top, 2), sum((out / f"{x}.avif").stat().st_size for x in ["chroma", *(l["name"] for l in layers)]) // 1024, "KB", {f.name: f.stat().st_size // 1024 for f in sorted(out.glob("*.avif"))})

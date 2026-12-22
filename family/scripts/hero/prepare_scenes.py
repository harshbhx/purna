"""Turns the lights from scenes.py into the grey pictures and plate.json that draw.mjs mixes. Working files only: the
site ships the finished stills."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent
lum = lambda a: a[..., 0] * 0.2126 + a[..., 1] * 0.7152 + a[..., 2] * 0.0722
LEVEL = {"lit": (1.1, 98.5), "moon": (0.055, 99.5), "beam": (1.0, 99.0), "day": (0.26, 90.0)}
TUNE = {"day": {"lit": (0.57, 99.2)}, "search": {"lit": (0.95, 98.5)}, "bell": {"lit": (0.9, 98.5)}}
for d in sorted((HERE / "scenes").iterdir()):
    if d.name.endswith("-quick") or not (d / "lit.npy").exists(): continue
    meta = json.loads((d / "meta.json").read_text()); day = (d / "day.npy").exists()
    raw = {n: np.load(d / f"{n}.npy").astype(np.float32) for n in ("moon", "beam", "day", "lit") if (d / f"{n}.npy").exists()}
    out = d / "grey"; out.mkdir(exist_ok=True); layers = []
    base = raw["day"] if day else raw["lit"]
    L = np.maximum(lum(base), 1e-5)[..., None]; c = base / L; top = float(np.percentile(c, 99.8))
    Image.fromarray((np.sqrt(np.clip(c / top, 0, 1)) * 255).astype(np.uint8)).save(out / "chroma.png")
    for n in ("moon", "beam", "lit"):
        src = "day" if (day and n == "moon") else n
        if src not in raw: x = np.zeros(base.shape[:2], np.float32)
        else:
            to, q = TUNE.get(d.name, {}).get(src, LEVEL[src]); x = lum(raw[src]); x = x * (to / max(1e-9, np.percentile(x, q)))
        m = float(max(0.05, np.percentile(x, 99.97)))
        t = np.cbrt(np.clip(x / m, 0, 1)) * 255 + np.random.default_rng(3).uniform(-0.5, 0.5, x.shape)
        Image.fromarray(np.clip(np.round(t), 0, 255).astype(np.uint8), "L").convert("RGB").save(out / f"{n}.png")
        layers.append({"name": n if n != "lit" else "l00", "max": round(m, 4), "file": f"{n}.png", **({"tint": [1.0, 1.0, 1.0]} if src == "day" else {})})
    (out / "plate.json").write_text(json.dumps({"id": d.name, "aspect": meta["aspect"], "layers": layers, "chroma": round(top, 4), "lamps": meta["lamps"], "path": meta["path"], "rings": meta["rings"]}))
    print(d.name, base.shape, [(l["name"], l["max"]) for l in layers])

"""The turning plate, as sharp as the one at rest. Run it on the turn folder before story.py.

    python3 scripts/brand/grain.py <turn folder> <sharp folder>

A render at 2024 px takes four times as long as one at 1012, so only the plate at rest has that size. Everything a small render
shows (the light, the shadows, what's where) stays as it is. The finest grain comes from the plate at rest, turned to the same
angle, and only where both show the same thing.
"""
import shutil, sys
import cv2, numpy as np
D, O = (f"{a.rstrip('/')}/" for a in sys.argv[1:3])
N = 2024
def load(n):
    a = cv2.imread(D + n, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; return a
up = lambda a: cv2.resize(a, (N, N), interpolation=cv2.INTER_CUBIC)
down = lambda a: cv2.resize(a, (1012, 1012), interpolation=cv2.INTER_AREA)
def turn(a, deg): return cv2.warpAffine(a, cv2.getRotationMatrix2D(((N - 1) / 2, (N - 1) / 2), deg, 1), (N, N), flags=cv2.INTER_LANCZOS4, borderValue=0)
def save(a, n):
    al = np.clip(a[..., 3:], 0, 1); rgb = np.where(al > 1 / 512, a[..., :3] / np.maximum(al, 1 / 512), 0)
    cv2.imwrite(O + n, np.round(np.clip(np.concatenate([rgb, al], 2), 0, 1) * 255).astype(np.uint8))
rest, turned, clean = (load(f"{n}-full.png") for n in ("turn-000", "turn-180", "eat-8"))
def add(low, sources):
    out, best = up(low), None
    for s in sources:                                       # the one that agrees more, point by point
        d = down(s); e = cv2.GaussianBlur(np.abs(d - low).max(2), (0, 0), 3); w = np.clip(1.6 - e / .035, 0, 1); w = cv2.GaussianBlur(cv2.resize(w, (N, N), interpolation=cv2.INTER_LINEAR), (0, 0), 4)
        det = s - up(d)
        best = [w[..., None], det * w[..., None]] if best is None else [np.maximum(best[0], w[..., None]), np.where(w[..., None] > best[0], det * w[..., None], best[1])]
    return out + best[1], float(best[0].mean())
for a in range(30, 180, 30):
    im, w = add(load(f"turn-{a:03}.png"), [turn(rest, -a), turn(turned, 180 - a)])
    save(im, f"turn-{a:03}.png"); print(a, "degrees: the same over", f"{w:.0%}")
for k in (2, 4, 6):
    im, w = add(load(f"eat-{k}.png"), [turned, clean])
    save(im, f"eat-{k}.png"); print(k, "bites: the same over", f"{w:.0%}")
for n in ("turn-000", "turn-180", "eat-8"):
    shutil.copy(f"{D}{n}-full.png", O)

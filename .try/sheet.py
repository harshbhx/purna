# Contact sheets: sheet.py <folder with one folder per engine> <file name> <out.jpg> [width of one]
import sys, os
from PIL import Image, ImageDraw
top, name, out = sys.argv[1:4]; w = int(sys.argv[4]) if len(sys.argv) > 4 else 300
order = lambda n: ("now" not in n, n.rstrip("0123456789."), float(n.lstrip("abcdefghijklmnopqrstuvwxyz") or 0))
ims = []
for d in sorted((d for d in os.listdir(top) if os.path.exists(os.path.join(top, d, name))), key=order):
    im = Image.open(os.path.join(top, d, name)).convert("RGB"); h = round(im.height * w / im.width); ims.append((d, im.resize((w, min(h, 6000)) if h <= 6000 else (w, 6000))))
if ims:
    cols = max(1, 1900 // (w + 8)); rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]
    H = sum(max(i.height for _, i in r) + 26 for r in rows); s = Image.new("RGB", (min(len(ims), cols) * (w + 8), H), "#888"); y = 0; g = ImageDraw.Draw(s)
    for r in rows:
        for k, (d, i) in enumerate(r): g.text((k * (w + 8) + 4, y + 6), d, fill="white"); s.paste(i, (k * (w + 8), y + 22))
        y += max(i.height for _, i in r) + 26
    s.save(out, quality=62); print(out, s.size)

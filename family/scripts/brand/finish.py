"""The finishing for scripts/brand: what Chrome can't do by itself. It reads its jobs as JSON.

    pictures   PNG to JPEG with full colour (marigold beside night frays otherwise), and small AVIF and WebP copies for the page
    readable   the contrast of every line of words with the pixels behind it: 4.5 to 1, or it stops
    card       a card's PDF in printing inks, with the boxes that say where its colour ends and where to cut
    scan       every square code read back from the finished PDF, the way a phone would, and its address compared
    word       a .docx from its parts
    kit        the zip, folder by folder, no heavier than it may be
"""
import json, os, sys, zipfile

# Screen colours as printing inks: cyan, magenta, yellow and black, in percent. Worked out with the FOGRA39 profile for coated paper.
# The cutting marks are drawn in a black of their own (#000001) and print in all four inks, so they show on every plate.
INKS = {"ffb11a": (0, 35, 94, 0), "2a1140": (88, 99, 0, 66), "ffffff": (0, 0, 0, 0), "e4d9f0": (12, 17, 0, 0), "000001": (100, 100, 100, 100)}
STAMP = (2026, 1, 1, 0, 0, 0)          # one date in every zip, so the same pieces make the same file


def pictures(jobs):
    from PIL import Image
    for j in jobs:
        im = Image.open(j["png"]).convert("RGB")
        if j.get("jpg"):
            im.save(j["jpg"], quality=j.get("quality", 88), subsampling=0, progressive=True, optimize=True)
        if j.get("small"):
            w = j["width"]
            s = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            s.save(j["small"] + ".avif", quality=58, speed=4)
            s.save(j["small"] + ".webp", quality=80, method=6)


def readable(jobs):
    import re
    import numpy as np
    from PIL import Image
    curve = np.array([v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in np.arange(256) / 255])
    light = lambda rgb: curve[rgb] @ np.array([0.2126, 0.7152, 0.0722])
    worst, poor = [], []
    for j in jobs:
        im = np.asarray(Image.open(j["bare"]).convert("RGB"))
        for l in j["lines"]:
            x, y = max(0, int(l["x"])), max(0, int(l["y"]))
            behind = light(im[y:int(l["y"] + l["h"]) + 1, x:int(l["x"] + l["w"]) + 1]).ravel()
            if not behind.size:
                continue
            ink = light(np.array([int(float(v)) for v in re.findall(r"[\d.]+", l["ink"])[:3]]))
            # The hundredth part of the pixels that's hardest to read against decides, so one stray dot doesn't.
            ratio = float(np.percentile((np.maximum(ink, behind) + 0.05) / (np.minimum(ink, behind) + 0.05), 1))
            worst.append((ratio, j["name"], l["words"]))
            if ratio < 4.5:
                poor.append(f"{j['name']}: {ratio:.1f} to 1 behind “{l['words']}”")
    if poor:
        raise SystemExit("too faint to read:\n  " + "\n  ".join(poor))
    r, name, words = min(worst)
    print(f"read {len(worst)} lines on {len(jobs)} pictures; the faintest is {r:.1f} to 1 ({name}: “{words}”)")


def card(j):
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import ContentStream, FloatObject, RectangleObject
    w = PdfWriter(clone_from=PdfReader(j["from"]))
    pt = 72 / 25.4
    x, y, cw, ch = j["trim"]
    for page in w.pages:
        high = float(page.mediabox.height)
        box = lambda m: RectangleObject([(x - m) * pt, high - (y + ch + m) * pt, (x + cw + m) * pt, high - (y - m) * pt])
        page.trimbox, page.bleedbox = box(0), box(j["bleed"])
        c = ContentStream(page.get_contents(), w)
        ops = []
        for args, op in c.operations:
            if op in (b"rg", b"RG"):
                name = "%02x%02x%02x" % tuple(round(float(a) * 255) for a in args)
                if name not in INKS:
                    raise SystemExit(f"no printing ink for #{name} on the card")
                args, op = [FloatObject(v / 100) for v in INKS[name]], b"k" if op == b"rg" else b"K"
            ops.append((args, op))
        c.operations = ops
        if len(c.get_data()) < 1000:          # this also rebuilds the page from its operations; without it, the page comes out empty
            raise SystemExit("the card came out empty")
        page.replace_contents(c)
    w.write(j["to"])


def scan(jobs):
    import shutil, subprocess, tempfile
    try:
        import cv2
    except ImportError:
        cv2 = None
    if not cv2 or not shutil.which("pdftoppm"):
        print("square codes NOT read back: that needs opencv-python-headless and poppler's pdftoppm. Scan them with a phone.")
        return
    for j in jobs:
        read = set()
        for dots in (200, 300, 120):          # a phone looks again when it moves; this looks again a little sharper
            with tempfile.TemporaryDirectory() as d:
                subprocess.run(["pdftoppm", "-r", str(dots), "-png", j["pdf"], f"{d}/page"], check=True)
                read |= {cv2.QRCodeDetector().detectAndDecode(cv2.imread(f"{d}/{f}"))[0] for f in os.listdir(d)} - {""}
            if read:
                break
        if read != {j["says"]}:
            raise SystemExit(f"the square code on {os.path.basename(j['pdf'])} says {read or 'nothing'}, not {j['says']}")
        print(f"{os.path.basename(j['pdf'])}: the square code opens {j['says']}")


def word(j):
    with zipfile.ZipFile(j["to"], "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in j["parts"].items():
            z.writestr(zipfile.ZipInfo(name, STAMP), text.encode(), zipfile.ZIP_DEFLATED)
        for name, path in j["files"].items():
            z.writestr(zipfile.ZipInfo(name, STAMP), open(path, "rb").read(), zipfile.ZIP_DEFLATED)


def kit(j):
    with zipfile.ZipFile(j["to"], "w", zipfile.ZIP_DEFLATED) as z:
        for path, name in j["files"]:
            z.writestr(zipfile.ZipInfo(f"{j['top']}/{name}", STAMP), open(path, "rb").read(), zipfile.ZIP_DEFLATED)
    size = os.path.getsize(j["to"])
    if size > j["most"]:
        raise SystemExit(f"the kit weighs {size / 1e6:.1f} MB, and Cloudflare serves files up to 25")


globals()[sys.argv[1]](json.load(sys.stdin))

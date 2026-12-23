"""The home at the top of the home page, a few dots wide, as text inside the page's own script (web/src/components/site/home/tiny.ts).
It stands there until the real picture has arrived. Run it after story.py.

    python3 scripts/brand/tiny.py
"""
import base64, io
from pathlib import Path
from PIL import Image

web = Path(__file__).resolve().parents[2] / "web"
lines = ["// The home at the top of the home page, a few dots wide: what stands there until its real picture has arrived, so the camera never",
         "// pulls back over nothing. Made from public/media/story by scripts/brand/tiny.py.", "export const TINY: Record<string, string> = {"]
for name, size in {"home-wide": (80, 41), "home-tall": (38, 84), "table": (60, 60), "hands": (48, 45)}.items():
    im = Image.open(web / f"public/media/story/{name}.webp")
    im, b = im.convert("RGBA" if im.mode == "RGBA" else "RGB").resize(size, Image.LANCZOS), io.BytesIO()
    im.save(b, "WEBP", quality=42, method=6, alpha_quality=40)
    lines.append(f'  "{name}": "{base64.b64encode(b.getvalue()).decode()}",')
(web / "src/components/site/home/tiny.ts").write_text("\n".join(lines + ["};", ""]))

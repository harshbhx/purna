// The warm-up's pictures (components/purna/follow), drawn by the live table's own renderer. Run it again when the table's look changes.
//   npm run dev:web                                         in another window
//   node scripts/follow/make.mjs [http://localhost:5173]
// They're WebP and not AVIF, so that the list of what's kept for a round without the internet leaves them out (scripts/offline.ts):
// the warm-up is off until somebody switches it on, and without its pictures it's drawn (components/purna/follow/thing.tsx).
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const at = process.argv[2] ?? "http://localhost:5173", here = import.meta.dirname, OUT = resolve(here, "../../web/public/media/table"), tmp = mkdtempSync(join(tmpdir(), "follow-"));
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] }), page = await browser.newPage({ serviceWorkers: "block" });
await page.goto(`${at}/404.html`);
const save = (name, url, quality, width) => {
  const png = join(tmp, `${name}.png`), webp = join(OUT, `${name}.webp`);
  writeFileSync(png, Buffer.from(url.split(",")[1], "base64"));
  execFileSync("python3", ["-I", "-c", "import sys; from PIL import Image; i = Image.open(sys.argv[1]); w = int(sys.argv[4]); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS) if w < i.width else i; i.save(sys.argv[2], quality=int(sys.argv[3]), method=6, exact=False)", png, webp, String(quality), String(width)]);
  console.log(name, `${(statSync(webp).size / 1024).toFixed(1)} KB`);
};
const draw = (fn, ...args) => page.evaluate(async ([file, f, a]) => (await import(file))[f](...a), [`/@fs${resolve(here, "cut.ts")}`, fn, args]);
for (const thing of ["lamps", "flowers", "cups", "apples", "biscuits"]) for (const lit of [false, true]) save(`float-${thing}${lit ? "-lit" : ""}`, await draw("cut", thing, lit, 768), 82, 384);
for (const [name, thing] of [["night", "lamps"], ["day", "flowers"]]) for (const [shape, w, h] of [["wide", 2200, 1000], ["tall", 900, 2000]]) save(`float-${name}-${shape}`, await draw("bare", thing, w, h), 60, w);
await browser.close();

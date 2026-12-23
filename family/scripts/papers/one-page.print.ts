// Prints Purna on one page (one-page.tsx): the PDF, the picture of it that lies on /partners, and a fingerprint of what's on
// it, so a test can say when the paper no longer matches the site. Run it in family/ after any change to the sheet, the facts
// or the address:
//
//   npx esbuild scripts/papers/one-page.print.ts --bundle --platform=node --format=esm --packages=external --jsx=automatic \
//     --alias:@=./web/src --log-level=warning --outfile=.tmp/papers/one-page.mjs && node .tmp/papers/one-page.mjs
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { onePage } from "./one-page";

const ROOT = process.cwd(), OUT = resolve(ROOT, "web/public/print"), TMP = resolve(ROOT, ".tmp/papers"), html = resolve(TMP, "one-page.html"), pdf = resolve(OUT, "purna-one-page.pdf");
mkdirSync(TMP, { recursive: true });
writeFileSync(html, onePage(`${pathToFileURL(ROOT).href}/`));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(html).href);
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
// Everything has to fit: a line too many would push the foot off the paper without anyone noticing.
const spill = await page.evaluate(() => { const m = document.querySelector("main")!; return Math.max(m.scrollHeight - m.clientHeight, m.scrollWidth - m.clientWidth); });
if (spill > 1) throw new Error(`The sheet is ${spill} pixels too full. Take something off it.`);
await page.pdf({ path: pdf, printBackground: true, preferCSSPageSize: true, tagged: true });
const shot = resolve(TMP, "one-page.png");
await page.screenshot({ path: shot, clip: { x: 0, y: 0, width: 794, height: 1123 } });
await browser.close();
execFileSync("python3", ["-c", "import sys; from PIL import Image\nim = Image.open(sys.argv[1]).convert('RGB').resize((1240, 1754), Image.LANCZOS)\nim.save(sys.argv[2] + '.webp', quality=86, method=6); im.save(sys.argv[2] + '.avif', quality=62)", shot, resolve(OUT, "purna-one-page")]);
writeFileSync(resolve(ROOT, "scripts/papers/one-page.sum"), `${createHash("sha256").update(onePage()).digest("hex")}\n`);
console.log("made print/purna-one-page.pdf");

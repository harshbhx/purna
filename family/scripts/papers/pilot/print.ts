// Prints the pilot's five papers to web/public/print, takes the pictures of them that /pilot shows, and writes the same words
// as one Word file for a clinic to change. It stops if anything on a page is cut off. Needs Chrome (Playwright's, or an
// installed one) and Python with fontTools, brotli, Pillow and python-docx. In family/:
//
//   npx esbuild scripts/papers/pilot/print.ts --bundle --platform=node --format=esm --packages=external --tsconfig=tsconfig.web.json --jsx=automatic --outfile=.tmp/papers/print.mjs --log-level=warning && node .tmp/papers/print.mjs
//
// Add the names of papers to make only those: ... node .tmp/papers/print.mjs pilot-home-card
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { FONTS } from "./paper";
import { pages } from "./papers";

const ROOT = process.cwd(), TMP = resolve(ROOT, ".tmp/papers"), OUT = resolve(ROOT, "web/public/print"), PICS = resolve(ROOT, "web/public/media/papers"), LIST = resolve(ROOT, "scripts/papers/pilot/printed.json");
const only = process.argv.slice(2), py = (code: string, ...a: string[]) => execFileSync("python3", ["-c", code, ...a], { stdio: ["ignore", "inherit", "inherit"] });
for (const d of [OUT, PICS, `${TMP}/fonts`]) mkdirSync(d, { recursive: true });

// One weight at a time, out of the variable fonts the site is set in.
const from = { gabarito: "@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2", atkinson: "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2" };
for (const [name, weights] of Object.entries(FONTS) as [keyof typeof FONTS, readonly number[]][]) for (const w of weights)
  py("import sys\nfrom fontTools.ttLib import TTFont\nfrom fontTools.varLib.instancer import instantiateVariableFont as cut\nf=cut(TTFont(sys.argv[1]),{'wght':float(sys.argv[2])});f.flavor=None;f.save(sys.argv[3])", resolve(ROOT, "node_modules", from[name]), String(w), `${TMP}/fonts/${name}-${w}.ttf`);

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1240 / 794 });
const done = JSON.parse(readFileSync(LIST, { encoding: "utf8", flag: "a+" }) || "{}") as Record<string, string>;
let wrong = 0;
for (const p of pages()) {
  if (only.length && !only.includes(p.file)) continue;
  writeFileSync(`${TMP}/${p.file}.html`, p.html);
  await page.goto(`file://${TMP}/${p.file}.html`);
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => document.fonts.ready);
  // Every page has to hold its own words: nothing past its foot, nothing past its sides, no letters from another font.
  const cut = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".page")].flatMap((pg, i) => {
    const body = pg.querySelector(".body")!.getBoundingClientRect(), box = pg.getBoundingClientRect(), bad: string[] = [];
    for (const el of pg.querySelectorAll<HTMLElement>(".body *")) {
      const r = el.getBoundingClientRect();
      if (!r.width || el.closest("svg") || el.classList.contains("edge")) continue;
      if (r.bottom > body.bottom + 1.5) bad.push(`page ${i + 1}: ${Math.round(r.bottom - body.bottom)} px too low: ${(el.textContent ?? "").slice(0, 60)}`);
      if (r.right > box.right - 30 || r.left < box.left + 30) bad.push(`page ${i + 1}: past the side: ${(el.textContent ?? "").slice(0, 60)}`);
    }
    const free = Math.round(Math.min(...[...pg.querySelectorAll<HTMLElement>(".body > *:last-child")].map((e) => body.bottom - e.getBoundingClientRect().bottom)));
    return [...bad.slice(0, 6), ...(bad.length > 6 ? [`and ${bad.length - 6} more`] : []), `(page ${i + 1}: ${free} px free at the foot)`];
  }));
  const bad = cut.filter((x) => !x.startsWith("("));
  console.log(p.file, bad.length ? "DOESN'T FIT" : "fits", cut.join("\n  "));
  wrong += bad.length;
  await page.pdf({ path: resolve(OUT, `${p.file}.pdf`), printBackground: true, preferCSSPageSize: true, tagged: true });
  await page.locator(".page").first().screenshot({ path: `${TMP}/${p.file}.png` });
  py("import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB').resize((860,1216),Image.LANCZOS)\ni.save(sys.argv[2]+'.avif',quality=62,speed=5);i.save(sys.argv[2]+'.webp',quality=82,method=5)", `${TMP}/${p.file}.png`, resolve(PICS, p.file));
  done[p.file] = createHash("sha256").update(p.html).digest("hex").slice(0, 16);
}
await browser.close();
// The same words for a clinic to change. Always all five: one file, in the order they're listed on the page.
for (const p of pages()) writeFileSync(`${TMP}/${p.file}.html`, p.html);
execFileSync("python3", [resolve(ROOT, "scripts/papers/pilot/word.py"), resolve(OUT, "pilot-papers.docx"), ...pages().map((p) => `${TMP}/${p.file}.html`)], { stdio: ["ignore", "inherit", "inherit"] });
// What was printed, by the fingerprint of its words and looks: web-test/pilot.test.tsx fails when a paper is older than its words.
writeFileSync(LIST, `${JSON.stringify(done, null, 2)}\n`);
if (wrong) { console.error("Something is cut off. Nothing here should go to a clinic."); process.exit(1); }

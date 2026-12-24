// Prints the pilot's papers to web/public/print in English, Hindi and Gujarati, takes the few pictures of them that /pilot
// shows, and writes the same words as a Word file for each language, for a clinic or a translator to change. It stops if anything on
// a page is cut off. Needs Chrome (Playwright's, or an installed one) and Python with fontTools, brotli, uharfbuzz, Pillow,
// lxml and python-docx. After a change to a translation, bring docs/pilot-translations.md up to date too (side-by-side.ts). In family/:
//
//   npx esbuild scripts/papers/pilot/print.ts --bundle --platform=node --format=esm --packages=external --tsconfig=tsconfig.web.json --jsx=automatic --outfile=.tmp/papers/print.mjs --log-level=warning && node .tmp/papers/print.mjs
//
// Add the names of papers to make only those: ... node .tmp/papers/print.mjs pilot-home-card
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { LANGS } from "@/components/pilot/plan";
import { FONTS } from "./paper";
import { pages } from "./papers";

const ROOT = process.cwd(), TMP = resolve(ROOT, ".tmp/papers"), OUT = resolve(ROOT, "web/public/print"), PICS = resolve(ROOT, "web/public/media/papers"), LIST = resolve(ROOT, "scripts/papers/pilot/printed.json");
/** The ones /pilot shows, and how wide. The information sheet is also shown large, beside the words about consent. */
const PICTURES: Record<string, number> = { "pilot-for-the-doctor": 440, "pilot-information-sheet": 860, "pilot-information-sheet-gu": 440, "pilot-home-card": 440 };
const only = process.argv.slice(2), py = (code: string, ...a: string[]) => execFileSync("python3", ["-c", code, ...a], { stdio: ["ignore", "inherit", "inherit"] });
for (const d of [OUT, PICS, `${TMP}/fonts`]) mkdirSync(d, { recursive: true });

// One weight at a time: out of the variable fonts the site is set in, and from the files that Hindi and Gujarati come in.
const HERE = resolve(ROOT, "scripts/papers/pilot/fonts"), MODULES = resolve(ROOT, "node_modules"), real = (w: number) => (w === 650 ? 700 : w);
const FROM: Record<keyof typeof FONTS, (w: number) => string> = {
  gabarito: () => `${MODULES}/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2`, atkinson: () => `${MODULES}/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2`,
  mukta: (w) => `${MODULES}/@fontsource/mukta/files/mukta-devanagari-${real(w)}-normal.woff2`, vaani: (w) => `${HERE}/mukta-vaani-gujarati-${real(w)}-normal.woff2`,
};
for (const [name, weights] of Object.entries(FONTS) as [keyof typeof FONTS, readonly number[]][]) for (const w of weights)
  py("import sys\nfrom fontTools.ttLib import TTFont\nfrom fontTools.varLib.instancer import instantiateVariableFont as cut\nf=TTFont(sys.argv[1])\nf=cut(f,{'wght':float(sys.argv[2])}) if 'fvar' in f else f\nf.flavor=None;f.save(sys.argv[3])", FROM[name](w), String(w), `${TMP}/fonts/${name}-${w}.ttf`);

// The one Gujarati word on /pilot itself, cut from the same letters: only the shapes it's written with, and not every way its
// letters could ever be joined, which would be five times as much to download.
const GUJARATI = LANGS[2].name;
py("import sys\nimport uharfbuzz as hb\nfrom fontTools import subset\nb=hb.Buffer();b.add_str(sys.argv[2]);b.guess_segment_properties();hb.shape(hb.Font(hb.Face(open(sys.argv[1],'rb').read())),b)\no=subset.Options();o.flavor='woff2';o.layout_features=['*'];o.layout_closure=False\nf=subset.load_font(sys.argv[1],o);s=subset.Subsetter(o);s.populate(text=sys.argv[2],gids=[g.codepoint for g in b.glyph_infos]);s.subset(f);subset.save_font(f,sys.argv[3],o)", `${TMP}/fonts/vaani-650.ttf`, GUJARATI, resolve(ROOT, "web/src/components/pilot/letters-gu.woff2"));

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1240 / 794 });
const print = (text: string) => createHash("sha256").update(text).digest("hex").slice(0, 16), all = pages();
const before = JSON.parse(readFileSync(LIST, { encoding: "utf8", flag: "a+" }) || "{}") as Record<string, string>, done: Record<string, string> = { "letters-gu": print(GUJARATI) };
let wrong = 0;
for (const p of all) {
  if (before[p.file]) done[p.file] = before[p.file];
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
  if (PICTURES[p.file]) {
    await page.locator(".page").first().screenshot({ path: `${TMP}/${p.file}.png` });
    py("import sys\nfrom PIL import Image\nw=int(sys.argv[3]);i=Image.open(sys.argv[1]).convert('RGB');i=i.resize((w,round(w*i.height/i.width)),Image.LANCZOS)\ni.save(sys.argv[2]+'.avif',quality=62,speed=5);i.save(sys.argv[2]+'.webp',quality=82,method=5)", `${TMP}/${p.file}.png`, resolve(PICS, p.file), String(PICTURES[p.file]));
  }
  done[p.file] = print(p.html);
}
await browser.close();
// The same words to change: one file for each language, always with all of its papers, in the order they're listed on the page.
for (const p of all) writeFileSync(`${TMP}/${p.file}.html`, p.html);
for (const { id } of LANGS) execFileSync("python3", [resolve(ROOT, "scripts/papers/pilot/word.py"), resolve(OUT, `pilot-papers${id === "en" ? "" : `-${id}`}.docx`), id, ...all.filter((p) => p.lang === id).map((p) => `${TMP}/${p.file}.html`)], { stdio: ["ignore", "inherit", "inherit"] });
// What was printed, by the fingerprint of its words and looks: web-test/pilot.test.tsx fails when a paper is older than its words.
writeFileSync(LIST, `${JSON.stringify(done, null, 2)}\n`);
if (wrong) { console.error("Something is cut off. Nothing here should go to a clinic."); process.exit(1); }

// Prints the kit for trying Purna with someone over sixty (testers.tsx): the PDF, a picture of each sheet for /testers, and a
// fingerprint of what's on them, so a test can say when the paper is older than its words. Run it in family/ after any
// change to the sheets or to components/testers/kit.ts. Needs Chrome, and Python with fontTools, brotli and Pillow:
//
//   npx esbuild scripts/papers/testers.print.ts --bundle --platform=node --format=esm --packages=external --jsx=automatic \
//     --alias:@=./web/src --log-level=warning --outfile=.tmp/papers/testers.mjs && node .tmp/papers/testers.mjs
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { FONTS, testersKit } from "./testers";

const ROOT = process.cwd(), TMP = resolve(ROOT, ".tmp/papers"), PICS = resolve(ROOT, "web/public/media/papers"), html = resolve(TMP, "testers.html");
const py = (code: string, ...a: string[]) => execFileSync("python3", ["-c", code, ...a], { stdio: ["ignore", "inherit", "inherit"] });
for (const d of [`${TMP}/fonts`, PICS]) mkdirSync(d, { recursive: true });

const from = { gabarito: "gabarito/files/gabarito-latin-wght-normal.woff2", atkinson: "atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2" };
for (const [name, weights] of Object.entries(FONTS) as [keyof typeof FONTS, readonly number[]][]) for (const w of weights)
  py("import sys\nfrom fontTools.ttLib import TTFont\nfrom fontTools.varLib.instancer import instantiateVariableFont as cut\nf=cut(TTFont(sys.argv[1]),{'wght':float(sys.argv[2])});f.flavor=None;f.save(sys.argv[3])", resolve(ROOT, "node_modules/@fontsource-variable", from[name]), String(w), `${TMP}/fonts/${name}-${w}.ttf`);

writeFileSync(html, testersKit(`${pathToFileURL(ROOT).href}/`));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1240 / 794 });
await page.goto(pathToFileURL(html).href);
await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); });
// Each sheet has to hold its own words: a line too many would push the foot off the paper without anyone noticing.
const spill = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".page")].map((p) => {
  const box = p.getBoundingClientRect(), foot = p.querySelector("footer")!.getBoundingClientRect(), side = [...p.querySelectorAll<HTMLElement>("*:not(.tea *)")].some((e) => e.getBoundingClientRect().right > box.right + 1);
  return [Math.round(foot.bottom - box.bottom + 7.5 * 3.78), Math.round(p.scrollHeight - p.clientHeight), side ? 1 : 0];
}));
if (spill.flat().some((x) => x > 1)) throw new Error(`Too full: ${JSON.stringify(spill)}. Take something off.`);
await page.pdf({ path: resolve(ROOT, "web/public/print/try-purna-with-someone.pdf"), printBackground: true, preferCSSPageSize: true, tagged: true });
for (const [i, sheet] of (await page.locator(".page").all()).entries()) {
  await sheet.screenshot({ path: `${TMP}/testers-${i + 1}.png` });
  py("import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB').resize((860,1216),Image.LANCZOS)\ni.save(sys.argv[2]+'.avif',quality=62,speed=5);i.save(sys.argv[2]+'.webp',quality=84,method=5)", `${TMP}/testers-${i + 1}.png`, resolve(PICS, `try-purna-${i + 1}`));
}
await browser.close();
writeFileSync(resolve(ROOT, "scripts/papers/testers.sum"), `${createHash("sha256").update(testersKit()).digest("hex")}\n`);
console.log("made print/try-purna-with-someone.pdf");

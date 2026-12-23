// Prints the ten ready sheets (on-paper.tsx) and leaves a fingerprint of them, so web-test/paper.test.tsx can say when the PDF
// no longer matches the page. Run it in family/ after any change to components/paper or to the address:
//
//   npx esbuild scripts/papers/on-paper.print.ts --bundle --platform=node --format=esm --packages=external --jsx=automatic \
//     --alias:@=./web/src --log-level=warning --outfile=.tmp/papers/on-paper.mjs && node .tmp/papers/on-paper.mjs
import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { onPaper, TEN } from "./on-paper";

const ROOT = process.cwd(), TMP = resolve(ROOT, ".tmp/papers"), html = resolve(TMP, "on-paper.html"), pdf = resolve(ROOT, "web/public/print/purna-on-paper.pdf");
mkdirSync(TMP, { recursive: true });
writeFileSync(html, onPaper(`${pathToFileURL(ROOT).href}/`));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }), page = await browser.newPage();
await page.goto(pathToFileURL(html).href);
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
const made = await page.pdf({ path: pdf, printBackground: true, preferCSSPageSize: true, tagged: true });
await browser.close();
const pages = made.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
if (pages !== TEN.length + 1) throw new Error(`${pages} pages came out, not ${TEN.length + 1}: something is taller than the paper.`);
writeFileSync(resolve(ROOT, "scripts/papers/on-paper.sum"), `${createHash("sha256").update(onPaper()).digest("hex")}\n`);
console.log(`made print/purna-on-paper.pdf, ${pages} pages, ${Math.round(made.length / 1024)} KB`);

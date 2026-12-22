// The card people see when they share a link to Purna: "Look left." over the half-lit table.
//   node scripts/hero/og.mjs <half-lit still, png> web/public/og.jpg                                  1200 x 630, for the site
//   node scripts/hero/og.mjs <half-lit still, png> ../docs/img/social-preview.jpg 1280 640            for the repo's page on GitHub
// (CHROME=/path/to/chrome). JPEG, because a PNG small enough to share shows bands in the light on the wood.
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [still, out] = process.argv.slice(2, 4).map((p) => resolve(p));
const [width, height] = [Number(process.argv[4] ?? 1200), Number(process.argv[5] ?? 630)];
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const inline = (path, type) => `data:${type};base64,${readFileSync(path).toString("base64")}`;
const font = inline(join(root, "node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2"), "font/woff2");
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: A; src: url(${font}) format("woff2"); font-weight: 200 800; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; background: #0d0907; font-family: A; color: #f8f3ea; position: relative; zoom: ${width / 1200}; }
img { position: absolute; left: 0; bottom: -6px; width: 1200px; }
.shade { position: absolute; inset: 0; background: linear-gradient(100deg, rgb(13 9 7 / .62), transparent 58%); }
.name { position: absolute; left: 64px; top: 52px; display: flex; align-items: center; gap: 14px; font-weight: 650; font-size: 38px; letter-spacing: -.03em; }
h1 { position: absolute; left: 58px; top: 128px; font-size: 150px; line-height: .95; font-weight: 650; letter-spacing: -.024em; }
p { position: absolute; left: 64px; top: 290px; font-size: 31px; line-height: 1.38; max-width: 640px; color: #efe9dd; }
</style><img src="${inline(still, "image/png")}"><div class="shade"></div>
<div class="name"><svg viewBox="0 0 64 64" width="50" height="50"><path d="M32 6c5 9 9 14 9 20a9 9 0 0 1-18 0c0-6 4-11 9-20z" fill="#F2A33A"/><path d="M6 38h52c-3 11-13 18-26 18S9 49 6 38z" fill="#C8651B"/></svg>Purna</div>
<h1>Look left.</h1><p>Practice for people who stop noticing one side of the world after a stroke.</p>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width, height } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out, type: "jpeg", quality: 88 });
await browser.close();

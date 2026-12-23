// Prints what an IT team asks, and what's kept until when, as two pages of A4 for a hospital's file:
// web/public/print/it-answers.pdf. The words are the page's own (web/src/components/trust/{answers,rooms}.ts), so run this
// again whenever one of them changes: the edition printed on the paper changes with them, and web-test/trust.test.tsx fails
// while the paper is an old one. It picks the largest type that still fits two pages. Needs Chrome.
//
//   npx esbuild scripts/papers/it-answers.ts --bundle --platform=node --format=esm --packages=external --outfile=.tmp/papers/it-answers.mjs --log-level=warning && node .tmp/papers/it-answers.mjs
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { ANSWERS, CHECKED, checkedWords, CLOUDFLARE, EDITION, HOST } from "../../web/src/components/trust/answers";
import { KEPT } from "../../web/src/components/trust/rooms";
import { bits } from "../../web/src/components/trust/say";
import { SITE } from "../../web/src/lib/facts";

const ROOT = process.cwd(), OUT = resolve(ROOT, "web/public/print/it-answers.pdf"), TMP = resolve(ROOT, ".tmp/papers");
const logo = readFileSync(resolve(ROOT, "web/public/logos/purna-logo.svg"), "utf8");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const say = (text: string) => bits(text).map((x) => (typeof x === "string" ? esc(x) : "b" in x ? `<b>${esc(x.b)}</b>` : `<a href="${esc(x.to.startsWith("/") ? SITE + x.to : x.to)}">${esc(x.a)}</a>`)).join("");
const font = (family: string, pkg: string, file: string, weight: string, more = "") => `@font-face{font-family:"${family}";font-weight:${weight};${more}src:url("file://${ROOT}/node_modules/${pkg}/files/${file}") format("woff2")}`;
const G = ["@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2"] as const;

/** The first page ends after "The data", and the second begins with the list of what's kept. */
const section = (g: (typeof ANSWERS)[number]) => `<section><h2>${esc(g.h)}</h2><dl>${g.list.map((x) => `<div><dt>${esc(x.q)}</dt><dd>${say(x.a)}</dd></div>`).join("")}</dl></section>`;
const kept = `<section class="next"><h2>What’s kept, and until when</h2><table><thead><tr><th scope="col">What</th><th scope="col">Where</th><th scope="col">Until</th></tr></thead><tbody>${KEPT.map((k) => `<tr><th scope="row">${esc(k.what)}</th><td>${say(k.where)}</td><td>${say(k.until)}</td></tr>`).join("")}</tbody></table></section>`;
const cut = ANSWERS.findIndex((g) => g.h === "The data") + 1;

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Purna: answers for an IT team. Edition ${CHECKED} ${EDITION}</title><style>
${font("Gabarito", ...G, "400 900")}${font("Atkinson", "@fontsource-variable/atkinson-hyperlegible-next", "atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")}${font("Digits", ...G, "400 900", "size-adjust:98%;unicode-range:U+0030-0039;")}
@page{size:A4;margin:12mm 15mm 15mm;@bottom-left{content:"Purna is a practice tool, not a medical device.  Edition ${checkedWords}, ${EDITION}";font:400 8pt Digits,Atkinson;color:#5f4c72}@bottom-right{content:counter(page) " of " counter(pages);font:400 8pt Digits,Atkinson;color:#5f4c72}}
*{box-sizing:border-box;margin:0;padding:0}
body{font:400 var(--size)/1.38 Digits,Atkinson,sans-serif;color:#2a1140;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2{font-family:Gabarito;font-weight:800;letter-spacing:-.025em}
header{display:grid;grid-template-columns:1fr 62mm;gap:9mm;align-items:end;padding-bottom:4mm;border-bottom:1.1mm solid #ffb11a}
header svg{display:block;width:31mm;margin-bottom:4mm}h1{font-size:25pt;line-height:1}header p{color:#3d2156}
h2{margin-top:4mm;padding-bottom:1.2mm;font-size:1.4em;line-height:1.1;break-after:avoid}
.next{break-before:page}.next h2{margin-top:0}
dl div{display:grid;grid-template-columns:44mm 1fr;gap:6mm;padding:1.6mm 0;border-top:.25mm solid #cfc2de;break-inside:avoid}
dt{font-weight:650}dd{color:#3d2156;text-wrap:pretty}b{font-weight:650;color:#2a1140}a{color:#5b2f8f;text-underline-offset:.6mm}
table{width:100%;border-collapse:collapse;color:#3d2156}th,td{padding:1.2mm 5mm 1.2mm 0;border-top:.25mm solid #cfc2de;text-align:left;vertical-align:top;font-weight:400;text-wrap:pretty}
thead th{color:#5f4c72;font-size:.92em}tbody th{width:38%;color:#2a1140;font-weight:650}tbody td:nth-child(2){width:28%}td:last-child{padding-right:0}tr{break-inside:avoid}
footer{margin-top:4mm;padding:2.6mm 4mm;border-radius:3mm;background:#fff3da;font-size:.93em;break-inside:avoid}
</style></head><body>
<header><div>${logo.replace("<svg ", '<svg role="img" aria-label="Purna" ')}<h1>Answers for your IT team</h1></div><p>Purna is free home practice for people who stop noticing one side of the world after a stroke. It runs in a browser. The first pilot with people who have neglect is in preparation.</p></header>
<main>${ANSWERS.slice(0, cut).map(section).join("")}${kept}${ANSWERS.slice(cut).map(section).join("")}</main>
<footer>The risks, where the data goes and how Purna is tested: <a href="${SITE}/trust">${HOST}/trust</a>. The edition on that page says whether this copy is still the current one. What Cloudflare does is on Cloudflare’s own pages: ${[["encryption", CLOUDFLARE.atRest], ["history and restoring", CLOUDFLARE.history], ["regions", CLOUDFLARE.where], ["logs", CLOUDFLARE.logs]].map(([name, to]) => `<a href="${to}">${name}</a>`).join(", ")}.</footer>
</body></html>`;

mkdirSync(TMP, { recursive: true });
writeFileSync(resolve(TMP, "it-answers.html"), html);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }), page = await browser.newPage();
await page.goto(`file://${TMP}/it-answers.html`);
await page.evaluate(() => document.fonts.ready);
let done = "";
for (let size = 100; size >= 88 && !done; size--) {                // tenths of a point, from comfortable to the least that's fair
  await page.evaluate((pt) => document.documentElement.style.setProperty("--size", `${pt}pt`), size / 10);
  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true });
  if (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length === 2) { writeFileSync(OUT, pdf); done = `${size / 10} pt, ${Math.round(pdf.length / 1024)} KB`; }
}
await browser.close();
if (!done) throw new Error("It doesn't fit on two pages: shorten an answer.");
console.log(`${OUT}: two pages at ${done}, edition ${CHECKED} ${EDITION}`);

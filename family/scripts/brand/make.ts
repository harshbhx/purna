// Makes every still piece of the brand from the same few shapes and words the site uses: the tab and app icons, the logo kit,
// the pictures a shared link shows, and the two pages to print. Needs Chrome (Playwright's, or an installed one).
//
//   npm run brand            everything
//   npm run brand -- cards   only the pieces named: icons, logos, cards, print
import { chromium, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { CONTACT, SITE } from "../../web/src/lib/facts";
import { flowerFrom, MARK, MARK_ANGLES, MARK_SMALL, petalFor } from "../../web/src/lib/flower";
import { en } from "../../web/src/lib/site-text/en";

const ROOT = process.cwd(), PUBLIC = resolve(ROOT, "web/public"), only = process.argv.slice(2), want = (k: string) => !only.length || only.includes(k);
const MARIGOLD = "#ffb11a", NIGHT = "#2a1140", WHITE = "#ffffff";
/** "purna" as outlines, from the site's own logo. */
const src = readFileSync(resolve(ROOT, "web/src/components/brand/flower.tsx"), "utf8"), WORD = /const WORD = "([^"]+)"/.exec(src)![1];
const petals = (right: string, left: string, d = MARK) => MARK_ANGLES.map((a, i) => `<path d="${d}" fill="${i < 4 ? right : left}" transform="rotate(${a} 50 50)"/>`).join("");
const mark = (right: string, left: string, d = MARK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${petals(right, left, d)}</svg>`;
const wordAt = /<path d=\{WORD\}[^>]*transform="translate\(([^)]+)\)"/.exec(src)![1];
const logo = (right: string, left: string, ink = right) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -729 3548 960"><g transform="translate(0 -729) scale(9.6)">${petals(right, left)}</g><path d="${WORD}" fill="${ink}" transform="translate(${wordAt})"/></svg>`;

const font = (family: string, pkg: string, file: string, weight: string) => `@font-face{font-family:"${family}";font-weight:${weight};src:url("file://${ROOT}/node_modules/${pkg}/files/${file}") format("woff2")}`;
const CSS = `
${font("Gabarito", "@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2", "400 900")}
${font("Atkinson", "@fontsource-variable/atkinson-hyperlegible-next", "atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")}
@font-face{font-family:"Digits";font-weight:400 900;size-adjust:98%;unicode-range:U+0030-0039;src:url("file://${ROOT}/node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2") format("woff2")}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Digits,Atkinson,sans-serif;color:${NIGHT};-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.d{font-family:Gabarito;font-weight:800;letter-spacing:-.028em;line-height:.98;text-wrap:balance}`;
const doc = (css: string, body: string) => `<!doctype html><meta charset="utf-8"><style>${CSS}${css}</style>${body}`;
const TMP = resolve(ROOT, ".tmp/brand");
let page: Page;
/** Lays a page out from a file (so it may use the pictures and letters on disk) and waits for both. */
async function lay(html: string, w: number, h: number) {
  writeFileSync(resolve(TMP, "page.html"), html);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`file://${TMP}/page.html`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
}
const png = async (html: string, w: number, h: number, path: string, clear = false) => { await lay(html, w, h); await page.screenshot({ path, omitBackground: clear }); };

// ---- the tab and the home screen
async function icons() {
  // The right petals turn white on a dark tab bar.
  writeFileSync(resolve(PUBLIC, "favicon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>.r{fill:${NIGHT}}@media(prefers-color-scheme:dark){.r{fill:#fff}}</style>${MARK_ANGLES.map((a, i) => `<path ${i < 4 ? 'class="r"' : `fill="${MARIGOLD}"`} d="${MARK_SMALL}" transform="rotate(${a} 50 50)"/>`).join("")}</svg>\n`);
  const tile = (inset: number, round = 0) => doc(`body{width:100vw;height:100vh;background:${round ? "transparent" : NIGHT}}.t{width:100%;height:100%;background:${NIGHT};border-radius:${round}%;padding:${inset}%}svg{display:block;width:100%;height:100%}`, `<div class="t">${mark(WHITE, MARIGOLD)}</div>`);
  await png(tile(15), 180, 180, resolve(PUBLIC, "apple-touch-icon.png"));
  await png(tile(13, 23), 192, 192, resolve(PUBLIC, "icon-192.png"), true);
  await png(tile(13, 23), 512, 512, resolve(PUBLIC, "icon-512.png"), true);
  await png(tile(21), 512, 512, resolve(PUBLIC, "icon-maskable-512.png"));
  // The old .ico, for the few that still ask: one 32 px picture in the icon's own wrapper.
  const small = resolve(TMP, "32.png");
  await png(doc("body{width:32px;height:32px}svg{display:block;width:32px;height:32px}", mark(NIGHT, MARIGOLD, MARK_SMALL)), 32, 32, small, true);
  const p = readFileSync(small), head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4); head[6] = 32; head[7] = 32; head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(p.length, 14); head.writeUInt32LE(22, 18);
  writeFileSync(resolve(PUBLIC, "favicon.ico"), Buffer.concat([head, p]));
}

// ---- the logo, to download from /brand
async function logos() {
  const out = resolve(PUBLIC, "logos"), kit = resolve(TMP, "purna-brand");
  rmSync(kit, { recursive: true, force: true });
  for (const d of [out, `${kit}/logo`, `${kit}/flower`, `${kit}/app-icon`]) mkdirSync(d, { recursive: true });
  const L: [string, string][] = [
    ["purna-logo", logo(NIGHT, MARIGOLD)], ["purna-logo-night", logo(WHITE, MARIGOLD)], ["purna-logo-marigold", logo(NIGHT, WHITE)], ["purna-logo-one-colour-dark", logo(NIGHT, NIGHT)], ["purna-logo-one-colour-white", logo(WHITE, WHITE)],
  ], M: [string, string][] = [["purna-flower", mark(NIGHT, MARIGOLD)], ["purna-flower-night", mark(WHITE, MARIGOLD)], ["purna-flower-marigold", mark(NIGHT, WHITE)]];
  for (const [name, svg] of [...L, ...M]) {
    const flower = name.includes("flower"), [w, h] = flower ? [1200, 1200] : [2000, Math.round((2000 * 960) / 3548)], dir = `${kit}/${flower ? "flower" : "logo"}`;
    writeFileSync(`${dir}/${name}.svg`, svg + "\n");
    await png(doc(`body{width:${w}px;height:${h}px}svg{display:block;width:100%;height:100%}`, svg), w, h, `${dir}/${name}.png`, true);
    if (["purna-logo", "purna-logo-night", "purna-logo-marigold"].includes(name)) for (const x of ["svg", "png"]) writeFileSync(`${out}/${name}.${x}`, readFileSync(`${dir}/${name}.${x}`));
  }
  for (const f of ["icon-512.png", "icon-maskable-512.png"]) writeFileSync(`${kit}/app-icon/${f}`, readFileSync(resolve(PUBLIC, f)));
  writeFileSync(`${kit}/READ ME.txt`, `PURNA\n${en.tagline}\n${SITE}\n\nThe lit petals are always on the left. Please don't mirror the flower, change its colours or squeeze it. Leave one petal's length of empty space round it.\n\nMarigold ${MARIGOLD}   Night ${NIGHT}   Violet #5b2f8f   Dusk #f4effa   Petal #fff3da   White #ffffff\nHeadlines: Gabarito. Reading: Atkinson Hyperlegible Next. Hindi: Mukta. All three are free, under the SIL Open Font License.\n\nPurna is a practice tool, not a medical device. It has not been tried with patients yet.\nQuestions: ${CONTACT}\n`);
  rmSync(`${out}/purna-brand.zip`, { force: true });
  execFileSync("python3", ["-c", "import shutil,sys; shutil.make_archive(sys.argv[1],'zip',sys.argv[2],'purna-brand')", `${out}/purna-brand`, TMP]);
}

// ---- the picture a shared link shows, 1200 x 630
const pic = (p: string) => `file://${PUBLIC}/media/${p}`;
async function cards() {
  const out = resolve(PUBLIC, "og");
  mkdirSync(out, { recursive: true });
  const base = `body{width:1200px;height:630px;overflow:hidden;position:relative}.logo{position:absolute;left:64px;bottom:56px;width:236px}.logo svg{display:block;width:100%}h1{position:absolute;left:64px;top:60px;font-size:96px;max-width:620px}.pic{position:absolute}`;
  const garden = [2, 4, 6].map((l, i) => `<svg viewBox="0 0 100 100" style="width:${[190, 250, 330][i]}px">${flowerFrom(l, 6, 6, 6).map((p) => `<path d="${petalFor(12)}" transform="rotate(${p.angle} 50 50)" ${p.found ? `fill="${p.side === "L" ? MARIGOLD : WHITE}"` : 'fill="none" stroke="#a88cc8" stroke-width="1" stroke-dasharray="2.4 2"'}/>`).join("")}</svg>`).join("");
  const C: Record<string, [string, string, string]> = {
    home: [`body{background:${MARIGOLD}}.pic{width:832px;left:520px;top:-101px}h1{font-size:104px;max-width:540px}`, en.hero.lines[0], `<img class="pic" src="${pic("story/rest.webp")}">`],
    families: [`body{background:#fff3da}.pic{width:760px;left:640px;top:70px}`, "They aren’t ignoring you.", `<img class="pic" src="${pic("kit/mug.webp")}">`],
    therapists: [`body{background:${NIGHT};color:#fff}h1{max-width:900px;font-size:88px}.row{position:absolute;right:52px;bottom:40px;display:flex;align-items:flex-end;gap:26px}`, "See how they search when you’re not there.", `<div class="row">${garden}</div>`],
    science: [`body{background:#f4effa}.pic{width:640px;left:600px;top:60px}h1{max-width:560px;font-size:84px}`, "What we know, and what nobody knows yet.", `<img class="pic" src="${pic("kit/clock.webp")}">`],
    devices: [`body{background:#170a26;color:#fff}.pic{inset:0;width:1200px;height:630px;object-fit:cover}.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(23 10 38/.92) 18%,rgb(23 10 38/.35) 60%,transparent)}h1{max-width:600px}`, "Next, on your own table.", `<img class="pic" src="${pic("table/lamps.webp")}"><div class="shade"></div>`],
    about: [`body{background:#fff}.pic{width:560px;left:650px;top:30px}h1{max-width:560px;font-size:112px}`, "Purna means whole.", `<img class="pic" src="${pic("kit/drawing.webp")}">`],
    brand: [`body{background:${MARIGOLD}}.pic{width:560px;height:560px;left:600px;top:35px}h1{font-size:88px;max-width:520px}`, en.tagline, `<div class="pic">${mark(NIGHT, WHITE)}</div>`],
    play: [`body{background:#170a26;color:#fff}.pic{inset:0;width:1200px;height:630px;object-fit:cover}.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(23 10 38/.9) 14%,rgb(23 10 38/.2) 60%,transparent)}h1{max-width:560px}`, "Find the whole ones.", `<img class="pic" src="${pic("table/lamps.webp")}"><div class="shade"></div>`],
  };
  for (const [name, [css, h, art]] of Object.entries(C)) {
    const dark = css.includes("color:#fff"), gold = css.includes(`body{background:${MARIGOLD}}`);
    await lay(doc(base + css, `${art}<h1 class="d">${h}</h1><div class="logo">${dark ? logo(WHITE, MARIGOLD) : gold ? logo(NIGHT, WHITE) : logo(NIGHT, MARIGOLD)}</div>`), 1200, 630);
    await page.screenshot({ path: resolve(out, `${name}.jpg`), type: "jpeg", quality: 86 });
    if (name === "home") writeFileSync(resolve(PUBLIC, "og.jpg"), readFileSync(resolve(out, "home.jpg")));             // the address older links still ask for
  }
  // GitHub's own size, for the repository.
  await lay(doc(`${base}${C.home[0]}body{width:1280px;height:640px}.pic{left:590px;top:-96px}`, `${C.home[2]}<h1 class="d">${C.home[1]}</h1><div class="logo">${logo(NIGHT, WHITE)}</div>`), 1280, 640);
  await page.screenshot({ path: resolve(ROOT, "../docs/img/social-preview.jpg"), type: "jpeg", quality: 88 });
}

// ---- two pages to print
async function print() {
  const out = resolve(PUBLIC, "print"), f = en.families;
  mkdirSync(out, { recursive: true });
  const icon = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="${NIGHT}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = [
    icon('<path d="M4 5h12a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H9l-4 4v-4H4z"/>'), icon('<circle cx="12" cy="9" r="2"/><path d="M12 7c0-6 6-3 2 1M12 7c0-6-6-3-2 1M14 9c6 0 3 6-1 2M10 9c-6 0-3 6 1 2M12 12v9"/>'),
    icon('<circle cx="7" cy="14" r="3.6"/><circle cx="17" cy="14" r="3.6"/><path d="M10.6 13.4q1.4-1 2.8 0M3.4 13l1.6-6M20.6 13L19 7"/>'), icon('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/>'),
    icon('<path d="M5 21V4h9v17M14 6l5 2v13M3 21h18M11 12h.01"/>'), icon('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.6a2.4 2.4 0 0 1 0 5H17M8 3v2.4M12 3v2.4"/>'),
  ];
  await lay(doc(`@page{size:A4;margin:0}body{width:210mm;height:297mm;display:flex;flex-direction:column}
    .top{background:${MARIGOLD};padding:15mm 15mm 12mm;border-radius:0 0 11mm 11mm}.top h1{font-size:43pt}.top p{margin-top:5mm;font-size:14.5pt;line-height:1.35;max-width:150mm}
    ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:space-evenly;padding:5mm 15mm 3mm}li{display:grid;grid-template-columns:15mm 1fr;gap:6mm;align-items:center}
    li svg{width:15mm;height:15mm;background:#fff3da;border-radius:50%;padding:3.3mm}li h2{font-size:19pt;line-height:1.1}li p{font-size:12.5pt;line-height:1.35;margin-top:1.2mm;color:#4a3560}
    .foot{border-top:.5mm solid #ddd2ea;margin:0 15mm;padding:5mm 0 10mm;display:grid;grid-template-columns:1fr 1fr;gap:10mm;align-items:end;font-size:10.5pt;line-height:1.35}.foot svg{width:31mm;display:block;margin-bottom:2.5mm}.line{border-bottom:.4mm solid ${NIGHT};height:9mm;margin-top:1mm}`,
    `<div class="top"><h1 class="d">They miss things on one side. They aren’t doing it on purpose.</h1><p>After a stroke, attention can stop reaching one side. It’s called spatial neglect. Here’s what helps when you visit.</p></div>
     <ul>${f.help.map((x, i) => `<li>${ICONS[i]}<div><h2 class="d">${x.t}</h2><p>${x.b}</p></div></li>`).join("")}</ul>
     <div class="foot"><div>${logo(NIGHT, MARIGOLD)}From Kessler Foundation’s guide for families, in our words. ${SITE.replace("https://", "")}</div><div><b>The side they miss</b><div class="line"></div></div></div>`), 794, 1123);
  await page.pdf({ path: resolve(out, "fridge-card.pdf"), printBackground: true, preferCSSPageSize: true });
  const strip = `<div class="strip">${mark(NIGHT, WHITE)}</div>`;
  await lay(doc(`@page{size:A4;margin:0}body{width:210mm;height:297mm;padding:13mm 14mm;display:grid;grid-template-columns:1fr 88mm;gap:12mm}
    h1{font-size:41pt}.lede{margin-top:6mm;font-size:14pt;line-height:1.4}ol{list-style:none;margin-top:11mm;display:grid;gap:7mm;counter-reset:n}li{counter-increment:n;display:grid;grid-template-columns:10mm 1fr;gap:4mm;font-size:13.5pt;line-height:1.38}
    li:before{content:counter(n);display:grid;place-items:center;width:10mm;height:10mm;border-radius:50%;background:${MARIGOLD};font:800 15pt/1 Gabarito}.note{position:absolute;left:14mm;bottom:13mm;width:82mm;font-size:10.5pt;line-height:1.4;color:#4a3560}.note svg{width:31mm;display:block;margin-bottom:3mm}
    .strips{display:flex;justify-content:space-between}.cut{border:.35mm dashed #9a86b2;padding:2.2mm}.strip{width:20mm;height:264mm;background:${MARIGOLD};border-radius:2mm;display:flex;align-items:flex-end;padding:4mm}.strip svg{width:100%}`,
    `<div><h1 class="d">The starting line</h1><p class="lede">A bright line down one edge of the page. When they reach it, they’ve found where the line of words begins.</p>
       <ol><li><span>Cut out a strip.</span></li><li><span>Lay it down the edge they miss: a book, a menu, a letter, the newspaper.</span></li><li><span>Say “find the yellow line first”, and read the first line together.</span></li><li><span>Keep one in the book and one by the chair.</span></li></ol></div>
     <div class="strips">${[1, 2, 3].map(() => `<div class="cut">${strip}</div>`).join("")}</div>
     <div class="note">${logo(NIGHT, MARIGOLD)}Some therapists use a line like this. Ask theirs if it suits them. ${SITE.replace("https://", "")}</div>`), 794, 1123);
  await page.pdf({ path: resolve(out, "starting-line.pdf"), printBackground: true, preferCSSPageSize: true });
}

mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
page = await browser.newPage();
for (const [k, f] of [["icons", icons], ["logos", logos], ["cards", cards], ["print", print]] as const) if (want(k)) { await f(); console.log("made", k); }
await browser.close();

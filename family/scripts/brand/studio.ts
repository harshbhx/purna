// The drawing table every piece of the brand is made on: its colours, its two typefaces, the logo, the flower and the things from the
// breakfast table, as text for a page in Chrome, and the few tools that turn that page into a picture or a PDF.
import { chromium, type Browser, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { encode } from "uqr";
import { flowerFrom, MARK, MARK_ANGLES, petalFor, type Petal } from "../../web/src/lib/flower";
import { KIT, type KitName } from "../../web/src/lib/kit";

export const ROOT = process.cwd(), PUBLIC = resolve(ROOT, "web/public"), TMP = resolve(ROOT, ".tmp/brand");
export const MARIGOLD = "#ffb11a", NIGHT = "#2a1140", DEEP = "#170a26", VIOLET = "#5b2f8f", DUSK = "#f4effa", PETAL = "#fff3da", WHITE = "#ffffff";

/** "purna" as outlines, from the site's own logo. */
const src = readFileSync(resolve(ROOT, "web/src/components/brand/flower.tsx"), "utf8"), WORD = /const WORD = "([^"]+)"/.exec(src)![1];
const wordAt = /<path d=\{WORD\}[^>]*transform="translate\(([^)]+)\)"/.exec(src)![1];
export const petals = (right: string, left: string, d = MARK) => MARK_ANGLES.map((a, i) => `<path d="${d}" fill="${i < 4 ? right : left}" transform="rotate(${a} 50 50)"/>`).join("");
export const mark = (right: string, left: string, d = MARK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${petals(right, left, d)}</svg>`;
export const logo = (right: string, left: string, ink = right) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -729 3548 960"><g transform="translate(0 -729) scale(9.6)">${petals(right, left)}</g><path d="${WORD}" fill="${ink}" transform="translate(${wordAt})"/></svg>`;
/** Half the mark, for a piece whose own edge cuts the flower in two: the four on the right, or the four on the left. */
export const halfMark = (side: "L" | "R", ink: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${side === "L" ? 0 : 50} 0 50 100">${MARK_ANGLES.filter((a) => (a < 180) === (side === "R")).map((a) => `<path d="${MARK}" fill="${ink}" transform="rotate(${a} 50 50)"/>`).join("")}</svg>`;
/** A round's flower: found petals are filled, the others are an outline. */
export const flower = (of: Petal[], right = WHITE, left = MARIGOLD, rim = "#a88cc8", line = 1) => `<svg viewBox="-1 -1 102 102">${of.map((p) => `<path d="${petalFor(of.length)}" transform="rotate(${p.angle} 50 50)" ${p.found ? `fill="${p.side === "L" ? left : right}"` : `fill="none" stroke="${rim}" stroke-width="${line}" stroke-dasharray="2.6 2.1" stroke-linecap="round"`}/>`).join("")}</svg>`;
export { flowerFrom };

const font = (family: string, file: string, weight: string, more = "") => `@font-face{font-family:"${family}";font-weight:${weight};${more}src:url("file://${ROOT}/node_modules/${file}") format("woff2")}`;
const GABARITO = "@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2";
const CSS = `
${font("Gabarito", GABARITO, "400 900")}
${font("Atkinson", "@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")}
${font("Mukta", "@fontsource/mukta/files/mukta-devanagari-600-normal.woff2", "600")}
${font("Mukta Vaani", "../web/src/fonts/mukta-vaani-gujarati-600-normal.woff2", "600")}
${font("Digits", GABARITO, "400 900", "size-adjust:98%;unicode-range:U+0030-0039;")}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Digits,Atkinson,Mukta,sans-serif;color:${NIGHT};-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.d{font-family:Gabarito;font-weight:800;letter-spacing:-.028em;line-height:.98;text-wrap:balance}`;
export const doc = (css: string, body: string, title = "Purna") => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${title}</title><style>${CSS}${css}</style>${body}</html>`;

export const pic = (p: string) => `file://${PUBLIC}/media/${p}`;
/** A thing from the kit, `w` wide without its shadow, with its own left top corner at x, y. `turn`: degrees, about its middle. */
export const thing = (name: KitName, w: number, x: number, y: number, turn = 0) => {
  const { size, box } = KIT[name], k = w / (box[2] - box[0]), at = `${((box[0] + box[2]) / 2) * k}px ${((box[1] + box[3]) / 2) * k}px`;
  return `<img class="pic" src="${pic(`kit/${name}.webp`)}" style="width:${size[0] * k}px;left:${x - box[0] * k}px;top:${y - box[1] * k}px${turn ? `;rotate:${turn}deg;transform-origin:${at}` : ""}">`;
};
/** The plate by its rim: how wide across, and where its middle is. Half eaten (twice: `rest` matches the other two exactly), turned round, or finished. */
const PLATES = { half: ["kit/plate", 1496, 682, 1186], rest: ["story/rest", 1700, 850, 996], turned: ["story/turned", 1700, 850, 996], clean: ["story/clean", 1700, 850, 996] } as const;
export const plate = (which: keyof typeof PLATES, across: number, x: number, y: number) => {
  const [file, w, mid, rim] = PLATES[which], k = across / rim;
  return `<img class="pic" src="${pic(`${file}.webp`)}" style="width:${w * k}px;left:${x - mid * k}px;top:${y - mid * k}px">`;
};

/** An address as a square code: night on white, one path, with the quiet edge scanners need. */
export const qr = (text: string) => {
  const { data, size } = encode(text, { ecc: "M", border: 4 });
  return `<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="Square code for ${text}"><path fill="#fff" d="M0 0h${size}v${size}h-${size}z"/><path fill="${NIGHT}" d="${data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("")}"/></svg>`;
};

let browser: Browser;
const pages = new Map<number, Page>();
export async function open() {
  mkdirSync(TMP, { recursive: true });
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
}
export const close = () => browser.close();
/** Lays a page out from a file (so it may use the pictures and letters on disk) and waits for both. Stops if a picture or a typeface
 *  didn't come. `fine`: how many dots to a pixel, for pictures that go on paper. */
export async function lay(html: string, w: number, h: number, fine = 1) {
  if (!pages.has(fine)) pages.set(fine, await browser.newPage({ deviceScaleFactor: fine }));
  const page = pages.get(fine)!;
  writeFileSync(resolve(TMP, "page.html"), html);
  await page.setViewportSize({ width: Math.ceil(w), height: Math.ceil(h) });
  await page.goto(`file://${TMP}/page.html`);
  const missing = await page.evaluate(async () => {
    await document.fonts.ready;
    const pictures = await Promise.all([...document.images].map((i) => i.decode().then(() => "", () => i.src)));
    return [...pictures, ...[...document.fonts].filter((f) => f.status === "error").map((f) => f.family)].filter(Boolean);
  });
  if (missing.length) throw new Error(`couldn't load ${missing.join(", ")}`);
  return page;
}
/** A picture of a page. A very small one is cut from a larger window: Chrome sometimes never finishes one under some 32 pixels. */
export const png = async (html: string, w: number, h: number, path: string, clear = false) => { await (await lay(html, w < 64 ? 200 : w, h < 64 ? 200 : h)).screenshot({ path, omitBackground: clear, clip: { x: 0, y: 0, width: w, height: h } }); };

const readings: object[] = [];
/** A picture with words on it (a JPEG if its name says so), and a second one of what lies behind them, for `readable`. */
export async function shoot(html: string, w: number, h: number, path: string) {
  const page = await lay(html, w, h), name = path.split("/").pop()!.replace(/\.\w+$/, "");
  await page.screenshot({ path, ...(path.endsWith(".jpg") ? { type: "jpeg", quality: 86 } : {}) });
  const lines = await page.evaluate(() => {
    const out: { x: number; y: number; w: number; h: number; ink: string; words: string }[] = [], add = (r: DOMRect, ink: string, words: string) => { if (r.width > 1) out.push({ x: r.x, y: r.y, w: r.width, h: r.height, ink, words }); };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const words = n.textContent!.trim(), el = n.parentElement!, svg = el.closest("svg");
      if (!words || el.closest("circle")) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      if (svg) { if (!svg.closest(".table")) add(el.getBoundingClientRect(), getComputedStyle(el).fill, words); } else for (const r of range.getClientRects()) add(r, getComputedStyle(el).color, words);
    }
    for (const s of document.querySelectorAll<SVGPathElement>(".sign svg > path, .logo svg > path")) add(s.getBoundingClientRect(), getComputedStyle(s).fill, "the logo");
    return out;
  });
  await page.addStyleTag({ content: "*{color:transparent!important}.sign,.logo{visibility:hidden}" });
  const bare = `${TMP}/bare-${name}.png`;
  await page.screenshot({ path: bare });
  readings.push({ name, bare, lines });
}
/** Stops when any line of words has less than 4.5 to 1 against what's really behind it. */
export const readable = () => { if (readings.length) console.log(finish("readable", readings.splice(0))); };

/** Millimetres of paper in the pixels Chrome lays a page out with. */
export const mm = (v: number) => (v * 96) / 25.4;
/** A PDF a screen reader can follow, at the size its own @page says. */
export const pdf = async (html: string, w: number, h: number, path: string) => { await (await lay(html, mm(w), mm(h))).pdf({ path, printBackground: true, preferCSSPageSize: true, tagged: true }); };

/** The finishing done in Python: JPEGs without colour fringes, small previews, a PDF's boxes and inks, the zip, reading a code back. */
export const finish = (what: string, jobs: unknown) => execFileSync("python3", [resolve(ROOT, "scripts/brand/finish.py"), what], { input: JSON.stringify(jobs), encoding: "utf8", stdio: ["pipe", "pipe", "inherit"], maxBuffer: 1 << 26 }).trim();

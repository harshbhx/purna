// Makes every still piece of the brand from the same few shapes and words the site uses: the tab and app icons, the logo kit,
// the pictures a shared link shows, the pictures for social media, and everything to print. Needs Chrome (Playwright's, or an
// installed one) and Python with Pillow and pypdf.
//
//   npm run brand                 everything
//   npm run brand -- cards        only the pieces named: icons, logos, cards, guides, print, readme, social, posts, stories, paper, kit
//   npm run brand -- posts:plate  one of them, by its name in web/src/components/brand/pack.ts
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SITE } from "../../web/src/lib/facts";
import { deal, STEPS } from "../../web/src/components/paper/deal";
import { LINE, pathOf, THINGS } from "../../web/src/components/paper/things";
import { flowerFrom, MARK_ANGLES, MARK_SMALL, petalFor } from "../../web/src/lib/flower";
import { DRAWN } from "../../web/src/lib/guide-art";
import { en } from "../../web/src/lib/site-text/en";
import { gu } from "../../web/src/lib/site-text/gu";
import { hi } from "../../web/src/lib/site-text/hi";
import { CUP, OUT } from "../../web/src/components/testers/cup";
import { library } from "../markdown";
import { kit } from "./kit";
import { paper } from "./paper";
import { posts, search, social, stories } from "./social";
import { close, doc, lay, logo, mark, MARIGOLD, NIGHT, open, pic, plate, png, PUBLIC, readable, ROOT, shoot, thing, TMP, WHITE } from "./studio";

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

// ---- the logo, to download from /brand. Two of each kind stand on the page, the rest are in the kit (kit.ts).
async function logos() {
  const out = resolve(PUBLIC, "logos"), work = resolve(TMP, "kit");
  rmSync(work, { recursive: true, force: true });
  for (const d of [out, `${work}/logo`, `${work}/flower`]) mkdirSync(d, { recursive: true });
  const L: [string, string][] = [
    ["purna-logo", logo(NIGHT, MARIGOLD)], ["purna-logo-night", logo(WHITE, MARIGOLD)], ["purna-logo-marigold", logo(NIGHT, WHITE)], ["purna-logo-one-colour-dark", logo(NIGHT, NIGHT)], ["purna-logo-one-colour-white", logo(WHITE, WHITE)],
  ], M: [string, string][] = [["purna-flower", mark(NIGHT, MARIGOLD)], ["purna-flower-night", mark(WHITE, MARIGOLD)], ["purna-flower-marigold", mark(NIGHT, WHITE)]];
  for (const [name, svg] of [...L, ...M]) {
    const flower = name.includes("flower"), [w, h] = flower ? [1200, 1200] : [2000, Math.round((2000 * 960) / 3548)], dir = `${work}/${flower ? "flower" : "logo"}`;
    writeFileSync(`${dir}/${name}.svg`, svg + "\n");
    await png(doc(`body{width:${w}px;height:${h}px}svg{display:block;width:100%;height:100%}`, svg), w, h, `${dir}/${name}.png`, true);
    if (["purna-logo", "purna-logo-night", "purna-logo-marigold"].includes(name)) for (const x of ["svg", "png"]) writeFileSync(`${out}/${name}.${x}`, readFileSync(`${dir}/${name}.${x}`));
  }
}

/** A practice sheet from /paper, lying a little askew, `w` pixels wide: the page's own drawing and its own dealing. */
function practice(number: number, w: number, x: number, y: number) {
  const k = w / 297, size = STEPS[0].size * 10, items = deal(1, number).map((it) => { const d = THINGS.flowers[it.chip ? "broken" : "whole"], s = size / 100; return `<g transform="translate(${it.x * 10} ${it.u * 10}) scale(${it.chip === "R" ? -s : s} ${s})"><path d="${pathOf(d.lines)}" fill="none" stroke="#000" stroke-width="${LINE}" stroke-linecap="round" stroke-linejoin="round"/>${d.dots.map((o) => `<circle cx="${o.at[0]}" cy="${o.at[1]}" r="${o.r}"/>`).join("")}</g>`; }).join("");
  return `<svg class="pic" viewBox="0 0 297 210" style="left:${x}px;top:${y}px;width:${w}px;height:${210 * k}px;rotate:-5deg;background:#fff;box-shadow:16px 26px 50px -14px rgb(23 10 38/.5)"><rect x="16" y="26" width="5" height="150" rx="2.5" fill="${MARIGOLD}" stroke="#000" stroke-width=".4"/><g transform="translate(148.5 101)">${items}</g></svg>`;
}

// ---- the picture a shared link shows, 1200 x 630
async function cards(one?: string) {
  const out = resolve(PUBLIC, "og");
  mkdirSync(out, { recursive: true });
  const base = `body{width:1200px;height:630px;overflow:hidden;position:relative}.logo{position:absolute;left:64px;bottom:56px;width:236px}.logo svg{display:block;width:100%}h1{position:absolute;left:64px;top:60px;font-size:96px;max-width:620px}.pic{position:absolute}`;
  const garden = [2, 4, 6].map((l, i) => `<svg viewBox="0 0 100 100" style="width:${[190, 250, 330][i]}px">${flowerFrom(l, 6, 6, 6).map((p) => `<path d="${petalFor(12)}" transform="rotate(${p.angle} 50 50)" ${p.found ? `fill="${p.side === "L" ? MARIGOLD : WHITE}"` : 'fill="none" stroke="#a88cc8" stroke-width="1" stroke-dasharray="2.4 2"'}/>`).join("")}</svg>`).join("");
  // A cup of tea whose middle is at x, y, with thirty dots round it: one for each second you wait before you help.
  const tea = (r: number, x: number, y: number) => thing("mug", (616 * r) / CUP.r, x - ((CUP.x - 52) * r) / CUP.r, y - ((CUP.y - 52) * r) / CUP.r) + `<svg viewBox="-300 -300 600 600" style="position:absolute;width:600px;left:${x - 300}px;top:${y - 300}px">${Array.from({ length: 30 }, (_, i) => `<circle r="12" transform="rotate(${i * 12}) translate(0 ${-OUT * r})" ${i > 0 && i < 18 ? `fill="${NIGHT}"` : `fill="none" stroke="${NIGHT}" stroke-width="4.4"`}/>`).join("")}</svg>`;
  const C: Record<string, [string, string, string]> = {
    home: [`body{background:${MARIGOLD}}h1{font-size:104px;max-width:540px}`, en.hero.lines[0], plate("half", 521.7, 936, 315.2)],
    families: [`body{background:#fff3da}.pic{width:760px;left:640px;top:70px}`, "They aren’t ignoring you.", `<img class="pic" src="${pic("kit/mug.webp")}">`],
    therapists: [`body{background:${NIGHT};color:#fff}h1{max-width:900px;font-size:88px}.row{position:absolute;right:52px;bottom:40px;display:flex;align-items:flex-end;gap:26px}`, "See how they search when you’re not there.", `<div class="row">${garden}</div>`],
    science: [`body{background:#f4effa}.pic{width:640px;left:600px;top:60px}h1{max-width:560px;font-size:84px}`, "What we know, and what nobody knows yet.", `<img class="pic" src="${pic("kit/clock.webp")}">`],
    devices: [`body{background:#170a26;color:#fff}.pic{inset:0;width:1200px;height:630px;object-fit:cover}.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(23 10 38/.92) 18%,rgb(23 10 38/.35) 60%,transparent)}h1{max-width:600px}`, "Next, on your own table.", `<img class="pic" src="${pic("table/lamps.webp")}"><div class="shade"></div>`],
    look: [`body{background:${NIGHT};color:#fff}.pic{width:1563px;height:630px;left:-78px}.shade{position:absolute;inset:0;background:radial-gradient(56% 66% at 14% 12%,rgb(255 255 255/.62),transparent),radial-gradient(46% 42% at 12% 100%,rgb(23 10 38/.7),transparent)}h1{left:52px;top:52px;font-size:71px;max-width:450px;color:${NIGHT}}.logo{left:52px;bottom:46px}`, "Look through any headset.", `<img class="pic" src="${pic("look/still-wide.webp")}"><div class="shade"></div>`],
    along: [`body{background:${NIGHT};color:#fff}.pic{width:800px;left:458px;top:26px}h1{left:56px;font-size:80px;max-width:380px}.logo{left:56px}`, "See where they look.", `<img class="pic" src="${pic("along/table.webp")}">`],
    about: [`body{background:#fff}.pic{width:560px;left:650px;top:30px}h1{max-width:560px;font-size:112px}`, "Purna means whole.", `<img class="pic" src="${pic("kit/drawing.webp")}">`],
    brand: [`body{background:${MARIGOLD}}.pic{width:560px;height:560px;left:600px;top:35px}h1{font-size:88px;max-width:520px}`, en.tagline, `<div class="pic">${mark(NIGHT, WHITE)}</div>`],
    results: [`body{background:#f4effa}h1{font-size:88px;max-width:470px}`, "What the simulated players show.", search(9, 820, 315)],
    pilot: [`body{background:${NIGHT};color:#fff}.pic{width:980px;left:420px;top:-160px}h1{font-size:88px;max-width:460px}`, "The first pilot needs a clinic.", `<img class="pic" src="${pic("story/table.webp")}">`],
    trust: [`body{background:#fff}h1{font-size:112px;max-width:520px}`, "Check for yourself.", thing("book", 700, 560, 74) + thing("glasses", 380, 676, 300, -14)],
    partners: [`body{background:#fff3da}.pic{width:640px;left:560px;top:-30px;height:690px;object-fit:cover;object-position:100% 50%}h1{font-size:88px;max-width:480px}`, "Help us find out if it helps.", `<img class="pic" src="${pic("scenes/hands.webp")}">`],
    paper: [`body{background:${MARIGOLD}}h1{font-size:80px;max-width:470px}`, "Practice for the side they miss, on paper.", practice(2002, 900, 566, 66)],
    testers: [`body{background:${MARIGOLD}}h1{font-size:88px;max-width:500px}`, "Twenty minutes, and a cup of tea.", tea(132, 862, 315)],
    play: [`body{background:#170a26;color:#fff}.pic{inset:0;width:1200px;height:630px;object-fit:cover}.shade{position:absolute;inset:0;background:linear-gradient(90deg,rgb(23 10 38/.92) 24%,rgb(23 10 38/.2) 64%,transparent)}h1{max-width:560px}`, "Find the whole ones.", `<img class="pic" src="${pic("table/lamps.webp")}"><div class="shade"></div>`],
  };
  // The same two for the pages in Hindi and Gujarati (scripts/languages.ts).
  for (const [lang, t, size] of [["hi", hi, 84], ["gu", gu, 74]] as const) {
    const own = `h1.d{font-family:Mukta,"Mukta Vaani";font-weight:600;letter-spacing:0;line-height:1.3;top:40px;font-size:${size}px}`;
    C[`home-${lang}`] = [C.home[0] + own, t.hero.lines[0], C.home[2]];
    C[`families-${lang}`] = [C.families[0] + own, t.families.h, C.families[2]];
  }
  for (const [name, [css, h, art]] of Object.entries(C)) {
    if (one && one !== name) continue;
    const dark = css.includes("color:#fff"), gold = css.includes(`body{background:${MARIGOLD}}`);
    await shoot(doc(base + css, `${art}<h1 class="d">${h}</h1><div class="logo">${dark ? logo(WHITE, MARIGOLD) : gold ? logo(NIGHT, WHITE) : logo(NIGHT, MARIGOLD)}</div>`), 1200, 630, resolve(out, `${name}.jpg`));
    if (name === "home") writeFileSync(resolve(PUBLIC, "og.jpg"), readFileSync(resolve(out, "home.jpg")));             // the address older links still ask for
  }
  readable();
  if (one && one !== "home") return;
  // GitHub's own size, for the repository.
  const page = await lay(doc(`${base}${C.home[0]}body{width:1280px;height:640px}`, `${plate("half", 521.7, 1006, 320.2)}<h1 class="d">${C.home[1]}</h1><div class="logo">${logo(NIGHT, WHITE)}</div>`), 1280, 640);
  await page.screenshot({ path: resolve(ROOT, "../docs/img/social-preview.jpg"), type: "jpeg", quality: 88 });
}

// ---- the same for every guide, with its question on it (guides:driving-with-neglect makes that one)
async function guides(one?: string) {
  const out = resolve(PUBLIC, "og/guides"), GROUND = { petal: ["#fff3da", NIGHT], dusk: ["#f4effa", NIGHT], marigold: [MARIGOLD, NIGHT], night: [NIGHT, WHITE] };
  mkdirSync(out, { recursive: true });
  const ART: Record<string, string> = {
    plate: thing("plate", 560, 700, 88), clock: thing("clock", 500, 676, 66), mug: thing("mug", 590, 676, 116), glasses: thing("glasses", 530, 612, 262), pills: thing("pills", 246, 824, 74), drawing: thing("drawing", 440, 700, 44), book: thing("book", 640, 660, 104),
    table: `<img class="pic" src="${pic("table/flowers.webp")}" style="left:680px;top:0;width:520px;height:630px;object-fit:cover">`,
    daisy: thing("daisy", 560, 690, 74),
  };
  // The ones that aren't photographs are drawn from the same shapes as on the page.
  const drawn = (name: string, ink: string, lit: string) => {
    const { box, card, shapes } = DRAWN[name], [left, top, height] = card.at;
    return `<svg class="pic" viewBox="${(card.box ?? box).join(" ")}" style="left:${left}px;top:${top}px;height:${height}px">${shapes.map((s) => { const c = s.paint === "lit" ? lit : ink; return `<path d="${s.d}"${s.move ? ` transform="${s.move}"` : ""} ${s.line ? `fill="none" stroke="${c}" stroke-width="${s.line}" stroke-linecap="round" stroke-linejoin="round"` : `fill="${c}"${s.paint === "soft" ? ' opacity=".2"' : ""}`}/>`; }).join("")}</svg>`;
  };
  for (const g of library().pages.filter((p) => p.shelf === "guides" && (!one || p.id === one))) {
    const [ground, ink] = GROUND[g.ground], lit = g.ground === "marigold" ? WHITE : MARIGOLD, size = g.title.length > 52 ? 68 : g.title.length > 36 ? 78 : 92;
    const page = await lay(doc(`body{width:1200px;height:630px;overflow:hidden;position:relative;background:${ground};color:${ink}}.pic{position:absolute}h1{position:absolute;left:64px;top:60px;max-width:560px;font-size:${size}px}.logo{position:absolute;left:64px;bottom:56px;width:236px}.logo svg{display:block;width:100%}`,
      `${ART[g.art!] ?? drawn(g.art!, ink, lit)}<h1 class="d">${g.title}</h1><div class="logo">${logo(ink, lit)}</div>`), 1200, 630);
    await page.screenshot({ path: resolve(out, `${g.id}.jpg`), type: "jpeg", quality: 84 });
  }
}

// ---- the pictures in README.md
async function readme() {
  const out = resolve(ROOT, "../docs/img/readme"), webp = (from: string, to: string) => execFileSync("python3", ["-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], quality=88, method=6)", from, resolve(out, to)]);
  mkdirSync(out, { recursive: true });
  const tmp = resolve(TMP, "readme.png");
  await png(doc(`body{width:1760px;height:800px;background:transparent}.p{position:relative;width:100%;height:100%;overflow:hidden;border-radius:56px;background:${MARIGOLD}}.pic{position:absolute}.logo{position:absolute;left:88px;top:84px;width:330px}.logo svg{display:block;width:100%}h1{position:absolute;left:88px;top:262px;max-width:860px;font-size:122px}p{position:absolute;left:88px;bottom:84px;max-width:700px;font-size:31px;line-height:1.4}`,
    `<div class="p">${thing("plate", 880, 990, 92)}<div class="logo">${logo(NIGHT, WHITE)}</div><h1 class="d">${en.tagline}</h1><p>Free practice at home for people who stop noticing one side of the world after a stroke.</p></div>`), 1760, 800, tmp, true);
  webp(tmp, "hero.webp");
  // His home from above, with the side he misses in the dark: the picture the home page's film comes to.
  await png(doc(`body{width:1760px;height:898px;background:transparent}.p{position:relative;width:100%;height:100%;overflow:hidden;border-radius:56px;background:${NIGHT};color:#fff}.pic{position:absolute;inset:0;width:100%;height:100%}
    .veil{position:absolute;inset:0;background:linear-gradient(90deg,rgb(31 14 50/.95),rgb(31 14 50/.88) 36%,rgb(31 14 50/0) 58%)}h1{position:absolute;left:88px;top:252px;width:640px;font-size:104px}p{position:absolute;left:92px;top:628px;width:560px;font:400 34px/1.35 Atkinson}`,
    `<div class="p"><img class="pic" src="${pic("story/home-wide.webp")}"><div class="veil"></div><h1 class="d">${en.hero.lines[2]}</h1><p>${en.hero.homeSub}</p></div>`), 1760, 898, tmp, true);
  webp(tmp, "home.webp");
  // How a round ends: four of six found on the left, all six on the right.
  const flower = flowerFrom(4, 6, 6, 6).map((p) => `<path d="${petalFor(12)}" transform="rotate(${p.angle} 50 50)" ${p.found ? `fill="${p.side === "L" ? MARIGOLD : WHITE}"` : 'fill="none" stroke="#a88cc8" stroke-width="1" stroke-dasharray="2.4 2"'}/>`).join("");
  await png(doc(`body{width:1200px;height:960px;background:${NIGHT};color:#fff;position:relative}svg{position:absolute;left:265px;top:70px;width:670px}.n{position:absolute;bottom:64px;font-size:76px}.n small{display:block;margin-top:14px;font:400 32px/1 Atkinson;letter-spacing:0;color:#cdb9e4}`,
    `<svg viewBox="0 0 100 100">${flower}</svg><div class="n d" style="left:84px">4 of 6<small>on the left</small></div><div class="n d" style="right:84px;text-align:right">6 of 6<small>on the right</small></div>`), 1200, 960, tmp);
  webp(tmp, "flower.webp");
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
  let page = await lay(doc(`@page{size:A4;margin:0}body{width:210mm;height:297mm;display:flex;flex-direction:column}
    .top{background:${MARIGOLD};padding:15mm 15mm 12mm;border-radius:0 0 11mm 11mm}.top h1{font-size:43pt}.top p{margin-top:5mm;font-size:14.5pt;line-height:1.35;max-width:150mm}
    ul{list-style:none;flex:1;display:flex;flex-direction:column;justify-content:space-evenly;padding:5mm 15mm 3mm}li{display:grid;grid-template-columns:15mm 1fr;gap:6mm;align-items:center}
    li svg{width:15mm;height:15mm;background:#fff3da;border-radius:50%;padding:3.3mm}li h2{font-size:19pt;line-height:1.1}li p{font-size:12.5pt;line-height:1.35;margin-top:1.2mm;color:#4a3560}
    .foot{border-top:.5mm solid #ddd2ea;margin:0 15mm;padding:5mm 0 10mm;display:grid;grid-template-columns:1fr 1fr;gap:10mm;align-items:end;font-size:10.5pt;line-height:1.35}.foot svg{width:31mm;display:block;margin-bottom:2.5mm}.line{border-bottom:.4mm solid ${NIGHT};height:9mm;margin-top:1mm}`,
    `<div class="top"><h1 class="d">They miss things on one side. They aren’t doing it on purpose.</h1><p>After a stroke, attention can stop reaching one side. It’s called spatial neglect. Here’s what helps when you visit.</p></div>
     <ul>${f.help.map((x, i) => `<li>${ICONS[i]}<div><h2 class="d">${x.t}</h2><p>${x.b}</p></div></li>`).join("")}</ul>
     <div class="foot"><div>${logo(NIGHT, MARIGOLD)}From Kessler Foundation’s guide for families, in our words. ${SITE.replace("https://", "")}</div><div><b>The side they miss</b><div class="line"></div></div></div>`, "They miss things on one side. A card for the fridge"), 794, 1123);
  await page.pdf({ path: resolve(out, "fridge-card.pdf"), printBackground: true, preferCSSPageSize: true, tagged: true });
  const strip = `<div class="strip">${mark(NIGHT, WHITE)}</div>`;
  page = await lay(doc(`@page{size:A4;margin:0}body{width:210mm;height:297mm;padding:13mm 14mm;display:grid;grid-template-columns:1fr 88mm;gap:12mm}
    h1{font-size:41pt}.lede{margin-top:6mm;font-size:14pt;line-height:1.4}ol{list-style:none;margin-top:11mm;display:grid;gap:7mm;counter-reset:n}li{counter-increment:n;display:grid;grid-template-columns:10mm 1fr;gap:4mm;font-size:13.5pt;line-height:1.38}
    li:before{content:counter(n);display:grid;place-items:center;width:10mm;height:10mm;border-radius:50%;background:${MARIGOLD};font:800 15pt/1 Gabarito}.note{position:absolute;left:14mm;bottom:13mm;width:82mm;font-size:10.5pt;line-height:1.4;color:#4a3560}.note svg{width:31mm;display:block;margin-bottom:3mm}
    .strips{display:flex;justify-content:space-between}.cut{border:.35mm dashed #9a86b2;padding:2.2mm}.strip{width:20mm;height:264mm;background:${MARIGOLD};border-radius:2mm;display:flex;align-items:flex-end;padding:4mm}.strip svg{width:100%}`,
    `<div><h1 class="d">The starting line</h1><p class="lede">A bright line down one edge of the page. When they reach it, they’ve found where the line of words begins.</p>
       <ol><li><span>Cut out a strip.</span></li><li><span>Lay it down the edge they miss: a book, a menu, a letter, the newspaper.</span></li><li><span>Say “find the yellow line first”, and read the first line together.</span></li><li><span>Keep one in the book and one by the chair.</span></li></ol></div>
     <div class="strips">${[1, 2, 3].map(() => `<div class="cut">${strip}</div>`).join("")}</div>
     <div class="note">${logo(NIGHT, MARIGOLD)}Some therapists use a line like this. Ask theirs if it suits them. ${SITE.replace("https://", "")}</div>`, "The starting line. Strips to cut out"), 794, 1123);
  await page.pdf({ path: resolve(out, "starting-line.pdf"), printBackground: true, preferCSSPageSize: true, tagged: true });
}

const only = process.argv.slice(2), one = (k: string) => only.find((x) => x.startsWith(`${k}:`))?.slice(k.length + 1), want = (k: string) => !only.length || only.includes(k) || !!one(k);
await open();
for (const [k, f] of [["icons", icons], ["logos", logos], ["cards", cards], ["guides", guides], ["print", print], ["readme", readme], ["social", social], ["posts", posts], ["stories", stories], ["paper", paper], ["kit", kit]] as const) if (want(k)) { await f(one(k)); console.log("made", k); }
await close();

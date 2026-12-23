// Pictures for social media, one idea on each: the profile picture, the covers, the posts (tall and wide) and three stories.
// Their names, words and descriptions are in web/src/components/brand/pack.ts; how each one looks is here.
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { COVERS, HOST, POSTS, PREVALENCE, STORIES } from "../../web/src/components/brand/pack";
import { doc, DUSK, finish, flower, flowerFrom, logo, mark, MARIGOLD, NIGHT, PETAL, pic, plate, png, PUBLIC, readable, shoot, thing, TMP, WHITE } from "./studio";

type Shape = "tall" | "wide";
const SIZE: Record<Shape, [number, number]> = { tall: [1080, 1350], wide: [1200, 675] };
interface Look { ground: string; ink?: string; tone?: "light" | "night" | "marigold"; tall: [css: string, body: string]; wide: [css: string, body: string] }
const LOGO = { light: [NIGHT, MARIGOLD], night: [WHITE, MARIGOLD], marigold: [NIGHT, WHITE] } as const;

/** What every post shares: a headline, a line under it, a small line for a source, and one signature at the foot. */
const BASE: Record<Shape, string> = {
  tall: `h1{left:70px;top:66px;font-size:150px}p{left:75px;font-size:46px;line-height:1.28}small{left:75px;font-size:31px;line-height:1.35;text-wrap:balance}.sign{left:72px;bottom:64px;width:172px}`,
  wide: `h1{left:58px;top:52px;font-size:104px}p{left:62px;font-size:35px;line-height:1.3}small{left:62px;font-size:23px;line-height:1.35;text-wrap:balance}.sign{left:60px;bottom:48px;width:146px}`,
};
/** Ten plates set close, three, four and three: the four in the middle row still have half their food. `x`, `y`: the middle of them all. */
const ten = (d: number, x: number, y: number) => {
  const step = d * 1.05, at = (n: number, row: number) => Array.from({ length: n }, (_, i) => plate(row ? "clean" : "half", d, x + (i - (n - 1) / 2) * step, y + row * step * 0.875)).join("");
  return at(3, -1) + at(4, 0) + at(3, 1);
};

/** A search from above, from the first of the example's simulated rounds. `k`: pixels for a centimetre of table. */
interface Item { id: number; x: number; u: number; kind: string; chip: "L" | "R" | null }
const round = (JSON.parse(readFileSync(resolve(PUBLIC, "demo/sessions.json"), "utf8")) as { near: { items: Item[]; events: { id: number; r: string }[] } }[])[0].near;
export function search(k: number, x: number, y: number) {
  const r = 3 * k, at = (i: Item) => [i.x * k, i.u * k] as const, found = round.events.filter((e) => e.r === "lit").map((e) => round.items.find((i) => i.id === e.id)!);
  const broken = (i: Item) => { const [cx, cy] = at(i), g = 0.72, m = i.chip === "L" ? Math.PI : 0, q = (a: number) => `${cx + r * 0.8 * Math.cos(a)},${cy + r * 0.8 * Math.sin(a)}`; return `<path d="M${q(m + g)}A${r * 0.8} ${r * 0.8} 0 1 1 ${q(m - g)}" fill="none" stroke="#8d70b3" stroke-width="${k * 0.4}" stroke-linecap="round"/>`; };
  const missed = (i: Item) => { const [cx, cy] = at(i); return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="${k * 0.5}" stroke-dasharray="${k * 1.15} ${k * 0.95}" stroke-linecap="round"/>`; };
  return `<svg class="pic table" style="left:${x - 36 * k}px;top:${y - 24 * k}px;width:${72 * k}px;height:${48 * k}px;overflow:visible" viewBox="${-36 * k} ${-24 * k} ${72 * k} ${48 * k}">
    <rect x="${-36 * k}" y="${-24 * k}" width="${72 * k}" height="${48 * k}" rx="${4.4 * k}" fill="#3b1f58"/>
    ${round.items.filter((i) => i.kind !== "whole").map(broken).join("")}${round.items.filter((i) => i.kind === "whole" && !found.includes(i)).map(missed).join("")}
    <polyline points="${found.map((i) => at(i).join(",")).join(" ")}" fill="none" stroke="#fff" stroke-width="${k * 0.5}" stroke-linejoin="round"/>
    ${found.map((i, n) => { const [cx, cy] = at(i); return `<circle cx="${cx}" cy="${cy}" r="${r * 1.02}" fill="${MARIGOLD}"/><text x="${cx}" y="${cy + k * 1.12}" text-anchor="middle" style="font:800 ${k * 3.1}px Gabarito" fill="${NIGHT}">${n + 1}</text>`; }).join("")}</svg>`;
}
/** The breakfast table from the home page's test: eleven berries on the right, four things on the left. */
const BOWL = [[50, 24], [68, 32], [31, 34], [50, 43], [75, 51], [25, 53], [41, 58], [59, 61], [70, 71], [32, 73], [50, 78]];
const bowl = (d: number, x: number, y: number) => thing("bowl", d, x, y) + BOWL.map(([a, b], i) => thing((["berry", "berry2", "berry3"] as const)[i % 3], d * 0.115, x + (d * a) / 100 - d * 0.0575, y + (d * b) / 100 - d * 0.0575)).join("");
/** The shadow of someone just outside the picture of the hands, covered with a piece of the same cloth, down to the edge of her hand. In the
 *  picture's own measure (1200 wide), so it lies in the same place at any size. */
const CLOTH = `<svg class="pic h" viewBox="0 0 1200 1125"><path d="M180 395H402V500L392 522L386 561L366 565L344 559L327 548L325 536L317 530.5H291L279 536.5L264 544.5L244 550.5L224 555.5L211 560.5L200 560L180 548Z" fill="#fdb019" style="filter:blur(1.6px)"/></svg>`;

export const h1 = (words: string) => `<h1 class="d">${words}</h1>`, p = (words: string) => `<p>${words}</p>`, photo = (src: string) => `<img class="pic h" src="${pic(src)}">`;
/** The flower of a round with its two counts, the way the site shows it. */
const counted = (l: number, r: number, of: number) => `<div class="pic f">${flower(flowerFrom(l, of, r, of), WHITE, MARIGOLD, "#a88cc8", 1.1)}</div><div class="pic n l d">${l} of ${of}<small>on the left</small></div><div class="pic n r d">${r} of ${of}<small>on the right</small></div>`;
const DARK = "#1f0e32", WOOD = "#0f0708";

const LOOKS: Record<string, Look> = {
  name: {
    ground: NIGHT, ink: WHITE, tone: "night",
    tall: [`h1{font-size:164px}.f{left:150px;top:424px;width:780px}.hi{right:72px;bottom:46px;font:600 62px/1.2 Mukta;color:${MARIGOLD}}`, `${h1("Purna means whole.")}<div class="pic f">${mark(WHITE, MARIGOLD)}</div><div class="pic hi" lang="hi">पूर्ण</div>`],
    wide: [`h1{font-size:128px;width:560px}.f{left:586px;top:52px;width:571px}`, `${h1("Purna<br>means<br>whole.")}<div class="pic f">${mark(WHITE, MARIGOLD)}</div>`],
  },
  plate: {
    ground: MARIGOLD, tone: "marigold",
    tall: [`h1{font-size:170px}p{top:426px;font-size:43px}.sign{bottom:106px}.at{left:74px;bottom:58px;font-size:29px;font-weight:600}`, `${plate("half", 1010, 800, 1022)}${h1("He left half<br>his plate.")}${p("After a stroke, he doesn’t notice the other half.")}<div class="pic at">${HOST}</div>`],
    wide: [`h1{font-size:104px}p{top:286px;width:400px}`, `${plate("half", 704, 890, 352)}${h1("He left half<br>his plate.")}${p("After a stroke, he doesn’t notice the other half.")}`],
  },
  home: {
    ground: DARK, ink: WHITE, tone: "night",
    tall: [`h1{font-size:122px}.h{left:-60px;top:-520px;width:1200px}.v{inset:0;background:linear-gradient(90deg,rgb(31 14 50/.97) 30%,rgb(31 14 50/.88) 43%,rgb(31 14 50/0) 61%),linear-gradient(180deg,${DARK} 32%,rgb(31 14 50/0) 41%)}`, `${photo("story/home-tall.webp")}<div class="pic v"></div>${h1("Half his home<br>is missing.<br>He hasn’t noticed.")}`],
    wide: [`h1{font-size:92px}.h{left:-300px;top:-90px;width:1640px}.v{inset:0;background:linear-gradient(90deg,rgb(31 14 50/.97) 33%,rgb(31 14 50/.9) 42%,rgb(31 14 50/0) 58%)}`, `${photo("story/home-wide.webp")}<div class="pic v"></div>${h1("Half his<br>home is<br>missing.<br>He hasn’t<br>noticed.")}`],
  },
  daisy: {
    ground: DUSK, tone: "light",
    tall: [`h1{font-size:150px}p{top:390px;font-size:43px}.sign{bottom:64px}`, `${thing("drawing", 640, 380, 496)}${h1("He copied the<br>whole daisy.")}${p("After a stroke, one side can go missing.")}`],
    wide: [`h1{font-size:112px}p{top:408px;width:460px}`, `${thing("drawing", 500, 640, 38)}${h1("He copied<br>the whole<br>daisy.")}${p("After a stroke,<br>one side can go missing.")}`],
  },
  number: {
    ground: PETAL, tone: "light",
    tall: [`h1{font-size:158px}p{top:252px;width:940px}small{top:394px}`, `${ten(226, 540, 838)}${h1("About 4 in 10")}${p("people stop noticing one side of the world after a stroke on the right side of the brain.")}<small>${PREVALENCE.short}</small>`],
    wide: [`h1{font-size:132px;top:44px}p{top:318px;width:470px}small{top:474px;width:400px}`, `${ten(146, 866, 338)}${h1("About<br>4 in 10")}${p("people stop noticing one side of the world after a stroke on the right side of the brain.")}<small>${PREVALENCE.short}</small>`],
  },
  round: {
    ground: WOOD, ink: WHITE, tone: "night",
    tall: [`h1{font-size:166px}p{top:408px}.h{left:-60px;top:392px;width:1200px}.v{inset:0;background:linear-gradient(180deg,${WOOD} 30%,rgb(15 7 8/0) 46%)}`, `${photo("table/how-whole.webp")}<div class="pic v"></div>${h1("Find the<br>whole ones.")}${p("Leave the broken ones. That’s a round.")}`],
    wide: [`h1{font-size:112px}p{top:396px}.h{left:392px;top:-6px;width:860px}.v{inset:0;background:linear-gradient(90deg,${WOOD} 37%,rgb(15 7 8/0) 56%)}`, `${photo("table/how-whole.webp")}<div class="pic v"></div>${h1("Find the<br>whole<br>ones.")}${p("Leave the broken ones.")}`],
  },
  flower: {
    ground: NIGHT, ink: WHITE, tone: "night",
    tall: [`h1{font-size:112px}.f{left:165px;top:330px;width:750px}.n{top:1000px;font-size:80px}.n small{position:static;display:block;margin-top:12px;font:400 38px/1 Atkinson;letter-spacing:0;color:#d3c4e4}.l{left:75px}.r{right:75px;text-align:right}.sim{right:75px;bottom:70px;left:auto;color:#d3c4e4}`, `${h1("One petal for each<br>one they found.")}${counted(4, 6, 6)}<small class="sim">Simulated player</small>`],
    wide: [`h1{font-size:88px}.f{left:612px;top:26px;width:500px}.n{top:486px;font-size:54px}.n small{position:static;display:block;margin-top:8px;font:400 28px/1 Atkinson;letter-spacing:0;color:#d3c4e4}.l{left:592px}.r{right:60px;text-align:right}.sim{left:800px;bottom:48px;color:#d3c4e4}`, `${h1("One petal<br>for each one<br>they found.")}${counted(4, 6, 6)}<small class="sim">Simulated player</small>`],
  },
  here: {
    ground: MARIGOLD, tone: "marigold",
    tall: [`h1{font-size:134px}.h{left:-410px;top:-190px;width:2380px}img.h{-webkit-mask-image:linear-gradient(180deg,transparent 36%,#000 47%)}small{left:590px;bottom:154px;width:430px}.sign{left:588px}`, `${photo("story/hands.webp")}${CLOTH}${h1("Don’t say<br>“look left”.<br>Say “I’m<br>over here”.")}<small>From Kessler Foundation’s guide for families, in our words.</small>`],
    wide: [`h1{font-size:88px;left:556px}.h{left:-300px;top:-604px;width:1700px}small{left:560px;top:438px;width:420px}.sign{left:558px}`, `${photo("story/hands.webp")}${CLOTH}${h1("Don’t say<br>“look left”.<br>Say “I’m<br>over here”.")}<small>From Kessler Foundation’s guide for families, in our words.</small>`],
  },
  search: {
    ground: NIGHT, ink: WHITE, tone: "night",
    tall: [`h1{font-size:112px}.sim{right:75px;left:auto;bottom:70px;color:#d3c4e4}`, `${h1("Where they looked.<br>Where they didn’t.")}${search(13.8, 540, 760)}<small class="sim">Simulated player</small>`],
    wide: [`h1{font-size:82px}.sim{right:60px;left:auto;bottom:50px;color:#d3c4e4}`, `${h1("Where<br>they looked.<br>Where<br>they didn’t.")}${search(8.75, 825, 298)}<small class="sim">Simulated player</small>`],
  },
  berries: {
    ground: PETAL, tone: "light",
    tall: [`h1{font-size:150px}p{right:75px;left:auto;bottom:58px}`, `${bowl(610, 430, 498)}${thing("mug", 262, 72, 462)}${thing("glasses", 316, 62, 712, -7)}${thing("phone", 150, 78, 872, -6)}${thing("pills", 118, 270, 906, 9)}${h1("Count the<br>blueberries.")}${p("Then read the post.")}`],
    wide: [`h1{font-size:104px}p{right:60px;left:auto;bottom:46px}`, `${bowl(470, 690, 62)}${thing("glasses", 212, 60, 322, -7)}${thing("mug", 178, 330, 300)}${thing("phone", 96, 542, 312, -6)}${thing("pills", 70, 92, 430, 80)}${h1("Count the<br>blueberries.")}${p("Then read the post.")}`],
  },
  line: {
    ground: DUSK, tone: "light",
    tall: [`h1{font-size:150px}p{top:390px;font-size:43px}`, `${thing("book", 940, 196, 494)}${h1("Give the page<br>an edge.")}${p("A bright line shows where the words begin.")}`],
    wide: [`h1{font-size:104px}p{top:378px;width:400px}`, `${thing("book", 840, 560, 34)}${h1("Give the<br>page<br>an edge.")}${p("A bright line shows where the words begin.")}`],
  },
  pilot: {
    ground: NIGHT, ink: WHITE, tone: "night",
    tall: [`h1{font-size:112px;top:842px}p{top:1080px;font-size:44px}.h{left:-65px;top:-24px;width:1210px}.v{inset:0;background:linear-gradient(180deg,rgb(42 17 64/0) 50%,${NIGHT} 61%)}`, `${photo("story/table.webp")}<div class="pic v"></div>${h1("There’s a place<br>free at this table.")}${p("First pilot in preparation.<br>We’re looking for a clinic to lead it.")}`],
    wide: [`h1{font-size:82px}p{top:336px;width:380px}.h{left:436px;top:-8px;width:790px}.v{inset:0;background:linear-gradient(90deg,${NIGHT} 39%,rgb(42 17 64/0) 52%)}`, `${photo("story/table.webp")}<div class="pic v"></div>${h1("There’s a<br>place free at<br>this table.")}${p("First pilot in preparation. We’re looking for a clinic to lead it.")}`],
  },
};

/** The logo, running on into the address: one line that says who and where. (An address that doesn't start with the name stands beside it.) */
const sign = (right: string, left: string) => logo(right, left).replace("</svg>", `<text x="${HOST.startsWith("purna") ? 3556 : 3900}" y="0" font-family="Gabarito" font-weight="500" font-size="985" letter-spacing="-14" fill="${right}">${HOST.replace(/^purna/, "")}</text></svg>`);
/** One picture as a page: its ground, its own drawing, and the signature. */
function piece(id: string, shape: Shape) {
  const look = LOOKS[id], [w, h] = SIZE[shape], [css, body] = look[shape], [right, left] = LOGO[look.tone ?? "light"];
  return doc(`body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background-color:${look.ground};color:${look.ink ?? NIGHT}}.pic,h1,p,small,.sign{position:absolute}svg{display:block}.f svg,.sign svg{width:100%;overflow:visible}${BASE[shape]}${css}`,
    `${body}<div class="sign">${body.includes('class="pic at"') ? logo(right, left) : sign(right, left)}</div>`);
}
const SHELF = resolve(PUBLIC, "logos/social");
/** One of the site's own pictures of the home, from above, with the side he misses in the dark. `mid`: where he sits, across and down. */
const homeAt = (w: number, h: number, wide: number, mid: [number, number], dark: [number, number, number]) => [
  `.h{width:${wide}px;left:${mid[0] - wide * 0.541}px;top:${mid[1] - wide * 0.2537}px}.v{inset:0;width:${w}px;height:${h}px;background:linear-gradient(90deg,rgb(31 14 50) ${dark[0] * 0.45}px,rgb(31 14 50/.96) ${dark[0]}px,rgb(31 14 50/.88) ${dark[1]}px,rgb(31 14 50/0) ${dark[2]}px)}`,
  `${photo("story/home-wide.webp")}<div class="pic v"></div>`,
];
/** Each network lays the profile picture, its buttons and its own crops over a cover, so the words stand where nothing covers them: x, y, size. */
const COVER: Record<string, { home: [wide: number, mid: [number, number], dark: [number, number, number]]; words: [x: number, y: number, size: number]; lines: string }> = {
  "x": { home: [1960, [905, 236], [470, 640, 960]], words: [62, 46, 84], lines: "Practice<br>for the side<br>they miss." },
  "linkedin-page": { home: [1800, [1130, 120], [760, 900, 1160]], words: [352, 48, 74], lines: "Practice for<br>the side they miss." },
  "linkedin-personal": { home: [1840, [1110, 196], [740, 880, 1150]], words: [448, 62, 88], lines: "Practice<br>for the side<br>they miss." },
  "facebook": { home: [2160, [1090, 322], [680, 830, 1130]], words: [312, 92, 104], lines: "Practice<br>for the side<br>they miss." },
  "youtube": { home: [3300, [1540, 720], [1040, 1230, 1600]], words: [560, 545, 122], lines: "Practice<br>for the side<br>they miss." },
};
export async function social(only?: string) {
  mkdirSync(`${SHELF}/small`, { recursive: true }); mkdirSync(`${TMP}/social`, { recursive: true });
  const jobs: object[] = [];
  // The mark inside a circle: every network but LinkedIn's pages cuts the picture round, so the flower keeps its room there too.
  for (const [name, ground, right, left] of [["profile", NIGHT, WHITE, MARIGOLD], ["profile-marigold", MARIGOLD, NIGHT, WHITE]] as const) if (!only || only === name)
    await png(doc(`body{width:1024px;height:1024px;background:${ground};display:grid;place-items:center}svg{display:block;width:664px}`, mark(right, left)), 1024, 1024, `${SHELF}/purna-${name}.png`);
  for (const c of COVERS.filter((x) => !only || x.id === only)) {
    const { home, words, lines } = COVER[c.id], [css, body] = homeAt(c.w, c.h, ...home), shot = `${TMP}/social/${c.id}.png`;
    await shoot(doc(`body{width:${c.w}px;height:${c.h}px;overflow:hidden;position:relative;background:${DARK};color:#fff}.pic,h1{position:absolute}h1{left:${words[0]}px;top:${words[1]}px;font-size:${words[2]}px}${css}`, body + h1(lines)), c.w, c.h, shot);
    jobs.push({ png: shot, jpg: `${SHELF}/purna-cover-${c.id}.jpg`, quality: 88, small: `${SHELF}/small/purna-cover-${c.id}`, width: Math.min(c.w, 1200) });
  }
  if (jobs.length) finish("pictures", jobs);
  readable();
}

/** Three stories that follow on: the plate stands in the same place in the first two, so a tap turns it round. Words stay clear of the top 14%
 *  and the bottom 20%, where the app puts its own. */
const STORY: Record<string, [ground: string, css: string, body: string]> = {
  "1-plate": [MARIGOLD, `h1{font-size:172px}`, `${plate("rest", 1010, 540, 1262)}${h1("He left half<br>his plate.")}`],
  "2-turn": [MARIGOLD, `h1{font-size:146px}`, `${plate("turned", 1010, 540, 1262)}${h1("Turn it round,<br>and he eats<br>the rest.")}`],
  "3-home": [DARK, `body{color:#fff}h1{font-size:146px}.h{left:-150px;top:-470px;width:1380px}.v{inset:0;background:linear-gradient(90deg,rgb(31 14 50/.97) 32%,rgb(31 14 50/.88) 44%,rgb(31 14 50/0) 60%),linear-gradient(180deg,${DARK} 37%,rgb(31 14 50/0) 44%)}h2{position:absolute;left:72px;top:1188px;font-size:60px;line-height:1.04}.sign{left:72px;top:1420px;width:150px}`,
    `${photo("story/home-tall.webp")}<div class="pic v"></div>${h1("You can’t turn<br>the whole<br>world round.")}<h2 class="d">Practice<br>for the side<br>they miss.</h2><div class="sign">${sign(WHITE, MARIGOLD)}</div>`],
};
export async function stories(only?: string) {
  const out = resolve(PUBLIC, "logos/stories"), jobs: object[] = [];
  for (const d of [`${out}/small`, `${TMP}/stories`]) mkdirSync(d, { recursive: true });
  for (const { id } of STORIES.filter((x) => !only || x.id === only)) {
    const [ground, css, body] = STORY[id], shot = `${TMP}/stories/${id}.png`;
    await shoot(doc(`body{width:1080px;height:1920px;overflow:hidden;position:relative;background:${ground}}.pic,h1,.sign{position:absolute}h1{left:70px;top:286px}.sign svg{display:block;width:100%;overflow:visible}${css}`, body), 1080, 1920, shot);
    jobs.push({ png: shot, jpg: `${out}/purna-story-${id}.jpg`, quality: 88, small: `${out}/small/purna-story-${id}`, width: 540 });
  }
  finish("pictures", jobs);
  readable();
}

export async function posts(only?: string) {
  const out = resolve(PUBLIC, "logos/posts"), small = resolve(out, "small"), jobs: object[] = [];
  for (const d of [out, small, `${TMP}/posts`]) mkdirSync(d, { recursive: true });
  for (const { id } of POSTS.filter((x) => !only || x.id === only)) for (const shape of ["tall", "wide"] as const) {
    const [w, h] = SIZE[shape], name = `purna-post-${id}-${shape}`, shot = `${TMP}/posts/${name}.png`;
    await shoot(piece(id, shape), w, h, shot);
    jobs.push({ png: shot, jpg: `${out}/${name}.jpg`, quality: 88, small: `${small}/${name}`, width: shape === "tall" ? 540 : 640 });
  }
  finish("pictures", jobs);
  readable();
}

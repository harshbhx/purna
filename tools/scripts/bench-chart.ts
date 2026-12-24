// Draws docs/img/bench.svg from the test bench: the real engine, three simulated ways of searching, 200 tables each.
// Run: cd tools && npm run chart
// One column of bars with large letters. The site has a narrower one for phones, where the same letters stay large enough to
// read. The colours are the brand's; every bar has its number beside it, so nothing depends on telling them apart.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { runPlayer, type Player } from "../test/bench";

const SEEDS = 200;
const players: { id: Player; name: string; ink: string }[] = [
  { id: "healthy", name: "Typical", ink: "#2a1140" },
  { id: "leftNeglect", name: "Left neglect", ink: "#ffb11a" },
  { id: "objectNeglect", name: "Object neglect", ink: "#c8a9f0" },
];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const stats = players.map((p) => {
  const runs = Array.from({ length: SEEDS }, (_, i) => runPlayer(p.id, i + 1));
  return {
    ...p,
    leftPct: mean(runs.map((r) => r.near.leftHits / r.near.leftTotal)) * 100,
    hints: mean(runs.map((r) => r.cues.hint1 + r.cues.hint2)),
    chipLeft: mean(runs.map((r) => r.near.fpChipLeft)),
    turn: mean(runs.map((r) => r.head.maxLeftDeg)),
  };
});

type Panel = { title: string; key: "leftPct" | "hints" | "chipLeft" | "turn"; max: number; fmt: (v: number) => string };
const panels: Panel[] = [
  { title: "Found on the left", key: "leftPct", max: 100, fmt: (v) => Math.round(v) + "%" },
  { title: "Hints needed in a round", key: "hints", max: 4, fmt: (v) => v.toFixed(1) },
  { title: "Broken ones picked, gap on their left", key: "chipLeft", max: 6, fmt: (v) => v.toFixed(1) },
  { title: "Furthest turn of the head to the left", key: "turn", max: 40, fmt: (v) => Math.round(v) + "°" },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** The chart, so many units wide. The names and the last line take a second row where one is too short for them. */
function draw(W: number): string {
  const GROUP = 146, BAR = 24, STEP = 31, FULL = W - 90, ROW = 34;
  let x = 0, row = 0;
  const legend = players.map((p, i) => {
    const wide = 46 + p.name.length * 10.2;
    if (x + wide - 17 > W) { x = 0; row++; }
    const at = x, y = row * ROW;
    x += wide;
    return `<rect class="s${i}" x="${at}" y="${y + 3}" width="20" height="20" rx="6"/><text class="l" x="${at + 29}" y="${y + 19}">${esc(p.name)}</text>`;
  }).join("");
  const TOP = 66 + row * ROW, foot = W < 480 ? ["Simulated players, each a script.", `Averages of ${SEEDS} rounds.`] : [`Simulated players, each a script. Averages of ${SEEDS} rounds.`], H = TOP + GROUP * panels.length + 30 + (foot.length - 1) * 22;
  const body = panels.map((p, i) => {
    const y = TOP + i * GROUP;
    const bars = stats.map((s, k) => {
      const v = s[p.key], w = Math.max(4, (Math.min(v, p.max) / p.max) * FULL), at = y + 34 + k * STEP, r = Math.min(7, w / 2);
      return `<path class="s${k}" d="M0 ${at}H${(w - r).toFixed(1)}a${r} ${r} 0 0 1 ${r} ${r}V${at + BAR - r}a${r} ${r} 0 0 1 -${r} ${r}H0Z"><title>${esc(s.name)}: ${p.fmt(v)}</title></path><text class="v" x="${(w + 11).toFixed(1)}" y="${at + 18.5}">${p.fmt(v)}</text>`;
    }).join("");
    return `<text class="h" x="0" y="${y + 20}">${esc(p.title)}</text>${bars}`;
  }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">Purna's measures tell three ways of searching apart</title>
<desc id="d">Means over ${SEEDS} simulated rounds for each player. ${stats
  .map((s) => `${s.name}: ${Math.round(s.leftPct)}% found on the left, ${s.hints.toFixed(1)} hints, ${s.chipLeft.toFixed(1)} broken ones picked with the gap on their left, head turned up to ${Math.round(s.turn)}° left.`)
  .join(" ")}</desc>
<style>
  .h, .l, .v, .f { fill: #2a1140; font: 600 19px "Atkinson Hyperlegible Next Variable", system-ui, -apple-system, "Segoe UI", sans-serif; }
  .h { font-size: 21px; font-weight: 700; } .v { font-variant-numeric: tabular-nums; } .f { fill: #5f4c72; font-size: 16px; font-weight: 400; }
  ${players.map((p, i) => `.s${i} { fill: ${p.ink}; }`).join(" ")}
</style>
<rect x="-24" y="-24" width="${W + 48}" height="${H + 48}" fill="#fff"/>
${legend}
${body}
${foot.map((t, i) => `<text class="f" x="0" y="${H - 6 - (foot.length - 1 - i) * 22}">${t}</text>`).join("\n")}
</svg>
`;
}

const svg = draw(560);

const out = join(process.cwd(), "..", "docs", "img", "bench.svg");
writeFileSync(out, svg);
// The same chart on the site, and a narrow one for phones: /science and the help page /docs/results.
const site = (name: string) => join(process.cwd(), "..", "family", "web", "public", "img", name);
writeFileSync(site("bench.svg"), svg);
writeFileSync(site("bench-narrow.svg"), draw(390));
for (const s of stats) console.log(s.name.padEnd(15), `left ${s.leftPct.toFixed(0)}%  hints ${s.hints.toFixed(2)}  chipL ${s.chipLeft.toFixed(2)}  turn ${s.turn.toFixed(1)}°`);
console.log("wrote", out);

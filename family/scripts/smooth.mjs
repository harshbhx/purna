// How evenly the home page moves, and how soon it's all there: a real Chrome scrolls through it like a person would, as a
// phone and as a laptop, and every frame that came late is counted.
//
//   npm run smooth                                  the live site
//   npm run smooth -- http://127.0.0.1:4173 ...     one or more others, side by side
//
// It opens a window, because only that uses the computer's own graphics chip. Without one (most servers) the numbers say how
// slow the computer is, and nothing about the page. .github/workflows/smooth.yml runs it on a Mac.
import { appendFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const urls = process.argv.slice(2).filter((x) => /^https?:/.test(x)), sites = urls.length ? urls : ["https://purna.byharsh.cv"];
/** A phone's processor is several times slower than a computer's; `down`: the line, in megabits a second. */
const KINDS = {
  phone: { viewport: { width: 412, height: 860 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, slower: 4, down: 20 },
  laptop: { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2, slower: 1, down: 50 },
};
const LATE = 25;                                                                 // milliseconds: at sixty a second one takes 16.7
const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
/** `where`: each late frame, as how far along the way it was and how long it took, and how much of that was the page's own script. */
const sum = ({ gaps, tasks }) => {
  const s = gaps.map((g) => g[1]).sort((a, b) => a - b), late = gaps.filter((g) => g[1] > LATE);
  const own = ([, ms, end]) => Math.round(tasks.reduce((n, [t, d]) => n + Math.max(0, Math.min(end, t + d) - Math.max(end - ms, t)), 0));
  return { frames: s.length, usual: Math.round(at(s, 0.5) * 10) / 10, slowest: Math.round(at(s, 1)), late: late.length, where: late.map((g) => `${Math.round(g[0] * 100)}%: ${Math.round(g[1])} ms, ${own(g)} script`) };
};

async function measure(url, kind) {
  const { slower, down, ...how } = KINDS[kind];
  const b = await chromium.launch({ headless: !!process.env.HEADLESS, channel: process.env.CHANNEL ?? "chrome", args: ["--disable-background-timer-throttling"] });
  const c = await b.newContext({ ...how, serviceWorkers: "block", reducedMotion: "no-preference" }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: (down * 1e6) / 8, uploadThroughput: 1e6 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: slower });
  await p.goto(url, { waitUntil: "load" });
  // Everything the page has, without anybody scrolling: when did the last picture come?
  const empty = () => p.$$eval("main img", (all) => all.filter((x) => !x.complete || !x.naturalWidth).length);
  await p.waitForTimeout(3000);
  const missing = await empty();
  const glide = (from, to, ms) => p.evaluate(([from, to, ms]) => new Promise((done) => {
    const gaps = [], tasks = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => tasks.push([e.startTime, e.duration]))).observe({ type: "longtask" });
    let t0 = 0, last = 0;
    const go = (now) => { if (!t0) t0 = now; const k = Math.min(1, (now - t0) / ms); if (last) gaps.push([k, now - last, now]); last = now; window.scrollTo({ top: from + (to - from) * k, behavior: "instant" }); if (k < 1) requestAnimationFrame(go); else setTimeout(() => done({ gaps, tasks }), 200); };
    requestAnimationFrame(go);
  }), [from, to, ms]);
  const [film, all] = await p.evaluate(() => [document.getElementById("story").offsetHeight, document.documentElement.scrollHeight]);
  await cdp.send("Performance.enable");
  const busy = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const a = await busy(), top = await glide(0, film, 6000), z = await busy(), rest = await glide(film, all, 6000);
  const chip = await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), x = g?.getExtension("WEBGL_debug_renderer_info"); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : "none"; });
  const by = await p.evaluate(() => document.querySelector(".story-film")?.dataset.by ?? "a plain canvas");
  await b.close();
  return { url, kind, chip, by, film: sum(top), script: Math.round(((z.ScriptDuration - a.ScriptDuration) * 1000 * 10) / top.gaps.length) / 10, rest: sum(rest), missing };
}

const rows = [];
for (const kind of Object.keys(KINDS)) for (const url of sites) rows.push(await measure(url, kind));
const table = ["| Page | On | The film: frames, late, slowest | Script in each frame | Further down: frames, late, slowest | Pictures not there after 3 s |", "| --- | --- | --- | --- | --- | --- |",
  ...rows.map((r) => `| ${r.url} (${r.by}) | ${r.kind} | ${r.film.frames}, ${r.film.late}, ${r.film.slowest} ms | ${r.script} ms | ${r.rest.frames}, ${r.rest.late}, ${r.rest.slowest} ms | ${r.missing} |`), "", `Drawn on: ${rows[0].chip}. Late: more than ${LATE} ms after the one before.`].join("\n");
console.log(table);
for (const r of rows) console.log(`\n${r.url}, ${r.kind}. Late in the film: ${r.film.where.join("; ") || "none"}\n  further down: ${r.rest.where.join("; ") || "none"}`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, table + "\n");
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(rows, null, 1));

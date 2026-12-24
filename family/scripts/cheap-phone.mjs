// What somebody goes through with a cheap phone on a weak line: 360 by 640, a processor six times slower than this computer's, and
// the line Chrome itself calls "Slow 4G". When do they see something, when is the biggest thing there, when does the first touch do
// what it should, and does the table move evenly in a round?
//
//   npm run build && npm run cheap-phone                 this build
//   npm run cheap-phone -- /tmp/before dist              two builds, taking turns, so a busy computer is as unfair to one as to the other
//   npm run cheap-phone -- dist --only /play --runs 7
//
// The files are served the way Cloudflare does it: HTTP/2, compressed, kept for a year when their name says what's in them, and on
// a line that's full what the browser calls most urgent goes first (RFC 9218). So the server plays the weak line, not the browser,
// which would share it out equally. There is no graphics chip on most computers this runs on, so a round's numbers are what the
// page's own script takes for a frame, not how quickly it's drawn.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createSecureServer } from "node:http2";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { chromium } from "@playwright/test";

const args = process.argv.slice(2), after = (k) => (args.includes(k) ? args.splice(args.indexOf(k), 2)[1] : undefined);
const only = after("--only"), runs = Number(after("--runs") ?? 5), json = after("--json"), builds = args.length ? args : ["dist"];
/** Chrome's "Slow 4G": 1.6 Mbit/s with a tenth taken off, in bytes a second, and 150 ms there and back, almost four times over for each request. */
const DOWN = (1.6e6 * 0.9) / 8, WAIT = 562.5, SLOWER = 6;
const MENU = ["header button[aria-expanded]", (b) => b.getAttribute("aria-expanded") === "true"];
/** What's touched on each page, and how to tell that it did something. */
const PAGES = {
  "/": MENU, "/family": MENU, "/guides/what-is-spatial-neglect": MENU,
  "/play": ["#play-start", () => !!document.querySelector("[data-stage]:not([data-stage=intro])")],
  "/family#example": ["button[aria-expanded]", (b) => b.getAttribute("aria-expanded") === "true"],
  "/doctor#demo": [".people button", () => location.hash.includes("/")],
};

const KIND = { html: "text/html; charset=utf-8", js: "text/javascript", css: "text/css", json: "application/json", svg: "image/svg+xml", webmanifest: "application/manifest+json", woff2: "font/woff2", avif: "image/avif", webp: "image/webp", wav: "audio/wav", mp3: "audio/mpeg", jpg: "image/jpeg", png: "image/png", ico: "image/x-icon" };
const pem = mkdtempSync(join(tmpdir(), "purna-cheap-"));
execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "2", "-subj", "/CN=localhost", "-keyout", join(pem, "key"), "-out", join(pem, "cert")], { stdio: "ignore" });
function serve(dir) {
  const kept = new Map(), sending = [];
  let slow = false, last = 0;
  // Every few milliseconds, what the line has room for: to the most urgent first, and in the order they were asked for.
  const line = setInterval(() => {
    const now = performance.now();
    let room = slow ? (DOWN * Math.min(100, now - last)) / 1000 : Infinity;
    last = now;
    for (const s of sending.filter((x) => x.from <= now || !slow).sort((a, b) => a.urgent - b.urgent || a.from - b.from)) {
      const n = Math.min(Math.ceil(room), s.body.length - s.sent);
      if (s.sent === 0) s.res.writeHead(s.status, s.head);
      if (n > 0) s.res.write(s.body.subarray(s.sent, s.sent + n));
      s.sent += n; room -= n;
      if (s.sent >= s.body.length) { s.res.end(); sending.splice(sending.indexOf(s), 1); }
      if (room <= 0) break;
    }
  }, 8);
  const get = (path) => {
    if (kept.has(path)) return kept.get(path);
    const file = [path === "/" ? "/index.html" : path, `${path}.html`].map((p) => join(dir, p)).find((f) => existsSync(f) && statSync(f).isFile()), kind = file?.split(".").pop(), raw = file && readFileSync(file);
    const small = raw && /^(html|js|css|json|svg|webmanifest)$/.test(kind);
    const it = raw && { body: small ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }) : raw, head: { "content-type": KIND[kind] ?? "application/octet-stream", ...(small ? { "content-encoding": "br" } : {}), "cache-control": /^\/(assets|voice)\//.test(path) ? "public, max-age=31536000, immutable" : /^\/(media|models)\//.test(path) ? "public, max-age=604800" : "public, max-age=0, must-revalidate" } };
    kept.set(path, it);
    return it;
  };
  const s = createSecureServer({ key: readFileSync(join(pem, "key")), cert: readFileSync(join(pem, "cert")) }, (req, res) => {
    const it = get(decodeURIComponent(new URL(req.url, "https://x").pathname));
    sending.push({ res, sent: 0, from: performance.now() + WAIT, urgent: Number(/u=(\d)/.exec(req.headers.priority ?? "")?.[1] ?? 3), status: it ? 200 : 404, head: it?.head ?? { "content-type": "text/plain" }, body: it?.body ?? Buffer.from("Not here.") });
    res.on("close", () => { const i = sending.findIndex((x) => x.res === res); if (i >= 0) sending.splice(i, 1); });
  });
  return new Promise((ok) => s.listen(0, "localhost", () => ok({ at: `https://localhost:${s.address().port}`, weak: (on) => { slow = on; }, stop: () => { clearInterval(line); s.close(); } })));
}

/** In the page, before anything of its own: notes what's painted, what held the page up, and presses until it counts. */
function probe([what, says]) {
  const at = (window.__at = { fcp: 0, lcp: 0, big: "", there: 0, touch: 0, tasks: [], shift: 0 }), worked = new Function(`return ${says}`)();
  const see = (type, f) => new PerformanceObserver((l) => l.getEntries().forEach(f)).observe({ type, buffered: true });
  see("paint", (e) => { if (e.name === "first-contentful-paint") at.fcp = e.startTime; });
  see("largest-contentful-paint", (e) => { if (!at.touch) { at.lcp = e.startTime; at.big = `${e.element?.tagName ?? ""}${e.element?.id ? `#${e.element.id}` : ""}`; } });
  see("longtask", (e) => at.tasks.push([e.startTime, e.duration]));
  see("layout-shift", (e) => { if (!e.hadRecentInput) at.shift += e.value; });
  let last = null;
  const did = () => { if (last && !at.touch && worked(last)) { at.touch = performance.now(); clearInterval(press); } };
  const press = setInterval(() => {
    did();                                                     // what was pressed may have gone by now, because it worked
    const b = [...document.querySelectorAll(what)].find((x) => x.checkVisibility());
    if (!b || at.touch) return;
    at.there ||= performance.now();
    last = b;
    b.click();
    did(); setTimeout(did, 0);
  }, 60);
}
const med = (x) => x.slice().sort((a, b) => a - b)[Math.floor(x.length / 2)];

async function open(browser, site, settings) {
  const c = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, serviceWorkers: "block" }), p = await c.newPage(), cdp = await c.newCDPSession(p);
  if (settings) await p.addInitScript((s) => localStorage.setItem("purna.settings", s), JSON.stringify(settings));
  await cdp.send("Network.enable");
  const got = new Map();
  cdp.on("Network.responseReceived", (e) => got.set(e.requestId, { url: e.response.url.replace(site, ""), bytes: 0 }));
  cdp.on("Network.loadingFinished", (e) => { const g = got.get(e.requestId); if (g) g.bytes = e.encodedDataLength; });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: SLOWER });
  return { c, p, cdp, got };
}
async function arrive(browser, { at: site, weak }, path) {
  const { c, p, got } = await open(browser, site);
  weak(true);
  await p.addInitScript(probe, [PAGES[path][0], String(PAGES[path][1])]);
  await p.goto(site + path, { waitUntil: "commit" });
  await p.waitForFunction(() => window.__at?.touch, null, { timeout: 45_000, polling: 200 });
  const need = [...got.values()], at = await p.evaluate(() => window.__at);
  await c.close();
  const until = at.tasks.filter(([t]) => t < at.touch);
  return { fcp: at.fcp, lcp: at.lcp, there: at.there, touch: at.touch, blocked: until.reduce((n, [, d]) => n + d - 50, 0), longest: Math.max(0, ...until.map(([, d]) => d)), kb: need.reduce((n, g) => n + g.bytes, 0) / 1000, files: need.length, shift: at.shift, big: at.big };
}
/** Half a minute of a round: a finger that turns the view from end to end, and lamps lit on the way. */
async function round(browser, { at: site, weak }) {
  weak(false);
  const { c, p, cdp } = await open(browser, site, { practice: false });
  await p.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window), at = (window.__round = { frames: [], tasks: [] });
    let t0 = 0;
    window.requestAnimationFrame = (f) => raf((t) => { const a = performance.now(); f(t); const d = performance.now() - a; if (t === t0) at.frames[at.frames.length - 1] += d; else at.frames.push(d); t0 = t; });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => at.tasks.push(e.duration))).observe({ type: "longtask" });
  });
  await p.goto(`${site}/play`);
  await p.locator("#play-table canvas").waitFor({ timeout: 60_000 });
  await p.waitForTimeout(2500);
  await p.locator("#play-start").click();
  await p.locator("[data-stage=task]").waitFor({ timeout: 60_000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__round.frames.length = window.__round.tasks.length = 0; });
  const box = await p.locator("#play-table").boundingBox(), y = box.y + box.height * 0.45;
  for (let k = 0; k < 6; k++) {
    const way = k % 2 ? -1 : 1, x0 = 180 - way * 130;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
    for (let i = 1; i <= 40; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (way * 260 * i) / 40, y }] }); await p.waitForTimeout(16); }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    for (let i = 0; i < 3; i++) { await p.locator("#play-table").focus(); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.waitForTimeout(250); }
  }
  const { frames, tasks } = await p.evaluate(() => window.__round);
  await c.close();
  const s = frames.sort((a, b) => a - b);
  return { usual: med(s), p95: s[Math.floor(s.length * 0.95)], worst: s[s.length - 1], frames: s.length, held: tasks.filter((d) => d > 100).length, longest: Math.max(0, ...tasks) };
}

const sites = await Promise.all(builds.map((d) => serve(resolve(d)))), browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] }), all = [];
const list = Object.keys(PAGES).filter((p) => !only || p === only);
console.log(`Slow 4G, processor ${SLOWER} times slower, 360x640; the middle one of ${runs}\n`);
console.log(`${"page".padEnd(33)}${"build".padEnd(22)}words  biggest  touch counts  held up  longest   KB  files  moved`);
for (const path of list) {
  const got = builds.map(() => []);
  for (let r = 0; r < runs; r++) for (let i = 0; i < builds.length; i++) got[i].push(await arrive(browser, sites[i], path));
  got.forEach((g, i) => {
    const m = (k) => med(g.map((x) => x[k])), s = (k) => (m(k) / 1000).toFixed(1);
    all.push({ path, build: builds[i], runs: g });
    console.log(`${path.padEnd(33)}${builds[i].slice(-20).padEnd(22)}${s("fcp").padStart(4)}s ${s("lcp").padStart(7)}s ${s("touch").padStart(12)}s ${`${Math.round(m("blocked"))}`.padStart(6)}ms ${`${Math.round(m("longest"))}`.padStart(6)}ms ${`${Math.round(m("kb"))}`.padStart(4)} ${`${m("files")}`.padStart(6)} ${m("shift").toFixed(2).padStart(6)}  ${g[0].big}`);
  });
}
if (!only || only === "round") {
  console.log(`\nin a round, the page's own script for each frame: usual, 95 in 100, worst; and what held it up for more than 100 ms`);
  const got = builds.map(() => []);
  for (let r = 0; r < Math.min(runs, 3); r++) for (let i = 0; i < builds.length; i++) got[i].push(await round(browser, sites[i]));
  got.forEach((g, i) => { const m = (k) => med(g.map((x) => x[k])); all.push({ path: "round", build: builds[i], runs: g }); console.log(`${builds[i].slice(-20).padEnd(22)}${m("usual").toFixed(1)} ms, ${m("p95").toFixed(1)} ms, ${m("worst").toFixed(0)} ms of ${m("frames")} frames; ${m("held")} times, the longest ${m("longest")} ms`); });
}
if (json) writeFileSync(json, JSON.stringify(all));
await browser.close();
sites.forEach((s) => s.stop());
rmSync(pem, { recursive: true });
process.exit(0);

// Films the site's real "Try a round" for the film's laptop screen: the built web app, in headless Chrome,
// one frame at a time on a virtual clock, so the recording is exact however slow the machine is.
//
//   (cd ../family && npm ci && npx vite build)      # once: the page it films is family/dist
//   node scripts/try.mjs                            # writes public/try.mp4
//
// The cursor is drawn into the page, and it clicks the six whole lamps the way a visitor would.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const site = path.resolve(root, "../family/dist");
const { chromium } = await import(path.resolve(root, "../family/node_modules/playwright-core/index.mjs"));
const FPS = 30, W = 1280, H = 800;
const SEED = Number(process.env.PURNA_TRY_SEED || 2);   // which round is dealt: the same one every time
const frames = path.join(root, "out/try-frames");
fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true });

// --- the built site, served as plain files (the round needs no server) ---
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json", ".webp": "image/webp" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(site, p);
  if (!f.startsWith(site) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": types[path.extname(f)] ?? "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
await new Promise((ok) => server.listen(0, ok));

const browser = await chromium.launch({ executablePath: process.env.PURNA_CHROME || undefined });
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
// --- a clock the script steps by hand: timers, animation frames, CSS transitions and Date all follow it ---
await context.addInitScript((roundSeed) => {
  let now = 0, id = 0;
  const t0 = Date.now(), raf = new Map(), timers = new Map(), born = new WeakMap();
  let seed = roundSeed;   // the same round every time
  Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  window.requestAnimationFrame = (cb) => { raf.set(++id, cb); return id; };
  window.cancelAnimationFrame = (k) => { raf.delete(k); };
  window.setTimeout = (cb, ms = 0, ...a) => { timers.set(++id, { at: now + ms, cb, a }); return id; };
  window.setInterval = (cb, ms = 0, ...a) => { timers.set(++id, { at: now + ms, cb, a, every: Math.max(1, ms) }); return id; };
  window.clearTimeout = window.clearInterval = (k) => { timers.delete(k); };
  performance.now = () => now;
  const Real = Date;
  window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(t0 + now); } static now() { return t0 + now; } };
  window.__vstep = (ms) => {
    const end = now + ms;
    for (;;) {
      let pick = null, key = 0;
      for (const [k, t] of timers) if (t.at <= end && (!pick || t.at < pick.at)) { pick = t; key = k; }
      if (!pick) break;
      now = Math.max(now, pick.at);
      if (pick.every) pick.at += pick.every; else timers.delete(key);
      try { if (typeof pick.cb === "function") pick.cb(...pick.a); } catch (e) { console.error(e); }
    }
    now = end;
    const run = [...raf.values()]; raf.clear();
    for (const cb of run) { try { cb(now); } catch (e) { console.error(e); } }
    for (const a of document.getAnimations()) {
      if (!born.has(a)) born.set(a, now - ms);
      try { a.pause(); a.currentTime = now - born.get(a); } catch { /* an animation that ended this step */ }
    }
  };
}, SEED);
const page = await context.newPage();
const step = async (n = 1) => { for (let i = 0; i < n; i++) { await page.evaluate((ms) => { window.__vstep(ms); }, 1000 / FPS); await page.waitForTimeout(6); } };

await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: "networkidle" });
await step(60);
const top = await page.evaluate(() => { const s = document.querySelector("#try-round").closest("section"); return s.getBoundingClientRect().top + scrollY; });
await page.evaluate((y) => { scrollTo(0, y); }, top);
await step(75);
// the cursor, drawn into the page (headless Chrome has none)
await page.evaluate(() => {
  const c = document.createElement("div");
  c.id = "film-cursor";
  c.style.cssText = "position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:26px;height:34px;transform-origin:3px 2px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))";
  c.innerHTML = '<svg viewBox="0 0 26 34" width="26" height="34"><path d="M3 2 L3 26 L9.4 20.4 L13.6 31 L17.6 29.4 L13.4 19 L22 19 Z" fill="#fff" stroke="#1d1410" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  document.body.appendChild(c);
  window.__cursor = (x, y, press) => { c.style.transform = `translate(${x - 3}px, ${y - 2}px) scale(${press ? 0.86 : 1})`; };
});
const lamps = await page.evaluate(() => [...document.querySelectorAll("#try-round .try-lamp")].map((g) => { const r = g.querySelector(".hit").getBoundingClientRect(); return { whole: g.dataset.kind === "whole", x: r.left + r.width / 2, y: r.top + r.height / 2 + 6 }; }));
// the way most people search: start on the right, sweep to the left, upper row before lower within a column
const order = lamps.filter((l) => l.whole).sort((a, b) => Math.round((b.x - a.x) / 60) || a.y - b.y);

if (process.argv.includes("--layout")) { console.log(lamps.map((l) => (l.whole ? "O" : "c")).join("").replace(/(.{6})/, "$1 / ")); await browser.close(); server.close(); process.exit(0); }

let n = 0, cx = 1010, cy = 690;
const shot = async (press = false) => {
  await page.evaluate(([x, y, p]) => { window.__cursor(x, y, p); }, [cx, cy, press]);
  await page.mouse.move(cx, cy);
  await step();
  await page.screenshot({ path: path.join(frames, String(n++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 93 });
};
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const glide = async (x, y, count) => { const x0 = cx, y0 = cy; for (let i = 1; i <= count; i++) { const e = ease(i / count); cx = x0 + (x - x0) * e; cy = y0 + (y - y0) * e - Math.sin(Math.PI * e) * 14; await shot(); } cx = x; cy = y; };

for (let i = 0; i < 8; i++) await shot();
for (const [i, l] of order.entries()) {
  await glide(l.x, l.y, i === 0 ? 20 : 11);
  await shot(true);
  await page.mouse.click(l.x, l.y);
  await shot(true);
  for (let k = 0; k < 4; k++) await shot();
}
await glide(960, 600, 26);
for (let i = 0; i < 70; i++) await shot();
await browser.close(); server.close();

const out = path.join(root, "public/try.mp4"), part = path.join(root, "out/try.part.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(frames, "%05d.jpg"), "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", part]);
fs.renameSync(part, out);
fs.rmSync(frames, { recursive: true, force: true });
console.log(`try.mp4: ${n} frames, ${(n / FPS).toFixed(2)} s`);

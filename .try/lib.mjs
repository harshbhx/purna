// A browser with ears and a memory: every sound with its side and its moment, every error, and the round's own insides.
import { chromium, firefox, webkit } from "@playwright/test";
import { appendFileSync, writeFileSync } from "node:fs";
export const BASE = "http://localhost:8799", OUT = process.env.OUT ?? "/tmp";
export const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
export const keep = (name, data) => writeFileSync(`${OUT}/${name}`, typeof data === "string" ? data : JSON.stringify(data));
export const add = (name, data) => appendFileSync(`${OUT}/${name}`, JSON.stringify(data) + "\n");
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const launch = (kind = "chrome", more = []) =>
  kind === "firefox" ? firefox.launch() : kind === "webkit" ? webkit.launch()
    : chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...more] });

/** Runs in the page before anything else. */
function ears(o) {
  const w = window;
  w.__snd = []; w.__err = []; w.__ctx = [];
  w.addEventListener("error", (e) => w.__err.push("error: " + e.message));
  w.addEventListener("unhandledrejection", (e) => w.__err.push("rejection: " + String(e.reason)));
  if (typeof AudioNode !== "undefined") {
    const connect = AudioNode.prototype.connect, start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
    AudioNode.prototype.connect = function (to, ...r) { this.__to = to; return connect.call(this, to, ...r); };
    AudioBufferSourceNode.prototype.start = function (...r) {
      let pan = 0, gain = 1, n = this.__to;
      while (n && n !== this.context.destination) { if (n.pan) pan = n.pan.value; if (n.gain) gain *= n.gain.value; n = n.__to; }
      const s = { t: Math.round(performance.now()), ct: +this.context.currentTime.toFixed(3), state: this.context.state, d: this.buffer ? +this.buffer.duration.toFixed(3) : 0, pan, gain: +gain.toFixed(2), stage: document.querySelector("[data-stage]")?.dataset.stage, hidden: document.hidden };
      w.__snd.push(s);
      this.addEventListener("ended", () => { s.end = Math.round(performance.now()); });
      return start.apply(this, r);
    };
    AudioBufferSourceNode.prototype.stop = function (...r) { return stop.apply(this, r); };
    const AC = w.AudioContext;
    w.AudioContext = class extends AC { constructor(...a) { super(...a); w.__ctx.push(this); } };
  }
  if (o.settings && !sessionStorage.getItem("__set")) { sessionStorage.setItem("__set", "1"); localStorage.setItem("purna.settings", JSON.stringify(o.settings)); }
  // A page out of sight: no frames are drawn, and it's told so.
  let hidden = false, held = [];
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
  const raf0 = w.requestAnimationFrame.bind(w), caf0 = w.cancelAnimationFrame.bind(w);
  let ids = 1e9;
  w.requestAnimationFrame = (f) => { if (hidden || w.__frozen) { const id = ++ids; held.push([id, f]); return id; } return raf0(f); };
  w.cancelAnimationFrame = (id) => { held = held.filter((h) => h[0] !== id); caf0(id); };
  w.__let = () => { const h = held; held = []; h.forEach(([, f]) => raf0(f)); };
  w.__hide = (tell = true) => { hidden = true; if (tell) document.dispatchEvent(new Event("visibilitychange")); };
  w.__show = (tell = true) => { hidden = false; if (tell) document.dispatchEvent(new Event("visibilitychange")); w.__let(); };
  if (o.slow) { const raf = w.requestAnimationFrame.bind(w); w.requestAnimationFrame = (f) => raf(() => setTimeout(() => f(performance.now()), o.slow)); }
}

/** Opens /play. `settings`: what this device is set to. */
export async function open(browser, { w = 390, h = 844, touch = w < 900, dpr = 1, settings, path = "/play", calm = false, clock = false, slow = 0, context, scheme } = {}) {
  const ctx = context ?? await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && browser.browserType().name() !== "firefox", deviceScaleFactor: dpr, reducedMotion: calm ? "reduce" : "no-preference", colorScheme: scheme, serviceWorkers: "block" });
  const page = await ctx.newPage(), problems = [];
  page.on("console", (m) => { if (m.type() === "error" || /INVALID_|WebGL: /.test(m.text())) problems.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => problems.push("page: " + String(e).slice(0, 300)));
  if (clock) await page.clock.install(typeof clock === "object" ? clock : undefined);
  await page.addInitScript(ears, { settings: settings === null ? null : { practice: false, ...settings }, slow });
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForSelector("#play-start");
  return { page, ctx, problems, close: () => (context ? page.close() : ctx.close()) };
}
export const state = (page) => page.evaluate(() => {
  const d = document.querySelector("[data-stage]")?.dataset, t = document.querySelector("#play-table")?.dataset, e = window.__engine?.current, now = (performance.now() - (window.__t0?.current ?? 0)) / 1000;
  return { stage: d?.stage, lit: Number(t?.lit), paused: t?.paused, phase: t?.phase, says: document.querySelector("#play-says")?.textContent ?? "", active: e ? +e.activeSeconds(now).toFixed(2) : null, h1: e?.hint1Count, h2: e?.hint2Count, now: +now.toFixed(2),
    focus: document.activeElement ? (document.activeElement.id || document.activeElement.tagName + "." + (document.activeElement.textContent ?? "").slice(0, 20)) : null };
});
/** The record of the last round this tab played. */
export const record = (page) => page.evaluate(() => { for (const store of [sessionStorage, localStorage]) for (let i = 0; i < store.length; i++) { const k = store.key(i); try { const v = JSON.parse(store.getItem(k)); if (Array.isArray(v)) { const s = v.map((x) => x?.session ?? x).find((x) => x?.schema === "purna.session.v1"); if (s) return s; } } catch { /* not that one */ } } return null; });
/** Where each thing stands on the screen now (its middle, and how far a press counts), as the page itself works it out. */
export const places = (page) => page.evaluate(() => {
  const s = window.__scene, p = window.__table?.current, cv = document.querySelector("#play-table canvas");
  if (!s || !p || !cv) return [];
  const r = cv.getBoundingClientRect(), vp = s.cam.vp, on = (x, y, z) => { const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15]; return [((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w + 1) / 2 * r.width + r.left, (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) / 2 * r.height + r.top]; };
  return p.items.map((it) => { const [x, y] = on(it.x, it.sizeCm * 0.2, it.u), [x2] = on(it.x + it.sizeCm / 2, it.sizeCm * 0.2, it.u); const top = document.elementFromPoint(x, y); return { id: it.id, kind: it.kind, side: it.side, x, y, r: Math.abs(x2 - x), lit: p.lit.has(it.id), in: x > 0 && y > 0 && x < innerWidth && y < innerHeight, free: top === cv, over: top === cv ? "" : (top?.id || top?.closest("[id]")?.id || top?.tagName || ""), get: p.find?.current?.(x, y)?.id ?? null }; });
});

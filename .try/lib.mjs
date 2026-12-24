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

/** Runs in the page before anything else: a clock of our own. Time stands still while anything is being fetched or unpacked, and goes on
 *  as fast as the page can follow. `frame`: a picture comes this often (ms). Nothing is really drawn or played. */
function ownClock(o) {
  const w = window, base = o.date ?? Date.now(), D = Date, ch = new MessageChannel(), waiting = [];
  ch.port1.onmessage = () => waiting.shift()?.();
  const breathe = () => new Promise((r) => { waiting.push(r); ch.port2.postMessage(0); });
  let t = 1000, q = [], id = 0, busy = 0;
  const set = (f, ms, a, every) => { const n = ++id; q.push({ id: n, at: t + Math.max(0, Number(ms) || 0), f, a, every }); return n; };
  w.__real = w.setTimeout.bind(w);
  Object.defineProperty(performance, "now", { configurable: true, value: () => t });
  w.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(base + t); } static now() { return base + t; } };
  w.setTimeout = (f, ms, ...a) => set(f, ms, a); w.setInterval = (f, ms, ...a) => set(f, ms, a, Math.max(1, Number(ms) || 1));
  w.clearTimeout = w.clearInterval = w.cancelAnimationFrame = (n) => { q = q.filter((x) => x.id !== n); };
  w.requestAnimationFrame = (f) => set(() => f(t), o.frame ?? 100, []);
  const hold = (p) => { busy++; const done = () => { breathe().then(breathe).then(() => { busy--; }); }; p.then(done, done); return p; };
  const fetch0 = w.fetch.bind(w); w.fetch = (...a) => hold(fetch0(...a).then((r) => { for (const k of ["json", "text", "arrayBuffer", "blob"]) { const f = r[k].bind(r); r[k] = () => hold(f()); } return r; }));
  const dec = AudioContext.prototype.decodeAudioData, dec0 = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...a) { return hold(dec0.apply(this, a)); };
  AudioBufferSourceNode.prototype.start = function () { const n = this, d = (this.buffer?.duration ?? 0) * 1000; this.__stop = set(() => n.dispatchEvent(new Event("ended")), d, []); };
  AudioBufferSourceNode.prototype.stop = function (when) { w.clearTimeout(this.__stop); const n = this; set(() => n.dispatchEvent(new Event("ended")), Math.max(0, ((when ?? 0) - this.context.currentTime) * 1000), []); };
  const P = WebGL2RenderingContext.prototype; P.drawArrays = P.drawArraysInstanced = P.drawElementsInstanced = P.blitFramebuffer = () => {};
  /** So much time passes, or less if `until` says so. */
  w.__run = async (ms, until) => {
    const end = t + ms;
    for (;;) {
      for (let k = 0; busy > 0 && k < 4000; k++) await new Promise((r) => w.__real(r, 2));
      let n = null; for (const x of q) if (x.at <= end && (!n || x.at < n.at || (x.at === n.at && x.id < n.id))) n = x;
      if (!n || (until && until())) break;
      t = Math.max(t, n.at);
      if (n.every) n.at = t + n.every; else q = q.filter((x) => x !== n);
      try { n.f(...n.a); } catch (e) { w.__err.push("thrown: " + e); }
      await breathe();
    }
    if (!until) t = Math.max(t, end);
    return t;
  };
}

/** Opens /play. `settings`: what this device is set to. */
export async function open(browser, { w = 390, h = 844, touch = w < 900, dpr = 1, settings, path = "/play", calm = false, clock = false, slow = 0, context, scheme, own = null } = {}) {
  const ctx = context ?? await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch && browser.browserType().name() !== "firefox", deviceScaleFactor: dpr, reducedMotion: calm ? "reduce" : "no-preference", colorScheme: scheme, serviceWorkers: "block" });
  const page = await ctx.newPage(), problems = [];
  page.on("console", (m) => { if (m.type() === "error" || /INVALID_|WebGL: /.test(m.text())) problems.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => problems.push("page: " + String(e).slice(0, 300)));
  if (clock) await page.clock.install(typeof clock === "object" ? clock : undefined);
  if (own) await page.addInitScript(ownClock, own);
  await page.addInitScript(ears, { settings: settings === null ? null : { practice: false, ...settings }, slow });
  await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForSelector("#play-start", { state: "attached" });
  if (own) { await page.waitForFunction(() => !!document.querySelector("#play-start") && !document.querySelector("[data-early]"), null, { polling: 100, timeout: 8000 }).catch(() => {}); await page.evaluate(() => window.__run(1500)); }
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

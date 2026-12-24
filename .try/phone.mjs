// A simulated iPhone for the scripts beside this one: what's on its screen, a finger on it, and the page as Safari sees it.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const out = process.env.OUT ?? "out"; mkdirSync(out, { recursive: true });
export const OUT = out, SITE = process.env.SITE ?? "http://localhost:8799";
const t0 = Date.now();
export const say = (...x) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}  ${x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")}`);
export const sh = (cmd, ...a) => execFileSync(cmd, a, { encoding: "utf8", maxBuffer: 1 << 28, timeout: 240_000, stdio: ["ignore", "pipe", "pipe"] });
export const simctl = (...a) => sh("xcrun", "simctl", ...a);
const APPIUM = "http://127.0.0.1:4723", RT = process.env.RUNNER_TEMP ?? "/tmp";
const plain = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#10;/g, "\n").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");

export class Phone {
  constructor(udid = process.env.UDID) { this.udid = udid; this.off = null; this.nth = 0; this.ctx = "NATIVE_APP"; }
  async ask(method, path, body, ms = 120_000) {
    const r = await fetch(APPIUM + path, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    const j = await r.json().catch(() => ({ value: { error: "not json", message: String(r.status) } }));
    if (j.value?.error) throw new Error(`${path.replace(/session\/[^/]+/, "…")}: ${j.value.error}: ${j.value.message}`.slice(0, 700));
    return j.value;
  }
  s(method, path, body, ms) { return this.ask(method, `/session/${this.id}${path}`, body, ms); }
  /** Joins the session that's there, or starts one. Safari is left as it is. */
  async join(more = {}) {
    const file = join(RT, `session-${this.udid}`);
    if (existsSync(file)) { this.id = readFileSync(file, "utf8").trim(); try { await this.s("GET", "/window/rect", undefined, 20_000); await this.s("POST", "/context", { name: "NATIVE_APP" }); return this; } catch (e) { say("a new session:", String(e).slice(0, 160)); } }
    const caps = {
      platformName: "iOS", "appium:automationName": "XCUITest", "appium:udid": this.udid, "appium:webDriverAgentUrl": "http://127.0.0.1:8100",
      "appium:noReset": true, "appium:autoLaunch": false, "appium:newCommandTimeout": 0, "appium:waitForIdleTimeout": 0,
      "appium:webviewConnectTimeout": 40_000, "appium:additionalWebviewBundleIds": ["*"], "appium:includeSafariInWebviews": true, "appium:webkitResponseTimeout": 40_000, "appium:shouldTerminateApp": false, "appium:isInspectable": true, "appium:skipLogCapture": true, ...more,
    };
    await this.wake();
    // Not with fetch: Node gives up after five minutes without a word, and the first start may take longer.
    let v = {};
    for (let i = 0; i < 3 && !v.sessionId; i++) { try { v = JSON.parse(execFileSync("curl", ["-s", "-m", "900", "-H", "content-type: application/json", "-d", "@-", APPIUM + "/session"], { input: JSON.stringify({ capabilities: { alwaysMatch: caps, firstMatch: [{}] } }), encoding: "utf8", maxBuffer: 1 << 26 })).value; } catch (e) { say("no session:", String(e).slice(0, 200)); } if (!v.sessionId) say("no session yet:", JSON.stringify(v).slice(0, 300)); }
    if (!v.sessionId) throw new Error("no session");
    this.id = v.sessionId; writeFileSync(file, this.id);
    await this.s("POST", "/appium/settings", { settings: { pageSourceExcludedAttributes: "visible,accessible,index,placeholderValue", snapshotMaxDepth: 62, animationCoolOffTimeout: 0, waitForIdleTimeout: 0, useFirstMatch: true } }).catch((e) => say("settings:", String(e).slice(0, 200)));
    return this;
  }
  /** The finger's own app on the phone, started by hand: Appium's way of starting it takes five minutes on a machine this small. */
  async wake() {
    const ready = async () => { try { return (await (await fetch("http://127.0.0.1:8100/status", { signal: AbortSignal.timeout(4000) })).json()).value?.ready; } catch { return false; } };
    if (await ready()) return;
    const id = "com.facebook.WebDriverAgentRunner.xctrunner";
    try { simctl("get_app_container", this.udid, id); } catch { say("installing the finger"); simctl("install", this.udid, join(RT, "wda", "WebDriverAgentRunner-Runner.app")); }
    for (let i = 0; i < 3; i++) { say("waking the finger"); try { simctl("launch", "--terminate-running-process", this.udid, id); } catch (e) { say(String(e.stderr || e).slice(0, 200)); } for (let k = 0; k < 25; k++) { if (await ready()) { say("it's awake"); return; } await wait(2000); } }
    throw new Error("the finger doesn't wake");
  }
  mobile(name, args = {}, ms) { return this.s("POST", "/execute/sync", { script: `mobile: ${name}`, args: [args] }, ms); }
  open(url) { this.off = null; this.last = null; simctl("openurl", this.udid, url); }
  /** Opens an address in Safari and joins it; once more if Safari was still waking up. */
  async go(path, ms = 1500) {
    const url = path.startsWith("http") ? path : SITE + path, re = new RegExp(url.replace(/[#?].*$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\/$/, ""));
    for (let i = 0; i < 4; i++) { this.open(url); await wait(ms + i * 2000); try { await this.web(re, 5); await wait(700); return this; } catch (e) { say("not there yet:", String(e).slice(0, 200)); } }
    throw new Error(`can't open ${url}`);
  }
  async native() { if (this.ctx !== "NATIVE_APP") { await this.s("POST", "/context", { name: "NATIVE_APP" }); this.ctx = "NATIVE_APP"; } }
  /** Joins the page whose address matches. */
  async web(re = /localhost:879/, tries = 12, bundle = null) {
    let seen = [];
    for (let i = 0; i < tries; i++) {
      seen = await this.mobile("getContexts", { waitForWebviewMs: 3000 }).catch((e) => [{ id: "?", url: String(e).slice(0, 200) }]);
      const it = seen.filter((c) => c.url && re.test(c.url) && c.id !== "?" && (!bundle || bundle.test(c.bundleId ?? ""))).pop();
      if (it) { if (this.ctx !== it.id) { await this.s("POST", "/context", { name: it.id }); this.ctx = it.id; } this.last = it.id; return this; }
      await wait(1000);
    }
    throw new Error(`no page like ${re}: ${JSON.stringify(seen).slice(0, 500)}`);
  }
  /** Runs this in the page, and waits for what it promises. */
  async run(fn, ...args) {
    if (this.ctx === "NATIVE_APP") { if (this.last) { await this.s("POST", "/context", { name: this.last }).then(() => { this.ctx = this.last; }, () => { this.last = null; }); } if (!this.last) await this.web(/localhost:879/); }
    const v = await this.s("POST", "/execute/async", { script: `var a=[].slice.call(arguments),cb=a.pop();Promise.resolve().then(function(){return (${fn}).apply(null,a)}).then(function(v){cb({ok:v===undefined?null:v})},function(e){cb({no:String(e&&e.stack||e)})})`, args });
    if (v && v.no) throw new Error(v.no.slice(0, 600));
    return v ? v.ok : v;
  }
  /** Everything on the screen, as the phone itself sees it. */
  async tree() {
    await this.native();
    const xml = await this.s("GET", "/source"), all = [];
    for (const [, type, a] of xml.matchAll(/<XCUIElementType(\w+) ([^>]*?)\/?>/g)) {
      const g = (k) => { const m = a.match(new RegExp(`(?:^| )${k}="([^"]*)"`)); return m ? plain(m[1]) : ""; };
      all.push({ type, name: g("name"), label: g("label"), value: g("value"), on: g("enabled") !== "false", x: +g("x"), y: +g("y"), w: +g("width"), h: +g("height") });
    }
    const { w: W, h: H } = all[0] ?? { w: 0, h: 0 };
    for (const n of all) n.vis = n.w > 0 && n.h > 0 && n.x < W && n.y < H && n.x + n.w > 0 && n.y + n.h > 0;
    this.glass = [W, H];
    return all;
  }
  words(all, some = 80) { return all.filter((n) => n.vis && (n.label || n.value) && n.w > 0 && !/^(Window|Application|Other)$/.test(n.type)).slice(0, some).map((n) => `${n.type} "${(n.label || n.value).slice(0, 90)}" ${n.x},${n.y} ${n.w}x${n.h}${n.on ? "" : " off"}`); }
  async finger(steps, id = "one") { await this.native(); await this.s("POST", "/actions", { actions: [{ type: "pointer", id, parameters: { pointerType: "touch" }, actions: steps }] }); }
  move(x, y, ms = 0) { return { type: "pointerMove", duration: ms, x: Math.round(x), y: Math.round(y), origin: "viewport" }; }
  tap(x, y, ms = 70) { return this.finger([this.move(x, y), { type: "pointerDown", button: 0 }, { type: "pause", duration: ms }, { type: "pointerUp", button: 0 }]); }
  drag(x1, y1, x2, y2, ms = 300, hold = 30) { return this.finger([this.move(x1, y1), { type: "pointerDown", button: 0 }, { type: "pause", duration: hold }, this.move(x2, y2, ms), { type: "pointerUp", button: 0 }]); }
  twice(x, y, gap = 90) { return this.finger([this.move(x, y), { type: "pointerDown", button: 0 }, { type: "pause", duration: 50 }, { type: "pointerUp", button: 0 }, { type: "pause", duration: gap }, { type: "pointerDown", button: 0 }, { type: "pause", duration: 50 }, { type: "pointerUp", button: 0 }]); }
  async pinch(x, y, from, to, ms = 400) {
    await this.native();
    const f = (s) => [this.move(x + s * from, y), { type: "pointerDown", button: 0 }, { type: "pause", duration: 30 }, this.move(x + s * to, y, ms), { type: "pointerUp", button: 0 }];
    await this.s("POST", "/actions", { actions: [-1, 1].map((s) => ({ type: "pointer", id: `f${s}`, parameters: { pointerType: "touch" }, actions: f(s) })) });
  }
  /** Presses the first thing on the screen whose words match. */
  async press(re, { type, last = false, ms, quiet = false, tries = 6 } = {}) {
    for (let i = 0; i < tries; i++) {
      const all = await this.tree(), fit = all.filter((n) => n.vis && n.w > 0 && (!type || type.test(n.type)) && (re.test(n.label) || re.test(n.name)) && !/^(Window|Application)$/.test(n.type)), it = (last ? fit.reverse() : fit).sort((a, b) => a.w * a.h - b.w * b.h)[0];
      if (it) { if (!quiet) say(`press "${it.label || it.name}" (${it.type}) at ${it.x + it.w / 2},${it.y + it.h / 2}`); await this.tap(it.x + it.w / 2, it.y + it.h / 2, ms); return it; }
      await wait(700);
    }
    say(`nothing to press like ${re}`);
    return null;
  }
  async shot(name, wide = 900) {
    const f = join(out, `${String(++this.nth).padStart(2, "0")}-${name}`);
    try { await this.native(); writeFileSync(`${f}.png`, Buffer.from(await this.s("GET", "/screenshot", undefined, 60_000), "base64")); sh("sips", "-s", "format", "jpeg", "-s", "formatOptions", "72", "-Z", String(wide), `${f}.png`, "--out", `${f}.jpg`); say(`picture ${f.split("/").pop()}`); } catch (e) { say("no picture:", String(e.stderr || e).slice(0, 200)); }
    rmSync(`${f}.png`, { force: true });
  }
  /** Where the page begins on the glass: something with words in it, as the page has it and as the phone has it. */
  async where() {
    const r = await this.run(() => {
      if (!window.__down) { window.__down = []; addEventListener("pointerdown", (e) => { window.__down.push([Math.round(e.clientX), Math.round(e.clientY), e.target.id || e.target.tagName]); }, { capture: true }); }
      const vv = visualViewport;
      return { w: innerWidth, h: innerHeight, vv: [vv.width, vv.height, vv.offsetTop, vv.offsetLeft, vv.scale], y: scrollY, all: [...document.querySelectorAll("button, a, h1, label")].map((e) => { const b = e.getBoundingClientRect(); return { t: (e.getAttribute("aria-label") || e.innerText || "").trim().replace(/\s+/g, " "), x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height }; }).filter((e) => e.t && e.w > 0 && e.h > 0) };
    });
    const tree = await this.tree(), d = [];
    for (const e of r.all) for (const n of tree) if (n.label.replace(/\s+/g, " ") === e.t && n.w > 0 && Math.abs(n.w - e.w) < 30) d.push([n.x + n.w / 2 - e.x, n.y + n.h / 2 - e.y]);
    const mid = (k) => d.map((q) => q[k]).sort((a, b) => a - b)[d.length >> 1];
    if (d.length) this.off = [mid(0), mid(1)];
    this.view = r;
    say(`the page is ${r.w}x${r.h}, begins at ${JSON.stringify(this.off)} (${d.length} the same), looks ${JSON.stringify(r.vv)}`);
    return this.off;
  }
  /** A finger on something of the page's, by where the page says it is. */
  async on(sel, { ms, dx = 0, dy = 0 } = {}) {
    const b = await this.run((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.width, b.height]; }, sel);
    if (!b) { say(`nothing at ${sel}`); return false; }
    if (!this.off) await this.where();
    await this.tap(b[0] + dx + this.off[0], b[1] + dy + this.off[1], ms);
    return true;
  }
  /** What stands on the live table and where on the page: asked of the table itself, dot by dot. */
  lamps() {
    return this.run(() => {
      const host = document.getElementById("play-table"), k = host && Object.keys(host).find((x) => x.startsWith("__reactFiber$"));
      if (!k) return null;
      let found = null;
      const go = (f, n) => { for (; f && !found && n < 60; f = f.sibling) { const p = f.memoizedProps; if (p && p.items && p.find && p.lit) { found = p; return; } go(f.child, n + 1); } };
      const alive = host[k].alternate && host[k].alternate.memoizedProps === host[Object.keys(host).find((x) => x.startsWith("__reactProps$"))] ? host[k].alternate : host[k];
      go(alive.child, 0);
      if (!found || !found.find.current) return null;
      const b = host.getBoundingClientRect(), sum = new Map();
      for (let y = b.top + 3; y < b.bottom; y += 6) for (let x = b.left + 3; x < b.right; x += 6) { const it = found.find.current(x, y); if (it) { const s = sum.get(it.id) || { id: it.id, kind: it.kind, side: it.side, tx: it.x, n: 0, x: 0, y: 0, lit: found.lit.has(it.id) }; s.n++; s.x += x; s.y += y; sum.set(it.id, s); } }
      return [...sum.values()].map((s) => ({ ...s, x: Math.round(s.x / s.n), y: Math.round(s.y / s.n) }));
    });
  }
  state() { return this.run(() => { const q = (s) => document.querySelector(s), t = q("#play-table"); return { at: location.pathname + location.hash.slice(0, 12), stage: q("[data-stage]")?.dataset.stage, says: q("#play-says")?.innerText, lit: t?.dataset.lit, yaw: t?.dataset.yaw, paused: t?.dataset.paused, view: t?.dataset.view, h: document.activeElement?.id, w: [innerWidth, innerHeight], vv: [Math.round(visualViewport.height), visualViewport.scale], scroll: Math.round(scrollY) }; }); }
}
/** Plays the round that's on: finds so many whole ones by finger, looking along the table when nothing's left in view. */
export async function play(p, many = 99, { turns = true } = {}) {
  let got = 0, sweep = 0;
  for (let i = 0; i < 60 && got < many; i++) {
    const s = await p.state(); if (s.stage !== "task") break;
    const all = (await p.lamps()) ?? [], w = all.filter((l) => l.kind === "whole" && !l.lit).sort((a, b) => a.x - b.x)[0];
    if (w) { await p.tap(w.x + p.off[0], w.y + p.off[1]); await wait(260); const n = await p.state(); if (+n.lit > +s.lit) got++; else say(`pressed ${w.id} at ${w.x},${w.y} and nothing lit`, n, await p.run(() => window.__down?.slice(-1))); continue; }
    if (!turns || sweep > 7) break;
    const [W, H] = s.w, right = sweep++ % 4 < 2;
    await p.drag((right ? 0.25 : 0.75) * W + p.off[0], H * 0.5 + p.off[1], (right ? 0.8 : 0.2) * W + p.off[0], H * 0.5 + p.off[1], 350); await wait(500);
  }
  return got;
}

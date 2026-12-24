// A phone on a bench: what its screen says, fingers on its glass (through the emulator's own touch panel, so that Android and
// TalkBack take them for real ones), Chrome's own view of the page, and what a person would see at each step.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { connect } from "node:http2";
import { join } from "node:path";

export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1 << 28, timeout: 90_000, stdio: ["ignore", "pipe", "pipe"] });
export const shell = (cmd) => { try { return adb("shell", cmd); } catch (e) { return `${e.stdout ?? ""}${e.stderr ?? ""}`; } };
export const emu = (...a) => { try { return adb("emu", ...a).trim(); } catch (e) { return String(e.stdout ?? e); } };
export const SITE = "http://localhost:8799";
const out = process.env.OUT ?? "out";
mkdirSync(out, { recursive: true });

const t0 = Date.now();
/** Everything goes into the log, with the seconds since it began. */
export const say = (...x) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}  ${x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")}`);
export const title = (s) => { nth = Math.ceil(nth / 10) * 10; console.log(`\n######## ${s}`); };

let nth = 0;
/** What's on the phone's screen. */
export function picture(name, wide = 420) {
  const file = join(out, `${String(++nth).padStart(3, "0")}-${name}`);
  try {
    // (A phone with two screens writes a warning before its picture.)
    const png = execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1 << 28, timeout: 60_000 }), begins = png.indexOf(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    writeFileSync(`${file}.png`, png.subarray(Math.max(0, begins)));
    execFileSync("convert", [`${file}.png`, "-resize", `${wide}x`, "-quality", "80", `${file}.jpg`]); execFileSync("rm", [`${file}.png`]);
  } catch (e) { say("no picture:", String(e).slice(0, 120)); return; }
  say(`picture ${file.split("/").pop()}`);
}

const plain = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#10;/g, "\n").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
/** What Android itself says is on the screen: the words, and where they are. (Puts TalkBack to sleep while it looks.) */
export function nodes() {
  for (let i = 0; i < 3; i++) {
    try {
      shell("rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml > /dev/null 2>&1");
      const xml = adb("exec-out", "cat", "/sdcard/ui.xml");
      const all = [...xml.matchAll(/<node ([^>]*?)\/?>/g)].map(([, a]) => { const g = (k) => plain(a.match(new RegExp(`(?:^| )${k}="([^"]*)"`))?.[1] ?? ""), b = g("bounds").match(/-?\d+/g)?.map(Number) ?? [0, 0, 0, 0]; return { text: g("text"), desc: g("content-desc"), id: g("resource-id"), cls: g("class"), pkg: g("package"), on: g("clickable") === "true", x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] }; });
      if (all.length) return all;
    } catch { /* once more */ }
  }
  return [];
}
export const words = (all = nodes()) => all.filter((n) => (n.text || n.desc) && n.w > 0 && n.h > 0).map((n) => `${n.pkg.split(".").pop()}/${n.cls.split(".").pop()}${n.id ? `#${n.id.split("/").pop()}` : ""} "${(n.text || n.desc).replace(/\n/g, " / ").slice(0, 140)}" ${n.x},${n.y} ${n.w}x${n.h}`);
export const screen = () => { const m = [...shell("wm size").matchAll(/(\d+)x(\d+)/g)].pop(); return { w: +m[1], h: +m[2] }; };
export const front = () => (shell("dumpsys activity activities | grep -E 'topResumedActivity|ResumedActivity' | head -1").match(/ ([\w.]+\/[\w.$]+)/)?.[1] ?? "?");

/** The touch panel (EmulatorController.sendTouch): several fingers, how hard and how wide each lies. In the screen's own dots, for
 *  a phone held upright; pressure 0 lifts. */
class Glass {
  c = null;
  open() { if (!this.c || this.c.destroyed || this.c.closed) { this.c = connect("http://127.0.0.1:8554"); this.c.on("error", (e) => say("grpc:", e.message)); } return this.c; }
  static num(field, v) { const b = [field << 3]; let n = BigInt.asUintN(64, BigInt(Math.round(v))); while (n > 127n) { b.push(Number(n & 127n) | 128); n >>= 7n; } b.push(Number(n)); return b; }
  send(touches) {
    const body = Buffer.from(touches.flatMap(({ id = 0, x, y, p = 60, major = 90, minor = 80 }) => { const t = [...Glass.num(1, x), ...Glass.num(2, y), ...Glass.num(3, id), ...Glass.num(4, p), ...Glass.num(5, p ? major : 0), ...Glass.num(6, p ? minor : 0)]; return [0x0a, t.length, ...t]; }));
    return new Promise((ok, no) => {
      const s = this.open().request({ ":method": "POST", ":path": "/android.emulation.control.EmulatorController/sendTouch", "content-type": "application/grpc", te: "trailers" });
      let status, msg; const h = (x) => { status = x["grpc-status"] ?? status; msg = x["grpc-message"] ?? msg; };
      s.on("response", h); s.on("trailers", h); s.on("data", () => {}); s.on("error", no);
      s.on("end", () => (status === "0" || status === undefined ? ok() : no(new Error(`sendTouch: ${status} ${msg}`))));
      const head = Buffer.alloc(5); head.writeUInt32BE(body.length, 1); s.end(Buffer.concat([head, body]));
    });
  }
  async tap(x, y, ms = 90, id = 0) { await this.send([{ id, x, y }]); await wait(ms); await this.send([{ id, x, y, p: 0 }]); }
  /** A thumb that rolls: it lands beside where it means to be, slides a few dots and grows while it does. */
  async roll(x, y, { dx = 14, dy = 10, ms = 180, id = 0 } = {}) { const n = 8; for (let i = 0; i <= n; i++) { const k = i / n - 0.5; await this.send([{ id, x: x + dx * k, y: y + dy * k, p: 30 + 60 * Math.sin((Math.PI * (i + 1)) / (n + 2)), major: 90 + 60 * (i / n), minor: 80 }]); await wait(ms / n); } await this.send([{ id, x: x + dx / 2, y: y + dy / 2, p: 0 }]); }
  async slide(x0, y0, x1, y1, ms = 250, id = 0, stay = 0) { const n = Math.max(6, Math.round(ms / 16)); for (let i = 0; i <= n; i++) { await this.send([{ id, x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n }]); await wait(ms / n); } if (stay) await wait(stay); await this.send([{ id, x: x1, y: y1, p: 0 }]); }
  close() { this.c?.close(); }
}
export const glass = new Glass();
/** A plain press, the way adb does it. */
export function finger(x, y, ms = 90) { shell(`input swipe ${Math.round(x)} ${Math.round(y)} ${Math.round(x)} ${Math.round(y)} ${ms}`); }
/** Presses the first thing on the screen whose words match, and says which. */
export function press(re, all = nodes()) {
  const it = all.find((n) => re.test(n.text) && n.w > 0) ?? all.find((n) => re.test(n.desc) && n.w > 0);
  if (!it) { say(`nothing on the screen like ${re}`); return null; }
  finger(it.x + it.w / 2, it.y + it.h / 2);
  say(`pressed "${it.text || it.desc}"`);
  return it;
}
export const back = () => { shell("input keyevent 4"); say("BACK (button)"); };
export const backSwipe = () => { const { w, h } = screen(); shell(`input swipe 1 ${Math.round(h * 0.55)} ${Math.round(w * 0.55)} ${Math.round(h * 0.55)} 140`); say("BACK (swipe)"); };
export const home = () => { shell("input keyevent 3"); say("HOME"); };

const FLAGS = `_ --disable-fre --no-default-browser-check --no-first-run --remote-allow-origins=* --host-resolver-rules="MAP localhost 10.0.2.2" ${process.env.MORE_FLAGS ?? ""}`;
/** Chrome, closed and opened again at an address, as a link in a message would (or with extra flags for this once). */
export function chrome(url, { fresh = false, more = "" } = {}) {
  shell("am force-stop com.android.chrome");
  if (fresh) { shell("pm clear com.android.chrome"); shell("pm grant com.android.chrome android.permission.POST_NOTIFICATIONS"); }
  shell(`echo '${FLAGS} ${more}' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line`);
  shell("am set-debug-app --persistent com.android.chrome");
  link(url);
}
/** A link pressed in another app. */
export function link(url) { shell(`am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${url.startsWith("http") ? url : SITE + url}' com.android.chrome`); }
export function forward() { adb("forward", "tcp:9222", "localabstract:chrome_devtools_remote"); }

/** Chrome's own view of a page (the DevTools protocol). */
export class Tab {
  static async all() { forward(); return (await (await fetch("http://127.0.0.1:9222/json", { signal: AbortSignal.timeout(5000) })).json()).filter((t) => t.type === "page"); }
  static async open(re = /localhost:8799/, tries = 60) {
    for (let i = 0; i < tries; i++) {
      try { const t = (await Tab.all()).find((t) => re.test(t.url)); if (t) { const tab = new Tab(); tab.id = t.id; await tab.join(t.webSocketDebuggerUrl); return tab; } } catch (e) { if (i === tries - 1) throw e; }
      await wait(500);
    }
    throw new Error(`no page like ${re}: ${JSON.stringify((await Tab.all()).map((t) => t.url))}`);
  }
  #n = 0; #asked = new Map(); seen = [];
  async join(url) {
    this.ws = new WebSocket(url);
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = () => no(new Error("DevTools said no")); setTimeout(() => no(new Error("DevTools: no answer")), 8000); });
    this.ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { const p = this.#asked.get(m.id); this.#asked.delete(m.id); if (m.error) p?.no(new Error(m.error.message)); else p?.ok(m.result); return; }
      const note = (...x) => { this.seen.push(x.join(" ")); say("  !", ...x); };
      if (m.method === "Runtime.consoleAPICalled" && /error|warning|assert/.test(m.params.type)) note(`console.${m.params.type}:`, m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 500));
      else if (m.method === "Runtime.exceptionThrown") note("exception:", m.params.exceptionDetails.exception?.description?.slice(0, 600) ?? m.params.exceptionDetails.text);
      else if (m.method === "Log.entryAdded" && /error|warning/.test(m.params.entry.level)) note(`log.${m.params.entry.level}:`, m.params.entry.text.slice(0, 400), m.params.entry.url ?? "");
      else this.on?.(m);
    };
    this.gone = false;
    this.ws.onclose = () => { this.gone = true; for (const p of this.#asked.values()) p.no(new Error("the page went away")); this.#asked.clear(); };
    await this.ask("Runtime.enable"); await this.ask("Log.enable"); await this.ask("Page.enable");
  }
  ask(method, params = {}, ms = 30_000) { const id = ++this.#n; return new Promise((ok, no) => { if (this.gone) return no(new Error("the page went away")); const late = setTimeout(() => { this.#asked.delete(id); no(new Error(`${method}: no answer in ${ms / 1000} s`)); }, ms); this.#asked.set(id, { ok: (v) => { clearTimeout(late); ok(v); }, no: (e) => { clearTimeout(late); no(e); } }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async run(fn, ...args) {
    const code = typeof fn === "string" ? fn : `(${fn})(${args.map((a) => JSON.stringify(a)).join(",")})`, r = await this.ask("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true, userGesture: false });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  /** Where the page itself begins on the phone's screen (under the address bar), and how many of the screen's dots one of its own is. */
  async frame() {
    const p = await this.run(() => ({ dots: devicePixelRatio, scale: visualViewport.scale, ox: visualViewport.offsetLeft, oy: visualViewport.offsetTop, w: innerWidth, h: innerHeight }));
    // The page begins under Chrome's bar, or, where there's none (scrolled away, or an installed app), at the top of its own view.
    if (!this.web || this.web.for !== `${p.w}x${p.h}`) {
      const all = nodes(), web = all.find((n) => n.desc === "Web View") ?? all.filter((n) => n.cls === "android.webkit.WebView").sort((a, b) => b.w * b.h - a.w * a.h)[0], bar = all.filter((n) => /\/(menu_button|tab_switcher_button|home_button|url_bar|close_button|toolbar)$/.test(n.id) && n.h > 0 && n.y >= 0);
      const top = Math.max(web?.y ?? 0, ...bar.map((n) => n.y + n.h));
      this.web = { x: web?.x ?? 0, y: top, bottom: web ? web.y + web.h : 0, for: `${p.w}x${p.h}` };
    }
    return { ...p, x: this.web.x, y: this.web.y };
  }
  async at(cx, cy) { const f = await this.frame(); return { x: f.x + (cx - f.ox) * f.dots * f.scale, y: f.y + (cy - f.oy) * f.dots * f.scale }; }
  async where(sel, k = 0) {
    const r = await this.run((s, k) => { const el = [...document.querySelectorAll(s)].filter((e) => e.getBoundingClientRect().width)[k]; const b = el?.getBoundingClientRect(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height } : null; }, sel, k);
    return r && { ...r, ...(await this.at(r.x, r.y)), cx: r.x, cy: r.y };
  }
  /** A finger on something of the page's, scrolled into view first if it has to be. */
  async tap(sel, ms = 90) {
    await this.run((s) => { const e = [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width); const b = e?.getBoundingClientRect(); if (b && (b.top < 0 || b.bottom > innerHeight)) e.scrollIntoView({ block: "center" }); }, sel);
    await wait(120);
    const at = await this.where(sel); if (!at) { say(`nothing to tap: ${sel}`); return false; }
    say(`tap ${sel} at ${Math.round(at.x)},${Math.round(at.y)}`); await glass.tap(at.x, at.y, ms); return true;
  }
  /** What a person sees now: the address, the heading, the words that are in view. */
  async see(how = "") {
    try {
      const s = await this.run(() => {
        const t = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement, x = n.data.trim(); if (!x || !e || e.closest("script,style,noscript") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 3 || b.bottom < 0 || b.top > innerHeight || b.right < 0 || b.left > innerWidth) continue; t.push(x); }
        const a = document.activeElement;
        return { url: location.pathname + location.search + location.hash.slice(0, 24), n: history.length, w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, y: Math.round(scrollY), at: a && a !== document.body ? `${a.tagName.toLowerCase()}#${a.id}` : "", text: t.join(" | ") };
      });
      say(`${how ? how + ": " : ""}${s.url} [${s.w}x${s.h}${s.sw > s.w + 1 ? ` SLIDES SIDEWAYS ${s.sw}` : ""} y${s.y} history ${s.n} focus ${s.at}] ${s.text.slice(0, 900)}`);
      return s;
    } catch (e) { say(`${how}: can't see the page: ${String(e.message).slice(0, 200)}`); return null; }
  }
  close() { this.ws?.close(); }
}

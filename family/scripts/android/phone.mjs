// A phone on a bench, for the scripts beside this one: what its screen says, a finger on it, Chrome's own view of the page, and
// the hand that holds it (Android's emulator lets a program move the phone through its make-believe living room).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { connect } from "node:http2";
import { join } from "node:path";

export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1 << 28, timeout: 90_000, stdio: ["ignore", "pipe", "pipe"] });
export const shell = (cmd) => adb("shell", cmd);
const out = process.env.OUT ?? "out";
mkdirSync(out, { recursive: true });

const t0 = Date.now();
/** Everything it sees goes into the log, with the seconds since it began. */
export const say = (...x) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}  ${x.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(" ")}`);

let nth = 0;
/** What's on the phone's screen, camera and all. */
export function picture(name) {
  const file = join(out, `${String(++nth).padStart(2, "0")}-${name}`), png = execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1 << 28, timeout: 60_000 });
  writeFileSync(`${file}.png`, png);
  try { execFileSync("convert", [`${file}.png`, "-resize", "540x", "-quality", "82", `${file}.jpg`]); execFileSync("rm", [`${file}.png`]); } catch { /* the big one will do */ }
  say(`picture ${file.split("/").pop()}`);
}

const plain = (s) => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#10;/g, "\n").replace(/&amp;/g, "&");
/** What Android itself says is on the screen: the words, and where they are. */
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
export const words = (all = nodes()) => all.filter((n) => (n.text || n.desc) && n.w > 0 && n.h > 0).map((n) => `${n.pkg.split(".").pop()}/${n.cls.split(".").pop()}${n.id ? `#${n.id.split("/").pop()}` : ""} "${(n.text || n.desc).slice(0, 110)}"`);
export function finger(x, y, ms = 90) { shell(`input swipe ${Math.round(x)} ${Math.round(y)} ${Math.round(x)} ${Math.round(y)} ${ms}`); }
/** Presses the first thing on the screen whose words match, and says which. */
export function press(re, all = nodes()) {
  const it = all.find((n) => re.test(n.text) && n.w > 0) ?? all.find((n) => re.test(n.desc) && n.w > 0);
  if (!it) return null;
  finger(it.x + it.w / 2, it.y + it.h / 2);
  say(`pressed "${it.text || it.desc}"`);
  return it;
}

/** Chrome's own view of a page (the DevTools protocol). */
export class Tab {
  static async all(port = 9222) { return (await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(6000) })).json()).filter((t) => t.type === "page"); }
  static async open(re, port = 9222) {
    for (let i = 0; i < 40; i++) {
      try { const t = (await Tab.all(port)).find((t) => re.test(t.url)); if (t) { const tab = new Tab(); await tab.join(t.webSocketDebuggerUrl); return tab; } } catch (e) { if (i === 39) throw e; }
      await wait(500);
    }
    throw new Error(`no page like ${re}: ${JSON.stringify((await Tab.all(port)).map((t) => t.url))}`);
  }
  #n = 0; #asked = new Map();
  async join(url) {
    this.ws = new WebSocket(url);
    await new Promise((ok, no) => { this.ws.onopen = ok; this.ws.onerror = () => no(new Error("DevTools said no")); setTimeout(() => no(new Error("DevTools doesn't answer")), 8000); });
    this.ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) { const p = this.#asked.get(m.id); this.#asked.delete(m.id); if (m.error) p?.no(new Error(m.error.message)); else p?.ok(m.result); return; }
      if (m.method === "Runtime.consoleAPICalled") say(`console.${m.params.type}:`, m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 600));
      else if (m.method === "Runtime.exceptionThrown") say("exception:", m.params.exceptionDetails.exception?.description?.slice(0, 600) ?? m.params.exceptionDetails.text);
      else if (m.method === "Log.entryAdded") say(`log.${m.params.entry.level}:`, m.params.entry.text.slice(0, 600));
    };
    this.ws.onclose = () => { for (const p of this.#asked.values()) p.no(new Error("the page went away")); this.#asked.clear(); };
    await this.ask("Runtime.enable"); await this.ask("Log.enable"); await this.ask("Page.enable");
  }
  ask(method, params = {}, ms = 30_000) { const id = ++this.#n; return new Promise((ok, no) => { const late = setTimeout(() => { this.#asked.delete(id); no(new Error(`${method}: no answer in ${ms / 1000} s`)); }, ms); this.#asked.set(id, { ok: (v) => { clearTimeout(late); ok(v); }, no: (e) => { clearTimeout(late); no(e); } }); this.ws.send(JSON.stringify({ id, method, params })); }); }
  async run(fn, ...args) {
    const code = typeof fn === "string" ? fn : `(${fn})(${args.map((a) => JSON.stringify(a)).join(",")})`, r = await this.ask("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  /** Where something of the page's is on the phone's screen, in its own dots. */
  async where(sel) {
    const r = await this.run((s) => { const b = document.querySelector(s)?.getBoundingClientRect(); return b && b.width ? { x: b.x + b.width / 2, y: b.y + b.height / 2, dots: devicePixelRatio } : null; }, sel);
    if (!r) return null;
    const web = nodes().filter((n) => n.cls === "android.webkit.WebView").sort((a, b) => b.w * b.h - a.w * a.h)[0] ?? { x: 0, y: 0 };
    return { x: web.x + r.x * r.dots, y: web.y + r.y * r.dots };
  }
  async tap(sel, ms) { const at = await this.where(sel); if (!at) throw new Error(`nothing to tap: ${sel}`); say(`tap ${sel} at ${Math.round(at.x)},${Math.round(at.y)}`); finger(at.x, at.y, ms); }
  close() { this.ws.close(); }
}

/** The hand that holds the phone: metres and degrees in the emulator's own living room (its gRPC door, EmulatorController). */
export class Hold {
  constructor(port = 8554) { this.c = connect(`http://127.0.0.1:${port}`); this.c.on("error", (e) => say("grpc:", e.message)); }
  #call(name, body) {
    return new Promise((ok, no) => {
      const s = this.c.request({ ":method": "POST", ":path": `/android.emulation.control.EmulatorController/${name}`, "content-type": "application/grpc", te: "trailers" }), got = [];
      let status, msg;
      const h = (x) => { status = x["grpc-status"] ?? status; msg = x["grpc-message"] ?? msg; };
      s.on("response", h); s.on("trailers", h); s.on("data", (d) => got.push(d)); s.on("error", no);
      s.on("end", () => (status === "0" || status === undefined ? ok(Buffer.concat(got).subarray(5)) : no(new Error(`${name}: ${status} ${msg}`))));
      const head = Buffer.alloc(5); head.writeUInt32BE(body.length, 1);
      s.end(Buffer.concat([head, body]));
    });
  }
  static #value(type, data) { const f = Buffer.alloc(4 * data.length); data.forEach((v, i) => f.writeFloatLE(v, i * 4)); const inner = Buffer.concat([Buffer.from([0x0a, f.length]), f]); return Buffer.concat([Buffer.from([0x08, type]), Buffer.from([0x1a, inner.length]), inner]); }
  /** Where it's asked to go: the emulator moves it there in a quarter of a second or so, and makes up what its sensors would feel. */
  at(x, y, z) { return this.#call("setPhysicalModel", Hold.#value(0, [x, y, z])); }
  turn(x, y, z) { return this.#call("setPhysicalModel", Hold.#value(1, [x, y, z])); }
  async now() { const read = async (type) => { const b = await this.#call("getPhysicalModel", Buffer.from([0x08, type])), i = b.indexOf(0x1a); return i < 0 ? [] : [0, 1, 2].map((k) => (b.length >= i + 4 + 4 * k + 4 ? +b.readFloatLE(i + 4 + 4 * k).toFixed(3) : null)); }; return { at: await read(0), turn: await read(1) }; }
  close() { this.c.close(); }
}

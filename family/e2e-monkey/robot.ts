// A robot that uses Purna the way people do on a bad day. This is its body: what it can do, one step at a time, each of which can be
// written down in words and done again; and what it knows, so that it notices when a page says something else. What it does next is
// chosen in choose.ts.
import type { APIRequestContext, Browser, BrowserContext, BrowserContextOptions, Page } from "@playwright/test";
import { covered } from "../e2e/helpers";
import demo from "../web/public/demo/sessions.json" with { type: "json" };
import { inPage, type Holds, type Inside, type Look, type Thing } from "./in-page";
import { Line, type How } from "./line";

export type Handle = Pick<Thing, "tag" | "id" | "name" | "nth">;
export type Step = { /** How long it waits before it looks and goes on (ms). */ after?: number } & (
  | { do: "open"; where: string } | { do: "press"; thing: Handle; how: "mouse" | "touch" | "keys"; twice?: boolean; at?: [number, number] }
  | { do: "type"; thing: Handle; text: string } | { do: "choose"; thing: Handle; n: number } | { do: "file"; thing: Handle; which: "a copy" | "half a copy" | "nothing" }
  | { do: "key"; key: string; times: number } | { do: "tap"; at: [number, number] } | { do: "drag"; from: [number, number]; to: [number, number]; flick: boolean } | { do: "two"; a: [number, number]; b: [number, number] }
  | { do: "find"; n: number } | { do: "back" } | { do: "forward" } | { do: "reload" } | { do: "size"; w: number; h: number } | { do: "line"; how: How }
  | { do: "hide"; ms: number } | { do: "wait"; ms: number } | { do: "scroll"; by: number } | { do: "clock"; ms: number; why: string } | { do: "tab"; what: "new" | "next" | "close" });

/** How a life begins: whose device it is, and what's on it. The rest follows from the steps. */
export interface Start {
  seed: number; who: "nobody" | "family" | "clinic" | "own"; name: string; rounds: number;
  settings: Record<string, unknown> | null; lang: string | null; offlineToo: boolean;
  zone: string; locale: string; dark: boolean; calm: boolean; now: number;
}
export interface Wrong { /** The same for the same mistake, wherever a robot met it. */ sign: string; what: string }

const API = "/api/v1";
/** What a browser says when a page asks for something and there's no line. */
const NO_LINE = /ERR_(INTERNET_DISCONNECTED|CONNECTION|EMPTY_RESPONSE|NETWORK|FAILED|SOCKET|ABORTED|TIMED_OUT|CONTENT_LENGTH)|WebSocket connection to|NS_ERROR|NetworkError|Load failed|network connection was lost|Could not connect|access control checks|Failed to fetch|error loading dynamically imported|Importing a module script failed|Failed to load module script|can’t establish a connection|was interrupted while the page was loading|ServiceWorker|An SSL error/i;
/** What browsers write down about themselves. */
const OWN = /downloadable font: download failed|Failed to read data from the ReadableStream|Button failed to load, iconName|due to access control checks\.$|GPU stall|Permissions policy|The AudioContext was not allowed|preload(ed)? .* not used|willReadFrequently|Layout was forced before the page was fully loaded/i;

const hex = (n: number, r: () => number) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(r() * 16)]).join("");
const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** An answer, or null when the page went away under the question or took too long. */
async function soon<T>(p: Promise<T>, ms = 8000): Promise<T | null> { let id: NodeJS.Timeout; const late = new Promise<null>((ok) => { id = setTimeout(ok, ms, null); }); try { return await Promise.race([p.catch(() => null), late]); } finally { clearTimeout(id!); } }

/** Rounds on a new page, sent the way a pair of glasses sends them. */
export async function makePage(ask: APIRequestContext, name: string, rounds: number, r = Math.random): Promise<{ key: string; ids: string[]; name: string }> {
  const deviceId = hex(32, r), ids: string[] = [];
  let code = "";
  for (const s of [...demo].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).slice(-Math.max(1, rounds))) {
    const sessionId = `${s.sessionId}_${deviceId.slice(0, 8)}`, a = await ask.post(`${API}/sessions`, { data: { deviceId, session: { ...s, sessionId } } });
    if (a.status() !== 201) throw new Error(`a round for the start wasn't taken: ${a.status()} ${await a.text()}`);
    ids.push(sessionId);
    code = ((await a.json()) as { pairCode?: string }).pairCode ?? code;
  }
  const p = await ask.post(`${API}/pair`, { data: { code, name } });
  if (p.status() !== 200) throw new Error(`a page for the start wasn't made: ${p.status()} ${await p.text()}`);
  return { key: ((await p.json()) as { familyKey: string }).familyKey, ids, name };
}
const bearer = (key: string) => ({ headers: { authorization: `Bearer ${key}` } });

export class Robot {
  readonly line = new Line();
  ctx!: BrowserContext;
  tabs: Page[] = [];
  at = 0;
  trail: Step[] = [];
  /** What went wrong and hasn't been told yet. */
  wrongs: Wrong[] = [];
  /** Answers of 400 and more, and other things worth a look that aren't wrong by themselves. */
  noted = new Map<string, number>();
  look: Look | null = null;
  things: Thing[] = [];
  has: Holds | null = null;
  touch = false;
  /** Pages this robot can open that nobody else has: the family's own, and the therapist's. */
  key: string | null = null; token: string | null = null; other: string | null = null; letters: string | null = null; code: string | null = null;
  /** Rounds played to their end, as this robot saw them end. */
  rounds = new Set<string>();
  steps = 0;
  private was = { url: "", since: 0, lit: 0, stage: "" }; private noWay = Date.now(); private mute = 0;
  private start0 = new Set<string>();
  private said = new Map<string, { key: string | null; at: number }>();
  private left = new Set<string>(); private gone = new Set<string>(); private closed = new Set<string>();
  private inTab = new Map<Page, Set<string>>();
  private toldAt = 0;
  private asked = new Map<Page, { at: number; ids: string[] }>();
  /** Rounds that waited on this device when it was last looked at: signing out may lose those, and says so. */
  private waited = new Set<string>(); private forgiven = new Set<string>();
  /** How the page was just before the last step, and what else came of it: a file, another tab, a question to the server. */
  private before = { url: "", dialogs: [] as string[], changes: 0, thing: null as Thing | null }; private came = 0;

  readonly browser: Browser; readonly ask: APIRequestContext; readonly port: number; readonly begin: Start; readonly device: BrowserContextOptions;
  constructor(browser: Browser, ask: APIRequestContext, port: number, begin: Start, device: BrowserContextOptions) { this.browser = browser; this.ask = ask; this.port = port; this.begin = begin; this.device = device; }

  get page(): Page { return this.tabs[this.at]; }

  async born(): Promise<this> {
    const { begin: b } = this;
    await this.line.open(this.port);
    this.touch = !!this.device.hasTouch;
    // Without a graphics chip every dot of the live table is worked out by hand, so there are fewer of them.
    this.ctx = await this.browser.newContext({ ...this.device, ...(b.settings?.view !== "drawing" && { deviceScaleFactor: this.device.isMobile ? 1 : undefined }), baseURL: this.line.address, timezoneId: b.zone, locale: b.locale, colorScheme: b.dark ? "dark" : "light", reducedMotion: b.calm ? "reduce" : "no-preference", serviceWorkers: b.offlineToo ? "allow" : "block",
      proxy: { server: "http://127.0.0.1:9", bypass: "localhost" } });                                              // nobody but our own server hears of a robot
    this.ctx.setDefaultTimeout(8000);
    await this.ctx.addInitScript(inPage);
    if (b.now) await this.moveClock(b.now);
    const store: Record<string, string> = {};
    if (b.settings) store["purna.settings"] = JSON.stringify(b.settings);
    if (b.lang) store["purna.lang"] = b.lang;
    if (b.who === "family" || b.who === "clinic") {
      const made = await makePage(this.ask, b.name, b.rounds);
      this.key = made.key;
      for (const id of made.ids) this.start0.add(id);
      const share = await this.ask.post(`${API}/me/shares`, { ...bearer(made.key), data: { days: 7 } });
      this.token = ((await share.json()) as { token: string }).token;
      if (b.who === "family") store["purna.familyKey"] = made.key;
    }
    if (b.who === "own") {
      store["purna.familyKey"] = "this-device-only";
      store["purna.own"] = JSON.stringify({ name: b.name, createdAt: demo[0].startedAt, notes: [], plan: null, noticed: {}, mark: "abcd1234" });
      for (const x of demo.slice(-b.rounds)) store[`purna.own.abcd1234.r.${x.sessionId}`] = JSON.stringify(x);
    }
    // A second family, whose invite may be tapped here too.
    const second = await makePage(this.ask, "Somebody else", 1);
    this.other = second.key;
    for (const id of second.ids) this.start0.add(id);
    // And a code that hasn't been typed yet.
    const s = demo[0], deviceId = hex(32, Math.random), sent = await this.ask.post(`${API}/sessions`, { data: { deviceId, session: { ...s, sessionId: `${s.sessionId}_${deviceId.slice(0, 8)}` } } });
    this.start0.add(`${s.sessionId}_${deviceId.slice(0, 8)}`);
    this.code = ((await sent.json()) as { pairCode: string }).pairCode;
    await this.ctx.addInitScript((s) => { try { if (!sessionStorage.getItem("monkey") && !localStorage.getItem("monkey")) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem("monkey", "1"); } } catch { /* a page that keeps nothing */ } }, store);
    this.ctx.on("page", (p) => this.meet(p));
    this.ctx.on("console", (m) => { if (m.type() === "error" || /WebGL: INVALID_/.test(m.text())) this.heard("console", m.text(), m.location().url); });
    // A PDF opens in the browser's own viewer, whose mistakes aren't ours.
    this.ctx.on("weberror", (e) => { const x = e.error(); if (!/\.pdf|^(chrome|about|blob)/.test(e.page()?.url() ?? "")) this.heard("error", x.stack || `${x.name}: ${x.message}`, e.page()?.url() ?? ""); });
    this.ctx.on("request", (q) => {
      this.came++;
      if (q.method() !== "DELETE") return;                          // asked for is enough: the answer may be lost, and it's done all the same
      const u = new URL(q.url()), one = /\/me\/sessions\/([\w-]+)$/.exec(u.pathname);
      if (one) this.gone.add(one[1]); else if (u.pathname.endsWith("/me")) this.closed.add((q.headers().authorization ?? "").slice(7));
    });
    this.ctx.on("response", (r) => this.answered(r.status(), r.request().method(), r.url()));
    await this.ctx.newPage();
    return this;
  }
  private meet(p: Page): void {
    if (this.tabs.includes(p)) return;
    this.tabs.push(p);
    this.came++;
    this.inTab.set(p, new Set());
    p.on("download", () => { this.came++; });
    p.on("dialog", (d) => void d.accept().catch(() => {}));
    p.on("close", () => { const i = this.tabs.indexOf(p); if (i >= 0) { this.tabs.splice(i, 1); if (this.at >= this.tabs.length) this.at = Math.max(0, this.tabs.length - 1); } });
    p.on("crash", () => this.wrong("crash", "The browser's tab crashed."));
  }
  async dies(): Promise<void> { await soon(this.ctx.close(), 10_000); await soon(this.line.close(), 3000); }

  wrong(sign: string, what: string): void { if (!this.wrongs.some((w) => w.sign === sign)) this.wrongs.push({ sign, what }); }
  note(what: string): void { this.noted.set(what, (this.noted.get(what) ?? 0) + 1); }

  /** The line isn't whole, or wasn't a moment ago. */
  get weak(): boolean { return this.line.how !== "up" || Date.now() - this.line.changed < 6000; }
  private heard(kind: "console" | "error", text: string, from: string): void {
    if (OWN.test(text)) return;
    if (/Failed to load resource: the server responded with a status of (\d+)/.test(text)) return;                     // answered() has it, with its address
    if (NO_LINE.test(text) && (this.weak || kind === "console")) { this.note(`no line: ${text.replace(/https?:\S+/g, "…").slice(0, 90)}`); return; }
    const short = text.replace(/https?:\/\/localhost:\d+/g, "").replace(/-[\w-]{8}\.js/g, ".js").replace(/:\d+:\d+/g, "");
    this.wrong(`${kind}: ${short.split("\n")[0].slice(0, 120)}`, `${kind === "error" ? "An error nobody caught" : "An error in the console"}: ${text.slice(0, 700)}${from ? ` (${from})` : ""}`);
  }
  private answered(status: number, method: string, url: string): void {
    const u = new URL(url), path = u.pathname.replace(/\/(s|sh|n|p)_[\w-]+/g, "/$1_…").replace(/along\/[A-Z]{6}/, "along/…");
    if (u.port !== new URL(this.line.address).port) { this.note(`somebody else was asked: ${u.origin}`); return; }
    if (status === 404 && /^\/voice\/(es|fr|pt|hi|gu)\//.test(u.pathname)) { this.note(`a line that hasn't been read out yet: ${u.pathname.slice(0, 9)}`); return; }
    if (status >= 500) this.wrong(`server: ${status} ${method} ${path}`, `The server answered ${status} to ${method} ${u.pathname}.`);
    else if (status >= 400) { this.note(`${status} ${method} ${path}`); if (!u.pathname.startsWith("/api/") && !/nowhere|favicon/.test(u.pathname) && method === "GET") this.wrong(`missing: ${path.replace(/-[\w-]{8}\./, ".")}`, `${u.pathname} isn't there (${status}).`); }
  }

  async moveClock(ms: number): Promise<void> {
    await this.ctx.addCookies([{ name: "monkeyshift", value: String(ms), url: this.line.address }]);
    for (const p of this.tabs) await soon(p.evaluate((x) => (window as unknown as { __monkey?: Inside }).__monkey?.shift(x), ms), 1500);
  }
  /** Asks the part of the robot that's inside the page. */
  private in<T>(f: (m: Inside, x: never) => T, x: unknown = null, ms = 8000): Promise<T | null> {
    return soon(this.page.evaluate(`((m) => (m ? (${f})(m, ${JSON.stringify(x)}) : null))(window.__monkey)`) as Promise<T | null>, ms);
  }
  place(where: string): string {
    if (where === "@invite") return `/join#k=${this.key ?? this.other}`;
    if (where === "@other") return `/join#k=${this.other}`;
    if (where === "@doctor") return this.token ? `/doctor#t=${this.token}` : "/doctor#demo";
    if (where === "@along") return this.letters ? `/along#${this.letters}` : "/along";
    if (where === "@round") return this.has?.key ? `/family#rounds/${[...this.start0][0] ?? ""}` : "/family#example/rounds";
    return where;
  }

  /** Does one step. Never throws for something a person could meet too: a thing that has gone, a page that doesn't come. */
  async act(s: Step): Promise<void> {
    this.trail.push(s);
    this.steps++;
    this.before = { url: this.page.url(), dialogs: this.look?.dialogs ?? [], changes: (await this.in((m) => m.changes(), null, 1500)) ?? -1, thing: null };
    this.came = 0;
    const p = this.page, box = async () => (await soon(p.locator("#play-table").boundingBox({ timeout: 1000 }), 1500)) ?? { x: 0, y: 0, ...(p.viewportSize() ?? { width: 390, height: 780 }) };
    const pressAt = async (x: number, y: number, how: "mouse" | "touch") => { await this.in((m, at: [number, number]) => m.press(...at), [x, y], 1500); if (how === "touch" && this.touch) await soon(p.touchscreen.tap(x, y), 4000); else await soon(p.mouse.click(x, y), 4000); };
    switch (s.do) {
      case "open": await soon(p.goto(this.place(s.where), { waitUntil: "domcontentloaded", timeout: 12_000 }), 13_000); break;
      case "press": {
        const t = await this.in((m, h: Handle) => m.find(h), s.thing);
        if (!t) break;
        this.before.thing = t;
        const x = t.x + (s.at?.[0] ?? 0) * Math.min(t.w, 60), y = t.y + (s.at?.[1] ?? 0) * Math.min(t.h, 30);
        if (s.how === "keys") {
          await soon(p.evaluate((h) => { const m = (window as unknown as { __monkey: Inside }).__monkey, t = m.find(h); if (!t) return; m.press(t.x, t.y); (document.elementFromPoint(t.x, t.y)?.closest("a[href], button, summary, input, select, textarea, [role=button], [tabindex]") as HTMLElement | null)?.focus(); }, s.thing), 1500);
          for (let i = 0; i < (s.twice ? 2 : 1); i++) await soon(p.keyboard.press(/^(a|summary)$/.test(s.thing.tag) || i ? "Enter" : "Space"), 3000);
        } else for (let i = 0; i < (s.twice ? 2 : 1); i++) await pressAt(x, y, s.how);
        break;
      }
      case "type": {
        const t = await this.in((m, h: Handle) => m.find(h), s.thing);
        if (!t) break;
        await pressAt(t.x, t.y, this.touch ? "touch" : "mouse");
        await soon(p.keyboard.press("ControlOrMeta+a"), 1500);
        await soon(p.keyboard.press("Delete"), 1500);
        if (t.type === "date" || t.type === "time") await soon(p.locator(`input[type=${t.type}]`).first().fill(t.type === "time" ? "19:30" : "2026-12-20"), 2000);
        else await soon(p.keyboard.insertText(s.text), 3000);
        break;
      }
      case "choose": await soon(p.evaluate(({ h, n }) => { const m = (window as unknown as { __monkey: Inside }).__monkey, t = m.find(h), el = t && (document.elementFromPoint(t.x, t.y) as HTMLSelectElement | null); if (el?.tagName !== "SELECT" || !el.options.length) return; el.selectedIndex = n % el.options.length; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, { h: s.thing, n: s.n }), 2000); break;
      case "file": {
        const copy = JSON.stringify({ from: "Purna", name: "Copied", started: demo[0].startedAt, rounds: demo.slice(0, 3), noticed: [], notesFromTherapist: [] }), text = s.which === "a copy" ? copy : s.which === "half a copy" ? copy.slice(0, copy.length / 2) : "";
        await soon(p.locator("input[type=file]").first().setInputFiles({ name: "purna-copy.json", mimeType: "application/json", buffer: Buffer.from(text) }, { timeout: 1500 }), 2500);
        break;
      }
      case "key": for (let i = 0; i < s.times; i++) await soon(p.keyboard.press(s.key), 2000); break;
      case "tap": { const b = await box(); await pressAt(b.x + b.width * s.at[0], b.y + b.height * s.at[1], this.touch ? "touch" : "mouse"); break; }
      case "drag": {
        const b = await box(), at = ([x, y]: [number, number]) => [b.x + b.width * x, b.y + b.height * y] as const;
        await soon((async () => { await p.mouse.move(...at(s.from)); await p.mouse.down(); await p.mouse.move(...at(s.to), { steps: s.flick ? 2 : 9 }); await p.mouse.up(); })(), 6000);
        break;
      }
      case "two": {
        const b = await box(), a = [b.x + b.width * s.a[0], b.y + b.height * s.a[1]], c = [b.x + b.width * s.b[0], b.y + b.height * s.b[1]];
        if (this.browser.browserType().name() !== "chromium" || !this.touch) { await pressAt(a[0], a[1], "mouse"); await pressAt(c[0], c[1], "mouse"); break; }
        await soon((async () => {
          const cdp = await this.ctx.newCDPSession(p), pt = (q: number[], id: number) => ({ x: q[0], y: q[1], id });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt(a, 0)] });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [pt(a, 0), pt(c, 1)] });
          await pause(40);
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [pt(a, 0)] });
          await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
          await cdp.detach();
        })(), 5000);
        break;
      }
      case "find": {
        await soon(p.locator("#play-table").focus({ timeout: 1000 }), 1500);
        for (let i = 0; i < s.n; i++) { await soon(p.keyboard.press("ArrowDown"), 2000); await soon(p.keyboard.press("Enter"), 2000); if (i % 9 === 8) for (let k = 0; k < 4; k++) await soon(p.keyboard.press(i % 27 === 26 ? "ArrowRight" : "ArrowLeft"), 2000); }
        break;
      }
      case "back": await soon(p.goBack({ waitUntil: "commit", timeout: 6000 }), 7000); break;
      case "forward": await soon(p.goForward({ waitUntil: "commit", timeout: 6000 }), 7000); break;
      case "reload": await soon(p.reload({ waitUntil: "domcontentloaded", timeout: 12_000 }), 13_000); break;
      case "size": await soon(p.setViewportSize({ width: s.w, height: s.h }), 4000); break;
      case "line": this.line.set(s.how); await soon(this.ctx.setOffline(s.how === "down"), 3000); break;
      case "hide": await this.in((m) => m.hide(true)); await pause(s.ms); await this.in((m) => m.hide(false)); break;
      case "wait": await pause(s.ms); break;
      case "scroll": await soon(p.evaluate((by) => { const d = [...document.querySelectorAll("[role=dialog]")].pop(), el = d && d.scrollHeight > d.clientHeight ? d : document.getElementById("round-scroll") ?? document.scrollingElement!; el.scrollBy({ top: by, behavior: "instant" }); }, s.by), 2000); break;
      case "clock": await this.moveClock(s.ms); break;
      case "tab": {
        if (s.what === "new" && this.tabs.length < 3) { const url = p.url(); await this.in((m) => m.hide(true)); const n = await soon(this.ctx.newPage(), 6000); if (n) { this.at = this.tabs.indexOf(n); await soon(n.goto(url.startsWith("http") ? url : "/play", { waitUntil: "domcontentloaded", timeout: 12_000 }), 13_000); } }
        else if (s.what === "next" && this.tabs.length > 1) { await this.in((m) => m.hide(true)); this.at = (this.at + 1) % this.tabs.length; await soon(this.page.bringToFront(), 2000); await this.in((m) => m.hide(false)); }
        else if (s.what === "close" && this.tabs.length > 1) { await soon(p.close(), 5000); await this.in((m) => m.hide(false)); }
        break;
      }
    }
  }

  /** Looks at the page after a step, and says what's wrong. What may only be a moment on the way is looked at twice. */
  async see(): Promise<void> {
    if (!this.tabs.length) await this.ctx.newPage();
    if (this.tabs.length > 1) await soon(this.page.bringToFront(), 1500);       // in a browser with a window nothing moves on a tab that lies behind another
    const first = await this.suspect();
    if (first.length) { await pause(900); const again = new Set((await this.suspect()).map((w) => w.sign)); for (const w of first) if (again.has(w.sign)) this.wrong(w.sign, w.what); }
    await this.count();
  }
  private async suspect(): Promise<Wrong[]> {
    const out: Wrong[] = [], add = (sign: string, what: string) => { out.push({ sign, what }); };
    const said = await this.in((m) => m.look()), l = said && /^http/.test(said.url) ? said : null, url = this.page.url();
    this.look = l;
    this.things = l ? ((await this.in((m) => m.things())) ?? []) : [];
    if (!l) return !said && url.startsWith("http") && !this.weak && ++this.mute > 3 ? [{ sign: "silent", what: `The page at ${url} doesn't answer: it's busy for half a minute, or it never began.` }] : [];     // or it's the browser's own page, when there was no line for ours
    this.mute = 0;
    const here = `${l.path}${l.stage ? ` (${l.stage})` : ""}`, own = /^\/hackathon/.test(l.path);
    if (own) return out;
    if (l.url !== this.was.url) this.was = { ...this.was, url: l.url, since: Date.now() };
    const settled = Date.now() - this.was.since > 1500, whole = this.line.how === "up" && l.born > this.line.changed;      // `whole`: everything it's made of could come
    const inRound = ["practice", "task", "feel", "check", "follow"].includes(l.stage);
    for (const o of l.odd) if (!(/null|invalid/.test(o) && (this.begin.name === "null" || /^\/(docs|updates|science|results|guides|pilot|trust)/.test(l.path)))) add(`words: ${l.path} ${o.split(":")[0]}`, `The page at ${here} says ${o}`);
    if (l.spill > 1 && whole) add(`sideways: ${l.path} ${l.stage}`, `The page at ${here} can be pushed ${l.spill}px sideways, in a window ${this.page.viewportSize()?.width} wide: ${l.spills}`);
    if (l.broken.length && whole) add(`picture: ${l.broken[0]}`, `A picture doesn't come on ${here}: ${l.broken.join(", ")}`);
    if (l.waits.length && !this.weak) add(`waits: ${l.path} ${l.waits[0]}`, `"${l.waits[0]}" has stood on ${here} for more than 35 seconds.`);
    if (settled && l.letters < 12 && !this.weak) add(`empty: ${l.path} ${l.stage}`, `Nothing to read on ${here}.`);
    if (settled && !l.pressable && !this.weak && Date.now() - this.was.since > 20_000) add(`stuck: ${l.path} ${l.stage}`, `Nothing to press on ${here}, 20 seconds after it opened. It says: ${l.h1}`);
    if (settled && l.pressable && !l.dialogs.length && !inRound && !l.home && !/^\/(xr|along|look|doctor)/.test(l.path)) add(`no way home: ${l.path} ${l.stage}`, `No link to the home page on ${here}.`);
    if (!inRound || l.inView) this.noWay = Date.now();
    if (Date.now() - this.noWay > 6000) add(`no way on: ${l.stage}${l.paused ? " paused" : ""}`, `Nothing in view can be pressed on ${here}${l.paused ? ", paused" : ""}.`);
    if (l.gone && l.nowhere && ["press"].includes(this.trail[this.trail.length - 1]?.do ?? "") && settled) { const s = this.trail[this.trail.length - 1] as Extract<Step, { do: "press" }>; add(`focus: ${l.path} ${l.stage} ${s.thing.id || s.thing.name.slice(0, 24)}`, `After "${s.thing.name || s.thing.id}" was pressed on ${here} it went away, and nothing has the focus.`); }
    // What the last step should have done.
    const last = this.trail[this.trail.length - 1], b = this.before, still = b.dialogs.length > 0 && b.dialogs.join() === l.dialogs.join();
    if (last?.do === "key" && last.key === "Escape" && still) add(`escape: ${l.path} ${l.dialogs[l.dialogs.length - 1]}`, `Escape doesn't close "${l.dialogs[l.dialogs.length - 1]}" on ${here}.`);
    if (last?.do === "back" && still && l.url !== b.url) add(`back: ${l.path} ${l.dialogs[l.dialogs.length - 1]}`, `Back goes to ${l.url}, and "${l.dialogs[l.dialogs.length - 1]}" stays open over it.`);
    if (last?.do === "press" && !last.twice && b.thing && b.changes >= 0 && l.url === b.url && !this.came && !/^(input|label|select|textarea)$/.test(b.thing.tag) && (await this.in((m) => m.changes(), null, 1500)) === b.changes) this.note(`nothing came of it: ${here} | ${b.thing.tag} ${b.thing.id} "${b.thing.name}"${this.line.how === "up" ? "" : `, line ${this.line.how}`}${Date.now() - l.born < 2500 ? ", just after the page began" : ""}`);
    // Words that lie under something, or run off the screen. Not where the page itself is still moving.
    if (settled && this.steps % 3 === 0 && whole && !l.menu && !["/", "/hi", "/gu", "/look", "/xr"].includes(l.path) && l.stage !== "task") {
      const c = (await soon(this.page.evaluate(covered), 3000)) ?? [];
      if (c.length) add(`covered: ${l.path} ${l.stage} ${l.dialogs.map((x) => x.replace(/\W?r\d+\W?/, "")).join()}`, `On ${here}, in a window ${this.page.viewportSize()?.width} by ${this.page.viewportSize()?.height}: ${c.slice(0, 4).join("; ")}`);
    }
    return out;
  }

  /** What it knows about its rounds, against what the page and the server say. */
  private async count(): Promise<void> {
    const h = await this.in((m) => m.holds()), l = this.look;
    this.has = h;
    if (!h || !l || /^\/hackathon/.test(l.path)) return;
    const mine = this.inTab.get(this.page) ?? new Set<string>(), last = this.trail[this.trail.length - 1], pressed = last?.do === "press" ? `${last.thing.id} ${last.thing.name}` : "";
    const key = h.key, before = this.said.size;
    // A round that ended: as many as were seen lit, or more.
    const newest = h.played[0];
    if (newest && !mine.has(newest.id) && !this.rounds.has(newest.id)) {
      this.rounds.add(newest.id);
      if (this.was.stage === "task" && newest.found < this.was.lit) this.wrong("count: fewer than were lit", `${this.was.lit} were lit on the table when it was last looked at, and the round says ${newest.found} were found.`);
    }
    this.was = { ...this.was, stage: l.stage, lit: l.stage === "task" ? l.lit : 0 };
    // Rounds of this tab that aren't in it any more, and weren't saved, put aside or signed out of.
    const now = new Set(h.played.map((s) => s.id));
    for (const id of mine) if (!now.has(id) && !this.left.has(id)) {
      this.left.add(id);
      const out = /save-not|sign out|forget|delete|start with someone/i.test(this.trail.slice(-3).map((s) => (s.do === "press" ? `${s.thing.id} ${s.thing.name}` : "")).join(" ")) || !key !== !this.key || this.closed.size > 0;
      if (!h.saved.includes(id) && !this.said.has(id) && !out) this.wrong("lost: a round has gone from its tab", `Round ${id} was played in this tab, nobody saved it or put it aside, and it isn't there any more (after ${pressed || last?.do}).`);
    }
    for (const id of now) mine.add(id);
    this.inTab.set(this.page, mine);
    if (key && key !== "this-device-only") this.key = key;
    if (!key && this.waited.size && !h.unsent.length) for (const id of this.waited) { this.left.add(id); this.said.delete(id); this.forgiven.add(id); }
    this.waited = new Set(h.unsent.map((u) => u.id));
    for (const id of h.saved) if (!this.said.has(id) && !this.forgiven.has(id)) this.said.set(id, { key: key ?? (h.own !== null ? "this-device-only" : null), at: Date.now() });
    const letters = l.dialogs.includes("along-card") ? await soon(this.page.locator("#along-letters").innerText({ timeout: 500 }), 900) : null;
    if (letters) this.letters = letters.replace(/\s/g, "");
    if (this.weak || (this.said.size === before && Date.now() - this.toldAt < 8000)) return;
    this.toldAt = Date.now();
    const waiting = new Set(h.unsent.map((u) => u.id));
    // What was said to be saved is on the page.
    for (const k of new Set([...this.said.values()].map((s) => s.key))) {
      const ids = [...this.said].filter(([id, s]) => s.key === k && !waiting.has(id) && !this.gone.has(id) && Date.now() - s.at > 2500).map(([id]) => id);
      if (!ids.length || (k && this.closed.has(k))) continue;
      if (k === "this-device-only") { if (h.own !== null) for (const id of ids) if (!h.ownRounds.includes(id) && !this.trail.some((s) => s.do === "press" && /delete|sign out|forget/i.test(s.thing.name))) this.wrong("lost: saved on this device, and not there", `Round ${id} was said to be saved on this device's own page, and it isn't there.`); continue; }
      const there = k ? await this.server(k) : null;
      if (there) for (const id of ids) if (!there.includes(id)) this.wrong("lost: saved, and not on the page", `Round ${id} was said to be saved on the page of ${h.kept || "this device"}, and the server doesn't have it there.`);
    }
    // What the family's page shows is what the server has, unless something changed after the page asked.
    if (l.path === "/family" && !/#example/.test(l.url) && h.tab === "rounds" && h.cards !== null && key && key !== "this-device-only") {
      const [shown, more] = (await soon(this.page.evaluate(() => [[...document.querySelectorAll<HTMLElement>("#garden .session-card")].map((c) => c.dataset.round ?? ""), !!document.querySelector("#garden button")] as [string[], boolean]), 3000)) ?? [[], true], there = await this.server(key, true);
      if (there && !more) {
        const twice = shown.filter((x, i) => shown.indexOf(x) !== i);
        if (twice.length) this.wrong("garden: a round twice", `Round ${twice[0]} is in the garden twice.`);
        const extra = shown.filter((x) => !there.includes(x)), short = there.filter((x) => !shown.includes(x));
        const seen = this.asked.get(this.page);
        if ((extra.length || short.length) && seen && seen.ids.join() === there.join() && Date.now() - seen.at > 65_000) this.wrong("garden: not what the server has", `The garden shows ${shown.length} rounds and the server has ${there.length}, for more than a minute.`);
        if (!extra.length && !short.length) this.asked.set(this.page, { at: Date.now(), ids: there }); else if (!seen || seen.ids.join() !== there.join()) this.asked.set(this.page, { at: Date.now(), ids: there });
      }
    }
  }
  /** The rounds the server has on the page this key opens. `practice`: not the checks. Null when it doesn't open one. */
  async server(key: string, practice = false): Promise<string[] | null> {
    const r = await soon(this.ask.get(`${API}/me`, bearer(key)), 6000);
    if (!r || r.status() !== 200) return null;
    return ((await r.json()) as { sessions: { id: string; check: string | null }[] }).sessions.filter((s) => !practice || !s.check).map((s) => s.id);
  }
}

/** One step in words, for a person who wants to do it by hand. */
export function inWords(s: Step): string {
  const the = (t: Handle) => `${t.name ? `"${t.name}"` : t.tag}${t.id ? ` (#${t.id})` : ""}${t.nth ? `, the ${t.nth + 1}. of them` : ""}`, pct = (p: [number, number]) => `${Math.round(p[0] * 100)}% across, ${Math.round(p[1] * 100)}% down`;
  switch (s.do) {
    case "open": return `open ${{ "@invite": "the family's invite link", "@other": "another family's invite link", "@doctor": "the therapist's link", "@along": "/along with the letters shared last", "@round": "a link to one round" }[s.where] ?? s.where}`;
    case "press": return `press ${the(s.thing)}${s.twice ? " twice, quickly" : ""}${s.how === "keys" ? " with the keyboard" : ""}`;
    case "type": return `type "${s.text.length > 50 ? `${s.text.slice(0, 20)}… (${s.text.length} letters)` : s.text}" into ${the(s.thing)}`;
    case "choose": return `choose number ${s.n} in ${the(s.thing)}`;
    case "file": return `open a file: ${s.which}`;
    case "key": return `key ${s.key}${s.times > 1 ? `, ${s.times} times` : ""}`;
    case "tap": return `tap the table, ${pct(s.at)}`;
    case "drag": return `${s.flick ? "flick" : "drag"} from ${pct(s.from)} to ${pct(s.to)}`;
    case "two": return `press with two fingers, ${pct(s.a)} and ${pct(s.b)}`;
    case "find": return `with the keyboard, press ${s.n} things on the table`;
    case "size": return `make the window ${s.w} by ${s.h}`;
    case "line": return { up: "the line is good again", down: "the line is cut", slow: "the line gets slow", swallows: "questions arrive, answers don't" }[s.how];
    case "hide": return `put the page away for ${s.ms / 1000} s and come back`;
    case "wait": return `wait ${s.ms / 1000} s`;
    case "scroll": return `scroll ${s.by > 0 ? "down" : "up"} ${Math.abs(s.by)}`;
    case "clock": return `it's ${s.why}`;
    case "tab": return { new: "open the same page in another tab", next: "go to the other tab", close: "close this tab" }[s.what];
    default: return s.do;
  }
}

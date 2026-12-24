// Devices with somebody at each, against the real Worker and database. A device presses what a person presses, and its line to the
// server can fail in all the ways a line fails. `eye` reads the database itself, so nothing has to be believed.
import { mkdirSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, type APIRequestContext, type Browser, type BrowserContext, type Page } from "@playwright/test";
import demo from "../web/public/demo/sessions.json" with { type: "json" };

const OUT = process.env.OUT ?? ".tmp/doors-out";
mkdirSync(OUT, { recursive: true });
const DIR = ".tmp/doors-state/v3/d1/miniflare-D1DatabaseObject";

/** What's really in the database. */
export function eye<T = Record<string, unknown>>(sql: string, ...args: (string | number)[]): T[] {
  for (const f of readdirSync(DIR).filter((n) => n.endsWith(".sqlite") && n !== "metadata.sqlite")) {
    const db = new DatabaseSync(`${DIR}/${f}`, { readOnly: true });
    try { return db.prepare(sql).all(...args) as T[]; } catch (e) { if (!/no such table/.test(String(e))) throw e; } finally { db.close(); }
  }
  throw new Error("no database");
}
/** The pages called this, and how many rounds each has. */
export const pagesOf = (name: string) => eye<{ id: string; n: number }>("SELECT p.id, (SELECT COUNT(*) FROM sessions s WHERE s.patient_id = p.id) AS n FROM patients p WHERE p.name = ? ORDER BY p.created_at", name);

/** What happens to what a device asks: `down`: it never leaves. `lost`: it arrives, and the answer gets lost. `mute`: it arrives, and
 *  nothing ever comes back. `void`: it never arrives, and nobody says so. `late`: the answer takes `lateMs`. `twice`: it arrives twice. */
export type Fault = "ok" | "down" | "lost" | "mute" | "void" | "late" | "twice" | "busy";
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

export interface Kit { phone?: boolean; storage?: "blocked" | "full"; settings?: Record<string, unknown>; clock?: number }
export class Device {
  who: string; ctx: BrowserContext; page!: Page; problems: string[] = []; calls: string[] = [];
  fault: Fault = "ok"; at = /./; lateMs = 40_000; /** How many more times the fault strikes. */ times = Infinity;
  constructor(who: string, ctx: BrowserContext) { this.who = who; this.ctx = ctx; }

  static async make(browser: Browser, who: string, kit: Kit = {}): Promise<Device> {
    const ctx = await browser.newContext({ viewport: kit.phone ? { width: 412, height: 880 } : { width: 1280, height: 900 }, hasTouch: !!kit.phone, serviceWorkers: "block", reducedMotion: "reduce", acceptDownloads: true });
    const d = new Device(who, ctx);
    await ctx.addInitScript((s) => { try { if (!localStorage.getItem("purna.settings")) localStorage.setItem("purna.settings", s); } catch { /* blocked */ } }, JSON.stringify({ practice: false, view: "drawing", aloud: false, ...kit.settings }));
    if (kit.storage === "blocked") await ctx.addInitScript(() => {
      const blocked = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "localStorage", { get: blocked });
      Object.defineProperty(window, "sessionStorage", { get: blocked });
    });
    if (kit.storage === "full") await ctx.addInitScript(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k: string, v: string) { if (this === localStorage && k !== "purna.settings") throw new DOMException("full", "QuotaExceededError"); set.call(this, k, v); };
    });
    if (kit.clock !== undefined) await ctx.addInitScript((off) => {
      const Real = Date, now = Real.now.bind(Real);
      const Wrong = new Proxy(Real, { construct: (t, a) => (a.length ? Reflect.construct(t, a) : new Real(now() + off)), apply: () => new Real(now() + off).toString() });
      Real.now = () => now() + off;
      (window as unknown as { Date: DateConstructor }).Date = Wrong;
    }, kit.clock);
    await ctx.route((u) => u.pathname.startsWith("/api/v1/") && !u.pathname.startsWith("/api/v1/along"), async (route) => {
      const r = route.request(), what = `${r.method()} ${new URL(r.url()).pathname.replace("/api/v1", "")}`;
      const f = d.fault !== "ok" && d.at.test(what) && d.times-- > 0 ? d.fault : "ok";
      d.calls.push(f === "ok" ? what : `${what} (${f})`);
      try {
        if (f === "ok") return await route.continue();
        if (f === "down") return await route.abort("internetdisconnected");
        if (f === "busy") return await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "busy", message: "Busy." } }) });
        if (f === "void") return;
        const a = await route.fetch();
        if (f === "lost") return await route.abort("connectionreset");
        if (f === "mute") return;
        if (f === "late") await sleep(d.lateMs);
        if (f === "twice") return await route.fulfill({ response: await route.fetch() });
        await route.fulfill({ response: a });
      } catch { /* the page has gone meanwhile */ }
    });
    d.page = await d.tab();
    return d;
  }
  /** Another tab of the same browser. */
  async tab(): Promise<Page> {
    const page = await this.ctx.newPage();
    page.on("pageerror", (e) => this.problems.push(`uncaught: ${e}`));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) this.problems.push(`console: ${m.text()}`); });
    return page;
  }
  line(f: Fault, at = /./, times = Infinity): void { this.fault = f; this.at = at; this.times = times; }
  async snap(name: string, page = this.page): Promise<void> { await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 55 }).catch(() => {}); }

  // ---- what this browser keeps
  store = (key: string, page = this.page) => page.evaluate((k) => { try { return localStorage.getItem(k); } catch { return null; } }, key);
  key = (page = this.page) => this.store("purna.familyKey", page);
  async unsent(page = this.page): Promise<{ session: { sessionId: string }; auth?: string; name: string }[]> { return JSON.parse((await this.store("purna.unsent", page)) ?? "[]"); }

  // ---- a round
  async sit(page = this.page): Promise<void> { if (!/\/play/.test(page.url())) await page.goto("/play"); await page.locator("#play-start").click(); await expect(page.locator("[data-stage=task]")).toBeVisible(); }
  async light(n = 2, page = this.page): Promise<void> {
    const table = page.locator("#play-table");
    await table.focus();
    for (let i = 0; i < 40 && Number(await table.getAttribute("data-lit")) < n; i++) { await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter"); if (i % 8 === 7) await page.keyboard.press("ArrowLeft"); }
  }
  async stop(page = this.page): Promise<void> { await page.locator("#play-pause").click(); await page.locator("#play-finish").click(); await expect(page.locator("#feel-h")).toBeVisible(); }
  /** One round from the first screen, or from "Another round", to its flower. */
  async play(o: { felt?: "fine" | "tired" | "dizzy" | "enough"; lit?: number; page?: Page } = {}): Promise<void> {
    const { felt = "fine", lit = 2, page = this.page } = o;
    await this.sit(page);
    await this.light(lit, page);
    await this.stop(page);
    await page.locator(felt === "enough" ? "#feel-enough" : `#comfort-${felt}`).click();
    if (felt === "dizzy") await page.locator("#play-see").click();
  }
  /** Presses Save. What stands there then. */
  async save(name?: string, o: { only?: boolean; page?: Page; wait?: number } = {}): Promise<string> {
    const { page = this.page } = o;
    if (await page.locator("#save-open").isVisible()) await page.locator("#save-open").click();
    if (o.only) await page.locator("#save-only").check();
    if (name !== undefined && await page.locator("#save-name").isVisible()) await page.locator("#save-name").fill(name);
    await page.locator("#save-go").click();
    const says = page.locator("#save-done, #save-kept, #save [role=alert], #save-shut").first();
    await expect(says).toBeVisible({ timeout: o.wait ?? 15_000 });
    return (await says.innerText()).trim();
  }
  /** Opens the family's page here: its title, and the rounds it lists. */
  async home(page = this.page): Promise<{ h: string; ids: string[] }> {
    await page.goto("about:blank");
    await page.goto("/family#rounds");
    return this.reads(page);
  }
  async reads(page = this.page): Promise<{ h: string; ids: string[] }> {
    await expect(page.locator("h1").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Opening…")).toHaveCount(0, { timeout: 60_000 });
    await page.waitForTimeout(150);
    return { h: (await page.locator("h1").first().innerText()).trim(), ids: await page.locator("#garden a[href*='rounds/']").evaluateAll((a) => [...new Set(a.map((x) => (x as HTMLAnchorElement).href.split("rounds/")[1]))]) };
  }
  body = (page = this.page) => page.locator("body").innerText();
}

export const bearer = (key: string) => ({ authorization: `Bearer ${key}` });
export async function me(request: APIRequestContext, key: string): Promise<{ status: number; name?: string; ids: string[]; comforts: Record<string, string | null>; notes: string[]; plan: unknown; standing: unknown }> {
  const r = await request.get("/api/v1/me", { headers: bearer(key) }), b = r.ok() ? await r.json() : null;
  return { status: r.status(), name: b?.patient.name, ids: b?.sessions.map((s: { id: string }) => s.id) ?? [], comforts: Object.fromEntries(b?.sessions.map((s: { id: string; comfort: string | null }) => [s.id, s.comfort]) ?? []), notes: b?.notes.map((n: { text: string }) => n.text) ?? [], plan: b?.plan ?? null, standing: b?.standing ?? null };
}
export const hex = (n = 32) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
/** A round from a pair of glasses that nobody knows yet: its code. */
export async function glasses(request: APIRequestContext, dev = hex(), i = 0): Promise<{ dev: string; code: string }> {
  const s = demo[i], r = await request.post("/api/v1/sessions", { data: { deviceId: dev, session: { ...s, sessionId: `${s.sessionId}_${hex(8)}`, startedAt: new Date(Date.now() - 60_000).toISOString() } } });
  expect(r.status()).toBe(201);
  return { dev, code: (await r.json()).pairCode };
}
/** A page with some rounds, made without a browser: its key. */
export async function family(request: APIRequestContext, name: string, rounds = 1): Promise<string> {
  const { code } = await glasses(request), r = await request.post("/api/v1/pair", { data: { code, name } });
  expect(r.status()).toBe(200);
  const key = (await r.json()).familyKey as string;
  for (let i = 1; i < rounds; i++) await addRound(request, key, i);
  return key;
}
export async function addRound(request: APIRequestContext, key: string, i = 0, at = Date.now() - 60_000): Promise<string> {
  const s = demo[i % demo.length], sessionId = `${s.sessionId}_${hex(8)}`;
  expect((await request.post("/api/v1/me/import", { headers: bearer(key), data: { session: { ...s, sessionId, startedAt: new Date(at).toISOString() } } })).status()).toBe(201);
  return sessionId;
}
export async function link(request: APIRequestContext, key: string, days = 7): Promise<{ id: string; token: string }> { return (await request.post("/api/v1/me/shares", { headers: bearer(key), data: { days } })).json(); }
let n = 0;
/** A name nobody else has, so that whoever reads it where it shouldn't be has been let in. */
export const called = (what: string) => `${what} ${(Date.now() % 1e6).toString(36)}${(n++).toString(36)}${hex(2)}`;

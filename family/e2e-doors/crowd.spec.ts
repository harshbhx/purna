// A crowd at a few pages: devices with two tabs each and lines that fail, pressing whatever makes sense on the screen they're at, in
// an order that comes from a seed. What a screen says about a round is a promise. Each is held against the database, by the moment
// the round began: it's on the page that was named, or it waits on that device, and it's never in two places.
//   SEED=12 RUNS=4 STEPS=120 npx playwright test -c playwright.doors.config.ts crowd
import { createHash } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { called, Device, eye, hex, type Fault } from "./people";

const SEED = Number(process.env.SEED ?? 1), RUNS = Number(process.env.RUNS ?? 4), STEPS = Number(process.env.STEPS ?? 120);
const UNTIL = process.env.MINUTES ? Date.now() + Number(process.env.MINUTES) * 60_000 : Infinity;

function dice(seed: number) {
  let a = seed * 2654435761 >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, pick: <T>(l: readonly T[]) => l[Math.floor(next() * l.length)], one: <T>(l: [number, T][]) => { let x = next() * l.reduce((s, [w]) => s + w, 0); for (const [w, v] of l) if ((x -= w) <= 0) return v; return l[l.length - 1][1]; }, chance: (p: number) => next() < p };
}
const print = (key: string) => createHash("sha256").update(key).digest("base64url");

/** What a screen has said about a round. */
interface Promised { at: string; who: string; name: string; since: number }
interface Row { id: string; started_at: string; name: string | null; pid: string | null; comfort: string | null }

class Crowd {
  b: Browser; d: ReturnType<typeof dice>; tag: string; steps: string[] = []; devices: Device[] = []; tabs = new Map<Device, Page[]>(); names: string[] = [];
  /** Every key any of them has ever had, by its fingerprint. */
  keys = new Map<string, string>(); links: string[] = []; invites: string[] = [];
  promised = new Map<string, Promised>(); /** Rounds somebody took away on purpose: nothing holds for them any more. */ void_ = new Set<string>();
  comfort = new Map<string, string>(); wrong: string[] = []; rounds = 0;
  constructor(b: Browser, d: ReturnType<typeof dice>, tag: string) { this.b = b; this.d = d; this.tag = tag; }

  say(s: string) { this.steps.push(s); }
  bad(s: string) { if (!this.wrong.includes(s)) { this.wrong.push(s); this.steps.push(`   !! ${s}`); } }
  async join(who: string, phone: boolean) { const d = await Device.make(this.b, who, { phone }); d.lateMs = 2500; this.devices.push(d); this.tabs.set(d, [d.page]); }

  rows(ats: string[]): Row[] {
    return ats.length ? eye<Row>(`SELECT s.id, s.started_at, p.name, p.id AS pid, json_extract(s.json, '$.comfort') AS comfort FROM sessions s LEFT JOIN patients p ON p.id = s.patient_id WHERE p.name LIKE ? AND s.started_at IN (${ats.map(() => "?").join(",")})`, `%${this.tag}%`, ...ats) : [];
  }

  /** Notes what this tab keeps and says, and whether that's so. */
  async listen(d: Device, page: Page) {
    const got = await page.evaluate(() => {
      const read = (s: Storage, k: string) => { try { return JSON.parse(s.getItem(k) ?? "[]"); } catch { return []; } };
      const vis = (sel: string) => { const e = document.querySelector<HTMLElement>(sel); return e && e.getClientRects().length ? e.innerText.trim() : null; };
      return { path: location.pathname, key: localStorage.getItem("purna.familyKey"), invite: sessionStorage.getItem("purna.invite"), clinic: read(localStorage, "purna.clinic"), played: read(sessionStorage, "purna.played").map((s: { sessionId: string; startedAt: string; comfort?: string }) => ({ id: s.sessionId, at: s.startedAt, comfort: s.comfort })), saved: read(sessionStorage, "purna.saved"), unsent: read(localStorage, "purna.unsent"), done: vis("#save-done"), kept: vis("#save-kept"), text: document.body.innerText, stage: document.querySelector("[data-stage]")?.getAttribute("data-stage") ?? "" };
    }).catch(() => null);
    if (!got) return null;
    if (got.key && got.key.length > 20) this.keys.set(print(got.key), `${d.who}`);
    if (got.invite) this.keys.set(print(got.invite), d.who);
    for (const p of got.clinic) if (p.theirs) this.keys.set(print(p.theirs), d.who);
    for (const u of got.unsent) if (u.auth) this.keys.set(print(u.auth), d.who);
    for (const r of got.played) { this.comfort.set(r.at, r.comfort ?? ""); if (!got.saved.includes(r.id) && this.promised.get(r.at)?.who === d.who) this.promised.delete(r.at); }      // taken back: it waits for the right answer, or for another Save
    // What the page after a round says about the one on it.
    const says = got.done ?? got.kept;
    for (const r of got.played) if (got.saved.includes(r.id) && !this.promised.has(r.at)) this.promised.set(r.at, { at: r.at, who: d.who, name: (/^(?:It’s on|Kept on this device for now\. It goes to) (.+?)’s page/.exec(says ?? "")?.[1] ?? "").replace("the family", ""), since: this.steps.length });
    for (const m of got.text.match(/undefined|NaN|\[object|\bnull\b/g) ?? []) this.bad(`${d.who} ${got.path}: "${m}" on the screen`);
    // Nobody reads a name they weren't given.
    const may = new Set<string>();
    const mine = got.key ? eye<{ name: string }>("SELECT name FROM patients WHERE key_hash = ?", print(got.key))[0]?.name : null;
    if (mine) may.add(mine);
    for (const p of got.clinic) may.add(p.name);
    for (const u of got.unsent) may.add(u.name);
    const inv = got.invite ? eye<{ name: string }>("SELECT name FROM patients WHERE key_hash = ?", print(got.invite))[0]?.name : null;
    if (inv) may.add(inv);
    for (const n of this.names) if (!may.has(n) && got.text.includes(n)) { this.seen ??= []; this.seen.push(`${d.who} ${got.path} (${got.stage}) reads ${n}, step ${this.steps.length}`); }
    return got;
  }
  seen?: string[];

  /** Every promise, held against the database and against what waits on the device. */
  async check(last = false) {
    const list = [...this.promised.values()].filter((p) => !this.void_.has(p.at)), rows = this.rows(list.map((p) => p.at));
    const waits = new Map<string, Set<string>>();
    for (const d of this.devices) for (const u of (await d.unsent(this.tabs.get(d)![0]).catch(() => [])) as unknown as { session: { startedAt: string } }[]) waits.set(u.session.startedAt, (waits.get(u.session.startedAt) ?? new Set()).add(d.who));
    for (const p of list) {
      const there = rows.filter((r) => r.started_at === p.at && r.pid), here = waits.get(p.at);
      if (!there.length && !(here?.has(p.who) && !last)) this.bad(`LOST: the round of ${p.at.slice(11, 23)} (${p.who}, promised in step ${p.since} for "${p.name}") is ${here ? "still waiting at the end" : "nowhere"}`);
      if (there.length > 1) this.bad(`TWICE: the round of ${p.at.slice(11, 23)} is on ${there.map((r) => r.name).join(" and ")}`);
      if (there.length && p.name && !there.some((r) => r.name === p.name)) this.bad(`WRONG PAGE: ${p.at.slice(11, 23)} was promised to ${p.name}, and is on ${there[0].name}`);
      const felt = this.comfort.get(p.at);
      if (last && there.length === 1 && felt && there[0].comfort !== felt) this.bad(`FELT: ${p.at.slice(11, 23)} felt ${felt}, and the page says ${there[0].comfort}`);
    }
    for (const o of eye<{ id: string; name: string; key_hash: string; n: number }>("SELECT id, name, key_hash, (SELECT COUNT(*) FROM sessions s WHERE s.patient_id = patients.id) AS n FROM patients WHERE name LIKE ?", `%${this.tag}%`)) if (!this.keys.has(o.key_hash) && last) this.bad(`ORPHAN: a page called ${o.name} with ${o.n} rounds, and nobody ever had its key`);
  }

  // ---- the presses

  async step() {
    const { d } = this, dev = d.pick(this.devices), tabs = this.tabs.get(dev)!, page = d.pick(tabs), n = tabs.indexOf(page), who = `${dev.who}${tabs.length > 1 ? `/${n + 1}` : ""}`;
    if (d.chance(0.14)) { await this.happens(dev, page, who); return; }
    const url = new URL(page.url() === "about:blank" ? "http://x/" : page.url()), stage = await page.locator("[data-stage]").first().getAttribute("data-stage", { timeout: 400 }).catch(() => null);
    const vis = async (s: string) => page.locator(s).first().isVisible().catch(() => false);
    const press = async (s: string, what: string) => { await page.locator(s).first().click({ timeout: 4000 }).then(() => this.say(`${who}: ${what}`), (e) => this.say(`${who}: couldn't press ${what} (${String(e).split("\n")[0].slice(0, 90)})`)); };
    const go = async (to: string) => { this.say(`${who}: opens ${to.replace(/([kt]=.{6}).*/, "$1…")}`); if (dev.fault === "down" && !to.startsWith("#")) { /* the site itself can still be fetched here: only the questions fail */ } await page.goto("about:blank").catch(() => {}); await page.goto(to, { timeout: 20_000 }).catch((e) => this.say(`${who}: ${String(e).split("\n")[0]}`)); };
    if (url.pathname === "/play" && stage) {
      if (stage === "intro") {
        const o: [number, () => Promise<void>][] = [[10, () => press("#play-start", "Start")], [1.5, () => go("/family")]];
        if (await vis("#play-last")) o.push([5, () => press("#play-last", "See it, a round that isn't saved")]);
        return void await d.one(o)();
      }
      if (stage === "task" || stage === "practice") {
        if (await vis("#play-skip")) return press("#play-skip", "Skip the rule");
        if (await vis("#play-resume")) return d.chance(0.6) ? press("#play-resume", "Go on") : press("#play-finish", "Finish");
        if (d.chance(0.06)) return go("/family");
        const lit = 1 + Math.floor(d.next() * 3);
        await dev.light(lit, page).catch(() => {});
        await dev.stop(page).then(() => { this.rounds++; this.say(`${who}: finds ${lit}, pauses, finishes`); }, () => this.say(`${who}: couldn't finish`));
        return;
      }
      if (stage === "feel") {
        if (await vis("#dizzy-advice")) return d.chance(0.5) ? press("#play-see", "See what they found") : press("#feel-slip", "That was a slip");
        const o: [number, () => Promise<void>][] = [[8, () => press("#comfort-fine", "Fine")], [3, () => press("#comfort-tired", "Tired")], [3, () => press("#comfort-dizzy", "Dizzy")]];
        if (await vis("#feel-enough")) o.push([3, () => press("#feel-enough", "Enough for today")]);
        return void await d.one(o)();
      }
      if (stage === "result") {
        const o: [number, () => Promise<void>][] = [[1, () => go("/family")]];
        if (await vis("#save-open")) o.push([12, () => press("#save-open", "Keep this flower")]);
        if (await vis("#save-go")) o.push([18, async () => {
          if (await vis("#save-name") && !(await page.locator("#save-name").inputValue())) { const name = called(d.pick(["Ma", "Ba", "Dad", "Nani", "José"]) + this.tag); this.names.push(name); await page.locator("#save-name").fill(name); }
          await press("#save-go", `Save (${(await page.locator("#save-go").innerText().catch(() => "")).trim()})`);
          if (d.chance(0.75)) await expect(page.locator("#save-go:disabled")).toHaveCount(0, { timeout: 6000 }).catch(() => {});
        }]);
        for (const [w, s, what] of [[1.5, "#save-not", "Somebody else was trying"], [2, "#save-new", "Save it on a new page"], [6, "#play-again", "Another round"], [2, "#play-stop", "Enough"], [2, "#save a[href='/family']", "Open the page"]] as [number, string, string][]) if (await vis(s)) {
          o.push([w, async () => { const gone = s === "#save-not" ? await page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]")[0]?.startedAt).catch(() => null) : null; await press(s, what); if (gone) this.void_.add(gone); }]);
        }
        return void await d.one(o)();
      }
      if (stage === "check") return press("#check-left", "Left");
    }
    if (url.pathname === "/family") {
      if (await vis("#losing")) return d.chance(0.5) ? this.away(dev, page, "#losing button:has-text('Sign out')", `${who}: Sign out, though rounds are lost`) : press("#losing button:has-text('Cancel')", "Cancel");
      if (await vis("#which")) { const all = page.locator("#which button"), i = Math.floor(d.next() * await all.count()), words = await all.nth(i).innerText().catch(() => ""); if (/Forget/.test(words)) return this.away(dev, page, `#which button >> nth=${i}`, `${who}: ${words}`); return press(`#which button >> nth=${i}`, words); }
      if (await vis("#away")) return d.chance(0.8) ? press("#away button >> nth=0", "Try again") : go("/play");
      if (await vis("#pair")) return go("/play");
      if (!(await vis("#tab-h"))) { await page.waitForTimeout(500); this.say(`${who}: waits, ${(await page.locator("h1, [role=status]").first().innerText().catch(() => "")).slice(0, 40)}`); return; }
      return void await d.one<() => Promise<void>>([
        [5, () => go("/play")],
        [3, async () => { await go("/family#family"); if (!(await vis("#invite button"))) return; await page.locator("#invite button").first().click(); const url = await page.locator("#invite-link .linkbox").innerText({ timeout: 5000 }).catch(() => ""); if (url) { this.invites.push(url.replace(/^https?:\/\/[^/]+/, "")); this.say(`${who}: shows the invite`); } await page.keyboard.press("Escape"); }],
        [1, async () => { await go("/family#family"); if (await vis("button:has-text('Sign out on this device')")) { await press("button:has-text('Sign out on this device')", "Sign out"); await page.waitForTimeout(150); if (!(await vis("#losing"))) await this.gone(dev, page); } }],
        [0.7, async () => { await go("/family#family"); if (!(await vis("button:has-text('Delete everything')"))) return; await page.locator("button:has-text('Delete everything')").first().click(); const name = /Type “(.+)” to confirm/.exec(await page.locator("#delete-panel").innerText({ timeout: 4000 }).catch(() => ""))?.[1] ?? ""; await page.locator("#delete-confirm").fill(name); const key = await dev.key(page), pid = key ? eye<{ id: string }>("SELECT id FROM patients WHERE key_hash = ?", print(key))[0]?.id : null; if (pid) for (const r of eye<{ started_at: string }>("SELECT started_at FROM sessions WHERE patient_id = ?", pid)) this.void_.add(r.started_at); for (const p of this.promised.values()) if (p.name === name) this.void_.add(p.at); await press("#delete-panel button[type=submit]", `Delete everything of ${name}`); await page.waitForTimeout(400); if (await vis("#flash")) await this.gone(dev, page); }],
        [2, async () => { await go("/family#rounds"); const all = page.locator("#garden a[data-round]"), c = await all.count(); if (!c) return; await all.nth(Math.floor(d.next() * c)).click({ timeout: 4000 }).catch(() => {}); const id = page.url().split("rounds/")[1]; if (!id) return; const at = eye<{ started_at: string }>("SELECT started_at FROM sessions WHERE id = ?", id)[0]?.started_at; if (d.chance(0.5)) { await page.locator("#drop-ask").click({ timeout: 4000 }).catch(() => {}); if (at) this.void_.add(at); await press("#drop-go", "Take this round off the page"); } else { this.say(`${who}: looks at a round`); } }],
        [2, async () => { await go("/family#therapist"); if (await vis("button:has-text('Make a link')")) { await press("button:has-text('Make a link')", "Make a link"); const url = await page.locator("#share-new .linkbox").innerText({ timeout: 5000 }).catch(() => ""); if (url) this.links.push(url.replace(/^https?:\/\/[^/]+/, "")); } else if (await vis("#share-list button:has-text('Stop')")) await press("#share-list button:has-text('Stop')", "Stop a link"); }],
        [2, () => press("#noticed button[aria-pressed]", "Something noticed")],
      ])();
    }
    if (url.pathname === "/doctor") {
      return void await d.one<() => Promise<void>>([
        [4, async () => { if (!(await vis("#note"))) return; await page.locator("#note").fill(`Note ${hex(5)}${this.tag}`); await press("#note-form button[type=submit]", "Save note"); }],
        [2, async () => { if (await vis("#plan-open")) await press("#plan-open", "Choose it yourself"); if (await vis("#plan-form button[type=submit]")) await press("#plan-form button[type=submit]", "Set the round"); }],
        [1.5, () => go("/doctor")], [2, () => go("/play")],
      ])();
    }
    return d.chance(0.6) ? go("/play") : go("/family");
  }

  /** Whatever this device held for the page it signed out of is gone, and it said so. */
  async gone(dev: Device, page: Page) { for (const p of this.promised.values()) if (p.who === dev.who && !this.rows([p.at]).some((r) => r.pid)) this.void_.add(p.at); void page; }
  async away(dev: Device, page: Page, sel: string, words: string) { const before = await dev.unsent(page).catch(() => []); for (const u of before as unknown as { session: { startedAt: string } }[]) if (!this.rows([u.session.startedAt]).some((r) => r.pid)) this.void_.add(u.session.startedAt); await page.locator(sel).first().click({ timeout: 4000 }).catch(() => {}); this.say(words); await page.waitForTimeout(200); await this.gone(dev, page); }

  /** Things that happen to a device, and that nobody pressed. */
  async happens(dev: Device, page: Page, who: string) {
    const { d } = this, tabs = this.tabs.get(dev)!;
    await d.one<() => Promise<void>>([
      [4, async () => { const f = d.pick<Fault>(["down", "down", "busy"]); dev.line(f); this.say(`${dev.who}: the line is ${f}`); }],
      [7, async () => { dev.line("ok"); this.say(`${dev.who}: the line is back`); await Promise.all(tabs.map((p) => p.evaluate(() => { dispatchEvent(new Event("online")); }).catch(() => {}))); }],
      [5, async () => { const f = d.pick<Fault>(["lost", "late", "twice", "lost"]), at = d.pick([/./, /POST/, /\/pair/, /\/me\/import/, /\/sessions/]); dev.line(f, at, 1); this.say(`${dev.who}: one ${f} answer to come, of ${at}`); }],
      [2, async () => { if (tabs.length < 2) { tabs.push(await dev.tab()); this.say(`${dev.who}: opens a second tab`); } else { const [t] = tabs.splice(Math.floor(d.next() * 2), 1); await this.listen(dev, t); const lost = await t.evaluate(() => { const saved = JSON.parse(sessionStorage.getItem("purna.saved") ?? "[]"); return JSON.parse(sessionStorage.getItem("purna.played") ?? "[]").filter((s: { sessionId: string }) => !saved.includes(s.sessionId)).map((s: { startedAt: string }) => s.startedAt); }).catch(() => []); for (const at of lost) this.void_.add(at); await t.close({ runBeforeUnload: false }); dev.page = tabs[0]; this.say(`${dev.who}: closes a tab`); } }],
      [2, async () => { await page.reload({ timeout: 15_000 }).catch(() => {}); this.say(`${who}: loads the page again`); }],
      [3, async () => { if (!this.invites.length) return; const to = d.pick(this.invites); this.say(`${who}: opens an invite`); await page.goto("about:blank").catch(() => {}); await page.goto(to).catch(() => {}); await page.waitForTimeout(400); }],
      [3, async () => { if (!this.links.length) return; const to = d.pick(this.links); this.say(`${who}: opens a therapist's link`); await page.goto("about:blank").catch(() => {}); await page.goto(to).catch(() => {}); }],
      [1.5, async () => { await page.goBack({ timeout: 6000 }).catch(() => {}); this.say(`${who}: Back`); }],
    ])();
  }

  /** The line is good again everywhere, and each device opens its page: that's how it has to stand in the end. */
  async settle() {
    for (const dev of this.devices) {
      dev.line("ok");
      const page = await dev.tab();
      this.tabs.get(dev)!.push(page);
      await page.goto("/family").catch(() => {});
      await expect(page.getByText("Opening…")).toHaveCount(0, { timeout: 40_000 }).catch(() => {});
      await page.waitForTimeout(700);
      const got = await this.listen(dev, page), key = got?.key;
      if (key && !got.invite) {
        const row = eye<{ id: string; name: string }>("SELECT id, name FROM patients WHERE key_hash = ?", print(key))[0];
        if (row) {
          const h = (await page.locator("h1").first().innerText().catch(() => "")).trim();
          if (!h.includes(row.name)) this.bad(`${dev.who}: its page is ${row.name}'s, and the screen says "${h}"`);
          await page.evaluate(() => { location.hash = "#rounds"; }).catch(() => {});
          await page.waitForTimeout(300);
          const ids = await page.locator("#garden a[data-round]").evaluateAll((a) => a.map((x) => x.getAttribute("data-round")!)), real = eye<{ id: string }>("SELECT id FROM sessions WHERE patient_id = ?", row.id).map((r) => r.id);
          if (ids.length !== real.length || real.some((r) => !ids.includes(r))) this.bad(`${dev.who}: ${row.name}'s page lists ${ids.length} rounds, and there are ${real.length}`);
        } else if (!/didn’t open|isn’t valid|Open your family/.test(got.text)) this.bad(`${dev.who}: its page is gone, and the screen says "${got.text.slice(0, 120)}"`);
      }
    }
  }
}

for (let run = 0; run < RUNS; run++) {
  const seed = SEED + run;
  test(`crowd, seed ${seed}`, async ({ browser }) => {
    test.skip(Date.now() > UNTIL, "time is up");
    test.setTimeout(900_000);
    const d = dice(seed), c = new Crowd(browser, d, `z${hex(4)}`);
    await c.join("daughter", true); await c.join("tablet", false); await c.join("brother", d.chance(0.5)); if (d.chance(0.6)) await c.join("clinic", false);
    const t = Date.now();
    let broke = "";
    try {
      for (let i = 0; i < STEPS; i++) {
        await c.step();
        for (const dev of c.devices) for (const p of c.tabs.get(dev)!) await c.listen(dev, p);
        if (i % 6 === 5) await c.check();
        if (c.wrong.some((w) => /^(LOST|WRONG)/.test(w))) break;
      }
      await c.settle();
      await c.check(true);
    } catch (e) { broke = String(e).split("\n").slice(0, 4).join(" "); }
    for (const dev of c.devices) for (const p of new Set(dev.problems)) c.bad(`${dev.who}: ${p.slice(0, 260)}`);
    console.log(`   CROWD ${seed}: ${c.steps.length} steps, ${c.rounds} rounds, ${c.promised.size} promised, ${c.names.length} pages, ${Math.round((Date.now() - t) / 1000)} s${broke ? `, broke: ${broke}` : ""}`);
    if (c.wrong.length) console.log([`   ---- seed ${seed}`, ...c.wrong.map((w) => `   WRONG ${w}`), ...c.steps.slice(-70).map((s, i) => `   ${c.steps.length - Math.min(70, c.steps.length) + i + 1}. ${s}`)].join("\n"));
    if (c.seen) console.log(`   READS ${seed}: ${[...new Set(c.seen)].slice(0, 8).join(" || ")}`);
    if (c.wrong.length) for (const dev of c.devices) for (const [i, p] of dev.ctx.pages().entries()) await dev.snap(`crowd-${seed}-${dev.who}-${i}`, p);
    for (const dev of c.devices) await dev.ctx.close();
    expect(broke).toBe("");
    expect(c.wrong).toEqual([]);
  });
}

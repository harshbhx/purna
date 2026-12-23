// Somebody with a device on their head or in their hand, for the tests: they look for a button or a lamp where it's drawn, turn
// to it, and press the way that device is pressed. Nothing here calls Purna: it only moves the pretend headset (pretend.ts).
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, type Page } from "@playwright/test";
import type { Device, Input } from "./devices";
import { pretend, type Button, type Kept, type Shine, type Told } from "./pretend";

type V3 = [number, number, number];
const iwer = createRequire(import.meta.url).resolve("iwer/build/iwer.min.js");
/** Eyes and table of somebody sitting at an ordinary one (m). */
export const SEAT = 1.2, TABLE = 0.75;
/** A hand held up to point with, beside the chest; and one that rests on the table's edge. */
const RAISED: Record<"left" | "right", V3> = { left: [-0.17, SEAT - 0.2, -0.3], right: [0.17, SEAT - 0.2, -0.3] }, RESTING: Record<"left" | "right", V3> = { left: [-0.17, TABLE + 0.05, -0.28], right: [0.17, TABLE + 0.05, -0.28] };
/** Where pictures go, when somebody wants to look: HEADSETS_LOOK=<folder>. */
const LOOK = process.env.HEADSETS_LOOK;

export function told(d: Device, more: Partial<Told> = {}): Told {
  return {
    name: d.name, ua: d.ua, modes: [d.ownRoom && "immersive-ar", d.virtual && "immersive-vr"].filter((m): m is string => !!m), features: d.features,
    blend: { "immersive-vr": "opaque", "immersive-ar": d.ownRoom === "clear" ? "additive" : "alpha-blend" }, screenSpace: !!d.oneView, layers: false,
    view: d.view, seen: d.seen ?? d.view, pixels: d.pixels, eyes: d.oneView ? 1 : 2, turnsOnly: !!d.turnsOnly, hz: d.hz, rates: d.rates, input: d.input, oneHanded: !!d.oneHanded, findsAfter: d.findsAfter ?? 0.3, seat: SEAT, table: TABLE, refuse: "", ...more,
  };
}

export class Person {
  readonly page: Page;
  readonly d: Device;
  /** How they press just now: the device's own way, or its other one. */
  how: Input;
  /** Their hand is up to point, or resting on the table. */
  resting = false;
  private kept = 0;
  constructor(page: Page, d: Device) { this.page = page; this.d = d; this.how = d.input; }

  static async wear(page: Page, d: Device, more: Partial<Told> = {}): Promise<Person> {
    await page.addInitScript({ path: iwer });
    await page.addInitScript(pretend, told(d, more));
    return new Person(page, d);
  }

  // ---- time and words --------------------------------------------------------------------------------------------------
  run(seconds: number) { return this.page.evaluate((s) => window.__xr.run(s), seconds); }
  keep(): Promise<Kept> { return this.page.evaluate(() => window.__xr.keep()); }
  words() { return this.page.evaluate(() => { const at = (id: string) => document.getElementById(id)?.textContent?.trim() ?? ""; return { caption: at("xr-caption"), detail: at("xr-detail"), count: at("xr-count"), screen: document.getElementById("xr-live")?.dataset.screen ?? "", pills: [...document.querySelectorAll("#xr-pills button")].map((b) => b.id.slice(3)) }; }); }
  open() { return this.page.evaluate(() => window.__xr.open()); }
  /** The dearest frame so far: draws and triangles, for both eyes. */
  async cost() { const [draws, triangles] = ((await this.page.locator("#xr-live").getAttribute("data-drawn")) ?? "0 0").split(" ").map(Number); return { draws, triangles }; }

  /** Waits in the headset until it says something. */
  async says(what: string | RegExp, most = 12): Promise<string> {
    const is = (s: string) => (typeof what === "string" ? s === what : what.test(s));
    let last = "";
    for (let s = 0; s < most; s += 0.25) { last = (await this.words()).caption; if (is(last)) return last; await this.run(0.25); }
    throw new Error(`waited ${most} s in the headset for ${what}; it says ${JSON.stringify(last)}`);
  }
  /** Presses Start on the page and waits for the first picture in the headset. */
  async enter() {
    await this.page.locator("#xr-start").click();
    await expect(this.page.locator("#xr-live")).toBeVisible({ timeout: 20_000 });
    await expect(async () => { await this.run(0.05); expect((await this.page.locator("#xr-live").getAttribute("data-drawn")) ?? "").not.toBe(""); }).toPass({ timeout: 20_000 });
  }

  // ---- looking and pressing ----------------------------------------------------------------------------------------------
  face(to: V3, seconds = 0.4) { return this.page.evaluate(([p, s]) => window.__xr.face(p, s), [to, seconds] as const); }
  buttons(): Promise<Button[]> { return this.page.evaluate(() => window.__xr.buttons()); }
  panes(): Promise<Button[]> { return this.page.evaluate(() => window.__xr.panes()); }
  /** How light the next picture is round some places in the room. */
  shine(round: V3[]): Promise<Shine> { return this.page.evaluate((r) => window.__xr.shine(r), round); }
  /** How much of the view something takes when it's looked at: 1 is all of it, one way or the other. */
  async fills(b: Button): Promise<number> { await this.face(b.at, 0.2); const at = await this.page.evaluate((all) => all.map((p) => window.__xr.inView(p)), b.corners); return Math.max(...at.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)])); }
  /** Where the lines of light from their hands or controllers go, just now. */
  rays() { return this.page.evaluate(() => window.__xr.rays()); }
  things() { return this.page.evaluate(() => window.__xr.things()); }
  /** The middle of a button, once it's there to be seen. */
  async find(id: string, most = 6): Promise<V3> {
    for (let s = 0; s < most; s += 0.2) { const b = (await this.buttons()).find((x) => x.id === id); if (b) return b.at; await this.run(0.2); }
    throw new Error(`no ${id} button to see: the shelf says ${JSON.stringify(await this.words())}, and ${(await this.buttons()).length} buttons are drawn`);
  }
  /** A place on the table, in the room (cm: right of its middle, up, toward them). */
  async onTable(x: number, y: number, z: number): Promise<V3> { const p = await this.page.evaluate(([a, b, c]) => window.__xr.onTable(a, b, c), [x, y, z] as const); if (!p) throw new Error("there's no table yet"); return p; }
  use(how: Input) { this.how = how; return this.page.evaluate((h) => window.__xr.use(h), how === "hands" ? "hands" as const : "controllers" as const); }

  /** Looks at a place and presses there, with whatever this device is pressed with. */
  async press(at: V3, side: "left" | "right" = "right") {
    const { page } = this;
    await this.face(at);
    if (this.how === "hands" || this.how === "controllers") {
      await page.evaluate(([s, p, q]) => window.__xr.point(s, p, q), [side, at, (this.resting ? RESTING : RAISED)[side]] as const);
      await this.run(0.08);
      for (const down of [true, false]) { await page.evaluate(([s, v]) => window.__xr.hold(s, v), [side, down] as const); await this.run(0.1); }
    } else if (this.how === "taps") {
      const v = await page.evaluate((p) => window.__xr.inView(p), at), { width, height } = page.viewportSize()!;
      await this.tap(((1 + v.x) / 2) * width, ((1 - v.y) / 2) * height);
      return;
    } else {
      await page.evaluate(([k, s, p]) => window.__xr.begin(k, s, p), [this.how === "head" ? "head" : "eyes", this.how === "head" ? "none" : side, at] as const);
      await this.run(0.06);
      await page.evaluate(() => window.__xr.drift([0.012, -0.015, 0]));
      await this.run(0.06);
      await page.evaluate(() => window.__xr.finish());
    }
    await this.run(0.12);
  }
  /** Reaches out and closes the fingers round the thing itself. */
  async take(at: V3, side: "left" | "right" = "right") {
    await this.face(at);
    await this.page.evaluate(([s, p]) => window.__xr.grasp(s, p), [side, at] as const);
    for (const down of [true, false]) { await this.page.evaluate(([s, v]) => window.__xr.hold(s, v), [side, down] as const); await this.run(0.12); }
  }
  /** Pushes a button with a fingertip, from in front of it to just through its face. */
  async push(id: string, side: "left" | "right" = "right") {
    await this.find(id);
    const b = (await this.buttons()).find((x) => x.id === id)!, eye = (await this.page.evaluate(() => window.__xr.headAt())).at, off = [0, 1, 2].map((i) => eye[i] - b.at[i]), far = Math.hypot(...off), out = (cm: number): V3 => [0, 1, 2].map((i) => b.at[i] + (off[i] / far) * cm * 0.01) as V3;
    await this.face(b.at);
    for (const cm of [9, 4, 1.4, 0.2, -0.6]) await this.page.evaluate(([s, p]) => window.__xr.touch(s, p), [side, out(cm)] as const);
    await this.page.evaluate(([s, p]) => window.__xr.touch(s, p), [side, out(12)] as const);
  }
  /** Turns to a place and keeps still on it. */
  async stare(at: V3, seconds = 2.6) { await this.face(at); await this.run(seconds); }

  /** A finger on a phone's screen: the page under it hears of it too. */
  async tap(x: number, y: number) {
    const through = await this.page.evaluate(([a, b]) => window.__xr.tapAt(a, b), [x, y] as const);
    await this.page.touchscreen.tap(x, y);
    if (through) { await this.run(0.08); await this.page.evaluate(() => window.__xr.finish()); }
    await this.run(0.12);
  }
  /** Presses a button by what it's called. On a phone it's the page's own, over the camera's picture. */
  async button(id: string, side: "left" | "right" = "right") {
    if (this.how === "taps") {
      for (let s = 0; s < 6 && !(await this.words()).pills.includes(id); s += 0.2) await this.run(0.2);
      const b = await this.page.locator(`[id="xr-${id}"]`).boundingBox();
      if (!b) throw new Error(`no ${id} button over the camera`);
      await this.tap(b.x + b.width / 2, b.y + b.height / 2);
    } else await this.press(await this.find(id), side);
  }
  /** What they see now, kept for somebody to look at (see.py lays it over a room). Nothing, unless pictures were asked for. */
  async picture(name: string, at?: V3) {
    if (!LOOK) return;
    if (at) await this.face(at);
    const dir = `${LOOK}/${this.d.id}${this.how === this.d.input ? "" : `-${this.how}`}`, file = `${dir}/${String(++this.kept).padStart(2, "0")}-${name}`, { page } = this;
    mkdirSync(dir, { recursive: true });
    if (!(await this.open())) { await page.screenshot({ path: `${file}.jpg`, type: "jpeg", quality: 88 }); return; }
    const { color, alpha, ...where } = await this.keep(), opened = await page.evaluate(() => window.__xr.asked.filter((a) => a.said === "opened").pop()!.mode);
    writeFileSync(`${file}-color.png`, Buffer.from(color, "base64"));
    writeFileSync(`${file}-alpha.png`, Buffer.from(alpha, "base64"));
    if (this.how === "taps") {                        // the page's words and buttons over the camera, and nothing else of it
      const style = await page.addStyleTag({ content: "html,body{background:none!important}body *{visibility:hidden!important}[data-pretend-overlay],[data-pretend-overlay] *{visibility:visible!important}[data-pretend-overlay]>div:first-of-type:has(#xr-caption:empty),[data-pretend-overlay]>div:first-of-type:has(#xr-caption:empty) *{visibility:hidden!important}" });
      await page.screenshot({ path: `${file}-over.png`, omitBackground: true });
      await style.evaluate((el) => (el as Element).remove());
    }
    writeFileSync(`${file}.json`, JSON.stringify({ ...where, device: this.d.id, room: opened === "immersive-vr" ? "virtual" : this.d.ownRoom, says: await this.words() }));
  }
  /** Goes on until the headset says something else, pressing again if a press came while the last screen was leaving. */
  async until(what: string | RegExp, act: () => Promise<unknown>, tries = 3): Promise<string> {
    let last: unknown;
    for (let i = 0; i < tries; i++) { await act(); try { return await this.says(what, 2.5); } catch (err) { last = err; } }
    throw last;
  }
}

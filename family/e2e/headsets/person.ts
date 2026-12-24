// Somebody with a device on their head or in their hand, for the tests: they look for a button or a lamp where it's drawn, turn
// to it, and press the way that device is pressed. Nothing here calls Purna: it only moves the pretend headset (pretend.ts).
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import type { Device, Input } from "./devices";
import { pretend, type Button, type Kept, type Shine, type Told } from "./pretend";
import { IWER } from "./shared";

type V3 = [number, number, number];
/** Eyes and table of somebody sitting at an ordinary one (m). */
export const SEAT = 1.2, TABLE = 0.75;
/** Where pictures go, when somebody wants to look: HEADSETS_LOOK=<folder>. */
const LOOK = process.env.HEADSETS_LOOK;

export function told(d: Device, more: Partial<Told> = {}): Told {
  return {
    name: d.name, ua: d.ua, modes: [d.ownRoom && "immersive-ar", d.virtual && "immersive-vr"].filter((m): m is string => !!m), features: d.features,
    blend: d.ownRoom === "clear" ? { "immersive-vr": "additive", "immersive-ar": "additive" } : { "immersive-vr": "opaque", "immersive-ar": "alpha-blend" },         // clear lenses add light whatever is opened (WebXR's AR module, 2.4)
    screenSpace: !!d.oneView, layers: false,
    view: d.view, seen: d.seen ?? d.view, pixels: d.pixels, eyes: d.oneView ? 1 : 2, turnsOnly: !!d.turnsOnly, hz: d.hz, rates: d.rates, input: d.input, oneHanded: !!d.oneHanded, findsAfter: d.findsAfter ?? 0.3, blind: d.blind ?? 0.15, seat: SEAT, table: TABLE, bare: !!d.bare, fingers: !!d.fingers, forms: d.forms, refuse: "", ...more,
  };
}

export class Person {
  readonly page: Page;
  readonly d: Device;
  /** How they press just now: the device's own way, or its other one. */
  how: Input;
  /** Their hand is up to point, or resting on the table. */
  resting = false;
  /** How high their eyes are (m). */
  seat = SEAT;
  private kept = 0;
  constructor(page: Page, d: Device) { this.page = page; this.d = d; this.how = d.input; }

  static async wear(page: Page, d: Device, more: Partial<Told> = {}): Promise<Person> {
    await page.addInitScript({ path: IWER });
    await page.addInitScript(pretend, told(d, more));
    return Object.assign(new Person(page, d), { seat: more.seat ?? SEAT });
  }
  /** A hand held up to point with, beside the chest, or one that rests on the table's edge. */
  private hand(side: "left" | "right"): V3 { const x = side === "left" ? -0.17 : 0.17; return this.resting ? [x, TABLE + 0.05, -0.28] : [x, this.seat - 0.2, -0.3]; }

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
  /** Waits until a part of the sitting is on, in whatever language, with its words up. */
  async on(screen: string, most = 12) {
    for (let s = 0; s < most; s += 0.25) { const w = await this.words(); if (w.screen === screen && w.caption) return; await this.run(0.25); }
    throw new Error(`waited ${most} s in the headset for ${screen}; it's at ${JSON.stringify(await this.words())}`);
  }
  /** Presses Start on the page and waits for the first picture in the headset. */
  async enter() {
    await this.page.locator("#xr-start").click();
    await expect(this.page.locator("#xr-live")).toBeVisible({ timeout: 20_000 });
    await expect(async () => { await this.run(0.05); expect((await this.page.locator("#xr-live").getAttribute("data-drawn")) ?? "").not.toBe(""); }).toPass({ timeout: 20_000, intervals: [30] });   // a phone takes a second to find its bearings, and time only goes on when it's told to
  }

  // ---- looking and pressing ----------------------------------------------------------------------------------------------
  face(to: V3, seconds = 0.4) { return this.page.evaluate(([p, s]) => window.__xr.face(p, s), [to, seconds] as const); }
  buttons(): Promise<Button[]> { return this.page.evaluate(() => window.__xr.buttons()); }
  /** The ones on the shelf: in a round, and before one, Finish lies on the table. */
  async onShelf(): Promise<Button[]> { const { screen } = await this.words(); return screen === "round" ? [] : (await this.buttons()).filter((b) => b.id !== "finish" || !/^(choose|learn)$/.test(screen)); }
  panes(): Promise<Button[]> { return this.page.evaluate(() => window.__xr.panes()); }
  lines(): Promise<Button[]> { return this.page.evaluate(() => window.__xr.lines()); }
  /** How light the next picture is round some places in the room. */
  shine(round: V3[]): Promise<Shine> { return this.page.evaluate((r) => window.__xr.shine(r), round); }
  /** All there is on the shelf, once it's there: its pane, or through clear lenses, where there's none, the words and buttons together. */
  async shelf(most = 3): Promise<Button> {
    for (let s = 0; s < most; s += 0.2) {
      const [pane] = await this.panes();
      if (pane) return pane;
      const all = [...(await this.lines()), ...(await this.onShelf())].flatMap((b) => b.corners);
      if (all.length) return { id: "shelf", at: [0, 1, 2].map((i) => (Math.min(...all.map((p) => p[i])) + Math.max(...all.map((p) => p[i]))) / 2) as V3, wide: 0, high: 0, corners: all };
      await this.run(0.2);
    }
    throw new Error(`there's nothing on the shelf: ${JSON.stringify(await this.words())}`);
  }
  /** How much of the view something takes when it's looked at: 1 is all of it, one way or the other. */
  async fills(b: Button): Promise<number> { await this.face(b.at, 0.2); return this.reaches(b.corners); }
  /** How far out in the view the furthest of some places is just now: 1 is the edge. `drawn`: in the picture of the one eye that's drawn. */
  reaches(places: V3[], drawn = false): Promise<number> { return this.page.evaluate(([all, one]) => Math.max(...all.map((p) => (one ? window.__xr.inPicture(p) : window.__xr.inView(p))).flatMap((p) => [Math.abs(p.x), Math.abs(p.y)])), [places, drawn] as const); }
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
      await page.evaluate(([s, p, q]) => window.__xr.point(s, p, q), [side, at, this.hand(side)] as const);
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
  /** Moves a fingertip from place to place round a button, each a third of a second from the one before: centimetres to the
   *  right of its middle, up along it, and out from its face. */
  async tip(id: string, places: V3[], side: "left" | "right" = "right") {
    await this.find(id);
    const b = (await this.buttons()).find((x) => x.id === id)!, unit = (to: V3) => { const v = [0, 1, 2].map((i) => to[i] - b.corners[0][i]), long = Math.hypot(...v); return v.map((c) => c / long); }, x = unit(b.corners[1]), y = unit(b.corners[3]);
    const out = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], face = 0.5;               // what's drawn is its middle; half a centimetre out is its face
    await this.face(b.at);
    for (const [p, q, r] of places) await this.page.evaluate(([s, to]) => window.__xr.touch(s, to), [side, [0, 1, 2].map((i) => b.at[i] + (x[i] * p + y[i] * q + out[i] * (r + face)) * 0.01) as V3] as const);
  }
  /** Pushes a button with a fingertip, from in front of it to just through its face and away again. */
  async push(id: string, side: "left" | "right" = "right") { await this.tip(id, [[0, 0, 9], [0, 0, 4], [0, 0, 1.2], [0, 0, -0.7], [0, 0, 9]], side); }
  /** Turns to a place and keeps still on it. */
  async stare(at: V3, seconds = 2.6) { await this.face(at); await this.run(seconds); }
  /** Turns to a button and keeps still on it until the headset says something else. Gives back how long that took (seconds). */
  async dwell(id: string, what: string | RegExp, most = 9): Promise<number> {
    const at = await this.find(id), clock = () => this.page.evaluate(() => window.__xr.clock());
    await this.face(at, 0.3);
    const from = await clock();
    await this.says(what, most);
    return (await clock()) - from;
  }

  /** A finger on a phone's screen: the page under it hears of it too. */
  async tap(x: number, y: number) {
    const through = await this.page.evaluate(([a, b]) => window.__xr.tapAt(a, b), [x, y] as const);
    await this.page.touchscreen.tap(x, y);
    if (through) { await this.run(0.08); await this.page.evaluate(() => window.__xr.finish()); }
    await this.run(0.12);
  }
  /** Presses a button by what it's called. On a phone it's the page's own, over the camera's picture, where the browser lays it there. */
  async button(id: string, side: "left" | "right" = "right") {
    if (this.how === "taps" && await this.page.evaluate(() => !!document.querySelector("[data-pretend-overlay]"))) {
      for (let s = 0; s < 6 && !(await this.words()).pills.includes(id); s += 0.2) await this.run(0.2);
      const b = await this.page.locator(`[id="xr-${id}"]`).boundingBox();
      if (!b) throw new Error(`no ${id} button over the camera`);
      await this.tap(b.x + b.width / 2, b.y + b.height / 2);
    } else await this.press(await this.find(id), side);
  }
  /** What they see now, kept for somebody to look at: its colours, how solid each point is, and where it was seen from. Laid
   *  over a photo of a room it's what a person sees; through clear lenses it's added to the photo instead, because they only
   *  add light. Nothing is kept unless pictures were asked for. */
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

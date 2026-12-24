// A sitting in a headset that isn't there (scripts/cost/headset.ts), for what can go wrong in the middle of one: the graphics
// taken away, hands nobody announced, a headset that's started by one person and worn by another. What people see of it is
// played on pretend headsets with real pictures in e2e/headsets.spec.ts.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Comfort } from "../../Assets/Scripts/Core/PurnaTypes";
import type { XrHandle, XrSet, XrStatus } from "@/components/purna/xr";
import { Sheet } from "@/components/purna/xr/sheet";
import { recordOf } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import { xrWords } from "@/lib/xr-words";
import { Renderer, time, wear, worn, xr } from "../scripts/cost/headset";

const stand = vi.hoisted(() => ({ in: null as (new () => object) | null }));
vi.mock("three", async (real) => ({ ...(await real<typeof import("three")>()), WebGLRenderer: class { constructor() { return new stand.in!(); } } }));

beforeAll(() => {
  stand.in = Renderer;
  Object.assign(navigator, { xr });
  const pen = new Proxy({ font: "" } as Record<string, unknown>, { get: (o, k) => (k === "measureText" ? (s: string) => ({ width: s.length * 0.5 * Number(/(\d+(?:\.\d+)?)px/.exec(String(o.font))?.[1] ?? 10) }) : k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k in o ? o[k as string] : () => {}), set: (o, k, v) => { o[k as string] = v; return true; } });
  HTMLCanvasElement.prototype.getContext = (() => pen) as never;
  vi.stubGlobal("Path2D", class {});
  vi.stubGlobal("fetch", async () => { throw new Error("nobody answers"); });
});
beforeEach(() => { vi.spyOn(performance, "now").mockImplementation(time); });
afterEach(() => { handle?.end(); handle = null; vi.useRealTimers(); vi.restoreAllMocks(); });

let handle: XrHandle | null = null;
const w = xrWords("en", { lamps: "Lamps", flowers: "Daisies", cups: "Cups", apples: "Apples", biscuits: "Biscuits" });
/** Opens a headset, and lets somebody do things in it. */
async function sit(mode: "immersive-ar" | "immersive-vr", more: Partial<XrSet> = {}, down = 24, finds?: () => unknown[]) {
  wear({ picture: { width: 1440, height: 1584 }, view: { left: 48, right: 48, up: 48, down: 48 }, down, finds });
  const set: XrSet = { theme: "lamps", side: "L", large: false, bellVolume: "normal", dwell: false, hand: "either", learn: false, theirs: false, check: false, aloud: false, ...more };
  const kept: SessionJson[] = [], over: { rounds: number; cut: boolean; lost?: boolean; done?: boolean }[] = [];
  let status: XrStatus | null = null, engine: PurnaEngine | null = null;
  const { startXr } = await import("@/components/purna/xr");
  handle = await startXr({
    mode, sounds: { bell: "", light: "", tick: "" }, lang: "en", words: () => w, set: () => set, change: (p) => { if (p.learned) set.learn = false; if (p.theme) set.theme = p.theme; },
    deal: () => (engine = new PurnaEngine({ seed: 4242, preset: "easy", drift: false, far: false, side: "L" })), keep: (e, at) => { kept.push(recordOf(e, at, `s${kept.length}`, "webxr")); return kept[kept.length - 1]; }, felt: (c: Comfort) => ({ ...kept[kept.length - 1], comfort: c }), restDue: () => false,
    onStatus: (s) => { status = s; }, onEnd: (r) => { over.push(r); },
  });
  const h = worn(), wait = (s: number) => { for (let i = 0; i < s * 24; i++) h.show(); };
  const says = (re: RegExp) => { for (let i = 0; i < 400; i++) { if (re.test(status?.caption ?? "")) return; h.show(); } throw new Error(`never said ${re}, but ${status?.caption}`); };
  /** Lights a lamp by pressing it. */
  const light = (n: number) => { const it = engine!.items("near").filter((i) => i.kind === "whole")[n]; h.press(it.x / 100, (it.sizeCm * 0.2 - 30) / 100, (it.u - 65) / 100); wait(0.9); };
  return { h, wait, says, light, kept, over, set, press: (id: string) => handle!.press(id), get now() { return status!; }, get engine() { return engine!; } };
}
/** From the first picture in the evening room to a round with one lamp lit. */
async function round(more: Partial<XrSet> = {}) {
  const s = await sit("immersive-vr", more);
  s.says(/today/); s.wait(1); s.press("start"); s.says(/^Find/); s.wait(1); s.light(0);
  expect(s.now.found).toBe(1);
  return s;
}

describe("somebody's very first sitting", () => {
  const ids = (s: Awaited<ReturnType<typeof sit>>) => s.now.pills.map((p) => p.id);
  /** Presses the whole one of the two in the lesson: it stands on the side they notice. */
  const tried = (s: Awaited<ReturnType<typeof sit>>) => { s.wait(1); s.h.press(0.17, -0.27, -0.65); s.wait(1.6); };
  it("begins with the lesson and not with a choice; that comes with another round", async () => {
    const s = await sit("immersive-vr", { learn: true, first: true });
    s.says(/whole ones/);
    expect(s.now.screen).toBe("learn");
    tried(s);
    expect(ids(s), "nothing to move the evening room's table for").toEqual(["ok", "finish"]);
    s.press("ok"); s.says(/^Find the whole lamps/); s.wait(1); s.light(0); s.press("finish"); s.wait(1);
    s.press("fine"); s.wait(12);
    s.press("again"); s.wait(1);
    expect(s.now.screen).toBe("choose");
    s.press("start"); s.wait(1);
    expect(s.now.screen, "the rule is shown once").toBe("round");
    s.wait(1); s.light(1); s.press("finish"); s.wait(1); s.press("fine"); s.wait(12); s.press("again"); s.wait(1);
    expect(s.now.screen, "and the choice once in a sitting").toBe("round");
  });
  it("at their own table as well, and one that was set down in the wrong place can be moved from there", async () => {
    const s = await sit("immersive-ar", { learn: true, first: true }), lay = () => { s.says(/your table/); s.wait(1.2); s.h.press(0, -0.3, -0.65); s.wait(1); };
    lay();
    expect(s.now.screen).toBe("learn");
    tried(s);
    expect(ids(s)).toEqual(["ok", "move", "finish"]);
    s.press("move"); s.wait(1);
    expect(s.now.screen).toBe("place");
    lay();
    expect(s.now.screen, "back to where they were").toBe("learn");
  });
  it("somebody who has played before is asked what's on the table first, as ever", async () => {
    const s = await sit("immersive-vr", { learn: true });
    s.says(/today/);
    expect(s.now.screen).toBe("choose");
  });
});

describe("hands and controllers nobody announced", () => {
  const HAND = { targetRayMode: "tracked-pointer", handedness: "right", profiles: [], hand: {} };
  type Change = { added: unknown[]; removed: unknown[] };
  it("are found on the headset's own list within a second, and announced once; and so is one that's gone", async () => {
    const s = await sit("immersive-vr"), told: Change[] = [];
    s.h.session.addEventListener("inputsourceschange", (e) => { const { added, removed } = e as Change; told.push({ added, removed }); for (const x of added) s.h.heard(x, true); for (const x of removed) s.h.heard(x, false); });
    s.wait(3);
    expect(told, "nothing there, nothing to say").toEqual([]);
    s.h.session.inputSources = [HAND];
    s.wait(1.2);
    expect(told).toEqual([{ added: [HAND], removed: [] }]);
    s.wait(5);
    expect(told, "three.js knows it by now").toHaveLength(1);
    s.h.session.inputSources = [];
    s.wait(1.2);
    expect(told[1]).toEqual({ added: [], removed: [HAND] });
    s.wait(3);
    expect(told).toHaveLength(2);
  });
});

describe("opened by one person and worn by another, who faces another way", () => {
  /** How far what's in the room lies from where they look (degrees): the table's lamp in the middle, which stands under the words. */
  const off = (s: Awaited<ReturnType<typeof sit>>) => s.h.aside();
  const open = async () => { const s = await sit("immersive-vr", {}, 20); s.says(/today/); s.wait(1); expect(Math.abs(off(s))).toBeLessThan(5); return s; };
  it("the table and the words come to where they look after a moment", async () => {
    const s = await open();
    s.h.face(-100, 10, [0.25, -0.1, 0.2]);
    expect(Math.abs(off(s))).toBeGreaterThan(90);
    s.wait(1.5);
    expect(Math.abs(off(s))).toBeLessThan(5);
  });
  it("also when it's worn right where it was opened, after three seconds, but not for a look at the room", async () => {
    const s = await open();
    s.h.face(-100, 10); s.wait(2);
    expect(Math.abs(off(s)), "they may only be looking out of the window").toBeGreaterThan(90);
    s.h.face(0, 20); s.wait(1); s.h.face(-50, 10); s.wait(8);
    expect(Math.abs(off(s)), "nor half of the way").toBeGreaterThan(45);
    s.h.face(-100, 10); s.wait(3.5);
    expect(Math.abs(off(s))).toBeLessThan(5);
  });
  it("and at once when the headset has only just gone on", async () => {
    const s = await open();
    s.h.session.visibilityState = "hidden"; s.h.session.say("visibilitychange"); s.wait(1);
    s.h.session.visibilityState = "visible"; s.h.session.say("visibilitychange");
    s.h.face(45, 10); s.wait(1.5);
    expect(Math.abs(off(s))).toBeLessThan(5);
  });
  it("leaning over to the thing at the end of the table leaves everything where it is", async () => {
    const s = await open();
    s.h.face(-52, 35, [0.05, -0.08, -0.27]); s.wait(8);
    expect(Math.abs(off(s))).toBeGreaterThan(40);
  });
  it("never in a round, nor in its pause", async () => {
    const s = await round();
    s.h.face(-100, 10); s.wait(6);
    expect(Math.abs(off(s))).toBeGreaterThan(90);
    s.h.session.visibilityState = "hidden"; s.h.session.say("visibilitychange"); s.wait(1);
    s.h.session.visibilityState = "visible"; s.h.session.say("visibilitychange"); s.wait(8);
    expect(s.now.screen).toBe("paused");
    expect(Math.abs(off(s))).toBeGreaterThan(90);
  });
});

describe("leaning back, in bed or in a deep chair", () => {
  const up = (s: Awaited<ReturnType<typeof sit>>) => s.h.written()?.up ?? NaN;
  it("the first words hang where they look, and say that the table is lower down", async () => {
    const drawn: string[] = [], write = Sheet.prototype.word;
    vi.spyOn(Sheet.prototype, "word").mockImplementation(function (this: Sheet, ...a) { drawn.push(a[0]); return write.apply(this, a); });
    const s = await sit("immersive-vr", {}, -35);
    s.says(/today/); s.wait(1);
    expect(Math.abs(up(s) - 35)).toBeLessThan(20);
    expect(drawn.join(" ")).toContain(w.below);
    s.press("start"); s.says(/^Find/); s.wait(1);
    expect(up(s), "a round is down on the table, and so are its words").toBeLessThan(0);
  });
  it("and go back over the table when they sit up", async () => {
    const s = await sit("immersive-vr", {}, -35);
    s.says(/today/); s.wait(1);
    s.h.face(0, 15); s.wait(2);
    expect(up(s), "not at the first nod").toBeGreaterThan(15);
    s.wait(2);
    expect(up(s)).toBeLessThan(0);
  });
  it("they come to somebody who leans back later, not to a look at the ceiling, and then stay where they are", async () => {
    const s = await sit("immersive-vr", {}, 20);
    s.says(/today/); s.wait(1);
    expect(up(s)).toBeLessThan(0);
    s.h.face(0, -40); s.wait(2); s.h.face(0, 20); s.wait(4);
    expect(up(s)).toBeLessThan(0);
    s.h.face(0, -40); s.wait(3.5);
    expect(Math.abs(up(s) - 40)).toBeLessThan(20);
    const { up: was, left } = s.h.written()!;
    s.h.face(8, -32); s.wait(8);
    expect(up(s), "never stuck to the head").toBeCloseTo(was, 1);
    expect(s.h.written()!.left).toBeCloseTo(left - 8, 1);
  });
  it("so does the advice after Dizzy: whoever sits back sees every sentence of it", async () => {
    const s = await round();
    s.press("finish"); s.says(/feel/); s.wait(1); s.press("dizzy"); s.wait(1);
    s.h.face(0, -40); s.wait(4);
    for (let i = 0; i < 400 && s.now.screen === "dizzy"; i++) { const at = s.h.written(); if (at) expect(at.up).toBeGreaterThan(15); s.wait(0.25); }
    expect(s.now.screen).toBe("done");
  });
  it("also for their own table: they read what to do, look down, and it's set where they look", async () => {
    const s = await sit("immersive-ar", {}, -35);
    s.says(/Where/); s.wait(1);
    expect(Math.abs(up(s) - 35)).toBeLessThan(20);
    s.h.face(0, 35); s.wait(4);
    expect(up(s)).toBeLessThan(0);
    s.h.press(0, -0.45, -0.65); s.wait(1);
    expect(s.now.screen).toBe("choose");
  });
});

describe("things that seldom happen", () => {
  it("a search for the table that fails: it's drawn all the same, and the table is laid by eye", async () => {
    let asked = 0, fine = true;
    const s = await sit("immersive-ar", {}, 35, () => { asked++; if (asked % 3 && fine) return []; throw new DOMException("no longer there", "InvalidStateError"); });
    await vi.waitFor(() => { s.h.show(); expect(asked).toBeGreaterThan(0); });
    s.wait(2);
    expect(asked, "now and then is no reason to give up").toBeGreaterThan(40);
    expect(s.now.detail).toBe(w.placeHow);
    fine = false; asked = 0;
    s.wait(1.5);
    expect(asked).toBeLessThan(30);
    expect(s.now.detail).toBe(w.placeOutline);
    expect(s.h.calls).toBeGreaterThan(0);
    s.h.press(0, -0.45, -0.65); s.wait(1);
    expect(s.now.screen).toBe("choose");
  });
  it("a headset that fell asleep without a word and was closed ten minutes later: the round ends with the last picture", async () => {
    const s = await round();
    s.h.sleep(600);
    handle!.end();
    expect(s.kept).toHaveLength(1);
    expect(s.kept[0].durationS).toBeLessThan(20);
  });
});

describe("the graphics are taken away in the middle of a round", () => {
  const lose = (s: Awaited<ReturnType<typeof sit>>, what: "lost" | "restored") => s.h.domElement.dispatchEvent(new Event(`webglcontext${what}`, { cancelable: true }));
  it("the round waits: no hint comes, no time runs out, and nothing that's pressed counts", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const s = await round();
    lose(s, "lost");
    expect(s.now.screen).toBe("paused");
    s.wait(5);
    s.press("on"); s.light(1); s.wait(100);
    expect(s.now).toMatchObject({ screen: "paused", found: 1 });
    expect(s.engine.report("", "").cues.hint1).toBe(0);
  });
  it("when they're back it's drawn again, says what happened, and the round goes on where it was", async () => {
    const s = await round();
    lose(s, "lost");
    s.wait(1);
    const joined = s.h.joined;
    lose(s, "restored");
    await vi.waitFor(() => expect(s.now.detail).toBe(w.dark));
    expect(s.h.joined, "a new layer to draw into").toBe(joined + 1);
    expect(s.now.pills.map((p) => p.id)).toEqual(["on", "finish"]);
    s.wait(1); s.press("on"); s.wait(1); s.light(1);
    expect(s.now).toMatchObject({ screen: "round", found: 2 });
    s.press("finish"); s.says(/feel/);
    expect(s.kept).toHaveLength(1);
    expect(s.kept[0].rest?.pauses).toBe(1);
  });
  it("when they don't come back the headset closes, and that round isn't kept: it would read as if they'd missed the rest", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const s = await round();
    lose(s, "lost");
    vi.advanceTimersByTime(5900);
    expect(s.over).toEqual([]);
    vi.advanceTimersByTime(200);
    expect(s.over).toEqual([{ rounds: 0, cut: false, lost: true, done: false }]);
    expect(s.kept).toEqual([]);
  });
  it("nor can somebody who watches along finish it in the dark", async () => {
    const s = await round();
    lose(s, "lost");
    handle!.ask("finish");
    expect([s.now.screen, s.kept]).toEqual(["paused", []]);
    lose(s, "restored");
    await vi.waitFor(() => expect(s.now.detail).toBe(w.dark));
    handle!.ask("finish");
    s.says(/feel/);
    expect(s.kept).toHaveLength(1);
  });
  it("closed by whoever takes it off in the dark: the same", async () => {
    const s = await round();
    lose(s, "lost");
    handle!.end();
    expect([s.over[0].lost, s.kept.length]).toEqual([true, 0]);
  });
  it("closed in the light it's kept, as far as it got", async () => {
    const s = await round();
    handle!.end();
    expect(s.over).toEqual([{ rounds: 1, cut: false, lost: false, done: false }]);
    expect(s.kept).toHaveLength(1);
  });
});

describe("changing one's mind before the first round", () => {
  const ways = (s: Awaited<ReturnType<typeof sit>>) => s.now.pills.filter((p) => p.id === "finish").map((p) => p.label);
  it("Done lies where Finish will be, and leads out the way every sitting ends", async () => {
    const s = await sit("immersive-vr");
    s.says(/today/); s.wait(1);
    expect(ways(s)).toEqual(["Done"]);
    s.press("finish"); s.says(/^Stay sitting for two minutes/); s.wait(6);
    expect(s.over).toEqual([{ rounds: 0, cut: false, lost: false, done: true }]);
    expect(s.kept).toEqual([]);
  });
  it("in the lesson as well, which counts as learnt only when they went on to a round", async () => {
    const s = await sit("immersive-vr", { learn: true });
    s.says(/today/); s.wait(1); s.press("start"); s.says(/whole ones/); s.wait(1);
    expect(ways(s)).toEqual(["Done"]);
    s.press("finish"); s.says(/^Stay sitting/);
    expect(s.set.learn).toBe(true);
  });
  it("once the round is on it's Finish, and it ends the round", async () => {
    const s = await round();
    expect(ways(s)).toEqual(["Finish"]);
    s.press("finish"); s.says(/feel/);
    expect(s.kept).toHaveLength(1);
  });
  it("isn't there before a check, whose words say to press Done once they've found them all", async () => {
    const s = await sit("immersive-vr", { check: true, learn: true });
    s.says(/check/); s.wait(1);
    expect(s.now.detail).toContain("Press Done when you think you’ve found them all.");
    expect(ways(s)).toEqual([]);
    s.press("start"); s.says(/whole ones/); s.wait(1);
    expect(ways(s)).toEqual([]);
  });
  it("isn't there for somebody who looks and holds: a look rests on a thing before they know what it is", async () => {
    const s = await sit("immersive-vr", { dwell: true });
    s.says(/today/); s.wait(1);
    expect(ways(s)).toEqual([]);
  });
});

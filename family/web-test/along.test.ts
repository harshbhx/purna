// Watching along, as numbers and messages: what may be said, what a watcher knows after it, what the page that plays says when,
// and where the light falls. No room and no page: the room is in test/along.test.ts, the pages in web-test/along-page.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANSWER_MS, asked, BEAT_MS, byeOf, CLOSED, hereOf, keyOf, LETTERS, LOST_MS, mayFinish, OWN, PING, PONG, roomOf, said, sent, SILENT, SILENT_MS, spaced, STRIPS, thingsOf, type Ask, type Now, type Said, type TableSays } from "@/lib/along";
import { angleOf, darkAt, darkness, fromChair } from "@/lib/along-light";
import { Own } from "@/lib/along-own";
import { follow, NOTHING, searched, unlooked, Watching, wholeOnes, type Seen } from "@/lib/along-watch";
import { alongOf, yawFor } from "@/lib/look";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { PRESETS, THEMES, type Preset } from "../../Assets/Scripts/Core/PurnaTypes";

const engine = (more = {}) => { const e = new PurnaEngine({ seed: 7, preset: "easy", drift: false, far: false, ...more }); e.start(0); return e; };
const TABLE: TableSays = { k: "table", on: "screen", theme: "lamps", side: "L", check: false, size: 60, items: [[0, -300, 40, 0], [1, -80, 10, 1], [2, 90, -60, 0], [3, 280, 0, 2]], lit: [], seen: 0, look: 0, s: 0, now: "round" };
const all = (1 << STRIPS) - 1;

describe("the letters", () => {
  it("are taken however they're written, and nothing else is", () => {
    for (const s of ["KMPRTW", "kmprtw", "KMP RTW", "kmp-rtw", " KMP RTW "]) expect(roomOf(s)).toBe("KMPRTW");
    for (const s of ["", "KMPRT", "KMPRTWX", "KMPRTI", "KMPRTO", "KMPRTL", "KMPRT1", "KMPRTÉ"]) expect(roomOf(s)).toBeNull();
    expect(spaced("KMPRTW")).toBe("KMP RTW");
    expect(LETTERS).not.toMatch(/[ILO0-9]/);
  });
});

describe("what may be said", () => {
  const read = (m: unknown) => said(JSON.stringify(m));
  it("every message in the list, and only its own parts", () => {
    const list: Said[] = [TABLE, { k: "look", x: -412 }, { k: "find", i: 3, ok: false }, { k: "hint", by: "bell", from: "C" }, { k: "seen", m: all }, { k: "now", now: "rest", s: 81 }];
    for (const m of list) expect(read({ ...m, name: "Papa", text: "hello" })).toEqual(m);
  });
  it("nothing that's out of its range, of another kind, or not in the list", () => {
    for (const m of [
      null, 3, [], "x", {}, { k: "say", text: "hi" }, { k: "look" }, { k: "look", x: 1.5 }, { k: "look", x: 1e9 }, { k: "look", x: "4" }, { k: "find", i: -1, ok: true }, { k: "find", i: 1, ok: 1 },
      { k: "hint", by: "voice", from: "L" }, { k: "hint", by: "bell", from: "X" }, { k: "seen", m: 1 << STRIPS }, { k: "now", now: "asleep", s: 1 }, { k: "now", now: "round", s: -1 },
      { ...TABLE, theme: "cats" }, { ...TABLE, items: [[1, 2, 3]] }, { ...TABLE, items: [[1, 2, 3, 9]] }, { ...TABLE, items: "none" }, { ...TABLE, items: Array.from({ length: 61 }, () => [1, 2, 3, 0]) }, { ...TABLE, lit: [1, "2"] }, { ...TABLE, on: "tv" }, { ...TABLE, check: "yes" }, { ...TABLE, size: 0 },
    ]) expect(read(m), JSON.stringify(m)).toBeNull();
    expect(said("{")).toBeNull();
    expect(said(undefined)).toBeNull();
  });
  it("somebody who watches can ask for three things", () => {
    for (const ask of ["pause", "go", "finish"]) expect(asked(JSON.stringify({ k: "ask", ask, why: "tired" }))).toEqual({ k: "ask", ask });
    for (const m of [{ k: "ask", ask: "ring" }, { k: "ask" }, TABLE, { k: "key", key: "x" }]) expect(asked(JSON.stringify(m))).toBeNull();
    expect(keyOf(JSON.stringify({ k: "key", key: "a".repeat(43) }))).toBe("a".repeat(43));
    for (const key of ["a".repeat(42), "a".repeat(42) + "!", 5]) expect(keyOf(JSON.stringify({ k: "key", key }))).toBeNull();
    expect(hereOf(JSON.stringify({ k: "here", n: 6, fresh: true }))).toBeNull();
    for (const why of Object.values(CLOSED)) expect(byeOf(JSON.stringify({ k: "bye", why }))).toBe(why);
    for (const m of [{ k: "bye" }, { k: "bye", why: 1000 }, { k: "bye", why: "4404" }, { k: "away" }]) expect(byeOf(JSON.stringify(m))).toBeNull();
  });
  it("somebody who watches may end a round from its pause, and nothing else", () => {
    for (const now of ["ready", "learn", "round", "paused", "feel", "flower", "rest"] as Now[]) expect([mayFinish(now, false), mayFinish(now, true)], now).toEqual([now === "paused", false]);
  });
  it("the fullest table there is fits, with everything on it where it was", () => {
    for (const preset of Object.keys(PRESETS) as Preset[]) for (const theme of THEMES) {
      const e = engine({ preset, theme, large: true }), items = e.items("near"), m = { ...TABLE, theme, items: items.map(sent), lit: items.map((i) => i.id), size: Math.round(items[0].sizeCm * 10) };
      expect(JSON.stringify(m).length).toBeLessThan(OWN.size);
      expect(read(m)).toEqual(m);
      for (const [n, it] of thingsOf(m).entries()) {
        expect([it.id, it.kind, it.chip, it.side]).toEqual([items[n].id, items[n].kind, items[n].chip, items[n].side]);
        expect(Math.hypot(it.x - items[n].x, it.u - items[n].u)).toBeLessThan(0.08);
        expect(it.sizeCm).toBeCloseTo(items[n].sizeCm, 1);
      }
    }
  });
});

describe("what a watcher knows", () => {
  const after = (...m: Parameters<typeof follow>[1][]) => m.reduce<Seen>((k, x, n) => follow(k, x, n * 1000), NOTHING);
  it("follows the round from its first message to its last", () => {
    let k = after(TABLE, { k: "look", x: -200 }, { k: "find", i: 0, ok: true }, { k: "find", i: 1, ok: false }, { k: "seen", m: 0b111 }, { k: "hint", by: "bell", from: "L" });
    expect([k.line, [...k.lit], k.broken, k.look, k.strips, k.hint, wholeOnes(k)]).toEqual(["live", [0], { id: 1, n: 1 }, -20, 0b111, { by: "bell", from: "L", n: 1 }, 2]);
    k = follow(k, { k: "find", i: 1, ok: false }, 0);
    expect(k.broken).toEqual({ id: 1, n: 2 });                     // the same one again is said again
    k = follow(follow(k, { k: "away" }, 0), { k: "back" }, 0);
    expect(k.line).toBe("live");
  });
  it("the same table again, because somebody else came, changes nothing on it; the next round's clears it", () => {
    const k = after(TABLE, { k: "find", i: 1, ok: false }, { k: "find", i: 0, ok: true }), again = follow(k, { ...TABLE, lit: [0], look: 50, s: 9 }, 0);
    expect(again.items).toBe(k.items);
    expect(again.broken).toBe(k.broken);
    const next = follow(k, { ...TABLE, items: [[0, 100, 0, 0]] }, 0);
    expect([next.items.length, next.lit.size, next.broken, next.hint]).toEqual([1, 0, null, null]);
  });
  it("the clock runs only while they search", () => {
    const k = follow(NOTHING, { ...TABLE, s: 12 }, 1000);
    expect(searched(k, 4000)).toBe(15);
    expect(searched(follow(k, { k: "now", now: "paused", s: 14 }, 3000), 9000)).toBe(14);
    expect(searched({ ...k, line: "away" }, 9000)).toBe(12);
  });
  it("while the one who plays is off the line the clock stands where it was, and goes on from there with whatever they say next", () => {
    const k = follow(NOTHING, { ...TABLE, s: 12 }, 1000), gone = follow(k, { k: "away" }, 9000);
    expect([searched(gone, 9000), searched(gone, 60_000)]).toEqual([20, 20]);
    for (const m of [{ k: "look", x: 3 }, { k: "find", i: 0, ok: true }, { k: "seen", m: 1 }, { k: "hint", by: "bell", from: "L" }, { k: "back" }] as Parameters<typeof follow>[1][]) {
      const back = follow(gone, m, 60_000);
      expect([back.line, searched(back, 63_000)], m.k).toEqual(["live", 23]);
    }
  });
  it("says which end hasn't been looked at", () => {
    expect(unlooked(0)).toEqual({ left: true, right: true });
    expect(unlooked(all)).toEqual({ left: false, right: false });
    expect(unlooked(all & ~1)).toEqual({ left: true, right: false });
    expect(unlooked(0b1111)).toEqual({ left: false, right: true });
  });
});

/** A line that goes nowhere: what was sent down it, and a way to say something back or to break it. */
class Line {
  static all: Line[] = [];
  readyState = 0; sent: string[] = []; onopen?: () => void; onmessage?: (e: { data: string }) => void; onclose?: (e: { code: number }) => void; closed = 0;
  constructor(readonly url: string) { Line.all.push(this); }
  send(t: string) { this.sent.push(t); }
  close(code = 1005) { this.closed = code; this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
  says(m: unknown) { this.onmessage?.({ data: m === PONG ? PONG : JSON.stringify(m) }); }
  drops(code = 1006) { this.readyState = 3; this.onclose?.({ code }); }
  get said() { return this.sent.filter((t) => t !== PING).map((t) => JSON.parse(t) as Record<string, unknown>); }
  get asked() { return this.sent.filter((t) => t === PING).length; }
  static get last() { return Line.all[Line.all.length - 1]; }
}

describe("the page that plays", () => {
  const KEY = "k".repeat(43);
  let own: Own, asks: Ask[], changed: number;
  beforeEach(() => {
    vi.useFakeTimers();
    Line.all = [];
    vi.stubGlobal("WebSocket", Line);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ room: "KMPRTW", key: KEY, until: "" }, { status: 201 })));
    asks = [];
    changed = 0;
    own = new Own({ changed: () => { changed++; }, ask: (a) => asks.push(a) });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  const shared = async (n = 1) => { await own.open(); Line.last.open(); Line.last.says({ k: "here", n, fresh: n > 0 }); };

  it("asks for nothing until somebody shares, and then shows its key before anything else", async () => {
    own.round(engine(), "screen");
    own.look(1, 3);
    expect(fetch).not.toHaveBeenCalled();
    await own.open();
    expect([own.sharing, own.room, Line.last.url]).toEqual(["on", "KMPRTW", "wss://purna.byharsh.cv/api/v1/along/KMPRTW/own"]);
    Line.last.open();
    expect(Line.last.said).toEqual([{ k: "key", key: KEY }]);
  });
  it("says nothing while nobody watches, and everything to whoever comes", async () => {
    await shared(0);
    const e = engine(), whole = e.items("near").filter((i) => i.kind === "whole");
    own.round(e, "headset");
    e.pinch(1, whole[0].id, 0);
    own.find(whole[0].id, true);
    own.look(2, -20);
    expect(Line.last.sent).toHaveLength(1);
    Line.last.says({ k: "here", n: 1, fresh: true });
    const m = said(Line.last.sent[1]) as TableSays;
    expect([m.k, m.on, m.lit, m.look, m.items.length, m.now]).toEqual(["table", "headset", [whole[0].id], -200, e.items("near").length, "round"]);
    expect(own.watching).toBe(1);
  });
  it("sends a look at most ten times a second, and none that hardly moves", async () => {
    await shared();
    own.round(engine(), "screen");
    const before = Line.last.sent.length;
    for (let i = 0; i <= 60; i++) own.look(i / 60, i / 3);           // a second at sixty pictures, 20 cm to the right
    const looks = Line.last.said.slice(before).filter((m) => m.k === "look");
    expect(looks.length).toBeGreaterThan(7);
    expect(looks.length).toBeLessThanOrEqual(11);
    const still = Line.last.sent.length;
    for (let i = 61; i < 200; i++) own.look(i / 60, 20 + (i % 2) / 10);
    expect(Line.last.said.slice(still).filter((m) => m.k === "look").length).toBeLessThanOrEqual(1);
  });
  it("a strip has been looked at once it was in front of them for a moment, and only while they search", async () => {
    await shared();
    own.round(engine(), "screen");
    const hold = (from: number, to: number, x: number) => { for (let t = from; t < to; t += 1 / 60) own.look(t, x); };
    const seen = () => { const l = Line.last.said.filter((m) => m.k === "seen"); return l.length ? (l[l.length - 1].m as number) : 0; };
    hold(0, 0.3, -20);
    expect(seen()).toBe(0);                                        // a glance on the way past isn't a look
    hold(0.3, 0.6, -20);
    expect(unlooked(seen())).toEqual({ left: false, right: true });
    own.turn("paused");
    const was = seen();
    hold(1, 3, 20);
    expect(seen()).toBe(was);
    own.turn("round");
    hold(3, 4, 20);
    expect(unlooked(seen())).toEqual({ left: false, right: false });
  });
  it("passes on what a watcher asks for, and nothing else that comes down the line", async () => {
    await shared();
    Line.last.says({ k: "ask", ask: "pause" });
    Line.last.says({ k: "ask", ask: "ring" });
    Line.last.says({ k: "look", x: 3 });
    expect(asks).toEqual(["pause"]);
  });
  it("opens the line again when it breaks, with longer and longer waits, and gives up when the room has", async () => {
    await shared();
    const first = Line.last;
    first.drops();
    expect([own.sharing, own.watching]).toEqual(["on", 0]);
    vi.advanceTimersByTime(600);
    expect(Line.all).toHaveLength(2);
    Line.last.open();
    expect(Line.last.said).toEqual([{ k: "key", key: KEY }]);
    Line.last.says({ k: "here", n: 1, fresh: true });
    expect(own.watching).toBe(1);
    for (let gone = 0; own.sharing === "on" && gone < 60; gone++) { Line.last.drops(); vi.advanceTimersByTime(8000); }
    expect(own.sharing).toBe("over");
    expect(Line.all.length).toBeLessThan(LOST_MS / 8000 + 10);
  });
  it.each([["says so", (l: Line) => l.says({ k: "bye", why: CLOSED.over })], ["hangs up", (l: Line) => l.drops(CLOSED.over)]])("is over at once when the room %s, and can be shared again with new letters", async (_, ends) => {
    await shared();
    const l = Line.last;
    ends(l);
    expect([own.sharing, own.room]).toEqual(["over", ""]);
    l.drops(CLOSED.over);                                          // the closing itself comes later, and changes nothing
    await own.open();
    expect(own.sharing).toBe("on");
  });
  it("stops when it's told to, and says so to the room", async () => {
    await shared();
    const l = Line.last;
    own.close();
    expect([own.sharing, own.watching, own.room, l.closed]).toEqual(["off", 0, "", 1000]);
    l.drops();
    vi.advanceTimersByTime(60_000);
    expect(Line.all).toHaveLength(1);
  });
  it("with somebody watching it says something every few seconds, however still they sit, and without anybody only asks for the room", async () => {
    await shared(0);
    const l = Line.last;
    own.round(engine(), "screen");
    for (let i = 0; i < 6; i++) { vi.advanceTimersByTime(BEAT_MS); l.says(PONG); }
    expect([l.said.length, l.asked]).toEqual([1, 6]);              // its key, and nothing else
    l.says({ k: "here", n: 1, fresh: true });
    const before = l.said.length;
    for (let i = 0; i < 6; i++) { vi.advanceTimersByTime(BEAT_MS); l.says(PONG); }
    const looks = l.said.slice(before);
    expect(looks.length).toBeGreaterThanOrEqual(5);
    for (const m of looks) expect(m).toEqual({ k: "look", x: 0 });
    expect(Line.all, "a line that answers stays").toHaveLength(1);
  });
  it("a line that goes silent is given up after two questions, never with a goodbye, and a new one shows its key", async () => {
    await shared();
    const l = Line.last;
    vi.advanceTimersByTime(BEAT_MS * 2);
    expect([l.asked, l.closed, own.watching]).toEqual([2, 0, 1]);
    vi.advanceTimersByTime(BEAT_MS);
    expect([l.closed, own.watching, own.sharing]).toEqual([SILENT, 0, "on"]);
    vi.advanceTimersByTime(600);
    expect(Line.all).toHaveLength(2);
    Line.last.open();
    expect(Line.last.said).toEqual([{ k: "key", key: KEY }]);
    l.drops();                                                     // the old one closes at last, and changes nothing
    vi.advanceTimersByTime(600);
    expect(Line.all).toHaveLength(2);
    own.close();
    vi.advanceTimersByTime(60_000);
    expect([Line.all.length, Line.last.asked]).toEqual([2, 0]);
  });
  it("without the internet it says that the letters didn't come", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("offline"); }));
    await own.open();
    expect(own.sharing).toBe("failed");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    await own.open();
    expect(own.sharing).toBe("failed");
  });
});

describe("whoever watches", () => {
  let w: Watching;
  beforeEach(() => { vi.useFakeTimers(); Line.all = []; vi.stubGlobal("WebSocket", Line); w = new Watching("KMPRTW", () => {}); Line.last.open(); Line.last.says({ ...TABLE, s: 3 }); });
  afterEach(() => { w.close(); vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("asks after a while of nothing: the room answers, so it's the other end that has gone, until it says something again", () => {
    const l = Line.last;
    vi.advanceTimersByTime(SILENT_MS - 1000);
    l.says({ k: "look", x: 40 });
    vi.advanceTimersByTime(SILENT_MS - 1000);
    expect([l.asked, w.seen.line]).toEqual([0, "live"]);
    vi.advanceTimersByTime(1000);
    expect([l.asked, w.seen.line]).toEqual([1, "live"]);
    l.says(PONG);
    expect(w.seen.line).toBe("away");
    vi.advanceTimersByTime(SILENT_MS);
    l.says(PONG);
    expect([l.asked, w.seen.line, Line.all.length]).toEqual([2, "away", 1]);
    l.says({ k: "find", i: 0, ok: true });
    expect([w.seen.line, [...w.seen.lit]]).toEqual(["live", [0]]);
  });
  it("no answer either: it's our own line, and a new one is opened, which counts only once somebody has spoken on it", () => {
    const l = Line.last;
    vi.advanceTimersByTime(SILENT_MS + ANSWER_MS);
    expect([w.seen.line, l.closed]).toEqual(["lost", SILENT]);
    vi.advanceTimersByTime(800);
    expect(Line.all).toHaveLength(2);
    Line.last.open();
    expect(w.seen.line).toBe("lost");
    Line.last.says({ ...TABLE, s: 30 });
    expect([w.seen.line, w.seen.s]).toEqual(["live", 30]);
  });
  it("the browser says that the internet is gone, and that it's back: no waiting", () => {
    window.dispatchEvent(new Event("offline"));
    expect(w.seen.line).toBe("lost");
    window.dispatchEvent(new Event("online"));
    expect(Line.all).toHaveLength(2);
  });
  it("a page that was asleep asks as soon as it's looked at again", () => {
    const l = Line.last;
    vi.setSystemTime(Date.now() + 60_000);
    vi.spyOn(performance, "now").mockReturnValue(performance.now() + 60_000);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(l.asked).toBe(1);
    vi.restoreAllMocks();
  });
});

describe("the light", () => {
  it("is where they look, and the dark is what they haven't looked at", () => {
    const half = 0b11111110000000, here = angleOf(20);               // the right half has been looked at, and they look right
    expect(darkAt(here, here, half)).toBe(0);
    expect(darkAt(angleOf(-30), here, half)).toBeGreaterThan(0.7);
    expect(darkAt(angleOf(30), angleOf(-20), half)).toBeLessThan(0.35);
    expect(darkAt(angleOf(30), angleOf(-20), half)).toBeGreaterThan(0.2);
    // The same for the other side of the table.
    for (const x of [5, 12, 21, 33]) expect(darkAt(angleOf(x), 0, half)).toBeCloseTo(darkAt(angleOf(-x), 0, all & ~half), 9);
  });
  it("falls on things from the chair: the same way from it is the same dark, near or far", () => {
    expect(fromChair(20, 0)).toBeCloseTo(angleOf(20), 9);
    expect(fromChair(10, 32.5)).toBeCloseTo(angleOf(20), 9);         // half as far from the chair, and half as far to the side
    expect(fromChair(0, -20)).toBe(0);
    expect(fromChair(-10, 5)).toBeCloseTo(-fromChair(10, 5), 9);
  });
  it("is a gradient the browser takes, with the chair under the table's near edge", () => {
    const g = darkness(-20, 0b111);
    expect(g).toMatch(/^conic-gradient\(from -58deg at 50% 162\.1%, rgb\(23 10 38\/0\.\d{3}\) 0deg, /);
    expect(g.match(/deg/g)!.length).toBe(60);
  });
  it("a head that points at a place on the table is a view at that place, on a screen and in a headset", () => {
    for (const x of [-20, -7, 0, 13]) expect(alongOf(yawFor(x))).toBeCloseTo(x, 9);
    expect(alongOf(89)).toBeGreaterThan(-120);
  });
});

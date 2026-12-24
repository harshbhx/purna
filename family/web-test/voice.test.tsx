// Purna reads the words of a round aloud. Every line it can say has a recording in every language; it says the right thing
// at the right moment; it goes quiet for the bell; and it never says where to look.
import { existsSync, readdirSync } from "node:fs";
import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { LANGS } from "@/lib/lang";
import { keepSettings, readSettings, USUAL } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { feelAloud, resultAloud, spokenLines } from "@/lib/spoken";
import type { SessionJson } from "@/lib/types";
import { nameOf, Voice, voiceUrl } from "@/lib/voice";
import { Play } from "@/pages/Play";
import demoJson from "../web/public/demo/sessions.json";
import { setReducedMotion } from "./setup";

const t = PLAY.en, demo = demoJson as unknown as SessionJson[];
/** The words of a recording, from its address. */
const WORDS = new Map(spokenLines("en").map((w) => [voiceUrl("en", w), w]));

/** Sound that takes no time to load, and ends when the test says so. */
class FakeSource {
  buffer: { of: string } | null = null; onended: (() => void) | null = null; ended = false;
  connect<T>(to: T) { return to; }
  start() { if (this.buffer?.of.startsWith("/voice/")) said.push(WORDS.get(this.buffer.of) ?? this.buffer.of); else rung.push(this); now = this; }
  stop() { this.end(); }
  end() { if (!this.ended) { this.ended = true; this.onended?.(); } }
}
let said: string[] = [], rung: FakeSource[] = [], now: FakeSource | null = null;
const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {} });
class FakeContext {
  currentTime = 0; destination = {}; state = "running";
  createBufferSource() { return new FakeSource(); }
  createGain() { return { gain: param(), connect: <T,>(to: T) => to }; }
  createStereoPanner() { return { pan: param(), connect: <T,>(to: T) => to }; }
  async decodeAudioData(b: { of: string }) { return b; }
  async close() {}
}
const settle = () => act(async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); });
/** What it's saying now is over. */
const done = async () => { now?.end(); await settle(); };

beforeEach(() => {
  said = []; rung = []; now = null;
  vi.stubGlobal("AudioContext", FakeContext);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => ({ ok: true, arrayBuffer: async () => ({ of: url }) })));
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("the recordings", () => {
  it.each(LANGS.map((l) => l.code))("has one for every line it can say, and none that nothing says (%s)", (lang) => {
    const want = spokenLines(lang).map((w) => `${nameOf(w)}.mp3`), have = readdirSync(`web/public/voice/${lang}`);
    expect(spokenLines(lang).filter((w) => !existsSync(`web/public${voiceUrl(lang, w)}`)), "run `npm run voice` (scripts/voice)").toEqual([]);
    expect(have.filter((f) => !want.includes(f)), "nothing says these any more: `npm run voice` takes them away").toEqual([]);
    expect(new Set(want).size).toBe(want.length);
  });

  it("never says where a hint comes from: that would be a stronger hint than the bell", () => {
    for (const { code } of LANGS) {
      const p = PLAY[code], lines = spokenLines(code);
      for (const w of [p.bell("L"), p.bell("R"), p.bellAhead, p.light("L"), p.light("R"), p.lookL, p.lookR]) expect(lines).not.toContain(w);
    }
  });

  it("can say what any round came to, on every level", () => {
    for (const { code } of LANGS) {
      const lines = spokenLines(code), p = PLAY[code];
      for (const s of demo) for (const w of [...resultAloud(p, s), ...feelAloud(p)]) expect(lines, `${code}: ${w}`).toContain(w);
      for (const of of [4, 6, 8, 10]) for (let n = 0; n <= of; n++) for (const side of ["L", "R"] as const) expect(lines).toContain(p.heard(side, n, of));
    }
    const near = { ...demo[0].near, leftHits: 3, leftTotal: 4, rightHits: 4, rightTotal: 4 }, s = { ...demo[0], near };
    expect(resultAloud(t, s)).toEqual(["On the left, 3 of 4.", "On the right, 4 of 4."]);
    expect(resultAloud(t, { ...s, near: { ...near, leftHits: 4 } })).toEqual([t.all]);
    expect(resultAloud(t, { ...s, near: { ...near, leftHits: 0, rightHits: 0 } })).toEqual([t.none]);
    expect(resultAloud(t, { ...s, settings: { ...s.settings, feedback: "simple" } })).toEqual([t.well]);
  });
});

describe("the voice", () => {
  const make = (onTalk?: (b: boolean) => void) => new Voice(() => ({ context: new FakeContext() as unknown as AudioContext, out: {} as AudioNode }), "en", onTalk);

  it("says lines one after the other, and tells when it starts and stops", async () => {
    const talk: boolean[] = [], v = make((b) => talk.push(b));
    v.say(t.ask, t.no);
    await settle();
    expect(said).toEqual([t.ask]);
    await done();
    expect(said).toEqual([t.ask, t.no]);
    expect(v.talking).toBe(true);
    await done();
    expect(v.talking).toBe(false);
    expect(talk).toEqual([true, false]);
  });

  it("drops what it was saying for something new, or waits its turn", async () => {
    const v = make();
    v.say(t.ask, t.no);
    await settle();
    v.say(t.yes);
    await settle();
    expect(said).toEqual([t.ask, t.yes]);
    v.then(t.first);
    await settle();
    expect(said).toEqual([t.ask, t.yes]);
    await done();
    expect(said).toEqual([t.ask, t.yes, t.first]);
    v.hush();
    await settle();
    expect(v.talking).toBe(false);
    v.then(t.none);
    await settle();
    expect(said.at(-1)).toBe(t.none);
  });

  it("never waits for a page that a call has silenced, and has nothing to catch up on when it's heard again", async () => {
    vi.useFakeTimers();
    const c = Object.assign(new FakeContext(), { state: "suspended", resume: () => new Promise<void>(() => {}) }), v = new Voice(() => ({ context: c as unknown as AudioContext, out: {} as AudioNode }), "en");
    v.say(t.ask, t.no);
    await vi.advanceTimersByTimeAsync(3000);
    expect([said, v.talking]).toEqual([[], false]);
    c.state = "running";
    v.then(t.yes);
    await vi.advanceTimersByTimeAsync(10);
    expect(said).toEqual([t.yes]);
    vi.useRealTimers();
  });

  it("goes on without a recording that won't come", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => { if (url === voiceUrl("en", t.ask)) throw new Error("offline"); return { ok: url !== voiceUrl("en", t.no), arrayBuffer: async () => ({ of: url }) }; }));
    const v = make();
    v.say(t.ask, t.no, t.yes);
    await settle();
    expect(said).toEqual([t.yes]);
    const quiet = new Voice(() => null, "en");
    quiet.say(t.ask);
    await settle();
    expect(quiet.talking).toBe(false);
  });
});

describe("a round, heard", () => {
  const click = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });
  const show = () => render(<SiteProvider><Play /></SiteProvider>);
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setReducedMotion(true);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", () => {});
  });
  afterEach(() => { vi.useRealTimers(); setReducedMotion(false); });
  const wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

  it("reads the first screen out when asked, and stops when asked", async () => {
    show();
    await settle();
    expect(said).toEqual([]);                                      // a page never starts talking by itself
    const b = () => document.getElementById("play-hear")!;
    expect(b().textContent).toBe("Read it to me");
    await click("play-hear");
    await settle();
    expect(said).toEqual([t.h.lamps]);
    expect(b().textContent).toBe("Stop reading");
    await click("play-hear");
    await settle();
    expect(b().textContent).toBe("Read it to me");
    expect(said).toEqual([t.h.lamps]);
  });

  it("says each step from Start to the result, as it's shown", async () => {
    show();
    await click("play-start");
    await settle();
    expect(said).toEqual([t.ask]);
    const button = (name: string) => [...document.querySelectorAll("#play-table [role=button]")].find((x) => x.getAttribute("aria-label") === name)!;
    await act(async () => { fireEvent.click(button("Broken on the left")); });
    await settle();
    expect(said.at(-1)).toBe(t.no);
    await act(async () => { fireEvent.click(button("Whole")); });
    await settle();
    expect(said.at(-1)).toBe(t.yes);
    await wait(2000);
    expect(said.at(-1)).toBe(t.yes);                               // the round has begun, and its first line waits its turn
    await done();
    expect(said.at(-1)).toBe(t.first);
    await click("play-pause");
    await settle();
    for (const w of [t.pausedB, t.h.lamps, t.leave]) { expect(said.at(-1)).toBe(w); await done(); }   // the rule again, and never where to look
    await click("play-finish");
    await wait(1500);
    for (const w of feelAloud(t)) { expect(said.at(-1)).toBe(w); await done(); }
    await click("comfort-tired");
    await settle();
    expect(said.at(-1)).toBe(t.none);
    await done();
    expect(said.at(-1)).toBe(t.tiredB);
  });

  it("doesn't talk while the page is hidden, and says that the round is waiting once they're back", async () => {
    keepSettings({ ...USUAL, practice: false });
    show();
    await click("play-start");
    await settle();
    const n = said.length, seen = (state: string) => act(async () => { Object.defineProperty(document, "visibilityState", { value: state, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    await seen("hidden");
    await settle();
    expect(document.getElementById("paused")).toBeTruthy();
    expect(said).toHaveLength(n);
    await seen("visible");
    await settle();
    expect(said.at(-1)).toBe(t.pausedB);
  });

  it("says that the time is up before it asks anything, one after the other", async () => {
    let frame: FrameRequestCallback = () => {}, ms = 1000;
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
    vi.spyOn(performance, "now").mockImplementation(() => ms);
    keepSettings({ ...USUAL, practice: false });
    show();
    await click("play-start");
    await act(async () => { for (let i = 0; i < 92; i++) { ms += 1000; frame(0); } });
    await settle();
    expect(said.at(-1)).toBe(t.ended);
    await wait(3000);
    expect(document.getElementById("feel-h")).toBeTruthy();
    expect(said.at(-1)).toBe(t.ended);                             // the question waits until that has been said
    await done();
    expect(said.at(-1)).toBe(t.feelH);
    vi.restoreAllMocks();
  });

  it("rings no bell from before: what couldn't be heard after a call stays away when a press wakes the page", async () => {
    let frame: FrameRequestCallback = () => {}, ms = 1000, asleep = false, touch = false;
    vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { frame = f; return 1; });
    vi.spyOn(performance, "now").mockImplementation(() => ms);
    // An iPhone: only a touch wakes it.
    vi.stubGlobal("AudioContext", class extends FakeContext {
      constructor() { super(); Object.defineProperty(this, "state", { get: () => (asleep ? "interrupted" : "running") }); }
      async resume() { if (!touch) throw new Error("not from a touch"); asleep = false; }
    });
    keepSettings({ ...USUAL, practice: false, aloud: false });
    show();
    await click("play-start");
    await settle();
    const pass = (s: number) => act(async () => { for (; s > 0; s--) { ms += 1000; frame(0); } });
    await pass(7);
    expect(rung.map((r) => /bell/.test(r.buffer!.of))).toEqual([true]);                 // heard as always
    asleep = true;
    fireEvent.click(document.querySelector('#play-table [aria-label="Whole"]')!);          // its little sound isn't heard, and the next bell isn't either
    await pass(14);
    await wait(500);
    expect(document.getElementById("play-says")!.textContent).toBeTruthy();               // but it's on the screen
    expect(rung).toHaveLength(1);
    touch = true;
    await act(async () => { fireEvent.click(document.querySelector('#play-table [aria-label="Whole"]')!); });
    await settle();
    expect(rung.map((r) => /light/.test(r.buffer!.of))).toEqual([false, true]);
    vi.restoreAllMocks();
  });

  it("reads the advice out when someone feels dizzy", async () => {
    keepSettings({ ...USUAL, practice: false });
    show();
    await click("play-start");
    await click("play-pause");
    await click("play-finish");
    await wait(1500);
    await click("comfort-dizzy");
    await settle();
    expect(said.at(-1)).toBe(t.dizzyB);
  });

  it("can be switched off for good, while a round is paused", async () => {
    keepSettings({ ...USUAL, practice: false });
    show();
    await click("play-start");
    await settle();
    expect(said).toEqual([t.first]);
    await click("play-pause");
    await settle();
    await click("aloud-on");
    expect(readSettings().aloud).toBe(false);
    said = [];
    await click("play-finish");
    await wait(1500);
    await click("comfort-fine");
    await settle();
    expect(said).toEqual([]);
  });
});

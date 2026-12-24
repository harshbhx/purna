// Unit tests for the session validator and input cleaners (docs/03-ARCHITECTURE.md §6.4).

import { describe, expect, it } from "vitest";
import { HttpError } from "../src/lib/http";
import { cleanName, cleanNote, validateSession, validDeviceId } from "../src/lib/validate";
import sample from "../samples/01-leftNeglect.json";

type J = Record<string, any>;
const fresh = (): J => structuredClone(sample);

function reason(s: unknown): string {
  try {
    validateSession(s);
    return "ok";
  } catch (e) {
    expect(e).toBeInstanceOf(HttpError);
    expect((e as HttpError).status).toBe(400);
    return (e as HttpError).message;
  }
}

describe("validateSession", () => {
  it("accepts a real engine session and returns it unchanged", () => {
    const s = fresh();
    expect(validateSession(s)).toBe(s);
  });

  it("dates a round from a clock that's years ahead the moment it arrives, one by one or in a list", () => {
    const s = { ...fresh(), startedAt: "2031-01-01T09:00:00.000Z" };
    for (const got of [validateSession(s), ...[s, s].map(validateSession)]) expect(Math.abs(Date.parse(got.startedAt) - Date.now())).toBeLessThan(5000);
    expect(s.startedAt).toBe("2031-01-01T09:00:00.000Z");                         // what was handed in stays as it was
    expect([fresh()].map(validateSession)[0].startedAt).toBe(fresh().startedAt);
  });
  it("and so is one from a clock that began again at 1970, or at the year the tablet was made: nobody played before there was a Purna", () => {
    for (const startedAt of ["1970-01-01T00:04:00.000Z", "2015-02-07T10:00:00.000Z", "2026-10-31T23:59:59.000Z"]) expect(Math.abs(Date.parse(validateSession({ ...fresh(), startedAt }).startedAt) - Date.now()), startedAt).toBeLessThan(5000);
    expect(validateSession({ ...fresh(), startedAt: "2026-11-20T04:00:00.000Z" }).startedAt).toBe("2026-11-20T04:00:00.000Z");
  });

  it("accepts nulls where the schema allows them", () => {
    const s = fresh();
    s.near.coc = null;
    s.near.bestR = null;
    s.near.meanStepCm = null;
    s.near.timeByColumnS = [null, 1.2, null];
    expect(reason(s)).toBe("ok");
  });

  it("accepts optional far and drift blocks", () => {
    const s = fresh();
    s.far = structuredClone(s.near);
    s.drift = { flickers: 12, hits: 9, misses: 2 };
    expect(reason(s)).toBe("ok");
  });

  it("accepts sessions with or without the neglected side and theme, and rejects other values", () => {
    const s = fresh();
    delete s.settings.side;
    delete s.settings.theme;
    expect(reason(s)).toBe("ok"); // older builds
    for (const side of ["L", "R"]) for (const theme of ["lamps", "flowers", "cups", "apples", "biscuits"]) {
      const t = fresh();
      t.settings.side = side;
      t.settings.theme = theme;
      expect(reason(t)).toBe("ok");
    }
    const bad1 = fresh();
    bad1.settings.side = "C";
    expect(reason(bad1)).toContain("session.settings.side");
    const bad2 = fresh();
    bad2.settings.theme = "pizza";
    expect(reason(bad2)).toContain("session.settings.theme");
  });

  it("accepts line halving, pauses, the comfort check, slips, large mode and look-to-light, and rejects bad values", () => {
    const s = fresh();
    s.settings.bisect = true;
    s.settings.large = true;
    s.settings.input = "dwell";
    s.bisection = { lines: [{ x0: -10, x1: 10, u: 0, mark: 2 }, { x0: 0, x1: 20, u: 5, mark: null }], meanDevPct: 20, corrections: 2 };
    s.rest = { pauses: 2, pausedS: 31.5 };
    s.hand = { asked: 2, waitedS: 14.2 };
    s.comfort = "tired";
    s.near.possibleSlips = 1;
    s.near.events[0].slip = true;
    expect(reason(s)).toBe("ok");
    const cases: [(x: ReturnType<typeof fresh>) => void, string][] = [
      [(x) => { x.settings.input = "voice"; }, "session.settings.input"],
      [(x) => { x.settings.large = "yes"; }, "session.settings.large"],
      [(x) => { x.comfort = "great"; }, "session.comfort"],
      [(x) => { x.rest = { pauses: -1, pausedS: 0 }; }, "session.rest.pauses"],
      [(x) => { x.hand = { asked: 0, waitedS: 0 }; }, "session.hand.asked"],
      [(x) => { x.hand = { asked: 1, waitedS: "long" }; }, "session.hand.waitedS"],
      [(x) => { x.bisection = { lines: [{ x0: 5, x1: 1, u: 0, mark: null }], meanDevPct: null }; }, "session.bisection.lines[0].x1"],
      [(x) => { x.bisection = { lines: [], meanDevPct: null, corrections: -1 }; }, "session.bisection.corrections"],
      [(x) => { x.near.events[0].slip = "maybe"; }, "slip"],
      [(x) => { x.near.possibleSlips = 1.5; }, "session.near.possibleSlips"],
    ];
    for (const [mutate, where] of cases) {
      const t = fresh();
      mutate(t);
      expect(reason(t)).toContain(where);
    }
  });

  it("accepts the cue mode, the adaptive wait log and the sound check, and rejects bad values", () => {
    const s = fresh();
    s.settings.cueMode = "light";
    s.settings.adaptiveDelay = true;
    s.settings.bellVolume = "soft";
    s.settings.feedback = "simple";
    s.settings.hand = "R";
    s.near.events[0].hand = "L";
    s.near.hands = { left: 1, right: 0 };
    s.settings.preset = "dense";
    expect(reason(s)).toBe("ok");
    s.settings.preset = "challenge";
    s.cues.waits = [6, 4.5, 3.8];
    s.cues.delayEndS = 3.8;
    s.cues.firstHintS = 41.5;
    s.settings.alertTone = true;
    s.cues.centreTones = 0;
    s.near.cuedFinds = { left: 0, right: 0 };
    s.near.events[0].cued = true;
    s.soundCheck = { leftCorrect: 1, leftTotal: 3, rightCorrect: 3, rightTotal: 3, wrongSide: 1, missed: 1, suggested: "light" };
    expect(reason(s)).toBe("ok");
    const old = fresh();
    delete old.settings.cueMode;
    delete old.settings.adaptiveDelay;
    delete old.cues.waits;
    delete old.cues.delayEndS;
    expect(reason(old)).toBe("ok");
    const none = fresh();
    none.cues.firstHintS = null;   // no hint on the table
    expect(reason(none)).toBe("ok");
    const cases: [(x: ReturnType<typeof fresh>) => void, string][] = [
      [(x) => { x.settings.cueMode = "loud"; }, "session.settings.cueMode"],
      [(x) => { x.settings.adaptiveDelay = 1; }, "session.settings.adaptiveDelay"],
      [(x) => { x.settings.bellVolume = "max"; }, "session.settings.bellVolume"],
      [(x) => { x.settings.feedback = "video"; }, "session.settings.feedback"],
      [(x) => { x.settings.hand = "both"; }, "session.settings.hand"],
      [(x) => { x.near.events[0].hand = "both"; }, "hand"],
      [(x) => { x.near.hands = { left: -1, right: 0 }; }, "hands"],
      [(x) => { x.cues.waits = [6, -1]; }, "session.cues.waits"],
      [(x) => { x.cues.waits = "6"; }, "session.cues.waits"],
      [(x) => { x.cues.delayEndS = 99; }, "session.cues.delayEndS"],
      [(x) => { x.cues.firstHintS = -2; }, "session.cues.firstHintS"],
      [(x) => { x.cues.firstHintS = "soon"; }, "session.cues.firstHintS"],
      [(x) => { x.settings.alertTone = "yes"; }, "session.settings.alertTone"],
      [(x) => { x.cues.centreTones = x.cues.hint1 + 1; }, "session.cues.centreTones"],
      [(x) => { x.near.events[0].cued = 1; }, "cued"],
      [(x) => { x.near.cuedFinds = { left: x.near.leftHits + 1, right: 0 }; }, "session.near.cuedFinds.left"],
      [(x) => { x.near.cuedFinds = { left: 0, right: -1 }; }, "session.near.cuedFinds"],
      [(x) => { x.soundCheck = { leftCorrect: 4, leftTotal: 3, rightCorrect: 0, rightTotal: 3, wrongSide: 0, missed: 0, suggested: "both" }; }, "session.soundCheck.leftCorrect"],
      [(x) => { x.soundCheck = { leftCorrect: 1, leftTotal: 3, rightCorrect: 0, rightTotal: 3, wrongSide: 0, missed: 0, suggested: "loud" }; }, "session.soundCheck.suggested"],
      [(x) => { x.soundCheck = "passed"; }, "session.soundCheck"],
    ];
    for (const [mutate, where] of cases) {
      const t = fresh();
      mutate(t);
      expect(reason(t)).toContain(where);
    }
  });

  it("names the exact field that failed", () => {
    const s = fresh();
    s.near.events[0].yaw = 400;
    expect(reason(s)).toMatch(/^session\.near\.events\[0\]\.yaw: must be between -180 and 180/);
  });

  it.each([
    ["non-object", 42, /session: must be an object/],
    ["array", [], /session: must be an object/],
    ["null", null, /session: must be an object/],
  ])("rejects a %s session", (_, v, re) => {
    expect(reason(v)).toMatch(re);
  });

  it("rejects NaN and Infinity anywhere, even in unknown keys", () => {
    const a = fresh();
    a.near.egoAsym = Number.NaN;
    expect(reason(a)).toMatch(/finite/);
    const b = fresh();
    b.extra = { deep: [Number.POSITIVE_INFINITY] };
    expect(reason(b)).toMatch(/session\.extra\.deep\[0\]: must be a finite number/);
  });

  it("rejects deep nesting and very wide objects", () => {
    const a = fresh();
    a.x = { a: { b: { c: { d: { e: { f: { g: 1 } } } } } } };
    expect(reason(a)).toMatch(/nested too deeply/);
    const b = fresh();
    b.wide = Object.fromEntries(Array.from({ length: 41 }, (_, i) => ["k" + i, i]));
    expect(reason(b)).toMatch(/too many keys/);
  });

  it("rejects bad settings", () => {
    for (const [k, v] of [["beamStart", 4], ["beamStart", 1.5], ["drift", "yes"], ["hintDelayS", -1], ["seed", -3]] as const) {
      const s = fresh();
      s.settings[k] = v;
      expect(reason(s), `${k}=${v}`).not.toBe("ok");
    }
  });

  it("rejects bad items", () => {
    const mutations: ((it: J) => void)[] = [
      (it) => (it.kind = "broken"),
      (it) => (it.chip = "M"),
      (it) => (it.side = "C"),
      (it) => (it.id = -1),
      (it) => (it.x = 9999),
    ];
    for (const m of mutations) {
      const s = fresh();
      m(s.near.items[0]);
      expect(reason(s)).toMatch(/session\.near\.items\[0\]/);
    }
  });

  it("rejects out-of-range head and cue numbers", () => {
    const a = fresh();
    a.head.pctTimeLeft = 1.5;
    expect(reason(a)).toMatch(/pctTimeLeft/);
    const b = fresh();
    b.cues.hint1 = 2.5;
    expect(reason(b)).toMatch(/whole number/);
  });

  it("accepts a missing attention map (older Lens builds) and rejects a malformed one", () => {
    const old = fresh();
    delete old.head.attention;
    expect(() => validateSession(old)).not.toThrow();
    for (const bad of ["warm", [], new Array(33).fill(0), [0.5, 1.2], [0.5, Number.NaN], [-0.1]]) {
      const a = fresh();
      a.head.attention = bad;
      expect(reason(a)).toMatch(/session\.head\.attention/);
    }
  });

  it("rejects a malformed timeByColumnS", () => {
    const a = fresh();
    a.near.timeByColumnS = [1, 2];
    expect(reason(a)).toMatch(/3 numbers or nulls/);
    const b = fresh();
    b.near.timeByColumnS = [1, -2, 3];
    expect(reason(b)).toMatch(/timeByColumnS\[1\]/);
  });
});

describe("input cleaners", () => {
  it("validDeviceId wants exactly 32 lowercase hex", () => {
    expect(validDeviceId("0123456789abcdef0123456789abcdef")).toBe(true);
    expect(validDeviceId("0123456789ABCDEF0123456789ABCDEF")).toBe(false);
    expect(validDeviceId("0123")).toBe(false);
    expect(validDeviceId(123)).toBe(false);
  });

  it("cleanName trims, collapses spaces and caps at 40", () => {
    expect(cleanName("  Papa  ")).toBe("Papa");
    // Invisible and direction-flipping characters are refused; real scripts and emoji are fine.
    expect(cleanName("\u202Eevil\u202C")).toBeNull();
    expect(cleanName("Pa\u200Bpa")).toBeNull();
    expect(cleanName("पापा 🪔")).toBe("पापा 🪔");
    expect(cleanName("Ramesh \n  Bhai")).toBe("Ramesh Bhai");
    expect(cleanName("पापा")).toBe("पापा");
    expect(cleanName("")).toBeNull();
    expect(cleanName("x".repeat(41))).toBeNull();
    expect(cleanName("a\u0007b")).toBeNull();
    expect(cleanName(7)).toBeNull();
  });

  it("cleanNote keeps line breaks, caps at 1000, drops control characters", () => {
    expect(cleanNote("Line one\r\nLine two")).toBe("Line one\nLine two");
    expect(cleanNote("   ")).toBeNull();
    expect(cleanNote("x".repeat(1001))).toBeNull();
    expect(cleanNote("ok\u0000")).toBeNull();
    expect(cleanNote(null)).toBeNull();
  });
});

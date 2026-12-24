// Line halving, pause and rest, the comfort check, possible slips, large mode and look-to-light:
// the features that make a short session safer and its numbers easier to trust.
import { describe, expect, it } from "vitest";
import { BISECT_LINES, BISECT_MAX_CM, BISECT_MIN_CM, bisectResult, deviationPct, planBisection } from "../../Assets/Scripts/Core/Bisect";
import { briefOf, chooseNext, suggestNext } from "../../Assets/Scripts/Core/Next";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { BREAK_AFTER_S, DWELL_S, LARGE_SCALE, NEAR_FIELD, PRESETS, withDefaults } from "../../Assets/Scripts/Core/PurnaTypes";
import { SLIP_CM, SLIP_S } from "../../Assets/Scripts/Core/Metrics";
import { runPlayer } from "./bench";

const ISO = "2026-12-03T10:00:00.000Z";

describe("line halving", () => {
  it("plans five lines inside the table, shifted left, centre and right, the same for the same seed", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const lines = planBisection(seed);
      expect(lines).toHaveLength(BISECT_LINES);
      expect(planBisection(seed)).toEqual(lines);
      const half = NEAR_FIELD.width / 2 - NEAR_FIELD.marginCm;
      const mids = lines.map((l) => (l.x0 + l.x1) / 2);
      for (const l of lines) {
        expect(l.x0).toBeGreaterThanOrEqual(-half - 1e-9);
        expect(l.x1).toBeLessThanOrEqual(half + 1e-9);
        expect(l.x1 - l.x0).toBeGreaterThanOrEqual(BISECT_MIN_CM - 0.11);
        expect(l.x1 - l.x0).toBeLessThanOrEqual(BISECT_MAX_CM + 0.11);
        expect(Math.abs(l.u)).toBeLessThan(NEAR_FIELD.depth / 2);
        expect(l.mark).toBeNull();
      }
      expect(Math.min(...mids)).toBeLessThan(-4);
      expect(Math.max(...mids)).toBeGreaterThan(4);
    }
  });

  it("scores deviation as a share of half the line, positive to the right", () => {
    expect(deviationPct({ x0: -10, x1: 10 }, 0)).toBe(0);
    expect(deviationPct({ x0: -10, x1: 10 }, 2)).toBe(20);
    expect(deviationPct({ x0: 0, x1: 20 }, 7)).toBe(-30);
    const r = bisectResult([
      { x0: -10, x1: 10, u: 0, mark: 2 },
      { x0: 0, x1: 20, u: 5, mark: 12 },
      { x0: -20, x1: 0, u: -5, mark: null },
    ]);
    expect(r.meanDevPct).toBe(20);
    expect(bisectResult([{ x0: -10, x1: 10, u: 0, mark: null }]).meanDevPct).toBeNull();
  });

  it("runs before the table, takes a mark per line, then moves on; the report and summary carry it", () => {
    const e = new PurnaEngine({ bisect: true, seed: 3 });
    expect(e.start(0).phase).toBe("bisect");
    expect(e.tick(0.5, 0).bisectLine).toBe(0);
    const lines = e.bisectLines();
    expect(e.pinch(1, e.items("near")[0].id, 0)).toBe("ignored"); // the table isn't live yet
    lines.forEach((l, i) => {
      const mid = (l.x0 + l.x1) / 2;
      expect(e.mark(1 + i, i, mid + (l.x1 - l.x0) * 0.1)).toBe("marked"); // 20% right each time
    });
    expect(e.tick(7, 0).phase).toBe("bisect"); // the last mark can still be corrected for 3 s
    expect(e.tick(8, 0).phase).toBe("near");
    expect(e.mark(8, 0, 0)).toBe("ignored");
    const r = e.report(ISO, "s_bisect");
    expect(r.settings.bisect).toBe(true);
    expect(r.bisection!.meanDevPct).toBe(20);
    expect(r.bisection!.lines.every((l) => l.mark !== null)).toBe(true);
    expect(r.bisection!.corrections).toBe(0);
    expect(r.summary).toMatch(/Marked line middles 20% to the right\.$/);
  });

  it("lets a mark be moved or taken back, and counts each correction", () => {
    const e = new PurnaEngine({ bisect: true, seed: 3 });
    e.start(0);
    const lines = e.bisectLines();
    const mid = (i: number) => (lines[i].x0 + lines[i].x1) / 2;
    expect(e.undoMark(0.5)).toBe(-1); // nothing to take back yet
    e.mark(1, 0, mid(0) + 5); // misplaced
    expect(e.tick(1.5, 0).bisectLine).toBe(1);
    expect(e.mark(2, 0, mid(0))).toBe("marked"); // marked again: moved, not a second mark
    expect(e.bisectLines()[0].mark).toBe(Math.round(mid(0) * 10) / 10);
    e.mark(3, 1, mid(1) + 3);
    expect(e.undoMark(4)).toBe(1); // the latest mark comes off, and line 2 is current again
    expect(e.bisectLines()[1].mark).toBeNull();
    expect(e.tick(4.5, 0).bisectLine).toBe(1);
    for (let i = 1; i < lines.length; i++) e.mark(4 + i, i, mid(i));
    expect(e.tick(9.9, 0).phase).toBe("bisect");
    e.pause(9.9);
    expect(e.mark(10, 2, 0)).toBe("ignored"); // not while paused
    expect(e.undoMark(10)).toBe(-1);
    e.resume(10);
    expect(e.undoMark(10.5)).toBe(lines.length - 1); // even the last one, during the grace
    e.mark(11, lines.length - 1, mid(lines.length - 1));
    expect(e.tick(14, 0).phase).toBe("near");
    expect(e.undoMark(14.5)).toBe(-1);
    const b = e.report(ISO, "s_fix").bisection!;
    expect(b.corrections).toBe(3);
    expect(Math.abs(b.meanDevPct!)).toBeLessThan(1); // only the corrected marks count
  });

  it("times out after bisectS seconds and goes on to the table", () => {
    const e = new PurnaEngine({ bisect: true, bisectS: 10 });
    e.start(0);
    e.mark(1, 0, 0);
    expect(e.tick(9.9, 0).phase).toBe("bisect");
    expect(e.tick(10, 0).phase).toBe("near");
    expect(e.report(ISO, "s_bt").bisection!.lines.filter((l) => l.mark === null)).toHaveLength(4);
  });

  it("is absent when off", () => {
    const e = new PurnaEngine();
    e.start(0);
    const r = e.report(ISO, "s_nob");
    expect(r.bisection).toBeUndefined();
    expect(e.bisectLines()).toEqual([]);
  });
});

describe("pause and rest", () => {
  it("stops the clock: no hints, no timeout and no pinches while paused, and the pause is reported", () => {
    const e = new PurnaEngine({ hintDelayS: 4, nearS: 20 });
    e.start(0);
    expect(e.pause(1).paused).toBe(true);
    for (let t = 1; t < 60; t += 0.5) {
      const f = e.tick(t, 0);
      expect(f.cue).toBe("none");
      expect(f.phase).toBe("near");
      expect(f.paused).toBe(true);
    }
    expect(e.pinch(30, e.items("near")[0].id, 0)).toBe("ignored");
    expect(e.resume(61).paused).toBe(false);
    // One second had passed before the pause, so the first hint comes 3 s after resuming.
    let first = -1;
    for (let t = 61.1; t < 70 && first < 0; t += 0.1) if (e.tick(t, 0).cue === "hint1") first = t;
    expect(first).toBeGreaterThan(63.9);
    expect(first).toBeLessThan(64.3);
    // And the table times out 20 active seconds after it started, not 20 clock seconds.
    expect(e.tick(78, 0).phase).toBe("near");
    expect(e.tick(80.1, 0).phase).toBe("replay");
    const r = e.report(ISO, "s_rest");
    expect(r.rest).toEqual({ pauses: 1, pausedS: 60 });
    expect(r.durationS).toBe(20);                                    // the frame came a little late; the round is as long as it may be
  });

  it("pinch times skip the pause, a second pause() is ignored, and finish() while paused still works", () => {
    const e = new PurnaEngine();
    e.start(0);
    e.pause(2);
    e.pause(3);
    e.resume(12);
    const id = e.items("near").find((i) => i.kind === "whole")!.id;
    expect(e.pinch(13, id, 0)).toBe("lit");
    e.pause(14);
    e.finish(20);
    const r = e.report(ISO, "s_rest2");
    expect(r.near.events[0].t).toBeCloseTo(3, 5);
    expect(r.rest!.pauses).toBe(2);
    expect(r.near.endedBy).toBe("finish");
  });

  it("suggests a break once this sitting's practice passes 10 minutes", () => {
    expect(BREAK_AFTER_S).toBe(600);
    const e = new PurnaEngine({ priorActiveS: 560, nearS: 120 });
    e.start(0);
    expect(e.tick(30, 0).breakDue).toBe(false);
    expect(e.tick(41, 0).breakDue).toBe(true);
    const f = new PurnaEngine();
    f.start(0);
    expect(f.tick(80, 0).breakDue).toBe(false);
  });
});

describe("comfort check", () => {
  it("is saved in the report only when answered, and only with a known answer", () => {
    const e = new PurnaEngine();
    e.start(0);
    e.finish(5);
    expect(e.report(ISO, "s_c0").comfort).toBeUndefined();
    e.setComfort("pizza" as never);
    expect(e.report(ISO, "s_c1").comfort).toBeUndefined();
    e.setComfort("tired");
    expect(e.report(ISO, "s_c2").comfort).toBe("tired");
  });

  it("dizzy last time → rest first and Easy; tired → the same level; the therapist's plan still wins, with a warning", () => {
    const base = briefOf(runPlayer("healthy", 4));
    const dizzy = { ...base, preset: "hard" as const, comfort: "dizzy" as const };
    const n = suggestNext([dizzy, base, base]);
    expect(n).toMatchObject({ preset: "easy", change: "easier" });
    expect(n.reason).toBe("Felt dizzy last time. Rest first, then try Easy.");
    const t = suggestNext([{ ...base, preset: "standard", hintDelayS: 6, comfort: "tired" }, base]);
    expect(t).toMatchObject({ preset: "standard", hintDelayS: 6, change: "same" });
    const p = chooseNext([dizzy], { preset: "standard", hintDelayS: 6, setAt: ISO });
    expect(p.change).toBe("therapist");
    expect(p.reason).toMatch(/Felt dizzy last time: rest first\.$/);
  });
});

describe("possible slips", () => {
  it("flags a chipped item pinched within a second of, and next to, the item lit just before", () => {
    // Find a whole and a chipped item close together, and one far apart.
    let found = false;
    for (let seed = 1; seed < 200 && !found; seed++) {
      const e = new PurnaEngine({ seed });
      const items = e.items("near");
      const pair = items.flatMap((w) => items.map((c) => [w, c] as const)).find(
        ([w, c]) => w.kind === "whole" && c.kind === "chipped" && Math.hypot(w.x - c.x, w.u - c.u) <= SLIP_CM,
      );
      const far = pair && items.find((c) => c.kind === "chipped" && Math.hypot(pair[0].x - c.x, pair[0].u - c.u) > SLIP_CM + 5);
      if (!pair || !far) continue;
      found = true;
      e.start(0);
      e.pinch(1, pair[0].id, 0);
      e.pinch(1 + SLIP_S * 0.6, pair[1].id, 0); // quick and close: possible slip
      const w2 = items.find((i) => i.kind === "whole" && i.id !== pair[0].id)!;
      e.pinch(3, w2.id, 0);
      e.pinch(3.4, far.id, 0); // quick but far: an attention error
      const r = e.report(ISO, "s_slip");
      expect(r.near.possibleSlips).toBe(1);
      expect(r.near.events.filter((x) => x.slip)).toHaveLength(1);
      expect(r.near.events.find((x) => x.slip)!.id).toBe(pair[1].id);
      expect(r.near.fpChipLeft + r.near.fpChipRight).toBe(2); // still counted; the therapist decides
    }
    expect(found).toBe(true);
  });

  it("a slow chipped pinch next to a lit one is not a slip", () => {
    const e = new PurnaEngine({ seed: 11 });
    const items = e.items("near");
    const w = items.find((i) => i.kind === "whole")!;
    const c = items.filter((i) => i.kind === "chipped").sort((a, b) => Math.hypot(a.x - w.x, a.u - w.u) - Math.hypot(b.x - w.x, b.u - w.u))[0];
    e.start(0);
    e.pinch(1, w.id, 0);
    e.pinch(1 + SLIP_S + 0.5, c.id, 0);
    expect(e.report(ISO, "s_slow").near.possibleSlips).toBe(0);
  });
});

describe("large mode and look to light", () => {
  it("makes items bigger and still lays out every level on every seed tested", () => {
    for (const preset of ["easy", "standard", "hard"] as const) {
      for (let seed = 1; seed <= 150; seed++) {
        const e = new PurnaEngine({ preset, seed, large: true });
        expect(e.nearSizeCm).toBeCloseTo(PRESETS[preset].nearSizeCm * LARGE_SCALE, 5);
        expect(e.items("near")).toHaveLength(PRESETS[preset].near * 2);
      }
    }
    expect(new PurnaEngine().nearSizeCm).toBe(6);
  });

  it("records the input mode; look-to-light uses a fixed hold time", () => {
    expect(DWELL_S).toBe(1.5);
    expect(withDefaults({ input: "dwell" }).input).toBe("dwell");
    expect(withDefaults({ input: "telepathy" as never }).input).toBe("pinch");
    const e = new PurnaEngine({ input: "dwell", large: true });
    e.start(0);
    expect(e.report(ISO, "s_dw").settings).toMatchObject({ input: "dwell", large: true });
  });
});

// How the table moves, on a screen and in a headset: calm enough for anyone, and still at all for those who ask for less.
import { describe, expect, it } from "vitest";
import { catching, hintLight, rocking } from "@/components/purna/table/motion";

const over = (seconds: number, f: (t: number) => number) => Array.from({ length: Math.round(seconds * 60) }, (_, i) => f(i / 60));
/** How often a value turns from rising to falling or back, ignoring wobbles smaller than a hundredth. */
function turns(v: number[]): number {
  let n = 0, way = 0, from = v[0];
  for (const x of v) { if (Math.abs(x - from) < 0.01) continue; const w = Math.sign(x - from); if (way && w !== way) n++; way = w; from = x; }
  return n;
}

describe("the hint", () => {
  it("is one slow swell that comes in and goes back: never a flash", () => {
    for (const cue of ["hint1", "hint2"] as const) expect(turns(over(3, (t) => hintLight(cue, t, 0, false).beam)), cue).toBeLessThanOrEqual(1);
  });
  it("reaches further the second time, and past the middle", () => {
    const first = hintLight("hint1", 0.7, 0, false), second = hintLight("hint2", 1.5, 0, false);
    expect(first.reach).toBeLessThan(0);
    expect(second.reach).toBeGreaterThan(0);
    expect(second.beam).toBeGreaterThan(first.beam);
  });
  it("adds to the steady light, which grows with the engine's level and is off at 0", () => {
    const steady = [0, 1, 2, 3].map((l) => hintLight("none", 0, l, false).beam);
    expect(steady[0]).toBe(0);
    expect([...steady].sort((a, b) => a - b)).toEqual(steady);
    expect(hintLight("hint1", 0.7, 3, false).beam).toBeGreaterThan(hintLight("hint1", 0.7, 0, false).beam);
  });
  it("stands still for people who asked for less motion", () => {
    expect(new Set(over(1.4, (t) => hintLight("hint1", t, 1, true).beam)).size).toBe(1);
  });
});

describe("a lamp", () => {
  it("catches with one flare and settles at 1", () => {
    expect(catching(0)).toBe(0);
    expect(turns(over(2, catching))).toBeLessThanOrEqual(1);
    expect(catching(2)).toBeCloseTo(1, 2);
  });
  it("rocks a little when it's a broken one, then is still", () => {
    expect(Math.max(...over(1, (t) => Math.abs(rocking(t))))).toBeLessThan(0.15);
    expect(rocking(-1)).toBe(0);
    expect(rocking(1)).toBe(0);
  });
});

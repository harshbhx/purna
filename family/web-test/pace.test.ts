// How the live table looks after itself on a device that can't keep up: softer, never too soft to see a broken edge,
// and still if even that's too much. Numbers are milliseconds between frames.
import { describe, expect, it } from "vitest";
import { Pace, SOFTEST } from "@/components/purna/table/pace";

/** A made-up device: a frame costs `fixed` ms, and `points` ms more at one point per pixel. How long it takes to settle, and where. */
function play(sharpest: number, fixed: number, points: number, seconds = 20) {
  const pace = new Pace(sharpest);
  let ms = 0, settled = 0, soft = pace.scale;
  while (ms < seconds * 1000 && !pace.still) {
    const cost = Math.max(16, fixed + points * pace.scale ** 2);
    ms += cost;
    if (pace.took(cost, pace.scale)) { settled = ms; soft = Math.min(soft, pace.scale); }
  }
  return { pace, settled, soft };
}

describe("on a device that keeps up", () => {
  it("draws as sharply as the screen can show, for good", () => {
    const { pace, settled } = play(2, 4, 3);
    expect(pace.scale).toBe(2);
    expect(pace.still).toBe(false);
    expect(settled).toBe(0);
  });
  it("shrugs off a hiccup, one at a time or two together", () => {
    const pace = new Pace(2);
    for (let i = 0; i < 600; i++) pace.took(i % 90 === 40 || i % 90 === 41 ? 260 : 16, pace.scale);
    expect(pace.scale).toBe(2);
  });
  it("isn't fooled by the first frame, which also builds the shaders, or by a page that was hidden", () => {
    const pace = new Pace(2);
    for (const gap of [900, 700, 16, 16, 60_000, 16, 4000, 16]) pace.took(gap, pace.scale);
    expect(pace.scale).toBe(2);
    expect(pace.still).toBe(false);
  });
});

describe("on a device that doesn't", () => {
  it("softens the picture until it moves well", () => {
    const { pace } = play(2, 8, 18);
    expect(pace.scale).toBeLessThan(2);
    expect(8 + 18 * pace.scale ** 2).toBeLessThan(46);
    expect(pace.still).toBe(false);
  });
  it("gets there in a couple of seconds, however slow it starts", () => {
    for (const [fixed, points] of [[10, 25], [15, 60], [20, 120], [20, 200]]) expect(play(2, fixed, points).settled, `${fixed}+${points}`).toBeLessThan(4000);
  });
  it("never goes softer than a broken edge can be seen at, and holds the flames still instead", () => {
    const { pace, soft, settled } = play(2, 60, 140);
    expect(soft).toBe(SOFTEST);
    expect(pace.still).toBe(true);
    expect(settled).toBeLessThan(5000);
  });
  it("steps down from what's on the screen now, not from a sharpness a big screen never had", () => {
    const pace = new Pace(2);
    for (let i = 0; i < 40 && pace.scale === 2; i++) pace.took(90, 1.2);
    expect(pace.scale).toBeLessThan(1.2);
  });
  it("stays still once it is", () => {
    const { pace } = play(1, 200, 100);
    expect(pace.still).toBe(true);
    expect(pace.took(900, pace.scale)).toBe(false);
  });
});

// Turning the head in front of the camera, as numbers: no camera, no page.
import { describe, expect, it } from "vitest";
import { HeadTurn, REACH, yawFor, type Face } from "@/lib/look";

const face = (yaw: number, left = 0, up = 0, sure = 1): Face => ({ sure, yaw, left, up });
/** Feeds a head that does `f(t)` from `from` to `to` seconds, thirty pictures a second. */
function run(h: HeadTurn, from: number, to: number, f: (t: number) => Face) {
  for (let t = from; t < to; t += 1 / 30) h.see(f(t), t);
}
/** Someone who has just sat down, with the camera a little to one side: it sees their face turned 6 degrees. */
function seated(calm = false) {
  const h = new HeadTurn(calm);
  run(h, 0, 1.5, () => face(6, 0.2, 0.1));
  return h;
}

describe("looking around by turning the head", () => {
  it("starts from the way they're facing, wherever the camera stands", () => {
    const h = seated();
    expect(h.seen(1.5)).toBe(true);
    expect(h.cx).toBeCloseTo(0, 1);
    expect(h.lean.map((v) => Math.abs(Math.round(v)))).toEqual([0, 0]);
  });

  it("shows nothing until a face has been in view for a moment", () => {
    const h = new HeadTurn(false);
    run(h, 0, 0.3, () => face(20));
    expect(h.ready).toBe(false);
    expect(h.cx).toBe(0);
  });

  it("reaches the end of the table with about a 15 degree turn, to the side they turned to, and no further", () => {
    for (const way of [1, -1]) {
      const h = seated();
      run(h, 1.5, 2.6, () => face(6 + 15 * way));
      expect(h.cx * -way).toBeGreaterThan(REACH - 1);                 // left of the middle is negative; a turn to the left is positive
      run(h, 2.6, 3.4, () => face(6 + 50 * way));
      expect(Math.abs(h.cx)).toBeLessThanOrEqual(REACH);
      expect(Math.sign(yawFor(h.cx))).toBe(way);
    }
  });

  it("follows within a quarter of a second", () => {
    const h = seated();
    run(h, 1.5, 1.75, () => face(16, 0.2, 0.1));
    expect(h.cx).toBeLessThan(-0.6 * 14.5);
  });

  it("holds still while they do, though the camera's angle trembles", () => {
    const h = seated(), seen: number[] = [];
    let n = 7;
    const tremble = () => { n = (n * 1103515245 + 12345) % 2147483648; return (n / 2147483648 - 0.5) * 1.2; }; // several times what the tracker's own angle does
    for (let t = 1.5; t < 6; t += 1 / 30) { h.see(face(6 + tremble(), 0.2, 0.1), t); if (t > 2) seen.push(h.cx); }
    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(0.9);
  });

  it("keeps the view where it was when the face is lost, and goes on when it's back", () => {
    const h = seated();
    run(h, 1.5, 2.5, () => face(14, 0.2, 0.1));
    const at = h.cx;
    run(h, 2.5, 3, () => face(0, 0, 0, 0.2));
    expect(h.seen(3)).toBe(true);                                     // a blink of the tracker is nothing to say anything about
    run(h, 3, 4.5, () => face(0, 0, 0, 0.1));
    expect(h.seen(4.5)).toBe(false);
    expect(h.cx).toBe(at);
    run(h, 4.5, 5.5, () => face(6, 0.2, 0.1));
    expect(h.seen(5.5)).toBe(true);
    expect(h.cx).toBeCloseTo(0, 0);
  });

  it("can be moved by hand too, and the head goes on from there", () => {
    const h = seated();
    h.shift(-7);
    run(h, 1.5, 2.5, () => face(6, 0.2, 0.1));
    expect(h.cx).toBeCloseTo(-7, 0);
    h.shift(-100);
    expect(h.cx).toBe(-REACH);
    h.shift(5);                                                       // no dead travel after pushing past the end
    expect(h.cx).toBeCloseTo(-REACH + 5, 1);
    h.straighten();
    expect(h.cx).toBeCloseTo(0, 0);
  });

  it("still reaches the far end by head after the view was moved the other way by hand", () => {
    const h = seated();
    h.shift(-REACH);
    run(h, 1.5, 4, () => face(6 - 20));
    expect(h.cx).toBeGreaterThan(REACH - 1);
  });

  it("moves the eyes with the head, a little, and not at all for people who asked for less motion", () => {
    const h = seated();
    run(h, 1.5, 3, () => face(6, 0.4, 0.3));                          // moved to their left, and sat up
    expect(h.lean[0]).toBeLessThan(-3);
    expect(h.lean[1]).toBeGreaterThan(2);
    run(h, 3, 5, () => face(6, 3, 3));
    expect(h.lean[0]).toBeGreaterThanOrEqual(-9);
    expect(h.lean[1]).toBeLessThanOrEqual(6);
    const calm = seated(true);
    run(calm, 1.5, 3, () => face(16, 0.4, 0.3));
    expect(calm.lean).toEqual([0, 0]);
    expect(calm.cx).toBeLessThan(-9);                                 // the turn itself is theirs, so it still counts
  });

  it("says when they're turning, so a hint of neglect doesn't pull the view back meanwhile", () => {
    const h = seated();
    expect(h.moving).toBe(false);
    run(h, 1.5, 1.8, (t) => face(6 + (t - 1.5) * 40, 0.2, 0.1));
    expect(h.moving).toBe(true);
    run(h, 1.8, 3, () => face(18, 0.2, 0.1));
    expect(h.moving).toBe(false);
  });
});

// Turning the head in front of the camera, as numbers: no camera, no page.
import { describe, expect, it } from "vitest";
import { HeadTurn, REACH, Share, yawFor, type Face } from "@/lib/look";

const face = (yaw: number, left = 0, up = 0, sure = 1, size = 0.17): Face => ({ sure, yaw, left, up, size });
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

  it("doesn't take a head on its way somewhere for one that looks straight ahead", () => {
    const h = new HeadTurn(false), turning = (t: number) => face(t < 1 ? 20 : Math.max(0, 20 - (t - 1) * 25), 0.1, 0);
    run(h, 0.6, 1.9, turning);                                        // found while they turn back from the side
    expect(h.ready).toBe(false);
    run(h, 1.9, 3, turning);
    expect(h.ready).toBe(true);
    expect(Math.abs(h.cx)).toBeLessThan(1.5);
    run(h, 3, 4, () => face(10, 0.1, 0));
    expect(h.cx).toBeLessThan(-9);
    const restless = new HeadTurn(false);                             // but it doesn't wait for ever
    run(restless, 0, 4, (t) => face(12 * Math.sin(t * 3)));
    expect(restless.ready).toBe(true);
  });

  it("stands nearly still in a shaking hand, where every look is a little off", () => {
    // What a phone held at arm's length did on the bench: five shakes a second, eight looks. A face that has just moved in the picture reads as turned.
    const h = new HeadTurn(false), seen: number[] = [];
    for (let i = 0; i < 60; i++) { const t = i * 0.13, x = 0.09 * Math.sin(t * 29); h.see(face(1.5 * Math.sin(t * 29) + (i % 5 === 4 ? 13 : 0), i % 5 === 4 ? x + 0.16 : x, 0, 1, 0.29), t); if (t > 3) seen.push(h.cx); }
    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThan(6.5);
  });

  it("stays with the person it began with: a helper who leans in doesn't turn the table", () => {
    const h = seated();
    run(h, 1.5, 2.5, () => face(14, 0.2, 0.1));
    const at = h.cx;
    expect(at).toBeLessThan(-8);
    // They look right away and are lost; the only face left is beside them, nearer to the camera, and turned the other way.
    run(h, 2.5, 3.2, () => face(0, 0, 0, 0));
    run(h, 3.2, 3.6, () => face(-22, 0.75, 0.2, 1, 0.3));
    expect(h.ready).toBe(false);                                      // the page keeps the view where it is
    expect(h.cx).toBe(at);
    run(h, 3.6, 5, () => face(-22, 0.75, 0.2, 1, 0.3));               // nobody else comes: then this is who plays, and this is straight ahead
    expect(h.ready).toBe(true);
    h.shift(at - h.cx);
    run(h, 5, 5.5, () => face(-22, 0.75, 0.2, 1, 0.3));
    expect(h.cx).toBeCloseTo(at, 0);
    run(h, 5.5, 7, () => face(-36, 0.72, 0.2, 1, 0.3));
    expect(h.cx).toBeGreaterThan(at + 8);
  });

  it("goes on with the same person after a moment away, from the same straight ahead", () => {
    const h = seated();
    run(h, 1.5, 2.5, () => face(6 + 35, 0.2, 0.1));                   // so far round that the tracker loses them
    run(h, 2.5, 4.5, () => face(0, 0, 0, 0));
    run(h, 4.5, 5.6, () => face(6, 0.35, 0.05));                      // back, and sitting a little to one side
    expect(h.ready).toBe(true);
    expect(Math.abs(h.cx)).toBeLessThan(1);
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
    const glide = (t: number) => Math.min(1, (t - 1.5) / 0.5);
    run(h, 1.5, 3, (t) => face(6, 0.2 + 0.2 * glide(t), 0.1 + 0.2 * glide(t)));   // moved to their left, and sat up
    expect(h.lean[0]).toBeLessThan(-3);
    expect(h.lean[1]).toBeGreaterThan(2);
    run(h, 3, 5, (t) => face(6, 0.4 + 1.3 * Math.min(1, t - 3), 0.3 + 1.3 * Math.min(1, t - 3)));
    expect(h.lean[0]).toBeGreaterThanOrEqual(-9);
    expect(h.lean[1]).toBeLessThanOrEqual(6);
    const calm = seated(true);
    run(calm, 1.5, 3, (t) => face(16, 0.2 + 0.2 * glide(t), 0.1 + 0.2 * glide(t)));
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

describe("sharing one graphics chip", () => {
  /** Draws `n` frames, each `gap(rest)` ms after the last. */
  const draw = (s: Share, n: number, gap: (rest: number) => number) => { for (let i = 0; i < n; i++) s.took(gap(s.rest)); return s.rest; };

  it("leaves the tracker alone where the table is smooth, and a hiccup is nothing", () => {
    const s = new Share();
    expect(draw(s, 600, () => 16.7)).toBe(16);
    s.took(180);
    expect(draw(s, 60, () => 16.7)).toBe(16);
  });

  it("slows the tracker down until the table is smooth, never below eight looks a second, and lets it go faster later", () => {
    const s = new Share(), phone = (rest: number) => 14 + 900 / (rest + 30);   // the more often it looks, the longer every frame takes
    expect(phone(s.rest)).toBeGreaterThan(30);
    const rest = draw(s, 400, phone);
    expect(rest).toBeGreaterThan(16);
    expect(phone(rest)).toBeLessThan(31);
    expect(draw(new Share(), 600, () => 60)).toBeLessThanOrEqual(110);
    expect(draw(s, 1500, () => 16)).toBe(16);
  });
});

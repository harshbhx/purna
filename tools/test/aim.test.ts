// Which thing on the table a hand means when it points from afar (Core/Aim): on every kind of table, from a hand beside the chest
// and from one in the lap, with a degree of wobble.
import { describe, expect, it } from "vitest";
import { aside, Meant, meetsBall, type Spot } from "../../Assets/Scripts/Core/Aim";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Preset } from "../../Assets/Scripts/Core/PurnaTypes";

const at = (x: number, y: number, z: number): Spot => ({ x, y, z }), O = at(0, 0, 0), AHEAD = at(0, 0, -1);

describe("a ray and a ball", () => {
  it("how far it is, and nothing beside it or behind", () => {
    expect(meetsBall(O, AHEAD, 0, 0, -50, 4)).toBeCloseTo(46);
    expect(meetsBall(O, AHEAD, 3, 0, -50, 4)).toBeGreaterThan(46);
    expect(meetsBall(O, AHEAD, 5, 0, -50, 4)).toBe(-1);
    expect(meetsBall(O, AHEAD, 0, 0, 50, 4)).toBe(-1);
  });
  it("how far to the side a point lies, for how far away it is", () => {
    expect(aside(O, AHEAD, 3, 0, -30)).toBeCloseTo(0.1, 9);
    expect(aside(O, AHEAD, 3, 0, 30)).toBe(Infinity);
  });
});

describe("the thing that's meant", () => {
  it("is the one the ray passes closest to, and not a nearer one it only brushes", () => {
    const m = new Meant();
    m.try("near", O, AHEAD, 4, 0, -40, 5);
    expect(m.id).toBe("near");
    m.try("aimed at", O, AHEAD, 0.4, 0, -80, 5);
    expect([m.id, Math.round(m.far)]).toEqual(["aimed at", 75]);
    m.try("missed", O, AHEAD, 9, 0, -30, 5);
    expect(m.id).toBe("aimed at");
    m.again();
    expect([m.id, m.far]).toEqual(["", Infinity]);
  });

  interface Ball { id: string; x: number; y: number; z: number; r: number }
  /** How many of the whole ones light when a hand points at each. `below`: how far the table is under the eyes; `hand`: where
   *  the hand is (cm, from the eyes). */
  function share(preset: Preset, below: number, hand: Spot, pick: (d: Spot, all: Ball[]) => string): number {
    let seed = 7, good = 0, all = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, wobble = () => (rnd() + rnd() + rnd() - 1.5) * 2 * Math.tan(Math.PI / 180);
    for (let s = 1; s <= 24; s++) {
      const items = new PurnaEngine({ preset, seed: s }).items("near"), balls = items.map((i) => ({ id: String(i.id), x: i.x, y: -below + 1.2, z: -65 + i.u, r: i.sizeCm / 2 + 1.2 }));
      items.forEach((it, i) => {
        if (it.kind !== "whole") return;
        const b = balls[i], far = Math.hypot(b.x - hand.x, b.y - hand.y, b.z - hand.z), to = [b.x - hand.x, b.y - hand.y, b.z - hand.z].map((v) => v + wobble() * far), l = Math.hypot(to[0], to[1], to[2]);
        all++;
        if (pick(at(to[0] / l, to[1] / l, to[2] / l), balls) === b.id) good++;
      });
    }
    return good / all;
  }
  const CHEST = at(17, -20, -30), meant = (hand: Spot) => (d: Spot, all: Ball[]) => { const m = new Meant(); for (const b of all) m.try(b.id, hand, d, b.x, b.y, b.z, b.r); return m.id; };
  const first = (hand: Spot) => (d: Spot, all: Ball[]) => { let best = Infinity, id = ""; for (const b of all) { const f = meetsBall(hand, d, b.x, b.y, b.z, b.r); if (f >= 0 && f < best) { best = f; id = b.id; } } return id; };

  // 30 cm: the evening room's table, and one set in the air. 45 cm: a real one, from a chair. On the hardest level things stand
  // so close that a degree of wobble is a third of the way to the next.
  it.each([["easy", 30, 0.95], ["standard", 30, 0.95], ["hard", 30, 0.95], ["dense", 30, 0.9], ["easy", 45, 0.98], ["standard", 45, 0.98], ["dense", 45, 0.95]] as [Preset, number, number][])("so a hand lights the lamp it's aimed at: %s, a table %i cm below the eyes", (preset, below, least) => {
    expect(share(preset, below, CHEST, meant(CHEST))).toBeGreaterThan(least);
  });
  it("which the first one it meets wouldn't be, on a table that high", () => expect(share("standard", 30, CHEST, first(CHEST))).toBeLessThan(0.6));
});

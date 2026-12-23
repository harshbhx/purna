import { describe, expect, it } from "vitest";
import { roundFlower, sideAngles } from "../../Assets/Scripts/Core/Flower";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { Item, PRESETS, Preset } from "../../Assets/Scripts/Core/PurnaTypes";
import { flowerOf } from "../../family/web/src/lib/flower";

const thing = (id: number, x: number, u: number, kind: Item["kind"] = "whole") => ({ id, x, u, kind });

describe("a round as a flower", () => {
  it("has one petal for each whole one, in its own direction, and none for the broken ones", () => {
    const f = roundFlower([thing(1, -20, 0), thing(2, 20, -20), thing(3, 20, 20), thing(4, -5, 3, "chipped")], [2]);
    expect(f.map((p) => [p.id, p.side, p.angle])).toEqual([[2, "R", 45], [3, "R", 135], [1, "L", 270]]);
    expect(f.map((p) => p.found)).toEqual([true, false, false]);
  });
  it("keeps the order they were found in", () => {
    const f = roundFlower([thing(1, -20, 0), thing(2, 20, -20), thing(3, 20, 20)], [3, 1]);
    const at = Object.fromEntries(f.map((p) => [p.id, p.at]));
    expect(at).toEqual({ 1: 1, 2: -1, 3: 0 });
  });
  it("never puts a petal on the middle line, so each one is plainly left or right", () => {
    for (let n = 1; n <= 12; n++) for (const side of ["L", "R"] as const) for (const a of sideAngles(n, side)) {
      expect(a % 180).not.toBe(0);
      expect(a < 180 ? "R" : "L").toBe(side);
    }
  });
  it("is empty for an empty table", () => { expect(roundFlower([], [])).toEqual([]); });
  it("is the same flower as on the website, for every level", () => {
    for (const preset of Object.keys(PRESETS) as Preset[]) for (let seed = 1; seed <= 5; seed++) {
      const items = new PurnaEngine({ preset, seed }).items("near"), lit = items.filter((i, k) => i.kind === "whole" && k % 3 !== 0).map((i) => i.id).reverse();
      const here = roundFlower(items, lit), there = flowerOf({ near: { items, events: lit.map((id) => ({ id, r: "lit" })) } });
      expect(here.map(({ angle, side, found, at }) => ({ angle, side, found, at }))).toEqual(there);
    }
  });
});

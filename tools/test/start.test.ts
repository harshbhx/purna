// Where the search started (Azouvi et al., 2002): typical searchers start on the left, neglect searchers on the right.
import { describe, expect, it } from "vitest";
import { searchStart, thirdOf } from "../../Assets/Scripts/Core/Metrics";
import { NEAR_FIELD, usableX } from "../../Assets/Scripts/Core/PurnaTypes";
import { runPlayer } from "./bench";

describe("search start", () => {
  const ux = usableX(NEAR_FIELD);
  it("is the normalised x of the first diya lit, ignoring chipped pinches before it", () => {
    const items = [{ id: 1, x: ux.min }, { id: 2, x: ux.max }, { id: 3, x: (ux.min + ux.max) / 2 }];
    expect(searchStart(NEAR_FIELD, items, [{ id: 2, r: "chipped" }, { id: 1, r: "lit" }])).toBe(-1);
    expect(searchStart(NEAR_FIELD, items, [{ id: 2, r: "lit" }])).toBe(1);
    expect(searchStart(NEAR_FIELD, items, [{ id: 3, r: "lit" }])).toBe(0);
    expect(searchStart(NEAR_FIELD, items, [])).toBeNull();
    expect(searchStart(NEAR_FIELD, items, [{ id: 9, r: "lit" }])).toBeNull();
  });
  it("names the third", () => {
    expect([thirdOf(-0.9), thirdOf(0), thirdOf(0.5)]).toEqual(["left", "middle", "right"]);
  });
  it("bench (simulated): typical and hemianopia searchers start on the left, neglect searchers on the right", () => {
    const start = (p: Parameters<typeof runPlayer>[0], s: number) => {
      const r = runPlayer(p, s);
      return searchStart(NEAR_FIELD, r.near.items, r.near.events)!;
    };
    const mean = (p: Parameters<typeof runPlayer>[0]) => {
      let m = 0;
      for (let s = 1; s <= 50; s++) m += start(p, s);
      return m / 50;
    };
    let rightStarts = 0;
    for (let s = 1; s <= 50; s++) rightStarts += start("leftNeglect", s) > 0 ? 1 : 0;
    expect(mean("healthy")).toBeLessThan(-0.4); // starts in the left third on average
    expect(mean("leftHemianopia")).toBeLessThan(-0.4); // a field cut alone doesn't move the start
    expect(mean("leftNeglect")).toBeGreaterThan(0.2); // starts on the right
    expect(rightStarts).toBeGreaterThanOrEqual(35); // in most sessions
    expect(mean("rightNeglect")).toBeLessThan(-0.2); // mirrored
  });
});

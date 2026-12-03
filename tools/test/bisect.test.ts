import { describe, expect, it } from "vitest";
import { BISECT_LINES, BISECT_MAX_CM, BISECT_MIN_CM, planBisection } from "../../Assets/Scripts/Core/Bisect";
import { NEAR_FIELD } from "../../Assets/Scripts/Core/PurnaTypes";

// A line-bisection researcher's advice: with five lines, report the mean deviation only; centre the lines on
// average in the workspace; prefer longer lines.
describe("line halving layout", () => {
  const half = NEAR_FIELD.width / 2 - NEAR_FIELD.marginCm;
  for (let seed = 0; seed < 300; seed++) {
    const lines = planBisection(seed * 7919 + 1);
    if (seed < 3) {
      it(`seed ${seed}: five long lines`, () => {
        expect(lines).toHaveLength(BISECT_LINES);
        for (const l of lines) {
          expect(l.x1 - l.x0).toBeGreaterThanOrEqual(BISECT_MIN_CM - 0.11);
          expect(l.x1 - l.x0).toBeLessThanOrEqual(BISECT_MAX_CM + 0.11);
        }
      });
    }
  }
  it("centres every set on the table, keeps every line on it, and still varies where lines sit", () => {
    for (let seed = 0; seed < 300; seed++) {
      const lines = planBisection(seed * 7919 + 1);
      let mean = 0;
      for (const l of lines) {
        expect(l.x0).toBeGreaterThanOrEqual(-half - 1e-9);
        expect(l.x1).toBeLessThanOrEqual(half + 1e-9);
        expect(l.x1 - l.x0).toBeGreaterThanOrEqual(BISECT_MIN_CM - 0.11);
        mean += (l.x0 + l.x1) / 2 / lines.length;
      }
      expect(Math.abs(mean)).toBeLessThan(0.06);
      const mids = lines.map((l) => (l.x0 + l.x1) / 2);
      expect(Math.max(...mids) - Math.min(...mids)).toBeGreaterThan(10);
    }
  });
  it("is deterministic for a seed", () => {
    expect(planBisection(42)).toEqual(planBisection(42));
  });
});

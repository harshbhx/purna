import { describe, expect, it } from "vitest";
import { HOLD_S, Hold, Target, offBy } from "../../Assets/Scripts/Core/Look";

const eye = { x: 0, y: 0, z: 0 };
const at = (key: string, x: number, y: number, z = -100, half = 5): Target => ({ key, x, y, z, halfW: half, halfH: half });
const toward = (x: number, y: number, z = -100) => { const l = Math.sqrt(x * x + y * y + z * z); return { x: x / l, y: y / l, z: z / l }; };
/** Looks one way for a while, at 30 frames a second. */
const look = (h: Hold, dir: { x: number; y: number; z: number }, targets: Target[], seconds: number) => {
  let fired = 0;
  for (let t = 0; t < seconds - 1e-9; t += 1 / 30) if (h.update(1 / 30, eye, dir, targets, HOLD_S)) fired++;
  return fired;
};

describe("look and hold", () => {
  it("measures how far a look passes from something, in its own half-sizes", () => {
    expect(offBy(eye, toward(0, 0), at("a", 0, 0))).toBeCloseTo(0, 6);
    expect(offBy(eye, toward(5, 0), at("a", 0, 0))).toBeCloseTo(1, 1);
    expect(offBy(eye, toward(0, 10), at("a", 0, 0))).toBeCloseTo(2, 1);
    expect(offBy(eye, toward(0, 0, 100), at("a", 0, 0))).toBe(Infinity);
  });
  it("counts as a pinch once, after two seconds, and not again until the head has moved away", () => {
    const h = new Hold(), t = [at("start", 0, 0)];
    expect(look(h, toward(0, 0), t, 1.9)).toBe(0);
    expect(h.progress).toBeGreaterThan(0.9);
    expect(look(h, toward(0, 0), t, 0.3)).toBe(1);
    expect(look(h, toward(0, 0), t, 5)).toBe(0);
    look(h, toward(40, 0), t, 0.1);
    expect(look(h, toward(0, 0), t, 2.2)).toBe(1);
  });
  it("forgives a shaky head, but lets go when the look moves off", () => {
    const h = new Hold(), t = [at("start", 0, 0)];
    look(h, toward(0, 0), t, 1);
    const held = h.progress;
    look(h, toward(6, 0), t, 0.2); // just past the edge
    expect(h.progress).toBeGreaterThan(held);
    look(h, toward(9, 0), t, 0.1);
    expect([h.key, h.progress]).toEqual([null, 0]);
  });
  it("starts again on something else, and takes the nearer of two", () => {
    const h = new Hold(), t = [at("one", -6, 0), at("two", 6, 0)];
    look(h, toward(-4, 0), t, 1);
    expect(h.key).toBe("one");
    look(h, toward(5, 0), t, 0.1);
    expect(h.key).toBe("two");
    expect(h.progress).toBeLessThan(0.1);
    h.clear();
    expect([h.key, h.progress]).toEqual([null, 0]);
  });
  it("does nothing with nothing to look at", () => { expect(look(new Hold(), toward(0, 0), [], 5)).toBe(0); });
});

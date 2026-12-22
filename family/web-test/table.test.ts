// The live table's geometry: where the lamps fall on the screen, and what a missing piece does to a lamp. The drawing
// itself needs WebGL2, so it runs in real Chrome in e2e/play.spec.ts.
import { describe, expect, it } from "vitest";
import { camera, project, VIEW_CM } from "@/components/purna/table/camera";
import { shape } from "@/components/purna/table/shapes";

const WIDE = 1440 / 860, TALL = 390 / 844, FROM_ABOVE = 41 / 29;
const x = (aspect: number, cx: number, at: number, z = 0) => project(camera(aspect, cx).vp, at, 0, z).x;

describe("where you sit", () => {
  it("sees as much of the table at once as the glasses do, and no more on any screen", () => {
    for (const a of [WIDE, TALL]) {
      const c = camera(a, 0);
      expect(Math.abs(x(a, 0, VIEW_CM / 2))).toBeLessThanOrEqual(1);
      expect(Math.abs(x(a, 0, VIEW_CM / 2))).toBeGreaterThan(0.93 * c.window);
      expect(x(a, 0, 0)).toBeCloseTo(0, 5);
    }
    // A wide screen could show more; the window tells the drawing where to darken it.
    expect(camera(WIDE, 0).window).toBeLessThan(1);
    expect(camera(TALL, 0).window).toBeCloseTo(1, 5);
  });

  it("brings the left of the table to the middle when you look left, and keeps left on the left", () => {
    expect(Math.abs(x(WIDE, -20, -20))).toBeLessThan(0.02);
    expect(x(WIDE, 0, -20)).toBeLessThan(-0.6);
    expect(x(WIDE, -20, 20)).toBeGreaterThan(1);
    for (const cx of [-20, 0, 20]) expect(x(WIDE, cx, -5)).toBeLessThan(x(WIDE, cx, 5));
  });

  it("holds the whole table from above, the near edge at the bottom", () => {
    const c = camera(FROM_ABOVE, -12, 1);                 // wherever you were looking when the round ended
    for (const [px, pz] of [[-35, -22.5], [35, -22.5], [-35, 22.5], [35, 22.5]]) {
      const p = project(c.vp, px, 0, pz);
      expect(Math.abs(p.x)).toBeLessThan(0.95);
      expect(Math.abs(p.y)).toBeLessThan(0.95);
    }
    expect(project(c.vp, 0, 0, 22).y).toBeLessThan(project(c.vp, 0, 0, -22).y);
  });

  it("undoes itself: a point on the screen comes back to the same place on the table", () => {
    const c = camera(WIDE, 7), p = project(c.vp, 9, 0, -4), at = (z: number) => {
      const m = c.inverse, v = [p.x, p.y, z, 1], o = [0, 1, 2, 3].map((r) => v.reduce((s, q, k) => s + q * m[k * 4 + r], 0));
      return o.slice(0, 3).map((q) => q / o[3]);
    };
    const a = at(-1), b = at(1), t = a[1] / (a[1] - b[1]);
    expect(a[0] + (b[0] - a[0]) * t).toBeCloseTo(9, 2);
    expect(a[2] + (b[2] - a[2]) * t).toBeCloseTo(-4, 2);
  });
});

describe("what stands on the table", () => {
  /** How far the object reaches to each side and up, and how much of it there is. */
  const size = (theme: "lamps" | "cups" | "apples", gap: "L" | "R" | null) => {
    const { data, index } = shape(theme, gap);
    let left = 0, right = 0, top = 0, area = 0;
    for (let i = 0; i < data.length; i += 8) { left = Math.min(left, data[i]); right = Math.max(right, data[i]); top = Math.max(top, data[i + 1]); }
    const v = (k: number) => [data[k * 8], data[k * 8 + 1], data[k * 8 + 2]];
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [v(index[i]), v(index[i + 1]), v(index[i + 2])], u = b.map((q, k) => q - a[k]), w = c.map((q, k) => q - a[k]);
      area += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    }
    expect(data.length / 8).toBeLessThan(65536);           // the index is 16 bits
    expect(data.every(Number.isFinite)).toBe(true);
    return { left: -left, right, top, area };
  };
  it("is the same left and right when whole, give or take the potter's hand, and one unit wide", () => {
    for (const theme of ["lamps", "cups", "apples"] as const) {
      const s = size(theme, null);
      expect(Math.abs(s.left - s.right)).toBeLessThan(0.025);
      expect(s.left + s.right).toBeGreaterThan(0.7);
      expect(s.left + s.right).toBeLessThan(1.05);
    }
  });
  it("has a real piece missing on the side it's broken on, and the other side untouched", () => {
    for (const theme of ["lamps", "cups", "apples"] as const) {
      const whole = size(theme, null), l = size(theme, "L"), r = size(theme, "R");
      expect(l.area, theme).toBeLessThan(whole.area);
      expect(l.right, theme).toBeCloseTo(whole.right, 1);
      expect(r.left, theme).toBeCloseTo(whole.left, 1);
      expect(l.left, theme).toBeLessThan(l.right);
      expect(r.right, theme).toBeLessThan(r.left);
    }
  });
});

// The live table's geometry: where the lamps fall on the screen, and what a missing piece does to a lamp. The drawing
// itself needs WebGL2, so it runs in real Chrome in e2e/play.spec.ts.
import { describe, expect, it } from "vitest";
import { camera, project, VIEW_CM } from "@/components/purna/table/camera";
import { reaches } from "@/components/purna/table/drawing";
import { TableScene } from "@/components/purna/table/scene";
import { outlineOf, shape } from "@/components/purna/table/shapes";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { THEMES, type Item, type Theme } from "../../Assets/Scripts/Core/PurnaTypes";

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

describe("a press counts where a thing is seen", () => {
  const COLS = 240;
  /** A small picture of the table that says who is seen where: the nearest of all that's drawn there, or -1. */
  function picture(items: Item[], theme: Theme, vp: Float32Array, rows: number): Int16Array {
    const who = new Int16Array(COLS * rows).fill(-1), near = new Float32Array(COLS * rows).fill(Infinity);
    items.forEach((it, i) => {
      const { data, index } = shape(theme, it.kind === "whole" ? null : it.chip), p: number[] = [];
      for (let o = 0; o < data.length; o += 8) { const q = project(vp, it.x + data[o] * it.sizeCm, data[o + 1] * it.sizeCm, it.u + data[o + 2] * it.sizeCm); p.push(((q.x + 1) / 2) * COLS - 0.5, ((1 - q.y) / 2) * rows - 0.5, q.w); }
      for (let t = 0; t < index.length; t += 3) {
        const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], area = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]);
        for (let y = Math.max(0, Math.ceil(Math.min(p[a + 1], p[b + 1], p[c + 1]))); y <= Math.min(rows - 1, Math.max(p[a + 1], p[b + 1], p[c + 1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(p[a], p[b], p[c]))); x <= Math.min(COLS - 1, Math.max(p[a], p[b], p[c])); x++) {
          const e = ((p[b] - x) * (p[c + 1] - y) - (p[c] - x) * (p[b + 1] - y)) / area, f = ((p[c] - x) * (p[a + 1] - y) - (p[a] - x) * (p[c + 1] - y)) / area, w = e * p[a + 2] + f * p[b + 2] + (1 - e - f) * p[c + 2];
          if (e >= 0 && f >= 0 && e + f <= 1 && w < near[y * COLS + x]) { near[y * COLS + x] = w; who[y * COLS + x] = i; }
        }
      }
    });
    return who;
  }

  it.each(THEMES)("%s: the one that's seen under the finger, also where a tall one stands in front of another", (theme) => {
    let seen = 0, right = 0, nothing = 0;
    for (const [aspect, large, cx] of [[WIDE, true, 0], [WIDE, false, -14], [TALL, true, 7]] as const) {
      const rows = Math.round(COLS / aspect), items = new PurnaEngine({ seed: 7, preset: "dense", large }).items("near"), cam = camera(aspect, cx), who = picture(items, theme, cam.vp, rows);
      const scene = { canvas: { width: COLS, height: rows }, items, cam, outline: outlineOf(shape(theme, null)) };
      for (let y = 0; y < rows; y += 3) for (let x = 0; x < COLS; x += 3) {
        const one = who[y * COLS + x];
        if (one < 0) continue;
        const got = TableScene.prototype.at.call(scene as never, ((x + 0.5) / COLS) * 2 - 1, 1 - ((y + 0.5) / rows) * 2);
        seen++;
        if (got === one) right++; else if (got < 0) nothing++;
      }
    }
    expect(seen).toBeGreaterThan(1500);
    expect(nothing).toBe(0);                                         // it was 5 to 8 in 100 of the apples, and 10 to 20 picked another one
    expect(right / seen).toBeGreaterThan(0.97);
  });
});

describe("the simple drawing", () => {
  it("gives each one a place of its own to be pressed: as wide as it is at least, and never over its neighbour's", () => {
    let narrow = 0, over = 0, wide = 0;
    for (const preset of ["easy", "standard", "hard", "dense"] as const) for (const large of [false, true]) for (let seed = 1; seed <= 25; seed++) {
      const items = new PurnaEngine({ seed, preset, large }).items("near"), r = reaches(items);
      items.forEach((a, i) => {
        if (r[i] < a.sizeCm / 2) narrow++;
        if (r[i] > a.sizeCm / 2 + 1) wide++;                          // a finger's width more, where there's room
        items.forEach((b, k) => { if (k > i && r[i] + r[k] > Math.hypot(a.x - b.x, a.u - b.u) + 1e-9) over++; });
      });
    }
    expect([narrow, over]).toEqual([0, 0]);
    expect(wide).toBeGreaterThan(500);
  });
});

describe("what the graphics card is given", () => {
  it("never changes the size of what it's drawing from, however many lamps are lit or noticed", () => {
    // Chrome 115 went on with the size before, and left out whole lamps: only their shadow lay on the wood. A pretend card notes every filling.
    const sizes = new Map<unknown, number>(), again: string[] = [], over: string[] = [];
    let bound: unknown = null;
    const does: Record<string, unknown> = {
      getExtension: () => ({}), getShaderParameter: () => true, getProgramParameter: () => true, getInternalformatParameter: () => new Int32Array([4]), getParameter: () => 2048,
      createBuffer: () => ({}), createVertexArray: () => ({}), createTexture: () => ({}), createFramebuffer: () => ({}), createRenderbuffer: () => ({}), createProgram: () => ({}), createShader: () => ({}), getUniformLocation: () => ({}),
      bindBuffer: (_: number, b: unknown) => { bound = b; },
      bufferData: (_: number, d: number | ArrayBufferView) => { if (sizes.has(bound)) again.push("filled anew"); sizes.set(bound, typeof d === "number" ? d : d.byteLength); },
      bufferSubData: (_: number, at: number, d: ArrayBufferView) => { if (at + d.byteLength > sizes.get(bound)!) over.push(`${at + d.byteLength} of ${sizes.get(bound)}`); },
    };
    const card = new Proxy(does, { get: (o, k: string) => o[k] ?? (/^[A-Z]/.test(k) ? k.length : () => {}) });
    const canvas = { width: 390, height: 780, getContext: () => card } as unknown as HTMLCanvasElement, scene = new TableScene(canvas);
    const items = new PurnaEngine({ seed: 3, preset: "dense" }).items("near");
    scene.place(items, "lamps");
    for (const lit of [0, 1, 2, 7, items.length]) for (const seen of [0, 0.5, 1]) {
      scene.draw({ cx: 0, above: 0, lit: items.map((_, i) => (i < lit ? 1 : 0)), seen: items.map((_, i) => (i % 3 ? 1 : seen)), beam: 0, reach: 0, t: 0 });
    }
    expect(again).toEqual([]);
    expect(over).toEqual([]);
  });
});

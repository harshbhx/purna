// The table on the home page: what lights when, worked out from the clock alone, and where a tap lands.
import { describe, expect, it } from "vitest";
import { catching, HINT_S, lampAt, STEP_S, TableClock, toPicture, WAIT_S } from "@/components/site/lamp-table/motion";
import type { Plate } from "@/components/site/lamp-table/stage";
import tall from "@/components/site/lamp-table/tall.json";
import wide from "@/components/site/lamp-table/wide.json";

const plates = [wide, tall] as unknown as Plate[];

describe("The pictures", () => {
  it("have one light per lamp after the moon and the hint, and dark lamps on the left to find", () => {
    for (const p of plates) {
      expect(p.layers.map((l) => l.name)).toEqual(["moon", "beam", ...p.lamps.map((_, i) => `l${String(i).padStart(2, "0")}`)]);
      expect(p.lamps.filter((l) => l.side === "L").length).toBe(p.lamps.length / 2);
      expect(p.lamps.every((l) => (l.side === "L") === l.x < 0.5)).toBe(true);
    }
    expect(wide.aspect).toBeGreaterThan(1.5);
    expect(tall.aspect).toBeLessThan(0.7);
  });
});

describe("The clock", () => {
  const lamps = plates[0].lamps, left = lamps.filter((l) => l.side === "L").length;
  const run = (c: TableClock, to: number, from = 0) => { for (let t = from; t <= to; t += 1 / 30) c.tick(t); };

  it("starts half lit, hints from the left after a quiet wait, then lights the left from the middle outward", () => {
    const c = new TableClock(lamps);
    run(c, WAIT_S - 0.2);
    expect([c.lit, c.mood(WAIT_S - 0.2)]).toEqual([lamps.length - left, "waiting"]);
    run(c, WAIT_S + 0.5, WAIT_S - 0.2);
    expect(c.mood(WAIT_S + 0.5)).toBe("hint");
    expect(c.frame(WAIT_S + 1).beam).toBeGreaterThan(0.2);
    expect(c.lit).toBe(lamps.length - left);                          // the hint never lights a lamp by itself
    const end = WAIT_S + HINT_S + left * STEP_S + 1;
    run(c, end, WAIT_S + 0.5);
    expect(c.mood(end)).toBe("whole");
    const order = lamps.map((l, i) => ({ x: l.x, at: c.litAt[i]! })).filter((l) => l.x < 0.5).sort((a, b) => a.at - b.at).map((l) => l.x);
    expect(order).toEqual([...order].sort((a, b) => b - a));
  });

  it("a tapped lamp lights at once and starts the quiet wait again", () => {
    const c = new TableClock(lamps), i = lamps.findIndex((l) => l.side === "L");
    run(c, 3);
    expect(c.tap(i, 3)).toBe(true);
    expect(c.tap(i, 3.1)).toBe(false);
    expect(c.tap(-1, 3.1)).toBe(false);
    run(c, 3 + WAIT_S - 0.2, 3);
    expect(c.mood(3 + WAIT_S - 0.2)).toBe("waiting");
  });

  it("with reduced motion nothing moves by itself, but a tap still lights a lamp", () => {
    const c = new TableClock(lamps, true);
    run(c, 60);
    expect(c.lit).toBe(lamps.length - left);
    expect(c.frame(60).lamps).toEqual(c.frame(61).lamps);
    expect(c.tap(lamps.findIndex((l) => l.side === "L"), 61)).toBe(true);
  });

  it("never flickers fast or hard: well under three changes a second (WCAG 2.3.1)", () => {
    const c = new TableClock(lamps);
    const x = Array.from({ length: 300 }, (_, k) => c.frame(1 + k / 30).lamps.at(-1)!);
    expect(Math.max(...x) - Math.min(...x)).toBeLessThan(0.13);
    let turns = 0;
    for (let k = 2; k < x.length; k++) if ((x[k] - x[k - 1]) * (x[k - 1] - x[k - 2]) < 0) turns++;
    expect(turns / 10).toBeLessThan(3);
    expect(catching(0)).toBe(0);
    expect(Math.max(...Array.from({ length: 100 }, (_, k) => catching(k / 30)))).toBeLessThan(1.35);
    expect(catching(3)).toBeCloseTo(1, 2);
  });
});

describe("Tapping", () => {
  it("finds the lamp under a point on screen, whatever the window's shape, and nothing on bare wood", () => {
    for (const p of plates) for (const [w, h] of [[1440, 900], [390, 844], [820, 1180], [2560, 1080]]) {
      p.lamps.forEach((l, i) => {
        // where that lamp shows on screen, "cover" fitted to the bottom centre
        const s = Math.max(w / p.aspect, h), px = l.cx * s * p.aspect - (s * p.aspect - w) / 2, py = (l.cy - l.h * 0.35) * s - (s - h);
        expect(lampAt(p.lamps, toPicture(px, py, w, h, p.aspect), p.aspect)).toBe(i);
      });
      expect(lampAt(p.lamps, { x: 0.5, y: 0.1 }, p.aspect)).toBe(-1);
    }
  });
});

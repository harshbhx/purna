// The film at the top of the home page: what's on screen when, and where the camera is (web/src/lib/story.ts).
import { describe, expect, it } from "vitest";
import { AFTER_DINNER, flowerAt, momentAt, scrollForAngle, shotAt } from "@/lib/story";

const steps = Array.from({ length: 501 }, (_, i) => i / 500);

describe("the film's timeline", () => {
  it("starts on the untouched picture with the first line, and ends on the open flower with the last", () => {
    expect(momentAt(0)).toEqual({ angle: 0, eaten: 0, pull: 0, veil: 0, bloom: 0, lines: [1, 0, 0, 0] });
    const end = momentAt(1);
    expect([end.angle, end.eaten, end.pull, end.veil, end.bloom]).toEqual([180, 8, 1, 0, 1]);
    expect(end.lines).toEqual([0, 0, 0, 1]);
  });
  it("only ever goes forwards: the plate turns, then he eats, then the camera leaves", () => {
    for (const k of ["angle", "eaten", "pull", "bloom"] as const) steps.slice(1).forEach((p, i) => expect(momentAt(p)[k], k).toBeGreaterThanOrEqual(momentAt(steps[i])[k]));
    for (const p of steps) { const m = momentAt(p); if (m.eaten > 0) expect(m.angle).toBe(180); if (m.pull > 0) expect(m.eaten).toBe(8); if (m.bloom > 0) expect(m.pull).toBe(1); }
  });
  it("never shows two lines on top of each other", () => {
    for (const p of steps) expect(momentAt(p).lines.filter((v) => v > 0.02).length, String(p)).toBeLessThanOrEqual(1);
  });
  it("has turned the plate and let him eat by the time the button stops", () => {
    const m = momentAt(AFTER_DINNER);
    expect(m.angle).toBe(180);
    expect(m.eaten).toBeGreaterThan(5);
    expect(m.lines[1]).toBe(1);
  });
  it("follows the hand: the scroll for an angle is where the plate has that angle", () => {
    for (const a of [0, 10, 45, 90, 137, 180]) expect(momentAt(scrollForAngle(a)).angle).toBeCloseTo(a, 5);
    expect(momentAt(scrollForAngle(-30)).angle).toBeCloseTo(0);
    expect(momentAt(scrollForAngle(300)).angle).toBeCloseTo(180);
  });
});

describe.each([["a laptop", 1440, 900], ["a wide screen", 2560, 1080], ["a phone", 390, 844], ["a small phone", 320, 568], ["a tablet on its side", 1024, 768]] as const)("the camera on %s", (_n, w, h) => {
  it("shows the whole plate at the start, clear of the words", () => {
    const s = shotAt(w, h, 0), r = 13.5 * s.s;
    expect(s.x - r).toBeGreaterThanOrEqual(-1);
    expect(s.x + r).toBeLessThanOrEqual(w + 1);
    expect(s.y + r).toBeLessThanOrEqual(h + 1);
    if (w > h) expect(s.x - r).toBeGreaterThan(w * 0.42); else expect(s.y - r).toBeGreaterThan(h * 0.38);
  });
  it("ends with the home filling the screen and the table in the middle", () => {
    const s = shotAt(w, h, 1);
    expect(s.x).toBeCloseTo(w / 2);
    expect(s.y - 46 * s.s).toBeCloseTo(h / 2);                 // the table's middle
    expect(s.x - 500 * s.s).toBeLessThanOrEqual(0);
    expect(s.x + 500 * s.s).toBeGreaterThanOrEqual(w);
    expect(s.y - 545 * s.s).toBeLessThanOrEqual(0);
    expect(s.y + 455 * s.s).toBeGreaterThanOrEqual(h);
  });
  it("opens the flower inside the screen", () => {
    const f = flowerAt(w, h, 1);
    expect(f.x + f.r).toBeLessThanOrEqual(w);
    expect(f.x - f.r).toBeGreaterThanOrEqual(0);
    expect(f.y + f.r).toBeLessThanOrEqual(h);
  });
});

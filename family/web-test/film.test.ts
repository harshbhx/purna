// The film at the top of the home page: what's on screen when, and where the camera is (web/src/lib/story.ts).
import { describe, expect, it } from "vitest";
import { AFTER_DINNER, clothAt, flowerAt, HOME, homeFor, momentAt, scrollForAngle, shotAt } from "@/lib/story";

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
  it("shows the whole home by daylight before the dark comes over his left side", () => {
    const back = steps.find((p) => momentAt(p).pull === 1)!, dark = steps.find((p) => momentAt(p).veil > 0)!, words = steps.find((p) => momentAt(p).lines[2] > 0)!;
    expect(dark).toBeGreaterThan(back);
    expect(words).toBeGreaterThan(dark);
    expect(steps.filter((p) => momentAt(p).veil === 1 && momentAt(p).lines[2] === 1).length / 500).toBeGreaterThan(0.09);      // and it stays long enough to read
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

// As they come out on these phones, with the browser's own bars in view: the least room there is.
describe.each([["the commonest Android phones", 360, 680], ["an iPhone 15", 393, 659], ["a large iPhone", 430, 739], ["an iPhone SE", 375, 553]] as const)("under the words, on %s", (_n, w, h) => {
  const seen = (top: number, bottom: number) => (Math.min(h, bottom) - top) / (bottom - top);
  it.each([["English", [346, 236, 287, 430]], ["French", [385, 236, 330, 470]]] as const)("nothing lies over them in %s", (_l, ends) => {
    const near = shotAt(w, h, 0, h, ends), r = 13.5 * near.s;
    expect(near.y - r).toBeGreaterThanOrEqual(ends[0] + 10);
    expect(seen(near.y - r, near.y + r)).toBeGreaterThanOrEqual(0.649);            // and most of his plate is in view
    expect(r * 2).toBeGreaterThanOrEqual(w * 0.5);
    const flower = flowerAt(w, h, 1, undefined, ends);
    expect(flower.y - flower.r).toBeGreaterThanOrEqual(ends[3] + 10);
    // The house stands under them too, unless his front door would be off the screen.
    const far = shotAt(w, h, 1, h, ends), top = far.y - 490 * far.s, door = far.y + 372 * far.s, home = HOME[homeFor(w, h)];
    if (door < h - 1) expect(top).toBeGreaterThanOrEqual(Math.min(ends[2], (home.up - 490) * far.s - 1)); else expect(door).toBeLessThanOrEqual(h + 1);
    expect(far.y).toBeGreaterThanOrEqual(shotAt(w, h, 1).y);
    expect(far.y - home.up * far.s).toBeLessThanOrEqual(0.01);                      // and the garden still reaches the top
  });
  it("leaves a screen with room as it was", () => { for (const pull of [0, 0.5, 1]) expect(shotAt(412, 915, pull, 915, [346, 236, 287, 430])).toEqual(shotAt(412, 915, pull)); });
});

describe.each([["a common phone", 740, 330], ["an iPhone SE", 667, 331], ["a large phone", 932, 380]] as const)("held sideways, on %s", (_n, w, h) => {
  it("the plate and the flower stand whole under the page's top bar, beside the words", () => {
    const near = shotAt(w, h, 0), r = 13.5 * near.s, flower = flowerAt(w, h, 1);
    for (const [x, y, half] of [[near.x, near.y, r], [flower.x, flower.y, flower.r]]) {
      expect(y - half).toBeGreaterThanOrEqual(w < 768 ? 73 : 85);
      expect(y + half).toBeLessThanOrEqual(h);
      expect(x - half).toBeGreaterThan(w * 0.5);
      expect(x + half).toBeLessThanOrEqual(w);
    }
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
  it("ends on the whole house, with its garden filling the screen", () => {
    const s = shotAt(w, h, 1), home = HOME[homeFor(w, h)];
    if (h > w) expect(s.x).toBeCloseTo(w / 2); else expect(s.x - 150 * s.s).toBeGreaterThan(w * 0.45);     // beside the words, the rug stays clear of them
    // The picture covers the screen, edge to edge.
    expect(s.x - home.left * s.s).toBeLessThanOrEqual(0.01);
    expect(s.x + (home.w - home.left) * s.s).toBeGreaterThanOrEqual(w - 0.01);
    expect(s.y - home.up * s.s).toBeLessThanOrEqual(0.01);
    expect(s.y + (home.h - home.up) * s.s).toBeGreaterThanOrEqual(h - 0.01);
    // The house itself reaches from 455 cm left of his plate to 455 right, and from 490 beyond it to 372 behind him.
    expect(s.x - 455 * s.s).toBeGreaterThanOrEqual(0);
    if (w < h * 2) { expect(s.y - 490 * s.s).toBeGreaterThanOrEqual(0); expect(s.y + 372 * s.s).toBeLessThanOrEqual(h); }
    if (h > w) expect(s.y - 490 * s.s).toBeGreaterThan(h * 0.3);          // on a phone the words are above the house
  });
  it("stays where it was when an address bar slides away, and covers the part that comes free", () => {
    const more = h + 76, near = shotAt(w, h, 0, more), far = shotAt(w, h, 1, more), home = HOME[homeFor(w, h)];
    expect(near).toEqual(shotAt(w, h, 0));
    expect(far.y - home.up * far.s).toBeLessThanOrEqual(0.01);
    expect(far.y + (home.h - home.up) * far.s).toBeGreaterThanOrEqual(more - 0.01);
  });
  it("lets the tablecloth grow from the table's own size until it covers every corner", () => {
    const far = shotAt(w, h, 1), a = clothAt(w, h, far, 0), z = clothAt(w, h, far, 0.5);
    expect(a.r).toBeCloseTo(77 * far.s);
    expect(z.full).toBe(true);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) expect(Math.hypot(x - z.x, y - z.y)).toBeLessThan(z.r);
  });
  it("opens the flower inside the screen", () => {
    const f = flowerAt(w, h, 1);
    expect(f.x + f.r).toBeLessThanOrEqual(w);
    expect(f.x - f.r).toBeGreaterThanOrEqual(0);
    expect(f.y + f.r).toBeLessThanOrEqual(h);
  });
});

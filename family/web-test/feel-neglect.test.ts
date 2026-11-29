import { describe, expect, it } from "vitest";
import { seenFraction, shadeGradient } from "@/lib/feel-neglect";

describe("feel neglect in the glasses view", () => {
  it("matches the Lens: off sees all, mild fades gently and never fully, strong is gone within 8 degrees", () => {
    expect(seenFraction(40, "off")).toBe(1);
    expect(seenFraction(-10, "mild")).toBe(1);
    expect(seenFraction(2, "mild")).toBe(1);
    expect(seenFraction(14.5, "mild")).toBeCloseTo(0.5, 5);
    expect(seenFraction(90, "mild")).toBe(0.15);
    expect(seenFraction(0, "strong")).toBe(1);
    expect(seenFraction(4, "strong")).toBeCloseTo(0.5, 5);
    expect(seenFraction(8, "strong")).toBe(0);
  });

  it("shades the neglected side softly, never as a black wall, and mirrors for the right side", () => {
    expect(shadeGradient("off", "L", 1000, 90)).toBe("none");
    const left = shadeGradient("mild", "L", 1000, 90);
    expect(left.startsWith("linear-gradient(90deg")).toBe(true);
    expect(shadeGradient("strong", "R", 1000, 90).startsWith("linear-gradient(270deg")).toBe(true);
    const alphas = [...left.matchAll(/\/ ([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(Math.max(...alphas)).toBeLessThan(0.5); // the room stays visible
    expect(alphas[alphas.length - 1]).toBe(0); // nothing is shaded at the centre of the view
    const px = [...left.matchAll(/\) (-?[\d.]+)px/g)].map((m) => Number(m[1]));
    expect(px.every((v, i) => i === 0 || v >= px[i - 1])).toBe(true); // stops run in order
    expect(px[px.length - 1]).toBeCloseTo(500 - 500 * Math.tan((2 * Math.PI) / 180), 1); // and end 2 degrees left of centre, as the Lens fades
  });
});

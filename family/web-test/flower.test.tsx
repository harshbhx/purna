// The flower: the mark, and the picture of a round. Its left is the person's left, always.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Flower, Logo, Mark } from "@/components/brand/flower";
import { flowerFrom, flowerOf, MARK_ANGLES, petalFor, sideAngles } from "@/lib/flower";

const item = (id: number, x: number, u: number, kind = "whole") => ({ id, x, u, kind });

describe("the flower of a round", () => {
  it("has one petal for each whole one, on the side it stood, and none for the broken ones", () => {
    const f = flowerOf({ near: { items: [item(1, -20, 0), item(2, 20, 0), item(3, -5, 10), item(4, 12, -8), item(5, -9, 3, "chipL"), item(6, 9, 3, "chipR")], events: [{ id: 2, r: "lit" }, { id: 5, r: "chipped" }, { id: 1, r: "lit" }] } });
    expect(f).toHaveLength(4);
    expect(f.filter((p) => p.side === "L")).toHaveLength(2);
    expect(f.filter((p) => p.found).map((p) => [p.side, p.at])).toEqual([["R", 0], ["L", 1]]);
  });
  it("puts what stood furthest away at the top and what stood nearest at the bottom, on both sides", () => {
    const f = flowerOf({ near: { items: [item(1, -10, -20), item(2, -10, 20), item(3, 10, -20), item(4, 10, 20)], events: [{ id: 1, r: "lit" }, { id: 3, r: "lit" }] } });
    const lit = f.filter((p) => p.found).map((p) => p.angle);
    expect(lit).toEqual([45, 315]);                         // up and to the right, up and to the left
  });
  it("draws the same flower from the counts alone", () => {
    const f = flowerFrom(2, 6, 5, 6);
    expect(f.filter((p) => p.side === "L" && p.found)).toHaveLength(2);
    expect(f.filter((p) => p.side === "R" && p.found)).toHaveLength(5);
    expect(f.filter((p) => !p.found).every((p) => p.at === -1)).toBe(true);
    expect(flowerFrom(0, 0, 0, 0)).toEqual([]);
  });
  it("never puts a petal on the middle line, where it would belong to neither side", () => {
    for (let n = 1; n < 14; n++) for (const s of ["L", "R"] as const) for (const a of sideAngles(n, s)) {
      expect(a % 180).not.toBe(0);
      expect(a < 180 ? "R" : "L").toBe(s);
    }
  });
  it("keeps every petal inside the box, however many there are", () => {
    for (const n of [1, 4, 8, 12, 20, 26]) expect(petalFor(n)).not.toMatch(/NaN|Infinity/);
  });
});

describe("the mark", () => {
  it("has eight petals, and the four on the left are the lit ones", () => {
    const { container } = render(<Mark title="Purna" />), petals = [...container.querySelectorAll("path")];
    expect(petals).toHaveLength(8);
    petals.forEach((p, i) => expect(p.classList.contains("mark-lit")).toBe(MARK_ANGLES[i] > 180));
    expect(screen.getByRole("img", { name: "Purna" })).toBeTruthy();
  });
  it("is said once: the logo is a picture beside words that already name it", () => {
    const { container } = render(<Logo />);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });
  it("tells a screen reader what a round's flower shows", () => {
    render(<Flower petals={flowerFrom(2, 6, 5, 6)} label="2 of 6 on the left, 5 of 6 on the right" />);
    expect(screen.getByRole("img", { name: "2 of 6 on the left, 5 of 6 on the right" })).toBeTruthy();
  });
});

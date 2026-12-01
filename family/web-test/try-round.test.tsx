import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { roundItems, TryRound } from "@/components/purna/try-round";

describe("try a round (the landing page's ten-second task)", () => {
  it("lays out six whole and six chipped lamps, three of each on either side, for any seed", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const items = roundItems(seed);
      expect(items).toHaveLength(12);
      for (const side of ["L", "R"] as const) {
        expect(items.filter((i) => i.side === side && i.kind === "whole")).toHaveLength(3);
        expect(items.filter((i) => i.side === side && i.kind === "chipped")).toHaveLength(3);
      }
      expect(items.every((i) => (i.side === "L" ? i.x < 0 : i.x > 0))).toBe(true);
      expect(new Set(items.map((i) => `${i.x},${i.u}`)).size).toBe(12);
    }
  });

  it("lighting every whole lamp gives the therapist's summary, worked out by the engine", () => {
    render(<TryRound seed={7} />);
    expect(screen.getByText("0 of 6 whole lamps lit")).toBeTruthy();
    const whole = () => screen.queryAllByRole("button", { name: "Whole lamp" });
    expect(whole()).toHaveLength(6);
    // Light them left to right.
    const order = roundItems(7).filter((i) => i.kind === "whole").sort((a, b) => a.x - b.x);
    for (let n = 0; n < 6; n++) fireEvent.click(whole().find((el) => el.querySelector(`[data-id="${order[n].id}"]`))!);
    const result = within(document.getElementById("try-result")!);
    expect(result.getByRole("heading", { level: 3 }).textContent).toMatch(/^You lit 6 of 6 whole lamps/);
    expect(result.getAllByText("3 of 3")).toHaveLength(2);
    expect(result.getByText(/^\+?0\.00, in the middle$/)).toBeTruthy();
    expect(result.getByText("on the left")).toBeTruthy(); // where the search began
    expect(result.getByRole("link", { name: /Play the full table/ }).getAttribute("href")).toBe("/play");
    expect(screen.getByText("Round finished.")).toBeTruthy();
  });

  it("stopping early with only the right side lit shows a search that sat to the right", () => {
    render(<TryRound seed={11} />);
    const right = roundItems(11).filter((i) => i.kind === "whole" && i.side === "R");
    const chipped = screen.getAllByRole("button", { name: /^Chipped lamp, gap on the/ });
    fireEvent.click(chipped[0]); // a chipped one is counted, and marked, but never lights
    for (const it of right) fireEvent.click(screen.getAllByRole("button", { name: "Whole lamp" }).find((el) => el.querySelector(`[data-id="${it.id}"]`))!);
    fireEvent.keyDown(screen.getAllByRole("button", { name: "Lit lamp" })[0], { key: "Enter" }); // a second press does nothing
    fireEvent.click(screen.getByRole("button", { name: "I'm done" }));
    const result = within(document.getElementById("try-result")!);
    expect(result.getByRole("heading", { level: 3 }).textContent).toMatch(/^You lit 3 of 6 whole lamps/);
    expect(result.getByText("0 of 3")).toBeTruthy();
    expect(result.getByText("3 of 3")).toBeTruthy();
    expect(result.getByText(/^\+0\.\d\d, to the right$/)).toBeTruthy();
    expect(result.getByText("1")).toBeTruthy(); // chipped lamps picked
    // Try again deals a fresh table.
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("0 of 6 whole lamps lit")).toBeTruthy();
    expect(screen.queryAllByRole("button", { name: "Whole lamp" })).toHaveLength(6);
  });
});

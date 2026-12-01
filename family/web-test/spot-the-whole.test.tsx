import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SpotTheWhole } from "@/components/purna/spot-the-whole";

describe("spot the whole one (practice before a session)", () => {
  it("explains the gap after a wrong pick and confirms a right one", () => {
    render(<SpotTheWhole theme="lamps" />);
    expect(screen.getByText("Try it first: which diya is whole?")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Chipped diya, gap on the left" }));
    expect(screen.getByRole("status").textContent).toContain("Not that one: a piece is missing on its left. Leave the chipped ones, and light only the whole diyas.");
    fireEvent.click(screen.getByRole("button", { name: "Whole diya" }));
    expect(screen.getByRole("status").textContent).toContain("Yes. Light every whole diya, and leave the chipped ones.");
    expect(screen.getByRole("button", { name: "Whole diya" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("swaps the sides and the gap between rounds, and speaks each theme's words", () => {
    render(<SpotTheWhole theme="apples" gap="R" />);
    const order = () => screen.getAllByRole("button").filter((b) => b.className === "spot-btn").map((b) => b.getAttribute("aria-label"));
    expect(order()).toEqual(["Bitten apple, bite on the right", "Whole apple"]);
    fireEvent.click(screen.getByRole("button", { name: "Whole apple" }));
    expect(screen.getByRole("status").textContent).toContain("Yes. Pick every whole apple, and leave the bitten ones.");
    fireEvent.click(screen.getByRole("button", { name: "Try another" }));
    expect(order()).toEqual(["Whole apple", "Bitten apple, bite on the right"]);
    fireEvent.click(screen.getByRole("button", { name: "Whole apple" }));
    fireEvent.click(screen.getByRole("button", { name: "Try another" }));
    expect(order()).toEqual(["Bitten apple, bite on the left", "Whole apple"]);
  });
});

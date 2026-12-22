import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Replay } from "@/components/purna/replay";
import { EarlierRound, LatestRound } from "@/components/purna/session-card";
import { SideBars } from "@/components/purna/side-bars";
import { TrendChart } from "@/components/purna/trend-chart";
import { toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = demoJson as unknown as SessionJson[];
const neglect = demo.find((s) => s.near.leftHits < s.near.leftTotal)!;

describe("Replay", () => {
  const n = neglect.near;
  it("draws found, missed and chipped diyas", () => {
    const { container } = render(<Replay session={neglect} animate={false} />);
    expect(container.querySelectorAll("circle.diya-lit")).toHaveLength(n.leftHits + n.rightHits);
    expect(container.querySelectorAll("circle.diya-dark")).toHaveLength(n.leftTotal - n.leftHits + n.rightTotal - n.rightHits);
    expect(container.querySelectorAll("path.diya-chip, path.diya-chip-lit")).toHaveLength(n.items.filter((i) => i.kind === "chipped").length);
  });
  it("numbers the finds 1..n along one thread, and describes itself", () => {
    const { container } = render(<Replay session={neglect} animate={false} />);
    const lit = n.events.filter((e) => e.r === "lit");
    expect([...container.querySelectorAll("text.order")].map((t) => t.textContent)).toEqual(lit.map((_, i) => String(i + 1)));
    expect(container.querySelector("polyline.thread")!.getAttribute("points")!.split(" ")).toHaveLength(lit.length);
    expect(container.querySelector("svg")!.getAttribute("aria-label")).toContain(`Missed: ${n.leftTotal - n.leftHits} on the left`);
  });
});

describe("TrendChart, SideBars and the round cards", () => {
  it("draws two labelled lines with a point per session", () => {
    const pts = demo.map((s) => ({ date: s.startedAt, left: s.near.leftHits / s.near.leftTotal, right: s.near.rightHits / s.near.rightTotal }));
    const { container } = render(<TrendChart points={pts} />);
    expect(container.querySelectorAll("polyline")).toHaveLength(2);
    expect(container.querySelectorAll("circle")).toHaveLength(pts.length * 2);
    const labels = [...container.querySelectorAll("text.chart-label")].map((t) => t.textContent);
    expect(labels.some((l) => l!.startsWith("Left "))).toBe(true);
    expect(container.querySelector("svg")!.getAttribute("aria-label")).toMatch(/^Over 9 rounds: found on the left went from \d+% to \d+%/);
  });
  it("bars carry their numbers as text and an accessible label", () => {
    render(<SideBars leftHits={3} leftTotal={6} rightHits={6} rightTotal={6} />);
    expect(screen.getByRole("img", { name: "Left: 3 of 6 found" })).toBeTruthy();
    expect(screen.getByText("3/6")).toBeTruthy();
  });
  it("the latest round says what was found in one plain sentence, and opens the search", () => {
    const onOpen = vi.fn(), c = toCard(neglect);
    const { rerender } = render(<LatestRound c={c} onOpen={onOpen} />);
    expect(screen.getByText(`Found ${c.leftHits} of ${c.leftTotal} on the left and ${c.rightHits} of ${c.rightTotal} on the right.`)).toBeTruthy();
    expect(screen.getByText(/hints?$/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/°|%/);                     // angles and percentages stay in the details
    fireEvent.click(screen.getByRole("button", { name: "See the search" }));
    expect(onOpen).toHaveBeenCalledOnce();
    rerender(<LatestRound c={{ ...c, leftHits: c.leftTotal, rightHits: c.rightTotal }} onOpen={onOpen} />);
    expect(screen.getByText("Found them all, on both sides.")).toBeTruthy();
  });
  it("an earlier round is one line that opens on click", () => {
    const onOpen = vi.fn();
    render(<EarlierRound c={{ ...toCard(neglect), comfort: "tired" }} onOpen={onOpen} />);
    const row = screen.getByRole("button", { name: /^Open the round from/ });
    expect(row.textContent).toContain(`Left ${neglect.near.leftHits}/${neglect.near.leftTotal}, right ${neglect.near.rightHits}/${neglect.near.rightTotal}`);
    expect(row.textContent).toContain("Felt tired");
    fireEvent.click(row);
    expect(onOpen).toHaveBeenCalledOnce();
  });
});

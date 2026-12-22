import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Replay } from "@/components/purna/replay";
import { TrendChart } from "@/components/purna/trend-chart";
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

describe("TrendChart", () => {
  it("draws two labelled lines with a point per session", () => {
    const pts = demo.map((s) => ({ date: s.startedAt, left: s.near.leftHits / s.near.leftTotal, right: s.near.rightHits / s.near.rightTotal }));
    const { container } = render(<TrendChart points={pts} />);
    expect(container.querySelectorAll("polyline")).toHaveLength(2);
    expect(container.querySelectorAll("circle")).toHaveLength(pts.length * 2);
    const labels = [...container.querySelectorAll("text.chart-label")].map((t) => t.textContent);
    expect(labels.some((l) => l!.startsWith("Left "))).toBe(true);
    expect(container.querySelector("svg")!.getAttribute("aria-label")).toMatch(/^Over 9 rounds: found on the left went from \d+% to \d+%/);
  });
});

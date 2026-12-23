// What the charts stand on: the usual ups and downs, where the time went, and context from published tests.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReferenceCard } from "@/components/purna/reference-card";
import { TrendChart } from "@/components/purna/trend-chart";
import { COC_REFERENCE, dayToDay, lookStats } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));

describe("dayToDay", () => {
  it("needs four sessions with left diyas", () => {
    expect(dayToDay([0.5, 0.6, 0.7])).toBeNull();
    expect(dayToDay([0.5, null, 0.6, null, 0.7])).toBeNull();
  });

  it("uses the median session-to-session change, so one lucky day doesn't widen the band", () => {
    // changes: 0.1, 0.1, 0.5, 0.1 → median 0.1
    expect(dayToDay([0.3, 0.4, 0.5, 1.0, 0.9])!.spread).toBeCloseTo(0.1, 10);
    // changes: 0.1, 0.2 , 0.3 → median 0.2 (odd count)
    expect(dayToDay([0.1, 0.2, 0.4, 0.7])!.spread).toBeCloseTo(0.2, 10);
  });

  it("centres the band on a rolling mean of up to three sessions, keeping gaps as gaps", () => {
    const b = dayToDay([0.3, 0.6, null, 0.9, 0.6])!;
    expect(b.centre[0]).toBeCloseTo(0.3);
    expect(b.centre[1]).toBeCloseTo(0.45);
    expect(b.centre[2]).toBeNull();
    expect(b.centre[3]).toBeCloseTo(0.75);
    expect(b.centre[4]).toBeCloseTo(0.75);
  });

  it("draws as a shaded polygon on the trend, only when given", () => {
    const pts = demo.slice().reverse().map((s) => ({ date: s.startedAt, left: s.near.leftHits / s.near.leftTotal, right: s.near.rightHits / s.near.rightTotal }));
    const { container, rerender } = render(<TrendChart points={pts} />);
    expect(container.querySelector("[data-band]")).toBeNull();
    rerender(<TrendChart points={pts} band={dayToDay(pts.map((p) => p.left))} />);
    expect(container.querySelector("[data-band]")!.getAttribute("points")!.split(" ")).toHaveLength(pts.length * 2);
  });
});

describe("lookStats", () => {
  it("compares the earliest and most recent sessions, three each at most", () => {
    const st = lookStats(demo)!;
    expect(st.k).toBe(3);
    const mean = (ss: SessionJson[], c: number) => ss.reduce((a, s) => a + (s.near.timeByColumnS[c] ?? 0), 0) / ss.length;
    expect(st.recent.cols[2]).toBeCloseTo(mean(demo.slice(0, 3), 2));
    expect(st.earlier!.timeLeft).toBeCloseTo(demo.slice(-3).reduce((a, s) => a + s.head.pctTimeLeft, 0) / 3);
  });

  it("ignores thirds with nothing found, and a single session has no 'earlier'", () => {
    const one = { ...demo[0], near: { ...demo[0].near, timeByColumnS: [null, 2, 3] } } as SessionJson;
    const st = lookStats([one])!;
    expect(st.earlier).toBeNull();
    expect(st.recent.cols).toEqual([null, 2, 3]);
    expect(lookStats([])).toBeNull();
  });
});

describe("ReferenceCard", () => {
  it("shows the published Bells Test reference as context, with its source, never as a verdict", () => {
    render(<ReferenceCard sessions={demo} />);
    expect(COC_REFERENCE).toBe(0.081);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Centre of Cancellation from −1, left, to +1, right. Latest 0.04, first 0.30. The dashed line at 0.081 is the Bells Test reference.");
    expect(screen.getByText(/Rorden & Karnath, 2010/)).toBeTruthy();
    expect(screen.getByText(/Bickerton et al., 2011/)).toBeTruthy();
    expect(screen.getByText(/Use a standard assessment to diagnose/)).toBeTruthy();
    expect(screen.getByText(/None of those limits carry over/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\bneglect detected\b|\bhas neglect\b|\bdiagnosed\b/i);
  });
});

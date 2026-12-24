// The search player on the therapist's page (components/clinic/search-player.tsx): two rounds on one clock, by pointer, by
// button, by key and in words.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RoundStrip, SearchPlayer } from "@/components/clinic/search-player";
import { exampleToday, type ExampleClinic } from "@/lib/clinic";
import { searchTime } from "@/lib/search-time";
import type { SessionJson } from "@/lib/types";
import clinicJson from "../web/public/demo/clinic.json";

const papa = exampleToday(clinicJson as unknown as ExampleClinic).people[0].sessions, latest = papa[0], first = papa[papa.length - 1];
function Page({ sessions = papa, also = first.sessionId as string | null }: { sessions?: SessionJson[]; also?: string | null }) {
  const [show, setShow] = useState(sessions[0].sessionId), [compare, setCompare] = useState(also);
  return <><RoundStrip sessions={sessions} show={show} compare={compare} onShow={setShow} onCompare={setCompare} /><SearchPlayer sessions={sessions} show={show} compare={compare} onShow={setShow} onCompare={setCompare} /></>;
}
const clock = () => document.getElementById("search-time") as HTMLInputElement, at = () => Number(clock().value), end = Math.max(searchTime(latest).length, searchTime(first).length);
const badges = (i: number) => document.querySelectorAll("figure")[i].querySelectorAll(".ct-badge").length;

describe("the search player", () => {
  it("opens at the end of both searches, the older one on the left, on the same seconds", () => {
    render(<Page />);
    expect(at()).toBeCloseTo(end, 0);
    const picks = Array.from(document.querySelectorAll<HTMLSelectElement>("figure select"));
    expect(picks.map((p) => [p.id, p.value])).toEqual([["compare-round", first.sessionId], ["show-round", latest.sessionId]]);
    expect([badges(0), badges(1)]).toEqual([first.near.leftHits + first.near.rightHits, latest.near.leftHits + latest.near.rightHits]);
    // Both score lines are there, and the words say how each search ended.
    expect(document.querySelectorAll(".cl-lane")).toHaveLength(4);
    expect(clock().getAttribute("aria-valuetext")).toMatch(/^\d+ seconds\. .+: Stopped by hand\. .+: Stopped by hand at 52 s$/);
  });

  it("has room for the five minutes of a check: a minute between the numbers under it", () => {
    const check = { ...latest, sessionId: "s_long", settings: { ...latest.settings, check: "A" as const }, near: { ...latest.near, endedBy: "timeout" as const } };
    render(<Page sessions={[check]} also={null} />);
    expect(clock().max).toBe("300");
    expect([...clock().parentElement!.querySelectorAll("[aria-hidden] > span")].map((x) => x.textContent)).toEqual(["0 s", "60", "120", "180", "240", "300 s"]);
  });

  it("goes a moment at a time with the buttons and the arrow keys, and to either end", () => {
    render(<Page also={null} />);
    const moments = searchTime(latest).moments;
    fireEvent.keyDown(clock(), { key: "Home" });
    expect([at(), badges(0)]).toEqual([0, 0]);
    expect(screen.getByRole("button", { name: "One step back" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "One step on" }));
    expect(at()).toBeCloseTo(moments[0].t, 1);
    expect(badges(0)).toBe(1);
    expect(clock().getAttribute("aria-valuetext")).toContain("Found number 1 (right");
    fireEvent.keyDown(clock(), { key: "ArrowRight" });
    expect(at()).toBeCloseTo(moments[1].t, 1);
    fireEvent.keyDown(clock(), { key: "ArrowLeft" });
    expect(at()).toBeCloseTo(moments[0].t, 1);
    fireEvent.keyDown(clock(), { key: "End" });
    expect(screen.getByRole("button", { name: "One step on" })).toHaveProperty("disabled", true);
  });

  it("drags to any second, and shows only what had been found by then", () => {
    render(<Page />);
    fireEvent.change(clock(), { target: { value: "10" } });
    const by10 = (s: SessionJson) => searchTime(s).moments.filter((m) => m.kind === "found" && m.t <= 10).length;
    expect([badges(0), badges(1)]).toEqual([by10(first), by10(latest)]);
    expect(document.querySelectorAll("figure .ct-missed")).toHaveLength(0);
    fireEvent.keyDown(clock(), { key: "End" });
    expect(document.querySelectorAll("figure .ct-missed")).toHaveLength(12 - badges(0) + 12 - badges(1));
  });

  it("shows a round picked by its flower or its date, alone or beside another", () => {
    render(<Page />);
    const flowers = screen.getByRole("group", { name: /^Every round, oldest first/ });
    expect(within(flowers).getAllByRole("button")).toHaveLength(papa.length);
    fireEvent.click(within(flowers).getAllByRole("button")[5]);
    expect((document.getElementById("show-round") as HTMLSelectElement).value).toBe(papa[papa.length - 6].sessionId);
    expect(within(flowers).getAllByRole("button")[5].getAttribute("aria-pressed")).toBe("true");
    expect(within(flowers).getByRole("button", { name: /^[\w ]+, \d of \d on the left, \d of \d on the right, shown beside it$/ })).toBe(within(flowers).getAllByRole("button")[0]);
    fireEvent.change(document.getElementById("compare-round")!, { target: { value: papa[1].sessionId } });
    // The newer of the two moves to the right.
    expect(Array.from(document.querySelectorAll("figure select")).map((s) => s.id)).toEqual(["show-round", "compare-round"]);
    fireEvent.click(screen.getByLabelText("Beside another round"));
    expect(document.querySelectorAll("figure")).toHaveLength(1);
    fireEvent.click(screen.getByLabelText("Beside another round"));
    expect((document.getElementById("compare-round") as HTMLSelectElement).value).toBe(first.sessionId);
  });

  it("says every moment in words, and any of them can be pressed", () => {
    render(<Page also={null} />);
    fireEvent.click(document.getElementById("search-steps")!);
    const steps = within(document.querySelector("ol")!).getAllByRole("button"), t = searchTime(latest);
    expect(steps).toHaveLength(t.moments.length);
    fireEvent.click(steps[2]);
    expect(at()).toBeCloseTo(t.moments[2].t, 1);
    expect(steps[2].getAttribute("aria-current")).toBe("true");
    expect(document.querySelector("ol")!.textContent).toMatch(/Never found: 1 on the left, 0 on the right\.$/);
    fireEvent.click(document.getElementById("search-numbers")!);
    expect(screen.getByRole("rowheader", { name: "Centre of Cancellation" })).toBeTruthy();
  });

  describe("playing", () => {
    beforeEach(() => { vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] }); });
    afterEach(() => { vi.useRealTimers(); });
    it("starts again from the beginning, at the chosen speed, stops at the end, and pauses", () => {
      render(<Page />);
      fireEvent.click(screen.getByRole("radio", { name: "4×" }));
      fireEvent.click(screen.getByRole("button", { name: "Play it" }));
      expect(at()).toBe(0);
      act(() => { vi.advanceTimersByTime(3000); });
      expect(at()).toBeGreaterThan(9);
      expect(at()).toBeLessThan(13);
      fireEvent.keyDown(clock(), { key: " " });
      const held = at();
      act(() => { vi.advanceTimersByTime(2000); });
      expect(at()).toBe(held);
      fireEvent.click(screen.getByRole("button", { name: "Play" }));
      act(() => { vi.advanceTimersByTime(60_000); });
      expect(at()).toBeCloseTo(end, 0);
      expect(screen.getByRole("button", { name: "Play it" })).toBeTruthy();
    });
  });
});

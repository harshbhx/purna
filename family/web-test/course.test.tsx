// Over time on the therapist's page (components/clinic/course.tsx): where rounds go across the charts, what a pointer or the
// slider reads, where they faced and how long a find took.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Course, Facing, leftShare, Pace, places } from "@/components/clinic/course";
import { FirstLook } from "@/components/clinic/first-look";
import { practiceOf } from "@/lib/checks";
import { exampleToday, type ExampleClinic } from "@/lib/clinic";
import type { SessionJson } from "@/lib/types";
import clinicJson from "../web/public/demo/clinic.json";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), oldestFirst = demo.slice().reverse();
const [papa, rosa, , jean] = exampleToday(clinicJson as unknown as ExampleClinic).people.map((p) => ({ ...p, sessions: practiceOf(p.sessions) }));   // as the page gives them
const reading = () => document.getElementById("course-reading")!.textContent!.replace(/\s+/g, " ");
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 10)).toISOString();

describe("where each round goes", () => {
  it("keeps the days between rounds, from one edge to the other", () => {
    expect(places([day(1), day(2), day(5)], 0.05)).toEqual([0, 0.25, 1]);
    expect(places([day(1)], 0.05)).toEqual([0.5]);
    expect(places([], 0.05)).toEqual([]);
  });
  it("never lets two rounds of one day sit on top of each other, however long the gap after them", () => {
    const at = places([day(1), day(1), day(1), day(30)], 0.1), gaps = at.slice(1).map((v, i) => v - at[i]);
    expect(Math.min(...gaps)).toBeGreaterThan(0.099);
    expect(gaps[2]).toBeGreaterThan(gaps[0]);
    expect([at[0], at[3]]).toEqual([0, 1]);
  });
  it("spreads them evenly when there's no room to keep the days", () => {
    expect(places([day(1), day(2), day(20)], 0.6)).toEqual([0, 0.5, 1]);
  });
});

describe("the charts", () => {
  const show = (sessions: SessionJson[], side: "L" | "R" = "L", onSee = vi.fn()) => ({ ...render(<Course sessions={sessions} side={side} name="Papa" onSee={onSee} />), onSee });

  it("says what they are in words, with the latest round read out from the start", () => {
    show(papa.sessions);
    expect(screen.getByRole("img", { name: "Found on each side in 11 rounds. left: 17% at first, 83% now. right: 100% at first, 100% now." })).toBeTruthy();
    expect(reading()).toMatch(/Left5 of 6 Right6 of 6Left before a hint4 of 6Hints3CoC0\.08FeltFine/);
    expect(document.getElementById("band-note")!.textContent).toBe("The band is Papa’s usual change from one round to the next, about 17 points either way. A change inside it may be chance.");
    expect(document.querySelectorAll("[data-band]")).toHaveLength(1);
  });

  it("reads any round from the slider, and opens its search", () => {
    const { onSee } = show(papa.sessions), slider = screen.getByRole("slider", { name: "Round" });
    expect(slider.getAttribute("aria-valuetext")).toMatch(/: 5 of 6 left, 6 of 6 right, Centre of Cancellation 0\.08$/);
    fireEvent.change(slider, { target: { value: "0" } });
    expect(reading()).toMatch(/Left1 of 6 Right6 of 6/);
    fireEvent.click(screen.getByRole("button", { name: "See this search" }));
    expect(onSee).toHaveBeenCalledWith(papa.sessions[papa.sessions.length - 1].sessionId);
  });

  it("follows the side being practised", () => {
    show(rosa.sessions, "R");
    expect(screen.getByText("How the right ones were found")).toBeTruthy();
    expect(document.querySelector("[data-band]")!.getAttribute("class")).toBe("fill-side-r");
    expect(screen.getByRole("columnheader", { name: "Right half" })).toBeTruthy();
  });

  it("draws no band for someone whose score never moves, and says how many rounds it needs before there is one", () => {
    const { unmount } = show(jean.sessions);
    expect(document.querySelector("[data-band]")).toBeNull();
    expect(document.getElementById("band-note")!.textContent).toMatch(/hardly moves from one round to the next, so there’s no band to draw\.$/);
    unmount();
    show(demo.slice(-3));
    expect(document.getElementById("band-note")!.textContent).toBe("3 of 4 rounds before Purna draws their usual ups and downs.");
    cleanup();
    // Six rounds, and four of them felt tired: without those there are two, not "6 of 4".
    show(demo.slice(0, 6).map((s, i) => ({ ...s, comfort: i < 4 ? ("tired" as const) : ("fine" as const) })));
    fireEvent.click(document.getElementById("skip-tired")!);
    expect(document.getElementById("band-note")!.textContent).toBe("2 of 4 rounds before Purna draws their usual ups and downs.");
  });

  it("makes no chart out of one round", () => {
    show(demo.slice(-1));
    expect(document.getElementById("trend")!.textContent).toMatch(/^1 of 4 rounds before Purna compares\. A chart starts with the second one\.$/);
    expect(document.querySelector("svg")).toBeNull();
  });

  it("leaves out how things were found when an older round didn't keep it", () => {
    show([...demo.slice(0, 4), { ...demo[4], near: { ...demo[4].near, cuedFinds: undefined } } as SessionJson]);
    expect(screen.queryByText("How the left ones were found")).toBeNull();
    expect(screen.getByText("Centre of Cancellation")).toBeTruthy();
  });
});

describe("where they faced", () => {
  it("adds up the left half of the strips", () => {
    expect(leftShare([0.1, 0.1, 0.1, 0.2, 0.2, 0.3])).toBe(30);
    expect(leftShare([])).toBe(0);
  });
  it("has a row for each round that kept it, oldest first, with the share in numbers", () => {
    render(<Facing sessions={oldestFirst} side="L" on={demo[0].sessionId} />);
    const rows = within(document.getElementById("attention-over-time")!).getAllByRole("row").slice(1), kept = oldestFirst.filter((s) => s.head.attention?.length);
    expect(rows).toHaveLength(kept.length);
    expect(rows[0].textContent).toContain(`${leftShare(kept[0].head.attention!)}%`);
    expect(rows[rows.length - 1].querySelector(".cc-face-on")).toBeTruthy();
    expect(document.querySelector("caption")!.textContent).toMatch(/Time on the left half went from \d+% to \d+%\.$/);
  });
  it("says so when no round kept it", () => {
    render(<Facing sessions={demo.map((s) => ({ ...s, head: { ...s.head, attention: undefined } }))} side="L" />);
    expect(screen.getByText("Nothing to show yet: older rounds didn’t record it.")).toBeTruthy();
  });
});

describe("seconds to find one", () => {
  it("compares the first rounds with the latest, and never writes a zero for a third where nothing was found", () => {
    const { rerender } = render(<Pace sessions={demo} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/^Seconds to find one, by part of the table\. First 3 rounds: Left third .+\. Latest 3 rounds: Left third .+\.$/);
    rerender(<Pace sessions={[{ ...demo[0], near: { ...demo[0].near, timeByColumnS: [null, 2, 3] } } as SessionJson]} />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Seconds to find one, by part of the table. Latest round: Left third none found, Middle 2.0 s, Right third 3.0 s.");
    expect(screen.getByText("none found")).toBeTruthy();
    rerender(<Pace sessions={[]} />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("the two flowers at the top", () => {
  const text = () => document.getElementById("first-look")!.textContent!;
  it("stand for the start and for now only when both were played the same way; until then, the latest and how many more like it", () => {
    const ten = papa.sessions.slice(0, 10), { rerender } = render(<FirstLook sessions={ten} />);
    expect(text()).toContain("First 3 rounds");
    const moved = (n: number) => ten.map((s, i) => (i < n ? { ...s, lensVersion: "0.1.0-webxr" } : s));
    rerender(<FirstLook sessions={moved(1)} />);
    expect(text()).toContain("The latest round");
    expect(text()).toContain("3 more rounds like it, and the start can be compared with now");
    rerender(<FirstLook sessions={moved(3)} />);
    expect(text()).toContain("One more round like it, and the start can be compared with now");
    expect(text()).not.toContain("First 3 rounds");
    rerender(<FirstLook sessions={moved(4)} />);
    expect(text()).toContain("First 2 rounds in a headset");
  });
});

// The check (Core/Check.ts) on the pages: which table comes next and when, how far a search reached, playing one on /play,
// and where a family and a therapist read them. In a headset it's in xr-page.test.tsx and e2e/xr.spec.ts.
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CheckPart, checkSentence } from "@/components/clinic/check-part";
import { SiteProvider } from "@/components/site/site";
import { clearKey, setKey } from "@/lib/api";
import { CHECK_AFTER, checkBefore, checkDue, CHECK_EVERY, checksOf, countWords, formOf, practiceOf, reachOf, tableNext } from "@/lib/checks";
import { exampleToday, type ExampleClinic } from "@/lib/clinic";
import { dayKey, daysFrom } from "@/lib/family";
import { forCheck, keepSettings, nextRound, readSettings, stepAfter, USUAL } from "@/lib/play-settings";
import { toCard } from "@/lib/session";
import type { SessionCard, SessionJson } from "@/lib/types";
import { Family } from "@/pages/Family";
import { Play } from "@/pages/Play";
import type { CheckForm } from "../../Assets/Scripts/Core/PurnaTypes";
import checksJson from "../web/public/demo/checks.json";
import clinicJson from "../web/public/demo/clinic.json";
import { fakeServer, KEY, meOf, noon, opened, roundsUntil } from "./fake-family";
import { setReducedMotion } from "./setup";

const checks = checksJson as unknown as SessionJson[], [papa, rosa, , jean] = exampleToday(clinicJson as unknown as ExampleClinic).people;
const card = (over: Partial<SessionCard>): SessionCard => ({ ...toCard(checks[0]), ...over }), ago = (days: number) => daysFrom(new Date(), -days).toISOString();
const click = (id: string) => act(async () => { fireEvent.click(document.getElementById(id)!); });
const stage = () => document.querySelector("[data-stage]")!.getAttribute("data-stage");
const kept = () => JSON.parse(sessionStorage.getItem("purna.played") ?? "[]") as SessionJson[];

beforeEach(() => { sessionStorage.clear(); localStorage.clear(); setReducedMotion(true); history.replaceState(null, "", "/"); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); clearKey(); setReducedMotion(false); history.replaceState(null, "", "/"); });

describe("which table, and when", () => {
  it("goes round the four tables, after the newest check wherever it was played", () => {
    expect(tableNext([])).toBe("A");
    expect(tableNext([], [card({ check: null })])).toBe("A");                       // a round of practice says nothing about it
    for (const [now, then] of ["AB", "BC", "CD", "DA"] as const) expect(tableNext([], [card({ check: now as CheckForm })])).toBe(then);
    const played = { ...checks[1], startedAt: ago(1) };                              // B, on this device
    expect(tableNext([played], [card({ check: "C", startedAt: ago(9) })])).toBe("C");
    expect(tableNext([played], [card({ check: "D", startedAt: ago(0) })])).toBe("A");
  });
  it("is worth doing after four rounds of practice, then every two weeks", () => {
    const round = (days: number) => card({ check: null, startedAt: ago(days) });
    expect(checkDue([])).toBeNull();
    expect(checkDue([1, 2, 3].map(round))).toBeNull();
    expect(dayKey(checkDue([1, 2, 3, 4].slice(0, CHECK_AFTER).map(round))!)).toBe(dayKey(daysFrom(new Date(), -1)));
    expect(dayKey(checkDue([round(1), card({ check: "A", startedAt: ago(5) }), round(6)])!)).toBe(dayKey(daysFrom(new Date(), CHECK_EVERY - 5)));
  });
  it("keeps practice and checks apart, and says how many of each", () => {
    expect(practiceOf(papa.sessions)).toHaveLength(11);
    expect(checksOf(papa.sessions).map(formOf)).toEqual(["C", "B", "A"]);
    expect([papa, rosa, jean].map((p) => countWords(p.sessions))).toEqual(["11 rounds and 3 checks", "8 rounds and 1 check", expect.stringMatching(/^\d+ rounds?$/)]);
    expect(countWords(checks)).toBe("2 checks");
    expect(countWords([])).toBe("0 rounds");
  });
  it("finds the check before one, and only for a check", () => {
    const all = papa.sessions.map(toCard), [c, b, a] = checksOf(papa.sessions);
    expect(checkBefore(c, all)!.id).toBe(b.sessionId);
    expect(checkBefore(a, all)).toBeNull();
    expect(checkBefore(practiceOf(papa.sessions)[0], all)).toBeUndefined();
    expect(checkBefore(null, all)).toBeUndefined();
  });
  it("leaves the level of practice where it was, and fixes everything a check needs whatever the settings say", () => {
    const easy = { ...practiceOf(papa.sessions)[0] }, played = [{ ...checks[1], startedAt: ago(0) }, { ...easy, startedAt: ago(1) }];
    expect(nextRound("auto", played).preset).toBe(nextRound("auto", played.slice(1)).preset);
    expect(nextRound("auto", played.slice(0, 1)).preset).toBe("easy");               // a check alone is no reason to skip the first steps
    expect(stepAfter("auto", played)).toBeNull();
    expect(forCheck({ ...USUAL, theme: "cups", practice: false, bisect: true, alertTone: true, neglect: "mild", side: "R", large: true })).toMatchObject({ theme: "lamps", practice: true, bisect: false, alertTone: false, neglect: "off", side: "R", large: true });
  });
});

describe("how far a search reached", () => {
  it("is ten on each side from one end of the table to the other, the same from a list as from the round itself", () => {
    for (const s of [...checks, ...[papa, rosa].flatMap((p) => checksOf(p.sessions))]) {
      const reach = reachOf(s)!;
      expect(reach.map((r) => r.x)).toEqual(reach.map((r) => r.x).sort((a, b) => a - b));
      expect([reach.filter((r) => r.x < 0).length, reach.filter((r) => r.x > 0).length]).toEqual([10, 10]);
      expect([reach.filter((r) => r.x < 0 && r.found).length, reach.filter((r) => r.x > 0 && r.found).length]).toEqual([s.near.leftHits, s.near.rightHits]);
      expect(reachOf(toCard(s))!.map((r) => [Math.round(r.x * 100), r.found])).toEqual(reach.map((r) => [Math.round(r.x * 100), r.found]));
    }
  });
  it("isn't drawn for practice, or when a list doesn't say which were found", () => {
    expect(reachOf(practiceOf(papa.sessions)[0])).toBeNull();
    expect(reachOf(card({ petals: null }))).toBeNull();
    expect(reachOf(card({ petals: "111/1111111111" }))).toBeNull();
  });
});

describe("a check on /play", () => {
  beforeEach(() => { vi.stubGlobal("requestAnimationFrame", () => 0); vi.stubGlobal("cancelAnimationFrame", () => {}); });
  const open = async () => { await act(async () => { render(<SiteProvider><Play /></SiteProvider>); }); };
  const learn = async () => { for (const b of within(document.getElementById("play-table")!).getAllByRole("button")) if (/^Whole/.test(b.getAttribute("aria-label")!)) { await act(async () => { fireEvent.click(b); }); break; } await waitFor(() => expect(stage()).toBe("task"), { timeout: 4000 }); };

  it("says what it is, teaches the rule again, sets the fixed table with no bell, and ends when they press Done", async () => {
    history.replaceState(null, "", "/play?check");
    keepSettings({ ...USUAL, practice: false, theme: "cups", level: "hard" });       // what this device usually plays changes nothing
    await open();
    expect(screen.getByRole("heading", { level: 1, name: "Time for a check." })).toBeTruthy();
    expect(document.getElementById("play-beside")!.textContent).toContain("Let them do this one by themselves");
    await click("play-start");
    expect(stage()).toBe("practice");
    await learn();
    expect(within(document.getElementById("play-table")!).getAllByRole("button")).toHaveLength(40);
    expect(document.getElementById("play-says")!.textContent).toBe("Light every whole lamp. Press Done when you’ve finished.");
    await click("play-done");
    await waitFor(() => expect(stage()).toBe("feel"));
    await click("comfort-fine");
    expect(kept()[0].settings).toMatchObject({ check: "A", preset: "dense", theme: "lamps", adaptiveDelay: false });
    expect(kept()[0].cues).toMatchObject({ hint1: 0, hint2: 0 });
    expect(document.getElementById("check-before")!.textContent).toContain("The next check can be laid beside this one.");
    expect(readSettings()).toMatchObject({ theme: "cups", level: "hard" });
    // Then a usual round, from the same button.
    expect(document.getElementById("play-again")!.textContent).toBe("Play a usual round instead");
    await click("play-again");
    expect(screen.getByRole("heading", { level: 1 }).textContent).not.toBe("Time for a check.");
    await waitFor(() => expect(location.search).toBe(""));                           // the browser goes back by itself, a step at a time
  });

  it("can be a usual round instead, and a usual round can be made a check from Settings", async () => {
    history.replaceState(null, "", "/play?check");
    keepSettings({ ...USUAL, practice: false });
    await open();
    await click("play-usual");
    expect(screen.getByRole("heading", { level: 1, name: "Find the whole lamps." })).toBeTruthy();
    await click("play-settings");
    await click("fixed-start");
    expect(document.getElementById("settings")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Time for a check." })).toBeTruthy();
    await click("play-settings");
    expect(document.getElementById("fixed-start")).toBeNull();                        // it's one already
  });

  it("is set by the therapist's request, on the next of the four tables, and lays itself beside the last one", async () => {
    setKey(KEY);
    const before = card({ id: "old", check: "B", startedAt: ago(15), leftHits: 5, rightHits: 9 });
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ patient: { name: "Nani" }, sessions: [before], notes: [], shares: [], plan: { check: true, preset: "dense", hintDelayS: 6, side: "R", setAt: ago(1) } }), { status: 200 }));
    keepSettings({ ...USUAL, practice: false });
    await open();
    await waitFor(() => expect(document.getElementById("play-chosen")!.textContent).toContain("Your therapist asked for this check."));
    await click("play-start");
    await learn();
    await click("play-done");
    await waitFor(() => expect(stage()).toBe("feel"));
    await click("comfort-fine");
    expect(kept()[0].settings).toMatchObject({ check: "C", side: "R" });
    expect(document.getElementById("check-before")!.textContent).toMatch(/^The check on .+: 5 of 10 on the left, 9 of 10 on the right\. A small change can be chance\.$/);
  });
});

describe("on the family's page", () => {
  const visit = async (place: string, over: Parameters<typeof meOf>[1] = {}, extra: SessionJson[] = []) => {
    const rounds = [...extra, ...roundsUntil(0)].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    localStorage.setItem("purna.familyKey", KEY);
    location.hash = place;
    fakeServer(() => meOf(rounds, over), rounds);
    render(<SiteProvider><Family /></SiteProvider>);
  };
  it("has its own part under Rounds: the garden and the chart stay practice, and each check opens its search", async () => {
    await visit("rounds", {}, checks.map((s, i) => ({ ...s, startedAt: ago(i ? 3 : 12) })));
    await screen.findByRole("heading", { level: 1, name: "Rounds" });
    const rows = document.querySelectorAll("#checks tbody tr");
    expect([...rows].map((r) => [...r.querySelectorAll("td")].map((c) => c.textContent).join(" "))).toEqual(["1 of 10Left  10 of 10Right", "5 of 10Left  10 of 10Right"]);
    expect(rows[0].querySelectorAll("circle")).toHaveLength(20);
    expect(screen.getByText(/^9 rounds since/)).toBeTruthy();                         // the two checks aren't among them
    expect(document.getElementById("start-check")!.getAttribute("href")).toBe("/play?check");
  });
  it("offers one on Today when it's due, and puts it first when the therapist asked", async () => {
    vi.setSystemTime(noon());
    await visit("today");
    await opened();
    expect(document.getElementById("check-due")!.textContent).toContain("It’s a good time for a check, too.");
    expect(document.getElementById("start-round")!.getAttribute("href")).toBe("/play");
  });
  it("starts the check the therapist asked for", async () => {
    await visit("today", { plan: { check: true, preset: "dense", hintDelayS: 6, side: "L", setAt: ago(1) } as never });
    await opened();
    expect(document.getElementById("start-round")!.getAttribute("href")).toBe("/play?check");
    expect(document.getElementById("check-due")).toBeNull();
  });
});

describe("on the therapist's page", () => {
  const plain = (s: string) => s.replace(/\u00a0/g, " ");
  it("says what the checks came to on the side being practised, and never more than that", () => {
    expect(checkSentence([])).toBe("No checks yet.");
    expect(plain(checkSentence(checksOf(papa.sessions)))).toMatch(/^Found on the left: 2 of 10 on \w+ \d+, 4 on \w+ \d+ and 7 on \w+ \d+\.$/);
    expect(plain(checkSentence(checksOf(rosa.sessions)))).toBe("One check so far: 4 of 10 on the right and 10 of 10 on the left.");
  });
  it("lays the first beside the latest, opens any of them, and asks for the next", () => {
    const list = checksOf(papa.sessions), onSee = vi.fn(), onAsk = vi.fn();
    render(<CheckPart checks={list} onSee={onSee} onAsk={onAsk} />);
    fireEvent.click(screen.getByRole("button", { name: "First and latest, side by side" }));
    expect(onSee).toHaveBeenLastCalledWith(list[0].sessionId, list[2].sessionId);
    fireEvent.click(document.querySelector(`[data-check="${list[1].sessionId}"] button`)!);
    expect(onSee).toHaveBeenLastCalledWith(list[1].sessionId);
    fireEvent.click(screen.getByRole("button", { name: "Ask for a check next" }));
    expect(onAsk).toHaveBeenCalledOnce();
    expect(document.body.textContent).toContain("Nobody knows yet how much a check moves by chance");
  });
  it("without any, says what one is and offers it", () => {
    render(<CheckPart checks={[]} onSee={vi.fn()} onAsk={vi.fn()} />);
    expect(document.getElementById("check-said")!.textContent).toBe("No checks yet.");
    expect(screen.getByRole("button", { name: "Ask for a check next" })).toBeTruthy();
    expect(document.getElementById("checks")).toBeNull();
  });
});

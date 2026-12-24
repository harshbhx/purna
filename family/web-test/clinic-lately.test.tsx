// The top of someone's page, how much they practised, the note begun for the family, and the printed page's first half.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exampleToday, type ExampleClinic } from "@/lib/clinic";
import { starters } from "@/lib/family-note";
import { minuteWords, practiceLine, practised, suggestion } from "@/lib/practice";
import type { DoctorData, SessionJson } from "@/lib/types";
import { Doctor } from "@/pages/Doctor";
import clinicJson from "../web/public/demo/clinic.json";
import { setReducedMotion } from "./setup";

const clinic = exampleToday(clinicJson as unknown as ExampleClinic).people, [papa, rosa, tom, jean] = clinic.map((p): DoctorData => ({ patient: { name: p.name }, expiresAt: p.expiresAt, sessions: p.sessions, notes: p.notes, plan: p.plan, noticed: p.noticed }));
const round = (daysAgo: number, seconds: number, hour = 10) => { const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(hour, 0, 0, 0); return { startedAt: d.toISOString(), durationS: seconds }; };
const text = (id: string) => document.getElementById(id)?.textContent ?? "";

vi.setConfig({ testTimeout: 30_000 });
beforeEach(() => { setReducedMotion(true); localStorage.clear(); sessionStorage.clear(); vi.stubGlobal("fetch", async () => new Response(JSON.stringify(clinicJson), { status: 200 })); });
afterEach(() => { vi.unstubAllGlobals(); setReducedMotion(false); });
async function open(id: string, name: string) {
  history.replaceState(null, "", `/doctor#demo/${id}`);
  render(<Doctor />);
  await waitFor(() => expect(document.getElementById("who")?.getAttribute("aria-label")).toBe(`${name}: Purna practice`), { timeout: 15_000 });
}

describe("how much they practised", () => {
  it("adds up days and minutes, two rounds on a day being one day, and keeps the weeks apart", () => {
    const p = practised([round(0, 50, 0), round(0, 70, 1), round(6, 60), round(7, 600), round(13, 60), round(14, 120), round(40, 60)])!;
    expect([p.week, p.weekBefore, p.fortnight, p.fortnightBefore].map((s) => [s.days, s.rounds, Math.round(s.minutes)])).toEqual([[2, 3, 3], [2, 2, 11], [4, 5, 14], [1, 1, 2]]);
    expect(p.by[0]).toBeCloseTo(2);
    expect(p.by[1]).toBeNull();
    expect(p.by).toHaveLength(28);
    expect(practiceLine(p)).toBe("Practised on 4 of the last 14 days: 5 rounds, about 14 minutes at the table in all (1 of the 14 days before, about 2 minutes). Only saved rounds are counted.");
    // Before the first round there was nothing to miss.
    expect(practiceLine(practised([round(2, 50)])!)).toBe("Practised on 1 of the last 14 days: 1 round, under a minute at the table in all. Only saved rounds are counted.");
    expect(practised([])).toBeNull();
    expect([0.5, 1.2, 1.6, 9.7].map(minuteWords)).toEqual(["under a minute", "about a minute", "about 2 minutes", "about 10 minutes"]);
  });

  it("stands beside ten minutes on most days without a verdict", async () => {
    await open("papa", "Papa");
    const fact = text("lately");
    expect(fact).toContain("4 days, about 4 minutes");
    expect(fact).toContain(suggestion());
    expect(fact).not.toMatch(/\b(good|well done|only \d|too (little|few)|goal|target|should)\b/i);
    const drawn = document.querySelector("#lately .cm")!;
    expect(drawn.getAttribute("aria-label")).toMatch(/^Minutes at the table on each of the last 14 days, beside a line at 10\. .+\d\.\d\.$/);
    expect(drawn.querySelectorAll(".cm-bar")).toHaveLength(9);
  });
});

describe("why to look today", () => {
  it("is the first thing on their page, and writing about it begins the right note", async () => {
    await open("tom", "Grandad Tom");
    const reasons = document.getElementById("reasons")!;
    expect(reasons.textContent).toMatch(/^No round saved for 6 daysThe last one was on .+They may have practised without saving it, so ask that first\. Then what gets in the way/);
    expect(reasons.compareDocumentPosition(document.getElementById("first-look")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(within(reasons).getByRole("button", { name: "Write to them" }));
    const box = screen.getByLabelText("Add a note for the family") as HTMLTextAreaElement;
    await waitFor(() => expect(box.value).toMatch(/^I haven’t had a round from you since /));
    // Another beginning takes its place; something typed by hand stays.
    fireEvent.click(screen.getByRole("button", { name: "How it’s going" }));
    expect(box.value).toMatch(/^Thank you for practising: 5 days in the last two weeks\. /);
    fireEvent.change(box, { target: { value: "Ring me about the glasses." } });
    fireEvent.click(screen.getByRole("button", { name: "No rounds lately" }));
    expect(box.value).toMatch(/^Ring me about the glasses\.\n\nI haven’t had a round from you since /);
  });

  it("says what has been done about it, and says nothing when there's no reason", async () => {
    await open("rosa", "Aunt Rosa");
    expect(text("reasons")).toMatch(/^Felt dizzy last time.+Note sent yesterday\.$/);
    expect(within(document.getElementById("reasons")!).queryByRole("button")).toBeNull();
  });
});

describe("a note begun for the family", () => {
  const all = [papa, rosa, tom, jean].flatMap((d) => starters(d.patient.name, d));
  it("keeps to what was counted, and never says anybody is getting better", () => {
    expect(all.length).toBeGreaterThan(5);
    for (const s of all) { expect(s.text, s.id).not.toMatch(/better|improv|recover|progress|well done|proud|patient|undefined/i); expect(s.text).not.toContain("NaN"); expect(s.text.length).toBeLessThan(1000); }
    expect(starters("Papa", papa).map((s) => s.id)).toEqual(["going"]);
    expect(starters("Papa", papa)[0].text).toBe("Thank you for practising: 9 days in the last two weeks. Papa finds more on the left than at the start: 14 of 18 in the last 3 rounds, and 5 of 18 in the first 3. Please go on with about ten minutes, most days. Resting days are fine.");
    expect(starters("Nana", jean).map((s) => s.id)).toEqual(["link", "going"]);
  });
  it("after a dizzy round asks for rest, names the signs of a stroke, and doesn't ask for more practice", () => {
    const [dizzy, going] = starters("Rosa", rosa);
    expect(dizzy.text).toMatch(/Please rest tomorrow, and ring me before the next one\. .*weakness, numbness, trouble speaking or a drooping face, call your local emergency number now\.$/);
    expect(going.text).not.toContain("ten minutes");
    // Nothing clear has changed for her: the note says what was found last time, and that it goes up and down.
    expect(going.text).toMatch(/In the last round Rosa found \d+ of \d+ on the right\. That goes up and down from day to day\./);
  });
});

describe("the printed page", () => {
  it("carries the therapist's own words at the top, or two lines to write on, and is honest about chance", async () => {
    const printed: HTMLElement[] = [];
    vi.stubGlobal("print", () => printed.push(document.getElementById("summary-sheet")!.cloneNode(true) as HTMLElement));
    await open("papa", "Papa");
    fireEvent.click(document.getElementById("print-summary")!);
    await waitFor(() => expect(printed).toHaveLength(1));
    expect(printed[0].querySelectorAll(".ss-lines span")).toHaveLength(2);
    expect(printed[0].textContent).toContain("Practised on 9 of the last 14 days");
    expect(printed[0].textContent).toContain("Left food on one side on 5 of 12 days with a note");
    expect(printed[0].textContent).not.toContain("a difference may be chance");
    await waitFor(() => expect(document.getElementById("summary-sheet")).toBeNull());
    fireEvent.change(screen.getByLabelText("Your words, at the top of it"), { target: { value: "Ready to eat at the table alone." } });
    fireEvent.click(screen.getByRole("button", { name: "Print the report" }));
    await waitFor(() => expect(printed).toHaveLength(2));
    expect(printed[1].querySelector(".ss-words")!.textContent).toBe("Ready to eat at the table alone.");
    expect(printed[1].querySelector(".ss-lines")).toBeNull();
    // Nothing of it is kept.
    expect(JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })).not.toContain("Ready to eat");
  });
});

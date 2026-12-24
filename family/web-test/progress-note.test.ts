// The progress note (lib/progress-note.ts), and what a family noticed at home (lib/noticed.ts).
import { describe, expect, it } from "vitest";
import { practiceOf } from "@/lib/checks";
import { exampleToday, type ExampleClinic } from "@/lib/clinic";
import { dayKey, SEEN, SEEN_KINDS, twoWeeks } from "@/lib/noticed-weeks";
import { planLine, progressNote } from "@/lib/progress-note";
import { NOTICED, type NoticedDay, type Plan } from "@/lib/types";
import clinicJson from "../web/public/demo/clinic.json";

const now = new Date(2026, 11, 23, 9), people = exampleToday(clinicJson as unknown as ExampleClinic, now).people, [papa, rosa, tom, jean] = people;
const note = (p: (typeof people)[number], over = {}) => progressNote({ name: p.name, sessions: p.sessions, plan: p.plan, noticed: p.noticed, headings: true, now, ...over });

describe("the progress note", () => {
  it("says what was measured, in the order a record is read, with its numbers and its limits", () => {
    const text = note(papa);
    expect(text.split("\n\n").map((p) => p.split("\n")[0])).toEqual([expect.stringMatching(/^Purna home practice, Papa\. 11 rounds and 3 checks, .+ to .+\.$/), "Subjective", "Objective", "Assessment", "Plan"]);
    for (const words of [
      "Felt fine after 12 rounds, tired after 2, dizzy after 0.",
      "Practising for the left side. Level: Standard (12 targets, 12 distractors).",
      "Found on the left: 5 of 18 (28%) in the first 3 rounds, 14 of 18 (78%) in the last 3. On the right: 18 of 18 (100%), then 18 of 18 (100%).",
      "Found on the left before any hint: 1 of 18, then 10 of 18. Hints a round: 3.0, then 3.0.",
      "Centre of Cancellation, on average: 0.42, then 0.10 (−1 left, 0 even, +1 right).",
      "starts on the right, away from the side they miss (the first find was in the right third of the table in 5 of the last 5 rounds)",
      "Finding more on the left: 28% in the first 3 rounds, 78% in the last 3.",
      "Checks (20 targets and 20 distractors on one of four fixed tables, no hints), oldest first. December 3, 2026: left 2 of 10, right 10 of 10, Centre of Cancellation 0.44. December 13, 2026: left 4 of 10,",
      "How much a check moves by chance isn’t known yet.",
      "They can’t tell neglect from a visual field cut and don’t replace standard assessment.",
      "No round set. Purna suggests: Same as last time: Standard, hint after 6 s.",
    ]) expect(text).toContain(words);
  });

  it("sets nothing beside the start while too few rounds were played like the latest one", () => {
    const three = practiceOf(papa.sessions).slice(0, 3).map((s) => s.sessionId), text = note({ ...papa, sessions: papa.sessions.map((s) => (three.includes(s.sessionId) ? { ...s, lensVersion: "0.1.0-webxr" } : s)) });
    expect(text).toContain("No clear change on the left yet. Only rounds played the same way are compared, and there are fewer than 4 like the latest one yet.");
    expect(text).not.toMatch(/first 3 rounds|left before any hint|Cancellation, on average/);
    expect(text).toContain("Latest round, ");
  });

  it("carries the family's own notes as theirs, and says nothing about home without any", () => {
    expect(note(papa)).toMatch(/The family made notes on 12 of the last 14 days \(10 of the 14 before\): left food on one side on 5 days \(8 before\), .+\. Their own observations, not a scale\./);
    expect(note(papa, { noticed: [] })).not.toContain("family");
    expect(note(papa, { noticed: [{ day: dayKey(now, 1), kinds: ["none"] }] })).toContain("The family made notes on 1 of the last 14 days (0 of the 14 before): nothing noticed.");
  });

  it("follows the side being practised, the plan, and what can't be compared", () => {
    const text = note(rosa);
    expect(text).toContain("Practising for the right side. Level: Easy (8 targets, 8 distractors) and Standard (12 targets, 12 distractors).");
    expect(text).toContain("No clear change on the right at Standard yet: 75% in the first 2 rounds, 58% in the last 2.");
    expect(text).toContain("Found on the right at Standard: 9 of 12 (75%) in the first 2 rounds, 7 of 12 (58%) in the last 2.");
    expect(text).toContain("The level changed: 3 rounds at Easy, 5 rounds at Standard.");
    expect(text).toContain("Felt dizzy in the latest round:");
    expect(text).toMatch(/Next round set on .+: Easy level, right side, beam only, hint after 6 s, following their pace, one plain line at the end\.$/);
  });

  it("raises object-centred neglect as a question, only where the rounds do", () => {
    expect(note(tom)).toContain("The broken ones touched raise the question of object-centred neglect.");
    for (const p of [papa, rosa, jean]) expect(note(p)).not.toContain("object-centred");
  });

  it("never diagnoses, scores or judges, for anyone", () => {
    for (const p of people) for (const headings of [true, false]) {
      const text = note(p, { headings });
      expect(text).not.toMatch(/\babnormal|impair|deficit|severe|diagnos|patient|\bNaN\b|undefined|null|−0\.0+\b/i);
      expect(text).not.toContain("—");
      expect(/^Subjective$/m.test(text)).toBe(headings);
    }
  });

  it("works with one round, and with none", () => {
    const one = note(papa, { sessions: papa.sessions.slice(-1) });
    expect(one).toMatch(/^Purna home practice, Papa\. 1 round, /);
    expect(one).not.toContain("first 3 rounds");
    expect(one).toContain("Latest round, ");
    expect(note(papa, { sessions: [] })).toBe("Papa: no rounds with Purna yet.");
  });

  it("writes a plan in one line, with what older plans leave out filled in", () => {
    const plan: Plan = { preset: "easy", hintDelayS: 4, setAt: now.toISOString() };
    expect(planLine(plan)).toBe("Easy level, left side, bell and beam, hint after 4 s, following their pace");
    expect(planLine({ ...plan, preset: "hard", side: "R", cueMode: "sound", bellVolume: "loud", adaptiveDelay: false, feedback: "simple" })).toBe("Hard level, right side, bell only (loud bell), hint after 4 s, one plain line at the end");
    expect(planLine({ ...plan, cueMode: "light", bellVolume: "loud" })).toBe("Easy level, left side, beam only, hint after 4 s, following their pace");
  });
});

describe("what the family noticed", () => {
  it("has the family's words for everything they can tap", () => {
    expect(SEEN_KINDS).toEqual(NOTICED.filter((k) => k !== "none"));
    expect(Object.keys(SEEN)).toEqual([...SEEN_KINDS]);
  });

  it("counts days, today among them, in the last two weeks and the two before", () => {
    const at = (ago: number, ...kinds: NoticedDay["kinds"]) => ({ day: dayKey(now, ago), kinds });
    const w = twoWeeks([at(0, "plate"), at(13, "plate", "pills"), at(14, "plate"), at(27, "none"), at(28, "plate")], now);
    expect(w.notes).toEqual([2, 2]);
    expect(w.of("plate")).toEqual([2, 1]);
    expect(w.of("pills")).toEqual([1, 0]);
    expect(w.of("none")).toEqual([0, 1]);
  });

  it("names days by the calendar here, over the end of a month or a year", () => {
    expect(dayKey(new Date(2027, 0, 2, 0, 5), 3)).toBe("2026-12-30");
    expect(dayKey(new Date(2026, 1, 28, 23, 59), 0)).toBe("2026-02-28");
  });
});

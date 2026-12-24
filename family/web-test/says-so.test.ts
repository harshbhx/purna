// Sentences for a therapist and a family that were nearly right: what they rest on has to be said, and nothing more.
import { describe, expect, it } from "vitest";
import { answer } from "@/lib/change";
import { reasonsOf } from "@/lib/clinic";
import { starters } from "@/lib/family-note";
import { findings } from "@/lib/findings";
import { dizzyBy } from "@/lib/standing";
import type { DoctorData, SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = demoJson as unknown as SessionJson[];
/** A round so many days ago, for a side, with what was found there. */
const on = (day: number, side: "L" | "R", hits: number, over: Partial<SessionJson> = {}): SessionJson => {
  const s = structuredClone(demo[0]);
  s.sessionId = `${side}${day}`; s.startedAt = new Date(Date.now() - day * 864e5).toISOString(); s.comfort = "fine";
  s.settings = { ...s.settings, side, preset: "standard" }; delete (s.settings as { check?: unknown }).check;
  Object.assign(s.near, { leftTotal: 6, rightTotal: 6, leftHits: side === "L" ? hits : 6, rightHits: side === "R" ? hits : 6, endedBy: "done" });
  return { ...s, ...over };
};
const data = (sessions: SessionJson[]): DoctorData => ({ patient: { name: "Asha" }, expiresAt: new Date(Date.now() + 60 * 864e5).toISOString(), sessions, total: sessions.length, notes: [], plan: null, noticed: [] }) as unknown as DoctorData;

describe("when the side was put right on the way", () => {
  const rounds = [0, 1, 2, 3, 4].map((d) => on(d, "R", 6)).concat([5, 6, 7, 8].map((d) => on(d, "L", 6, { near: { ...on(d, "L", 6).near, rightHits: 3 } })));
  it("doesn't say 'from the first round to the last'", () => {
    const { line, why } = answer(rounds);
    expect(line).toBe("Finding everything on the right, in every round for that side.");
    expect(why).toContain("Rounds for the other side aren’t counted here.");
    expect(answer(rounds.slice(0, 5)).line).toBe("Finding everything on the right, from the first round to the last.");
  });
  it("tells a therapist that there are rounds for both", () => {
    expect(findings(rounds).find((f) => f.id === "sides")).toMatchObject({ numbers: "4 for the left, 5 for the right." });
    expect(findings(rounds.slice(0, 5)).some((f) => f.id === "sides")).toBe(false);
  });
});

describe("what made them dizzy", () => {
  const dizzyRead = (ss: SessionJson[]) => findings(ss).find((f) => f.id === "dizzy")!.read;
  it("suggests an easy round next only while that was the last one", () => {
    expect(dizzyRead([on(0, "L", 5, { comfort: "dizzy" }), on(1, "L", 5), on(2, "L", 5), on(3, "L", 5)])).toBe("Purna told them to stop for the day, and suggests an easy round next.");
    expect(dizzyRead([on(0, "L", 5), on(1, "L", 5), on(2, "L", 5), on(3, "L", 5, { comfort: "dizzy" })])).toBe("Purna told them to stop for the day.");
  });
  it("is the warm-up when it was, in the reason and in the note", () => {
    const drift = { felt: "dizzy" } as unknown as SessionJson["drift"], ss = [on(2, "L", 5, { drift }), on(3, "L", 5)];
    expect(dizzyBy(ss)).toMatchObject({ was: "warm-up", s: { sessionId: "L2" } });
    expect(reasonsOf(ss, {} as never)[0]).toMatchObject({ kind: "dizzy", text: "Felt dizzy in the warm-up last time" });
    const note = starters("Asha", data(ss)).find((x) => x.id === "dizzy")!;
    expect(note.label).toBe("After a dizzy warm-up");
    expect(note.text).toMatch(/^Asha felt dizzy in the warm-up before the round on .*\. Please leave the warm-up out,/);
  });
});

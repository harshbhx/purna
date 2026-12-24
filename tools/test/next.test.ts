// suggestNext: two clean sessions → a step harder; a hard session → a step easier; otherwise stay.
import { describe, expect, it } from "vitest";
import { briefOf, chooseNext, HINT_DELAYS, PRESET_CHOICES, PRESET_ORDER, SessionBrief, standingNow, suggestNext, TherapistPlan } from "../../Assets/Scripts/Core/Next";
import { runPlayer } from "./bench";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import type { Preset } from "../../Assets/Scripts/Core/PurnaTypes";

const b = (over: Partial<SessionBrief> = {}): SessionBrief => ({
  preset: "standard", hintDelayS: 6, leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 0, ...over,
});
const struggle = (over: Partial<SessionBrief> = {}) => b({ leftHits: 2, hints: 3, ...over });

describe("a sitting, and the next one", () => {
  const MIN = 60_000, HOUR = 60 * MIN, evening = Date.parse("2026-12-20T19:00:00Z");
  /** One sitting, in the order it was played, a minute and a half apart; newest first out. */
  const sitting = (from: number, ...some: Partial<SessionBrief>[]) => some.map((over, i) => b({ ...over, at: from + i * 1.5 * MIN })).reverse();
  const well = { leftHits: 5, hints: 1 };                                    // most of it, with some help: the level stays
  // Easy, up to Standard after two clean ones, and then a tired end takes it down again.
  const tiring = [{ preset: "easy" as const }, { preset: "easy" as const }, well, well, struggle(), struggle({ preset: "easy" })], end = evening + 5 * 1.5 * MIN;

  it("goes on from the last round while the sitting lasts, and from where it went well once they've rested", () => {
    const rounds = sitting(evening, ...tiring);
    expect(suggestNext(rounds, end + MIN)).toMatchObject({ preset: "easy", hintDelayS: 4, change: "easier" });
    expect(suggestNext(rounds)).toEqual(suggestNext(rounds, end + MIN));                                    // nobody said when: straight on
    expect(suggestNext(rounds, end + 14 * HOUR)).toMatchObject({ preset: "standard", hintDelayS: 6, change: "harder", reason: "Rested since. Back to where it went well: Standard, hint after 6 s." });
  });
  it("looks at the last sitting alone, not at better ones before it", () => {
    const hardOnce = sitting(evening + 24 * HOUR, struggle(), struggle({ preset: "easy" })), rounds = [...hardOnce, ...sitting(evening, { preset: "hard" }, { preset: "hard" })];
    expect(suggestNext(rounds, evening + 40 * HOUR)).toMatchObject({ preset: "easy", hintDelayS: 4 });
  });
  it("still goes a step up after two clean ones, and never lower than it would have gone", () => {
    const clean2 = sitting(evening, {}, {});
    expect(suggestNext(clean2, evening + 14 * HOUR)).toEqual(suggestNext(clean2));
    const fell = sitting(evening, { preset: "easy" }, struggle({ preset: "easy" }));
    expect(suggestNext(fell, evening + 14 * HOUR)).toMatchObject({ preset: "easy", hintDelayS: 6 });
  });
  it.each(["tired", "dizzy"] as const)("stays as easy as it was after a sitting that ended with %s", (comfort) => {
    const rounds = sitting(evening, ...tiring.slice(0, -1), struggle({ preset: "easy", comfort }));
    expect(suggestNext(rounds, end + 14 * HOUR)).toEqual(suggestNext(rounds));
    // The same when it was a check that felt so.
    expect(suggestNext([b({ preset: "dense", check: "A", comfort, at: end + MIN }), ...sitting(evening, ...tiring)], end + 14 * HOUR)).toEqual(suggestNext([b({ preset: "dense", check: "A", comfort, at: end + MIN }), ...sitting(evening, ...tiring)]));
  });
  it("leaves Dense where it was put, and rounds from before the time was kept alone", () => {
    expect(suggestNext(sitting(evening, {}, { preset: "dense", ...well }), evening + 14 * HOUR)).toMatchObject({ preset: "dense", change: "same" });
    const old = tiring.map((over) => b(over)).reverse();
    expect(suggestNext(old, evening)).toEqual(suggestNext(old));
  });
  it("knows when a round was, and gives a therapist's choice as it is", () => {
    expect(briefOf(runPlayer("healthy", 4)).at).toBe(Date.parse("2026-12-03T00:00:00.000Z"));
    expect(chooseNext(sitting(evening, ...tiring), { preset: "easy", hintDelayS: 6, setAt: "2026-12-20T10:00:00.000Z" }, end + 14 * HOUR)).toMatchObject({ preset: "easy", hintDelayS: 6, change: "therapist" });
    expect(chooseNext(sitting(evening, ...tiring), null, end + 14 * HOUR).preset).toBe("standard");
  });
});

describe("suggestNext", () => {
  it("starts on Standard with a 6 s hint", () => {
    expect(suggestNext([])).toMatchObject({ preset: "standard", hintDelayS: 6, change: "start" });
  });

  it("steps up the table after two clean sessions on the same setting, keeping the hint delay", () => {
    expect(suggestNext([b(), b()])).toMatchObject({ preset: "hard", hintDelayS: 6, change: "harder" });
    expect(suggestNext([b({ preset: "easy", hintDelayS: 4 }), b({ preset: "easy", hintDelayS: 4 })])).toMatchObject({ preset: "standard", hintDelayS: 4 });
    expect(suggestNext([b(), b()]).reason).toBe("Everything found without hints, twice in a row. Try Hard.");
  });

  it("on Hard, makes the hint wait longer instead, then offers Challenge", () => {
    expect(suggestNext([b({ preset: "hard" }), b({ preset: "hard" })])).toMatchObject({ preset: "hard", hintDelayS: 10, change: "harder" });
    const top = suggestNext([b({ preset: "hard", hintDelayS: 10 }), b({ preset: "hard", hintDelayS: 10 })]);
    expect(top).toMatchObject({ preset: "challenge", hintDelayS: 10, change: "harder" });
    expect(top.reason).toBe("Everything found on Hard with the longest wait, twice in a row. Try Challenge.");
  });

  it("keeps Challenge, or steps back to Hard after a hard session there", () => {
    const ch = b({ preset: "challenge", hintDelayS: 10, leftTotal: 10, rightTotal: 10, leftHits: 10, rightHits: 10 });
    expect(suggestNext([ch, ch])).toMatchObject({ preset: "challenge", hintDelayS: 10, change: "same" });
    expect(suggestNext([{ ...ch, leftHits: 3, hints: 5 }])).toMatchObject({ preset: "hard", hintDelayS: 10, change: "easier" });
    expect(PRESET_ORDER).not.toContain("challenge");
    expect(chooseNext([], { preset: "challenge", hintDelayS: 10, setAt: "2026-12-03T10:00:00.000Z" })).toMatchObject({ preset: "challenge", change: "therapist" });
  });

  it("needs both clean sessions on the same setting, so a level change resets the count", () => {
    expect(suggestNext([b({ preset: "hard" }), b({ preset: "standard" })]).change).toBe("same");
    expect(suggestNext([b(), b({ hintDelayS: 4 })]).change).toBe("same");
    expect(suggestNext([b()]).change).toBe("same");
    expect(suggestNext([b(), b({ hints: 1 })]).change).toBe("same");
    expect(suggestNext([b(), b({ rightHits: 5 })]).change).toBe("same");
  });

  it("steps down after a hard session: under half the left found and 2 or more hints", () => {
    expect(suggestNext([struggle({ preset: "hard" })])).toMatchObject({ preset: "standard", change: "easier" });
    expect(suggestNext([struggle()]).reason).toBe("Last time was hard work. Try Easy.");
    expect(suggestNext([struggle({ preset: "easy", hintDelayS: 6 })])).toMatchObject({ preset: "easy", hintDelayS: 4, change: "easier" });
    expect(suggestNext([struggle({ preset: "easy", hintDelayS: 4 })])).toMatchObject({ preset: "easy", hintDelayS: 4, change: "same" });
  });

  it("doesn't call a session hard on misses alone or hints alone", () => {
    expect(suggestNext([b({ leftHits: 2, hints: 1 })]).change).toBe("same");
    expect(suggestNext([b({ leftHits: 3, hints: 5 })]).change).toBe("same");
  });

  it("calls it hard when somebody finds the right side and then nothing more: a whole round like that has two hints and no more", () => {
    /** Finds one every `every` seconds, right side first and then `left` of them on the left, and searches on without a find until the round ends by itself. */
    const stuck = (preset: Preset, hintDelayS: number, left: number, every: number) => {
      const e = new PurnaEngine({ preset, hintDelayS, seed: 7, drift: false, far: false }), whole = e.items("near").filter((i) => i.kind === "whole");
      const finds = [...whole.filter((i) => i.x > 0), ...whole.filter((i) => i.x < 0).slice(0, left)];
      e.start(0);
      let t = 0;
      for (; e.phase === "near" && t < 400; t += 0.1) { e.tick(t, 0); if (finds.length && t >= (whole.length / 2 + left - finds.length + 1) * every) e.pinch(t, finds.shift()!.id, 0); }
      return briefOf(e.report("2026-12-24T10:00:00.000Z", "stuck"));
    };
    for (const preset of ["standard", "hard", "dense"] as const) for (const left of [0, 1]) for (const every of [2, 4]) {
      const round = stuck(preset, 6, left, every);
      expect([preset, left, every, round.leftHits, round.hints]).toEqual([preset, left, every, left, 2]);
      expect(suggestNext([round]), `${preset}, ${left} on the left, one every ${every} s`).toMatchObject({ change: "easier" });
    }
  });

  it("snaps an odd stored hint delay to the nearest offered one", () => {
    expect(suggestNext([b({ hintDelayS: 7 })]).hintDelayS).toBe(6);
    expect(suggestNext([b({ hintDelayS: 1 })]).hintDelayS).toBe(4);
    expect(HINT_DELAYS).toEqual([4, 6, 10]);
    expect(PRESET_ORDER).toEqual(["easy", "standard", "hard"]);
  });

  it("works from real engine sessions: the bench's searchers get sensible suggestions", () => {
    const healthy = [runPlayer("healthy", 11, { hintDelayS: 6 }), runPlayer("healthy", 12, { hintDelayS: 6 })].map(briefOf);
    expect(suggestNext(healthy).change).toBe("harder");
    const neglect = briefOf(runPlayer("leftNeglect", 23, { hintDelayS: 6 }));
    expect(neglect.hints).toBeGreaterThan(0);
    expect(["same", "easier"]).toContain(suggestNext([neglect]).change);
  });
});

describe("chooseNext with a therapist plan", () => {
  const brief = { preset: "standard" as const, hintDelayS: 6, leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 0 };

  it("falls back to suggestNext without a plan", () => {
    expect(chooseNext([brief, brief], null)).toEqual(suggestNext([brief, brief]));
    expect(chooseNext([])).toEqual(suggestNext([]));
  });

  it("uses the therapist's level and delay, and says so", () => {
    const n = chooseNext([brief, brief], { preset: "easy", hintDelayS: 4, setAt: "2026-12-03T10:00:00.000Z" });
    expect(n).toMatchObject({ preset: "easy", hintDelayS: 4, change: "therapist" });
    expect(n.reason).toBe("Set by your therapist on 3 Dec: Easy, hint after 4 s.");
  });

  it("snaps an odd delay to the nearest offered one and survives a bad date", () => {
    const n = chooseNext([], { preset: "hard", hintDelayS: 9, setAt: "not a date" });
    expect(n.hintDelayS).toBe(10);
    expect(n.reason).toBe("Set by your therapist: Hard, hint after 10 s.");
  });

  it("carries the neglected side: the therapist's if set, else the last session's, else left", () => {
    expect(chooseNext([]).side).toBe("L");
    expect(chooseNext([{ ...brief, side: "R" }]).side).toBe("R");
    const n = chooseNext([brief], { preset: "easy", hintDelayS: 4, setAt: "2026-12-03T10:00:00.000Z", side: "R" });
    expect(n.side).toBe("R");
    expect(n.reason).toBe("Set by your therapist on 3 Dec: Easy, hint after 4 s, right side.");
  });

  it("goes back to the level from before when a Dense round was too much, and to Hard when nobody knows it", () => {
    // Somebody at Standard, or at Easy, whose therapist asked for one Dense round: one of ten found on the left, with four hints.
    const dense: SessionBrief = { preset: "dense", hintDelayS: 6, leftHits: 1, leftTotal: 10, rightHits: 9, rightTotal: 10, hints: 4, side: "L" }, at = (preset: SessionBrief["preset"], hintDelayS = 6): SessionBrief => ({ preset, hintDelayS, leftHits: 3, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 2, side: "L" });
    expect(suggestNext([dense, at("standard"), at("easy")])).toMatchObject({ preset: "standard", hintDelayS: 6, change: "easier", reason: "Last time was hard work. Try Standard." });
    expect(suggestNext([dense, dense, at("easy", 4)])).toMatchObject({ preset: "easy", hintDelayS: 4, change: "easier" });
    expect(suggestNext([dense, { ...at("standard"), check: "A" }])).toMatchObject({ preset: "hard", hintDelayS: 6, change: "easier", reason: "Last time was hard work. Try Hard." });
    expect(suggestNext([{ ...dense, leftHits: 5 }, at("standard")])).toMatchObject({ preset: "dense", change: "same" });       // half found: it wasn't too much
    expect(suggestNext([{ ...dense, side: "R", leftHits: 9, rightHits: 1 }, at("standard")]).preset).toBe("standard");
  });

  it("keeps Dense, which sits off the ladder, and accepts it from the therapist", () => {
    const dense: SessionBrief = { preset: "dense", hintDelayS: 6, leftHits: 10, leftTotal: 10, rightHits: 10, rightTotal: 10, hints: 0, side: "L" };
    const n = suggestNext([dense, dense]);
    expect(n).toMatchObject({ preset: "dense", hintDelayS: 6, change: "same" });
    expect(n.reason).toBe("Same as last time: Dense, hint after 6 s.");
    expect(PRESET_ORDER).not.toContain("dense");
    expect(chooseNext([], { preset: "dense", hintDelayS: 4, setAt: "2026-12-03T10:00:00.000Z" })).toMatchObject({ preset: "dense", change: "therapist" });
    const e = new PurnaEngine({ preset: "dense", seed: 5 });
    expect(e.items("near").filter((i) => i.kind === "whole").length).toBe(20);
  });

  it("ignores a plan with an unknown level", () => {
    const n = chooseNext([], { preset: "extreme" as never, hintDelayS: 6, setAt: "2026-12-03T10:00:00.000Z" });
    expect(n.change).toBe("start");
  });
});

describe("a therapist's choice that stands", () => {
  const b = (more: Partial<SessionBrief> = {}): SessionBrief => ({ preset: "standard", hintDelayS: 6, leftHits: 4, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 1, side: "L", comfort: "fine", ...more });
  const plan = (more: Partial<TherapistPlan> = {}): TherapistPlan => ({ preset: "hard", hintDelayS: 10, side: "R", setAt: "2026-12-20T10:00:00.000Z", stands: true, ...more }), well = { dizzy: false, unwell: false }, unwell = { dizzy: false, unwell: true };
  const size = (p: Preset) => PRESET_CHOICES.indexOf(p);

  it("is just what they chose, on a day like any other", () => {
    expect(standingNow(plan(), well, [b(), b()])).toEqual(plan());
    expect(standingNow(plan({ preset: "challenge", follow: true }), well, [])).toEqual(plan({ preset: "challenge", follow: true }));
  });

  it("steps aside after a round that made them dizzy, however easy it was", () => {
    for (const preset of PRESET_CHOICES) expect(standingNow(plan({ preset }), { dizzy: true, unwell: true }, [b({ comfort: "dizzy" })])).toBeNull();
    expect(standingNow(plan(), { dizzy: true, unwell: false }, [b()])).toBeNull();      // days later, and still nobody has set it again
  });

  it("is never harder than Purna itself would be, for a day after they felt tired or dizzy", () => {
    const days: SessionBrief[][] = [
      [], [b({ comfort: "tired" })], [b({ comfort: "dizzy" })], [b({ preset: "easy", hintDelayS: 4, comfort: "tired" })], [b(), b({ comfort: "tired" })],
      [b({ preset: "hard", leftHits: 1, hints: 4 }), b({ comfort: "tired" })], [b({ preset: "challenge", hintDelayS: 10, comfort: "tired" })], [b({ check: "A", preset: "dense", comfort: "tired" })],
      [b({ check: "B", preset: "dense", comfort: "dizzy" }), b({ preset: "hard" })], [b({ leftHits: 6, hints: 0 }), b({ leftHits: 6, hints: 0, comfort: "tired" })],
    ];
    for (const rounds of days) for (const preset of PRESET_CHOICES) for (const hintDelayS of HINT_DELAYS) {
      const own = rounds.some((r) => !r.check) ? suggestNext(rounds) : { preset: "easy" as const, hintDelayS: 6 }, p = plan({ preset, hintDelayS, follow: true }), now = standingNow(p, unwell, rounds)!;
      expect(size(now.preset)).toBeLessThanOrEqual(Math.min(size(own.preset), size(preset)));
      expect(now.hintDelayS).toBeLessThanOrEqual(Math.min(own.hintDelayS, hintDelayS));
      expect(now).toMatchObject({ side: "R", stands: true, follow: false, eased: true });
    }
  });

  it("says so only when it has changed something", () => {
    expect(standingNow(plan({ preset: "easy", hintDelayS: 4 }), unwell, [b({ comfort: "tired" })])).toEqual(plan({ preset: "easy", hintDelayS: 4 }));
    expect(standingNow(plan({ follow: false }), unwell, [b({ preset: "hard", hintDelayS: 10, comfort: "tired" })])).toEqual(plan({ follow: false }));
    expect(standingNow(plan(), unwell, [b({ comfort: "tired" })])).toEqual(plan({ preset: "standard", hintDelayS: 6, eased: true }));
  });
});

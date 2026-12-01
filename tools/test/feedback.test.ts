// Clinician feedback, Dec 2026: simple end feedback, a Challenge level above Hard, and the absolute Centre of Cancellation.
import { describe, expect, it } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { CHALLENGE_MIN_DELAY_S, PRESETS, withDefaults } from "../../Assets/Scripts/Core/PurnaTypes";
import { absoluteCoc } from "../../Assets/Scripts/Core/Metrics";
import { simpleLine } from "../../Assets/Scripts/Core/Report";
import { runPlayer } from "./bench";

const ISO = "2026-12-03T09:30:12.000Z";

describe("simple feedback", () => {
  it("defaults to the replay and is recorded in the session", () => {
    expect(withDefaults().feedback).toBe("replay");
    expect(withDefaults({ feedback: "simple" }).feedback).toBe("simple");
    expect(withDefaults({ feedback: "loud" as never }).feedback).toBe("replay");
    const e = new PurnaEngine({ feedback: "simple" });
    e.start(0);
    expect(e.report(ISO, "s_f").settings.feedback).toBe("simple");
  });

  it("says one plain line that counts what was found and names no side", () => {
    const all = runPlayer("healthy", 7);
    expect(simpleLine(all)).toBe(`You found all ${all.near.leftTotal + all.near.rightTotal} lamps. Well done.`);
    const some = runPlayer("leftNeglect", 7);
    const found = some.near.leftHits + some.near.rightHits;
    expect(found).toBeGreaterThan(0);
    expect(simpleLine(some)).toBe(`You found ${found} lamps today. Well done.`);
    expect(simpleLine({ ...some, settings: { ...some.settings, theme: "cups" } })).toMatch(/cups/);
    const one = { ...some, near: { ...some.near, leftHits: 0, rightHits: 1 } };
    expect(simpleLine({ ...one, settings: { ...one.settings, theme: "apples" } })).toBe("You found 1 apple today. Well done.");
    const none = { ...some, near: { ...some.near, leftHits: 0, rightHits: 0 } };
    expect(simpleLine(none)).toBe("Thank you for practising today.");
    for (const s of [all, some, none]) expect(simpleLine(s)).not.toMatch(/left|right|miss/i);
  });
});

describe("Challenge", () => {
  it("uses Dense's table, the drifting lamps and a wait of at least 10 s", () => {
    expect(PRESETS.challenge).toEqual(PRESETS.dense);
    const s = withDefaults({ preset: "challenge", hintDelayS: 4, drift: false });
    expect(s).toMatchObject({ preset: "challenge", drift: true, hintDelayS: CHALLENGE_MIN_DELAY_S });
    expect(withDefaults({ preset: "challenge", hintDelayS: 15 }).hintDelayS).toBe(15);
    const e = new PurnaEngine({ preset: "challenge", seed: 5 });
    e.start(0);
    expect(e.phase).toBe("drift");
    expect(e.items("near").filter((i) => i.kind === "whole").length).toBe(20);
  });
});

describe("absolute Centre of Cancellation", () => {
  it("is the size of the bias whichever way it points", () => {
    expect(absoluteCoc(null)).toBeNull();
    expect(absoluteCoc(-0.4213)).toBe(0.421);
    expect(absoluteCoc(0.3)).toBe(0.3);
    expect(absoluteCoc(0)).toBe(0);
  });
});

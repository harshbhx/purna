// The way through a sitting in the headset: every screen, and what leads on from it.
import { describe, expect, it } from "vitest";
import { after, type Screen, type Sitting, type Step } from "@/lib/xr-flow";

const walk = (from: Screen, steps: Step[], is: Sitting = { learn: false, theirs: false }) => steps.reduce<Screen>((s, x) => after(s, x, is), from);

describe("a sitting", () => {
  it("goes from the table to the flower without leaving the headset", () => {
    expect(walk("place", ["set"])).toBe("choose");
    expect(walk("place", ["set", "start", "finish", "fine"])).toBe("flower");
    expect(walk("place", ["set", "start", "over", "tired"])).toBe("flower");
    expect(walk("flower", ["done"])).toBe("done");
  });
  it("shows the rule before the first round only", () => {
    expect(walk("choose", ["start"], { learn: true, theirs: false })).toBe("learn");
    expect(walk("learn", ["ok"])).toBe("round");
    expect(walk("flower", ["again"])).toBe("round");
  });
  it("the very first time it goes from the table straight to trying it, and the things to choose from come after that round", () => {
    const first = { learn: true, theirs: false, first: true };
    expect(walk("place", ["set"], first)).toBe("learn");
    expect(walk("place", ["set", "ok", "over", "fine"], first)).toBe("flower");
    expect(walk("flower", ["again"], { ...first, learn: false })).toBe("choose");
    expect(walk("learn", ["move", "set"], first), "a table that was set down in the wrong place").toBe("learn");
    expect(walk("place", ["set"], { ...first, trying: true }), "but a test of the headset stays a test").toBe("see");
  });
  it("another round follows at once, but after the therapist's round there's something to choose", () => {
    expect(walk("flower", ["again"], { learn: false, theirs: false })).toBe("round");
    expect(walk("flower", ["again"], { learn: false, theirs: true })).toBe("choose");
  });
  it("pauses when the headset's menu opens, and only a press goes on", () => {
    expect(walk("round", ["menu"])).toBe("paused");
    expect(walk("paused", ["menu", "over", "set", "start"])).toBe("paused");
    expect(walk("paused", ["on"])).toBe("round");
    expect(walk("paused", ["finish"])).toBe("feel");
  });
  it("lets the table be set down again before a round and from its pause, and goes on from there", () => {
    expect(walk("choose", ["move"])).toBe("place");
    expect(walk("choose", ["move", "set"])).toBe("choose");
    const mid = { learn: false, theirs: false, mid: true };
    expect(walk("paused", ["move"], mid)).toBe("place");
    expect(walk("paused", ["move", "set"], mid), "the round is still waiting").toBe("paused");
    expect(walk("paused", ["move", "set", "on"], mid)).toBe("round");
    expect(walk("paused", ["move", "finish"], mid), "somebody who watches along ends it meanwhile").toBe("feel");
    for (const s of ["round", "feel", "flower", "dizzy", "done"] as Screen[]) expect(after(s, "move", mid), s).toBe(s);
    expect(after("place", "finish", { learn: false, theirs: false })).toBe("place");
  });
  it("whoever changes their mind before the first round can stop there too", () => {
    expect(walk("choose", ["finish"])).toBe("done");
    expect(walk("choose", ["start", "finish"], { learn: true, theirs: false })).toBe("done");
  });
  it("dizzy ends it: no flower and no other round", () => {
    expect(walk("feel", ["dizzy"])).toBe("dizzy");
    expect(walk("dizzy", ["again", "start", "on", "fine", "ok"])).toBe("dizzy");
    expect(walk("dizzy", ["over"])).toBe("done");
  });
  it("ignores what doesn't belong to a screen, and never leaves a dead end", () => {
    const all: Step[] = ["set", "start", "ok", "finish", "over", "menu", "on", "fine", "tired", "dizzy", "again", "done"];
    for (const s of ["place", "choose", "learn", "round", "paused", "feel", "dizzy", "flower"] as Screen[]) {
      expect(all.some((x) => after(s, x, { learn: false, theirs: false }) !== s), s).toBe(true);
    }
    for (const x of all) expect(after("done", x, { learn: true, theirs: true })).toBe("done");
  });
});

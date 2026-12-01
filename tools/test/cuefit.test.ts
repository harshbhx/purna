// The hint fits the person: the cue mode (bell, beam or both), the adaptive wait, and the sound check.
import { describe, expect, it } from "vitest";
import { ADAPT_MAX_S, CueTracker, adaptBounds, median, nextWait } from "../../Assets/Scripts/Core/CueEngine";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, withDefaults } from "../../Assets/Scripts/Core/PurnaTypes";
import { SOUND_CHECK_PER_SIDE, scoreSoundCheck, soundCheckPlan, soundCheckWords } from "../../Assets/Scripts/Core/SoundCheck";

describe("median and bounds", () => {
  it("takes the middle value", () => {
    expect(median([])).toBe(0);
    expect(median([3])).toBe(3);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
  it("keeps the wait between half and double the start, inside 2-30 s", () => {
    expect(adaptBounds(6)).toEqual({ min: 3, max: 12 });
    expect(adaptBounds(2)).toEqual({ min: 2, max: 4 });
    expect(adaptBounds(20)).toEqual({ min: 10, max: ADAPT_MAX_S });
    expect(adaptBounds(1)).toEqual({ min: 1, max: 2 });
  });
});

describe("nextWait", () => {
  it("needs two finds before it moves", () => {
    expect(nextWait(6, 6, [1])).toBe(6);
  });
  it("moves halfway toward twice the median find time", () => {
    // median 2 s → target 4 s; halfway from 6 is 5.
    expect(nextWait(6, 6, [2, 2])).toBe(5);
    // median 5 s → target 10 s; halfway from 6 is 8.
    expect(nextWait(6, 6, [5, 5, 5])).toBe(8);
  });
  it("never leaves the bounds", () => {
    expect(nextWait(3.2, 6, [0.5, 0.5, 0.5])).toBe(3);
    expect(nextWait(11, 6, [20, 20, 20])).toBe(12);
  });
});

describe("adaptive CueTracker", () => {
  it("a quick searcher gets the hint sooner; every wait used is logged", () => {
    const c = new CueTracker(6, 3, "L", { adaptive: true });
    c.startTask(0);
    // Four finds, 1.5 s apart, none hinted.
    for (const t of [1.5, 3, 4.5, 6]) c.onLit(t, "R");
    expect(c.currentDelayS).toBeLessThan(6);
    expect(c.currentDelayS).toBeGreaterThanOrEqual(3);
    const d = c.currentDelayS;
    // Now stuck: Hint 1 comes after the adapted wait, not after 6 s.
    let fired = -1;
    for (let t = 6; t < 20; t = Math.round((t + 0.05) * 100) / 100) {
      if (c.update(t, 3) === "hint1") { fired = t; break; }
    }
    expect(fired).toBeCloseTo(6 + d, 1);
    expect(c.waitsLog).toEqual([d]);
  });

  it("a slow searcher gets a longer wait, up to double", () => {
    const c = new CueTracker(6, 3, "L", { adaptive: true });
    c.startTask(0);
    let t = 0;
    for (let i = 0; i < 8; i++) { t += 9; c.onLit(t, "R"); }
    expect(c.currentDelayS).toBe(12);
  });

  it("hinted finds don't tune the wait", () => {
    const c = new CueTracker(6, 3, "L", { adaptive: true });
    c.startTask(0);
    c.update(6, 2); // Hint 1
    c.onLit(7, "L");
    c.update(13, 2); // Hint 1 again
    c.onLit(13.5, "L");
    expect(c.currentDelayS).toBe(6);
    expect(c.waitsLog).toEqual([6, 6]);
  });

  it("fixed by default: the wait never moves", () => {
    const c = new CueTracker(6, 3);
    c.startTask(0);
    for (const t of [1, 2, 3, 4, 5]) c.onLit(t, "R");
    expect(c.currentDelayS).toBe(6);
  });
});

describe("cue mode", () => {
  it("bell only: no beam at the start and hints never raise it", () => {
    const s = withDefaults({ cueMode: "sound", beamStart: 3 });
    expect(s.beamStart).toBe(0);
    const c = new CueTracker(6, 3, "L", { light: false });
    expect(c.beamLevel).toBe(0);
    c.startTask(0);
    expect(c.update(6, 2)).toBe("hint1");
    expect(c.beamLevel).toBe(0);
  });

  it("unknown values fall back to both, fixed", () => {
    const s = withDefaults({ cueMode: "loud" as never, adaptiveDelay: "yes" as never });
    expect(s.cueMode).toBe("both");
    expect(s.adaptiveDelay).toBe(false);
  });

  it("records the hand behind each pinch, and the hand said at setup", () => {
    expect(withDefaults({}).hand).toBe("either");
    expect(withDefaults({ hand: "R" }).hand).toBe("R");
    expect(withDefaults({ hand: "both" as never }).hand).toBe("either");
    const e = new PurnaEngine({ hand: "R", seed: 4 });
    e.start(0);
    const whole = e.items("near").filter((i) => i.kind === "whole");
    const chipped = e.items("near").filter((i) => i.kind === "chipped");
    e.pinch(1, whole[0].id, 0, "R");
    e.pinch(2, whole[1].id, 0, "L");
    e.pinch(3, whole[1].id, 0, "R"); // a revisit keeps its hand too
    e.pinch(9, chipped[0].id, 0, "R");
    e.pinch(10, whole[2].id, 0); // unknown: the browser, or look to light
    e.pinch(11, whole[3].id, 0, "X" as never);
    const r = e.report("2026-12-01T10:00:00.000Z", "s_hand");
    expect(r.settings.hand).toBe("R");
    expect(r.near.events.map((ev) => ev.hand)).toEqual(["R", "L", "R", "R", undefined, undefined]);
    expect(r.near.hands).toEqual({ left: 1, right: 3 });
    // No hand known for any pinch: the count is left out, not shown as zero.
    const b = new PurnaEngine({ seed: 4 });
    b.start(0);
    b.pinch(1, b.items("near")[0].id, 0);
    expect(b.report("2026-12-01T10:00:00.000Z", "s_nohand").near.hands).toBeUndefined();
  });

  it("takes the therapist's bell loudness, and falls back to normal", () => {
    expect(withDefaults({}).bellVolume).toBe("normal");
    expect(withDefaults({ bellVolume: "soft" }).bellVolume).toBe("soft");
    expect(withDefaults({ bellVolume: "loud" }).bellVolume).toBe("loud");
    expect(withDefaults({ bellVolume: "max" as never }).bellVolume).toBe("normal");
    expect(BELL_GAIN.soft).toBeLessThan(BELL_GAIN.normal);
    expect(BELL_GAIN.loud).toBeGreaterThan(BELL_GAIN.normal);
    const e = new PurnaEngine({ bellVolume: "loud" });
    e.start(0);
    expect(e.report("2026-12-01T10:00:00.000Z", "s_bell").settings.bellVolume).toBe("loud");
  });

  it("the engine tells the Lens which senses a hint uses", () => {
    const both = new PurnaEngine({ seed: 1 }).start(0);
    expect([both.cueSound, both.cueLight]).toEqual([true, true]);
    const sound = new PurnaEngine({ seed: 1, cueMode: "sound" }).start(0);
    expect([sound.cueSound, sound.cueLight, sound.beamLevel]).toEqual([true, false, 0]);
    const light = new PurnaEngine({ seed: 1, cueMode: "light" }).start(0);
    expect([light.cueSound, light.cueLight]).toEqual([false, true]);
    expect(light.cueDelayS).toBe(6);
  });
});

describe("sound check", () => {
  it("plays three bells from each side in a seeded order", () => {
    const p = soundCheckPlan(42);
    expect(p).toHaveLength(2 * SOUND_CHECK_PER_SIDE);
    expect(p.filter((s) => s === "L")).toHaveLength(SOUND_CHECK_PER_SIDE);
    expect(soundCheckPlan(42)).toEqual(p);
  });

  it("all placed right → bell and beam", () => {
    const p = soundCheckPlan(7);
    const r = scoreSoundCheck(p, p.slice(), "L");
    expect(r).toMatchObject({ leftCorrect: 3, rightCorrect: 3, wrongSide: 0, missed: 0, suggested: "both" });
    expect(soundCheckWords(r)).toContain("Bell and beam suggested");
  });

  it("one missed on each side still passes", () => {
    const p = soundCheckPlan(7);
    const missL = p.indexOf("L"), missR = p.indexOf("R");
    const a = p.map((s, i) => (i === missL || i === missR ? null : s));
    expect(scoreSoundCheck(p, a, "L").suggested).toBe("both");
  });

  it("a left bell heard on the right → beam only, even once", () => {
    const p = soundCheckPlan(7);
    const i = p.indexOf("L");
    const a = p.map((s, j) => (j === i ? "R" : s));
    const r = scoreSoundCheck(p, a, "L");
    expect(r.wrongSide).toBe(1);
    expect(r.suggested).toBe("light");
    expect(soundCheckWords(r)).toContain("wrong side");
  });

  it("missing the neglected side twice → beam only", () => {
    const p = soundCheckPlan(9);
    let n = 0;
    const a = p.map((s) => (s === "R" && n++ < 2 ? null : s));
    expect(scoreSoundCheck(p, a, "R").suggested).toBe("light");
  });

  it("no answers → beam only", () => {
    expect(scoreSoundCheck(soundCheckPlan(1), [], "L").suggested).toBe("light");
  });
});

describe("session report", () => {
  it("logs the cue mode, the waits and the sound check", () => {
    const e = new PurnaEngine({ seed: 3, adaptiveDelay: true, cueMode: "light" });
    const p = soundCheckPlan(3);
    e.setSoundCheck(scoreSoundCheck(p, p.slice(), "L"));
    e.start(0);
    for (let t = 0; t <= 20; t = Math.round((t + 0.1) * 10) / 10) e.tick(t, 0);
    const s = e.report("2026-12-01T10:00:00.000Z", "s_test_cue");
    expect(s.settings.cueMode).toBe("light");
    expect(s.settings.adaptiveDelay).toBe(true);
    expect(s.cues.waits).toEqual([6]);
    expect(s.cues.delayEndS).toBe(6);
    expect(s.soundCheck?.suggested).toBe("both");
  });
});

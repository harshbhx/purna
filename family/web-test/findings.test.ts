// The rules behind the therapist's findings (lib/findings.ts): when each one speaks, and when it must stay quiet.
import { describe, expect, it } from "vitest";
import { findings, headline, usable, type Finding } from "@/lib/findings";
import type { ExampleClinic } from "@/lib/clinic";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";
import clinicJson from "../web/public/demo/clinic.json";

type Side = "L" | "R";
interface Want {
  /** Whole ones found on each side, out of `of`: from the middle of the table outward unless `lost` names others. */
  left?: number; right?: number; of?: number;
  /** Which whole ones on the left aren't found, by where they stand. */
  lost?: (i: { x: number; u: number }) => boolean;
  start?: "left" | "right";
  cuedLeft?: number; cuedRight?: number; firstHint?: number | null;
  /** Broken ones touched, by the side of the gap; on which half of the table they stood. */
  gapL?: number; gapR?: number; half?: Side; slips?: number;
  times?: [number | null, number | null, number | null];
  back?: number; tidy?: number | null; side?: Side; level?: SessionJson["settings"]["preset"]; felt?: SessionJson["comfort"]; on?: string; seconds?: number;
  lines?: number; marked?: number; turnL?: number; turnR?: number; check?: SessionJson["soundCheck"]; cue?: "both" | "sound" | "light"; wait?: number;
}
const base = (demoJson as unknown as SessionJson[])[0];
let made = 0;

/** One round, with exactly what a rule needs and nothing else to find. */
function round(w: Want = {}): SessionJson {
  const of = w.of ?? 6, items: SessionJson["near"]["items"] = [], id = () => items.length;
  // Whole ones: an even spread from the middle to the edge, far and near in turn.
  for (const s of ["L", "R"] as Side[]) for (let i = 0; i < of; i++) items.push({ id: id(), x: (s === "L" ? -1 : 1) * (6 + (i * 24) / Math.max(1, of - 1)), u: i % 2 ? 9 : -9, kind: "whole", chip: null, side: s });
  for (const s of ["L", "R"] as Side[]) for (const c of ["L", "R"] as Side[]) for (let i = 0; i < 6; i++) items.push({ id: id(), x: (s === "L" ? -1 : 1) * (8 + i * 4), u: 16, kind: "chipped", chip: c, side: s });
  const whole = (s: Side) => items.filter((i) => i.kind === "whole" && i.side === s), left = w.lost ? whole("L").filter((i) => !w.lost!(i)) : whole("L").slice(0, w.left ?? of), right = whole("R").slice(0, w.right ?? of);
  const order = w.start === "right" ? [...right.slice().reverse(), ...left] : [...left.slice().reverse(), ...right], cued = new Set([...left.slice(0, w.cuedLeft ?? 0), ...right.slice(0, w.cuedRight ?? 0)].map((i) => i.id));
  const events: SessionJson["near"]["events"] = order.map((i, k) => ({ t: 2 + k * 2, id: i.id, r: "lit" as const, yaw: 0, ...(cued.has(i.id) ? { cued: true } : {}) }));
  const broken = (gap: Side, n: number) => { const all = items.filter((i) => i.kind === "chipped" && i.chip === gap), half = (s: Side) => all.filter((i) => i.side === s); return w.half ? half(w.half).slice(0, n) : Array.from({ length: n }, (_, i) => half(i % 2 ? "R" : "L")[i >> 1]); };
  [...broken("L", w.gapL ?? 0), ...broken("R", w.gapR ?? 0)].forEach((i, k) => events.push({ t: 40 + k, id: i.id, r: "chipped", yaw: 0, ...(k < (w.slips ?? 0) ? { slip: true } : {}) }));
  const n = ++made;
  return {
    ...base, sessionId: `s_test_${n}`, startedAt: new Date(Date.UTC(2026, 10, 1) + n * 864e5).toISOString(), durationS: w.seconds ?? 60, comfort: w.felt ?? "fine", lensVersion: w.on ?? "0.1.0-web",
    settings: { ...base.settings, bisect: w.lines !== undefined, side: w.side ?? "L", preset: w.level ?? "standard", cueMode: w.cue ?? "both", hintDelayS: w.wait ?? 6, adaptiveDelay: false },
    near: {
      ...base.near, items, events, leftHits: left.length, leftTotal: of, rightHits: right.length, rightTotal: of, fpChipLeft: w.gapL ?? 0, fpChipRight: w.gapR ?? 0,
      revisits: w.back ?? 0, bestR: w.tidy === undefined ? 0.8 : w.tidy, timeByColumnS: w.times ?? [2, 2, 2], possibleSlips: w.slips ?? 0, cuedFinds: { left: w.cuedLeft ?? 0, right: w.cuedRight ?? 0 },
    },
    head: { ...base.head, maxLeftDeg: w.turnL ?? 24, maxRightDeg: w.turnR ?? 24 },
    cues: { ...base.cues, hint1: w.cuedLeft || w.cuedRight ? 1 : 0, hint2: 0, firstHintS: w.firstHint === undefined ? null : w.firstHint },
    bisection: w.lines === undefined ? undefined : { meanDevPct: w.lines, lines: Array.from({ length: 5 }, (_, i) => ({ x0: -10, x1: 10, u: 0, mark: i < (w.marked ?? 5) ? 1 : null })) },
    soundCheck: w.check,
  };
}
/** `n` rounds alike, or a list oldest first; newest first out, as the API sends them. */
const rounds = (n: number, w: Want = {}) => Array.from({ length: n }, () => round(w)).reverse();
const story = (...ws: Want[]) => ws.map(round).reverse();
/** The same round on five days: enough of them, before and after, for a change to be clear. */
const before = (w: Want): Want[] => Array.from({ length: 5 }, () => w);
const ids = (ss: SessionJson[]) => findings(ss).map((f) => f.id);
const one = (ss: SessionJson[], id: Finding["id"]) => findings(ss).find((f) => f.id === id);

describe("a finding needs enough to go on", () => {
  it("says nothing without rounds, and only that there are too few under three", () => {
    expect(findings([])).toEqual([]);
    expect(ids(rounds(1, { left: 1 }))).toEqual(["few"]);
    expect(ids(rounds(2, { left: 1, gapL: 5 }))).toEqual(["few"]);
    expect(one(rounds(2), "few")!.numbers).toBe("2 of 4 rounds before Purna compares the start with now. Findings start at 3.");
    expect(one(rounds(3), "few")!.numbers).toBe("3 of 4 rounds before Purna compares the start with now.");
    expect(ids(rounds(4))).not.toContain("few");
    // The side was put right after five rounds: those don't count toward the four.
    expect(one(story({}, {}, {}, {}, {}, { side: "R" }), "few")!.numbers).toBe("1 of 4 rounds on the right before Purna compares the start with now. Findings start at 3.");
  });
  it("leaves out a round that was stopped straight away, and rounds set for the other side", () => {
    const quick = round({ left: 0, right: 1, seconds: 6 }), right = round({ side: "R" }), left = rounds(3);
    expect(usable([...left, quick, right])).toHaveLength(3);
    expect(ids([...left.slice(0, 2), quick])).toEqual(["few"]);
  });
  it("says so when no rule finds anything", () => {
    // One missed here and there, on either side: not enough for any rule.
    expect(ids(story({ left: 5 }, {}, { right: 5 }, {}, {}))).toEqual(["nothing"]);
  });
});

describe("which side things are missed on", () => {
  it("names the side, with how many on each", () => {
    const f = one(rounds(5, { left: 3 }), "side")!;
    expect(f.title).toBe("Misses more on the left");
    expect(f.numbers).toBe("Not found: 15 of 30 on the left, 0 of 30 on the right, in the last 5 rounds.");
    expect(f.picture).toMatchObject({ kind: "sides", left: 50, right: 100 });
  });
  it("mirrors for the right side", () => {
    const f = one(rounds(4, { right: 3, side: "R" }), "side")!;
    expect(f.title).toBe("Misses more on the right");
    expect(f.numbers).toBe("Not found: 12 of 24 on the right, 0 of 24 on the left, in the last 4 rounds.");
  });
  it("stays quiet for a couple of misses", () => {
    expect(ids(story({ left: 5 }, { left: 5 }, {}, {}, {}))).not.toContain("side");
  });
  it("points out misses on the side that isn't being practised, and misses everywhere", () => {
    expect(one(rounds(4, { right: 4 }), "opposite")!.title).toBe("Misses more on the right, not on the side being practised");
    expect(ids(rounds(4, { left: 5, right: 5 }))).toContain("both");
  });
  it("says first to call the family, if misses on the side they usually notice are new", () => {
    for (const f of [one(rounds(4, { right: 4 }), "opposite")!, one(rounds(4, { left: 5, right: 5 }), "both")!]) expect(f.read, f.id).toMatch(/^If this is new, call the family today: a sudden change can be a new stroke\. (The wrong side|Missing things everywhere)/);
    // Eight days of finding everything on the right, then three that didn't: the same line as in the list, before every other.
    const sudden = story(...Array.from({ length: 8 }, () => ({ left: 3 })), ...Array.from({ length: 3 }, () => ({ left: 3, right: 4 }))), f = findings(sudden);
    expect(f[0]).toMatchObject({ id: "other", title: "Suddenly missing more on the right too", numbers: "Not found on the right: 6 of 30, in the last 5 rounds." });
    expect(f[0].read).toMatch(/^Call the family today and ask how they are: a sudden change can be a new stroke/);
    expect(ids(story(...Array.from({ length: 11 }, () => ({ left: 3, right: 5 }))))).not.toContain("other");
  });
  it("calls it everything only when nothing was missed and neither side is slower", () => {
    expect(ids(rounds(5))).toEqual(["everything"]);
    expect(ids(story({}, {}, {}, {}, { left: 5 }))).not.toContain("everything");
  });
});

describe("where on the table", () => {
  it("sees the edge, the far side, and the corner", () => {
    expect(one(rounds(5, { of: 8, lost: (i) => i.x < -17 }), "where")).toMatchObject({ title: "What’s missed is mostly toward the left edge", numbers: "Not found on the left: 20 of 20 toward the edge, 0 of 20 toward the middle." });
    expect(one(rounds(5, { of: 8, lost: (i) => i.u < 0 }), "where")!.title).toBe("On the left, misses more on the far side of the table");
    expect(one(rounds(5, { of: 8, lost: (i) => i.u > 0 }), "where")!.title).toBe("On the left, misses more on the near side of the table");
    const corner = one(rounds(5, { of: 8, lost: (i) => i.u < 0 && i.x < -17 }), "where")!;
    expect(corner.title).toBe("What’s missed is mostly in the far left corner");
    expect(corner.numbers).toMatch(/toward the edge.*; .*on the far side/);
  });
  it("needs four missed", () => {
    expect(ids(story({ left: 5 }, { left: 5 }, { left: 5 }, {}, {}))).not.toContain("where");
  });
});

describe("where the search starts", () => {
  it("counts starts in the right third for left neglect", () => {
    const f = one(rounds(5, { start: "right" }), "start")!;
    expect(f.numbers).toBe("The first find was in the right third of the table in 5 of the last 5 rounds.");
    expect(f.picture).toEqual({ kind: "rounds", marks: [true, true, true, true, true] });
    expect(ids(story({ start: "right" }, { start: "left" }, { start: "right" }, { start: "left" }, { start: "left" }))).not.toContain("start");
  });
  it("never reads anything into a start on the left for right neglect", () => {
    expect(ids(rounds(5, { side: "R", right: 3, start: "left" }))).not.toContain("start");
    expect(ids(rounds(5, { side: "R", right: 3, start: "right" }))).not.toContain("start");
  });
  it("notices when starts move to the left", () => {
    expect(one(story(...before({ start: "right" }), ...before({ start: "left" })), "start-now")!.numbers).toBe("In 0 of the first 3 rounds, and 3 of the last 3.");
  });
});

describe("what the hint did", () => {
  it("counts finds that came only after one, on each side", () => {
    const f = one(rounds(5, { left: 4, cuedLeft: 2, cuedRight: 0, firstHint: 9 }), "cued")!;
    expect(f.title).toBe("Finds most of the left only after a hint");
    expect(f.numbers).toMatch(/^10 of 20 finds on the left came after a hint, and 0 of 30 on the right, in the last 5 rounds\. Before the first hint of a round: \d+ of 30\.$/);
    expect(one(rounds(5, { right: 4, cuedRight: 1, side: "R" }), "cued")!.title).toBe("Finds some of the right only after a hint");
    expect(ids(rounds(5, { left: 4 }))).not.toContain("cued");
  });
  it("wonders whether they wait for it, when the share rises and the total doesn't fall", () => {
    const wait = story(...before({}), ...before({ cuedLeft: 3 }));
    expect(one(wait, "waiting")!.numbers).toBe("0 of 18 finds there in the first 3 rounds, 9 of 18 in the last 3.");
    expect(one(wait, "waiting")!.read).toMatch(/^They may be/);
    expect(ids(wait)).not.toContain("cued");
    expect(ids(story(...before({}), ...before({ left: 3, cuedLeft: 2 })))).not.toContain("waiting");
  });
  it("sees more found without a hint, but only at the same level with the same wait", () => {
    const better: Want[] = [...before({ left: 2 }), ...before({ left: 6 })];
    expect(one(story(...better), "alone")!.numbers).toBe("6 of 18 in the first 3 rounds, 18 of 18 in the last 3, at the same level with the same wait.");
    expect(ids(story(...better.map((w, i) => ({ ...w, wait: i < 5 ? 6 : 10 }))))).not.toContain("alone");
    expect(ids(story(...better.map((w, i) => ({ ...w, level: i < 5 ? ("easy" as const) : ("standard" as const) }))))).not.toContain("alone");
  });
  it("never tells of a change from rounds played another way than the latest", () => {
    // Clearer and clearer on a phone; then three rounds in a headset, in which hardly any of it is so.
    const phone: Want[] = [...before({ left: 2, turnL: 10, tidy: 0.3, start: "right" }), ...before({ left: 6, turnL: 30, tidy: 0.9 })], changes = ["alone", "turns", "tidier", "start-now"];
    expect(ids(story(...phone))).toEqual(expect.arrayContaining(changes));
    for (const other of [{ on: "0.1.0-webxr" }, { cue: "light" as const }, { level: "hard" as const }]) {
      const now = ids(story(...phone, ...Array.from({ length: 3 }, () => ({ left: 1, turnL: 3, tidy: 0.2, start: "right" as const, ...other }))));
      expect(now.filter((x) => changes.includes(x)), JSON.stringify(other)).toEqual([]);
    }
  });
  it("says nothing about hints for older rounds that didn't keep it", () => {
    const old = rounds(5, { left: 4, cuedLeft: 2 }).map((s) => ({ ...s, near: { ...s.near, cuedFinds: undefined } }));
    expect(ids(old).filter((x) => x === "cued" || x === "waiting")).toEqual([]);
  });
});

describe("slower on one side", () => {
  it("gives the seconds, and asks about the visual fields only when everything was found", () => {
    const field = one(rounds(5, { times: [3.2, 2, 1.8] }), "slower")!;
    expect(field.title).toBe("Finds everything, but takes longer on the left");
    expect(field.numbers).toBe("3.2 s to find one in the left third of the table, 1.8 s in the right. Slower there in 5 of the last 5 rounds.");
    expect(field.read).toContain("Purna can’t tell that from neglect");
    expect(field.term).toBe("hemianopia");
    const missing = one(rounds(5, { left: 3, times: [6, 2, 1.8] }), "slower")!;
    expect(missing.title).toBe("Takes longer on the left");
    expect(missing.read).toBeUndefined();
    expect(one(rounds(5, { times: [1.8, 2, 3.4], side: "R" }), "slower")!.title).toBe("Finds everything, but takes longer on the right");
  });
  it("ignores small differences, one slow round, and thirds where nothing was found", () => {
    expect(ids(rounds(5, { times: [2.3, 2, 1.8] }))).not.toContain("slower");
    expect(ids(story({}, {}, {}, {}, { times: [9, 2, 2] }))).not.toContain("slower");
    expect(ids(rounds(5, { left: 1, times: [null, 2, 2] }))).not.toContain("slower");
  });
});

describe("broken ones taken for whole", () => {
  it("says object-centred only when they stood on both halves of the table", () => {
    const wide = one(rounds(4, { gapL: 4 }), "objects")!;
    expect(wide.title).toBe("Takes things broken on their left for whole");
    expect(wide.numbers).toBe("Touched 16 with the gap on the left and 0 with the gap on the right, in the last 4 rounds. 8 stood on the left of the table and 8 on the right.");
    expect(wide.read).toMatch(/^Possible object-centred neglect/);
    expect(one(rounds(4, { gapL: 3, half: "L" }), "objects")!.read).toMatch(/part of missing that side/);
    expect(one(rounds(4, { gapR: 4, side: "R" }), "objects")!.title).toBe("Takes things broken on their right for whole");
  });
  it("doesn't count slips of the hand, and says how many it left out", () => {
    expect(ids(rounds(3, { gapL: 2, slips: 2 }))).not.toContain("objects");
    expect(one(rounds(3, { gapL: 4, slips: 1 }), "objects")!.numbers).toMatch(/3 more look like a slip of the hand and aren’t counted\.$/);
  });
  it("asks whether the task is clear when both kinds are touched", () => {
    const f = one(rounds(3, { gapL: 2, gapR: 2 }), "broken")!;
    expect(f.numbers).toBe("6 with the gap on the left and 6 with the gap on the right, in the last 3 rounds.");
    expect(f.read).toContain("the task is clear");
    expect(ids(rounds(5, { gapL: 1 }).map((s, i) => (i > 1 ? round() : s)))).not.toContain("objects");
  });
});

describe("line halving", () => {
  it("reads the direction against the side being practised", () => {
    const away = one(story({ lines: 14 }, { lines: 10 }, {}), "halving")!;
    expect(away.title).toBe("Marks the middle of lines too far to the right");
    expect(away.numbers).toBe("12% of half the line to the right on average, the same way in 2 of 2 rounds with lines.");
    expect(away.read).toBe("With left neglect, marks usually fall that way.");
    expect(one(story({ lines: -9 }, { lines: -11 }, {}), "halving")!.read).toMatch(/visual field cut on the left, marks often fall that way/);
    expect(one(story({ lines: -9, side: "R" }, { lines: -11, side: "R" }, { side: "R" }), "halving")!.read).toBe("With right neglect, marks usually fall that way.");
  });
  it("needs two rounds, three marked lines in each, and one direction", () => {
    expect(ids(story({ lines: 20 }, {}, {}))).not.toContain("halving");
    expect(ids(story({ lines: 20, marked: 2 }, { lines: 20 }, {}))).not.toContain("halving");
    expect(ids(story({ lines: 30 }, { lines: -8 }, {}))).not.toContain("halving");
    expect(ids(story({ lines: 3 }, { lines: 4 }, {}))).not.toContain("halving");
  });
});

describe("turning, order and going back", () => {
  it("compares turning only between rounds played the same way", () => {
    const more: Want[] = [9, 10, 8, 9, 10, 24, 26, 25, 24, 26].map((turnL) => ({ turnL }));
    expect(one(story(...more), "turns")!.numbers).toBe("Up to 9° in the first 3 rounds, 25° in the last 3.");
    expect(one(story(...more), "turns")!.rule).toContain("moved by hand");
    expect(ids(story(...more.map((w, i) => ({ ...w, on: i < 5 ? "0.1.0-web" : "0.1.0-webxr" }))))).not.toContain("turns");
    expect(one(rounds(4, { turnL: 4, left: 2 }), "turns-little")!.numbers).toMatch(/^At most 4° in each of the last 3 rounds/);
    expect(one(rounds(4, { turnR: 4, right: 2, side: "R" }), "turns-little")!.title).toBe("Hardly turns to the right");
  });
  it("sees a tidier order and going back to ones already found", () => {
    expect(one(story(...[0.4, 0.5, 0.45, 0.4, 0.5, 0.8, 0.9, 0.85, 0.8, 0.9].map((tidy) => ({ tidy }))), "tidier")!.numbers).toMatch(/^0\.45 in the first 3 rounds, 0\.85 in the last 3/);
    expect(one(rounds(3, { back: 3 }), "back")!.numbers).toBe("9 times in the last 3 rounds.");
    expect(ids(rounds(3, { back: 1 }))).not.toContain("back");
  });
});

describe("what to keep in mind", () => {
  it("says how they felt, what the sound check heard, and when rounds can't be compared", () => {
    expect(one(story({}, {}, {}, { felt: "dizzy" }), "dizzy")).toMatchObject({ title: "Felt dizzy in the latest round", group: "care" });
    expect(one(story({}, { felt: "dizzy" }, {}, {}), "dizzy")!.title).toBe("Felt dizzy in a recent round");
    expect(ids(story({ felt: "tired" }, {}, {}, {}))).not.toContain("tired");
    expect(one(story({ felt: "tired" }, {}, { felt: "tired" }, {}), "tired")!.numbers).toMatch(/^2 of the last 4 rounds: .+ and .+\.$/);
    const check = { leftCorrect: 1, leftTotal: 3, rightCorrect: 3, rightTotal: 3, wrongSide: 2, missed: 0, suggested: "light" as const };
    expect(one(story({ check }, {}, {}), "bell")!.read).toMatch(/^The latest round still used the bell/);
    expect(one(story({ check, cue: "light" }, { cue: "light" }, { cue: "light" }), "bell")!.read).toMatch(/^Hints are light alone/);
    expect(one(story({ level: "easy" }, { level: "easy" }, {}, {}), "level")!.numbers).toBe("2 rounds at Easy, 2 rounds at Standard.");
    expect(one(story({ on: "0.1.0" }, {}, {}, {}), "screens")!.numbers).toBe("3 on a screen, 1 on glasses.");
  });
  it("says when a headset couldn't see a hand: in the latest round, or in two of the last five", () => {
    const lost = (...at: number[]) => findings(rounds(6).map((s, i) => (at.includes(i) ? { ...s, hand: { asked: i + 1, waitedS: 7.6 } } : s))).find((f) => f.id === "hand");
    expect(lost(0)).toMatchObject({ group: "care", title: "The headset lost sight of a hand", numbers: "In the latest round: asked for it once, and waited 8 s." });
    expect(lost(0)!.read).toMatch(/^No hint comes while it waits/);
    expect(lost(1, 3)!.numbers).toBe("In 2 of the last 5 rounds: asked for it 6 times, and waited 15 s.");
    expect(lost(2)).toBeUndefined();
    expect(lost(5)).toBeUndefined();
  });
});

describe("the words", () => {
  const clinic = clinicJson as unknown as ExampleClinic, every = [...clinic.people.map((p) => p.sessions), (demoJson as unknown as SessionJson[]).slice().reverse(), rounds(5, { left: 2, right: 5, gapL: 3, gapR: 2, back: 3, lines: 12, turnL: 3 }), rounds(4, { side: "R", right: 2, gapR: 4, lines: -12 })];
  it("never diagnose, never judge, and always say the rule", () => {
    for (const ss of every) {
      for (const f of findings(ss)) {
        const text = [f.title, f.numbers, f.read ?? "", f.rule].join(" ");
        expect(text, f.id).not.toMatch(/abnormal|diagnos|deficit|impair|patient|suffer|fail|poor|wrong with|NaN|undefined|null|—/i);
        expect(f.rule.length, f.id).toBeGreaterThan(20);
        expect(f.numbers, f.id).toMatch(/\d/);
        if (f.read && /neglect/.test(f.read)) expect(f.read, f.id).toMatch(/possible|may|usually|can’t/i);
      }
    }
  });
  it("tells the four example people apart", () => {
    const of = (id: string) => ids(clinic.people.find((p) => p.id === id)!.sessions);
    expect(of("papa")).toEqual(expect.arrayContaining(["side", "start", "cued", "alone"]));
    expect(of("papa")).not.toContain("objects");
    expect(of("rosa")).toEqual(expect.arrayContaining(["side", "dizzy", "bell", "level"]));
    expect(of("rosa")).not.toContain("start");
    expect(of("tom")).toContain("objects");
    expect(of("tom")).not.toContain("side");
    expect(of("jean")).toEqual(["slower", "halving"]);
  });
});

describe("the first sentence", () => {
  const by = (id: string) => headline((clinicJson as unknown as ExampleClinic).people.find((p) => p.id === id)!.sessions);
  it("says what matters for each example person", () => {
    expect(by("papa").line).toBe("Finding more on the left: 28% in the first 3 rounds, 78% in the last 3.");
    expect(by("rosa").line).toBe("No clear change on the right at Standard yet: 75% in the first 2 rounds, 58% in the last 2.");
    expect(by("tom").line).toBe("Finds nearly everything on both sides, but takes things broken on their left for whole.");
    expect(by("jean").line).toBe("Finds everything on both sides, but takes longer on the left.");
    // A bad week in between is part of it, though the first three rounds and the last three were whole.
    const slow = { times: [3.2, 2, 1.8] as [number, number, number] }, whole = Array.from({ length: 3 }, () => slow), bad = (left: number) => ({ ...slow, left });
    expect(headline(story(...whole, ...whole)).line).toBe("Finds everything on both sides, but takes longer on the left.");
    expect(headline(story(...whole, bad(5), ...whole)).line).toBe("Finds nearly everything on both sides, but takes longer on the left.");
    expect(headline(story(...whole, bad(1), bad(0), bad(1), ...whole)).line).toMatch(/^No clear change on the left yet: 100%/);
  });
  it("says a change is nothing to go by when it could be chance, and when there are too few rounds", () => {
    // Three days and three days: better, but not yet enough to say so. Five and five are.
    expect(headline(story({ left: 2 }, { left: 2 }, { left: 2 }, { left: 5 }, { left: 5 }, { left: 5 })).line).toBe("No clear change on the left yet: 33% in the first 3 rounds, 83% in the last 3.");
    expect(headline(story(...before({ left: 2 }), ...before({ left: 5 }))).line).toBe("Finding more on the left: 33% in the first 3 rounds, 83% in the last 3.");
    expect(headline(rounds(2, { left: 3 })).why).toBe("2 of 4 rounds before Purna compares the start with now.");
  });

});

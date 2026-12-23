// The one rule behind every "more" and "less" (lib/change.ts): the arithmetic against published numbers, when it speaks, when
// it stays quiet, and that the family and the therapist always read the same thing.
import { describe, expect, it } from "vitest";
import { answer, changeOf, clearChange, trendOf, type Point } from "@/lib/change";
import { toCard } from "@/lib/session";
import type { SessionCard, SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const day = (i: number, hour = 10) => new Date(2026, 10, 1 + i, hour).toISOString();
const points = (values: number[], kind = "a"): Point[] => values.map((value, i) => ({ at: day(i), kind, value }));

describe("comparing every day with every later one", () => {
  it("counts as the Mann–Kendall test does", () => {
    // The counts and z values pymannkendall 1.4.3 gives for the same numbers.
    for (const [values, s, z] of [
      [[2, 3, 3, 4, 4, 5, 6, 5, 6], 30, 3.091], [[1, 2, 2, 3, 2, 3, 4, 3, 4, 5, 5], 43, 3.366], [[2, 5, 2, 5, 2, 5], 3, 0.436], [[6, 6, 5, 5, 2, 2, 1, 1], -24, -2.937], [[3, 4, 3, 5, 3, 4, 3, 5], 6, 0.676],
    ] as [number[], number, number][]) {
      const t = trendOf(points(values));
      expect(t.up - t.down).toBe(s);
      expect(t.z).toBeCloseTo(z, 3);
      expect(t.pairs).toBe((values.length * (values.length - 1)) / 2);
    }
    expect(trendOf([])).toMatchObject({ way: 0, pairs: 0, z: 0, days: 0 });
    expect(trendOf(points([4, 4, 4, 4, 4, 4, 4]))).toMatchObject({ way: 0, up: 0, down: 0, z: 0 });
  });
  it("compares only days of the same kind, and adds up what each kind says", () => {
    const a = [1, 2, 2, 3, 4, 4].map((value, i) => ({ at: day(2 * i), kind: "easy", value })), b = [2, 2, 3, 3, 5, 5].map((value, i) => ({ at: day(2 * i + 1), kind: "hard", value }));
    const t = trendOf([...a, ...b]);
    expect(t.up - t.down).toBe(25);
    expect(t.z).toBeCloseTo(3.339, 3);                       // pymannkendall's seasonal test
    // Everything found at Easy, then half at Hard: nothing got worse, the table got harder.
    expect(trendOf([...points([1, 1, 1, 1, 1, 1], "easy"), ...[0.5, 0.5, 0.5, 0.5, 0.5, 0.5].map((value, i) => ({ at: day(6 + i), kind: "hard", value }))]).way).toBe(0);
  });
  it("lets a day count once, however many rounds it had", () => {
    const thrice = [1, 2, 3].flatMap((value, i) => [9, 12, 15].map((h) => ({ at: day(i, h), kind: "a", value })));
    expect(trendOf(thrice)).toMatchObject({ days: 3, pairs: 3, way: 0 });
  });
  it("waits for a second day in a row that says so", () => {
    expect(trendOf(points([1, 2, 3, 4, 5])).z).toBeGreaterThan(1.96);
    expect(trendOf(points([1, 2, 3, 4, 5])).way).toBe(0);
    expect(trendOf(points([1, 2, 3, 4, 5, 6])).way).toBe(1);
    expect(trendOf(points([6, 5, 4, 3, 2, 1])).way).toBe(-1);
  });
  it("picks the rounds that show it, from the kind where most of it happened", () => {
    const rounds = [...[1, 2, 3, 4, 5, 6, 7].map((v, i) => ({ v, k: "easy", i })), ...[3, 3].map((v, i) => ({ v, k: "hard", i: 7 + i }))];
    const c = clearChange(rounds, (r) => day(r.i), (r) => r.k, (r) => r.v)!;
    expect(c).toMatchObject({ way: 1, k: 3 });
    expect([c.first.map((r) => r.v), c.last.map((r) => r.v)]).toEqual([[1, 2, 3], [5, 6, 7]]);
    expect(clearChange(rounds.map((r) => ({ ...r, v: 4 })), (r) => day(r.i), (r) => r.k, (r) => r.v)).toBeNull();
  });
});

describe("Is the side they miss changing?", () => {
  const card = (left: number, i: number, over: Partial<SessionCard> = {}): SessionCard => ({ ...toCard(demo[0]), id: `c${i}`, startedAt: day(i), leftHits: left, leftTotal: 6, rightHits: 6, rightTotal: 6, side: "L", alone: null, ...over });
  /** Oldest first in, newest first out, one a day. */
  const cards = (...left: number[]) => left.map((l, i) => card(l, i)).reverse();

  it("says nothing before four rounds on that side", () => {
    expect(changeOf(cards(1, 2, 3))).toBeNull();
    expect(changeOf(cards(1, 2, 3, 4))).toMatchObject({ is: "same", k: 2 });
    expect(changeOf([card(6, 9, { side: "R" }), ...cards(1, 2, 3, 4)])).toBeNull();   // the side was switched: one round so far
  });
  it("only calls it a change when chance alone would rarely do it", () => {
    expect(changeOf(cards(1, 1, 2, 2, 5, 5, 6, 6))).toMatchObject({ is: "more", by: "found", side: "L", k: 3, first: [4, 18], last: [17, 18] });
    expect(changeOf(cards(6, 6, 5, 5, 2, 2, 1, 1))).toMatchObject({ is: "less" });
    expect(changeOf(cards(2, 5, 2, 5, 2, 5))).toMatchObject({ is: "same" });
    expect(changeOf(cards(3, 3, 3, 5, 5, 5))).toMatchObject({ is: "same" });          // two good days more, and it would be
    expect(changeOf(cards(6, 6, 6, 6))).toMatchObject({ is: "all" });
  });
  it("never takes a harder table for finding less", () => {
    // From two of four to all four at Easy, then half of six at Standard.
    const up = [2, 2, 3, 3, 4, 4, 4, 4].map((l, i) => card(l, i, { preset: "easy", leftTotal: 4 })), then = [3, 3, 3, 3, 3, 3].map((l, i) => card(l, 8 + i));
    expect(changeOf([...up, ...then])).toMatchObject({ is: "more", level: "easy", now: "standard", mixed: true, first: [7, 12], last: [12, 12] });
    // Too few at any level to say: the numbers come from all of them, and no level is named.
    expect(changeOf([...up.slice(0, 2), ...then.slice(0, 3)])).toMatchObject({ is: "same", level: null, mixed: true });
    // A phone and a headset aren't compared either.
    expect(changeOf([1, 1, 2, 2, 5, 5, 6, 6].map((l, i) => card(l, i, { on: i < 4 ? "browser" : "headset" })))).toMatchObject({ is: "same" });
  });
  it("notices as much found with fewer hints, but only with the same wait for one", () => {
    const own = [0, 1, 1, 2, 3, 3, 4, 4], alike = own.map((alone, i) => card(5, i, { alone }));
    expect(changeOf(alike)).toMatchObject({ is: "more", by: "alone", first: [2, 18], last: [11, 18] });
    expect(changeOf(alike.map((c, i) => ({ ...c, hintDelayS: i < 4 ? 6 : 10 })))).toMatchObject({ is: "same", by: "found" });
    expect(changeOf(own.map((_, i) => card(5, i, { alone: own[7 - i] })))).toMatchObject({ is: "same" });   // needing more hints isn't "less found"
  });
  it("follows the right side for someone who misses the right", () => {
    expect(changeOf([1, 1, 2, 2, 5, 5, 6, 6].map((r, i) => card(6, i, { rightHits: r, side: "R" })))).toMatchObject({ is: "more", side: "R", mixed: false });
  });
  it("leaves checks out", () => {
    expect(changeOf(cards(1, 1, 2, 2, 5, 5, 6, 6).map((c) => ({ ...c, check: "A" as const })))).toBeNull();
  });
});

describe("the therapist's first sentence", () => {
  const like = (...found: number[]) => found.map((leftHits, i) => ({ ...demo[0], sessionId: `f${i}`, startedAt: day(i), near: { ...demo[0].near, leftHits, leftTotal: 6, cuedFinds: { left: 0, right: 0 } } })).reverse();
  it("says what changed, and what that rests on", () => {
    expect(answer(demo)).toEqual({
      line: "Finding more on the left: 44% in the first 3 rounds, 94% in the last 3.",
      why: "The later day came out higher in 31 of 36 comparisons. By chance alone that happens less than 1 time in 20. It says nothing yet about daily life.",
    });
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).line).toBe("Finding less on the left: 94% in the first 3 rounds, 22% in the last 3.");
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).why).toMatch(/^The later day came out lower in 24 of 28 comparisons\./);
  });
  it("says why it can't tell yet", () => {
    expect(answer(like(3, 4, 3, 5, 3, 4, 3, 5))).toEqual({ line: "No clear change on the left yet: 56% in the first 3 rounds, 67% in the last 3.", why: "The later day came out higher in 13 of 28 comparisons and lower in 7, which chance can do." });
    expect(answer(like(3, 4, 5, 5)).why).toBe("It takes at least 6 days to tell a change from chance. So far there are 4.");
    expect(answer(like(3, 4, 5, 5).map((s) => ({ ...s, startedAt: day(1) }))).why).toBe("These rounds are all from one day, and Purna compares one day with another.");
    expect(answer(like(6, 6, 6, 6, 6)).line).toBe("Finding everything on the left, from the first round to the last.");
    expect(answer(demo.slice(1, 3)).line).toMatch(/^Last time: found \d of 6 on the left and \d of 6 on the right\.$/);
    expect(answer(demo.slice(1, 3)).why).toBe("2 of 4 rounds before Purna compares the start with now.");
    expect(answer([]).line).toBe("No rounds yet.");
  });
  it("names the level when they've played more than one", () => {
    const easy = like(2, 2, 3, 3, 4, 4, 4, 4).map((s) => ({ ...s, near: { ...s.near, leftTotal: 4 }, settings: { ...s.settings, preset: "easy" as const } })), now = { ...like(3)[0], sessionId: "now", startedAt: day(9) };
    expect(answer([now, ...easy])).toEqual({
      line: "Finding more on the left at Easy: 58% in the first 3 rounds, 100% in the last 3.",
      why: "The later day came out higher in 20 of 28 comparisons. By chance alone that happens less than 1 time in 20. The latest round was at Standard, and only rounds at the same level are compared. It says nothing yet about daily life.",
    });
  });
  it("doesn't compare across levels while there are too few at each", () => {
    const at = (preset: "easy" | "standard", ...found: number[]) => like(...found).map((s) => ({ ...s, sessionId: `${preset}${s.sessionId}`, settings: { ...s.settings, preset } }));
    expect(answer([...at("standard", 5, 5, 5).map((s, i) => ({ ...s, startedAt: day(9 - i) })), ...at("easy", 2, 2, 2)]).why).toBe("Only rounds at the same level are compared, and there are fewer than 4 at any of them yet.");
  });
  it("reads the right side for someone who misses the right", () => {
    const right = demo.map((s) => ({ ...s, settings: { ...s.settings, side: "R" as const }, near: { ...s.near, rightHits: s.near.leftHits, rightTotal: s.near.leftTotal } }));
    expect(answer(right).line).toMatch(/^Finding more on the right: 44%/);
  });
  it("agrees with the family's page about the same rounds", () => {
    const words = { all: /^Finding everything/, same: /^No clear change/, more: /^Finding more/, less: /^Finding less/ };
    for (let n = 4; n <= demo.length; n++) for (const list of [demo.slice(0, n), demo.slice(-n)]) {
      const c = changeOf(list.map(toCard))!;
      expect(answer(list).line).toMatch(words[c.is]);
      if (c.is !== "all") expect(answer(list).line).toContain(`${Math.round(c.from * 100)}%`);
    }
  });
});

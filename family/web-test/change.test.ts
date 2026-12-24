// The one rule behind every "more" and "less" (lib/change.ts): the arithmetic against published numbers, when it speaks, when
// it stays quiet, and that the family and the therapist always read the same thing.
import { describe, expect, it } from "vitest";
import { answer, changeOf, clearChange, compared, comparedDays, isFair, lowerLately, tables, trendOf, type Point } from "@/lib/change";
import { toCard } from "@/lib/session";
import type { SessionCard, SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
const day = (i: number, hour = 10) => new Date(2026, 10, 1 + i, hour).toISOString();
const points = (values: number[], size = 6): Point[] => values.map((value, i) => ({ at: day(i), value, size }));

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
  it("compares tables of one size alone where a bigger one changes the number by itself", () => {
    const a = [1, 2, 2, 3, 4, 4].map((value, i) => ({ at: day(2 * i), size: 4, value })), b = [2, 2, 3, 3, 5, 5].map((value, i) => ({ at: day(2 * i + 1), size: 8, value }));
    const t = trendOf([...a, ...b], true);
    expect(t.up - t.down).toBe(25);
    expect(t.z).toBeCloseTo(3.339, 3);                       // pymannkendall's seasonal test
    expect(t.pairs).toBe(30);
  });
  it("counts a harder table for more and never for less, and an easier one the other way round", () => {
    // Everything found at Easy, then half at Hard: nothing got worse, the table got harder. Then half at Easy, and as much of twice as many.
    const then = (first: number, size: number, later: number, big: number) => trendOf([...points([1, 1, 1, 1, 1, 1].map((v) => v * first), size), ...[1, 1, 1, 1, 1, 1].map((v, i) => ({ at: day(6 + i), size: big, value: v * later }))]);
    expect(then(1, 4, 0.5, 8).way).toBe(0);
    expect(then(0.5, 4, 0.9, 8)).toMatchObject({ way: 1, up: 36, down: 0 });
    expect(then(0.9, 8, 0.5, 4)).toMatchObject({ way: -1, down: 36, up: 0 });
    expect(then(0.5, 8, 1, 4).way).toBe(0);                  // more of an easier one
  });
  it("lets a day count once, however many rounds it had", () => {
    const thrice = [1, 2, 3].flatMap((value, i) => [9, 12, 15].map((h) => ({ at: day(i, h), size: 6, value })));
    expect(trendOf(thrice)).toMatchObject({ days: 3, pairs: 3, way: 0 });
    // Two levels on every day aren't two witnesses: the same twelve days, once with one table each and once with two that agree.
    const values = [3, 1, 4, 2, 5, 3, 6, 4, 6, 5, 6, 6], twice = values.flatMap((value, i) => [4, 8].map((size, k) => ({ at: day(i, 9 + k), size, value })));
    expect(trendOf(twice, true).z).toBeCloseTo(trendOf(points(values), true).z, 0);
  });
  it("holds tired rounds against tired ones: a day of two against the first two of a day of eight", () => {
    // Every sitting goes down by the same steps. For ten days they stop after two rounds, and then they play all eight.
    const tiring = [6, 6, 5, 5, 4, 4, 3, 2], few = (i: number) => (i < 10 ? 2 : 8), all = Array.from({ length: 20 }, (_, i) => tiring.slice(0, few(i)).map((value, k) => ({ at: new Date(2026, 10, 1 + i, 9, k * 2).toISOString(), size: 6, value }))).flat();
    expect(trendOf(all)).toMatchObject({ way: 0, up: 0, down: 0 });
    expect(lowerLately(all.filter((_, i) => i < 2 * 10 + 8 * 3))).toBe(false);
    // The same people, when they really begin each day lower.
    expect(trendOf(all.map((p) => ({ ...p, value: p.value - (Date.parse(p.at) >= Date.parse(day(10, 0)) ? 1 : 0) }))).way).toBe(-1);
  });
  it("waits for a second day in a row that says so", () => {
    expect(trendOf(points([1, 2, 3, 4, 5])).z).toBeGreaterThan(1.96);
    expect(trendOf(points([1, 2, 3, 4, 5])).way).toBe(0);
    expect(trendOf(points([1, 2, 3, 4, 5, 6])).way).toBe(1);
    expect(trendOf(points([6, 5, 4, 3, 2, 1])).way).toBe(-1);
  });
  it("picks the days that show it, from those played like the newest one, with as many rounds of each", () => {
    const at = (level: string, leftTotal: number, i: number, more: Partial<SessionCard> = {}): SessionCard => ({ ...toCard(demo[0]), startedAt: day(i), preset: level, leftTotal, ...more }), up = [1, 2, 3, 4, 5, 6, 7];
    type R = { v: number | null; c: SessionCard }; const clear = (rounds: R[], alike = true) => clearChange(rounds, (r) => r.c, (r) => r.v, { alike });
    const easy = up.map((v, i) => ({ v, c: at("easy", 4, i) })), c = clear(easy)!;
    expect(c).toMatchObject({ way: 1, k: 3, each: 1 });
    expect([c.first.map((r) => r.v), c.last.map((r) => r.v)]).toEqual([[1, 2, 3], [5, 6, 7]]);
    expect(clear(easy.map((r) => ({ ...r, v: 4 })))).toBeNull();
    expect(clear([])).toBeNull();
    // A second round on some of the days: the shortest of the six decides how many of each are taken.
    const more = easy.flatMap((r, i) => (i === 1 ? [r] : [r, { v: 0, c: { ...r.c, startedAt: day(i, 11) } }]));
    expect(clear(more)).toMatchObject({ each: 1, first: [{ v: 1 }, { v: 2 }, { v: 3 }] });
    // The newest ones were on another level: days with no table of one size say nothing about each other, and the older ones still show it.
    const then = [...easy, ...[8, 8].map((v, i) => ({ v, c: at("hard", 8, 7 + i) }))];
    expect(clear(then)).toBeNull();
    expect(clear(then, false)!.last.map((r) => r.v)).toEqual([7, 8, 8]);
    // Played another way (here, in a headset), the older ones don't count at all.
    expect(clear([...easy, { v: 7, c: at("easy", 4, 7, { on: "headset" }) }], false)).toBeNull();
  });
});

describe("Is the side they miss changing?", () => {
  const card = (left: number, i: number, over: Partial<SessionCard> = {}): SessionCard => ({ ...toCard(demo[0]), id: `c${i}`, startedAt: day(i), leftHits: left, leftTotal: 6, rightHits: 6, rightTotal: 6, side: "L", alone: null, ...over });
  /** Oldest first in, newest first out, one a day. */
  const cards = (...left: number[]) => left.map((l, i) => card(l, i)).reverse();

  it("says nothing before four days on that side, however many rounds they had", () => {
    expect(changeOf(cards(1, 2, 3))).toBeNull();
    expect(changeOf([1, 2, 3, 4, 5, 6, 6, 6].map((l, k) => card(l, 0, { id: `r${k}`, startedAt: day(0, 9 + k) })))).toBeNull();
    expect(changeOf(cards(1, 2, 3, 4))).toMatchObject({ is: "same", k: 2 });
    expect(changeOf([card(6, 9, { side: "R" }), ...cards(1, 2, 3, 4)])).toBeNull();   // the side was switched: one day so far
  });
  it("only calls it a change when chance alone would rarely do it", () => {
    expect(changeOf(cards(1, 1, 2, 2, 5, 5, 6, 6))).toMatchObject({ is: "more", by: "found", side: "L", k: 3, first: [4, 18], last: [17, 18] });
    expect(changeOf(cards(6, 6, 5, 5, 2, 2, 1, 1))).toMatchObject({ is: "less" });
    expect(changeOf(cards(2, 5, 2, 5, 2, 5))).toMatchObject({ is: "same" });
    expect(changeOf(cards(3, 3, 3, 5, 5, 5))).toMatchObject({ is: "same" });          // two good days more, and it would be
    expect(changeOf(cards(6, 6, 6, 6))).toMatchObject({ is: "all" });
  });
  const EASY = { preset: "easy", leftTotal: 4 };
  it("never takes a harder table for finding less, and keeps what it said when the level goes up", () => {
    // From one of four to all four at Easy, then half of six at Standard, day after day.
    const up = [1, 1, 2, 2, 3, 4, 4, 4].map((l, i) => card(l, i, EASY)), then = (...left: number[]) => left.map((l, i) => card(l, 8 + i));
    const c = changeOf([...up, ...then(3, 3, 3, 4, 5)])!;
    expect(c).toMatchObject({ is: "more", first: [4, 12], last: [12, 18], size: [4, 6], mixed: false, how: "" });
    expect([tables(c), isFair(c)]).toEqual(["harder", true]);
    // The latest days have to bear it out: as big a share of the harder table, or it's quiet, and never less.
    const quiet = changeOf([...up, ...then(1, 0, 1)])!;
    expect(quiet).toMatchObject({ is: "same", last: [2, 18] });
    expect(isFair(quiet)).toBe(false);                                                       // a share of one table beside a share of another
    expect(changeOf([...up, ...then(6, 6, 5, 6, 5)])).toMatchObject({ is: "more" });         // a wobble isn't a fall
    // More of an easier one isn't more.
    expect(changeOf([...[2, 2, 2, 3, 2, 2].map((l, i) => card(l, i)), ...[4, 4, 4, 4, 4, 4].map((l, i) => card(l, 6 + i, EASY))])).toMatchObject({ is: "same" });
  });
  it("still says less when the level goes down because of it", () => {
    const down = [6, 6, 5, 5, 2, 2, 1, 1].map((l, i) => card(l, i)), c = changeOf([...down, ...[1, 2, 1].map((l, i) => card(l, 8 + i, EASY))])!;
    expect(c).toMatchObject({ is: "less", first: [17, 18], last: [4, 12], size: [6, 4] });
    expect(tables(c)).toBe("easier");
    expect(changeOf([...down, ...[4, 4, 4].map((l, i) => card(l, 8 + i, EASY))])).toMatchObject({ is: "same" });      // everything on an easier one: it can't say
  });
  it.each([["a headset", { on: "headset" as const }], ["large things", { large: true }], ["another kind of hint", { cueMode: "light" as const }]])("says nothing about more or less from the rounds before %s", (_, other) => {
    // One to four of four on a phone; then nothing, one and nothing, played another way.
    const before = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4].map((l, i) => card(l, i, EASY)), after = [0, 1, 0].map((l, i) => card(l, 10 + i, { ...EASY, ...other }));
    expect(changeOf(before)).toMatchObject({ is: "more", mixed: false });
    const mixed = changeOf([...before, ...after])!;
    expect(mixed).toMatchObject({ is: "same", mixed: true, like: 3 });
    expect(isFair(mixed)).toBe(false);
    // The smallest one: four days alike, and one that isn't.
    expect(isFair(changeOf([...[1, 1, 1, 1].map((l, i) => card(l, i, EASY)), card(4, 4, { ...EASY, ...other })])!)).toBe(false);
    // Once there are enough of the new ones, they speak for themselves.
    expect(changeOf([...before, ...[4, 4, 3, 3, 1, 1, 0, 0].map((l, i) => card(l, 10 + i, { ...EASY, ...other }))])).toMatchObject({ is: "less", first: [11, 12], last: [1, 12], how: expect.stringMatching(/^(in a headset|with things drawn large|with the light alone)$/) });
  });
  it("takes a card that doesn't say which hint it had for one with both", () => {
    expect(changeOf([1, 1, 2, 2, 5, 5, 6, 6].map((l, i) => card(l, i, { cueMode: i % 2 ? "both" : undefined })))).toMatchObject({ is: "more", mixed: false });
  });
  it("only says that everything is found, from the first round to the last, when it was", () => {
    for (const left of [[4, 4, 0, 4, 4], [4, 4, 4, 1, 0, 1, 4, 4, 4]]) expect(changeOf(left.map((l, i) => card(l, i, EASY)))).toMatchObject({ is: "same" });
    expect(changeOf([4, 4, 4, 4, 4].map((l, i) => card(l, i, EASY)))).toMatchObject({ is: "all" });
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
  it("leaves out rounds that were stopped at once, but not one that was searched and given up", () => {
    // Nine ordinary days, and three on which Finish was pressed after a second: the doorbell, or the wrong button.
    const usual = [3, 3, 3, 3, 3, 3, 3, 3, 3].map((l, i) => card(l, i, EASY)), stop = (durationS?: number, over: Partial<SessionCard> = {}) => [9, 10, 11].map((i) => card(0, i, { ...EASY, rightHits: 0, endedBy: "finish", durationS, ...over }));
    expect(changeOf([...usual, ...stop(1)])).toMatchObject({ is: "same", first: [9, 12], last: [9, 12] });
    expect(compared([...usual, ...stop(1)]).map((c) => c.id)).toEqual(usual.map((c) => c.id).reverse());
    expect(comparedDays([...usual, ...stop(1)])).toBe(9);
    // They searched for forty seconds and found nothing, or the time ran out, or the card doesn't say how long it was: that counts.
    for (const real of [stop(40), stop(90, { endedBy: "timeout" }), stop()]) expect(changeOf([...usual, ...real])).toMatchObject({ is: "less", last: [0, 12] });
    expect(changeOf([...usual.slice(0, 3), ...stop(1)])).toBeNull();                                               // three that count
    // Everything found but for the one that was stopped: "from the first round to the last" wouldn't be so.
    expect(changeOf([4, 4, 4, 4, 4].map((l, i) => card(l, i, EASY)).concat(stop(1)[0]))).toMatchObject({ is: "same" });
  });
  it("leaves checks out", () => {
    expect(changeOf(cards(1, 1, 2, 2, 5, 5, 6, 6).map((c) => ({ ...c, check: "A" as const })))).toBeNull();
  });
});

describe("the therapist's first sentence", () => {
  const like = (...found: number[]) => found.map((leftHits, i) => ({ ...demo[0], sessionId: `f${i}`, startedAt: day(i), near: { ...demo[0].near, leftHits, leftTotal: 6, cuedFinds: { left: 0, right: 0 } } })).reverse();
  it("says what changed, and what that rests on", () => {
    expect(answer(demo)).toEqual({
      line: "Finding more on the left: 44% on the first 3 days, 94% on the last 3.",
      why: "The later day came out higher in 31 of 36 comparisons, and the numbers are from the first round of each. By chance alone that happens less than 1 time in 20. It says nothing yet about daily life.",
    });
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).line).toBe("Finding less on the left: 94% on the first 3 days, 22% on the last 3.");
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).why).toMatch(/^The later day came out lower in 24 of 28 comparisons/);
  });
  it("says how many rounds of each day its numbers are from, when there were more", () => {
    // Two or three rounds on every day: the first two of each are set side by side.
    const some = [1, 1, 2, 2, 5, 5, 6, 6].flatMap((found, i) => Array.from({ length: 2 + (i % 2) }, (_, k) => ({ ...like(k < 2 ? found : 0)[0], sessionId: `d${i}${k}`, startedAt: day(i, 9 + k) }))).reverse();
    expect(answer(some).line).toBe("Finding more on the left: 22% on the first 3 days, 94% on the last 3.");
    expect(answer(some).why).toContain("and the numbers are from the first 2 rounds of each.");
  });
  it("never puts down to chance what chance would rarely do: that's only waiting for a second day", () => {
    expect(answer(like(3, 2, 2, 1, 1, 0))).toEqual({
      line: "No clear change on the left yet: 39% on the first 3 days, 11% on the last 3.",
      why: "The later day came out higher in 0 of 15 comparisons and lower in 13. Chance alone would rarely do that, and Purna waits for another day that says the same.",
    });
    expect(answer(like(3, 2, 2, 1, 1, 0, 0)).line).toMatch(/^Finding less on the left/);
  });
  it("says why it can't tell yet", () => {
    expect(answer(like(3, 4, 3, 5, 3, 4, 3, 5))).toEqual({ line: "No clear change on the left yet: 56% on the first 3 days, 67% on the last 3.", why: "The later day came out higher in 13 of 28 comparisons and lower in 7, which chance can do." });
    expect(answer(like(3, 4, 5, 5)).why).toBe("It takes at least 6 days to tell a change from chance. So far there are 4.");
    expect(answer(like(3, 4, 5, 5).map((s) => ({ ...s, startedAt: day(1) }))).why).toBe("1 of 4 days before Purna compares the start with now.");
    expect(answer(like(6, 6, 6, 6, 6)).line).toBe("Finding everything on the left, from the first round to the last.");
    expect(answer(demo.slice(1, 3)).line).toMatch(/^Last time: found \d of 6 on the left and \d of 6 on the right\.$/);
    expect(answer(demo.slice(1, 3)).why).toBe("2 of 4 days before Purna compares the start with now.");
    // Ten days on the left, and then the side was put right: it counts the ones it can compare, never "11 of 4".
    const right = { ...like(5)[0], sessionId: "right", startedAt: day(20), settings: { ...demo[0].settings, side: "R" as const } };
    expect(answer([right, ...like(6, 6, 6, 6, 6, 6, 6, 6, 6, 6)]).why).toBe("1 of 4 days on the right before Purna compares the start with now.");
    expect(answer([]).line).toBe("No rounds yet.");
  });
  it("says that the tables have got harder, and doesn't set a share of one beside a share of another when nothing is clear", () => {
    const easy = like(1, 1, 2, 2, 3, 3, 4, 4).map((s) => ({ ...s, near: { ...s.near, leftTotal: 4 }, settings: { ...s.settings, preset: "easy" as const } })), now = (...found: number[]) => found.map((f, i) => ({ ...like(f)[0], sessionId: `now${i}`, startedAt: day(9 + i) })).reverse();
    expect(answer([...now(5, 6, 6), ...easy])).toEqual({
      line: "Finding more on the left: 33% on the first 3 days, 94% on the last 3.",
      why: expect.stringContaining("The tables have more on them now: 6.0 whole ones on that side, and 4.0 at the start."),
    });
    expect(answer([...now(2, 1, 2), ...easy]).line).toBe("No clear change on the left yet.");
  });
  it("says which rounds it compares when some were played another way", () => {
    const as = (i: number, found: number, more: Partial<SessionJson>, settings: Partial<SessionJson["settings"]> = {}) => ({ ...like(found)[0], sessionId: `w${i}`, startedAt: day(i), ...more, settings: { ...demo[0].settings, ...settings } });
    const phone = [2, 2, 2, 2].map((n, i) => as(i, n, { lensVersion: "0.1.0-web" })), up = [1, 1, 2, 2, 5, 5, 6, 6];
    expect(answer([...phone, ...up.map((n, i) => as(4 + i, n, { lensVersion: "0.1.0-webxr" }))].reverse())).toEqual({
      line: "Finding more on the left in a headset: 22% on the first 3 days, 94% on the last 3.",
      why: "The later day came out higher in 24 of 28 comparisons, and the numbers are from the first round of each. By chance alone that happens less than 1 time in 20. Only rounds played the same way are compared. It says nothing yet about daily life.",
    });
    const web = { lensVersion: "0.1.0-web" };
    expect(answer([...phone, ...up.map((n, i) => as(4 + i, n, web, { cueMode: "light", large: true }))].reverse()).line).toMatch(/^Finding more on the left with things drawn large, with the light alone: 22%/);
    expect(answer([...phone, ...[3, 3, 3, 3].map((n, i) => as(4 + i, n, web, { cueMode: "sound" }))].reverse())).toEqual({ line: "No clear change on the left with the bell alone yet: 50% on the first 2 days, 50% on the last 2.", why: "It takes at least 6 days to tell a change from chance. So far there are 4. Only rounds played the same way are compared." });
    expect(answer([...phone, ...[3, 3].map((n, i) => as(4 + i, n, web, { cueMode: "sound" }))].reverse())).toEqual({ line: "No clear change on the left with the bell alone yet.", why: "Only rounds played the same way are compared, and there are fewer than 4 days like the latest one yet." });
  });
  it("counts the rounds before the ones it has in full", () => {
    // The start is months back: without its lines, "than at the start" would be about last month.
    const now = like(6, 6, 6, 6, 5, 6, 6), before = [1, 1, 2, 1, 2, 2, 1].map((n, i) => ({ ...toCard(like(n)[0]), id: `old${i}`, startedAt: day(-60 + i) })).reverse();
    expect(answer(now).line).toMatch(/^No clear change/);
    expect(answer(now, before).line).toBe("Finding more on the left: 22% on the first 3 days, 94% on the last 3.");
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

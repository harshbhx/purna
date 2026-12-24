// The one rule behind every "more" and "less" (lib/change.ts): the arithmetic against published numbers, when it speaks, when
// it stays quiet, and that the family and the therapist always read the same thing.
import { describe, expect, it } from "vitest";
import { answer, changeOf, clearChange, compared, trendOf, type Point } from "@/lib/change";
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
  it("picks the rounds that show it, from those played like the newest one", () => {
    const at = (level: string, i: number, more: Partial<SessionCard> = {}): SessionCard => ({ ...toCard(demo[0]), startedAt: day(i), preset: level, ...more }), up = [1, 2, 3, 4, 5, 6, 7];
    type R = { v: number | null; c: SessionCard }; const clear = (rounds: R[], stands?: (first: R[], latest: R[]) => boolean) => clearChange(rounds, (r) => r.c, (r) => r.v, undefined, stands);
    const easy = up.map((v, i) => ({ v, c: at("easy", i) })), c = clear(easy)!;
    expect(c).toMatchObject({ way: 1, k: 3 });
    expect([c.first.map((r) => r.v), c.last.map((r) => r.v)]).toEqual([[1, 2, 3], [5, 6, 7]]);
    expect(clear(easy.map((r) => ({ ...r, v: 4 })))).toBeNull();
    expect(clear([])).toBeNull();
    // The newest ones were on another level: nothing, unless whoever asks says that the older ones still stand.
    const then = [...easy, ...[3, 3].map((v, i) => ({ v, c: at("hard", 7 + i) }))];
    expect(clear(then)).toBeNull();
    expect(clear(then, (first, latest) => first.length === 3 && latest.length === 2)!.last.map((r) => r.v)).toEqual([5, 6, 7]);
    // Played another way (here, in a headset), the older ones don't count at all.
    expect(clear([...easy, { v: 7, c: at("easy", 7, { on: "headset" }) }], () => true)).toBeNull();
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
  const EASY = { preset: "easy", leftTotal: 4 };
  it("never takes a harder table for finding less, and keeps what it said when the level goes up", () => {
    // From two of four to all four at Easy, then half of six at Standard, day after day.
    const up = [1, 1, 2, 2, 3, 4, 4, 4].map((l, i) => card(l, i, EASY)), then = (...left: number[]) => left.map((l, i) => card(l, 8 + i));
    expect(changeOf([...up, ...then(3, 3, 3)])).toMatchObject({ is: "more", level: "easy", now: "standard", mixed: true, first: [4, 12], last: [12, 12], how: "at Easy" });
    // The latest rounds have to bear it out. Fewer found than at the start, or fewer each time, or an easier table since: then it's quiet.
    expect(changeOf([...up, ...then(1, 0, 1)])).toMatchObject({ is: "same", level: null, last: [2, 18] });
    expect(changeOf([...up, ...then(5, 5, 2, 1, 1)])).toMatchObject({ is: "same", level: "standard", last: [2, 12] });
    expect(changeOf([...up, ...then(6, 6, 5, 6, 5)])).toMatchObject({ is: "more", level: "easy", now: "standard" });      // a wobble isn't a fall
    expect(changeOf([...[1, 1, 2, 2, 5, 5, 6, 6].map((l, i) => card(l, i)), ...[2, 2, 2].map((l, i) => card(l, 8 + i, EASY))])).toMatchObject({ is: "same", level: null, last: [6, 12] });
    // Too few at any level to say: the numbers come from all of them, and no level is named.
    expect(changeOf([...up.slice(0, 2), ...then(3, 3, 3)])).toMatchObject({ is: "same", level: null, mixed: true, how: "" });
  });
  it("still says less when the level goes down because of it", () => {
    const down = [6, 6, 5, 5, 2, 2, 1, 1].map((l, i) => card(l, i));
    expect(changeOf([...down, ...[1, 2, 1].map((l, i) => card(l, 8 + i, EASY))])).toMatchObject({ is: "less", level: "standard", now: "easy", first: [17, 18], last: [4, 18] });
    expect(changeOf([...down, ...[4, 4, 4].map((l, i) => card(l, 8 + i, EASY))])).toMatchObject({ is: "same" });      // everything on an easier one: it can't say
  });
  it("sees a clear fall at the level they're at now, whatever went up at another before", () => {
    const up = [1, 1, 1, 2, 2, 3, 3, 4, 4, 4].map((l, i) => card(l, i, EASY)), down = [6, 6, 5, 5, 2, 2, 1, 1].map((l, i) => card(l, 10 + i));
    expect(changeOf([...up, ...down])).toMatchObject({ is: "less", level: "standard", first: [17, 18], last: [4, 18] });
  });
  it.each([["a headset", { on: "headset" as const }], ["large things", { large: true }], ["another kind of hint", { cueMode: "light" as const }]])("says nothing about more or less from the rounds before %s", (_, other) => {
    // One to four of four on a phone; then nothing, one and nothing, played another way.
    const before = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4].map((l, i) => card(l, i, EASY)), after = [0, 1, 0].map((l, i) => card(l, 10 + i, { ...EASY, ...other }));
    expect(changeOf(before)).toMatchObject({ is: "more", mixed: false });
    expect(changeOf([...before, ...after])).toMatchObject({ is: "same", mixed: true, level: null, first: [4, 12], last: [1, 12] });
    // The smallest one: four rounds alike, and one that isn't.
    expect(changeOf([...[1, 1, 1, 1].map((l, i) => card(l, i, EASY)), card(4, 4, { ...EASY, ...other })])).toMatchObject({ is: "same", last: [5, 8] });
    // Once there are enough of the new ones, they speak for themselves.
    expect(changeOf([...before, ...[4, 4, 3, 3, 1, 1, 0, 0].map((l, i) => card(l, 10 + i, { ...EASY, ...other }))])).toMatchObject({ is: "less", first: [11, 12], last: [1, 12] });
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
      line: "Finding more on the left: 44% in the first 3 rounds, 94% in the last 3.",
      why: "The later day came out higher in 31 of 36 comparisons. By chance alone that happens less than 1 time in 20. It says nothing yet about daily life.",
    });
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).line).toBe("Finding less on the left: 94% in the first 3 rounds, 22% in the last 3.");
    expect(answer(like(6, 6, 5, 5, 2, 2, 1, 1)).why).toMatch(/^The later day came out lower in 24 of 28 comparisons\./);
  });
  it("never puts down to chance what chance would rarely do: that's only waiting for a second day", () => {
    expect(answer(like(3, 2, 2, 1, 1, 0))).toEqual({
      line: "No clear change on the left yet: 39% in the first 3 rounds, 11% in the last 3.",
      why: "The later day came out higher in 0 of 15 comparisons and lower in 13. Chance alone would rarely do that, and Purna waits for another day that says the same.",
    });
    expect(answer(like(3, 2, 2, 1, 1, 0, 0)).line).toMatch(/^Finding less on the left/);
  });
  it("says why it can't tell yet", () => {
    expect(answer(like(3, 4, 3, 5, 3, 4, 3, 5))).toEqual({ line: "No clear change on the left yet: 56% in the first 3 rounds, 67% in the last 3.", why: "The later day came out higher in 13 of 28 comparisons and lower in 7, which chance can do." });
    expect(answer(like(3, 4, 5, 5)).why).toBe("It takes at least 6 days to tell a change from chance. So far there are 4.");
    expect(answer(like(3, 4, 5, 5).map((s) => ({ ...s, startedAt: day(1) }))).why).toBe("These rounds are all from one day, and Purna compares one day with another.");
    expect(answer(like(6, 6, 6, 6, 6)).line).toBe("Finding everything on the left, from the first round to the last.");
    expect(answer(demo.slice(1, 3)).line).toMatch(/^Last time: found \d of 6 on the left and \d of 6 on the right\.$/);
    expect(answer(demo.slice(1, 3)).why).toBe("2 of 4 rounds before Purna compares the start with now.");
    // Ten rounds on the left, and then the side was put right: it counts the ones it can compare, never "11 of 4".
    const right = { ...like(5)[0], sessionId: "right", startedAt: day(20), settings: { ...demo[0].settings, side: "R" as const } };
    expect(answer([right, ...like(6, 6, 6, 6, 6, 6, 6, 6, 6, 6)]).why).toBe("1 of 4 rounds on the right before Purna compares the start with now.");
    expect(answer([]).line).toBe("No rounds yet.");
  });
  it("names the level when they've played more than one", () => {
    const easy = like(2, 2, 3, 3, 4, 4, 4, 4).map((s) => ({ ...s, near: { ...s.near, leftTotal: 4 }, settings: { ...s.settings, preset: "easy" as const } })), now = (found: number) => ({ ...like(found)[0], sessionId: "now", startedAt: day(9) });
    expect(answer([now(4), ...easy])).toEqual({
      line: "Finding more on the left at Easy: 58% in the first 3 rounds, 100% in the last 3.",
      why: "The later day came out higher in 20 of 28 comparisons. By chance alone that happens less than 1 time in 20. The latest round was at Standard, and only rounds played the same way are compared. It says nothing yet about daily life.",
    });
    // Half of a harder table is less than they found at the start: nobody can say yet. The numbers are the first and the last three there were.
    expect(answer([now(3), ...easy])).toEqual({ line: "No clear change on the left yet: 58% in the first 3 rounds, 79% in the last 3.", why: "Only rounds played the same way are compared, and there are fewer than 4 like the latest one yet." });
  });
  it("doesn't compare across levels while there are too few at each", () => {
    const at = (preset: "easy" | "standard", ...found: number[]) => like(...found).map((s) => ({ ...s, sessionId: `${preset}${s.sessionId}`, settings: { ...s.settings, preset } }));
    expect(answer([...at("standard", 5, 5, 5).map((s, i) => ({ ...s, startedAt: day(9 - i) })), ...at("easy", 2, 2, 2)]).why).toBe("Only rounds played the same way are compared, and there are fewer than 4 like the latest one yet.");
  });
  it("says which rounds it compares when some were played another way", () => {
    const as = (i: number, found: number, more: Partial<SessionJson>, settings: Partial<SessionJson["settings"]> = {}) => ({ ...like(found)[0], sessionId: `w${i}`, startedAt: day(i), ...more, settings: { ...demo[0].settings, ...settings } });
    const phone = [2, 2, 2, 2].map((n, i) => as(i, n, { lensVersion: "0.1.0-web" })), up = [1, 1, 2, 2, 5, 5, 6, 6];
    expect(answer([...phone, ...up.map((n, i) => as(4 + i, n, { lensVersion: "0.1.0-webxr" }))].reverse())).toEqual({
      line: "Finding more on the left in a headset: 22% in the first 3 rounds, 94% in the last 3.",
      why: "The later day came out higher in 24 of 28 comparisons. By chance alone that happens less than 1 time in 20. Only rounds played the same way are compared. It says nothing yet about daily life.",
    });
    const web = { lensVersion: "0.1.0-web" };
    expect(answer([...phone, ...up.map((n, i) => as(4 + i, n, web, { cueMode: "light", large: true }))].reverse()).line).toMatch(/^Finding more on the left with things drawn large, with the light alone: 22%/);
    expect(answer([...phone, ...[3, 3, 3, 3].map((n, i) => as(4 + i, n, web, { cueMode: "sound" }))].reverse())).toEqual({ line: "No clear change on the left with the bell alone yet: 50% in the first 2 rounds, 50% in the last 2.", why: "It takes at least 6 days to tell a change from chance. So far there are 4. Only rounds played the same way are compared." });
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

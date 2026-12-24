// Has something changed, or was it a good day? One rule stands behind every "more" and "less" in Purna, on the family's page
// and on the therapist's.
//
// Everybody's rounds go up and down: how they slept, where the lamps happened to stand. So the first rounds aren't simply held
// against the latest. Every day is compared with every later day at the same level, and all that counts is which of the two
// came out higher (Mann, 1945, and Kendall, 1975; one level at a time, the way Hirsch, Slack and Smith, 1982, kept January
// with January). Purna says something changed when chance alone would do that less than 1 time in 20, and only once a second
// day in a row says the same. scripts/results.ts plays simulated families to see how often that's wrong; /results shows it.
//
// Only rounds played the way the newest one was are compared: "the last three" may never be three from before the headset came.
import { practiceOf } from "./checks";
import { dayKey } from "./family";
import { titleCase } from "./format";
import { patientSide, toCard } from "./session";
import type { SessionCard, SessionJson } from "./types";

/** Rounds before the pages compare the start with now, and days before anything can be called a change: with five days, even
 *  one that's higher every time needs a sixth that agrees. */
export const ENOUGH = 4, DAYS_NEEDED = 6;
/** How far from chance the count has to be, in standard deviations: past this, chance gets there less than 1 time in 20. */
const CLEAR = 1.96;

/** One number from one round. Only rounds of the same `kind` are compared with each other. */
export interface Point { at: string; kind: string; value: number }
export interface Trend {
  /** 1: later days are higher. -1: lower. 0: nothing that chance couldn't do. */
  way: -1 | 0 | 1;
  /** Pairs of days that were compared, and in how many the later one was higher, and lower. */
  pairs: number; up: number; down: number;
  /** How far that is from an even split, in standard deviations. */
  z: number;
  /** Days with a round. */
  days: number;
  /** What each kind adds, higher less lower. */
  by: Map<string, number>;
}

/** One number a day for each kind: a good day or a bad one touches every round in it, so two rounds on a day count once. */
function perDay(points: Point[]): { day: string; kind: string; value: number }[] {
  const sums = new Map<string, { day: string; kind: string; sum: number; n: number }>();
  for (const p of points) {
    const day = dayKey(new Date(p.at)), key = `${day} ${p.kind}`, x = sums.get(key) ?? { day, kind: p.kind, sum: 0, n: 0 };
    x.sum += p.value; x.n++;
    sums.set(key, x);
  }
  // Rounded, so that two days with the same finds are equal however they add up.
  return [...sums.values()].map(({ day, kind, sum, n }) => ({ day, kind, value: Math.round((sum / n) * 1e6) / 1e6 })).sort((a, b) => a.day.localeCompare(b.day));
}

/** Compares every day with every later one of its kind (the Mann–Kendall test, kind by kind, with its correction for ties). */
function compare(days: ReturnType<typeof perDay>) {
  const kinds = new Map<string, number[]>(), by = new Map<string, number>();
  for (const d of days) kinds.set(d.kind, [...(kinds.get(d.kind) ?? []), d.value]);
  let up = 0, down = 0, pairs = 0, spread = 0;
  for (const [kind, v] of kinds) {
    let u = 0, w = 0;
    v.forEach((a, i) => { for (const b of v.slice(i + 1)) if (b > a) u++; else if (b < a) w++; });
    const n = v.length, same = new Map<number, number>();
    for (const x of v) same.set(x, (same.get(x) ?? 0) + 1);
    spread += (n * (n - 1) * (2 * n + 5) - [...same.values()].reduce((a, t) => a + t * (t - 1) * (2 * t + 5), 0)) / 18;
    up += u; down += w; pairs += (n * (n - 1)) / 2;
    by.set(kind, u - w);
  }
  // One less than the count, because it can only move in steps.
  const s = up - down, z = s ? (s - Math.sign(s)) / Math.sqrt(spread) : 0, way = (Math.abs(z) >= CLEAR ? Math.sign(z) : 0) as Trend["way"];
  return { way, pairs, up, down, z, by };
}

/** Whether a number rises or falls over the days, more than chance would make it. In any order in. */
export function trendOf(points: Point[]): Trend {
  const days = perDay(points), last = days[days.length - 1]?.day, now = compare(days);
  return { ...now, way: now.way && now.way === compare(days.filter((d) => d.day !== last)).way ? now.way : 0, days: new Set(days.map((d) => d.day)).size };
}

/** For a sudden step back, which the rule above is too slow to see: the last days of practice, the days before that they're held
 *  against, the fewest of those, and how much lower they have to be on average (a sixth of the side: one of six). */
const LATELY = 3, USUAL = 12, USUAL_NEEDED = 5, LOWER = 1 / 6;
/** Chance alone gets there less than 1 time in 50. Stricter than CLEAR, because nothing here waits for a second day to agree. */
const RARE = 2.1;
/** Whether the last three days came out lower than the ones before them (at least five, up to twelve), more than chance would make them. Every one of them is
 *  compared with every one before of its kind, and all that counts is which was lower (Mann and Whitney, 1947, corrected for ties). */
export function lowerLately(points: Point[]): boolean {
  const all = perDay(points), days = [...new Set(all.map((d) => d.day))], from = days[days.length - LATELY], start = days[Math.max(0, days.length - LATELY - USUAL)];
  if (days.length < LATELY + USUAL_NEEDED) return false;
  const kinds = new Map<string, { now: number[]; before: number[] }>(), held = new Set<string>();
  for (const d of all) if (d.day >= start) { const g = kinds.get(d.kind) ?? { now: [], before: [] }; (d.day >= from ? g.now : g.before).push(d.value); kinds.set(d.kind, g); }
  for (const d of all) if (d.day >= from && kinds.get(d.kind)!.before.length) held.add(d.day);
  let s = 0, spread = 0, gap = 0, n = 0, usual = 0;
  for (const { now, before } of kinds.values()) {
    if (!now.length || !before.length) continue;
    const both = [...now, ...before], size = both.length, same = new Map<number, number>(), mean = before.reduce((a, b) => a + b, 0) / before.length;
    for (const a of now) { gap += mean - a; n++; for (const b of before) s += Math.sign(b - a); }
    for (const x of both) same.set(x, (same.get(x) ?? 0) + 1);
    spread += ((now.length * before.length) / 3) * (size + 1 - [...same.values()].reduce((a, t) => a + t ** 3 - t, 0) / (size * (size - 1)));
    usual += before.length;
  }
  // Each of the three days needs an earlier one like it.
  return held.size === LATELY && usual >= USUAL_NEEDED && gap / n >= LOWER - 1e-9 && s > 0 && (s - 1) / Math.sqrt(spread) >= RARE;
}

/** How a round was played, but for its level: the side, on what, how big things were drawn, and how a hint reached them. */
const wayOf = (c: SessionCard) => [c.side ?? "L", c.on ?? "", c.large ? "large" : "", c.cueMode ?? "both"].join(" ");
/** What makes two rounds the same task: the level, and the way it was played. */
export const taskOf = (c: SessionCard) => `${c.preset} ${wayOf(c)}`;
/** Finding things without a hint also depends on how long the hint waited. */
export const waitOf = (c: SessionCard) => `${wayOf(c)} ${c.hintDelayS ?? 6}${c.adaptive ? " adaptive" : ""}`;

/** A clear change in one number over the rounds played like the newest one (`way`), and the rounds that show it: the first and
 *  the last, up to three of each, at the level the newest one was at. Null when nothing is clear, or when those rounds don't show
 *  it. `stands`: whether another level, where most of it happened, may show it instead, given its first rounds and all of those at
 *  the present one. */
export function clearChange<T>(oldestFirst: T[], card: (r: T) => SessionCard, value: (r: T) => number | null, way = wayOf, stands: (first: T[], here: T[], way: -1 | 1) => boolean = () => false): { way: -1 | 1; k: number; first: T[]; last: T[] } & Omit<Trend, "way"> | null {
  if (!oldestFirst.length) return null;
  const newest = card(oldestFirst[oldestFirst.length - 1]), known = oldestFirst.filter((r) => value(r) !== null && way(card(r)) === way(newest)), at = (level: string) => known.filter((r) => card(r).preset === level);
  const t = trendOf(known.map((r) => ({ at: card(r).startedAt, kind: card(r).preset, value: value(r)! }))), mean = (rs: T[]) => rs.reduce((a, r) => a + value(r)!, 0) / rs.length;
  if (!t.way) return null;
  const shown = (level: string) => { const e = endsOf(at(level)); return at(level).length >= ENOUGH && Math.sign(mean(e.last) - mean(e.first)) === t.way ? e : null; };
  const most = [...t.by].filter(([level]) => at(level).length >= ENOUGH).sort((a, b) => (b[1] - a[1]) * t.way)[0]?.[0], other = most ? shown(most) : null;
  const ends = shown(newest.preset) ?? (other && stands(other.first, at(newest.preset), t.way) ? other : null);
  return ends && { ...t, way: t.way, ...ends };
}
/** The first and the last of a list, up to three of each and never the same one in both. */
function endsOf<T>(oldestFirst: T[]) {
  const k = Math.min(3, Math.floor(oldestFirst.length / 2));
  return { k, first: oldestFirst.slice(0, k), last: oldestFirst.slice(-k) };
}

export interface Change {
  /** "all": everything found from the start, so there's nothing left to show. "same": nothing that chance couldn't do. */
  is: "all" | "same" | "more" | "less"; side: "L" | "R";
  /** What the numbers count: how many they found on that side, or how many of those without a hint. */
  by: "found" | "alone";
  /** The first `k` of the rounds compared, and the last `k`: the counts, the shares, and which rounds they are. */
  k: number; first: [found: number, of: number]; last: [found: number, of: number]; from: number; to: number;
  rounds: { first: string[]; last: string[] };
  /** What the answer rests on (Trend). `waits`: nothing is said yet, though chance alone would rarely come out like this. */
  pairs: number; up: number; down: number; days: number; waits?: boolean;
  /** The level those rounds were at; null when too few were played like the newest one, and they're simply the first and the last.
   *  The level of the newest round, whether any was played differently, and what sets the compared ones apart, for the
   *  therapist's page: "at Easy, in a headset". */
  level: string | null; now: string; mixed: boolean; how: string;
  /** How many of the rounds were played like the newest one, itself included. */
  like: number;
  /** Some rounds were for the other side: the side was put right on the way, or changed. They aren't counted, so "the first" are the
   *  first ones for this side, and whoever says so says that too. */
  turned: boolean;
}
/** Whether its first and its last rounds may stand side by side. Right after a new level or another device there are too few like the
 *  newest one, and then its numbers would set two different tasks against each other. */
export const isFair = (c: Change) => c.is === "all" || !c.mixed || !!c.level;

const ON = { browser: "on a screen", headset: "in a headset", glasses: "on glasses" }, HINT = { both: "with bell and light", sound: "with the bell alone", light: "with the light alone" };
/** What sets a round apart from any of the others. */
function apart(c: SessionCard, all: SessionCard[]): string {
  const ways: [is: (x: SessionCard) => unknown, words: string][] = [[(x) => x.preset, `at ${titleCase(c.preset)}`], [(x) => x.on, c.on ? ON[c.on] : ""], [(x) => !!x.large, c.large ? "with things drawn large" : "with things the usual size"], [(x) => x.cueMode ?? "both", HINT[c.cueMode ?? "both"]]];
  return ways.filter(([is, words]) => words && all.some((x) => is(x) !== is(c))).map(([, words]) => words).join(", ");
}

/** Stopped straight away: the doorbell, or the wrong button. Nobody searched, so nothing was missed. Somebody who looked for a
 *  while, found next to nothing and gave up is another matter, and counts. */
export const stoppedAtOnce = (c: SessionCard) => c.endedBy === "finish" && c.leftHits + c.rightHits < 2 && c.durationS !== undefined && c.durationS < 15;
/** Practice on the side the newest round was for, newest first. In any order in. */
const onTheirSide = (all: SessionCard[]) => { const newestFirst = practiceOf(all).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), side = patientSide(newestFirst); return newestFirst.filter((c) => (c.side ?? "L") === side); };
/** The rounds the start can be compared with now by: those on that side, without the ones that were stopped straight away. */
export const compared = (all: SessionCard[]) => onTheirSide(all).filter((c) => !stoppedAtOnce(c));

/** What it takes to say that more is missed on one side than on the other: so many rounds, of the last so many, a share of the side, and a
 *  number of things. */
export const LEAN = { need: 3, recent: 5, share: 0.15, more: 3 } as const;
/** The side they miss more on, where the rounds are for the other one, or null. The wrong side may be set then, and the bell rings from the
 *  one they notice. The therapist's page says so by the same rule (lib/findings.ts, "opposite"). In any order in. */
export function missedOther(all: SessionCard[]): "L" | "R" | null {
  const rounds = compared(all).slice(0, LEAN.recent), here = patientSide(rounds), there = here === "L" ? "R" : "L";
  if (rounds.length < LEAN.need) return null;
  const missed = (side: "L" | "R") => { const of = rounds.reduce((n, c) => n + (side === "R" ? c.rightTotal : c.leftTotal), 0), gone = of - rounds.reduce((n, c) => n + (side === "R" ? c.rightHits : c.leftHits), 0); return { gone, share: gone / Math.max(1, of) }; };
  const a = missed(here), b = missed(there);
  return b.share - a.share >= LEAN.share && b.gone - a.gone >= LEAN.more ? there : null;
}

/** Is more being found on the side they miss than at the start? In any order in; checks are left out. Null before there are
 *  enough rounds on that side. */
export function changeOf(all: SessionCard[]): Change | null {
  const rounds = compared(all).reverse(), newest = rounds[rounds.length - 1];
  if (rounds.length < ENOUGH) return null;
  const side = newest.side === "R" ? "R" : "L", right = side === "R";
  const of = (c: SessionCard) => (right ? c.rightTotal : c.leftTotal), count = { found: (c: SessionCard) => (right ? c.rightHits : c.leftHits), alone: (c: SessionCard) => c.alone ?? 0 };
  const share = { found: (c: SessionCard) => (of(c) ? count.found(c) / of(c) : null), alone: (c: SessionCard) => (of(c) && typeof c.alone === "number" ? c.alone / of(c) : null) };
  const here = rounds.filter((c) => taskOf(c) === taskOf(newest)), mixed = here.length < rounds.length, now = newest.preset, how = (c: SessionCard) => apart(c, rounds);
  const numbers = ({ k, first: a, last: b }: { k: number; first: SessionCard[]; last: SessionCard[] }, by: Change["by"]) => {
    const sum = (cs: SessionCard[]) => cs.reduce<[number, number]>((x, c) => [x[0] + count[by](c), x[1] + of(c)], [0, 0]), first = sum(a), last = sum(b);
    return { by, k, first, last, from: first[0] / Math.max(1, first[1]), to: last[0] / Math.max(1, last[1]), rounds: { first: a.map((c) => c.id), last: b.map((c) => c.id) } };
  };
  const { pairs, up, down, days, z } = trendOf(here.filter((c) => share.found(c) !== null).map((c) => ({ at: c.startedAt, kind: now, value: share.found(c)! }))), turned = practiceOf(all).some((c) => (c.side ?? "L") !== side), quiet = { pairs, up, down, days, now, mixed, like: here.length, turned };

  // Every round there was, or the sentence isn't so.
  if (onTheirSide(all).every((c) => (share.found(c) ?? 1) >= 0.995)) return { is: "all", side, ...numbers(endsOf(rounds), "found"), ...quiet, level: mixed ? null : now, how: "" };
  // The level is Purna's own to move, and a step up shouldn't take back what was said. So what showed at another level stands, while
  // the table has only got harder since, the latest rounds still find as big a share as the first ones did, and it isn't falling
  // there (by a sixth, as above). The other way round for less: an easier table, no bigger a share, and it isn't rising.
  const stands = (by: Change["by"]) => (first: SessionCard[], there: SessionCard[], way: -1 | 1) => {
    const mean = (cs: SessionCard[]) => cs.reduce((a, c) => a + share[by](c)!, 0) / cs.length, e = endsOf(there);
    return there.length > 0 && Math.sign(of(newest) - of(first[0])) === way && way * (mean(there.slice(-3)) - mean(first)) >= 0 && (there.length < ENOUGH || way * (mean(e.last) - mean(e.first)) > -LOWER);
  };
  // A clear fall at the level they're at now counts by itself, whatever went up at another one before. Then more found, or less; or as
  // much as before, but more of it without a hint. (Less without a hint is one for the therapist's findings: when as much is found
  // as before, it isn't a step back.)
  for (const [by, from] of [["found", here], ["found", rounds], ["alone", rounds]] as const) {
    const c = clearChange(from, (x) => x, share[by], by === "found" ? wayOf : waitOf, stands(by));
    if (c && (from === here ? c.way < 0 : by === "found" || c.way > 0)) return { is: c.way > 0 ? "more" : "less", side, ...numbers(c, by), pairs: c.pairs, up: c.up, down: c.down, days: c.days, level: c.first[0].preset, now, mixed, how: how(c.first[0]), like: here.length, turned };
  }
  // Nothing clear. Its numbers come from the rounds like the newest one or, while there are too few of those, from all of them.
  const fair = here.length >= ENOUGH;
  return { is: "same", side, ...numbers(endsOf(fair ? here : rounds), "found"), ...quiet, waits: Math.abs(z) >= CLEAR, level: fair ? now : null, how: fair ? how(newest) : "" };
}

/** How many of the first four there are, for the therapist's page. The side only when some rounds were for the other one. */
export function soFar(all: SessionCard[]): string {
  const practice = practiceOf(all), n = compared(all).length, side = practice.some((c) => (c.side ?? "L") !== (practice[0].side ?? "L")) ? ` on the ${patientSide(practice) === "R" ? "right" : "left"}` : "";
  return `${n} of ${ENOUGH} rounds${side} before Purna compares the start with now.`;
}

/** The first thing a therapist wants to know, in one sentence, and what it rests on. Newest first in. */
export function answer(all: SessionJson[]): { line: string; why: string } {
  const newestFirst = practiceOf(all), newest = newestFirst[0];
  if (!newest) return { line: "No rounds yet.", why: "They show up here after the first one." };
  const cards = newestFirst.map(toCard), c = changeOf(cards);
  if (!c) {
    const n = newest.near, whole = n.leftHits + n.rightHits === n.leftTotal + n.rightTotal;
    return { line: whole ? "Last time: found everything, on both sides." : `Last time: found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`, why: soFar(cards) };
  }
  const side = c.side === "R" ? "right" : "left", pct = (v: number) => `${Math.round(v * 100)}%`, at = c.how && ` ${c.how}`;
  const were = `${pct(c.from)} in the first ${c.k} rounds${c.turned ? " for that side" : ""}, ${pct(c.to)} in the last ${c.k}.`, turned = c.turned ? " Rounds for the other side aren’t counted here." : "";
  if (c.is === "all") return { line: `Finding everything on the ${side}, ${c.turned ? "in every round for that side" : "from the first round to the last"}.`, why: `Scores at the top can’t show change. A harder level can.${turned}` };
  const alike = (!c.mixed || !isFair(c) ? "" : c.level && c.level !== c.now ? ` The latest round was at ${titleCase(c.now)}, and only rounds played the same way are compared.` : " Only rounds played the same way are compared.") + turned;
  if (c.is === "same") {
    const why = !isFair(c) ? `Only rounds played the same way are compared, and there are fewer than ${ENOUGH} like the latest one yet.`
      : c.days === 1 ? "These rounds are all from one day, and Purna compares one day with another."
        : c.days < DAYS_NEEDED ? `It takes at least ${DAYS_NEEDED} days to tell a change from chance. So far there are ${c.days}.`
          : `The later day came out higher in ${c.up} of ${c.pairs} comparisons and lower in ${c.down}${c.waits ? ". Chance alone would rarely do that, and Purna waits for another day that says the same." : ", which chance can do."}`;
    return { line: `No clear change on the ${side}${at} yet${isFair(c) ? `: ${were}` : "."}`, why: why + alike };
  }
  return {
    line: `Finding ${c.is} on the ${side}${c.by === "alone" ? " without a hint" : ""}${at}: ${were}`,
    why: `The later day came out ${c.is === "more" ? "higher" : "lower"} in ${c.is === "more" ? c.up : c.down} of ${c.pairs} comparisons. By chance alone that happens less than 1 time in 20.${alike} It says nothing yet about daily life.`,
  };
}

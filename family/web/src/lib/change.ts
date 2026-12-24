// Has something changed, or was it a good day? One rule stands behind every "more" and "less" in Purna, on the family's page
// and on the therapist's.
//
// Everybody's rounds go up and down: how they slept, where the lamps happened to stand. So the first rounds aren't simply held
// against the latest. Every day is compared with every later day at the same level, and all that counts is which of the two
// came out higher (Mann, 1945, and Kendall, 1975; one level at a time, the way Hirsch, Slack and Smith, 1982, kept January
// with January). Purna says something changed when chance alone would do that less than 1 time in 20, and only once a second
// day in a row says the same. scripts/results.ts plays simulated families to see how often that's wrong; /results shows it.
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
/** Whether the last three days came out lower than the twelve before, more than chance would make them. Every one of them is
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

/** A clear change in one number over the rounds, and the rounds that show it: the first and the last, up to three of each, out
 *  of those of one kind where most of it happened. Null when nothing is clear, or when those rounds don't show it. */
export function clearChange<T>(oldestFirst: T[], at: (r: T) => string, kind: (r: T) => string, value: (r: T) => number | null): { way: -1 | 1; k: number; first: T[]; last: T[] } & Omit<Trend, "way"> | null {
  const known = oldestFirst.filter((r) => value(r) !== null), t = trendOf(known.map((r) => ({ at: at(r), kind: kind(r), value: value(r)! })));
  if (!t.way) return null;
  const groups = [...t.by].map(([k, s]) => ({ s, rounds: known.filter((r) => kind(r) === k) })).filter((g) => g.rounds.length >= ENOUGH).sort((a, b) => (b.s - a.s) * t.way);
  if (!groups.length) return null;
  const { k, first, last } = endsOf(groups[0].rounds), mean = (rs: T[]) => rs.reduce((a, r) => a + value(r)!, 0) / rs.length;
  return Math.sign(mean(last) - mean(first)) === t.way ? { ...t, way: t.way, k, first, last } : null;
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
  /** What the answer rests on (Trend). */
  pairs: number; up: number; down: number; days: number;
  /** The level those rounds were at; null when no level has enough of them yet. The level of the newest round, and whether
   *  they've played more than one. */
  level: string | null; now: string; mixed: boolean;
}

/** What makes two rounds the same task: the level, the side, where it was played and how big things were drawn. */
export const taskOf = (c: SessionCard) => [c.preset, c.side ?? "L", c.on ?? "", c.large ? "large" : ""].join(" ");
/** Finding things without a hint also depends on how long the hint waited. */
export const waitOf = (c: SessionCard) => `${taskOf(c)} ${c.hintDelayS ?? 6}${c.adaptive ? " adaptive" : ""}`;

/** Is more being found on the side they miss than at the start? In any order in; checks are left out. Null before there are
 *  enough rounds on that side. */
export function changeOf(all: SessionCard[]): Change | null {
  const newestFirst = practiceOf(all).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), side = patientSide(newestFirst), right = side === "R";
  const rounds = newestFirst.filter((c) => (c.side === "R") === right).reverse(), newest = rounds[rounds.length - 1];
  if (rounds.length < ENOUGH) return null;
  const of = (c: SessionCard) => (right ? c.rightTotal : c.leftTotal), count = { found: (c: SessionCard) => (right ? c.rightHits : c.leftHits), alone: (c: SessionCard) => c.alone ?? 0 };
  const share = { found: (c: SessionCard) => (of(c) ? count.found(c) / of(c) : null), alone: (c: SessionCard) => (of(c) && typeof c.alone === "number" ? c.alone / of(c) : null) };
  const mixed = new Set(rounds.map((c) => c.preset)).size > 1, now = newest.preset;
  const numbers = ({ k, first: a, last: b }: { k: number; first: SessionCard[]; last: SessionCard[] }, by: Change["by"]) => {
    const sum = (cs: SessionCard[]) => cs.reduce<[number, number]>((x, c) => [x[0] + count[by](c), x[1] + of(c)], [0, 0]), first = sum(a), last = sum(b);
    return { by, k, first, last, from: first[0] / Math.max(1, first[1]), to: last[0] / Math.max(1, last[1]), rounds: { first: a.map((c) => c.id), last: b.map((c) => c.id) } };
  };
  const { pairs, up, down, days } = trendOf(rounds.filter((c) => share.found(c) !== null).map((c) => ({ at: c.startedAt, kind: taskOf(c), value: share.found(c)! })));

  const whole = numbers(endsOf(rounds), "found");
  if (whole.from >= 0.995 && whole.to >= 0.995) return { is: "all", side, ...whole, pairs, up, down, days, level: mixed ? null : now, now, mixed };
  // More found, or less; or as much as before, but more of it without a hint. (Less without a hint is one for the therapist's
  // findings: when as much is found as before, it isn't a step back.)
  for (const by of ["found", "alone"] as const) {
    const c = clearChange(rounds, (r) => r.startedAt, by === "found" ? taskOf : waitOf, share[by]);
    if (c && (by === "found" || c.way > 0)) return { is: c.way > 0 ? "more" : "less", side, ...numbers(c, by), pairs: c.pairs, up: c.up, down: c.down, days: c.days, level: c.first[0].preset, now, mixed };
  }
  // Nothing clear. Its numbers come from the rounds like the newest one if there are enough, or from the largest group that is.
  const groups = new Map<string, SessionCard[]>();
  for (const c of rounds) groups.set(taskOf(c), [...(groups.get(taskOf(c)) ?? []), c]);
  const like = groups.get(taskOf(newest))!, big = like.length >= ENOUGH ? like : [...groups.values()].sort((a, b) => b.length - a.length)[0], fair = big.length >= ENOUGH;
  return { is: "same", side, ...numbers(endsOf(fair ? big : rounds), "found"), pairs, up, down, days, level: fair ? big[0].preset : mixed ? null : now, now, mixed };
}

/** The first thing a therapist wants to know, in one sentence, and what it rests on. Newest first in. */
export function answer(all: SessionJson[]): { line: string; why: string } {
  const newestFirst = practiceOf(all), newest = newestFirst[0];
  if (!newest) return { line: "No rounds yet.", why: "They show up here after the first one." };
  const c = changeOf(newestFirst.map(toCard));
  if (!c) {
    const n = newest.near, whole = n.leftHits + n.rightHits === n.leftTotal + n.rightTotal;
    return { line: whole ? "Last time: found everything, on both sides." : `Last time: found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`, why: `${newestFirst.length} of ${ENOUGH} rounds before Purna compares the start with now.` };
  }
  const side = c.side === "R" ? "right" : "left", pct = (v: number) => `${Math.round(v * 100)}%`, at = c.mixed && c.level ? ` at ${titleCase(c.level)}` : "";
  const were = `${pct(c.from)} in the first ${c.k} rounds, ${pct(c.to)} in the last ${c.k}.`;
  if (c.is === "all") return { line: `Finding everything on the ${side}, from the first round to the last.`, why: "Scores at the top can’t show change. A harder level can." };
  const apart = !c.mixed || (c.is === "same" && !c.level) ? "" : c.level && c.level !== c.now ? ` The latest round was at ${titleCase(c.now)}, and only rounds at the same level are compared.` : " Only rounds at the same level are compared.";
  if (c.is === "same") {
    const why = c.mixed && !c.level ? `Only rounds at the same level are compared, and there are fewer than ${ENOUGH} at any of them yet.`
      : c.days === 1 ? "These rounds are all from one day, and Purna compares one day with another."
        : c.days < DAYS_NEEDED ? `It takes at least ${DAYS_NEEDED} days to tell a change from chance. So far there are ${c.days}.`
          : `The later day came out higher in ${c.up} of ${c.pairs} comparisons and lower in ${c.down}, which chance can do.`;
    return { line: `No clear change on the ${side}${at} yet: ${were}`, why: why + apart };
  }
  return {
    line: `Finding ${c.is} on the ${side}${c.by === "alone" ? " without a hint" : ""}${at}: ${were}`,
    why: `The later day came out ${c.is === "more" ? "higher" : "lower"} in ${c.is === "more" ? c.up : c.down} of ${c.pairs} comparisons. By chance alone that happens less than 1 time in 20.${apart} It says nothing yet about daily life.`,
  };
}

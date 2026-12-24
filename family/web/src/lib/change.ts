// Has something changed, or was it a good day? One rule stands behind every "more" and "less" in Purna, on the family's page
// and on the therapist's.
//
// Everybody's rounds go up and down: how they slept, where the lamps happened to stand. And practice comes in sittings, whose last rounds
// are tired ones. So the first rounds aren't simply held against the latest. Every day is held against every later day, as many rounds of
// one as of the other, from the first on, and all that counts is which of the two came out higher (Mann, 1945, and Kendall, 1975). Purna
// moves the level by itself, also within a sitting. So a later day counts for "more" only when its tables had as many on them as the
// earlier day's or more, and for "less" only when they had as many or fewer: finding a bigger share of a harder table is more, and finding
// less of a harder one says nothing. Purna says something changed when chance alone would do that less than 1 time in 20, and only once a
// second day in a row says the same. scripts/results.ts plays simulated families to see how often that's wrong; /results shows it.
//
// Only rounds played the way the newest one was are compared: "the last three days" may never be days from before the headset came.
import { practiceOf } from "./checks";
import { dayKey } from "./family";
import { patientSide, toCard } from "./session";
import type { SessionCard, SessionJson } from "./types";

/** Days of practice before the pages compare the start with now, and before anything can be called a change: with five days, even
 *  one that's higher every time needs a sixth that agrees. */
export const ENOUGH = 4, DAYS_NEEDED = 6;
/** How far from chance the count has to be, in standard deviations: past this, chance gets there less than 1 time in 20. */
const CLEAR = 1.96;
/** The days at each end whose numbers are said. */
const ENDS = 3;
/** Two tables are as good as alike when they have about as many on that side: a level more is two more. */
const ALIKE = 1;

/** One number from one round. `size`: how many whole ones stood on that side of its table. */
export interface Point { at: string; value: number; size: number }
export interface Trend {
  /** 1: later days are higher. -1: lower. 0: nothing that chance couldn't do. */
  way: -1 | 0 | 1;
  /** Pairs of days that could be compared, and in how many the later one was higher, and lower. */
  pairs: number; up: number; down: number;
  /** How far that is from an even split, in standard deviations. */
  z: number;
  /** Days with a round. */
  days: number;
}

/** A day's rounds, the first one first. The sums run on from round to round, so any number of them can be read off. */
interface Day<T = unknown> { day: string; rounds: T[]; value: number[]; size: number[]; /** The same for each size of table by itself: how many rounds, and their sum. */ by: Map<number, { n: number[]; sum: number[] }> }
function byDay<T>(rounds: T[], point: (r: T) => Point): Day<T>[] {
  const days = new Map<string, Day<T>>();
  for (const { r, p } of rounds.map((r) => ({ r, p: point(r) })).sort((a, b) => Date.parse(a.p.at) - Date.parse(b.p.at))) {
    const day = dayKey(new Date(p.at)), d: Day<T> = days.get(day) ?? { day, rounds: [], value: [0], size: [0], by: new Map() }, n = d.rounds.length;
    d.rounds.push(r);
    d.value.push(d.value[n] + p.value);
    d.size.push(d.size[n] + p.size);
    if (!d.by.has(p.size)) d.by.set(p.size, { n: Array<number>(n + 1).fill(0), sum: Array<number>(n + 1).fill(0) });
    for (const [size, x] of d.by) { x.n.push(x.n[n] + Number(size === p.size)); x.sum.push(x.sum[n] + (size === p.size ? p.value : 0)); }
    days.set(day, d);
  }
  return [...days.values()];
}

/** How much higher the later day came out, on average over as many rounds as both of them had. Null when the two can't be compared.
 *  `alike`: only tables of the same size, for a number that a bigger table changes by itself. Otherwise the later day's may have been
 *  harder when the question is `way` "more", and easier when it's "less". */
function held(a: Day, b: Day, way: -1 | 1, alike: boolean): number | null {
  const m = Math.min(a.rounds.length, b.rounds.length);
  if (!alike) return way * (b.size[m] - a.size[m]) < -1e-9 ? null : tidy((b.value[m] - a.value[m]) / m);
  let sum = 0, n = 0;
  for (const [size, x] of a.by) { const y = b.by.get(size), k = y ? Math.min(x.n[m], y.n[m]) : 0; if (y && k) { sum += k * (y.sum[m] / y.n[m] - x.sum[m] / x.n[m]); n += k; } }
  return n ? tidy(sum / n) : null;
}
/** Two days with the same finds are equal, however they add up. */
const tidy = (v: number) => Math.round(v * 1e6) / 1e6;

/** Holds every day against every later one (the Mann-Kendall test). How far chance would spread that count comes from these same days in
 *  every other order (Daniels, 1944), so it holds with ties, and with pairs that can't be compared. */
function count(days: Day[], way: -1 | 1, alike: boolean): Trend {
  const row = days.map(() => 0);
  let pairs = 0, up = 0, down = 0;
  days.forEach((a, i) => {
    for (let j = i + 1; j < days.length; j++) {
      const d = held(a, days[j], way, alike);
      if (d === null) continue;
      pairs++;
      if (d > 0) up++; else if (d < 0) down++;
      row[i] += Math.sign(d);
      row[j] -= Math.sign(d);
    }
  });
  // One less than the count, because it can only move in steps.
  const s = up - down, spread = (row.reduce((x, r) => x + r * r, 0) + up + down) / 3;
  return { way: 0, pairs, up, down, z: s ? (s - Math.sign(s)) / Math.sqrt(spread) : 0, days: days.length };
}
function trend(days: Day[], alike: boolean): Trend {
  const asked = ([-1, 1] as const).map((way) => { const t = count(days, way, alike); return { ...t, way: way * t.z >= CLEAR && way * count(days.slice(0, -1), way, alike).z >= CLEAR ? way : 0 as const, toward: way * t.z }; });
  // "Less" comes first: it's the one that somebody should hear. When neither is clear, the numbers are those of the one that's nearer.
  const [less, more] = asked, { toward: _, ...t } = less.way ? less : more.way || more.toward >= less.toward ? more : less;
  return t;
}
/** Whether a number rises or falls over the days, more than chance would make it. In any order in. */
export const trendOf = (points: Point[], alike = false): Trend => trend(byDay(points, (p) => p), alike);

/** For a sudden step back, which the rule above is too slow to see: the last days of practice, the days before that they're held
 *  against, the fewest of those, and how much lower they have to be on average (a sixth of the side: one of six). */
const LATELY = 3, USUAL = 12, USUAL_NEEDED = 5, LOWER = 1 / 6;
/** Chance alone gets there less than 1 time in 50. Stricter than CLEAR, because nothing here waits for a second day to agree. */
const RARE = 2.1;
/** Whether the last three days came out lower than the twelve before, more than chance would make them. Each is held against every one
 *  before, as above, and all that counts is which was lower (Mann and Whitney, 1947), beside any other three of these days. */
export function lowerLately(points: Point[]): boolean {
  const all = byDay(points, (p) => p), days = all.slice(-LATELY - USUAL), n = days.length, before = n - LATELY, row = days.map(() => 0), now = new Set<number>(), then = new Set<number>();
  if (all.length < LATELY + USUAL_NEEDED) return false;
  let lower = 0, gap = 0, pairs = 0, unequal = 0;
  days.forEach((a, i) => {
    for (let j = i + 1; j < n; j++) {
      const d = held(a, days[j], -1, false);
      if (d === null) continue;
      row[i] += Math.sign(d);
      row[j] -= Math.sign(d);
      unequal += Math.abs(Math.sign(d));
      if (i < before && j >= before) { lower -= Math.sign(d); gap -= d; pairs++; then.add(i); now.add(j); }
    }
  });
  const a = row.reduce((x, r) => x + r * r, 0), b = 2 * unequal, across = 2 * LATELY * before, sides = LATELY * before * n;
  const spread = ((a - b) * (sides - across)) / (n * (n - 1) * (n - 2)) + (b * across) / (2 * n * (n - 1));
  // Each of the three days needs an earlier one that it can be held against.
  return now.size === LATELY && then.size >= USUAL_NEEDED && gap / pairs >= LOWER - 1e-9 && lower > 0 && (lower - 1) / Math.sqrt(spread) >= RARE;
}

/** How a round was played, but for its level: the side, on what, how big things were drawn, and how a hint reached them. */
export const wayOf = (c: SessionCard) => [c.side ?? "L", c.on ?? "", c.large ? "large" : "", c.cueMode ?? "both"].join(" ");
/** Finding things without a hint also depends on how long the hint waited. */
export const waitOf = (c: SessionCard) => `${wayOf(c)} ${c.hintDelayS ?? 6}${c.adaptive ? " adaptive" : ""}`;
/** How many whole ones stood on the side this round was for. */
const sideOf = (c: SessionCard) => (c.side === "R" ? c.rightTotal : c.leftTotal);

/** The first and the last days of some, up to three of each and never the same one in both: as many rounds of every one of them as the
 *  shortest had, from the first on. */
export interface Ends<T> { /** Days at each end. */ k: number; /** Rounds of each. */ each: number; first: T[]; last: T[] }
function endsOf<T>(days: Day<T>[]): Ends<T> {
  const k = Math.min(ENDS, Math.floor(days.length / 2)), [a, b] = [days.slice(0, k), k ? days.slice(-k) : []], each = Math.min(...[...a, ...b].map((d) => d.rounds.length)), some = (ds: Day<T>[]) => ds.flatMap((d) => d.rounds.slice(0, each));
  return { k, each: k ? each : 0, first: some(a), last: some(b) };
}

/** A clear change in one number over the rounds played like the newest one (`way`), and the rounds that show it. Null when nothing is
 *  clear, or when the first and the last days don't show it. `alike`: for a number that a bigger table changes by itself, so only tables
 *  of the same size are compared. */
export function clearChange<T>(oldestFirst: T[], card: (r: T) => SessionCard, value: (r: T) => number | null, { way = wayOf, alike = true } = {}): { way: -1 | 1 } & Ends<T> & Omit<Trend, "way"> | null {
  if (!oldestFirst.length) return null;
  const like = way(card(oldestFirst[oldestFirst.length - 1])), days = byDay(oldestFirst.filter((r) => value(r) !== null && way(card(r)) === like), (r) => ({ at: card(r).startedAt, value: value(r)!, size: sideOf(card(r)) })), t = trend(days, alike);
  if (!t.way) return null;
  const e = endsOf(days), size = (r: T) => sideOf(card(r)), mean = (rs: T[], f: (r: T) => number) => rs.reduce((a, r) => a + f(r), 0) / rs.length;
  if (alike) { const both = new Set(e.first.map(size)); for (const s of [...both]) if (!e.last.some((r) => size(r) === s)) both.delete(s); e.first = e.first.filter((r) => both.has(size(r))); e.last = e.last.filter((r) => both.has(size(r))); if (!both.size) return null; }
  const shows = t.way * (mean(e.last, (r) => value(r)!) - mean(e.first, (r) => value(r)!)) > 1e-9 && t.way * (mean(e.last, size) - mean(e.first, size)) >= -ALIKE;
  return shows ? { ...t, way: t.way, ...e } : null;
}

export interface Change {
  /** "all": everything found from the start, so there's nothing left to show. "same": nothing that chance couldn't do. */
  is: "all" | "same" | "more" | "less"; side: "L" | "R";
  /** What the numbers count: how many they found on that side, or how many of those without a hint. */
  by: "found" | "alone";
  /** The first `k` days compared and the last `k`, `each` rounds of every one: the counts, the shares, and which rounds they are. */
  k: number; each: number; first: [found: number, of: number]; last: [found: number, of: number]; from: number; to: number;
  rounds: { first: string[]; last: string[] };
  /** How many whole ones stood on that side in those rounds, on average. */
  size: [then: number, now: number];
  /** What the answer rests on (Trend). `waits`: nothing is said yet, though chance alone would rarely come out like this. */
  pairs: number; up: number; down: number; days: number; waits?: boolean;
  /** Whether any round was played another way than the newest, and what sets the compared ones apart, for the therapist's page: "in a
   *  headset". */
  mixed: boolean; how: string;
  /** Days with a round played like the newest one. */
  like: number;
}
/** Whether its first and its last days may stand side by side. When nothing is clear they mayn't while too few were played like the newest
 *  round, or when the tables have changed since: that would set two different tasks against each other. */
export const isFair = (c: Change) => c.is !== "same" || ((!c.mixed || c.like >= ENOUGH) && Math.abs(c.size[1] - c.size[0]) <= ALIKE);
/** Whether the tables have got harder since the start, or easier, by about a level or more. */
export const tables = (c: Change): "harder" | "easier" | null => (c.size[1] - c.size[0] > ALIKE ? "harder" : c.size[0] - c.size[1] > ALIKE ? "easier" : null);

const ON = { browser: "on a screen", headset: "in a headset", glasses: "on glasses" }, HINT = { both: "with bell and light", sound: "with the bell alone", light: "with the light alone" };
/** What sets a round apart from any of the others. */
function apart(c: SessionCard, all: SessionCard[]): string {
  const ways: [is: (x: SessionCard) => unknown, words: string][] = [[(x) => x.on, c.on ? ON[c.on] : ""], [(x) => !!x.large, c.large ? "with things drawn large" : "with things the usual size"], [(x) => x.cueMode ?? "both", HINT[c.cueMode ?? "both"]]];
  return ways.filter(([is, words]) => words && all.some((x) => is(x) !== is(c))).map(([, words]) => words).join(", ");
}

/** Stopped straight away: the doorbell, or the wrong button. Nobody searched, so nothing was missed. Somebody who looked for a
 *  while, found next to nothing and gave up is another matter, and counts. */
export const stoppedAtOnce = (c: SessionCard) => c.endedBy === "finish" && c.leftHits + c.rightHits < 2 && c.durationS !== undefined && c.durationS < 15;
/** Practice on the side the newest round was for, newest first. In any order in. */
const onTheirSide = (all: SessionCard[]) => { const newestFirst = practiceOf(all).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), side = patientSide(newestFirst); return newestFirst.filter((c) => (c.side ?? "L") === side); };
/** The rounds the start can be compared with now by: those on that side, without the ones that were stopped straight away. */
export const compared = (all: SessionCard[]) => onTheirSide(all).filter((c) => !stoppedAtOnce(c));
const daysIn = (rounds: SessionCard[]) => new Set(rounds.map((c) => dayKey(new Date(c.startedAt)))).size;
/** The days there are of those. */
export const comparedDays = (all: SessionCard[]): number => daysIn(compared(all));

/** Is more being found on the side they miss than at the start? In any order in; checks are left out. Null before there are
 *  enough days with a round on that side. */
export function changeOf(all: SessionCard[]): Change | null {
  const rounds = compared(all).reverse(), newest = rounds[rounds.length - 1];
  if (daysIn(rounds) < ENOUGH) return null;
  const side = newest.side === "R" ? "R" : "L", right = side === "R", card = (c: SessionCard) => c;
  const count = { found: (c: SessionCard) => (right ? c.rightHits : c.leftHits), alone: (c: SessionCard) => c.alone ?? 0 };
  const share = { found: (c: SessionCard) => (sideOf(c) ? count.found(c) / sideOf(c) : null), alone: (c: SessionCard) => (sideOf(c) && typeof c.alone === "number" ? c.alone / sideOf(c) : null) };
  const like = rounds.filter((c) => wayOf(c) === wayOf(newest)), mixed = like.length < rounds.length, about = { side, mixed, how: apart(newest, rounds), like: daysIn(like) } as const;
  const numbers = ({ k, each, first: a, last: b }: Ends<SessionCard>, by: Change["by"]) => {
    const sum = (cs: SessionCard[]) => cs.reduce<[number, number]>((x, c) => [x[0] + count[by](c), x[1] + sideOf(c)], [0, 0]), first = sum(a), last = sum(b);
    return { by, k, each, first, last, from: first[0] / Math.max(1, first[1]), to: last[0] / Math.max(1, last[1]), rounds: { first: a.map((c) => c.id), last: b.map((c) => c.id) }, size: [first[1] / Math.max(1, a.length), last[1] / Math.max(1, b.length)] as Change["size"] };
  };
  const points = (cs: SessionCard[]) => byDay(cs.filter((c) => share.found(c) !== null), (c) => ({ at: c.startedAt, value: share.found(c)!, size: sideOf(c) }));

  // Every round there was, or the sentence isn't so.
  if (onTheirSide(all).every((c) => (share.found(c) ?? 1) >= 0.995)) { const days = points(rounds), { pairs, up, down } = trend(days, false); return { is: "all", ...about, how: "", ...numbers(endsOf(days), "found"), pairs, up, down, days: days.length }; }
  // More found, or less; or as much as before, but more of it without a hint. (Less without a hint is one for the therapist's findings:
  // when as much is found as before, it isn't a step back.)
  for (const [by, way] of [["found", wayOf], ["alone", waitOf]] as const) {
    const c = clearChange(rounds, card, share[by], { way, alike: false });
    if (c && (by === "found" || c.way > 0)) return { is: c.way > 0 ? "more" : "less", ...about, ...numbers(c, by), pairs: c.pairs, up: c.up, down: c.down, days: c.days };
  }
  const days = points(like), { way, z, pairs, up, down } = trend(days, false);
  return { is: "same", ...about, ...numbers(endsOf(days), "found"), pairs, up, down, days: days.length, waits: !way && Math.abs(z) >= CLEAR };
}

/** How many of the first four days there are, for the therapist's page. The side only when some rounds were for the other one. */
export function soFar(all: SessionCard[]): string {
  const practice = practiceOf(all), n = comparedDays(all), side = practice.some((c) => (c.side ?? "L") !== (practice[0].side ?? "L")) ? ` on the ${patientSide(practice) === "R" ? "right" : "left"}` : "";
  return `${n} of ${ENOUGH} days${side} before Purna compares the start with now.`;
}

/** The first thing a therapist wants to know, in one sentence, and what it rests on. Newest first in. `before`: older rounds than these,
 *  as the lines of a list. */
export function answer(all: SessionJson[], before: SessionCard[] = []): { line: string; why: string } {
  const newestFirst = practiceOf(all), newest = newestFirst[0];
  if (!newest) return { line: "No rounds yet.", why: "They show up here after the first one." };
  const cards = [...newestFirst.map(toCard), ...before], c = changeOf(cards);
  if (!c) {
    const n = newest.near, whole = n.leftHits + n.rightHits === n.leftTotal + n.rightTotal;
    return { line: whole ? "Last time: found everything, on both sides." : `Last time: found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`, why: soFar(cards) };
  }
  const side = c.side === "R" ? "right" : "left", pct = (v: number) => `${Math.round(v * 100)}%`, at = c.how && ` ${c.how}`, grew = tables(c), ofEach = c.each === 1 ? "the first round of each" : `the first ${c.each} rounds of each`;
  const were = `${pct(c.from)} on the first ${c.k} days, ${pct(c.to)} on the last ${c.k}.`;
  if (c.is === "all") return { line: `Finding everything on the ${side}, from the first round to the last.`, why: "Scores at the top can’t show change. A harder level can." };
  const since = grew ? ` The tables have ${grew === "harder" ? "more" : "fewer"} on them now: ${c.size[1].toFixed(1)} whole ones on that side, and ${c.size[0].toFixed(1)} at the start.` : "", alike = c.mixed ? " Only rounds played the same way are compared." : "";
  if (c.is === "same") {
    const why = c.mixed && c.like < ENOUGH ? `Only rounds played the same way are compared, and there are fewer than ${ENOUGH} days like the latest one yet.`
      : c.days < DAYS_NEEDED ? `It takes at least ${DAYS_NEEDED} days to tell a change from chance. So far there are ${c.days}.${alike}`
        : `The later day came out higher in ${c.up} of ${c.pairs} comparisons and lower in ${c.down}${c.waits ? ". Chance alone would rarely do that, and Purna waits for another day that says the same." : ", which chance can do."}${since}${alike}`;
    return { line: `No clear change on the ${side}${at} yet${isFair(c) ? `: ${were}` : "."}`, why };
  }
  return {
    line: `Finding ${c.is} on the ${side}${c.by === "alone" ? " without a hint" : ""}${at}: ${were}`,
    why: `The later day came out ${c.is === "more" ? "higher" : "lower"} in ${c.is === "more" ? c.up : c.down} of ${c.pairs} comparisons, and the numbers are from ${ofEach}. By chance alone that happens less than 1 time in 20.${since}${alike} It says nothing yet about daily life.`,
  };
}

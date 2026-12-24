// The rule behind "more" and "less" from 23 to 24 December 2026, kept only to show on /results what the one after it changed. It compared
// days as well, but level by level, and a day was all its rounds. When a family began to play sittings, whose last rounds are tired, a day
// came out lower though nothing had changed; and once the level had moved on, too few days were left to compare. The one Purna has now is
// web/src/lib/change.ts.
import { compared, waitOf, wayOf } from "../web/src/lib/change";
import { practiceOf } from "../web/src/lib/checks";
import { inDays } from "../web/src/lib/days";
import type { SessionCard } from "../web/src/lib/types";

const ENOUGH = 4, CLEAR = 1.96, LOWER = 1 / 6;
type Share = (c: SessionCard) => number;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Every day against every later one of its level (Mann and Kendall), and what each level adds to the count. */
function count(days: { day: number; level: string; v: number }[]): { way: number; by: Map<string, number> } {
  const levels = new Map<string, number[]>(), by = new Map<string, number>();
  for (const d of days) levels.set(d.level, [...(levels.get(d.level) ?? []), d.v]);
  let s = 0, spread = 0;
  for (const [level, v] of levels) {
    const same = new Map<number, number>(), n = v.length;
    let here = 0;
    v.forEach((a, i) => { same.set(a, (same.get(a) ?? 0) + 1); for (const b of v.slice(i + 1)) here += Math.sign(b - a); });
    spread += (n * (n - 1) * (2 * n + 5) - [...same.values()].reduce((a, t) => a + t * (t - 1) * (2 * t + 5), 0)) / 18;
    s += here;
    by.set(level, here);
  }
  const z = s ? (s - Math.sign(s)) / Math.sqrt(spread) : 0;
  return { way: Math.abs(z) >= CLEAR ? Math.sign(z) : 0, by };
}
const ends = (cs: SessionCard[]) => { const k = Math.min(3, Math.floor(cs.length / 2)); return [cs.slice(0, k), cs.slice(-k)]; };

/** 1 for more, -1 for less, 0 when nothing is clear. Oldest first in. */
function clear(cs: SessionCard[], share: Share, way: (c: SessionCard) => string): number {
  const newest = cs[cs.length - 1], known = cs.filter((c) => way(c) === way(newest)), at = (level: string) => known.filter((c) => c.preset === level), avg = (some: SessionCard[]) => mean(some.map(share));
  const days = inDays(known).flatMap((d, day) => [...new Set(d.rounds.map((c) => c.preset))].map((level) => ({ day, level, v: Math.round(avg(d.rounds.filter((c) => c.preset === level)) * 1e6) / 1e6 }))), last = days[days.length - 1].day, now = count(days);
  if (!now.way || now.way !== count(days.filter((d) => d.day !== last)).way) return 0;
  const shown = (level: string) => { const [a, b] = ends(at(level)); return at(level).length >= ENOUGH && Math.sign(avg(b) - avg(a)) === now.way ? a : null; };
  if (shown(newest.preset)) return now.way;
  // Another level, where most of it happened, may show it instead, while the table has only got harder since, or easier for less.
  const most = [...now.by].filter(([level]) => at(level).length >= ENOUGH).sort((a, b) => (b[1] - a[1]) * now.way)[0]?.[0], first = most ? shown(most) : null, there = at(newest.preset), [a, b] = ends(there);
  if (!first || Math.sign(newest.leftTotal - first[0].leftTotal) !== now.way || now.way * (avg(there.slice(-3)) - avg(first)) < 0) return 0;
  return there.length < ENOUGH || now.way * (avg(b) - avg(a)) > -LOWER ? now.way : 0;
}

/** What it said about somebody who misses the left, as one letter (scripts/results.ts). Newest first in. */
export function secondRule(all: SessionCard[]): "m" | "h" | "l" | "s" | "a" {
  const rounds = compared(all).reverse(), newest = rounds[rounds.length - 1], found: Share = (c) => c.leftHits / c.leftTotal, alone: Share = (c) => (c.alone ?? 0) / c.leftTotal;
  if (rounds.length < ENOUGH) return "s";
  if (practiceOf(all).every((c) => found(c) === 1)) return "a";
  // A clear fall at the level they were at counted by itself, whatever had gone up at another one before.
  if (clear(rounds.filter((c) => c.preset === newest.preset), found, wayOf) < 0) return "l";
  const way = clear(rounds, found, wayOf);
  return way > 0 ? "m" : way < 0 ? "l" : clear(rounds, alone, waitOf) > 0 ? "h" : "s";
}

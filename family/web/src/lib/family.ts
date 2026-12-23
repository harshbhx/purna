// What the family's page works out for itself: the days of this week, and whether the side they miss is changing. Days are
// the family's own calendar days, wherever they are.
import { practiceOf } from "./checks";
import { dayToDay, patientSide } from "./session";
import type { SessionCard } from "./types";

/** A calendar day here, as YYYY-MM-DD. */
export const dayKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Noon on the day `n` days away: noon, so a clock change never moves it to another day. */
export const daysFrom = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
/** The date a YYYY-MM-DD stands for, here. */
export const dateOf = (key: string): Date => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d, 12); };
/** Counts days from Monday, 0 to 6. */
export const fromMonday = (d: Date): number => (d.getDay() + 6) % 7;

export interface WeekDay { date: Date; key: string; /** There was a round that day. */ lit: boolean; today: boolean; ahead: boolean }

/** This week, Monday to Sunday: which days had a round, how many, and how many last week. */
export function weekOf(starts: string[], now = new Date()): { days: WeekDay[]; count: number; before: number } {
  const lit = new Set(starts.map((s) => dayKey(new Date(s)))), monday = daysFrom(now, -fromMonday(now)), today = dayKey(now);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = daysFrom(monday, i), key = dayKey(date);
    return { date, key, lit: lit.has(key), today: key === today, ahead: key > today };
  });
  return { days, count: days.filter((d) => d.lit).length, before: Array.from({ length: 7 }, (_, i) => dayKey(daysFrom(monday, i - 7))).filter((k) => lit.has(k)).length };
}

/** Rounds needed before the page says anything about change. */
export const ENOUGH = 4;

export interface Change {
  /** "all": everything found from the start, so there's nothing left to show. "same": no more than their usual ups and downs. */
  is: "all" | "same" | "more" | "less"; side: "L" | "R";
  /** The share found on that side in the first `k` rounds, and in the last `k`; and the same as counts. */
  from: number; to: number; k: number; first: [found: number, of: number]; last: [found: number, of: number];
  /** How much the share usually moves from one round to the next. */
  usual: number;
  /** The first rounds and the last ones weren't all at the same level. */
  mixed: boolean;
}

/** Is more being found on the side they miss than at the start? The same reading as the therapist's (`answer` in
 *  lib/session.ts), from the rounds' counts. Null before there are enough rounds. */
export function changeOf(all: SessionCard[]): Change | null {
  const newestFirst = practiceOf(all);
  if (newestFirst.length < ENOUGH) return null;
  const side = patientSide(newestFirst), k = Math.min(3, Math.floor(newestFirst.length / 2));
  const hits = (c: SessionCard) => (side === "R" ? c.rightHits : c.leftHits), of = (c: SessionCard) => (side === "R" ? c.rightTotal : c.leftTotal);
  const sum = (cs: SessionCard[]): [number, number] => [cs.reduce((a, c) => a + hits(c), 0), cs.reduce((a, c) => a + of(c), 0)];
  const last = newestFirst.slice(0, k), first = newestFirst.slice(-k), [a, aOf] = sum(first), [b, bOf] = sum(last), from = a / Math.max(1, aOf), to = b / Math.max(1, bOf);
  const usual = dayToDay(newestFirst.slice().reverse().map((c) => hits(c) / Math.max(1, of(c))))?.spread ?? 0;
  const is = from >= 0.995 && to >= 0.995 ? "all" : Math.abs(to - from) <= Math.max(usual, 0.05) ? "same" : to > from ? "more" : "less";
  return { is, side, from, to, k, first: [a, aOf], last: [b, bOf], usual, mixed: new Set([...first, ...last].map((c) => c.preset)).size > 1 };
}

/** On how many of the last `days` days each thing was noticed, most often first. */
export function noticedLately<K extends string>(noticed: { day: string; kinds: K[] }[], days = 14, now = new Date()): { kind: K; days: number }[] {
  const since = dayKey(daysFrom(now, 1 - days)), n = new Map<K, number>();
  for (const d of noticed) if (d.day >= since) for (const k of d.kinds) if (k !== "none") n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].map(([kind, count]) => ({ kind, days: count })).sort((a, b) => b.days - a.days);
}

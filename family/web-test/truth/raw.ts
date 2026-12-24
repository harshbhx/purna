// What's true about a family's rounds, worked out from what was on each table, what was pressed and when: never from a count, a score or
// a word the round carries, and never with the code the pages use.
import type { SessionJson } from "@/lib/types";
import { dayIn, type Family } from "./people";

export type Side = "L" | "R";
export interface Raw {
  s: SessionJson; at: number; /** Its day, where the page is read. */ day: string; side: Side; check: string | null; level: string;
  /** Whole ones that lit, and how many stood there. */ L: [number, number]; R: [number, number]; whole: boolean;
  /** Broken ones pressed, by the side of the gap; without the ones marked as a slip. */ gapL: number; gapR: number; slips: number; cleanL: number; cleanR: number;
  hints: number; /** Found after a hint, by side; null in an old round. */ cued: [number, number] | null; seconds: number; felt?: string; on: "screen" | "headset" | "glasses"; back: number; again: number;
}
export const other = (s: Side): Side => (s === "L" ? "R" : "L");
export const word = (s: Side) => (s === "L" ? "left" : "right");
export function rawOf(s: SessionJson, tz: string): Raw {
  const it = new Map(s.near.items.map((i) => [i.id, i])), lit = new Set<number>(), broken = new Set<number>(), slipped = new Set<number>();
  let back = 0, again = 0, cuedL = 0, cuedR = 0;
  for (const e of s.near.events) {
    const i = it.get(e.id)!;
    if (i.kind === "whole") { if (lit.has(i.id)) back++; else { lit.add(i.id); if (e.cued) { if (i.x < 0) cuedL++; else cuedR++; } } } else if (broken.has(i.id)) again++; else { broken.add(i.id); if (e.slip) slipped.add(i.id); }
  }
  const of = (left: boolean): [number, number] => { const all = s.near.items.filter((i) => i.kind === "whole" && i.x < 0 === left); return [all.filter((i) => lit.has(i.id)).length, all.length]; }, gap = (c: Side, without: Set<number>) => [...broken].filter((id) => it.get(id)!.chip === c && !without.has(id)).length, none = new Set<number>();
  const at = Date.parse(s.startedAt), L = of(true), R = of(false);
  return { s, at, day: dayIn(at, tz), side: s.settings.side === "R" ? "R" : "L", check: s.settings.check ?? null, level: s.settings.preset, L, R, whole: L[0] === L[1] && R[0] === R[1], gapL: gap("L", none), gapR: gap("R", none), slips: slipped.size, cleanL: gap("L", slipped), cleanR: gap("R", slipped), hints: s.cues.hint1 + s.cues.hint2, cued: s.near.cuedFinds ? [cuedL, cuedR] : null, seconds: s.durationS, felt: s.comfort, on: /webxr$/.test(s.lensVersion) ? "headset" : /web/.test(s.lensVersion) ? "screen" : "glasses", back, again };
}

const number = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
/** Days on the calendar from one to the other. */
export const apart = (from: string, to: string) => number(to) - number(from);
export const add = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
/** Found, and how many there were, on one side of several rounds. */
export const both = (rs: Raw[], side: Side): [number, number] => [add(rs, (r) => r[side][0]), add(rs, (r) => r[side][1])];

export interface Truth {
  f: Family; /** Today, there. */ today: string; /** Everything on the page, oldest first; the practice, and the checks. */ all: Raw[]; practice: Raw[]; checks: Raw[]; last?: Raw; /** The side they practise now. */ side: Side;
  /** Whole days since a round began. */ ago: (r: { day: string }) => number; /** What the page has only some of. */ listed: number;
}
export function truthOf(f: Family, listed = 200): Truth {
  const all = f.rounds.map((s) => rawOf(s, f.tz)).sort((a, b) => a.at - b.at).slice(-listed), today = dayIn(f.now, f.tz), last = all[all.length - 1];
  return { f, today, all, practice: all.filter((r) => !r.check), checks: all.filter((r) => r.check), last, side: last?.side ?? "L", ago: (r) => apart(r.day, today), listed };
}
/** The days of the week before today that began on Monday. */
export const mondayOf = (day: string) => number(day) - ((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7);
export const dayNumber = number;

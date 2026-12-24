// Rounds, a day at a time. They follow each other (lib/in-a-row), so a day is a sitting of several, and the last ones of a sitting are
// tired ones. Whatever says how practice is going therefore reads days: the garden, the charts, and what a therapist is shown.
import { dayKey } from "./family";
import type { SessionJson } from "./types";

export interface Day<R> { /** The calendar day here, as YYYY-MM-DD. */ key: string; /** The first one first. */ rounds: R[] }

/** The days with a round, the oldest first. In any order in. */
export function inDays<R extends { startedAt: string }>(rounds: R[]): Day<R>[] {
  const days = new Map<string, Day<R>>();
  for (const r of rounds.slice().sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))) {
    const key = dayKey(new Date(r.startedAt)), d = days.get(key);
    if (d) d.rounds.push(r); else days.set(key, { key, rounds: [r] });
  }
  return [...days.values()];
}

/** `n` rounds that stand for the last `n` days of practice: the first of each. With fewer days than that, the second of each as well,
 *  and so on. Newest first, in and out. */
export function freshOnes<R extends { startedAt: string }>(newestFirst: R[], n: number): R[] {
  const days = inDays(newestFirst).slice(-n).reverse(), some: R[] = [];
  for (let k = 0; some.length < n && days.some((d) => k < d.rounds.length); k++) for (const d of days) if (d.rounds[k] && some.length < n) some.push(d.rounds[k]);
  return newestFirst.filter((r) => some.includes(r));
}

/** A day's rounds as if they were one, for charts with a column for each day: what was found added up, the furthest turn, the answer that
 *  asks for the most care to how it felt, and everything else on average. `many`: how many there were. The day keeps its first round's name. */
export type DayRound = SessionJson & { many: number };
export function asOne(rounds: SessionJson[]): DayRound {
  const [first] = rounds, sum = (f: (s: SessionJson) => number) => rounds.reduce((a, s) => a + f(s), 0), most = (f: (s: SessionJson) => number) => Math.max(...rounds.map(f));
  if (rounds.length === 1) return { ...first, many: 1 };
  const mean = (f: (s: SessionJson) => number | null) => { const v = rounds.map(f).filter((x): x is number => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const cued = rounds.every((s) => s.near.cuedFinds) ? { left: sum((s) => s.near.cuedFinds!.left), right: sum((s) => s.near.cuedFinds!.right) } : undefined, facing = rounds.filter((s) => s.head.attention?.length).map((s) => s.head.attention!);
  return {
    ...first, many: rounds.length, durationS: sum((s) => s.durationS), comfort: (["dizzy", "tired", "fine"] as const).find((c) => rounds.some((s) => s.comfort === c)),
    near: {
      ...first.near, leftHits: sum((s) => s.near.leftHits), leftTotal: sum((s) => s.near.leftTotal), rightHits: sum((s) => s.near.rightHits), rightTotal: sum((s) => s.near.rightTotal), coc: mean((s) => s.near.coc),
      fpChipLeft: sum((s) => s.near.fpChipLeft), fpChipRight: sum((s) => s.near.fpChipRight), timeByColumnS: [0, 1, 2].map((i) => mean((s) => s.near.timeByColumnS[i])) as SessionJson["near"]["timeByColumnS"], cuedFinds: cued,
    },
    head: { ...first.head, maxLeftDeg: most((s) => s.head.maxLeftDeg), maxRightDeg: most((s) => s.head.maxRightDeg), attention: facing.length ? facing[0].map((_, i) => facing.reduce((a, f) => a + (f[i] ?? 0), 0) / facing.length) : first.head.attention },
    cues: { ...first.cues, hint1: sum((s) => s.cues.hint1) / rounds.length, hint2: sum((s) => s.cues.hint2) / rounds.length },
  };
}
/** One for each day, newest first. */
export const dayRounds = (sessions: SessionJson[]): DayRound[] => inDays(sessions).map((d) => asOne(d.rounds)).reverse();
/** The levels a day's rounds were at, in the order they came. */
export const levelsOf = (rounds: SessionJson[]): string[] => [...new Set(rounds.map((s) => s.settings.preset as string))];

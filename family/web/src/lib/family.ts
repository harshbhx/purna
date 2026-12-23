// What the family's page works out for itself about days: this week's, and what was noticed on them. Days are the family's own
// calendar days, wherever they are. (Whether the side they miss is changing: lib/change.ts.)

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

/** On how many of the last `days` days each thing was noticed, most often first. */
export function noticedLately<K extends string>(noticed: { day: string; kinds: K[] }[], days = 14, now = new Date()): { kind: K; days: number }[] {
  const since = dayKey(daysFrom(now, 1 - days)), n = new Map<K, number>();
  for (const d of noticed) if (d.day >= since) for (const k of d.kinds) if (k !== "none") n.set(k, (n.get(k) ?? 0) + 1);
  return [...n].map(([kind, count]) => ({ kind, days: count })).sort((a, b) => b.days - a.days);
}

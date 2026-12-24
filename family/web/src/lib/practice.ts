// How much somebody practised: the days with a round, and the minutes at the table. Nothing more is known from here, and nobody
// knows how much is enough: the trials that found something used 250 minutes or more in all (docs/10-RESEARCH.md, E11), and none
// compared amounts. So Purna suggests about ten minutes, most days, or a therapist sets another amount (lib/ten-minutes.ts), and a page
// sets what was done beside that without a verdict.
import { daysBetween } from "./clinic";
import { fmtDate } from "./format";
import { amountFor } from "./ten-minutes";
import type { Amount, SessionJson } from "./types";
import { often } from "./words/en";

/** "about 15 minutes, on 5 days a week", or Purna's own "about ten minutes, most days". */
export const amountWords = (a: ReturnType<typeof amountFor>): string => (a.days === null ? "about ten minutes, most days" : `about ${a.minutes} minutes, ${often(a.days)}`);
/** The same for the therapist who set it, beside what was done. */
export const suggestion = (amount?: Amount | null): string => `${amount ? `Since ${fmtDate(amount.setAt)} you suggest` : "Purna suggests"} ${amountWords(amountFor({ amount }))}. No study has compared amounts.`;

export interface Spell { /** Days with a round. */ days: number; rounds: number; /** At the table, without the pauses. */ minutes: number }
export interface Practice {
  /** Minutes on each day, today first, four weeks back; null on a day without a round. */
  by: (number | null)[];
  week: Spell; weekBefore: Spell; fortnight: Spell; fortnightBefore: Spell;
  /** Whole days since the first round here. Before then there was nothing to count. */
  since: number;
}

/** Null when nobody has played yet. Only rounds the family saved are here, and only they can say who played one. */
export function practised(sessions: Pick<SessionJson, "startedAt" | "durationS">[], now = Date.now()): Practice | null {
  if (!sessions.length) return null;
  const all = sessions.map((s) => ({ ago: daysBetween(s.startedAt, now), minutes: s.durationS / 60 }));
  const spell = (from: number, to: number): Spell => { const some = all.filter((s) => s.ago >= from && s.ago < to); return { days: new Set(some.map((s) => s.ago)).size, rounds: some.length, minutes: some.reduce((a, s) => a + s.minutes, 0) }; };
  return {
    by: Array.from({ length: 28 }, (_, d) => { const some = all.filter((s) => s.ago === d); return some.length ? some.reduce((a, s) => a + s.minutes, 0) : null; }),
    week: spell(0, 7), weekBefore: spell(7, 14), fortnight: spell(0, 14), fortnightBefore: spell(14, 28), since: Math.max(...all.map((s) => s.ago)),
  };
}

/** "about 9 minutes", or "under a minute". */
export const minuteWords = (m: number): string => (m < 0.95 ? "under a minute" : m < 1.5 ? "about a minute" : `about ${Math.round(m)} minutes`);
/** The same where there's no room: "9 min". */
export const minuteShort = (m: number): string => (m < 0.95 ? "under 1 min" : `${Math.round(m)} min`);
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
/** "3 days, about 4 minutes", or "none". */
export const spellWords = (s: Spell): string => (s.rounds ? `${count(s.days, "day")}, ${minuteWords(s.minutes)}` : "none");
/** For a record: how often and how long in the last two weeks, and in the two before when there were any. */
export function practiceLine(p: Practice): string {
  const f = p.fortnight, b = p.fortnightBefore;
  return `Practised on ${f.days} of the last 14 days: ${count(f.rounds, "round")}${f.rounds ? `, ${minuteWords(f.minutes)} at the table in all` : ""}${p.since >= 14 ? ` (${b.days} of the 14 days before${b.rounds ? `, ${minuteWords(b.minutes)}` : ""})` : ""}. Only saved rounds are counted.`;
}

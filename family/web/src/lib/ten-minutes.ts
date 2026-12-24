// How much practice there has been today. Purna suggests about ten minutes, on most days, and a round is about one. So a sitting is a few
// rounds, and after each one the page can say how far today has got. It counts today and nothing else: no days in a row, no days missed.
import { dayKey } from "./family";
import type { SessionCard } from "./types";

/** What Purna suggests for a day (minutes). */
export const TEN = 10;

/** Whole minutes of today's rounds, pauses left out, and whether this is the very first round there is. The same round twice (in this tab,
 *  and on the family's page) counts once. */
export function today(rounds: Pick<SessionCard, "id" | "startedAt" | "durationS">[], now = new Date()): { minutes: number; first: boolean } {
  const { each, here } = split(rounds, now), s = here.reduce((a, r) => a + (r.durationS ?? 0), 0);
  return { minutes: s ? Math.max(1, Math.round(s / 60)) : 0, first: each.length < 2 };
}

/** Today's rounds themselves, the oldest first. */
export const roundsToday = <R extends Pick<SessionCard, "id" | "startedAt">>(rounds: R[], now = new Date()): R[] =>
  split(rounds, now).here.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));

/** Each round once, and which of them were today. */
function split<R extends Pick<SessionCard, "id" | "startedAt">>(rounds: R[], now: Date): { each: R[]; here: R[] } {
  const each = [...new Map(rounds.map((r) => [r.id, r])).values()];
  return { each, here: each.filter((r) => dayKey(new Date(r.startedAt)) === dayKey(now)) };
}

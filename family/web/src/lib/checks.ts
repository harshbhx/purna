// Checks (Core/Check.ts) on the pages: kept apart from the rounds of practice, the table that comes next, when another one
// is worth doing, and how far each search reached.
import { checkItems, checkReach, nextForm } from "../../../../Assets/Scripts/Core/Check";
import type { CheckForm } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionCard, SessionJson } from "./types";

type Round = SessionCard | SessionJson;
/** Which of the four tables a check was on; null for a round of practice. */
export const formOf = (r: Round): CheckForm | null => ("settings" in r ? r.settings.check : r.check) ?? null;
export const checksOf = <T extends Round>(rounds: T[]): T[] => rounds.filter((r) => formOf(r));
/** The rounds of practice: everything that says how practice is going reads these, and never a check. */
export const practiceOf = <T extends Round>(rounds: T[]): T[] => rounds.filter((r) => !formOf(r));

/** "11 rounds and 3 checks", or whichever of the two there are. English: it's only on the therapist's pages. */
export function countWords(rounds: Round[]): string {
  const checks = checksOf(rounds).length, practice = rounds.length - checks, some = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  return [practice || !checks ? some(practice, "round") : "", checks ? some(checks, "check") : ""].filter(Boolean).join(" and ");
}

/** The table for the next check, after the newest one played in this tab or saved on the family's page. */
export function tableNext(played: SessionJson[], saved: SessionCard[] = []): CheckForm {
  const last = checksOf<Round>([...played, ...saved]).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  return nextForm(last && formOf(last));
}

/** The check before this one, out of all these rounds: null when there wasn't one, undefined when this isn't a check. */
export function checkBefore(s: SessionJson | null, all: SessionCard[]): SessionCard | null | undefined {
  if (!s?.settings.check) return undefined;
  return checksOf(all).filter((c) => c.startedAt < s.startedAt).sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
}

/** Days Purna leaves between two checks, and rounds of practice before the first one. Both are ours: often enough to see
 *  something, seldom enough not to be learnt. No study says so. */
export const CHECK_EVERY = 14, CHECK_AFTER = 4;
/** When the next check is worth doing: a day, or null while they're still finding their way with practice. Newest first in. */
export function checkDue(newestFirst: SessionCard[]): Date | null {
  const last = checksOf(newestFirst)[0];
  if (last) { const d = new Date(last.startedAt); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + CHECK_EVERY); }
  return newestFirst.length >= CHECK_AFTER ? new Date(newestFirst[0].startedAt) : null;
}

/** Which whole ones a check found, from the far left of the table to the far right, and where each one stood (cm from the
 *  middle). Null for practice, or for a check whose finds weren't kept. */
export function reachOf(r: Round): { x: number; found: boolean }[] | null {
  const form = formOf(r);
  if (!form) return null;
  if ("settings" in r) {
    const found = checkReach(r)!;
    return r.near.items.filter((i) => i.kind === "whole").sort((a, b) => a.x - b.x).map((i, k) => ({ x: i.x, found: found[k] }));
  }
  // A line in a list keeps only the petals (family/src/lib/petals.ts): by direction from the middle, the left side, then the right.
  const [left, right] = (r.petals ?? "").split("/"), whole = checkItems(form, r.side === "R" ? "R" : "L").filter((i) => i.kind === "whole");
  const sides = [[left, whole.filter((i) => i.x < 0)], [right, whole.filter((i) => i.x >= 0)]] as const;
  if (sides.some(([bits, items]) => bits?.length !== items.length)) return null;
  return sides.flatMap(([bits, items]) => items.map((i) => ({ i, a: Math.atan2(Math.abs(i.x), -i.u) })).sort((p, q) => p.a - q.a).map(({ i }, k) => ({ x: i.x, found: bits[k] === "1" }))).sort((a, b) => a.x - b.x);
}

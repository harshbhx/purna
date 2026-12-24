// Starting with someone new, from the therapist's page, before any family has one: their name, the side they miss and their
// yes; then the first round together; then their page is made with that round on it, and this therapist's link along with it.
// The key to that page is the family's. It waits on the therapist's list only until it has been handed over (lib/clinic.ts).
import { forgetActive } from "./active";
import { api } from "./api";
import { forgetFollowed } from "./follow";
import { NEW_KEY as KEY } from "./here";
import { isMade } from "./making";
import { keepSettings, readSettings, USUAL } from "./play-settings";
import { forgetAllPlayed, forgetPlayed, readPlayed } from "./session";
import type { SessionJson } from "./types";
import { addRound, newPage } from "./unsent";

/** Someone whose first round is about to be played, or has just been. This tab alone knows, and nothing is sent before the
 *  round is over and the button is pressed. */
export interface Newcomer { name: string; side: "L" | "R"; /** They, or their family, said yes to keeping it. */ agreed: boolean; since: number; /** The key to their page, once there is one: what's left to do can then be done again. */ key?: string }
/** How long the therapist's link works, in days: the longest there is. The family can stop it at any time. */
export const LINK_FOR = 90;

export function newcomer(): Newcomer | null {
  try { const n = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Newcomer | null; return typeof n?.name === "string" && typeof n.since === "number" ? n : null; } catch { return null; }
}
const keep = (n: Newcomer): Newcomer => { try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private mode: it lasts while the page is open */ } return n; };
export function noNewcomer(): void { try { sessionStorage.removeItem(KEY); } catch { /* it was never there */ } }

/** Makes this device ready for them. The person before leaves nothing behind: not their rounds, which would choose this one's
 *  level, not the minutes they've sat here, and not their side, their bell or the rule they had already learnt. How the device
 *  itself is set stays. */
export function getReady(who: Pick<Newcomer, "name" | "side" | "agreed">, now = Date.now()): Newcomer {
  const { view, theme, aloud } = readSettings();
  forgetAllPlayed();
  forgetActive();
  forgetFollowed();
  keepSettings({ ...USUAL, view, theme, aloud, side: who.side });
  return keep({ name: who.name.trim(), side: who.side, agreed: who.agreed, since: now });
}

/** The rounds in this tab that can go on their page, newest first: those since they sat down, when somebody said who it is. One
 *  in which nothing was found is among them: to a therapist that says something. */
export const theirRounds = (n: Newcomer | null = newcomer()): SessionJson[] => readPlayed().filter((s) => !n || Date.parse(s.startedAt) >= n.since);

/** Makes their page with these rounds on it, and a link to it for this therapist. When the line drops half-way, pressing again
 *  goes on from there instead of making a second page. */
export async function makeTheirPage(who: Newcomer, newestFirst: SessionJson[]): Promise<{ key: string; token: string; expiresAt: string }> {
  const oldestFirst = newestFirst.slice().reverse(), n = { ...who, ...(newcomer()?.since === who.since ? { key: newcomer()!.key } : {}) };
  if (!n.key) { n.key = (await newPage(oldestFirst[0], n.name)).key; keep(n); }
  for (const s of oldestFirst.slice(1)) await addRound(s, n.key);
  const { token, expiresAt } = await api<{ token: string; expiresAt: string }>("/me/shares", { method: "POST", body: { days: LINK_FOR }, auth: n.key });
  forgetPlayed(newestFirst.map((s) => s.sessionId));
  isMade(oldestFirst[0].sessionId);
  noNewcomer();
  return { key: n.key, token, expiresAt };
}

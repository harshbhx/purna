// A sitting is a few rounds: about ten minutes in all. From "Another round" on they follow each other. There's one thing to press
// between two tables, how that felt, and "Fine" sets the next one. Nobody has to look for a button further down the page, or to say
// again and again whose round it was.
//
// Pressing Save is still what sends a round. Whoever presses it says whose rounds these are, and the card says that the next ones go
// there too. It holds for this sitting alone: a phone goes from hand to hand, so the first round after it is asked about again.
import { getKey } from "./api";
import { readActive } from "./active";
import { HERE, ownName } from "./own";
import { markSaved, readPlayed, toCard } from "./session";
import { TEN, today } from "./ten-minutes";
import type { SessionCard, SessionJson } from "./types";
import { addRound, keepUnsent, letGo, sendUnsent, whereIs } from "./unsent";

/** Where a sitting's rounds go. `key`: what opens that page; none while it still has to be made, once there's internet. */
export interface Goes { key: string | null; name: string }

/** What opens the page this device has: its key, or the word for a page of its own. None when there isn't one. */
export function pageHere(): string | null {
  const k = getKey();
  return k && k !== HERE ? k : ownName() === null ? null : HERE;
}

/** Whether today still has room for another round: less practice so far than is suggested, in this tab or on their page. */
export const stillToGo = (saved: SessionCard[] | undefined, minutes = TEN): boolean =>
  Math.max(today([...readPlayed().map(toCard), ...(saved ?? [])]).minutes, Math.floor(readActive() / 60)) < minutes;

/** Keeps a round where the ones before it went. It's written down on this device first and goes out from there, so a page that's closed
 *  a moment later loses nothing. `held`: it only waits here for now, because how it felt may still be taken back. False when it has to
 *  be asked about after all: another page was opened on this device since, or there's no room left. */
export function goAlong(s: SessionJson, to: Goes | null, held = false): boolean {
  if (!to || pageHere() !== to.key) return false;
  const back = () => markSaved([s.sessionId], false);
  if (to.key === HERE) {
    if (held) return false;                                       // nothing goes anywhere, so it can be kept once that's settled
    addRound(s, HERE).catch(back);
  } else {
    if (!keepUnsent([s], to.name, to.key, held)) return false;
    if (!held) void sendUnsent().then(() => { if (whereIs(s.sessionId) === "refused") back(); });
  }
  markSaved([s.sessionId]);
  return true;
}
/** How it felt was a slip of the finger: the round waits for the right answer first. */
export function slipBack(s: SessionJson): void {
  letGo([s]);
  markSaved([s.sessionId], false);
}

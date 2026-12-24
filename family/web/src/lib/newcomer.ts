// Who sits at this device just now, when a therapist has started with somebody new (lib/new-person.ts). It may have a family's page on it
// all the same, and nothing about the newcomer belongs there.

/** Someone whose first round is about to be played, or has just been. This tab alone knows, and nothing is sent before the
 *  round is over and the button is pressed. */
export interface Newcomer { name: string; side: "L" | "R"; /** They, or their family, said yes to keeping it. */ agreed: boolean; since: number; /** The key to their page, once there is one: what's left to do can then be done again. */ key?: string }
const KEY = "purna.clinic.new";

export function newcomer(): Newcomer | null {
  try { const n = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Newcomer | null; return typeof n?.name === "string" && typeof n.since === "number" ? n : null; } catch { return null; }
}
export const keepNewcomer = (n: Newcomer): Newcomer => { try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* private mode: it lasts while the page is open */ } return n; };
export function noNewcomer(): void { try { sessionStorage.removeItem(KEY); } catch { /* it was never there */ } }

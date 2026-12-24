// The rounds of a sitting in a headset, until the next one begins. Nobody can press Save in there, and a headset's browser drops a
// page when its memory runs short and loads it again. Then what was played is still in this tab, and /xr offers it once more.
import { unsaved } from "./session";
import type { SessionCard, SessionJson } from "./types";
import { whereIs } from "./unsent";

/** Their names, newest first; whether the page has shown them already; and that a round is on just now. */
const KEY = "purna.sitting", SEEN = "purna.sitting.seen", ON = "purna.sitting.on";
const ids = (): string[] => { try { const all = JSON.parse(sessionStorage.getItem(KEY) || "[]") as unknown; return Array.isArray(all) ? all.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
/** The page was loaded again, by somebody or by the browser itself, and nobody came here from another one. */
const again = (): boolean => (document as { wasDiscarded?: boolean }).wasDiscarded === true || (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";

/** A round of it was played to its end. */
export function playedInThere(id: string): void { try { sessionStorage.setItem(KEY, JSON.stringify([id, ...ids()].slice(0, 9))); sessionStorage.removeItem(SEEN); } catch { /* storage is blocked: nothing outlives the page there */ } }
/** The page has shown what it came to, with Save beside it. */
export function sawSitting(): void { try { sessionStorage.setItem(SEEN, "1"); } catch { /* blocked */ } }
/** Another sitting begins. */
export function newSitting(): void { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(SEEN); } catch { /* blocked */ } }
/** A round begins in there, and it's over, kept or not. A browser that drops the page in between says nothing to anybody. */
export function roundOn(): void { try { sessionStorage.setItem(ON, "1"); } catch { /* blocked */ } }
export function roundOff(): void { try { sessionStorage.removeItem(ON); } catch { /* blocked */ } }
/** The page went away in the middle of a round the last time it was open in this tab, and that round with it. */
export function wentWithTheRound(): boolean { try { return !!sessionStorage.getItem(ON); } catch { return false; } }
/** What's left of the last one, newest first: neither on the family's page (`saved`) nor on its way there. Rounds that were shown
 *  before come back only when the page was loaded again, so the next person who opens it doesn't start with somebody else's. */
export function leftOver(saved: SessionCard[] = []): SessionJson[] {
  const all = ids(), there = new Set(saved.map((c) => c.id));
  let seen = false;
  try { seen = !!sessionStorage.getItem(SEEN); } catch { /* blocked */ }
  return all.length && (!seen || again()) ? unsaved(true).filter((s) => all.includes(s.sessionId) && !there.has(s.sessionId) && whereIs(s.sessionId) !== "here") : [];
}

// The rounds of a sitting in a headset, until the next one begins. Nobody can press Save in there, and a headset's browser drops a
// page when its memory runs short and loads it again. Then what was played is still in this tab, and /xr offers it once more.
import { readPlayed } from "./session";
import type { SessionCard, SessionJson } from "./types";
import { whereIs } from "./unsent";

/** Their names, newest first; and whether the page has shown them already. */
const KEY = "purna.sitting", SEEN = "purna.sitting.seen";
const ids = (): string[] => { try { const all = JSON.parse(sessionStorage.getItem(KEY) || "[]") as unknown; return Array.isArray(all) ? all.filter((x): x is string => typeof x === "string") : []; } catch { return []; } };
/** The page was loaded again, by somebody or by the browser itself, and nobody came here from another one. */
const again = (): boolean => (document as { wasDiscarded?: boolean }).wasDiscarded === true || (performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";

/** A round of it was played to its end. */
export function playedInThere(id: string): void { try { sessionStorage.setItem(KEY, JSON.stringify([id, ...ids()].slice(0, 9))); sessionStorage.removeItem(SEEN); } catch { /* storage is blocked: nothing outlives the page there */ } }
/** The page has shown what it came to, with Save beside it. */
export function sawSitting(): void { try { sessionStorage.setItem(SEEN, "1"); } catch { /* blocked */ } }
/** Another sitting begins. */
export function newSitting(): void { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(SEEN); } catch { /* blocked */ } }
/** What's left of the last one, newest first: neither on the family's page (`saved`) nor on its way there. Rounds that were shown
 *  before come back only when the page was loaded again, so the next person who opens it doesn't start with somebody else's. */
export function leftOver(saved: SessionCard[] = []): SessionJson[] {
  const all = ids(), there = new Set(saved.map((c) => c.id));
  let seen = false;
  try { seen = !!sessionStorage.getItem(SEEN); } catch { /* blocked */ }
  return all.length && (!seen || again()) ? readPlayed().filter((s) => all.includes(s.sessionId) && !there.has(s.sessionId) && whereIs(s.sessionId) !== "here") : [];
}

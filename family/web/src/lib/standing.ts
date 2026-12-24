// What a therapist chose, worked out from the rounds themselves, for a page that's only on this device (lib/on-device.ts) and for the
// example clinic. The server gives the same answer by the same rule (`chosen` in src/api.ts, standingNow in Core/Next.ts).
import type { Plan, SessionJson, Standing } from "./types";
import { briefOf, standingNow, UNWELL_MS } from "../../../../Assets/Scripts/Core/Next";
import type { Comfort } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** The round, or the warm-up before it, felt like one of these. */
export const feltLike = (s: SessionJson, ...how: Comfort[]): boolean => how.some((c) => s.comfort === c || s.drift?.felt === c);
/** What made them dizzy, the last time something did: "round", or the "warm-up" before one; and which round that was. Newest first in. */
export const dizzyBy = (newestFirst: SessionJson[]): { was: "round" | "warm-up"; s: SessionJson } | null => { const s = newestFirst.find((x) => feltLike(x, "dizzy")); return s ? { s, was: s.comfort === "dizzy" ? "round" : "warm-up" } : null; };

/** `once`: what they chose for the next round, while it waits. `every`: what they chose for every round. `rounds`: newest first. */
export function nextOf(once: Plan | null, every: Plan | null, rounds: SessionJson[], now = Date.now()): { plan: Plan | null; standing: Standing | null } {
  if (!every) return { plan: once, standing: null };
  const set: Plan = { ...every, stands: true }, since = (t: number, ...how: Comfort[]) => rounds.some((s) => Date.parse(s.startedAt) >= t && feltLike(s, ...how));
  const dizzy = since(Date.parse(set.setAt), "dizzy"), unwell = since(now - UNWELL_MS, "tired", "dizzy");
  return { plan: once ?? standingNow(set, { dizzy, unwell }, rounds.map(briefOf)), standing: { ...set, ...(dizzy && { aside: true }), ...(unwell && { unwell: true }) } };
}

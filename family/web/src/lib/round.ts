// What a round on a screen (/play) and one in a headset's browser (/xr) share: a table set from the settings, or from
// the round a therapist chose, and the record that's kept of it.
import { PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import type { Settings } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { dayKey } from "./family";
import { nextRound, type PlaySettings } from "./play-settings";
import { readPlayed } from "./session";
import type { Plan, SessionCard, SessionJson } from "./types";

/** Practice in this browser tab today (seconds), to know when a rest is due. A phone keeps a tab for weeks, so the day is kept with it:
 *  yesterday's ten minutes are no reason to rest this morning. */
const ACTIVE_KEY = "purna.activeS", ACTIVE_DAY = "purna.activeOn";
export const readActive = (): number => { try { return (sessionStorage.getItem(ACTIVE_DAY) ?? dayKey(new Date())) === dayKey(new Date()) ? Number(sessionStorage.getItem(ACTIVE_KEY)) || 0 : 0; } catch { return 0; } };
export const addActive = (s: number): void => { try { const sum = Math.round(readActive() + s); sessionStorage.setItem(ACTIVE_KEY, String(sum)); sessionStorage.setItem(ACTIVE_DAY, dayKey(new Date())); } catch { /* private mode */ } };

/** A layout can be repeated with ?seed=1234, so a therapist can give the same table again. */
export function seedFromUrl(): { seed?: number } {
  const v = new URLSearchParams(location.search).get("seed");
  return v !== null && /^\d{1,9}$/.test(v) ? { seed: Number(v) } : {};
}

/** An engine for the next round. `use` already has the therapist's choices in it (withPlan); `saved` is the family page's
 *  rounds; `more` can make it a check (`{ check: "B" }`). */
export function setTable(use: PlaySettings, plan: Plan | null, saved?: SessionCard[], more: Partial<Settings> = {}): PurnaEngine {
  return new PurnaEngine({
    seed: Math.floor(Math.random() * 1e6), ...(plan ? { preset: plan.preset, hintDelayS: plan.hintDelayS } : nextRound(use.level, readPlayed(), saved)),
    drift: false, far: false, side: use.side, theme: use.theme, bisect: use.bisect, large: use.large, input: use.dwell ? "dwell" : "pinch", priorActiveS: readActive(),
    cueMode: use.cueMode, adaptiveDelay: use.adaptive, alertTone: use.alertTone, bellVolume: use.bellVolume, hand: use.hand, feedback: use.simple ? "simple" : "replay", ...more,
  });
}

/** Challenge starts with drifting lamps, which are made for glasses: in a browser its round goes straight to the table. */
export const pastDrift = (e: PurnaEngine, t: number, phase: string): string => (phase === "drift" ? e.finish(t).phase : phase);

/** The round as it's kept: marked with where it was played (lib/session playedOn), without a warm-up that was never shown.
 *  "web-head": on a screen, with the view turned by the head, through the camera. */
export function recordOf(e: PurnaEngine, startedAt: string, id: string, on: "web" | "web-head" | "webxr"): SessionJson {
  const r = e.report(startedAt, id) as SessionJson, s = { ...r, lensVersion: `${r.lensVersion}-${on}` };
  return s.settings.drift ? { ...s, drift: null, settings: { ...s.settings, drift: false } } : s;
}

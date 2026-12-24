// How long somebody has practised in this browser tab today, to know when a rest is due. In a file of its own, because the therapist's
// page needs it too, when somebody else sits down, and shouldn't fetch the whole engine for it.
import { dayKey } from "./family";

/** Seconds. A phone keeps a tab for weeks, so the day is kept with it: yesterday's ten minutes are no reason to rest this morning. */
const ACTIVE_KEY = "purna.activeS", ACTIVE_DAY = "purna.activeOn";
export const readActive = (): number => { try { return (sessionStorage.getItem(ACTIVE_DAY) ?? dayKey(new Date())) === dayKey(new Date()) ? Number(sessionStorage.getItem(ACTIVE_KEY)) || 0 : 0; } catch { return 0; } };
export const addActive = (s: number): void => { try { const sum = Math.round(readActive() + s); sessionStorage.setItem(ACTIVE_KEY, String(sum)); sessionStorage.setItem(ACTIVE_DAY, dayKey(new Date())); } catch { /* private mode */ } };
/** Somebody else sits down: they aren't tired yet. */
export const forgetActive = (): void => { try { sessionStorage.removeItem(ACTIVE_KEY); } catch { /* private mode */ } };

// What this device remembers for the family's page, beside the key itself: taps that couldn't be sent yet, the links made
// here (so their code can be shown again), the first steps done. One entry, tied to the key it belongs to: signing out or
// deleting everything takes it away, and another family's page on this device never sees it.
import { useCallback, useState } from "react";
import { getKey } from "./api";
import type { NoticedKind } from "./types";

const KEY = "purna.here";
export type Step = "share" | "invite" | "print" | "remind";
export interface Here {
  /** What was tapped, day by day, and hasn't reached the server: each thing switched on or off. */
  unsent?: Record<string, Partial<Record<NoticedKind, boolean>>>;
  /** Therapist links made on this device, by id. The server keeps only their fingerprint. */
  links?: Record<string, string>;
  steps?: Step[];
  /** The first steps were put away. */
  hidden?: boolean;
  /** Questions ticked for the next visit. */
  ask?: number[];
  /** When the therapist's notes were last looked at. */
  notesSeen?: string;
  /** When the last round began that felt dizzy and that nobody has saved (lib/session.ts). */
  dizzy?: string;
}
const owner = () => (getKey() ?? "").slice(0, 8);
/** Where a therapist's first round with somebody new is noted (lib/new-person.ts). Until it's over, whoever plays in this tab isn't the
 *  person whose page this device has. */
export const NEW_KEY = "purna.clinic.new";
export const someoneNew = (): boolean => { try { return sessionStorage.getItem(NEW_KEY) !== null; } catch { return false; } };

export function readHere(): Here {
  try {
    const h = JSON.parse(localStorage.getItem(KEY) || "{}") as Here & { of?: string };
    return h.of && h.of === owner() ? h : {};
  } catch { return {}; }
}
export function keepHere(change: Here): void {
  try { localStorage.setItem(KEY, JSON.stringify({ ...readHere(), ...change, of: owner() })); } catch { /* private mode: it lasts while the page is open */ }
}
export function forgetHere(): void {
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
}

/** The same, for the page. The example family's page keeps it for the visit only. */
export function useHere(demo: boolean): [Here, (change: Here) => void] {
  const [here, setHere] = useState<Here>(() => (demo ? {} : readHere()));
  const keep = useCallback((change: Here) => { setHere((h) => ({ ...h, ...change })); if (!demo) keepHere(change); }, [demo]);
  return [here, keep];
}

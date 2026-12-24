// The session contract is defined once, in Core. The web app only imports its types.
export type { SessionJson } from "../../../../Assets/Scripts/Core/Report";
import type { SessionJson } from "../../../../Assets/Scripts/Core/Report";
import type { CheckForm } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { PlayedOn } from "../../../src/lib/round";

export type FieldResult = SessionJson["near"];
export type ItemJson = FieldResult["items"][number];

export interface SessionCard {
  id: string;
  startedAt: string;
  preset: string;
  summary: string;
  leftHits: number;
  leftTotal: number;
  rightHits: number;
  rightTotal: number;
  leftPct: number | null;
  rightPct: number | null;
  coc: number | null;
  hints: number;
  /** The wait before a hint, in seconds. */
  hintDelayS?: number;
  maxLeftDeg: number;
  endedBy: string;
  /** How long it was, in seconds. A list kept from before Dec 2026 doesn't say. */
  durationS?: number;
  /** The neglected side the session was set for (older sessions: left). */
  side?: "L" | "R";
  maxRightDeg?: number;
  /** How it felt (the check after the session), if answered. */
  comfort?: "fine" | "tired" | "dizzy" | null;
  /** Which whole ones were found, for its flower (family/src/lib/petals.ts); none on rounds saved before Dec 2026. */
  petals?: string | null;
  /** A check, and which of its four tables it was (Core/Check.ts); none for a round of practice. */
  check?: CheckForm | null;
  /** How many of those on the side they miss were found without a hint; none for a check, or for older rounds. */
  alone?: number | null;
  /** Where it was played, whether things were drawn large, and whether the wait for a hint followed their pace. */
  on?: PlayedOn; large?: boolean; adaptive?: boolean;
  /** How a hint reached them; rounds that don't say had bell and light. */
  cueMode?: "both" | "sound" | "light";
}
export interface Note { id: string; text: string; createdAt: string; /** It came with a file somebody opened (lib/on-device.ts), so nobody can say who wrote it. */ file?: boolean }
export interface Share { id: string; expiresAt: string; createdAt: string }
// What some answers carry besides (these add to the interfaces of the same name).
export interface Me { /** How many rounds there are in all (LISTED in src/lib/round.ts). */ total?: number }
export interface DoctorData { /** As in Me. */ total?: number; /** The rounds before the ones in `sessions`, newest first: a line for each, and not the search. */ before?: SessionCard[] }
export interface Note { /** On the therapist's page: this link wrote it, so it can take it back. */ mine?: boolean }

/** A round the therapist chose: the next one, which uses it up, or every one (`stands`). */
export interface Plan {
  preset: "easy" | "standard" | "hard" | "dense" | "challenge"; hintDelayS: number; setAt: string; side?: "L" | "R";
  /** How hints reach the person (absent in plans set before Dec 2026: bell and beam). */
  cueMode?: "both" | "sound" | "light";
  /** Whether the wait follows the person's pace (absent: yes). */
  adaptiveDelay?: boolean;
  bellVolume?: "soft" | "normal" | "loud";
  /** What the person sees at the end (absent: the replay). */
  feedback?: "replay" | "simple";
  /** A check instead of a round of practice. The rest is then the check's own, except the side. */
  check?: boolean;
  /** Start with things to follow, toward `side` (lib/follow). Missing: as the device is set. */
  follow?: boolean;
  /** For every round until they change it. Missing: for the next one. */
  stands?: boolean;
  /** Easier than what they chose, because of how the last day felt (standingNow in Core/Next). */
  eased?: boolean;
}
/** The choice that stands, as it was set. What comes next is in `plan`: this may be waiting behind another one, or not be followed just now. */
export interface Standing extends Plan {
  /** A round has made them dizzy since, so it's put aside until the therapist sets it again. */
  aside?: boolean;
  /** Something in the last day felt tired or dizzy, so it isn't followed where Purna itself would give an easier one. */
  unwell?: boolean;
}
export interface Me { standing?: Standing | null }
export interface DoctorData { standing?: Standing | null }
/** How much a therapist suggests: about so many minutes, on so many days a week. Without one it's Purna's own (lib/ten-minutes). */
export interface Amount { minutes: number; days: number; setAt: string }
export interface Me { amount?: Amount | null }
export interface DoctorData { amount?: Amount | null }
/** What a family can say they noticed on a day, in the order it's shown; the server keeps the same list (family/src/lib/validate.ts).
 *  "none" means they looked and there was nothing, and stands alone. It's their own note, not a validated scale: never add it up. */
export const NOTICED = ["plate", "bumped", "person", "dressing", "reading", "pills", "none"] as const;
export type NoticedKind = (typeof NOTICED)[number];
/** One of the family's own calendar days (YYYY-MM-DD) and what they noticed then. */
export interface NoticedDay { day: string; kinds: NoticedKind[] }
export interface Me { patient: { name: string; createdAt?: string }; sessions: SessionCard[]; notes: Note[]; shares: Share[]; /** Links that ran out in the last 30 days, and can be made to work again. */ ended?: Share[]; plan?: Plan | null; /** The last 90 days, newest first. */ noticed?: NoticedDay[]; /** When a page that's only on this device was opened from a file. */ copiedAt?: string }
export interface DoctorData { patient: { name: string }; expiresAt: string; sessions: SessionJson[]; notes: Note[]; plan?: Plan | null; /** The last 90 days, newest first. */ noticed?: NoticedDay[]; /** As in Me. */ copiedAt?: string }

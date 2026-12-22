// The session contract is defined once, in Core. The web app only imports its types.
export type { SessionJson } from "../../../../Assets/Scripts/Core/Report";
import type { SessionJson } from "../../../../Assets/Scripts/Core/Report";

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
  /** The neglected side the session was set for (older sessions: left). */
  side?: "L" | "R";
  maxRightDeg?: number;
  /** How it felt (the check after the session), if answered. */
  comfort?: "fine" | "tired" | "dizzy" | null;
}
export interface Note { id: string; text: string; createdAt: string }
export interface Share { id: string; expiresAt: string; createdAt: string }
/** The next session the therapist set from the doctor link. The next session from the glasses uses it up. */
export interface Plan {
  preset: "easy" | "standard" | "hard" | "dense" | "challenge"; hintDelayS: number; setAt: string; side?: "L" | "R";
  /** How hints reach the person (absent in plans set before Dec 2026: bell and beam). */
  cueMode?: "both" | "sound" | "light";
  /** Whether the wait follows the person's pace (absent: yes). */
  adaptiveDelay?: boolean;
  bellVolume?: "soft" | "normal" | "loud";
  /** What the person sees at the end (absent: the replay). */
  feedback?: "replay" | "simple";
}
export interface Me { patient: { name: string; createdAt?: string }; sessions: SessionCard[]; notes: Note[]; shares: Share[]; plan?: Plan | null }
export interface DoctorData {
  patient: { name: string }; expiresAt: string; sessions: SessionJson[]; notes: Note[]; plan?: Plan | null;
  /** What the family ticked on each day: food, bump, person, sleeve, words, pills, or none (they looked, and noticed nothing). */
  noticed?: { day: string; kinds: string[] }[];
}

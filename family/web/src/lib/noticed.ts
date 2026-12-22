// What a family noticed at home, day by day, and how often lately. Their own observations: there is no score here, and
// nothing to compare with anyone else.
import { NOTICED, type NoticedDay, type NoticedKind } from "./types";

type Seen = Exclude<NoticedKind, "none">;
/** The words the family tapped on their page, so a therapist reads exactly what they said (lib/i18n.ts, noticed.kinds). */
export const SEEN: Record<Seen, string> = {
  plate: "Left food on one side", bumped: "Bumped or knocked something", person: "Missed someone or something on that side", dressing: "Missed a sleeve or half the face", reading: "Missed words when reading", pills: "Missed pills",
};
/** Each thing they can notice, in the order the family sees them. */
export const SEEN_KINDS = NOTICED.filter((k): k is Seen => k !== "none");

/** The calendar day `ago` days before `now`, here, as YYYY-MM-DD. */
export function dayKey(now: Date, ago: number): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Days each thing was noticed in the last two weeks and the two before, and how many days had a note at all. */
export function twoWeeks(noticed: NoticedDay[], now = new Date()) {
  const by = new Map(noticed.map((n) => [n.day, new Set(n.kinds)])), days = (from: number) => Array.from({ length: 14 }, (_, i) => by.get(dayKey(now, from + i))).filter((d) => d !== undefined), [late, early] = [days(0), days(14)];
  return { notes: [late.length, early.length] as const, of: (kind: NoticedKind) => [late.filter((d) => d.has(kind)).length, early.filter((d) => d.has(kind)).length] as const };
}

// The therapist's own list of people. It lives in this browser and nowhere else: the link a family sent, the name they
// gave, and the name the therapist gave. Never a round, never a result: those are fetched each time someone is opened.
import { lowerLately, stoppedAtOnce, taskOf } from "./change";
import { formOf, practiceOf } from "./checks";
import { sessionSide, toCard } from "./session";
import type { DoctorData, Note, NoticedDay, Plan, SessionJson } from "./types";

export interface Person {
  /** Only for this list, so it can stand in the address. The link's key never does. */
  id: string;
  token: string;
  /** The name the family chose. */
  name: string;
  /** What this therapist calls them, if they changed it. */
  label?: string;
  expiresAt?: string;
  /** The link has stopped: it ran out, or the family ended it. */
  stopped?: boolean;
  /** One-way marks of a round's id: the first one tells the same person apart from a new link, the latest tells a new round
   *  from one already seen. Neither says anything about how a round went. */
  first?: string;
  seen?: string;
  openedAt: string;
}

export const CLINIC_KEY = "purna.clinic";
const KEY = CLINIC_KEY, DAY = 86_400_000;
export const callThem = (p: Pick<Person, "name" | "label">) => p.label || p.name;

/** A short one-way mark (cyrb53). */
export function mark(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export function readPeople(): Person[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]") as Person[];
    return Array.isArray(v) ? v.filter((p) => p && typeof p.id === "string" && typeof p.token === "string" && typeof p.name === "string") : [];
  } catch { return []; }
}
/** False when this browser won't keep anything (private mode, or storage is off). */
export function savePeople(people: Person[]): boolean {
  try { if (people.length) localStorage.setItem(KEY, JSON.stringify(people)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}

/** The family can let a link that ran out work again until its record goes, 30 days later (src/cleanup.ts). Until then it's worth asking. */
export const mayReturn = (p: Pick<Person, "expiresAt">, now = Date.now()) => !p.expiresAt || now - Date.parse(p.expiresAt) < 31 * DAY;

/** Whether this browser keeps anything at all. */
export function canKeep(): boolean {
  try { localStorage.setItem("purna.probe", "1"); localStorage.removeItem("purna.probe"); return true; } catch { return false; }
}

/** The key in a link, however it was pasted: the whole address, a line of a message with the address in it, or the key alone. */
export function keyIn(text: string): string | null {
  return /#t=([A-Za-z0-9_-]{20,100})/.exec(text)?.[1] ?? /^\s*([A-Za-z0-9_-]{40,100})\s*$/.exec(text)?.[1] ?? null;
}

/**
 * Puts a link that just opened on the list. A family can make a new link at any time, so a new key for someone already there
 * takes the old one's place: the same person is known by their first round, and keeps the name the therapist gave them.
 */
export function remember(people: Person[], token: string, d: Pick<DoctorData, "patient" | "expiresAt" | "sessions">, now = Date.now()): { people: Person[]; id: string } {
  const marks = new Set(d.sessions.map((s) => mark(s.sessionId))), oldest = d.sessions[d.sessions.length - 1];
  const known = people.find((p) => p.token === token) ?? people.find((p) => p.first !== undefined && marks.has(p.first));
  const id = known?.id ?? newId(people);
  const next: Person = {
    ...known, id, token, name: d.patient.name, expiresAt: d.expiresAt, stopped: undefined, openedAt: new Date(now).toISOString(),
    first: known?.first && marks.has(known.first) ? known.first : oldest ? mark(oldest.sessionId) : undefined,
  };
  return { id, people: known ? people.map((p) => (p === known ? next : p)) : [...people, next] };
}
function newId(people: Person[]): string {
  for (;;) { const id = Math.random().toString(36).slice(2, 8); if (id.length === 6 && !people.some((p) => p.id === id)) return id; }
}

const midnight = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** Whole days on the calendar from one moment to another: yesterday evening is one day ago, however few hours. */
export const daysBetween = (from: string | number, to: string | number) => Math.round((midnight(+new Date(to)) - midnight(+new Date(from))) / DAY);

/** One thing worth knowing about someone before opening their page. `look`: it's a reason to open it. */
export interface Signal { kind: "stopped" | "dizzy" | "less" | "quiet" | "ending" | "new" | "tired" | "start" | "all" | "last"; text: string; look: boolean }
/** Days without a round before the list says so, and days before a link stops. */
export const QUIET_DAYS = 5, ENDING_DAYS = 2;

const share = (s: SessionJson, side: "L" | "R") => { const n = s.near, [h, t] = side === "R" ? [n.rightHits, n.rightTotal] : [n.leftHits, n.leftTotal]; return t ? h / t : null; };

/** Have they suddenly begun to miss more on that side? The last three days of practice against the twelve before, played the same
 *  way (lib/change.ts). It's for a step back over a few days; a slow one is for the first sentence of their page. */
export function missingMore(all: SessionJson[]): boolean {
  const rounds = practiceOf(all);
  if (!rounds.length) return false;
  const side = sessionSide(rounds[0]), of = rounds.map((s) => ({ s, card: toCard(s) })).filter(({ s, card }) => sessionSide(s) === side && share(s, side) !== null && !stoppedAtOnce(card));
  return lowerLately(of.map(({ s, card }) => ({ at: s.startedAt, kind: taskOf(card), value: share(s, side)! })));
}
/** The same question about their other side, the one they usually notice. Missing things there as well is new, and it can be a new
 *  stroke. Each round is asked as if it had been set for that side. */
export const missingOther = (all: SessionJson[]): boolean => missingMore(all.map((s) => ({ ...s, settings: { ...s.settings, side: sessionSide(s) === "R" ? "L" : "R" } })));
/** What the list and their page both say then, `on` being that side. */
export const otherToo = (on: "left" | "right") => `Suddenly missing more on the ${on} too`;

/** The one signal shown beside a name: the first of these that is true. */
export function signalOf(sessions: SessionJson[], p: { expiresAt?: string; stopped?: boolean; seen?: string }, now = Date.now()): Signal {
  const s = sessions[0];
  if (p.stopped) return { kind: "stopped", text: "Link has stopped", look: true };
  if (!s) return { kind: "start", text: "No rounds yet", look: false };
  const side = sessionSide(s) === "R" ? "right" : "left", n = s.near, quiet = daysBetween(s.startedAt, now), ends = p.expiresAt ? daysBetween(now, p.expiresAt) : 99;
  if (missingOther(sessions)) return { kind: "less", text: otherToo(side === "right" ? "left" : "right"), look: true };
  if (s.comfort === "dizzy") return { kind: "dizzy", text: "Felt dizzy last time", look: true };
  if (missingMore(sessions)) return { kind: "less", text: `Missing more on the ${side} than usual`, look: true };
  if (quiet >= QUIET_DAYS) return { kind: "quiet", text: `No round for ${quiet} days`, look: true };
  if (ends <= ENDING_DAYS) return { kind: "ending", text: ends <= 0 ? "Link stops today" : ends === 1 ? "Link stops tomorrow" : `Link stops in ${ends} days`, look: true };
  // Only while the round they last saw is still there. Without it, the newest may be an older one: the family can delete a round.
  if (p.seen && p.seen !== mark(s.sessionId) && sessions.some((x) => mark(x.sessionId) === p.seen)) return { kind: "new", text: "New round since you last looked", look: true };
  if (s.comfort === "tired" && sessions[1]?.comfort === "tired") return { kind: "tired", text: "Felt tired the last two times", look: true };
  if (n.leftHits === n.leftTotal && n.rightHits === n.rightTotal) return { kind: "all", text: "Found everything last time", look: false };
  const [h, t] = side === "right" ? [n.rightHits, n.rightTotal] : [n.leftHits, n.leftTotal];
  return { kind: "last", text: formOf(s) ? `Found ${h} of ${t} on the ${side} in a check` : `Found ${h} of ${t} on the ${side} last time`, look: false };
}

/** The example clinic, as scripts/example-clinic.ts writes it. */
export interface ExampleClinic { asOf: string; people: ({ id: string; name: string; plan: Plan | null; notes: Note[]; noticed: NoticedDay[] } & Pick<DoctorData, "expiresAt" | "sessions">)[] }

/** Moves the example so that the day it was written for is today, at the same times of day wherever it's opened. */
export function exampleToday(c: ExampleClinic, now = new Date()): ExampleClinic {
  const move = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.parse(c.asOf + "T00:00:00Z")) / DAY) * DAY;
  const when = (iso: string) => { const u = new Date(Date.parse(iso) + move); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes()).toISOString(); };
  const day = (d: string) => new Date(Date.parse(d + "T00:00:00Z") + move).toISOString().slice(0, 10);
  return {
    asOf: day(c.asOf),
    people: c.people.map((p) => ({
      ...p, expiresAt: when(p.expiresAt), plan: p.plan && { ...p.plan, setAt: when(p.plan.setAt) },
      sessions: p.sessions.map((s) => ({ ...s, startedAt: when(s.startedAt) })),
      notes: p.notes.map((n) => ({ ...n, createdAt: when(n.createdAt) })), noticed: p.noticed.map((n) => ({ ...n, day: day(n.day) })),
    })),
  };
}

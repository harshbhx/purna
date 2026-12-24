// The therapist's own list of people. It lives in this browser and nowhere else: the link a family sent, the name they
// gave, and the name the therapist gave. Never a round, never a result: those are fetched each time someone is opened.
import { lowerLately, stoppedAtOnce, wayOf } from "./change";
import { formOf, practiceOf } from "./checks";
import { inDays } from "./days";
import { fmtDate } from "./format";
import { sessionSide, toCard } from "./session";
import type { DoctorData, Note, NoticedDay, Plan, SessionCard, SessionJson } from "./types";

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
  /** The key to the family's page, when it was made here (lib/new-person.ts) and they haven't got it yet. It's theirs, and the only
   *  one there is, so it stays until the therapist says they have it. */
  theirs?: string;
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
  const id = known?.id ?? newId(people), { theirs, ...was } = known ?? {};
  const next: Person = {
    ...was, id, token, name: d.patient.name, expiresAt: d.expiresAt, stopped: undefined, openedAt: new Date(now).toISOString(),
    first: known?.first && marks.has(known.first) ? known.first : oldest ? mark(oldest.sessionId) : undefined,
    ...(theirs && known?.token === token && { theirs }),                          // another link: the family made it, so they have their page
  };
  return { id, people: known ? people.map((p) => (p === known ? next : p)) : [...people, next] };
}
function newId(people: Person[]): string {
  for (;;) { const id = Math.random().toString(36).slice(2, 8); if (id.length === 6 && !people.some((p) => p.id === id)) return id; }
}

const midnight = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
/** Whole days on the calendar from one moment to another: yesterday evening is one day ago, however few hours. */
export const daysBetween = (from: string | number, to: string | number) => Math.round((midnight(+new Date(to)) - midnight(+new Date(from))) / DAY);

/** One thing worth knowing about someone before opening their page. `look`: it's a reason to open it, and nobody has done
 *  anything about it yet. `done`: somebody has, and what. */
export interface Signal { kind: "stopped" | "other" | "dizzy" | "less" | "aside" | "theirs" | "quiet" | "ending" | "tired" | "new" | "start" | "all" | "last"; text: string; look: boolean; done?: string }
/** Days without a round before the list says so, and days before a link stops. */
export const QUIET_DAYS = 5, ENDING_DAYS = 2;

/** Have they suddenly begun to miss more on that side? The last three days of practice against the twelve before, played the same
 *  way (lib/change.ts). It's for a step back over a few days; a slow one is for the first sentence of their page. */
export function missingMore(all: SessionJson[]): boolean {
  const rounds = practiceOf(all).map(toCard), newest = rounds[0];
  if (!newest) return false;
  const of = (c: SessionCard) => (c.side === "R" ? [c.rightHits, c.rightTotal] : [c.leftHits, c.leftTotal]);
  return lowerLately(rounds.filter((c) => wayOf(c) === wayOf(newest) && of(c)[1] > 0 && !stoppedAtOnce(c)).map((c) => ({ at: c.startedAt, value: of(c)[0] / of(c)[1], size: of(c)[1] })));
}
/** The same question about their other side, the one they usually notice. Missing things there as well is new, and it can be a new
 *  stroke. Each round is asked as if it had been set for that side. */
export const missingOther = (all: SessionJson[]): boolean => missingMore(all.map((s) => ({ ...s, settings: { ...s.settings, side: sessionSide(s) === "R" ? "L" : "R" } })));
/** What the list and their page both say then, `on` being that side. */
export const otherToo = (on: "left" | "right") => `Suddenly missing more on the ${on} too`;

/** "today", "yesterday", or "on 18 Dec". */
export const dayWords = (iso: string, now = Date.now()) => { const d = daysBetween(iso, now); return d <= 0 ? "today" : d === 1 ? "yesterday" : `on ${fmtDate(iso)}`; };

/** What somebody has sent back to them. */
type Sent = Pick<DoctorData, "notes" | "plan" | "standing">;
/** What went back to them after that round: a note, or rounds chosen for them. A reason it answers doesn't have to be looked at
 *  again tomorrow. */
function answered(d: Sent | undefined, since: string, now: number): string | undefined {
  const note = d?.notes.find((n) => n.createdAt > since && !n.file), [set] = [d?.plan, d?.standing].filter((p): p is Plan => !!p && p.setAt > since);
  return note ? `Note sent ${dayWords(note.createdAt, now)}` : set ? `${set.stands ? "Every round" : "Next round"} set ${dayWords(set.setAt, now)}` : undefined;
}

type Whom = Pick<Person, "expiresAt" | "stopped" | "seen" | "theirs">;
/** Every reason to look at someone today, the most pressing first. `d`: what has gone back to them since. Missing things on the
 *  other side as well stays a reason whatever was written: it can be a new stroke, and a note isn't a call. */
export function reasonsOf(sessions: SessionJson[], p: Whom, now = Date.now(), d?: Sent): Signal[] {
  const s = sessions[0], out: Signal[] = [], done = s && answered(d, s.startedAt, now), add = (kind: Signal["kind"], text: string, dealt?: string) => { out.push({ kind, text, look: !dealt || kind === "other", ...(dealt && { done: dealt }) }); };
  if (p.stopped) return [{ kind: "stopped", text: "Link has stopped", look: mayReturn(p, now) }];
  if (s) {
    const side = sessionSide(s) === "R" ? "right" : "left", quiet = daysBetween(s.startedAt, now);
    if (missingOther(sessions)) add("other", otherToo(side === "right" ? "left" : "right"), done);
    if (s.comfort === "dizzy") add("dizzy", "Felt dizzy last time", done);
    else if (s.drift?.felt === "dizzy") add("dizzy", "Felt dizzy in the warm-up last time", done);
    if (missingMore(sessions)) add("less", `Missing more on the ${side} than usual`, done);
    // Until it's set again, or taken back: a note doesn't bring it back, and neither does a round that felt fine. While the dizzy round is
    // the last one, and nobody has answered it, that says it already.
    if (d?.standing?.aside && !out.some((r) => r.kind === "dizzy" && r.look)) add("aside", "Your choice for every round stepped aside");
    if (p.theirs) add("theirs", "Their family hasn’t got the page yet");
    if (quiet >= QUIET_DAYS) add("quiet", `No round for ${quiet} days`, done);
    // "Tired" ends a sitting, so it's asked of days: the last two of them, whatever came before that answer.
    const lately = inDays(sessions).slice(-2);
    if (lately.length === 2 && lately.every((d) => d.rounds.some((x) => x.comfort === "tired"))) add("tired", "Felt tired on the last two days", done);
  }
  const ends = p.expiresAt ? daysBetween(now, p.expiresAt) : 99;
  if (ends <= ENDING_DAYS) add("ending", ends <= 0 ? "Link stops today" : ends === 1 ? "Link stops tomorrow" : `Link stops in ${ends} days`);
  return out.sort((a, b) => Number(b.look) - Number(a.look));
}

/** The one signal shown beside a name: the most pressing reason to look, or how the last round went. */
export function signalOf(sessions: SessionJson[], p: Whom, now = Date.now(), d?: Sent): Signal {
  const [first] = reasonsOf(sessions, p, now, d), s = sessions[0];
  if (first && (s || first.kind === "stopped")) return first;
  if (!s) return { kind: "start", text: "No rounds yet", look: false };
  // It isn't a reason by itself: on a good day everybody has one. Only while the round they last saw is still there. Without it, the
  // newest may be an older one: the family can delete a round.
  if (p.seen && p.seen !== mark(s.sessionId) && sessions.some((x) => mark(x.sessionId) === p.seen)) return { kind: "new", text: "New round since you last looked", look: false };
  const n = s.near, side = sessionSide(s) === "R" ? "right" : "left", [h, t] = side === "right" ? [n.rightHits, n.rightTotal] : [n.leftHits, n.leftTotal];
  if (n.leftHits === n.leftTotal && n.rightHits === n.rightTotal) return { kind: "all", text: "Found everything last time", look: false };
  return { kind: "last", text: formOf(s) ? `Found ${h} of ${t} on the ${side} in a check` : `Found ${h} of ${t} on the ${side} last time`, look: false };
}

const PRESSING: Signal["kind"][] = ["other", "dizzy", "less", "aside", "theirs", "quiet", "tired", "ending", "stopped"];
/** Puts a list in the order of who needs looking at: a reason nobody has dealt with, the most pressing first; then those that have
 *  been; then everybody else, in the order they came in. A link that has long stopped goes last. */
export function byNeed<T>(list: T[], signal: (x: T) => Signal | null): T[] {
  const at = (x: T) => { const s = signal(x), i = s ? PRESSING.indexOf(s.kind) : -1; return i < 0 ? 100 : s!.look ? i : s!.kind === "stopped" ? 200 : 50 + i; };
  return list.map((x, i) => ({ x, i, n: at(x) })).sort((a, b) => a.n - b.n || a.i - b.i).map(({ x }) => x);
}

/** The days with a round, counted back from today (0), within the last `n`. A round that wasn't saved isn't here, and nobody but
 *  the family can say who played it. */
export const daysPlayed = (sessions: { startedAt: string }[], n: number, now = Date.now()): Set<number> => new Set(sessions.map((s) => daysBetween(s.startedAt, now)).filter((d) => d >= 0 && d < n));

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

// A family's page that never leaves this device. It answers what the server answers (src/api.ts), by the same rules, from
// this browser's own storage, so the family's page and the therapist's work as they do online. Nothing here makes a request.
// The page is one entry and each round another, so saving a round writes that round alone. A page's rounds carry its own mark in
// their names, so what belongs to one page is never taken for another's.
import { HttpError } from "../../../src/lib/http";
import { cleanAmount, cleanPlan } from "../../../src/lib/plan";
import { LISTED } from "../../../src/lib/round";
import { cleanName, cleanNote, cleanNoticed, NOTICED, validateSession } from "../../../src/lib/validate";
import { ApiError, getKey, setKey } from "./api";
import { HERE, ownName, PAGE } from "./own";
import { toCard } from "./session";
import { nextOf } from "./standing";
import type { Amount, DoctorData, Me, Note, NoticedDay, NoticedKind, Plan, SessionJson } from "./types";

type Obj = Record<string, unknown>;
interface Own {
  name: string; createdAt: string; notes: Note[]; plan: Plan | null; noticed: Record<string, NoticedKind[]>;
  /** The therapist's last choice once a round has used it, and which: it waits again if that round is deleted. */
  used?: { by: string; plan: Plan };
  /** What the therapist chose for every round, and how much they suggest. */
  standing?: Plan; amount?: Amount;
  /** The mark in the names of its rounds. The first pages made here had none. */
  mark?: string;
  /** When it was opened from a file. Anyone can write one, so what came with it says where it's from. */
  copiedAt?: string;
}
const DAY = 86_400_000;
/** How the entries of a page's rounds begin. */
const roundOf = (o: Own) => `${PAGE}.${o.mark ? `${o.mark}.` : ""}r.`;
/** The server lists as many days of what was noticed. */
const LISTED_DAYS = 90;
/** Nothing here stops by itself, and the therapist's page asks until when. */
const NO_END = "9999-12-31T00:00:00.000Z";
/** Far more than years of practice. A larger file isn't a copy of a page. */
const COPY_MAX = 24_000_000;

const no = (status: number, code: string, message: string): never => { throw new HttpError(status, code, message); };
const newId = (p: string) => `${p}_${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")}`;
const byNewest = <T>(at: (x: T) => string) => (a: T, b: T) => Date.parse(at(b)) - Date.parse(at(a));

function own(): Own {
  const v = JSON.parse(localStorage.getItem(PAGE) ?? "null") as Partial<Own> | null;
  if (!v || typeof v.name !== "string") return no(401, "no_page", "There's no page on this device.");
  return { name: v.name, createdAt: v.createdAt ?? new Date().toISOString(), notes: v.notes ?? [], plan: v.plan ?? null, noticed: v.noticed ?? {}, used: v.used, standing: v.standing, amount: v.amount, mark: v.mark, copiedAt: v.copiedAt };
}
const keep = (o: Own) => localStorage.setItem(PAGE, JSON.stringify(o));
const entries = (start: string) => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => k.startsWith(start));
const rounds = (o: Own) => entries(roundOf(o)).map((k) => JSON.parse(localStorage.getItem(k)!) as SessionJson).sort(byNewest((s) => s.startedAt));
const lately = (o: Own, now = Date.now()): NoticedDay[] =>
  Object.keys(o.noticed).filter((d) => d >= new Date(now - LISTED_DAYS * DAY).toISOString().slice(0, 10)).sort().reverse().map((day) => ({ day, kinds: o.noticed[day] }));
function forget() { for (const k of [...entries(`${PAGE}.`), PAGE]) localStorage.removeItem(k); }
/** Puts a new page on this device: its rounds first, under names nothing else has, and then the page, which is what makes it
 *  one. All of it, or nothing. A page that's here already is never touched, also when it came while this was being read. */
function put(o: Own, all: SessionJson[] = []): void {
  const free = () => { if (ownName() !== null) no(409, "has_page", "This device already has a page."); };
  free();
  if (localStorage.getItem(PAGE) === null) forget();                // what's left of one that was never finished
  const mark = newId("m").slice(2, 10), page = { ...o, mark }, wrote: string[] = [];
  try {
    for (const s of all) { const k = roundOf(page) + s.sessionId; wrote.push(k); localStorage.setItem(k, JSON.stringify(s)); }
    free();
    keep(page);
  } catch (e) { for (const k of wrote) localStorage.removeItem(k); throw e; }
}

/** What a therapist set: what comes next, what stands, and how much. */
const set = (o: Own, all = rounds(o)) => ({ ...nextOf(o.plan, o.standing ?? null, all), amount: o.amount ?? null });
/** Written on this device, so it can be taken back here. One that came with a copy wasn't. */
const here = (n: Note) => !(n as { file?: boolean }).file;
function routes(method: string, path: string, body: Obj): unknown {
  const o = own(), ask = `${method} ${path}`, ROUND = roundOf(o);
  switch (ask) {
    case "GET /me": {
      const all = rounds(o);
      return { patient: { name: o.name, createdAt: o.createdAt }, sessions: all.map(toCard), notes: o.notes, shares: [], ended: [], ...set(o, all), noticed: lately(o), copiedAt: o.copiedAt } satisfies Me;
    }
    case "POST /me/import": {
      const s = validateSession(body.session), k = ROUND + s.sessionId;
      if (localStorage.getItem(k) !== null) return { sessionId: s.sessionId, duplicate: true };
      localStorage.setItem(k, JSON.stringify(s));
      // It uses up the therapist's choice, if that was made before it was played: a check answers a check, practice practice.
      if (o.plan && Date.parse(o.plan.setAt) <= Date.parse(s.startedAt) && !!o.plan.check === !!s.settings.check) keep({ ...o, plan: null, used: { by: s.sessionId, plan: o.plan } });
      return { sessionId: s.sessionId };
    }
    case "PUT /me/noticed": {
      const { day, kinds } = cleanNoticed(body, Date.now()), { [day]: _, ...rest } = o.noticed;
      keep({ ...o, noticed: kinds.length ? { ...rest, [day]: kinds } : rest });
      return { day, kinds };
    }
    case "DELETE /me":
      if (cleanName(body.confirm)?.toLowerCase() !== o.name.toLowerCase()) no(400, "confirm_mismatch", `Type "${o.name}" to confirm.`);
      forget();
      return null;
    case "GET /doctor": {
      const all = rounds(o);
      return { patient: { name: o.name }, expiresAt: NO_END, sessions: all, notes: o.notes, ...set(o, all), noticed: lately(o), copiedAt: o.copiedAt } satisfies DoctorData;
    }
    case "POST /doctor/notes": {
      const text = cleanNote(body.text) ?? no(400, "bad_note", "A note is 1 to 1000 characters."), note: Note = { id: newId("n"), text, createdAt: new Date().toISOString() };
      keep({ ...o, notes: [note, ...o.notes] });
      return { id: note.id, createdAt: note.createdAt };
    }
    case "POST /doctor/plan": {
      const { stands, ...choice } = cleanPlan(body), plan: Plan = { ...choice, setAt: new Date().toISOString() }, now: Own = stands ? { ...o, standing: plan } : { ...o, plan, used: undefined };
      keep(now);
      const { plan: next, standing } = set(now);
      return { plan: next, standing };
    }
    case "DELETE /doctor/plan": {
      // Without a word, it's the one that comes next.
      const now: Own = body.stands ?? !o.plan ? { ...o, standing: undefined } : { ...o, plan: null };
      keep(now);
      const { plan, standing } = set(now);
      return { plan, standing };
    }
    case "PUT /doctor/amount": {
      const amount: Amount = { ...cleanAmount(body), setAt: new Date().toISOString() };
      keep({ ...o, amount });
      return { amount };
    }
    case "DELETE /doctor/amount": keep({ ...o, amount: undefined }); return null;
  }
  const back = /^DELETE \/doctor\/notes\/(.+)$/.exec(ask);
  if (back) {
    if (!o.notes.some((n) => n.id === back[1] && here(n))) no(404, "not_found", "Only the link that wrote a note can take it back.");
    keep({ ...o, notes: o.notes.filter((n) => n.id !== back[1]) });
    return null;
  }
  const one = /^(GET|DELETE) \/me\/sessions\/([A-Za-z0-9_-]{1,64})$/.exec(ask), round = one && localStorage.getItem(ROUND + one[2]);
  if (!round) return no(404, "not_found", "Not found.");
  if (one[1] === "GET") return { session: JSON.parse(round) as SessionJson };
  localStorage.removeItem(ROUND + one[2]);
  if (o.used?.by === one[2]) keep({ ...o, plan: o.plan ?? o.used.plan, used: undefined });
  return null;
}

/** What went wrong, the way the rest of the page hears it from the server. */
function said<T>(run: () => T): T {
  try { return run(); } catch (e) {
    if (e instanceof HttpError) throw new ApiError(e.status, e.code, e.message);
    // Full, or blocked: nothing can be kept here.
    if (e instanceof DOMException) throw new ApiError(413, "no_room", "This browser has no room to keep it.");
    throw e;
  }
}
/** Every round, the newest notes, as many as the server lists, and how many rounds there are; or, for a file of the whole page ("/me/all"),
 *  nothing left out. A therapist's page has the newest rounds in full and the ones before them as lines of a list. */
function listed(all: boolean, r: Me | DoctorData): Me | DoctorData {
  const total = r.sessions.length, { noticed } = own();
  if (all) return { ...(r as Me), total, noticed: Object.keys(noticed).sort().reverse().map((day) => ({ day, kinds: noticed[day] })) };
  const notes = r.notes.slice(0, LISTED.notes);
  return { ...r, ...("expiresAt" in r && { sessions: r.sessions.slice(0, LISTED.rounds), before: r.sessions.slice(LISTED.rounds).map(toCard) }), total, notes: "expiresAt" in r ? notes.map((n) => (here(n) ? { ...n, mine: true } : n)) : notes } as Me | DoctorData;
}
export const answer = (method: string, path: string, body: unknown): unknown => said(() => {
  const all = path === "/me/all", r = routes(method, all ? "/me" : path, (body ?? {}) as Obj);
  return method === "GET" && (all || path === "/me" || path === "/doctor") ? listed(all, r as Me | DoctorData) : r;
});

/** Makes a page on this device, with nothing on it yet, when it has none. */
export function startOwn(name: string): string {
  return said(() => {
    const n = cleanName(name) ?? no(400, "bad_name", "A name is 1 to 40 characters.");
    put({ name: n, createdAt: new Date().toISOString(), notes: [], plan: null, noticed: {} });
    settle();
    return n;
  });
}
/** This device's page is the one that opens here now. The browser is asked not to clear it when it runs short of room. */
function settle() {
  setKey(HERE);
  try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* an old browser */ }
}

/** Opens a copy that somebody took ("Every detail (JSON)", lib/my-data.ts) as this device's own page. All of it, or nothing, and
 *  only where there's no page yet. */
export function openCopy(text: string): string {
  return said(() => {
    const bad = () => no(400, "bad_copy", "That isn't a copy of a Purna page.");
    if ((getKey() ?? HERE) !== HERE) no(409, "has_page", "This device already has a page.");
    if (text.length > COPY_MAX) bad();
    let c: Obj = {};
    try { c = JSON.parse(text) as Obj; } catch { bad(); }
    const name = c && c.from === "Purna" ? cleanName(c.name) : null, date = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null), list = (v: unknown) => (Array.isArray(v) ? (v as Obj[]) : []);
    if (!name || !Array.isArray(c.rounds)) return bad();
    const all = list(c.rounds).map(validateSession), noticed: Own["noticed"] = {};
    for (const d of list(c.noticed)) {
      const kinds = NOTICED.filter((k) => list(d?.kinds).indexOf(k as unknown as Obj) >= 0);
      if (typeof d?.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.day) && kinds.length) noticed[d.day] = kinds;
    }
    const notes = list(c.notesFromTherapist).flatMap((n): Note[] => { const words = cleanNote(n?.text), at = date(n?.createdAt); return words && at ? [{ id: newId("n"), text: words, createdAt: at, file: true }] : []; }).sort(byNewest((n) => n.createdAt));
    // One that stands is kept without that word, because its place says so.
    const choice = (v: unknown): Plan | null => { const p = v as Obj | null | undefined, at = date(p?.setAt), { stands: _, ...rest } = p ?? {}; return p && at ? { ...cleanPlan(rest), setAt: at } : null; };
    const a = c.amount as Obj | null | undefined, since = date(a?.setAt), amount: Amount | undefined = a && since ? { ...cleanAmount(a), setAt: since } : undefined;
    put({ name, createdAt: date(c.started) ?? all.map((s) => s.startedAt).sort()[0] ?? new Date().toISOString(), notes, plan: choice(c.nextRound), standing: choice(c.everyRound) ?? undefined, amount, noticed, copiedAt: new Date().toISOString() }, all);
    settle();
    return name;
  });
}

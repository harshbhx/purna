// A family's page that never leaves this device. It answers what the server answers (src/api.ts), by the same rules, from
// this browser's own storage, so the family's page and the therapist's work as they do online. Nothing here makes a request.
// The page is one entry and each round another, so saving a round writes that round alone.
import { HttpError } from "../../../src/lib/http";
import { cleanPlan } from "../../../src/lib/plan";
import { LISTED } from "../../../src/lib/round";
import { cleanName, cleanNote, cleanNoticed, NOTICED, validateSession } from "../../../src/lib/validate";
import { ApiError, setKey } from "./api";
import { HERE, PAGE } from "./own";
import { toCard } from "./session";
import type { DoctorData, Me, Note, NoticedDay, NoticedKind, Plan, SessionJson } from "./types";

type Obj = Record<string, unknown>;
interface Own { name: string; createdAt: string; notes: Note[]; plan: Plan | null; noticed: Record<string, NoticedKind[]> }
const ROUND = `${PAGE}.r.`, DAY = 86_400_000;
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
  return { name: v.name, createdAt: v.createdAt ?? new Date().toISOString(), notes: v.notes ?? [], plan: v.plan ?? null, noticed: v.noticed ?? {} };
}
const keep = (o: Own) => localStorage.setItem(PAGE, JSON.stringify(o));
const roundKeys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => k.startsWith(ROUND));
const rounds = () => roundKeys().map((k) => JSON.parse(localStorage.getItem(k)!) as SessionJson).sort(byNewest((s) => s.startedAt));
const lately = (o: Own, now = Date.now()): NoticedDay[] =>
  Object.keys(o.noticed).filter((d) => d >= new Date(now - LISTED_DAYS * DAY).toISOString().slice(0, 10)).sort().reverse().map((day) => ({ day, kinds: o.noticed[day] }));
function forget() { for (const k of [...roundKeys(), PAGE]) localStorage.removeItem(k); }

/** Written on this device, so it can be taken back here. One that came with a copy wasn't. */
const here = (n: Note) => !(n as { file?: boolean }).file;
function routes(method: string, path: string, body: Obj): unknown {
  const o = own(), ask = `${method} ${path}`;
  switch (ask) {
    case "GET /me":
      return { patient: { name: o.name, createdAt: o.createdAt }, sessions: rounds().map(toCard), notes: o.notes, shares: [], ended: [], plan: o.plan, noticed: lately(o) } satisfies Me;
    case "POST /me/import": {
      const s = validateSession(body.session), k = ROUND + s.sessionId;
      if (localStorage.getItem(k) !== null) return { sessionId: s.sessionId, duplicate: true };
      localStorage.setItem(k, JSON.stringify(s));
      // It uses up the therapist's choice, if that was made before it was played: a check answers a check, practice practice.
      if (o.plan && Date.parse(o.plan.setAt) <= Date.parse(s.startedAt) && !!o.plan.check === !!s.settings.check) keep({ ...o, plan: null });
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
    case "GET /doctor":
      return { patient: { name: o.name }, expiresAt: NO_END, sessions: rounds(), notes: o.notes, plan: o.plan, noticed: lately(o) } satisfies DoctorData;
    case "POST /doctor/notes": {
      const text = cleanNote(body.text) ?? no(400, "bad_note", "A note is 1 to 1000 characters."), note: Note = { id: newId("n"), text, createdAt: new Date().toISOString() };
      keep({ ...o, notes: [note, ...o.notes] });
      return { id: note.id, createdAt: note.createdAt };
    }
    case "POST /doctor/plan": {
      const plan: Plan = { ...cleanPlan(body), setAt: new Date().toISOString() };
      keep({ ...o, plan });
      return { plan };
    }
    case "DELETE /doctor/plan": keep({ ...o, plan: null }); return null;
  }
  const back = /^DELETE \/doctor\/notes\/(.+)$/.exec(ask);
  if (back) {
    if (!o.notes.some((n) => n.id === back[1] && here(n))) no(404, "not_found", "Only the link that wrote a note can take it back.");
    keep({ ...o, notes: o.notes.filter((n) => n.id !== back[1]) });
    return null;
  }
  const one = /^GET \/me\/sessions\/([A-Za-z0-9_-]{1,64})$/.exec(ask), round = one && localStorage.getItem(ROUND + one[1]);
  return round ? { session: JSON.parse(round) as SessionJson } : no(404, "not_found", "Not found.");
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
/** The newest rounds and notes, as many as the server lists, and how many rounds there are; or, for a file of the whole page
 *  ("/me/all"), nothing left out. */
function listed(all: boolean, r: Me | DoctorData): Me | DoctorData {
  const total = r.sessions.length, { noticed } = own();
  if (all) return { ...(r as Me), total, noticed: Object.keys(noticed).sort().reverse().map((day) => ({ day, kinds: noticed[day] })) };
  const notes = r.notes.slice(0, LISTED.notes);
  return { ...r, sessions: r.sessions.slice(0, LISTED.rounds), total, notes: "expiresAt" in r ? notes.map((n) => (here(n) ? { ...n, mine: true } : n)) : notes } as Me | DoctorData;
}
export const answer = (method: string, path: string, body: unknown): unknown => said(() => {
  const all = path === "/me/all", r = routes(method, all ? "/me" : path, (body ?? {}) as Obj);
  return method === "GET" && (all || path === "/me" || path === "/doctor") ? listed(all, r as Me | DoctorData) : r;
});

/** Makes a page on this device, with nothing on it yet. */
export function startOwn(name: string): string {
  return said(() => {
    const n = cleanName(name) ?? no(400, "bad_name", "A name is 1 to 40 characters.");
    keep({ name: n, createdAt: new Date().toISOString(), notes: [], plan: null, noticed: {} });
    settle();
    return n;
  });
}
/** This device's page is the one that opens here now. The browser is asked not to clear it when it runs short of room. */
function settle() {
  setKey(HERE);
  try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* an old browser */ }
}

/** Opens a copy that somebody took ("Every detail (JSON)", lib/my-data.ts) as this device's own page. All of it, or nothing. */
export function openCopy(text: string): string {
  return said(() => {
    const bad = () => no(400, "bad_copy", "That isn't a copy of a Purna page.");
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
    const notes = list(c.notesFromTherapist).flatMap((n): Note[] => { const words = cleanNote(n?.text), at = date(n?.createdAt); return words && at ? [{ id: newId("n"), text: words, createdAt: at }] : []; }).sort(byNewest((n) => n.createdAt));
    const next = c.nextRound as Obj | null, set = date(next?.setAt), plan: Plan | null = next && set ? { ...cleanPlan(next), setAt: set } : null;
    try {
      for (const s of all) localStorage.setItem(ROUND + s.sessionId, JSON.stringify(s));
      keep({ name, createdAt: date(c.started) ?? all.map((s) => s.startedAt).sort()[0] ?? new Date().toISOString(), notes, plan, noticed });
    } catch (e) { forget(); throw e; }
    settle();
    return name;
  });
}

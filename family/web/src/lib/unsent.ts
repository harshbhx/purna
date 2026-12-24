// Rounds someone pressed Save on while Purna couldn't be reached. They wait on this device, for the page they were meant
// for, and go out by themselves: when a page of Purna opens, when it's looked at again, when the internet is back. Pressing
// Save is still the only thing that ever sends a round. Signing out, or deleting everything, takes them away.
import { useEffect, useReducer } from "react";
import { api, ApiError, getKey, setKey } from "./api";
import { heldInvite, holdInvite } from "./invite";
import { isMade, makingOf } from "./making";
import type { Me, SessionJson } from "./types";
import { FIRST_ROUNDS } from "../../../src/lib/round";

const KEY = "purna.unsent", TOLD = "purna:unsent";
/** Enough for a month without the internet, and small enough for a phone's storage. */
const MOST = 40;
/** A round nobody could send for this long is let go (ms): 60 days. */
const OLD = 60 * 86_400_000;
/** Rounds the server wouldn't take, since this page opened: a page that's been deleted, most likely. Each is asked about once. */
const refused = new Set<string>();
/** Somebody pressed "Try again": so do they. */
export const askAgain = () => refused.clear();
/** Rounds whose answer is still open, or may be taken back, while the page that asks is open (lib/in-a-row): they wait. The other windows
 *  of this browser send what waits here too, so it's written down beside the round (`held`). */
const held = new Set<string>();
export const hold = (sessionId: string, on: boolean): void => { if (on) held.add(sessionId); else held.delete(sessionId); };
/** The key of the page that was made here for a name, out of what waited: the rounds that follow go there too. */
const made = new Map<string, string>();
export const madeFor = (name: string): string | null => made.get(name) ?? null;
interface Unsent {
  session: SessionJson;
  /** The key of the page it goes to; none when that page still has to be made, with this name. */
  auth?: string; name: string;
  /** Since when (ms) it waits for an answer, in whichever window that's asked. */
  held?: number;
}
/** For so long (ms). Whoever hasn't answered by then has closed the page, and it goes out as it is. */
const HELD_MS = 5 * 60_000;
const isHeld = (u: Unsent) => held.has(u.session.sessionId) || (u.held !== undefined && Math.abs(Date.now() - u.held) < HELD_MS);

/** Makes a family page with this round on it, and gives back the only key there is to it. Nothing keeps it here, but for what it's
 *  asked with (lib/making.ts): whoever has kept the key says `isMade`. */
export async function newPage(session: SessionJson, name: string): Promise<{ key: string; name: string }> {
  const { device, key } = makingOf(session.sessionId);
  const send = (s: SessionJson) => api<{ pairCode?: string; linked?: boolean }>("/sessions", { method: "POST", body: { deviceId: device, session: s } });
  const { pairCode: code, linked } = await send(session).catch((e) => {
    // The round is on some page already: it arrived, and the answer got lost on the way back. So it starts this one under a number of
    // its own, the same one however often that's tried.
    if (e instanceof ApiError && e.code === "duplicate_id") return send({ ...session, sessionId: `s_${device}` });
    throw e;
  });
  if (linked) {
    // This page was made the last time, and only that answer got lost.
    const me = await api<Me>("/me", { auth: key }).catch((e) => { if (e instanceof ApiError && e.status === 401) return null; throw e; });
    if (me) return { key, name: me.patient.name };
    // Made by a server from before 25 December 2026, which chose a key of its own. Nobody will ever have it, so this begins again.
    isMade(session.sessionId);
    return newPage(session, name);
  }
  const made = await api<{ familyKey: string; patient: { name: string } }>("/pair", { method: "POST", body: { code, name, key } });
  return { key: made.familyKey, name: made.patient.name };
}
/** Makes a family page here: its key stays in this browser. So when the browser won't keep it, or another page was opened here
 *  while this one was being made, this tab holds it, and /family asks what to do. */
export async function makePage(session: SessionJson, name: string): Promise<{ key: string; name: string }> {
  const before = getKey(), made = await newPage(session, name), now = getKey();
  if (now !== made.key && (now !== before || !setKey(made.key))) holdInvite(made.key);      // another window may have made the very same one meanwhile
  isMade(session.sessionId);
  return made;
}
/** Adds a round to the page this key opens. Doing it twice is harmless: the page keeps the first. What time this device thinks it is goes
 *  along, because its clock may be hours off, and the server has to know what came first, the round or the therapist's choice. */
export const addRound = (session: SessionJson, auth: string | null = getKey()) => api("/me/import", { method: "POST", auth, body: { session, now: new Date().toISOString() } });

/** Whether trying again later could work: no connection, too many at once, or trouble at Purna's end. */
export const isAway = (e: unknown) => e instanceof ApiError && (e.status === 0 || e.status === 429 || e.status >= 500);

export function readUnsent(): Unsent[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]") as unknown;
    return Array.isArray(list) ? list.filter((u): u is Unsent => !!u && typeof (u as Unsent).name === "string" && !!(u as Unsent).session?.sessionId) : [];
  } catch { return []; }
}
function write(list: Unsent[]): boolean {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(TOLD));
    return true;
  } catch { return false; }
}
export const forgetUnsent = () => { write([]); };
/** The name of a page that will be made here once there's internet. */
export const pageToBe = (): string | null => (getKey() ? null : readUnsent().find((u) => !u.auth)?.name ?? null);

/** Keeps these for later. False when this device can't: storage is blocked or full, or there are too many already. */
export function keepUnsent(sessions: SessionJson[], name: string, auth: string | null = getKey()): boolean {
  // A newer copy takes the old one's place: it has the answer to how it felt.
  const have = readUnsent().filter((u) => !sessions.some((s) => s.sessionId === u.session.sessionId));
  for (const s of sessions) refused.delete(s.sessionId);
  const add = sessions.map((session) => ({ session, name, ...(auth ? { auth } : {}), ...(held.has(session.sessionId) ? { held: Date.now() } : {}) }));
  return have.length + add.length <= MOST && write([...have, ...add]);
}

/** They arrived after all. */
export const letGo = (sessions: SessionJson[]) => { write(readUnsent().filter((u) => !sessions.some((s) => s.sessionId === u.session.sessionId))); };

/** Where a round is now: still waiting here, refused for good, or gone to its page. */
export const whereIs = (sessionId: string): "here" | "refused" | "sent" => (readUnsent().some((u) => u.session.sessionId === sessionId) ? "here" : refused.has(sessionId) ? "refused" : "sent");

/** The server didn't know the key of its page: it stays here until somebody forgets that page. */
export const isShut = (sessionId: string): boolean => refused.has(sessionId) && whereIs(sessionId) === "here";

/** Sends what's waiting, oldest first, and stops at the first one that can't go yet. */
let going: Promise<void> | null = null;
export const sendUnsent = (): Promise<void> => (going ??= run().finally(() => { going = null; }));
async function run(): Promise<void> {
  const left = new Set(refused);                                // looked at, and staying
  for (;;) {
    const u = readUnsent().find((x) => !left.has(x.session.sessionId) && !isHeld(x));
    if (!u) return;
    const id = u.session.sessionId;
    // One from before there was a Purna isn't old: its device's clock was wrong when it was played, and may have been set right since.
    const at = Date.parse(u.session.startedAt);
    if (at > FIRST_ROUNDS && Date.now() - at > OLD) { write(readUnsent().filter((x) => x.session.sessionId !== id)); continue; }
    const gone = () => write(readUnsent().filter((x) => x.session.sessionId !== id));
    try {
      if (u.auth) await addRound(u.session, u.auth);
      else if (getKey() || heldInvite()) { left.add(id); continue; }   // this device opened another page meanwhile, or is about to: not ours to put it on
      else {
        const { key } = await makePage(u.session, u.name);
        made.set(u.name, key);
        // The others that were meant for this new page now have somewhere to go.
        write(readUnsent().map((x) => (!x.auth && x.name === u.name ? { ...x, auth: key } : x)));
      }
      gone();
    } catch (e) {
      if (isAway(e)) return;
      refused.add(id);
      left.add(id);
      // A key the server doesn't know can be the server's own mistake, so the round stays, until somebody forgets the page.
      if (e instanceof ApiError && e.status === 401) window.dispatchEvent(new Event(TOLD)); else gone();       // anything else will never go
    }
  }
}

/** How many rounds wait on this device. While a page of Purna is open, they go out as soon as they can. Whoever asks is drawn again
 *  whenever something about them is different: also when there are as many as before, and when another window sent them. */
export function useUnsent(): number {
  const [now, look] = useReducer(() => ({ n: readUnsent().length }), null, () => ({ n: readUnsent().length }));
  useEffect(() => {
    const go = () => { if (document.visibilityState === "visible" && readUnsent().length) void sendUnsent(); }, there = (e: StorageEvent) => { if (e.key === KEY || e.key === null) look(); };
    go();
    const id = window.setInterval(go, 60_000);
    window.addEventListener(TOLD, look);
    window.addEventListener("storage", there);
    window.addEventListener("online", go);
    document.addEventListener("visibilitychange", go);
    return () => { window.clearInterval(id); window.removeEventListener(TOLD, look); window.removeEventListener("storage", there); window.removeEventListener("online", go); document.removeEventListener("visibilitychange", go); };
  }, []);
  return now.n;
}

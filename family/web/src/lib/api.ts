// Tiny client for /api/v1. The family key lives only in localStorage and in invite-link fragments. A page that's kept on this
// device alone (lib/own.ts) answers the same questions from here, and nothing about it is ever sent.
import { cardOf } from "../../../src/lib/round";
import { HERE } from "./own";
import type { SessionCard } from "./types";

const KEY = "purna.familyKey";

export function getKey(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}
export function setKey(k: string): boolean {
  try { localStorage.setItem(KEY, k); return true; } catch { return false; }
}
export function clearKey(): void {
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

const away = () => new ApiError(0, "offline", "Couldn't reach Purna. Check your connection and try again.");
/** How long a question may stay without an answer (ms). What was being sent may have arrived, so it isn't given up on, but for a
 *  round that's being saved: a weak line can swallow the answer, and nobody should wait in front of "Saving…" until they close the
 *  page and lose it. It's kept here and sent again later, which does no harm (lib/unsent.ts). A code is used up the moment it
 *  arrives, so its answer gets as long as Safari would give it. */
const PATIENCE = 20_000, SAVING: Record<string, number> = { "/sessions": 30_000, "/me/import": 30_000, "/pair": 60_000 };
/** The page that's only on this device. Its code comes with the first round, and is kept for when there's no internet. */
export const onDevice = () => import("./on-device").catch((): never => { throw away(); });

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; auth?: string | null } = {}): Promise<T> {
  const { method = "GET", body, auth } = opts;
  if (auth === HERE) return (await onDevice()).answer(method, path, body) as T;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (auth) headers.authorization = "Bearer " + auth;
  const ms = method === "GET" ? PATIENCE : method === "POST" ? SAVING[path] : 0, patience = ms ? new AbortController() : null, late = patience && setTimeout(() => patience.abort(), ms);
  let r: Response, data: any = null;
  try {
    r = await fetch("/api/v1" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), ...(patience && { signal: patience.signal }) });
    if (r.status === 204) return null as T;
    data = await r.json().catch(() => null);                       // not JSON
  } catch {
    throw away();
  } finally {
    if (late) clearTimeout(late);
  }
  if (!r.ok) {
    const e = data && data.error;
    throw new ApiError(r.status, e ? e.code : "http_" + r.status, e ? e.message : `Something went wrong (${r.status}).`);
  }
  // "Fine", and then a web page or nothing: a filter on the way answered, the sort a hospital's or a school's network has. Purna
  // never heard the question, so nothing was saved, and nothing was deleted.
  if (!data || typeof data !== "object") throw away();
  return unfold(data) as T;
}

/** The rounds before the newest 200 come as short lines (LISTED in family/src/lib/round.ts). A family's list has them all, one like the other;
 *  a therapist's page has the newest in full, and these beside them. */
function unfold(d: { before?: unknown; expiresAt?: string; sessions?: SessionCard[] }) {
  if (!Array.isArray(d.before) || !d.sessions) return d;
  const { before, ...rest } = d, older = (before as unknown[][]).map((line) => cardOf<SessionCard>(line));
  return "expiresAt" in d ? { ...rest, before: older } : { ...rest, sessions: [...d.sessions, ...older] };
}

/** Reads `#k=...` or `#t=...` from the URL fragment, then removes it from the address bar. */
export function takeFragment(name: string): string | null {
  const m = new RegExp("(?:^|[#&])" + name + "=([A-Za-z0-9_-]{20,100})").exec(location.hash);
  if (!m) return null;
  history.replaceState(null, "", location.pathname + location.search);
  return m[1];
}

/** Accepts the raw JSON or the full Logger line starting with "PURNA_SESSION ". */
export function parseImport(text: unknown): unknown | null {
  let t = String(text ?? "").trim();
  const i = t.indexOf("PURNA_SESSION ");
  if (i >= 0) t = t.slice(i + "PURNA_SESSION ".length).trim();
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try { return JSON.parse(t.slice(start, end + 1)); } catch { return null; }
}

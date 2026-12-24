// Tiny client for /api/v1. The family key lives only in localStorage and in invite-link fragments. A page that's kept on this
// device alone (lib/own.ts) answers the same questions from here, and nothing about it is ever sent.
import { HERE } from "./own";

const KEY = "purna.familyKey";
/** Said in this tab whenever its key is another one, or gone. (Other tabs hear "storage".) */
export const KEY_TOLD = "purna:key";
const told = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(KEY_TOLD)); };
/** For a browser that won't keep it: the page that was opened or made here, for as long as this window shows the same page. */
let here: string | null = null;

export function getKey(): string | null {
  try { return localStorage.getItem(KEY) ?? here; } catch { return here; }
}
/** False when this browser won't keep it. */
export function setKey(k: string): boolean {
  try { localStorage.setItem(KEY, k); here = null; told(); return true; } catch { here = k; told(); return false; }
}
/** Whether the page that's open here will still be here tomorrow. */
export const keepsKey = (): boolean => here === null;
export function clearKey(): void {
  here = null;
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
  told();
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

const away = () => new ApiError(0, "offline", "Couldn't reach Purna. Check your connection and try again.");
/** How long a question may stay without an answer (ms). A weak line can swallow it, and nobody should wait in front of "Saving…" until
 *  they close the page and lose what they had. What was being sent may have arrived, so everything here can be sent twice: a round that's
 *  on the page stays there once, and a page that's being made has its key already (lib/making.ts). A code is used up the moment it
 *  arrives, so its answer gets as long as Safari would give it. */
const PATIENCE = 20_000, SENDING = 30_000, PAIRING = 60_000;
/** The page that's only on this device. Its code comes with the first round, and is kept for when there's no internet. */
export const onDevice = () => import("./on-device").catch((): never => { throw away(); });

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; auth?: string | null } = {}): Promise<T> {
  const { method = "GET", body, auth } = opts;
  if (auth === HERE) return (await onDevice()).answer(method, path, body) as T;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (auth) headers.authorization = "Bearer " + auth;
  const patience = new AbortController(), late = setTimeout(() => patience.abort(), method === "GET" ? PATIENCE : path === "/pair" ? PAIRING : SENDING);
  let r: Response, data: any = null;
  try {
    r = await fetch("/api/v1" + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: patience.signal });
    if (r.status === 204) return null as T;
    data = await r.json().catch(() => null);                       // not JSON
  } catch {
    throw away();
  } finally {
    clearTimeout(late);
  }
  if (!r.ok) {
    const e = data && data.error;
    throw new ApiError(r.status, e ? e.code : "http_" + r.status, e ? e.message : `Something went wrong (${r.status}).`);
  }
  // "Fine", and then a web page or nothing: a filter on the way answered, the sort a hospital's or a school's network has. Purna
  // never heard the question, so nothing was saved, and nothing was deleted.
  if (!data || typeof data !== "object") throw away();
  return data as T;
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

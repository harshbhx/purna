import { env, exports } from "cloudflare:workers";
import { handleApi } from "../src/api";
import type { CheckForm } from "../../Assets/Scripts/Core/PurnaTypes";
import { runPlayer } from "../../tools/test/bench";
import sample from "../samples/01-leftNeglect.json";

export const ORIGIN = "https://purna.byharsh.cv";

/** Every call comes from an address of its own, unless a test says which: the limits count by address. */
let callers = 0;
const address = () => { callers++; return `10.${(callers >> 16) & 255}.${(callers >> 8) & 255}.${callers & 255}`; };

interface Asked { method?: string; body?: unknown; auth?: string; raw?: string; headers?: Record<string, string> }
export function request(path: string, init: Asked = {}): Request {
  const headers: Record<string, string> = { "cf-connecting-ip": address(), ...(init.headers ?? {}) };
  if (init.body !== undefined || init.raw !== undefined) headers["content-type"] ??= "application/json";
  if (init.auth) headers.authorization = "Bearer " + init.auth;
  return new Request(ORIGIN + path, {
    method: init.method ?? (init.body !== undefined || init.raw !== undefined ? "POST" : "GET"),
    headers,
    body: init.raw ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
}
export const call = (path: string, init?: Asked) => exports.default.fetch(request(path, init));

let n = 0;
/** A valid session with a fresh id. */
export function session(over: Record<string, unknown> = {}) {
  n++;
  return { ...structuredClone(sample), sessionId: `s_test_${n}_${Math.random().toString(36).slice(2, 8)}`, ...over };
}

/** A check by a simulated player, with a fresh id. */
export function check(form: CheckForm = "A") {
  n++;
  return { ...runPlayer("leftNeglect", n, { check: form }), sessionId: `s_check_${n}_${Math.random().toString(36).slice(2, 8)}` };
}

/** Limits are counted by the clock's own minutes here, so a test that counts waits if one is about to turn. */
export async function sameMinute(needs = 3) {
  const left = 60 - ((Date.now() / 1000) % 60);
  if (left < needs) await new Promise((go) => setTimeout(go, left * 1000 + 50));
}

export function deviceId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Sends one session from a new device and pairs it. */
export async function paired(name = "Papa") {
  const dev = deviceId();
  const s = session();
  const r = await call("/api/v1/sessions", { body: { deviceId: dev, session: s } });
  const { pairCode } = (await r.json()) as { pairCode: string };
  const p = await call("/api/v1/pair", { body: { code: pairCode, name } });
  const { familyKey } = (await p.json()) as { familyKey: string };
  return { dev, key: familyKey, firstSessionId: s.sessionId as string, pairCode };
}

/** Asks for the first thing, and does the second in the middle of it: just before its `at`-th question to the database. Null when it
 *  doesn't ask that many. */
export async function during<T>(at: number, first: () => Request, second: () => Promise<T>): Promise<{ first: Response; second: T } | null> {
  let n = 0, said: { is: T } | null = null;
  const before = async () => { if (++n === at) said = { is: await second() }; };
  const wrap = (st: D1PreparedStatement): any => ({
    st, bind: (...a: unknown[]) => wrap(st.bind(...a)),
    first: async () => { await before(); return st.first(); }, all: async () => { await before(); return st.all(); }, run: async () => { await before(); return st.run(); },
  });
  const DB = { prepare: (sql: string) => wrap(env.DB.prepare(sql)), batch: async (all: { st: D1PreparedStatement }[]) => { await before(); return env.DB.batch(all.map((x) => x.st)); } } as unknown as D1Database;
  const r = await handleApi(first(), { ...env, DB });
  return said && { first: r, second: (said as { is: T }).is };
}

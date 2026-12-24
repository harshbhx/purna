// A page that has lived a little, everything anybody can do with it, and what's in the database afterwards.
import { env } from "cloudflare:workers";
import { handleApi, type Env } from "../src/api";
import { cleanup } from "../src/cleanup";
import { check, deviceId, session } from "./helpers";

export type J = Record<string, any>;
export type Stop = (n: number, sql: string) => Promise<void> | void;
/** The database, with a word before each question. */
export function stops(db: D1Database, before: Stop): D1Database {
  let n = 0;
  const wrap = (st: D1PreparedStatement, sql: string): any => ({
    st, sql, bind: (...a: unknown[]) => wrap(st.bind(...a), sql),
    first: async (...a: []) => { await before(++n, sql); return st.first(...a); },
    all: async () => { await before(++n, sql); return st.all(); },
    run: async () => { await before(++n, sql); return st.run(); },
    raw: async () => { await before(++n, sql); return st.raw(); },
  });
  return { prepare: (sql: string) => wrap(db.prepare(sql), sql), batch: async (list: any[]) => { await before(++n, list.map((x) => x.sql).join(" ;; ")); return db.batch(list.map((x) => x.st)); } } as any;
}
let ip = 0;
const no = { limit: async () => ({ success: true }) };
export const base = { ...env, PAIR_LIMIT: no, SESSION_LIMIT: no, NOTE_LIMIT: no, NOTIFY_LIMIT: no, ALONG_LIMIT: no } as unknown as Env;
export async function ask(e: Env, method: string, path: string, o: { body?: unknown; auth?: string } = {}): Promise<{ status: number; body: J | null }> {
  ip++;
  const headers: Record<string, string> = { "cf-connecting-ip": `10.${(ip >> 16) & 255}.${(ip >> 8) & 255}.${ip & 255}` };
  if (o.body !== undefined) headers["content-type"] = "application/json";
  if (o.auth) headers.authorization = "Bearer " + o.auth;
  const r = await handleApi(new Request("https://purna.byharsh.cv/api/v1" + path, { method, headers, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), e);
  return { status: r.status, body: r.status === 204 ? null : ((await r.json()) as J) };
}

export interface World { dev: string; key: string; a: J; b: J; note: string; s1: J; s2: J; fresh: J; other: J; dev2: string; code2: string; s3: J; ck: J; pid: string; names: [string, string][] }
/** A page that has lived a little: two rounds, two links, a note, a choice for the next round, one for every round, an amount, a day. */
export async function world(): Promise<World> {
  const dev = deviceId(), s1 = session({ startedAt: "2026-12-20T10:00:00.000Z" }), s2 = session({ startedAt: "2026-12-21T10:00:00.000Z" });
  const sent = await ask(base, "POST", "/sessions", { body: { deviceId: dev, session: s1 } });
  const key = (await ask(base, "POST", "/pair", { body: { code: sent.body!.pairCode, name: "Papa" } })).body!.familyKey as string;
  await ask(base, "POST", "/sessions", { body: { deviceId: dev, session: s2 } });
  const a = (await ask(base, "POST", "/me/shares", { auth: key, body: {} })).body!, b = (await ask(base, "POST", "/me/shares", { auth: key, body: { days: 30 } })).body!;
  const note = (await ask(base, "POST", "/doctor/notes", { auth: a.token, body: { text: "Hello" } })).body!.id as string;
  await ask(base, "POST", "/doctor/plan", { auth: a.token, body: { preset: "easy", hintDelayS: 4, side: "L" } });
  await ask(base, "POST", "/doctor/plan", { auth: a.token, body: { preset: "hard", hintDelayS: 6, side: "L", stands: true } });
  await ask(base, "PUT", "/doctor/amount", { auth: a.token, body: { minutes: 15, days: 5 } });
  await ask(base, "PUT", "/me/noticed", { auth: key, body: { day: new Date().toISOString().slice(0, 10), kinds: ["plate"] } });
  const dev2 = deviceId(), s3 = session({ startedAt: "2026-12-22T10:00:00.000Z" }), code2 = (await ask(base, "POST", "/sessions", { body: { deviceId: dev2, session: s3 } })).body!.pairCode as string;
  const pid = (await env.DB.prepare("SELECT patient_id AS p FROM devices WHERE device_id = ?").bind(dev).first<{ p: string }>())!.p;
  const fresh = session(), other = session(), ck = check("A");
  const names: [string, string][] = [[pid, "PAGE"], [a.id, "LINK-A"], [b.id, "LINK-B"], [note, "NOTE"], [dev, "GLASSES"], [dev2, "GLASSES-2"], [s1.sessionId as string, "S1"], [s2.sessionId as string, "S2"], [s3.sessionId as string, "S3"], [fresh.sessionId as string, "FRESH"], [other.sessionId as string, "OTHER"], [ck.sessionId, "CHECK"], [dev2.split("").reverse().join(""), "GLASSES-3"]];
  return { dev, key, a, b, note, s1, s2, fresh, other, dev2, code2, s3, ck, pid, names };
}
const day = () => new Date().toISOString().slice(0, 10);
export type Do = (w: World, e: Env) => Promise<{ status: number; body: J | null }>;
export const DOES: Record<string, Do> = {
  "glasses send FRESH": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev, session: w.fresh } }),
  "glasses send OTHER": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev, session: w.other } }),
  "glasses send a check": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev, session: w.ck } }),
  "browser adds FRESH": (w, e) => ask(e, "POST", "/me/import", { auth: w.key, body: { session: w.fresh } }),
  "browser adds OTHER": (w, e) => ask(e, "POST", "/me/import", { auth: w.key, body: { session: w.other } }),
  "new glasses send S3 again": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev2, session: w.s3 } }),
  "new glasses send FRESH": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev2, session: w.fresh } }),
  "somebody types the code": (w, e) => ask(e, "POST", "/pair", { body: { code: w.code2, name: "Nani" } }),
  "somebody else types the code": (w, e) => ask(e, "POST", "/pair", { body: { code: w.code2, name: "Dadi" } }),
  "other glasses send S3": (w, e) => ask(e, "POST", "/sessions", { body: { deviceId: w.dev2.split("").reverse().join(""), session: w.s3 } }),
  "family takes S2 off": (w, e) => ask(e, "DELETE", `/me/sessions/${w.s2.sessionId}`, { auth: w.key }),
  "family takes FRESH off": (w, e) => ask(e, "DELETE", `/me/sessions/${w.fresh.sessionId}`, { auth: w.key }),
  "family deletes everything": (w, e) => ask(e, "DELETE", "/me", { auth: w.key, body: { confirm: "papa" } }),
  "family says plate and pills": (w, e) => ask(e, "PUT", "/me/noticed", { auth: w.key, body: { day: day(), kinds: ["plate", "pills"] } }),
  "family says nothing today": (w, e) => ask(e, "PUT", "/me/noticed", { auth: w.key, body: { day: day(), kinds: ["none"] } }),
  "family makes a link": (w, e) => ask(e, "POST", "/me/shares", { auth: w.key, body: {} }),
  "family keeps link A": (w, e) => ask(e, "PATCH", `/me/shares/${w.a.id}`, { auth: w.key, body: { days: 30 } }),
  "family stops link A": (w, e) => ask(e, "DELETE", `/me/shares/${w.a.id}`, { auth: w.key }),
  "family opens the page": (w, e) => ask(e, "GET", "/me", { auth: w.key }),
  "therapist A opens it": (w, e) => ask(e, "GET", "/doctor", { auth: w.a.token }),
  "therapist A writes": (w, e) => ask(e, "POST", "/doctor/notes", { auth: w.a.token, body: { text: "Two on Friday." } }),
  "therapist A takes the note back": (w, e) => ask(e, "DELETE", `/doctor/notes/${w.note}`, { auth: w.a.token }),
  "therapist A chooses the next": (w, e) => ask(e, "POST", "/doctor/plan", { auth: w.a.token, body: { preset: "dense", hintDelayS: 10, side: "R" } }),
  "therapist B chooses the next": (w, e) => ask(e, "POST", "/doctor/plan", { auth: w.b.token, body: { check: true, side: "L" } }),
  "therapist A chooses every one": (w, e) => ask(e, "POST", "/doctor/plan", { auth: w.a.token, body: { preset: "standard", hintDelayS: 10, side: "L", stands: true } }),
  "therapist B chooses every one": (w, e) => ask(e, "POST", "/doctor/plan", { auth: w.b.token, body: { preset: "easy", hintDelayS: 4, side: "R", stands: true, follow: true } }),
  "therapist A takes the next back": (w, e) => ask(e, "DELETE", "/doctor/plan", { auth: w.a.token, body: { stands: false } }),
  "therapist A takes every one back": (w, e) => ask(e, "DELETE", "/doctor/plan", { auth: w.a.token, body: { stands: true } }),
  "an old page takes it back": (w, e) => ask(e, "DELETE", "/doctor/plan", { auth: w.a.token }),
  "therapist A says how much": (w, e) => ask(e, "PUT", "/doctor/amount", { auth: w.a.token, body: { minutes: 20, days: 7 } }),
  "therapist B says how much": (w, e) => ask(e, "PUT", "/doctor/amount", { auth: w.b.token, body: { minutes: 5, days: 1 } }),
  "therapist A takes that back": (w, e) => ask(e, "DELETE", "/doctor/amount", { auth: w.a.token }),
  "glasses ask what's next": (w, e) => ask(e, "GET", `/devices/${w.dev}/next`),
  "the nightly clean-up": async (_, e) => { await cleanup(e); return { status: 200, body: null }; },
  "the clean-up a month later": async (_, e) => { await cleanup(e, Date.now() + 40 * 864e5); return { status: 200, body: null }; },
};

/** Everything the database has about these, without what's different each time: the times, and the names made up on the way. */
export async function state(w: World): Promise<string> {
  const pages = (await env.DB.prepare("SELECT id, name, standing, amount FROM patients WHERE id = ?1 OR id IN (SELECT patient_id FROM devices WHERE device_id = ?2)").bind(w.pid, w.dev2).all<J>()).results;
  const ids = pages.map((p) => p.id as string), q = ids.map(() => "?").join(",") || "''";
  const rows = async (sql: string, ...b: string[]) => (await env.DB.prepare(sql).bind(...b).all<J>()).results;
  const out: J = {
    pages: pages.map((p) => ({ ...p, standing: p.standing && { ...JSON.parse(p.standing as string), setAt: 0 }, amount: p.amount && { ...JSON.parse(p.amount as string), setAt: 0 } })),
    glasses: await rows("SELECT device_id, patient_id FROM devices WHERE device_id IN (?, ?, ?)", w.dev, w.dev2, w.dev2.split("").reverse().join("")),
    rounds: await rows("SELECT id, device_id, patient_id FROM sessions WHERE id IN (?, ?, ?, ?, ?, ?)", ...[w.s1, w.s2, w.s3, w.fresh, w.other, w.ck].map((s) => s.sessionId as string)),
    links: await rows(`SELECT id, patient_id, revoked FROM shares WHERE patient_id IN (${q})`, ...ids),
    notes: await rows(`SELECT id, patient_id, share_id, text FROM notes WHERE patient_id IN (${q})`, ...ids),
    plans: await rows(`SELECT patient_id, preset, hint_delay_s, share_id, side, check_next, follow, used_by FROM plans WHERE patient_id IN (${q})`, ...ids),
    noticed: await rows(`SELECT patient_id, kind FROM noticed WHERE patient_id IN (${q})`, ...ids),
    stray: await rows("SELECT s.id FROM sessions s JOIN devices d ON d.device_id = s.device_id WHERE s.patient_id IS NULL AND d.patient_id IS NOT NULL AND d.device_id IN (?, ?)", w.dev, w.dev2),
  };
  let text = JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, (v as J[]).map((r) => JSON.stringify(r))])));
  for (const [id, name] of w.names) text = text.replaceAll(id, name);
  text = text.replace(/\b(p|sh|n)_[A-Za-z0-9_-]{12}/g, "$1-NEW");
  const back = JSON.parse(text) as Record<string, string[]>;
  return JSON.stringify(Object.fromEntries(Object.entries(back).map(([k, v]) => [k, v.sort()])));
}
/** An answer without its times and new names. */
export function plain(w: World, r: { status: number; body: J | null }): string {
  let text = JSON.stringify(r.body ?? null);
  for (const [id, name] of w.names) text = text.replaceAll(id, name);
  text = text.replace(/\b(p|sh|n)_[A-Za-z0-9_-]{12}/g, "$1-NEW").replace(/"(setAt|expiresAt|createdAt|pairExpiresAt|startedAt)":"[^"]*"/g, '"$1":0').replace(/"(token|familyKey|pairCode)":"[^"]*"/g, '"$1":0');
  return `${r.status} ${text.length > 400 ? text.length : text}`;
}


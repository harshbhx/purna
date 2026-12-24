// Purna Family API, /api/v1 (docs/03-ARCHITECTURE.md §6.2).

import { standingNow, UNWELL_MS, type SessionBrief } from "../../Assets/Scripts/Core/Next";
import type { SessionJson } from "../../Assets/Scripts/Core/Report";
import { isOldPairCode, isSecret, newId, newPairCode, newSecret, normalizePairCode, sha256, shownPairCode } from "./lib/crypto";
import { judge, ready } from "../web/src/lib/xr-report";
import { GOES, leaves } from "./lib/gone";
import { readHeadset } from "./lib/headset";
import { bearer, errorResponse, HttpError, json, readJson } from "./lib/http";
import { callerIp, enforce, LOCAL, RETRY_AFTER_S, type RateLimiter } from "./lib/limits";
import { petalsOf } from "./lib/petals";
import { foundAlone, LISTED, playedWith } from "./lib/round";
import { BELLS, cleanAmount, cleanPlan, CUES, type Choice } from "./lib/plan";
import { cleanEmail, cleanName, cleanNote, cleanNoticed, NOTICED, validateSession, validDeviceId } from "./lib/validate";
import { newRoom, type WatchRoom } from "./room";
import { CLOSED } from "../web/src/lib/along";

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  /** 20 a minute per caller IP, for each of: trying a pairing code, which slows down guessing (all callers together have a limit
   *  too, countTry), and sending a round from glasses that belong to nobody yet. */
  PAIR_LIMIT: RateLimiter;
  /** 20 rounds a minute per glasses (deviceId), 20 questions about their next round, and 20 a minute added to one family's page. And 20
   *  changes a minute to what one family noticed: every tap is one. */
  SESSION_LIMIT: RateLimiter;
  /** 10 notes a minute per doctor link, on top of the 50-note cap per link, 10 rounds they choose and 10 amounts; and for one family, 10
   *  new links for a therapist and 10 downloads of the whole page. */
  NOTE_LIMIT: RateLimiter;
  /** 10 changes a minute per caller IP to the "tell me when it's ready" list, and 10 reports about a headset. */
  NOTIFY_LIMIT: RateLimiter;
  /** 10 a minute per caller IP, for each of: making a room to watch along in, coming back to one's own, and joining one. */
  ALONG_LIMIT: RateLimiter;
  /** The rooms for watching a round along (room.ts), each found by its letters. Two more hold the counts of wrong codes (countTry). */
  ROOMS: DurableObjectNamespace<WatchRoom>;
  /** "yes" shuts Purna's door: nothing is read, saved or watched along, and rounds wait on the devices they were played on. For
   *  the hour in which something is going wrong (docs/18-IF-SOMETHING-GOES-WRONG.md). */
  SHUT?: string;
}
/** It's typed by hand on a bad day, and a phone makes "Yes" of it. So only "no", or nothing, leaves the door open. */
const isShut = (env: Env): boolean => !/^\s*(no\s*)?$/i.test(env.SHUT ?? "");

export const API_VERSION = "1.0.0";
const PAIR_TTL_MS = 72 * 3600 * 1000;
/** Codes that weren't right, everybody's together: this many in ten minutes, and typed codes wait for an hour. One address gets
 *  200 tries in that time (PAIR_LIMIT), so nobody can shut the others out alone. The codes of four from before 24 December 2026
 *  are easier to guess, so theirs shuts after ten; the last of them runs out on the 27th. */
const WRONG_MOST = 300, WRONG_MOST_OLD = 10, WRONG_MS = 10 * 60_000, SHUT_MS = 3600_000;
/** A code this young opens even then: a browser sends its own straight back, and a family types it off the glasses. */
const FRESH_MS = 10 * 60_000;
const DAY_MS = 24 * 3600 * 1000;

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "86400",
};

interface PatientRow {
  id: string;
  name: string;
  created_at: number;
  /** What a therapist set that lasts (migrations/0015): JSON, or nothing. */
  standing: string | null;
  amount: string | null;
}

interface SessionRow {
  id: string;
  started_at: string;
  preset: string;
  summary: string;
  left_hits: number;
  left_total: number;
  right_hits: number;
  right_total: number;
  coc: number | null;
  hints: number;
  max_left_deg: number;
  ended_by: string;
  json: string;
  side?: string | null;
  max_right_deg?: number | null;
  comfort?: string | null;
  hint_delay_s?: number | null;
  petals?: string | null;
  check_form?: string | null;
  version?: string | null;
  large?: number | null;
  adaptive?: number | null;
  cue_mode?: string | null;
  duration_s?: number | null;
  cued_left?: number | null;
  cued_right?: number | null;
}

function pct(hits: number, total: number): number | null {
  return total > 0 ? Math.round((hits / total) * 1000) / 1000 : null;
}

function card(r: SessionRow) {
  return {
    id: r.id,
    startedAt: r.started_at,
    preset: r.preset,
    summary: r.summary,
    leftHits: r.left_hits,
    leftTotal: r.left_total,
    rightHits: r.right_hits,
    rightTotal: r.right_total,
    leftPct: pct(r.left_hits, r.left_total),
    rightPct: pct(r.right_hits, r.right_total),
    coc: r.coc,
    hints: r.hints,
    maxLeftDeg: r.max_left_deg,
    endedBy: r.ended_by,
    side: r.side === "R" ? "R" : "L",
    maxRightDeg: r.max_right_deg ?? 0,
    hintDelayS: r.hint_delay_s ?? 6,
    comfort: r.comfort === "fine" || r.comfort === "tired" || r.comfort === "dizzy" ? r.comfort : null,
    petals: r.petals ?? null,
    check: r.check_form ?? null,
    alone: foundAlone({ side: r.side, check: r.check_form, leftHits: r.left_hits, rightHits: r.right_hits, cuedLeft: r.cued_left, cuedRight: r.cued_right }),
    on: playedWith(r.version ?? ""),
    large: r.large === 1,
    adaptive: r.adaptive === 1,
    cueMode: r.cue_mode ?? "both",
    durationS: r.duration_s ?? undefined,
  };
}

/** Where a round goes: onto this page, or onto the one these glasses belong to, if any. That's looked up in the very step that keeps
 *  the round: somebody may be typing the glasses' code at that moment, or deleting the page. */
type To = { page: string } | { glasses: string };

/** Keeps a round, unless there's one of that name already. Nothing is kept for a page, or for glasses, that aren't there any more. */
function insertSession(env: Env, s: SessionJson, to: To, now: number) {
  const [on, id] = "page" in to ? ["NULL, id FROM patients WHERE id", to.page] : ["device_id, patient_id FROM devices WHERE device_id", to.glasses];
  return env.DB.prepare(
    `INSERT INTO sessions (id, received_at, started_at, preset, left_hits, left_total,
       right_hits, right_total, coc, hints, max_left_deg, ended_by, summary, json, petals, device_id, patient_id)
     SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${on} = ? ON CONFLICT (id) DO NOTHING`,
  ).bind(
    s.sessionId,
    now,
    new Date(s.startedAt).toISOString(),
    s.settings.preset,
    s.near.leftHits,
    s.near.leftTotal,
    s.near.rightHits,
    s.near.rightTotal,
    s.near.coc,
    s.cues.hint1 + s.cues.hint2,
    s.head.maxLeftDeg,
    s.near.endedBy,
    s.summary,
    JSON.stringify(s),
    petalsOf(s.near),
    id,
  );
}

/** Uses up the plan for the next round that this session was for, if one set by `at` is waiting: a check answers a plan for a check, practice one for
 *  practice. It steps aside rather than going, so it can wait again if this round is taken off the page (deleteMySession). */
function usePlan(env: Env, to: To, s: SessionJson, at: number) {
  const [page, id] = "page" in to ? ["?", to.page] : ["(SELECT patient_id FROM devices WHERE device_id = ?)", to.glasses];
  return env.DB.prepare(`UPDATE plans SET used_by = ? WHERE patient_id = ${page} AND set_at <= ? AND check_next = ? AND used_by IS NULL`).bind(s.sessionId, id, at, s.settings.check ? 1 : 0);
}

// ---------- Lens → server ----------

interface DeviceRow { patient_id: string | null; pair_code: string | null; pair_expires_at: number | null }
interface KeptRow { device_id: string | null; patient_id: string | null; json: string }

/** Glasses without a family get a code to show: the one they have, as long as it lasts, or a fresh one. Two rounds at the same moment get the
 *  same. None if they turn out to have a family by now. */
async function giveCode(env: Env, deviceId: string, now: number): Promise<void> {
  // Again on the (rare) collision with somebody else's.
  for (let attempt = 0; attempt < 6; attempt++) {
    const [, r] = await env.DB.batch<DeviceRow>([
      env.DB.prepare(
        `UPDATE devices SET pair_code = ?1, pair_expires_at = ?2 WHERE device_id = ?3 AND patient_id IS NULL AND (pair_code IS NULL OR pair_expires_at IS NULL OR pair_expires_at <= ?4)
           AND NOT EXISTS (SELECT 1 FROM devices WHERE pair_code = ?1)`,
      ).bind(newPairCode(), now + PAIR_TTL_MS, deviceId, now),
      env.DB.prepare("SELECT patient_id, pair_code, pair_expires_at FROM devices WHERE device_id = ?").bind(deviceId),
    ]);
    const d = r.results[0];
    if (!d || d.patient_id || (d.pair_code && (d.pair_expires_at ?? 0) > now)) return;
  }
  throw new HttpError(503, "busy", "Couldn't make a pairing code. Try again.");
}

async function postSession(req: Request, env: Env): Promise<Response> {
  const body = await readJson(req);
  if (!validDeviceId(body.deviceId)) throw new HttpError(400, "bad_device", "deviceId must be 32 hex characters.");
  const deviceId = body.deviceId;
  await enforce(env.SESSION_LIMIT, `session:${deviceId}`);
  const session = validateSession(body.session), id = session.sessionId, now = Date.now();
  const taken = () => new HttpError(409, "duplicate_id", "A session with this id already exists.");

  /** The round of that name, and these glasses, as they are at one moment. */
  const look = [
    env.DB.prepare("SELECT device_id, patient_id, json FROM sessions WHERE id = ?").bind(id),
    env.DB.prepare("SELECT patient_id, pair_code, pair_expires_at FROM devices WHERE device_id = ?").bind(deviceId),
  ];
  const before = await env.DB.batch(look), existing = before[0].results[0] as KeptRow | undefined, device = before[1].results[0] as DeviceRow | undefined;
  /** Theirs: sent by these glasses, or on the page they belong to. */
  const theirs = (r: KeptRow, d: DeviceRow | undefined) => r.device_id === deviceId || (!!r.patient_id && r.patient_id === d?.patient_id);
  // A browser that was cut off after it sent its first round, and before it paired, tries again as another device. The same
  // round, word for word, on nobody's page yet, goes along with it. Any other round under a name that's taken doesn't.
  if (existing && !theirs(existing, device) && (existing.patient_id || device?.patient_id || existing.json !== JSON.stringify(session))) throw taken();
  // Anybody can make up new glasses, a new number for every round. So what comes from glasses without a family is counted by
  // where it comes from as well.
  const ip = device?.patient_id ? null : callerIp(req);
  if (ip) await enforce(env.PAIR_LIMIT, `new:${ip}`);
  if (!device) await env.DB.prepare("INSERT INTO devices (device_id, created_at) VALUES (?, ?) ON CONFLICT DO NOTHING").bind(deviceId, now).run();
  if (!device?.patient_id && !(device?.pair_code && (device.pair_expires_at ?? 0) > now)) await giveCode(env, deviceId, now);

  // A new session uses up the plan the therapist set for it. One that's here already, and on nobody's page, belongs where these glasses do.
  const keep = existing
    ? [env.DB.prepare("UPDATE sessions SET device_id = ?1, patient_id = (SELECT patient_id FROM devices WHERE device_id = ?1) WHERE id = ?2 AND patient_id IS NULL").bind(deviceId, id)]
    : [insertSession(env, session, { glasses: deviceId }, now), usePlan(env, { glasses: deviceId }, session, now)];
  // What's said is what's there afterwards: the same round may have come in twice at once, or somebody typed the code just now.
  const after = await env.DB.batch([...keep, ...look]), d = after.pop()!.results[0] as DeviceRow | undefined, kept = after.pop()!.results[0] as KeptRow | undefined;
  if (!kept || !d) throw new HttpError(503, "busy", "Couldn't keep that just now. Try again.");    // its page was deleted, and the glasses with it
  if (!theirs(kept, d)) throw taken();
  return json(!existing && after[0].meta.changes === 1 ? 201 : 200, {
    sessionId: id, linked: !!d.patient_id,
    ...(!d.patient_id && d.pair_code && { pairCode: shownPairCode(d.pair_code), pairExpiresAt: new Date(d.pair_expires_at!).toISOString() }),
  }, CORS);
}

// ---------- pairing ----------

/** Counts one more try at a code, whoever it came from. Once there have been too many, nobody is told whether theirs is right. */
async function countTry(env: Env, code: string): Promise<void> {
  const old = isOldPairCode(code);
  let open: boolean;
  try {
    open = await env.ROOMS.getByName(old ? "codes of four" : "codes of six").another(old ? WRONG_MOST_OLD : WRONG_MOST, WRONG_MS, SHUT_MS);
  } catch (e) {
    console.error("purna-family can't count tries", e instanceof Error ? e.message : String(e));
    throw new HttpError(503, "busy", "Couldn't check that code just now. Wait a minute and try again.");
  }
  if (!open) throw new HttpError(429, "many_wrong", "Too many wrong codes are coming in just now, maybe not from you. Wait an hour, then type yours again. A code lasts 72 hours.");
}

/** Makes a page for the glasses, the headset or the browser that got this code. Whoever asks may have chosen the page's key and written
 *  it down before they asked (web/src/lib/making.ts). A weak line can swallow the answer, and with it would go the only key there is.
 *  Asked again with the same one, it's the same page and the same answer. */
async function postPair(req: Request, env: Env): Promise<Response> {
  const ip = callerIp(req);
  if (ip) await enforce(env.PAIR_LIMIT, `pair:${ip}`);
  const body = await readJson(req);
  const code = typeof body.code === "string" ? normalizePairCode(body.code) : null;
  if (!code) throw new HttpError(400, "bad_code", "That code doesn't look right. It's like 7K3 P9W.");
  const name = cleanName(body.name);
  if (!name) throw new HttpError(400, "bad_name", "Type a name between 1 and 40 characters.");
  if (body.key !== undefined && !isSecret(body.key)) throw new HttpError(400, "bad_key", "key must be 32 random bytes, in 43 letters of base64url.");
  const familyKey = body.key ?? newSecret(), print = await sha256(familyKey), now = Date.now();

  // Codes given out before 24 December 2026 are kept as DIYA-XXXX, and last 72 hours.
  const device = await env.DB.prepare("SELECT device_id, patient_id, pair_expires_at FROM devices WHERE pair_code IN (?, ?) ORDER BY pair_code DESC")
    .bind(code, code.replace("PETAL", "DIYA"))
    .first<{ device_id: string; patient_id: string | null; pair_expires_at: number | null }>();
  /** The page these glasses have, if it's this key's. */
  const made = async () => {
    const p = await env.DB.prepare("SELECT p.name FROM devices d JOIN patients p ON p.id = d.patient_id WHERE d.device_id = ? AND p.key_hash = ?").bind(device?.device_id ?? "", print).first<{ name: string }>();
    return p && json(200, { familyKey, patient: { name: p.name } });
  };
  const again = device?.patient_id ? await made() : null;
  if (again) return again;
  if (!device || device.patient_id || (device.pair_expires_at ?? 0) - now < PAIR_TTL_MS - FRESH_MS) await countTry(env, code);
  if (!device) throw new HttpError(404, "unknown_code", "We couldn't find that code. Check it on the glasses.");
  // The code stays on a paired device so a second attempt gets a clear answer instead of "not found".
  if (device.patient_id) throw new HttpError(409, "already_paired", "Already paired. Ask your family for the invite link.");
  if (!device.pair_expires_at || device.pair_expires_at <= now) {
    throw new HttpError(404, "expired_code", "That code has expired. Send a new session from the glasses for a fresh one.");
  }

  // The rounds go where the glasses go. Of two who ask at the same moment one is first, and the other leaves nothing.
  const patientId = newId("p");
  const results = await env.DB.batch([
    env.DB.prepare("INSERT INTO patients (id, name, key_hash, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING").bind(patientId, name, print, now),
    env.DB.prepare("UPDATE devices SET patient_id = ?1 WHERE device_id = ?2 AND patient_id IS NULL AND EXISTS (SELECT 1 FROM patients WHERE id = ?1)").bind(patientId, device.device_id),
    env.DB.prepare("UPDATE sessions SET patient_id = ?1 WHERE device_id = ?2 AND patient_id IS NULL AND EXISTS (SELECT 1 FROM devices WHERE device_id = ?2 AND patient_id = ?1)").bind(patientId, device.device_id),
    env.DB.prepare("DELETE FROM patients WHERE id = ?1 AND NOT EXISTS (SELECT 1 FROM devices WHERE patient_id = ?1)").bind(patientId),
  ]);
  if (results[1].meta.changes === 1) return json(200, { familyKey, patient: { name } });
  const first = await made();
  if (first) return first;
  throw new HttpError(409, "already_paired", "Already paired. Ask your family for the invite link.");
}

// ---------- family (Bearer familyKey) ----------

const noPage = () => new HttpError(401, "bad_key", "This family link isn't valid any more.");
async function family(req: Request, env: Env): Promise<PatientRow> {
  const key = bearer(req);
  if (!key) throw new HttpError(401, "no_key", "Sign in with your family link.");
  const p = await env.DB.prepare("SELECT id, name, created_at, standing, amount FROM patients WHERE key_hash = ?").bind(await sha256(key)).first<PatientRow>();
  if (!p) throw noPage();
  return p;
}

/** The family's page: the newest of everything (LISTED) and how many rounds there are. `all`: nothing left out, for a file of it. */
async function getMe(p: PatientRow, env: Env, all = false): Promise<Response> {
  const now = Date.now(), most = (n: number) => (all ? -1 : n);     // to SQLite a limit below zero is none
  const [sessions, notes, shares, noticed, count] = await env.DB.batch([
    env.DB.prepare(
      `SELECT id, started_at, preset, summary, left_hits, left_total, right_hits, right_total, coc, hints, max_left_deg, ended_by, petals,
         json_extract(json, '$.settings.side') AS side, json_extract(json, '$.head.maxRightDeg') AS max_right_deg,
         json_extract(json, '$.comfort') AS comfort, json_extract(json, '$.settings.hintDelayS') AS hint_delay_s,
         json_extract(json, '$.settings.check') AS check_form, json_extract(json, '$.lensVersion') AS version,
         json_extract(json, '$.settings.large') AS large, json_extract(json, '$.settings.adaptiveDelay') AS adaptive, json_extract(json, '$.settings.cueMode') AS cue_mode, json_extract(json, '$.durationS') AS duration_s,
         json_extract(json, '$.near.cuedFinds.left') AS cued_left, json_extract(json, '$.near.cuedFinds.right') AS cued_right
       FROM sessions WHERE patient_id = ? ORDER BY started_at DESC LIMIT ?`,
    ).bind(p.id, most(LISTED.rounds)),
    env.DB.prepare("SELECT id, text, created_at FROM notes WHERE patient_id = ? ORDER BY created_at DESC LIMIT ?").bind(p.id, most(LISTED.notes)),
    env.DB.prepare("SELECT id, expires_at, created_at FROM shares WHERE patient_id = ? AND revoked = 0 ORDER BY created_at DESC").bind(p.id),
    noticedLately(env, p.id, now, all),
    howMany(env, p.id),
  ]);
  const { plan, standing } = await chosen(env, p);
  const links = (shares.results as { id: string; expires_at: number; created_at: number }[]).map((s) => ({ id: s.id, expiresAt: new Date(s.expires_at).toISOString(), createdAt: new Date(s.created_at).toISOString() }));
  return json(200, {
    patient: { name: p.name, createdAt: new Date(p.created_at).toISOString() },
    plan, standing, amount: amountOf(p),
    sessions: (sessions.results as unknown as SessionRow[]).map(card),
    total: (count.results[0] as { n: number }).n,
    notes: (notes.results as { id: string; text: string; created_at: number }[]).map((n) => ({
      id: n.id,
      text: n.text,
      createdAt: new Date(n.created_at).toISOString(),
    })),
    shares: links.filter((s) => Date.parse(s.expiresAt) > now),
    // Ran out, but not stopped: these can be made to work again until the daily clean-up takes them, 30 days later.
    ended: links.filter((s) => Date.parse(s.expiresAt) <= now),
    noticed: byDay(noticed.results as unknown as NoticedRow[]),
  });
}

interface NoticedRow { day: string; kind: string }

/** How many rounds there are in all, listed or not. */
const howMany = (env: Env, patientId: string) => env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE patient_id = ?").bind(patientId);

/** What the family noticed in the last 90 days, for the family and for the therapist's link; or, for the download, ever. */
function noticedLately(env: Env, patientId: string, now: number, ever = false) {
  const since = ever ? "" : new Date(now - LISTED.days * DAY_MS).toISOString().slice(0, 10);
  return env.DB.prepare("SELECT day, kind FROM noticed WHERE patient_id = ? AND day >= ? ORDER BY day DESC").bind(patientId, since);
}

/** One entry per day, newest first, its kinds always in the same order. */
function byDay(rows: NoticedRow[]): { day: string; kinds: string[] }[] {
  const days = new Map<string, string[]>();
  for (const r of rows) days.set(r.day, [...(days.get(r.day) ?? []), r.kind]);
  return [...days].map(([day, kinds]) => ({ day, kinds: NOTICED.filter((k) => kinds.indexOf(k) >= 0) }));
}

/** Sets one day to exactly what was sent, in one transaction. Sending it again changes nothing; two people saving the same
 *  day at once leaves the later set, whole. What was already there keeps the time it was first said. */
async function putNoticed(p: PatientRow, req: Request, env: Env): Promise<Response> {
  await enforce(env.SESSION_LIMIT, `noticed:${p.id}`);
  const now = Date.now();
  const { day, kinds } = cleanNoticed(await readJson(req), now), list = JSON.stringify(kinds);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM noticed WHERE patient_id = ? AND day = ? AND kind NOT IN (SELECT value FROM json_each(?))").bind(p.id, day, list),
    env.DB.prepare("INSERT INTO noticed (patient_id, day, kind, created_at) SELECT ?, ?, value, ? FROM json_each(?) WHERE true ON CONFLICT DO NOTHING").bind(p.id, day, now, list),
  ]);
  return json(200, { day, kinds });
}

async function getMySession(p: PatientRow, id: string, env: Env): Promise<Response> {
  const r = await env.DB.prepare("SELECT json FROM sessions WHERE id = ? AND patient_id = ?").bind(id, p.id).first<{ json: string }>();
  if (!r) throw new HttpError(404, "not_found", "No such session.");
  return json(200, { session: JSON.parse(r.json) });
}

/** Takes one round off the page for good: somebody else only tried it, or the family doesn't want it there. Only their key can.
 *  What the therapist chose for that round waits again, unless they've chosen something else since. */
async function deleteMySession(p: PatientRow, id: string, env: Env): Promise<Response> {
  const [, r] = await env.DB.batch([
    leaves(env.DB, "round", "id = ? AND patient_id = ?", id, p.id),
    env.DB.prepare("DELETE FROM sessions WHERE id = ? AND patient_id = ?").bind(id, p.id),
    env.DB.prepare("UPDATE plans SET used_by = NULL WHERE patient_id = ? AND used_by = ?").bind(p.id, id),
  ]);
  if (r.meta.changes !== 1) throw new HttpError(404, "not_found", "No such session.");
  return json(204, null);
}

/** How far behind ours the clock of a device is (ms), from what it says the time is: a tablet set by hand may be hours off, and then a round it
 *  has just played would seem older than the choice it was played for. A few minutes are the line's, not the clock's. */
function clockOff(says: unknown): number {
  const off = typeof says === "string" ? Date.now() - Date.parse(says) : 0;
  return Math.abs(off) > 2 * 60_000 ? off : 0;                       // not a time at all: no
}

async function postImport(p: PatientRow, req: Request, env: Env): Promise<Response> {
  const body = await readJson(req);
  const session = validateSession(body.session), id = session.sessionId, look = env.DB.prepare("SELECT patient_id, json FROM sessions WHERE id = ?").bind(id);
  const existing = await look.first<Omit<KeptRow, "device_id">>(), there = () => json(200, { sessionId: id, duplicate: true }), taken = () => new HttpError(409, "duplicate_id", "A session with this id already exists.");
  if (existing?.patient_id === p.id) return there();
  // Sent once already, and on nobody's page: a first Save that was cut off half way, on a device that has opened this page since. Word
  // for word the same round is theirs.
  if (existing && (existing.patient_id || existing.json !== JSON.stringify(session))) throw taken();
  // A round played after the therapist chose the next one uses that choice up, like a session from the glasses. One added
  // later but played earlier leaves it waiting.
  const after = await env.DB.batch([
    existing ? env.DB.prepare("UPDATE sessions SET patient_id = ? WHERE id = ? AND patient_id IS NULL").bind(p.id, id) : insertSession(env, session, { page: p.id }, Date.now()),
    usePlan(env, { page: p.id }, session, Date.parse(session.startedAt) + clockOff(body.now)), look,
  ]), kept = after[2].results[0] as KeptRow | undefined;
  if (!kept) throw noPage();                                        // deleted in this very moment
  if (kept.patient_id !== p.id) throw taken();
  return after[0].meta.changes === 1 ? json(201, { sessionId: id }) : there();
}

/** How long a therapist's link may work from now: a week unless the family says otherwise, three months at most. */
const LINK_DAYS = 7, LINK_DAYS_MAX = 90;
function linkDays(days: unknown): number {
  if (days === undefined) return LINK_DAYS;
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > LINK_DAYS_MAX) {
    throw new HttpError(400, "bad_days", `days must be a whole number from 1 to ${LINK_DAYS_MAX}.`);
  }
  return days;
}

async function postShare(p: PatientRow, req: Request, env: Env): Promise<Response> {
  const days = linkDays((await readJson(req)).days);
  const token = newSecret();
  const id = newId("sh");
  const now = Date.now();
  const expiresAt = now + days * DAY_MS;
  await env.DB.prepare("INSERT INTO shares (id, patient_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(id, p.id, await sha256(token), expiresAt, now)
    .run();
  return json(201, { id, token, expiresAt: new Date(expiresAt).toISOString() });
}

/** The same link works until so many days from now. One that has run out works again; one the family stopped never does. */
async function patchShare(p: PatientRow, id: string, req: Request, env: Env): Promise<Response> {
  const expiresAt = Date.now() + linkDays((await readJson(req)).days) * DAY_MS;
  const r = await env.DB.prepare("UPDATE shares SET expires_at = ? WHERE id = ? AND patient_id = ? AND revoked = 0").bind(expiresAt, id, p.id).run();
  if (r.meta.changes !== 1) throw new HttpError(404, "not_found", "That link was stopped. Make a new one.");
  return json(200, { id, expiresAt: new Date(expiresAt).toISOString() });
}

/** Stops a link, and with it what was set through it to last: whoever had it can't change that any more. */
async function deleteShare(p: PatientRow, id: string, env: Env): Promise<Response> {
  const [, r] = await env.DB.batch([
    leaves(env.DB, "link", "id = ? AND patient_id = ?", id, p.id),
    env.DB.prepare("UPDATE shares SET revoked = 1 WHERE id = ? AND patient_id = ?").bind(id, p.id),
    ...["standing", "amount"].map((what) => env.DB.prepare(`UPDATE patients SET ${what} = NULL WHERE id = ? AND json_extract(${what}, '$.by') = ?`).bind(p.id, id)),
  ]);
  if (r.meta.changes !== 1) throw new HttpError(404, "not_found", "No such link.");
  return json(204, null);
}

async function deleteMe(p: PatientRow, req: Request, env: Env): Promise<Response> {
  const body = await readJson(req);
  const confirm = cleanName(body.confirm);
  if (!confirm || confirm.toLowerCase() !== p.name.toLowerCase()) {
    throw new HttpError(400, "confirm_mismatch", `Type "${p.name}" to confirm.`);
  }
  await env.DB.batch([leaves(env.DB, "page", "id = ?", p.id), ...GOES.page.map((sql) => env.DB.prepare(sql).bind(p.id))]);
  return json(204, null);
}

// ---------- doctor (Bearer share token) ----------

const stopped = () => new HttpError(410, "expired", "This link has stopped working. The family can let it work again on their page, under Therapist, or send you a new one.");
/** Whether a link works, asked in the very step that keeps something through it: the family may be stopping it at that moment, and what
 *  a stopped link had set nobody could change any more. Takes the link's id and the time. */
const WORKS = "EXISTS (SELECT 1 FROM shares WHERE id = ? AND revoked = 0 AND expires_at > ?)";
async function doctor(req: Request, env: Env): Promise<{ share: { id: string; expires_at: number }; patient: PatientRow }> {
  const token = bearer(req);
  if (!token) throw new HttpError(401, "no_token", "This link is missing its key.");
  const row = await env.DB.prepare(
    `SELECT s.id AS share_id, s.expires_at, s.revoked, p.id, p.name, p.created_at, p.standing, p.amount
     FROM shares s JOIN patients p ON p.id = s.patient_id WHERE s.token_hash = ?`,
  )
    .bind(await sha256(token))
    .first<PatientRow & { share_id: string; expires_at: number; revoked: number }>();
  if (!row || row.revoked || row.expires_at <= Date.now()) throw stopped();
  return { share: { id: row.share_id, expires_at: row.expires_at }, patient: { id: row.id, name: row.name, created_at: row.created_at, standing: row.standing, amount: row.amount } };
}

async function getDoctor(req: Request, env: Env): Promise<Response> {
  const { share, patient } = await doctor(req, env);
  const [sessions, notes, noticed, count] = await env.DB.batch([
    env.DB.prepare("SELECT json FROM sessions WHERE patient_id = ? ORDER BY started_at DESC LIMIT ?").bind(patient.id, LISTED.rounds),
    env.DB.prepare("SELECT id, text, created_at, share_id = ? AS mine FROM notes WHERE patient_id = ? ORDER BY created_at DESC LIMIT ?").bind(share.id, patient.id, LISTED.notes),
    noticedLately(env, patient.id, Date.now()),
    howMany(env, patient.id),
  ]);
  const { plan, standing } = await chosen(env, patient);
  return json(200, {
    patient: { name: patient.name },
    plan, standing, amount: amountOf(patient),
    expiresAt: new Date(share.expires_at).toISOString(),
    sessions: (sessions.results as { json: string }[]).map((r) => JSON.parse(r.json)),
    total: (count.results[0] as { n: number }).n,
    notes: (notes.results as { id: string; text: string; created_at: number; mine: number | null }[]).map((n) => ({
      id: n.id,
      text: n.text,
      createdAt: new Date(n.created_at).toISOString(),
      ...(n.mine ? { mine: true } : {}),
    })),
    noticed: byDay(noticed.results as unknown as NoticedRow[]),
  });
}

/** Takes a note back: one that this same link wrote, for as long as the link works. The family sees it no more. */
async function deleteDoctorNote(req: Request, id: string, env: Env): Promise<Response> {
  const { share } = await doctor(req, env);
  const [, r] = await env.DB.batch([
    leaves(env.DB, "note", "id = ? AND share_id = ?", id, share.id),
    env.DB.prepare("DELETE FROM notes WHERE id = ? AND share_id = ?").bind(id, share.id),
  ]);
  // Gone already: they pressed twice, or the first answer was lost on the way.
  if (r.meta.changes !== 1 && !(await env.DB.prepare("SELECT 1 FROM gone WHERE what = 'note' AND id = ?").bind(id).first())) throw new HttpError(404, "not_found", "Only the link that wrote a note can take it back.");
  return json(204, null);
}

/** The same words through the same link within so long are one note: its answer got lost on the way, and they pressed Send again (ms). */
const SAME_NOTE_MS = 10 * 60_000;
async function postDoctorNote(req: Request, env: Env): Promise<Response> {
  const { share, patient } = await doctor(req, env);
  await enforce(env.NOTE_LIMIT, `note:${share.id}`);
  const body = await readJson(req);
  const text = cleanNote(body.text);
  if (!text) throw new HttpError(400, "bad_note", "A note is 1 to 1000 characters.");
  const now = Date.now(), same = "FROM notes WHERE share_id = ? AND text = ? AND created_at > ?", as = [share.id, text, now - SAME_NOTE_MS];
  const before = await env.DB.prepare(`SELECT COUNT(*) AS n, EXISTS (SELECT 1 ${same}) AS there FROM notes WHERE share_id = ?`).bind(...as, share.id).first<{ n: number; there: number }>();
  if ((before?.n ?? 0) >= 50 && !before?.there) throw new HttpError(429, "too_many_notes", "This link has reached its note limit.");
  const [put, kept] = await env.DB.batch<{ id: string; created_at: number }>([
    env.DB.prepare(`INSERT INTO notes (id, patient_id, share_id, text, created_at) SELECT ?, ?, ?, ?, ? WHERE ${WORKS} AND NOT EXISTS (SELECT 1 ${same})`).bind(newId("n"), patient.id, share.id, text, now, share.id, now, ...as),
    env.DB.prepare(`SELECT id, created_at ${same} AND ${WORKS} ORDER BY created_at DESC LIMIT 1`).bind(...as, share.id, now),
  ]), note = kept.results[0];
  if (!note) throw stopped();
  return json(put.meta.changes === 1 ? 201 : 200, { id: note.id, createdAt: new Date(note.created_at).toISOString() });
}

// ---------- what a therapist sets: the next round, every round, how much ----------

interface PlanRow {
  preset: Choice["preset"];
  hint_delay_s: number;
  set_at: number;
  side: string;
  cue_mode: string;
  adaptive: number;
  bell_volume: string;
  feedback: string;
  check_next: number;
  follow: number | null;
}
type Kept<T> = Omit<T, "stands"> & { setAt: string; /** The link it was set with. No answer says which. */ by?: string };

const planOf = (r: PlanRow) => ({
  preset: r.preset, hintDelayS: r.hint_delay_s, setAt: new Date(r.set_at).toISOString(), side: r.side === "R" ? "R" as const : "L" as const,
  cueMode: (CUES as readonly string[]).indexOf(r.cue_mode) >= 0 ? r.cue_mode : "both", adaptiveDelay: r.adaptive !== 0,
  bellVolume: (BELLS as readonly string[]).indexOf(r.bell_volume) >= 0 ? r.bell_volume : "normal",
  feedback: r.feedback === "simple" ? "simple" : "replay", check: r.check_next === 1,
  ...(r.follow === null ? {} : { follow: r.follow === 1 }),
});
/** The numbers the next level goes by, from a round's row. */
const briefOf = (r: SessionRow): SessionBrief => ({
  preset: r.preset as SessionBrief["preset"], hintDelayS: r.hint_delay_s ?? 6, leftHits: r.left_hits, leftTotal: r.left_total, rightHits: r.right_hits, rightTotal: r.right_total,
  hints: r.hints, side: r.side === "R" ? "R" : "L", ...(r.comfort && { comfort: r.comfort as SessionBrief["comfort"] }), ...(r.check_form && { check: r.check_form as SessionBrief["check"] }),
});
/** A round, or the warm-up before it, that felt like one of these. */
const feltLike = (...how: string[]) => ["$.comfort", "$.drift.felt"].map((at) => `json_extract(json, '${at}') IN (${how.map((h) => `'${h}'`).join(", ")})`).join(" OR ");
const FELT = `SELECT EXISTS (SELECT 1 FROM sessions WHERE patient_id = ?1 AND received_at >= ?2 AND (${feltLike("dizzy")})) AS dizzy,
  EXISTS (SELECT 1 FROM sessions WHERE patient_id = ?1 AND received_at >= ?3 AND (${feltLike("tired", "dizzy")})) AS unwell`;

/**
 * What a therapist chose. `plan` is what comes next: the one for their next round, while it waits, and otherwise the one that stands, as
 * far as how they felt allows (standingNow in Core/Next.ts), or null for Purna's own suggestion. `standing` is the one that stands, as
 * it was set, with `aside` while it's put aside and `unwell` for a day after they felt tired or dizzy.
 * Nothing of that is kept. It's read off the rounds each time, so when the family deletes one that wasn't theirs, it's as if it had
 * never been. And it goes by when a round came in: a tablet's clock can be wrong, and one that came in later is one the therapist
 * hadn't seen.
 */
async function chosen(env: Env, p: Pick<PatientRow, "id" | "standing">) {
  const next = env.DB.prepare("SELECT preset, hint_delay_s, set_at, side, cue_mode, adaptive, bell_volume, feedback, check_next, follow FROM plans WHERE patient_id = ? AND used_by IS NULL").bind(p.id);
  if (!p.standing) { const r = await next.first<PlanRow>(); return { plan: r && planOf(r), standing: null }; }
  const { by: _, ...set } = JSON.parse(p.standing) as Kept<Choice>, every = { ...set, stands: true as const };
  const [one, how, last] = await env.DB.batch([
    next,
    env.DB.prepare(FELT).bind(p.id, Date.parse(every.setAt), Date.now() - UNWELL_MS),
    env.DB.prepare(
      `SELECT preset, left_hits, left_total, right_hits, right_total, hints, json_extract(json, '$.settings.side') AS side, json_extract(json, '$.settings.hintDelayS') AS hint_delay_s,
         json_extract(json, '$.comfort') AS comfort, json_extract(json, '$.settings.check') AS check_form
       FROM sessions WHERE patient_id = ? ORDER BY started_at DESC LIMIT 8`,
    ).bind(p.id),
  ]);
  const { dizzy, unwell } = how.results[0] as { dizzy: number; unwell: number }, r = one.results[0] as PlanRow | undefined;
  return {
    plan: r ? planOf(r) : standingNow(every, { dizzy: !!dizzy, unwell: !!unwell }, (last.results as unknown as SessionRow[]).map(briefOf)),
    standing: { ...every, ...(dizzy ? { aside: true } : {}), ...(unwell ? { unwell: true } : {}) },
  };
}

/** How much their therapist suggests, or null for Purna's own ten minutes. */
function amountOf(p: PatientRow) {
  if (!p.amount) return null;
  const { minutes, days, setAt } = JSON.parse(p.amount) as Kept<{ minutes: number; days: number }>;
  return { minutes, days, setAt };
}

/** For the next round, or with `stands` for every round until they change it. Either leaves the other as it is. */
async function postDoctorPlan(req: Request, env: Env): Promise<Response> {
  const { share, patient } = await doctor(req, env);
  await enforce(env.NOTE_LIMIT, `plan:${share.id}`);
  const { stands, ...c } = cleanPlan(await readJson(req)), now = Date.now();
  if (stands) {
    const standing = JSON.stringify({ ...c, setAt: new Date(now).toISOString(), by: share.id } satisfies Kept<Choice>);
    const r = await env.DB.prepare(`UPDATE patients SET standing = ? WHERE id = ? AND ${WORKS}`).bind(standing, patient.id, share.id, now).run();
    if (r.meta.changes !== 1) throw stopped();
    return json(201, await chosen(env, { id: patient.id, standing }));
  }
  const r = await env.DB.prepare(
    `INSERT INTO plans (patient_id, preset, hint_delay_s, share_id, set_at, side, cue_mode, adaptive, bell_volume, feedback, check_next, follow) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE ${WORKS}
     ON CONFLICT(patient_id) DO UPDATE SET preset = excluded.preset, hint_delay_s = excluded.hint_delay_s,
       share_id = excluded.share_id, set_at = excluded.set_at, side = excluded.side,
       cue_mode = excluded.cue_mode, adaptive = excluded.adaptive, bell_volume = excluded.bell_volume, feedback = excluded.feedback,
       check_next = excluded.check_next, follow = excluded.follow, used_by = NULL`,
  )
    .bind(patient.id, c.preset, c.hintDelayS, share.id, now, c.side, c.cueMode, c.adaptiveDelay ? 1 : 0, c.bellVolume, c.feedback, c.check ? 1 : 0, c.follow === undefined ? null : c.follow ? 1 : 0, share.id, now)
    .run();
  if (r.meta.changes !== 1) throw stopped();
  return json(201, await chosen(env, patient));
}

/** Takes one of the two back: the one that stands, or the one for their next round. A page from before there were two doesn't say
 *  which. It means the one it shows, and that's the one that comes next. */
async function deleteDoctorPlan(req: Request, env: Env): Promise<Response> {
  const { patient } = await doctor(req, env), { stands } = req.headers.get("content-type") ? await readJson(req) : {};
  if (stands !== undefined && typeof stands !== "boolean") throw new HttpError(400, "bad_stands", "stands must be true or false.");
  const every = env.DB.prepare("UPDATE patients SET standing = NULL WHERE id = ?1 AND (?2 OR NOT EXISTS (SELECT 1 FROM plans WHERE patient_id = ?1 AND used_by IS NULL))").bind(patient.id, stands ? 1 : 0), next = env.DB.prepare("DELETE FROM plans WHERE patient_id = ?").bind(patient.id);
  const left = (await env.DB.batch<{ standing: string | null }>([...(stands === false ? [] : [every]), ...(stands ? [] : [next]), env.DB.prepare("SELECT standing FROM patients WHERE id = ?").bind(patient.id)])).pop()!.results[0];
  return json(200, await chosen(env, { id: patient.id, standing: left?.standing ?? null }));
}

/** How much to practise: about so many minutes, on so many days a week. */
async function putAmount(req: Request, env: Env): Promise<Response> {
  const { share, patient } = await doctor(req, env);
  await enforce(env.NOTE_LIMIT, `amount:${share.id}`);
  const now = Date.now(), amount = JSON.stringify({ ...cleanAmount(await readJson(req)), setAt: new Date(now).toISOString(), by: share.id });
  const r = await env.DB.prepare(`UPDATE patients SET amount = ? WHERE id = ? AND ${WORKS}`).bind(amount, patient.id, share.id, now).run();
  if (r.meta.changes !== 1) throw stopped();
  return json(200, { amount: amountOf({ ...patient, amount }) });
}
/** Purna's own suggestion again. */
async function deleteAmount(req: Request, env: Env): Promise<Response> {
  const { patient } = await doctor(req, env);
  await env.DB.prepare("UPDATE patients SET amount = NULL WHERE id = ?").bind(patient.id).run();
  return json(204, null);
}

/** For the glasses' setup panel: what the therapist chose for whoever these glasses belong to. The Lens asks from Lens
 *  Studio's own InternetModule, which isn't a browser, so no website needs to be let in. */
async function getDeviceNext(deviceId: string, env: Env): Promise<Response> {
  if (!validDeviceId(deviceId)) throw new HttpError(400, "bad_device", "deviceId must be 32 hex characters.");
  await enforce(env.SESSION_LIMIT, `next:${deviceId}`);             // its own count: asking can't use up the uploads
  const p = await env.DB.prepare("SELECT p.id, p.standing FROM devices d JOIN patients p ON p.id = d.patient_id WHERE d.device_id = ?").bind(deviceId).first<Pick<PatientRow, "id" | "standing">>();
  return json(200, p ? await chosen(env, p) : { plan: null, standing: null });
}

// ---------- "tell me when it's ready" ----------

const NOTIFY_DEVICES = ["quest", "specs", "galaxy", "metaglasses"];
const NOTIFY_LANGS = ["en", "es", "fr", "pt", "hi", "gu"];

async function notifyEntry(req: Request, env: Env): Promise<{ email: string; device: string; lang: string }> {
  const ip = callerIp(req);
  if (ip) await enforce(env.NOTIFY_LIMIT, `notify:${ip}`);
  const body = await readJson(req);
  const email = cleanEmail(body.email);
  if (!email) throw new HttpError(400, "bad_email", "That email doesn't look right. It should be like name@example.com.");
  if (typeof body.device !== "string" || NOTIFY_DEVICES.indexOf(body.device) < 0) {
    throw new HttpError(400, "bad_device", "device must be quest, specs, galaxy or metaglasses.");
  }
  return { email, device: body.device, lang: typeof body.lang === "string" && NOTIFY_LANGS.indexOf(body.lang) >= 0 ? body.lang : "en" };
}

/** Joins the list for one device. The answer is the same for an address that's already on it, so it can't be used to look people up. */
async function postNotify(req: Request, env: Env): Promise<Response> {
  const n = await notifyEntry(req, env);
  await env.DB.prepare("INSERT INTO notify (email, device, lang, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING")
    .bind(n.email, n.device, n.lang, Date.now())
    .run();
  return json(200, { ok: true });
}

/** Leaves the list: the Undo button, for a mistyped address or a change of mind. */
async function deleteNotify(req: Request, env: Env): Promise<Response> {
  const n = await notifyEntry(req, env);
  await env.DB.prepare("DELETE FROM notify WHERE email = ? AND device = ?").bind(n.email, n.device).run();
  return json(204, null);
}

/** What a test of a headset found out, sent by whoever did it: how it went, and nothing that leads back to them. */
async function postHeadset(req: Request, env: Env): Promise<Response> {
  const ip = callerIp(req);
  if (ip) await enforce(env.NOTIFY_LIMIT, `headset:${ip}`);
  const r = readHeadset(await readJson(req));
  await env.DB.prepare("INSERT INTO headsets (id, created_at, model, ready, json) VALUES (?, ?, ?, ?, ?)").bind(newId("hs"), Date.now(), r.model, ready(judge(r)) ? 1 : 0, JSON.stringify(r)).run();
  return json(201, { ok: true });
}

// ---------- watching a round along ----------

/** Makes a room for this sitting. The letters are for whoever may watch, the key only for the page that plays. */
async function postAlong(req: Request, env: Env): Promise<Response> {
  const ip = callerIp(req);
  if (ip) await enforce(env.ALONG_LIMIT, `make:${ip}`);
  const key = newSecret(), print = await sha256(key);
  for (let i = 0; i < 4; i++) {
    const room = newRoom(), until = await env.ROOMS.getByName(room).open(print);
    if (until) return json(201, { room, key, until: new Date(until).toISOString() });
  }
  throw new HttpError(503, "busy", "Couldn't make a room. Try again.");
}

/** A line into a room, for the page that plays (`own`) or for one that watches. */
async function openLine(req: Request, room: string, own: boolean, env: Env): Promise<Response> {
  if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") throw new HttpError(426, "not_a_socket", "This address is for a WebSocket.");
  // Browsers let any page open a line to any address, without asking first. They do say which page it was.
  const from = req.headers.get("origin"), page = from && URL.canParse(from) ? new URL(from).hostname : "", here = new URL(req.url).hostname;
  if (from && page !== here && !(LOCAL.test(page) && LOCAL.test(here))) throw new HttpError(403, "elsewhere", "Only Purna's own pages can watch along.");
  const ip = callerIp(req);
  if (ip && !(await env.ALONG_LIMIT.limit({ key: `${own ? "own" : "join"}:${ip}` })).success) {
    // Said by closing the line, because a page can't read why one was refused.
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();
    server.send(JSON.stringify({ k: "bye", why: CLOSED.often }));
    server.close(CLOSED.often, "often");
    return new Response(null, { status: 101, webSocket: client });
  }
  return env.ROOMS.getByName(room).fetch(req);
}

// ---------- health ----------

/** Whether Purna can do its work: callers can be told apart (callerIp says no if not), and the database answers with its
 *  tables in it. "empty": nobody has a page there. That's how it is on a computer it's being worked on, and on the live site
 *  it would mean the wrong database. */
async function health(req: Request, env: Env): Promise<Response> {
  callerIp(req);
  try {
    const r = await env.DB.prepare("SELECT EXISTS (SELECT 1 FROM patients) AS pages").first<{ pages: number }>(), shut = isShut(env);
    // Shut isn't well: the daily look at the live site goes on failing until the door is open again, so nobody forgets it.
    return json(shut ? 503 : 200, { ok: !shut, db: r?.pages ? "ok" : "empty", version: API_VERSION, ...(shut && { shut }) });
  } catch (e) {
    console.error("purna-family database", e instanceof Error ? e.message : String(e));
    return json(503, { ok: false, db: "down", version: API_VERSION });
  }
}

// ---------- router ----------

export async function handleApi(req: Request, env: Env): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const m = req.method;
  const deviceNext = /^\/api\/v1\/devices\/([^/]{1,64})\/next$/.exec(path);
  const isSessions = path === "/api/v1/sessions";
  try {
    // A key or a round never crosses the internet in the open. (A copy being worked on answers on this computer's own address.)
    if (url.protocol === "http:" && !LOCAL.test(url.hostname)) throw new HttpError(403, "https_only", "Purna only answers over HTTPS.");
    if (path === "/api/v1/health" && m === "GET") return await health(req, env);
    if (isShut(env)) throw new HttpError(503, "shut", "Purna is closed for the moment. Your rounds are safe. Please try again later.");
    if (isSessions && m === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (isSessions && m === "POST") return await postSession(req, env);
    if (deviceNext && m === "GET") return await getDeviceNext(deviceNext[1], env);
    if (path === "/api/v1/pair" && m === "POST") return await postPair(req, env);
    if (path === "/api/v1/headsets" && m === "POST") return await postHeadset(req, env);
    if (path === "/api/v1/along" && m === "POST") return await postAlong(req, env);
    const line = /^\/api\/v1\/along\/([A-Z]{6})(\/own)?$/.exec(path);
    if (line && m === "GET") return await openLine(req, line[1], !!line[2], env);
    if (path === "/api/v1/notify" && m === "POST") return await postNotify(req, env);
    if (path === "/api/v1/notify" && m === "DELETE") return await deleteNotify(req, env);

    if (path === "/api/v1/me") {
      if (m === "GET") return await getMe(await family(req, env), env);
      if (m === "DELETE") return await deleteMe(await family(req, env), req, env);
    }
    if (path === "/api/v1/me/all" && m === "GET") {
      const p = await family(req, env);
      await enforce(env.NOTE_LIMIT, `all:${p.id}`);
      return await getMe(p, env, true);
    }
    if (path === "/api/v1/me/import" && m === "POST") {
      const p = await family(req, env);
      await enforce(env.SESSION_LIMIT, `import:${p.id}`);
      return await postImport(p, req, env);
    }
    if (path === "/api/v1/me/noticed" && m === "PUT") return await putNoticed(await family(req, env), req, env);
    if (path === "/api/v1/me/shares" && m === "POST") {
      const p = await family(req, env);
      await enforce(env.NOTE_LIMIT, `share:${p.id}`);
      return await postShare(p, req, env);
    }
    let mm = /^\/api\/v1\/me\/shares\/([A-Za-z0-9_-]{1,40})$/.exec(path);
    if (mm && m === "DELETE") return await deleteShare(await family(req, env), mm[1], env);
    if (mm && m === "PATCH") {
      const p = await family(req, env);
      await enforce(env.NOTE_LIMIT, `share:${p.id}`);
      return await patchShare(p, mm[1], req, env);
    }
    mm = /^\/api\/v1\/me\/sessions\/([A-Za-z0-9_-]{1,64})$/.exec(path);
    if (mm && m === "GET") return await getMySession(await family(req, env), mm[1], env);
    if (mm && m === "DELETE") return await deleteMySession(await family(req, env), mm[1], env);

    if (path === "/api/v1/doctor" && m === "GET") return await getDoctor(req, env);
    if (path === "/api/v1/doctor/notes" && m === "POST") return await postDoctorNote(req, env);
    mm = /^\/api\/v1\/doctor\/notes\/([A-Za-z0-9_-]{1,40})$/.exec(path);
    if (mm && m === "DELETE") return await deleteDoctorNote(req, mm[1], env);
    if (path === "/api/v1/doctor/plan" && m === "POST") return await postDoctorPlan(req, env);
    if (path === "/api/v1/doctor/plan" && m === "DELETE") return await deleteDoctorPlan(req, env);
    if (path === "/api/v1/doctor/amount" && m === "PUT") return await putAmount(req, env);
    if (path === "/api/v1/doctor/amount" && m === "DELETE") return await deleteAmount(req, env);

    throw new HttpError(404, "no_route", "Not found.");
  } catch (e) {
    const extra = isSessions ? CORS : {};
    const wait = e instanceof HttpError && (e.code === "slow_down" ? RETRY_AFTER_S : e.code === "many_wrong" ? SHUT_MS / 1000 : 0);
    if (e instanceof HttpError) return errorResponse(e, wait ? { ...extra, "retry-after": String(wait) } : extra);
    // The page was deleted while this was on its way: the database keeps nothing for a page that isn't there.
    if (e instanceof Error && /FOREIGN KEY constraint/i.test(e.message)) return errorResponse(path.startsWith("/api/v1/doctor") ? stopped() : noPage(), extra);
    console.error("purna-family error", e instanceof Error ? e.message : String(e));
    return errorResponse(new HttpError(500, "server_error", "Something went wrong on our side."), extra);
  }
}
